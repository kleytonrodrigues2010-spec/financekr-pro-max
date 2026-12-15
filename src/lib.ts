export type TxType = 'receita' | 'despesa' | 'transferencia'
export type TxStatus = 'pago' | 'a_vencer' | 'vencido'

export interface Account { id: string; name: string; kind: string; balanceCents: number; color: string }
export interface Tx {
  id: string; type: TxType; description: string; category: string;
  amountCents: number; date: string; dueDate?: string; paid: boolean;
  accountId?: string; toAccountId?: string; createdAt: string;
  /** 📍 Onde foi lançado (local do celular ou escrito na mão) — só no aparelho. */
  place?: import('./local').TxPlace;
  /** 🏷️ Tags livres (Árvore estrutural). */
  tags?: string[];
}
export interface Pot { id: string; name: string; emoji: string; goalCents: number; savedCents: number; destination?: string }
export interface AppData { accounts: Account[]; txs: Tx[]; pots: Pot[]; seededComprovantes20261213?: boolean; seededDiaria20261213?: boolean; seededCofrinho2027?: boolean; pagosSupersomObra20261213?: boolean }


// ── Dados iniciais dos comprovantes/fotos de 13/12/2026 (editáveis) ─────────
// Minhas Despesas dez/2026: total R$ 9.871,28. Na foto o saldo a pagar era
// R$ 9.021,35 (pagos: Cartão de todos, César, empréstimo e dim dim). O
// comprovante da Yes Fibra (paga 09/12) é mais novo que a foto, então ela
// entra paga. Em 13/12 Kleyton confirmou Supersom e Evolução de Obra pagos,
// então o saldo a pagar da lista fica R$ 8.007,77, sem duplicar.
// Koin/César: uma única vez cada (Koin do
// comprovante R$ 696,24 é lançamento distinto do "koin R$ 1.100" da lista).
const seedTx = (id: string, type: TxType, description: string, category: string, amountCents: number, date: string, paid: boolean, dueDate?: string): Tx =>
  ({ id, type, description, category, amountCents, date, dueDate, paid, createdAt: '2026-12-13T00:00:00.000Z' })
export const SEED_TXS_20261213: Tx[] = [
  // Minhas Despesas — dezembro/2026 (lista das fotos)
  seedTx('seed-desp-cartao-de-todos','despesa','Cartão de todos','Contas',3348,'2026-12-01',true),
  seedTx('seed-desp-cesar-2-5','despesa','César 2/5','Outros',20000,'2026-12-01',true),
  seedTx('seed-desp-emprestimo-4-15','despesa','Empréstimo 4/15','Contas',58645,'2026-12-02',true),
  seedTx('seed-desp-netflix','despesa','Netflix','Assinaturas',4490,'2026-12-04',false,'2026-12-04'),
  seedTx('seed-desp-yes-fibra','despesa','Yes Fibra (comprovante pago 09/12)','Contas',8358,'2026-12-09',true,'2026-12-10'),
  seedTx('seed-desp-supersom-4-9','despesa','Supersom 4/9','Contas',29000,'2026-12-13',true,'2026-12-13'),
  seedTx('seed-desp-evolucao-obra','despesa','Evolução de Obra','Apartamento',64000,'2026-12-13',true,'2026-12-13'),
  seedTx('seed-desp-cartao-caixa','despesa','Cartão Caixa','Cartão Caixa',136100,'2026-12-17',false,'2026-12-17'),
  seedTx('seed-desp-koin-lista','despesa','Koin','Cartão Koin',110000,'2026-12-17',false,'2026-12-17'),
  seedTx('seed-desp-claro-movel','despesa','Claro móvel','Contas',17490,'2026-12-22',false,'2026-12-22'),
  seedTx('seed-desp-shopee','despesa','Shopee','Outros',20000,'2026-12-22',false,'2026-12-22'),
  seedTx('seed-desp-entrada-ap-12-36','despesa','Entrada AP parcelado 12/36','Apartamento',46039,'2026-12-25',false,'2026-12-25'),
  seedTx('seed-desp-entrada-anual-ap','despesa','Entrada Anual AP','Apartamento',426658,'2026-12-25',false,'2026-12-25'),
  seedTx('seed-desp-santander','despesa','Santander','Cartão Santander',40000,'2026-12-25',false,'2026-12-25'),
  seedTx('seed-desp-dimdim-8-60','despesa','Dim dim Santander 8/60','Cartão Santander',3000,'2026-12-29',true,'2026-12-29'),
  // Pagamentos efetuados (comprovantes) — Yes Fibra já está acima, sem duplicar
  seedTx('seed-pago-ademicon','despesa','Ademicon Imóveis — consórcio (crédito em processamento)','Investimentos',27811,'2026-12-11',true),
  seedTx('seed-pago-pix-maree','despesa','Pix Maree','Outros',17509,'2026-12-08',true),
  seedTx('seed-pago-boleto-fidc','despesa','Boleto FIDC (venc. 14/12)','Contas',27202,'2026-12-09',true,'2026-12-14'),
  seedTx('seed-pago-koin-pix','despesa','Koin — Pix','Cartão Koin',69624,'2026-12-09',true),
  seedTx('seed-pago-cartoes-caixa-visa','despesa','Cartões Caixa Visa (venc. 17/12)','Cartão Caixa',166925,'2026-12-09',true,'2026-12-17'),
  // Recebido da empresa — último comprovante de dezembro
  seedTx('seed-recebido-empresa-dez','receita','Pix da empresa — Comércio de Gás Nossa Senhora Aparecida','Salário',320000,'2026-12-08',true),
]
export const DEC2026_DESPESAS_IDS = SEED_TXS_20261213.slice(0, 15).map((t) => t.id)
/** Insere os dados iniciais uma única vez (por id), sem duplicar Koin/César. */
const MESES_COFRINHO = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
/** Cofrinho 2027: 12 caixinhas, jan R$100 … dez R$1.200, total R$7.800 (editável). */
export const COFRINHO_2027_POTS: Pot[] = MESES_COFRINHO.map((m, i) => ({
  id: `cofrinho-2027-${String(i + 1).padStart(2, '0')}`, name: `Cofrinho 2027 · ${m}`, emoji: '🐷',
  goalCents: (i + 1) * 10000, savedCents: 0, destination: 'Mercado Pago',
}))
export const cofrinho2027Totals = (pots: Pot[]) => {
  const list = pots.filter((p) => p.id.startsWith('cofrinho-2027-'))
  return { count: list.length, goalCents: list.reduce((a, p) => a + p.goalCents, 0),
    savedCents: list.reduce((a, p) => a + p.savedCents, 0) }
}
export const DIARIA_TX_20261213: Tx = seedTx('seed-diaria-2026-12-13','receita','Diária de domingo — Ultragaz','Trabalho',13500,'2026-12-13',true)
export function mergeSeedData(data: AppData): AppData {
  let txs = data.txs
  if (!data.seededComprovantes20261213) {
    const ids = new Set(txs.map((t) => t.id))
    txs = [...SEED_TXS_20261213.filter((t) => !ids.has(t.id)), ...txs]
  }
  if (!data.seededDiaria20261213 && !txs.some((t) => t.id === DIARIA_TX_20261213.id)) txs = [DIARIA_TX_20261213, ...txs]
  // Kleyton confirmou em 13/12/2026: Supersom e Evolução de Obra pagos hoje.
  // Atualiza os lançamentos já existentes no aparelho, sem duplicar.
  if (!data.pagosSupersomObra20261213) {
    const pagosHoje = new Set(['seed-desp-supersom-4-9', 'seed-desp-evolucao-obra'])
    txs = txs.map((t) => pagosHoje.has(t.id) ? { ...t, paid: true, date: '2026-12-13' } : t)
  }
  let pots = data.pots
  if (!data.seededCofrinho2027) {
    const ids = new Set(pots.map((p) => p.id))
    pots = [...pots, ...COFRINHO_2027_POTS.filter((p) => !ids.has(p.id)).map((p) => ({ ...p }))]
  }
  return { ...data, txs, pots, seededComprovantes20261213: true, seededDiaria20261213: true, seededCofrinho2027: true, pagosSupersomObra20261213: true }
}

export const CATEGORIES = [
  'Alimentação','Aluguel','Moto','Apartamento','Cartão Caixa','Cartão Nubank','Cartão Mercado Pago',
  'Cartão PicPay','Cartão Itaú','Cartão Santander','Cartão Inter','Cartão Koin','Caixa Habitação',
  'Caixa Conta Corrente','Caixa Débito','Lazer','Estudo','Farmácia','Transporte','Mercado','Moradia',
  'Contas','Saúde','Assinaturas','Vestuário','Beleza e Cuidados','Casa e Manutenção','Pets','Viagem',
  'Presentes e Doações','Impostos e Taxas','Investimentos','Trabalho','Trabalho Autônomo','Vendas','Salário','Outros',
]
export const BANK_KINDS = ['Caixa Poupança','Caixa Habitação','Caixa Tem','Itaú','Inter','Mercado Pago','PicPay','Nubank','Santander','C6','Carteira (dinheiro)','Outro']

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
export const brl = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
/** Valor em pt-BR: aceita 10.000,00 · 10.000 · 10,000 · 10000 · 10,50 · 135.00.
 *  Separador seguido de exatamente 3 dígitos é milhar (10,000 = dez mil, não dez). */
export const parseMoney = (s: string): number => {
  let clean = s.replace(/[^\d,.-]/g, '')
  if (!clean) return 0
  const neg = clean.startsWith('-'); clean = clean.replace(/-/g, '')
  const hasDot = clean.includes('.'), hasComma = clean.includes(',')
  if (hasDot && hasComma) {
    // último separador é o decimal: 1.234,56 ou 1,234.56
    if (clean.lastIndexOf(',') > clean.lastIndexOf('.')) clean = clean.replace(/\./g, '').replace(',', '.')
    else clean = clean.replace(/,/g, '')
  } else if (hasComma) {
    const parts = clean.split(',')
    clean = parts.length > 1 && parts[parts.length - 1].length === 3 ? parts.join('') : clean.replace(',', '.')
  } else if (hasDot) {
    const parts = clean.split('.')
    clean = parts.length > 1 && parts[parts.length - 1].length === 3 ? parts.join('') : clean
  }
  const v = parseFloat(clean)
  return Number.isFinite(v) ? (neg ? -1 : 1) * Math.round(v * 100) : 0
}
export const todayISO = () => new Date().toISOString().slice(0, 10)
export const monthKey = (iso: string) => iso.slice(0, 7)

export function txStatus(tx: Tx, today = todayISO()): TxStatus {
  if (tx.paid) return 'pago'
  const due = tx.dueDate || tx.date
  return due < today ? 'vencido' : 'a_vencer'
}

export function monthTotals(txs: Tx[], month: string) {
  let receitas = 0, despesas = 0, despesasPagas = 0, aPagar = 0
  for (const t of txs) {
    if (t.type === 'transferencia') continue
    if (monthKey(t.date) !== month) continue
    if (t.type === 'receita') receitas += t.amountCents
    else {
      despesas += t.amountCents
      if (t.paid) despesasPagas += t.amountCents; else aPagar += t.amountCents
    }
  }
  return { receitas, despesas, despesasPagas, aPagar, saldoMes: receitas - despesas }
}

export function categoryTotals(txs: Tx[], month: string) {
  const map = new Map<string, number>()
  for (const t of txs) {
    if (t.type !== 'despesa' || monthKey(t.date) !== month) continue
    map.set(t.category, (map.get(t.category) || 0) + t.amountCents)
  }
  return [...map.entries()].map(([category, cents]) => ({ category, cents })).sort((a, b) => b.cents - a.cents)
}

/** Aplica o efeito de um lançamento nos saldos das contas. Transferência move sem virar receita/despesa. */
export function applyTxToAccounts(accounts: Account[], tx: Tx, sign: 1 | -1): Account[] {
  return accounts.map((a) => {
    let delta = 0
    if (tx.type === 'receita' && a.id === tx.accountId) delta = tx.amountCents
    if (tx.type === 'despesa' && a.id === tx.accountId && tx.paid) delta = -tx.amountCents
    if (tx.type === 'transferencia') {
      if (a.id === tx.accountId) delta = -tx.amountCents
      if (a.id === tx.toAccountId) delta = tx.amountCents
    }
    return delta ? { ...a, balanceCents: a.balanceCents + sign * delta } : a
  })
}

export const totalBalance = (accounts: Account[]) => accounts.reduce((s, a) => s + a.balanceCents, 0)
export const reserveTotal = (pots: Pot[]) => pots.reduce((s, p) => s + p.savedCents, 0)
export const potProgress = (p: Pot) => (p.goalCents > 0 ? Math.min(100, Math.round((p.savedCents / p.goalCents) * 100)) : 0)

export async function hashPin(pin: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('financekr:' + pin))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export { playSound, playMoneySound, unlockSound, getSoundVolume, setSoundVolume, SOUND_LABELS, type AnySound as SoundKind } from './sounds'

/** Lançar pelo WhatsApp: interpreta "@FinanceKRPRO gastei 23,50 no Uber".
 * Não envia nada sozinho — o app lê a mensagem colada, mostra a revisão e
 * só salva quando o Kleyton confirma. Envio direto automático exigiria a
 * API oficial do WhatsApp (ou mandar para a Pipa, que registra por ele). */
export interface WhatsParsed { type: 'despesa' | 'receita'; description: string; category: string; amountCents: number; kind?: 'vale' }
const WHATS_CATEGORIES: [RegExp, string][] = [
  // Vale da empresa primeiro: "@KR vale almoço 35" é vale (desconta no
  // pagamento), não gasto de alimentação.
  [/\bvale\b|vale[-\s]?almo|adiantamento/, 'Trabalho'],
  // Kleyton (13/12/2026): gasolina é despesa da moto, dentro de transporte.
  [/gasolina|combust|moto|óleo|oleo|pneu/, 'Moto'],
  [/uber|99|ônibus|onibus|metrô|metro|transporte|pedágio|pedagio|estacion/, 'Transporte'],
  [/mercado|feira|açougue|acougue|padaria/, 'Mercado'],
  [/ifood|restaurante|lanche|pizza|comida|almoço|almoco|janta|café|cafe/, 'Alimentação'],
  [/farmácia|farmacia|remédio|remedio|médico|medico|saúde|saude/, 'Saúde'],
  [/aluguel/, 'Aluguel'], [/apartamento|obra|condomínio|condominio/, 'Apartamento'],
  [/netflix|assinatura|spotify|claro|internet|fibra|celular/, 'Assinaturas'],
  [/luz|água|agua|enel|conta/, 'Contas'],
  [/diária|diaria|vale|empresa|ultragaz|trabalho/, 'Trabalho'],
  [/salário|salario|pagamento da empresa/, 'Salário'],
  [/shopee|venda|achadinho|comissão|comissao/, 'Vendas'],
  [/curso|livro|estudo|escola/, 'Estudo'],
  [/cinema|lazer|jogo|futebol/, 'Lazer'],
]
export function parseWhatsAppMessage(text: string): WhatsParsed | null {
  const clean = text.replace(/@financekrpro/gi, '').replace(/@kr\b/gi, '')
    .replace(/\b\d{1,2}[/\-.]\d{1,2}([/\-.]\d{2,4})?\b/g, ' ') // data não é valor ("vale 13/12 35")
    .trim() // formato curto: "@KR gasolina 40"
  const amountMatch = clean.match(/(?:r\$\s*)?(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)/i)
  if (!amountMatch) return null
  const amountCents = parseMoney(amountMatch[1])
  if (amountCents <= 0) return null
  const receita = /\b(recebi|ganhei|entrou|caiu|vendi)\b/i.test(clean)
  let description = clean
    .replace(amountMatch[0], ' ')
    .replace(/\b(gastei|paguei|comprei|recebi|ganhei|entrou|caiu|vendi|reais|real|de|do|da|no|na|com|em|para|por|hoje|ontem)\b/gi, ' ')
    .replace(/\s+/g, ' ').trim()
  if (!description) description = receita ? 'Recebido pelo WhatsApp' : 'Gasto pelo WhatsApp'
  description = description.charAt(0).toUpperCase() + description.slice(1)
  const lower = clean.toLowerCase()
  const category = WHATS_CATEGORIES.find(([re]) => re.test(lower))?.[1] || (receita ? 'Outros' : 'Outros')
  const isVale = /\bvale\b|vale[-\s]?almo|adiantamento/.test(lower)
  if (isVale) description = /almo/.test(lower) ? 'Vale almoço — Empresa' : 'Vale — Empresa'
  return { type: receita ? 'receita' : 'despesa', description, category, amountCents, ...(isVale ? { kind: 'vale' as const } : {}) }
}
