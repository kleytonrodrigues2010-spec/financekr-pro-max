// 📥 Importação privada ÚNICA (pedido do Kleyton em 15/12/2026)
// Um arquivo só com carteira + chaves Pix + previsão de faturas +
// seguro-desemprego + consignado CLT. Os valores/chaves vivem SÓ no
// arquivo privado e no aparelho dele — nada vai para o código público.
// Importar de novo NÃO duplica: carteira só muda saldo diferente,
// Pix/faturas substituem o mesmo banco/cartão+mês, lançamentos repetidos
// (id ou descrição+valor+data) são ignorados e o consignado ATUALIZA o
// item que já existe no Planejamento 2027 (não cria lançamento novo).
import type { AppData, Tx } from './lib'
import { applyCarteiraImport, normalizeCarteira, parseCarteiraImport, type Carteira } from './carteira'
import { normalizeInvoiceForecast, normalizeInvoiceLimits, type InvoiceCardLimit, type InvoiceForecastEntry } from './faturas'
import { parsePixKeysImport, type PixAccountId } from './pixqr'
import type { MasterData } from './master'
import { generateEntries, type Planning2027 } from './planning2027'

export interface ConsignadoImport {
  amountCents: number; installments: number; dueDay: number; startMonth: string; note?: string
}
export interface DividaImport extends ConsignadoImport {
  id: string; name: string; category?: string; bank?: string
}
export interface ApartamentoImportUnica {
  obraProgressoPct?: number; obraProgressoData?: string
  encargos: { date: string; paidCents: number; dueCents?: number }[]
  evolucaoEstimativa?: { month: string; amountCents: number; minCents: number; maxCents: number; dueDay: number; note?: string }
}
export interface ImportacaoUnica {
  carteira: { id: string; saldoCents: number }[]
  pixKeys: Partial<Record<PixAccountId, string>>; pixName?: string; pixCity?: string
  faturas: InvoiceForecastEntry[]; limites: InvoiceCardLimit[]
  txs: Tx[]; consignado?: ConsignadoImport; dividas: DividaImport[]; apartamento?: ApartamentoImportUnica
}

const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)

function cleanTxs(raw: unknown): Tx[] {
  if (!Array.isArray(raw)) return []
  const out: Tx[] = []
  for (const r of raw as Partial<Tx>[]) {
    if (!r || typeof r.description !== 'string' || !r.description.trim()) continue
    if (typeof r.amountCents !== 'number' || !Number.isFinite(r.amountCents) || r.amountCents <= 0) continue
    if (!isDate(r.date)) continue
    out.push({
      id: typeof r.id === 'string' && r.id ? r.id : `importado-${r.date}-${Math.round(r.amountCents)}`,
      type: r.type === 'receita' ? 'receita' : 'despesa',
      description: r.description.trim(),
      category: typeof r.category === 'string' && r.category ? r.category : 'Outros',
      amountCents: Math.round(r.amountCents), date: r.date,
      dueDate: isDate(r.dueDate) ? r.dueDate : undefined,
      paid: Boolean(r.paid),
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
    })
  }
  return out
}

function cleanDividas(raw: unknown): DividaImport[] {
  if (!Array.isArray(raw)) return []
  const out: DividaImport[] = []
  for (const r of raw as Record<string, unknown>[]) {
    if (!r || typeof r.id !== 'string' || !/^[a-z0-9-]{2,60}$/.test(r.id)) continue
    if (typeof r.name !== 'string' || !r.name.trim()) continue
    const base = cleanConsignado(r)
    if (!base) continue
    out.push({ ...base, id: r.id, name: r.name.trim(),
      category: typeof r.category === 'string' && r.category ? r.category : 'Contas',
      bank: typeof r.bank === 'string' && r.bank ? r.bank : undefined })
  }
  return out
}

function cleanConsignado(raw: unknown): ConsignadoImport | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const amount = typeof r.amountCents === 'number' ? Math.round(r.amountCents)
    : typeof r.valorParcelaCents === 'number' ? Math.round(r.valorParcelaCents) : 0
  const installments = typeof r.installments === 'number' ? Math.round(r.installments)
    : typeof r.parcelasRestantes === 'number' ? Math.round(r.parcelasRestantes) : 0
  const dueDay = typeof r.dueDay === 'number' ? Math.round(r.dueDay)
    : typeof r.vencimentoDia === 'number' ? Math.round(r.vencimentoDia) : 0
  const startMonth = typeof r.startMonth === 'string' && /^\d{4}-\d{2}$/.test(r.startMonth) ? r.startMonth : ''
  if (amount <= 0 || installments <= 0 || dueDay < 1 || dueDay > 31 || !startMonth) return undefined
  return { amountCents: amount, installments, dueDay, startMonth, note: typeof r.note === 'string' ? r.note : undefined }
}

function cleanApartamento(raw: unknown): ApartamentoImportUnica | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const encargos = Array.isArray(r.encargos) ? (r.encargos as Record<string, unknown>[])
    .filter((e) => e && isDate(e.date) && typeof e.paidCents === 'number' && e.paidCents > 0)
    .map((e) => ({ date: e.date as string, paidCents: Math.round(e.paidCents as number),
      dueCents: typeof e.dueCents === 'number' && e.dueCents > 0 ? Math.round(e.dueCents) : undefined })) : []
  const ev = (r.evolucaoEstimativa && typeof r.evolucaoEstimativa === 'object')
    ? r.evolucaoEstimativa as Record<string, unknown> : null
  const evolucaoEstimativa = ev && typeof ev.month === 'string' && /^\d{4}-\d{2}$/.test(ev.month)
    && typeof ev.amountCents === 'number' && ev.amountCents > 0
    ? { month: ev.month, amountCents: Math.round(ev.amountCents),
        minCents: typeof ev.minCents === 'number' ? Math.round(ev.minCents) : Math.round(ev.amountCents),
        maxCents: typeof ev.maxCents === 'number' ? Math.round(ev.maxCents) : Math.round(ev.amountCents),
        dueDay: typeof ev.dueDay === 'number' ? Math.min(31, Math.max(1, Math.round(ev.dueDay))) : 13,
        note: typeof ev.note === 'string' ? ev.note : undefined }
    : undefined
  const pct = typeof r.obraProgressoPct === 'number' && r.obraProgressoPct > 0 && r.obraProgressoPct <= 100
    ? r.obraProgressoPct : undefined
  if (!pct && !encargos.length && !evolucaoEstimativa) return undefined
  return { obraProgressoPct: pct,
    obraProgressoData: isDate(r.obraProgressoData) ? r.obraProgressoData : undefined,
    encargos, evolucaoEstimativa }
}

/** Lê o arquivo combinado. Retorna null se não for o formato combinado. */
export function parseImportacaoUnica(text: string): ImportacaoUnica | null {
  let parsed: Record<string, unknown>
  try { parsed = JSON.parse(text) as Record<string, unknown> } catch { return null }
  if (!parsed || typeof parsed !== 'object' || parsed.app !== 'financekr-importacao-unica') return null

  let carteira: ImportacaoUnica['carteira'] = []
  if (parsed.carteira) {
    try { carteira = parseCarteiraImport(JSON.stringify(parsed.carteira)) } catch { carteira = [] }
  }
  const pix = parsed.pix ? parsePixKeysImport(JSON.stringify(parsed.pix)) : null
  const fat = (parsed.faturas && typeof parsed.faturas === 'object' ? parsed.faturas : {}) as Record<string, unknown>
  const faturas = normalizeInvoiceForecast(fat.faturas ?? fat.entries ?? parsed.faturas)
  const limites = normalizeInvoiceLimits(fat.limites ?? fat.limits)
  const txs = cleanTxs(parsed.lancamentos ?? parsed.txs)
  const consignado = cleanConsignado(parsed.consignado)
  const dividas = cleanDividas(parsed.dividas)
  const apartamento = cleanApartamento(parsed.apartamento)
  if (!carteira.length && !pix && !faturas.length && !txs.length && !consignado && !dividas.length && !apartamento) return null
  return { carteira, pixKeys: pix?.keys ?? {}, pixName: pix?.name, pixCity: pix?.city, faturas, limites, txs, consignado, dividas, apartamento }
}

export interface ImportacaoUnicaResult {
  data: AppData; carteira: Carteira; master: MasterData; planning: Planning2027
  resumo: { saldos: number; pix: number; faturas: number; lancamentosNovos: number; lancamentosIgnorados: number; consignadoAtualizado: boolean; dividas: number; apartamentoAtualizado: boolean }
}

/** Aplica tudo de uma vez, sem duplicar (reimportar o mesmo arquivo = nada muda). */
export function applyImportacaoUnica(
  atual: { data: AppData; carteira: Carteira; master: MasterData; planning: Planning2027 },
  imp: ImportacaoUnica, dataISO: string, makeId: () => string,
): ImportacaoUnicaResult {
  // Carteira: só contas com saldo diferente entram (sem repetir histórico)
  const carteiraAtual = normalizeCarteira(atual.carteira)
  const mudancas = imp.carteira.filter((e) => carteiraAtual.accounts.find((a) => a.id === e.id)?.saldoCents !== e.saldoCents)
  const carteira = mudancas.length ? applyCarteiraImport(carteiraAtual, mudancas, dataISO, makeId) : carteiraAtual

  // Lançamentos (seguro-desemprego): ignora id ou descrição+valor+data já existentes
  const ids = new Set(atual.data.txs.map((t) => t.id))
  const chaves = new Set(atual.data.txs.map((t) => `${t.description}|${t.amountCents}|${t.date}`))
  const novos = imp.txs.filter((t) => !ids.has(t.id) && !chaves.has(`${t.description}|${t.amountCents}|${t.date}`))
  const data: AppData = novos.length ? { ...atual.data, txs: [...novos, ...atual.data.txs] } : atual.data

  // Pix + faturas no master (substitui mesmo banco / mesmo cartão+mês)
  const faturasMap = new Map(atual.master.taskline.invoiceForecast.map((e) => [`${e.card}|${e.month}`, e]))
  for (const e of imp.faturas) faturasMap.set(`${e.card}|${e.month}`, e)
  const limitesMap = new Map(atual.master.taskline.invoiceLimits.map((l) => [l.card, l]))
  for (const l of imp.limites) limitesMap.set(l.card, l)
  let master: MasterData = {
    ...atual.master,
    ideiasNovas: {
      ...atual.master.ideiasNovas,
      pixKeys: { ...atual.master.ideiasNovas.pixKeys, ...imp.pixKeys },
      pixName: imp.pixName || atual.master.ideiasNovas.pixName,
      pixCity: imp.pixCity || atual.master.ideiasNovas.pixCity,
    },
    taskline: {
      ...atual.master.taskline,
      invoiceForecast: normalizeInvoiceForecast([...faturasMap.values()]),
      invoiceLimits: normalizeInvoiceLimits([...limitesMap.values()]),
    },
  }

  // Apartamento: progresso da obra + encargos pagos (merge por data, sem duplicar)
  if (imp.apartamento) {
    const ap = imp.apartamento
    const hist = new Map(master.financing.jurosObraHistorico.map((h) => [h.date, h]))
    for (const e of ap.encargos) {
      const prev = hist.get(e.date)
      hist.set(e.date, { date: e.date, dueCents: e.dueCents ?? prev?.dueCents ?? e.paidCents, paidCents: e.paidCents })
    }
    const historico = [...hist.values()].sort((a, b) => a.date.localeCompare(b.date))
    const ultimo = historico[historico.length - 1]
    master = { ...master, financing: { ...master.financing,
      obraProgressoPct: ap.obraProgressoPct ?? master.financing.obraProgressoPct,
      jurosObraHistorico: historico,
      jurosObraAtualCents: ultimo ? ultimo.paidCents : master.financing.jurosObraAtualCents,
      jurosObraData: ultimo ? ultimo.date : master.financing.jurosObraData,
      fluxoIncc: master.financing.fluxoIncc ? { ...master.financing.fluxoIncc,
        obraProgressoPct: ap.obraProgressoPct ?? master.financing.fluxoIncc.obraProgressoPct,
        obraProgressoData: ap.obraProgressoData || master.financing.fluxoIncc.obraProgressoData } : master.financing.fluxoIncc,
    } }
  }

  // Consignado: atualiza o item existente do Planejamento 2027, sem duplicar
  let planning = atual.planning
  let consignadoAtualizado = false
  if (imp.consignado) {
    const c = imp.consignado
    const existe = planning.items.some((i) => i.id === 'p27-clt')
    const items = existe
      ? planning.items.map((i) => i.id === 'p27-clt'
        ? { ...i, amountCents: c.amountCents, installments: c.installments, dueDay: c.dueDay, startMonth: c.startMonth, note: c.note || i.note, stopped: false }
        : i)
      : [...planning.items, {
          id: 'p27-clt', name: 'Empréstimo consignado CLT', category: 'Contas', kind: 'parcelada' as const,
          amountCents: c.amountCents, dueDay: c.dueDay, startMonth: c.startMonth, installments: c.installments, note: c.note,
        }]
    // Recalcula as parcelas do consignado (mantém pago/agendado das outras)
    const outras = planning.entries.filter((e) => e.itemId !== 'p27-clt')
    const pagas = new Map(planning.entries.filter((e) => e.itemId === 'p27-clt').map((e) => [e.id, e]))
    const geradas = generateEntries(items.filter((i) => i.id === 'p27-clt'), [])
      .map((e) => { const p = pagas.get(e.id); return p?.paid ? { ...e, paid: true, paidDate: p.paidDate } : e })
    planning = { ...planning, items, entries: [...outras, ...geradas].sort((a, b) => a.dueDate.localeCompare(b.dueDate)) }
    consignadoAtualizado = true
  }

  // Dívidas parceladas: upsert por id no Planejamento, sem duplicar;
  // regenera só as parcelas dessa dívida, preservando as já pagas.
  for (const d of imp.dividas) {
    const existe = planning.items.some((i) => i.id === d.id)
    const items = existe
      ? planning.items.map((i) => i.id === d.id
        ? { ...i, name: d.name, category: d.category || i.category, kind: 'parcelada' as const, amountCents: d.amountCents, installments: d.installments, dueDay: d.dueDay, startMonth: d.startMonth, bank: d.bank || i.bank, note: d.note || i.note, stopped: false }
        : i)
      : [...planning.items, {
          id: d.id, name: d.name, category: d.category || 'Contas', kind: 'parcelada' as const,
          amountCents: d.amountCents, dueDay: d.dueDay, startMonth: d.startMonth, installments: d.installments, bank: d.bank, note: d.note,
        }]
    const outras = planning.entries.filter((e) => e.itemId !== d.id)
    const pagas = new Map(planning.entries.filter((e) => e.itemId === d.id).map((e) => [e.id, e]))
    const geradas = generateEntries(items.filter((i) => i.id === d.id), [])
      .map((e) => { const pg = pagas.get(e.id); return pg?.paid ? { ...e, paid: true, paidDate: pg.paidDate } : e })
    planning = { ...planning, items, entries: [...outras, ...geradas].sort((a, b) => a.dueDate.localeCompare(b.dueDate)) }
  }

  // Evolução de obra: estimativa editável do mês (faixa na nota), sem duplicar
  const ev = imp.apartamento?.evolucaoEstimativa
  if (ev) {
    const nota = ev.note || `Estimativa editável entre R$ ${(ev.minCents / 100).toFixed(2).replace('.', ',')} e R$ ${(ev.maxCents / 100).toFixed(2).replace('.', ',')} — confirmar no boleto da Caixa.`
    const existe = planning.items.some((i) => i.id === 'p27-evolucao-obra')
    const items = existe
      ? planning.items.map((i) => i.id === 'p27-evolucao-obra'
        ? { ...i, kind: 'editavel' as const, amountCents: ev.amountCents, dueDay: ev.dueDay, note: nota, stopped: false } : i)
      : [...planning.items, { id: 'p27-evolucao-obra', name: 'Evolução de obra', category: 'Apartamento',
          kind: 'editavel' as const, amountCents: ev.amountCents, dueDay: ev.dueDay, startMonth: ev.month, note: nota }]
    const entries = planning.entries.map((e) => e.id === `p27-evolucao-obra-${ev.month}` && !e.paid
      ? { ...e, amountCents: ev.amountCents, kind: 'editavel' as const, needsConfirm: true, note: nota } : e)
    planning = { ...planning, items, entries }
  }

  return {
    data, carteira, master, planning,
    resumo: {
      saldos: mudancas.length, pix: Object.keys(imp.pixKeys).length, faturas: imp.faturas.length,
      lancamentosNovos: novos.length, lancamentosIgnorados: imp.txs.length - novos.length,
      consignadoAtualizado, dividas: imp.dividas.length, apartamentoAtualizado: Boolean(imp.apartamento),
    },
  }
}
