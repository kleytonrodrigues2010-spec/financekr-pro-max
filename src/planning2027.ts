// FINANCEKR PRO MAX — Financial Planning 2027 / Gestão de Despesas 2027
// Motor puro (testável): cadastro inicial exato, recorrência sem duplicar,
// parcelas com quitação, status, totais, meta diária e duplicidades.

export type PlanKind = 'fixa' | 'variavel' | 'editavel' | 'parcelada' | 'avulsa' | 'reserva' | 'fatura' | 'consorcio' | 'habitacional'
export const KIND_LABEL: Record<PlanKind, string> = {
  fixa: 'Mensal fixa', variavel: 'Mensal variável', editavel: 'Mensal editável', parcelada: 'Parcelada',
  avulsa: 'Avulsa', reserva: 'Reserva financeira', fatura: 'Fatura bancária', consorcio: 'Consórcio',
  habitacional: 'Compromisso habitacional',
}

export interface PlanItem {
  id: string; name: string; category: string; kind: PlanKind; amountCents: number
  dueDay: number; startMonth: string; endMonth?: string
  installments?: number // parcelas restantes a partir de startMonth (parcelada)
  bank?: string; accountId?: string; confirmEachMonth?: boolean; note?: string; stopped?: boolean
}
export type PlanStatus = 'pago' | 'a_vencer' | 'vencido' | 'agendado' | 'aguardando' | 'quitado'
export const STATUS_LABEL: Record<PlanStatus, string> = {
  pago: '🟢 Pago', a_vencer: '🟠 A vencer', vencido: '🔴 Vencido',
  agendado: '🔵 Agendado', aguardando: '🟣 Aguardando confirmação de valor', quitado: '⚪ Quitado',
}

export interface PlanEntry {
  id: string; itemId: string; month: string; name: string; category: string; kind: PlanKind
  amountCents: number; dueDate: string; bank?: string; accountId?: string
  paid?: boolean; paidDate?: string; scheduled?: boolean; needsConfirm?: boolean
  installmentIndex?: number; installmentsTotal?: number
  txId?: string; attachment?: string; deleted?: boolean; note?: string
}

export interface IncomeDetail { salarioCents: number; diariasCents: number; extrasCents: number }
export interface Planning2027 {
  items: PlanItem[]; entries: PlanEntry[]; seeded: boolean
  incomeByMonth: Record<string, number>
  incomeDetailByMonth?: Record<string, IncomeDetail>
  reminders: { daysBefore: number; onDay: boolean }
  sim: { workDays: number; fixedIncomeCents: number; extraIncomeCents: number; collectedCents: number; sundays: boolean; holidays: boolean; restDays: number }
  history: string[]; soundVolume: number; soundOn: boolean
}

const item = (id: string, name: string, category: string, kind: PlanKind, reais: number, dueDay: number, extra: Partial<PlanItem> = {}): PlanItem =>
  ({ id, name, category, kind, amountCents: Math.round(reais * 100), dueDay, startMonth: '2027-01', ...extra })

/** Cadastro inicial exato de janeiro/2027 (19 lançamentos, total R$ 7.274,00). */
export const SEED_ITEMS_2027: PlanItem[] = [
  item('p27-cartao-todos', 'Cartão de Todos', 'Saúde', 'fixa', 35, 1),
  item('p27-clt', 'Empréstimo consignado CLT', 'Contas', 'parcelada', 586.45, 2, { installments: 11, note: 'Parcelas 14/24 a 24/24, vencimento PicPay dia 02, jan a nov/2027 (prints 15/12/2026).' }),
  item('p27-ifood', 'iFood', 'Alimentação', 'variavel', 400, 7),
  item('p27-koin', 'Koin', 'Cartão Koin', 'variavel', 697, 9),
  item('p27-cesar', 'César', 'Outros', 'parcelada', 200, 10, { installments: 3 }),
  item('p27-yes-fibra', 'Yes Fibra', 'Contas', 'fixa', 84, 10),
  item('p27-agua', 'Água', 'Moradia', 'editavel', 70, 10),
  item('p27-netflix', 'Netflix', 'Assinaturas', 'fixa', 52, 12),
  item('p27-evolucao-obra', 'Evolução de obra', 'Apartamento', 'habitacional', 648, 13, { bank: 'Caixa Econômica Federal', note: 'Griffe Club Sapopemba — separada da entrada, do financiamento pós-chaves e do condomínio.' }),
  item('p27-super-som', 'Super Som', 'Contas', 'fixa', 290, 14),
  item('p27-enel', 'Enel', 'Moradia', 'editavel', 170, 14),
  item('p27-ademicon', 'Ademicon Consórcio', 'Investimentos', 'consorcio', 280, 15),
  item('p27-fatura-caixa', 'Fatura Caixa', 'Cartão Caixa', 'fatura', 1900, 17, { bank: 'Caixa Econômica Federal', confirmEachMonth: true, note: 'Recorrência a confirmar — valor de referência, confirme a fatura do mês.' }),
  item('p27-entrada-ap', 'Entrada do apartamento', 'Apartamento', 'habitacional', 462, 20, { note: 'Griffe Club Sapopemba — separada da evolução de obra.' }),
  item('p27-shopee', 'Shopee', 'Outros', 'parcelada', 190, 20, { installments: 3 }),
  item('p27-claro', 'Claro Móvel', 'Contas', 'fixa', 173, 22),
  item('p27-fatura-santander', 'Fatura Santander', 'Cartão Santander', 'fatura', 900, 25, { bank: 'Santander' }),
  item('p27-dimdim', 'Dim-Dim Santander', 'Investimentos', 'reserva', 30, 29, { bank: 'Santander', note: 'Caixinha do Kreito — reserva, não é despesa de consumo.' }),
  item('p27-desafio52', 'Desafio 52 semanas', 'Investimentos', 'reserva', 106, 30, { note: 'Caixinha do Kreito — valor editável conforme o desafio.' }),
]

export const MONTHS_2027 = Array.from({ length: 12 }, (_, i) => `2027-${String(i + 1).padStart(2, '0')}`)
export const MONTH_NAMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const monthLabel = (m: string) => `${MONTH_NAMES[Number(m.slice(5, 7)) - 1]}/${m.slice(0, 4)}`
export const addMonths = (m: string, n: number) => {
  const [y, mo] = m.split('-').map(Number); const t = y * 12 + (mo - 1) + n
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`
}
export const lastDayOfMonth = (m: string) => new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0).getDate()
/** Vencimento inexistente no mês cai no último dia (ajustável manualmente). */
export const dueDateFor = (month: string, day: number) =>
  `${month}-${String(Math.min(day, lastDayOfMonth(month))).padStart(2, '0')}`

/**
 * Gera os compromissos de 2027 sem duplicar (id determinístico item+mês).
 * Parceladas param na última parcela; variáveis/editáveis/a confirmar
 * entram nos meses seguintes como referência aguardando confirmação.
 */
export function generateEntries(items: PlanItem[], existing: PlanEntry[] = []): PlanEntry[] {
  const byId = new Map(existing.map((e) => [e.id, e]))
  const out: PlanEntry[] = []
  for (const it of items) {
    if (it.stopped) continue
    const total = it.kind === 'parcelada' ? (it.installments ?? 1) : 12
    for (let i = 0; i < total; i++) {
      const month = addMonths(it.startMonth, i)
      if (month > '2027-12') break
      if (it.endMonth && month > it.endMonth) break
      const id = `${it.id}-${month}`
      const prev = byId.get(id)
      if (prev) { out.push(prev); continue }
      out.push({
        id, itemId: it.id, month, name: it.name, category: it.category, kind: it.kind,
        amountCents: it.amountCents, dueDate: dueDateFor(month, it.dueDay),
        bank: it.bank, accountId: it.accountId,
        needsConfirm: i > 0 && (it.kind === 'variavel' || it.kind === 'editavel' || it.kind === 'habitacional' || it.kind === 'reserva' || Boolean(it.confirmEachMonth)),
        installmentIndex: it.kind === 'parcelada' ? i + 1 : undefined,
        installmentsTotal: it.kind === 'parcelada' ? total : undefined,
        note: it.note,
      })
    }
  }
  // preserva avulsas/scanner e registros fora da geração
  for (const e of existing) if (!out.some((o) => o.id === e.id)) out.push(e)
  return out.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name))
}

export const emptyPlanning: Planning2027 = {
  items: [], entries: [], seeded: false, incomeByMonth: {}, incomeDetailByMonth: {},
  reminders: { daysBefore: 3, onDay: true },
  sim: { workDays: 22, fixedIncomeCents: 0, extraIncomeCents: 0, collectedCents: 0, sundays: true, holidays: false, restDays: 4 },
  history: [], soundVolume: 0.8, soundOn: true,
}

export function seedPlanning(raw?: Partial<Planning2027> | null): Planning2027 {
  const base: Planning2027 = { ...emptyPlanning, ...(raw || {}),
    reminders: { ...emptyPlanning.reminders, ...(raw?.reminders || {}) },
    sim: { ...emptyPlanning.sim, ...(raw?.sim || {}) } }
  if (!base.seeded) {
    const ids = new Set(base.items.map((i) => i.id))
    base.items = [...SEED_ITEMS_2027.filter((i) => !ids.has(i.id)), ...base.items]
    base.seeded = true
  }
  base.entries = generateEntries(base.items, base.entries || [])
  return base
}

export function entryStatus(e: PlanEntry, today: string, debtQuitada = false): PlanStatus {
  if (e.paid) return 'pago'
  if (debtQuitada) return 'quitado'
  if (e.needsConfirm) return 'aguardando'
  if (e.scheduled) return 'agendado'
  return e.dueDate < today ? 'vencido' : 'a_vencer'
}

export interface MonthSummary {
  total: number; paid: number; pending: number; overdue: number; scheduled: number; awaiting: number
  reserves: number; consumption: number; apartment: number; invoices: number; consorcio: number
  firstHalf: number; secondHalf: number; count: number
}
export function monthSummary(entries: PlanEntry[], month: string, today: string): MonthSummary {
  const list = entries.filter((e) => e.month === month && !e.deleted)
  const sum = (f: (e: PlanEntry) => boolean) => list.filter(f).reduce((s, e) => s + e.amountCents, 0)
  const st = (e: PlanEntry) => entryStatus(e, today)
  return {
    count: list.length,
    total: sum(() => true),
    paid: sum((e) => Boolean(e.paid)),
    pending: sum((e) => !e.paid),
    overdue: sum((e) => st(e) === 'vencido'),
    scheduled: sum((e) => st(e) === 'agendado'),
    awaiting: sum((e) => st(e) === 'aguardando'),
    reserves: sum((e) => e.kind === 'reserva'),
    consumption: sum((e) => e.kind !== 'reserva'),
    apartment: sum((e) => e.kind === 'habitacional'),
    invoices: sum((e) => e.kind === 'fatura'),
    consorcio: sum((e) => e.kind === 'consorcio'),
    firstHalf: sum((e) => Number(e.dueDate.slice(8, 10)) <= 15),
    secondHalf: sum((e) => Number(e.dueDate.slice(8, 10)) > 15),
  }
}

export interface DebtInfo {
  itemId: string; name: string; amountCents: number; totalInstallments: number
  paidInstallments: number; remainingInstallments: number; remainingCents: number
  lastMonth: string; quitada: boolean; progressPct: number
}
export function debtInfo(item: PlanItem, entries: PlanEntry[]): DebtInfo {
  const list = entries.filter((e) => e.itemId === item.id && !e.deleted)
  const total = item.installments ?? list.length
  const paidN = list.filter((e) => e.paid).length
  const remaining = list.filter((e) => !e.paid)
  return {
    itemId: item.id, name: item.name, amountCents: item.amountCents, totalInstallments: total,
    paidInstallments: paidN, remainingInstallments: remaining.length,
    remainingCents: remaining.reduce((s, e) => s + e.amountCents, 0),
    lastMonth: list.length ? list[list.length - 1].month : item.startMonth,
    quitada: remaining.length === 0 && list.length > 0,
    progressPct: total > 0 ? Math.round((paidN / total) * 100) : 0,
  }
}
export const debtsOf = (p: Planning2027) => p.items.filter((i) => i.kind === 'parcelada').map((i) => debtInfo(i, p.entries))

/** Meta diária = restante ÷ dias disponíveis (nunca negativa). */
export function dailyGoal(totalCents: number, fixedCents: number, extraCents: number, collectedCents: number, workDays: number) {
  const remaining = Math.max(0, totalCents - fixedCents - extraCents - collectedCents)
  return { remainingCents: remaining, perDayCents: workDays > 0 ? Math.ceil(remaining / workDays) : remaining }
}

/** Possível duplicidade: mesmo nome parecido + valor igual no mesmo mês. */
export function findDuplicate(entries: PlanEntry[], name: string, amountCents: number, month: string): PlanEntry | undefined {
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').trim()
  return entries.find((e) => !e.deleted && e.month === month && e.amountCents === amountCents &&
    (norm(e.name) === norm(name) || norm(e.name).includes(norm(name)) || norm(name).includes(norm(e.name))))
}

export function planningCsv(entries: PlanEntry[], today: string): string {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
  const rows = entries.filter((e) => !e.deleted).map((e) => [
    e.month, e.dueDate, e.name, e.category, KIND_LABEL[e.kind], e.bank || '',
    (e.amountCents / 100).toFixed(2).replace('.', ','), STATUS_LABEL[entryStatus(e, today)],
    e.installmentIndex ? `${e.installmentIndex}/${e.installmentsTotal}` : '',
  ].map((c) => esc(String(c))).join(';'))
  return ['Mês;Vencimento;Descrição;Categoria;Tipo;Banco;Valor (R$);Status;Parcela', ...rows].join('\n')
}

/** Receita prevista do mês (salário + diárias + extras); cai para o campo antigo. */
export function expectedIncomeCents(p: Planning2027, month: string): number {
  const d = p.incomeDetailByMonth?.[month]
  if (d) return Math.max(0, d.salarioCents) + Math.max(0, d.diariasCents) + Math.max(0, d.extrasCents)
  return Math.max(0, p.incomeByMonth[month] || 0)
}
/** Quanto falta entrar / sobra no mês, em linguagem simples. */
export function incomeOutlook(expectedCents: number, receivedCents: number, commitmentsCents: number) {
  const base = Math.max(expectedCents, receivedCents)
  return {
    hasForecast: expectedCents > 0,
    stillToReceiveCents: Math.max(0, expectedCents - receivedCents),
    leftoverCents: base - commitmentsCents,
    committedPct: base > 0 ? Math.round((commitmentsCents / base) * 100) : 0,
  }
}
