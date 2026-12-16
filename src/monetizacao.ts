// 💵 Monetização — vendas e conteúdo (Reels/Stories/Fotos, app e afiliados).
// Tudo é registrado e editado por ele, salvo só neste aparelho (localStorage).
// Começa VAZIO: nenhum ganho é afirmado nem inventado aqui, e nada nesta
// área promete ganho — é só organização do que ele lançar.

export type ContentFormat = 'reels' | 'stories' | 'fotos' | 'outro'
export type Currency = 'USD' | 'BRL'
export type EarningStatus = 'pendente' | 'confirmado' | 'recebido'
export type ContentStatus = 'ideia' | 'roteiro' | 'gravado' | 'postado'
export type SaleChannel = 'app' | 'afiliado' | 'outro'
export type SaleStatus = 'pendente' | 'aprovada' | 'paga' | 'cancelada'
export type GoalBase = 'conteudo' | 'vendas' | 'geral'

/** Ganho de conteúdo lançado por ele (valor na moeda escolhida, em centavos). */
export interface ContentEarning {
  id: string
  format: ContentFormat
  platform: string
  title: string
  date: string // YYYY-MM-DD
  currency: Currency
  amountCents: number
  status: EarningStatus
  notes?: string
}

export interface ContentPlan {
  id: string
  date: string // YYYY-MM-DD
  format: ContentFormat
  platform: string
  title: string
  status: ContentStatus
  notes?: string
}

/** Venda/comissão: comissão por % do valor bruto OU valor manual (centavos). */
export interface SaleRecord {
  id: string
  date: string
  product: string
  channel: SaleChannel
  qty: number
  grossCents: number // valor bruto da venda (BRL)
  commissionPct: number // 0 = usar commissionCents manual
  commissionCents: number
  status: SaleStatus
  notes?: string
}

export interface MoneyGoal {
  id: string
  title: string
  targetCents: number // meta em BRL
  base: GoalBase
  deadline?: string
}

export interface CustomIdea { id: string; title: string; detail?: string; done: boolean }

export interface MonetizacaoState {
  /** Cotação editável: quantos BRL vale 1 USD. Ele ajusta; não é cotação ao vivo. */
  usdBrlRate: number
  earnings: ContentEarning[]
  plans: ContentPlan[]
  sales: SaleRecord[]
  goals: MoneyGoal[]
  ideasDone: string[]
  customIdeas: CustomIdea[]
}

export const MONETIZACAO_KEY = 'financekr-monetizacao-v1'

/** Estado inicial vazio. A cotação inicial é só um número editável para a
 *  conta funcionar — ele troca pela cotação do dia; não afirma ganho nenhum. */
export const defaultMonetizacao = (): MonetizacaoState => ({
  usdBrlRate: 5,
  earnings: [], plans: [], sales: [], goals: [], ideasDone: [], customIdeas: [],
})

export const FORMATS: [ContentFormat, string][] = [
  ['reels', '🎬 Reels'], ['stories', '⭕ Stories'], ['fotos', '📸 Fotos'], ['outro', '✨ Outro'],
]
export const formatLabel = (f: ContentFormat) => FORMATS.find(([id]) => id === f)?.[1] || f
export const EARNING_STATUS: [EarningStatus, string][] = [
  ['pendente', '⏳ Pendente'], ['confirmado', '✅ Confirmado'], ['recebido', '💰 Recebido'],
]
export const CONTENT_STATUS: [ContentStatus, string][] = [
  ['ideia', '💡 Ideia'], ['roteiro', '📝 Roteiro'], ['gravado', '🎥 Gravado'], ['postado', '🚀 Postado'],
]
export const SALE_CHANNELS: [SaleChannel, string][] = [
  ['app', '📱 Venda do app'], ['afiliado', '🔗 Afiliado'], ['outro', '🛒 Outro'],
]
export const SALE_STATUS: [SaleStatus, string][] = [
  ['pendente', '⏳ Pendente'], ['aprovada', '✅ Aprovada'], ['paga', '💰 Paga'], ['cancelada', '🚫 Cancelada'],
]
export const GOAL_BASES: [GoalBase, string][] = [
  ['conteudo', '🎬 Conteúdo'], ['vendas', '🛒 Vendas/comissões'], ['geral', '💵 Geral (tudo)'],
]

const cents = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : 0)
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const dateOk = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(str(v)) ? str(v) : '')
const pick = <T extends string>(v: unknown, allowed: T[], fallback: T): T =>
  (allowed.includes(v as T) ? (v as T) : fallback)
const idOk = (v: unknown) => str(v) || `mon-${Math.random().toString(36).slice(2, 10)}`

export const sanitizeRate = (v: unknown): number =>
  (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 1000 ? Math.round(v * 10000) / 10000 : 5)

/** Aceita "5,25" / "5.25" / "R$ 5,25" como cotação. 0 se não der para ler. */
export function parseRate(s: string): number {
  const n = Number(String(s).replace(/[^\d.,]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 && n <= 1000 ? Math.round(n * 10000) / 10000 : 0
}

/** Completa registros antigos/importados sem apagar nada. */
export function normalizeMonetizacao(raw: unknown): MonetizacaoState {
  const base = defaultMonetizacao()
  if (!raw || typeof raw !== 'object') return base
  const r = raw as Partial<MonetizacaoState>
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v.filter((x) => x && typeof x === 'object') as T[]) : [])
  return {
    usdBrlRate: sanitizeRate(r.usdBrlRate),
    earnings: arr<Partial<ContentEarning>>(r.earnings).map((e) => ({
      id: idOk(e.id), format: pick(e.format, ['reels', 'stories', 'fotos', 'outro'], 'reels'),
      platform: str(e.platform), title: str(e.title), date: dateOk(e.date),
      currency: pick(e.currency, ['USD', 'BRL'], 'BRL'), amountCents: cents(e.amountCents),
      status: pick(e.status, ['pendente', 'confirmado', 'recebido'], 'pendente'),
      notes: str(e.notes) || undefined,
    })),
    plans: arr<Partial<ContentPlan>>(r.plans).map((p) => ({
      id: idOk(p.id), date: dateOk(p.date), format: pick(p.format, ['reels', 'stories', 'fotos', 'outro'], 'reels'),
      platform: str(p.platform), title: str(p.title),
      status: pick(p.status, ['ideia', 'roteiro', 'gravado', 'postado'], 'ideia'),
      notes: str(p.notes) || undefined,
    })),
    sales: arr<Partial<SaleRecord>>(r.sales).map((s) => ({
      id: idOk(s.id), date: dateOk(s.date), product: str(s.product),
      channel: pick(s.channel, ['app', 'afiliado', 'outro'], 'afiliado'),
      qty: typeof s.qty === 'number' && s.qty > 0 ? Math.round(s.qty) : 1,
      grossCents: cents(s.grossCents),
      commissionPct: typeof s.commissionPct === 'number' && s.commissionPct > 0 && s.commissionPct <= 100
        ? Math.round(s.commissionPct * 100) / 100 : 0,
      commissionCents: cents(s.commissionCents),
      status: pick(s.status, ['pendente', 'aprovada', 'paga', 'cancelada'], 'pendente'),
      notes: str(s.notes) || undefined,
    })),
    goals: arr<Partial<MoneyGoal>>(r.goals).map((g) => ({
      id: idOk(g.id), title: str(g.title), targetCents: cents(g.targetCents),
      base: pick(g.base, ['conteudo', 'vendas', 'geral'], 'geral'),
      deadline: dateOk(g.deadline) || undefined,
    })),
    ideasDone: Array.isArray(r.ideasDone) ? r.ideasDone.filter((x) => typeof x === 'string') : [],
    customIdeas: arr<Partial<CustomIdea>>(r.customIdeas).map((i) => ({
      id: idOk(i.id), title: str(i.title), detail: str(i.detail) || undefined, done: i.done === true,
    })),
  }
}

// ---------- Conversão USD <-> BRL (cotação editável dele) ----------
export const usdToBrlCents = (usdCents: number, rate: number) =>
  Math.round(Math.max(0, usdCents) * sanitizeRate(rate))
export const brlToUsdCents = (brlCents: number, rate: number) =>
  Math.round(Math.max(0, brlCents) / sanitizeRate(rate))
export const earningBrlCents = (e: ContentEarning, rate: number) =>
  e.currency === 'USD' ? usdToBrlCents(e.amountCents, rate) : Math.max(0, e.amountCents)
export const usd = (centsValue: number) =>
  (centsValue / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' })

// ---------- Totais de conteúdo ----------
export interface ContentTotals {
  totalBrlCents: number; receivedBrlCents: number; pendingBrlCents: number
  totalUsdCents: number; count: number
  byFormatBrl: Record<ContentFormat, number>
  monthBrlCents: number
}

/** Só soma o que ele lançou. Mês = YYYY-MM (pelo campo date). */
export function contentTotals(earnings: ContentEarning[], rate: number, month: string): ContentTotals {
  const byFormatBrl: Record<ContentFormat, number> = { reels: 0, stories: 0, fotos: 0, outro: 0 }
  let total = 0, received = 0, usdTotal = 0, monthTotal = 0
  for (const e of earnings) {
    const brlValue = earningBrlCents(e, rate)
    total += brlValue
    byFormatBrl[e.format] += brlValue
    if (e.status === 'recebido') received += brlValue
    if (e.currency === 'USD') usdTotal += Math.max(0, e.amountCents)
    if (e.date.slice(0, 7) === month) monthTotal += brlValue
  }
  return {
    totalBrlCents: total, receivedBrlCents: received, pendingBrlCents: total - received,
    totalUsdCents: usdTotal, count: earnings.length, byFormatBrl, monthBrlCents: monthTotal,
  }
}

// ---------- Vendas / comissões ----------
/** Comissão da venda: % sobre o bruto (× quantidade) ou valor manual. */
export const saleCommissionCents = (s: SaleRecord): number => {
  if (s.status === 'cancelada') return 0
  if (s.commissionPct > 0) return Math.round(s.grossCents * Math.max(1, s.qty) * s.commissionPct / 100)
  return Math.max(0, s.commissionCents)
}

export interface SalesTotals {
  grossCents: number; commissionCents: number
  paidCents: number; approvedCents: number; pendingCents: number
  count: number; qty: number; monthCommissionCents: number
}

export function salesTotals(sales: SaleRecord[], month: string): SalesTotals {
  const active = sales.filter((s) => s.status !== 'cancelada')
  const sum = (list: SaleRecord[]) => list.reduce((a, s) => a + saleCommissionCents(s), 0)
  return {
    grossCents: active.reduce((a, s) => a + s.grossCents * Math.max(1, s.qty), 0),
    commissionCents: sum(active),
    paidCents: sum(active.filter((s) => s.status === 'paga')),
    approvedCents: sum(active.filter((s) => s.status === 'aprovada')),
    pendingCents: sum(active.filter((s) => s.status === 'pendente')),
    count: active.length,
    qty: active.reduce((a, s) => a + Math.max(1, s.qty), 0),
    monthCommissionCents: sum(active.filter((s) => s.date.slice(0, 7) === month)),
  }
}

// ---------- Metas ----------
/** Progresso da meta pelo que já foi RECEBIDO/PAGO (não pelo prometido). */
export function goalProgress(goal: MoneyGoal, content: ContentTotals, sales: SalesTotals) {
  const currentCents = goal.base === 'conteudo' ? content.receivedBrlCents
    : goal.base === 'vendas' ? sales.paidCents
    : content.receivedBrlCents + sales.paidCents
  const pct = goal.targetCents > 0 ? Math.min(100, Math.round(currentCents / goal.targetCents * 1000) / 10) : 0
  return { currentCents, pct, remainingCents: Math.max(0, goal.targetCents - currentCents), done: goal.targetCents > 0 && currentCents >= goal.targetCents }
}

// ---------- Calendário de conteúdo ----------
export const sortPlans = (plans: ContentPlan[]) =>
  [...plans].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || a.title.localeCompare(b.title))

/** Próximos conteúdos não postados a partir de hoje (inclui atrasados). */
export function upcomingPlans(plans: ContentPlan[], _today: string, limit = 14): ContentPlan[] {
  // Ordenado por data: atrasado (antes de hoje) aparece primeiro de propósito.
  return sortPlans(plans.filter((p) => p.status !== 'postado')).slice(0, Math.max(0, limit))
}

export const planLate = (p: ContentPlan, today: string) => p.status !== 'postado' && !!p.date && p.date < today

// ---------- Ideias (sem promessa de ganho: são ideias de conteúdo/venda) ----------
export interface SaleIdea { id: string; category: 'app' | 'afiliado' | 'conteudo'; title: string; hook: string; cta: string }

export const SALE_IDEAS: SaleIdea[] = [
  { id: 'app-antes-depois', category: 'app', title: 'Antes x depois do controle do mês', hook: '“Eu não sabia pra onde ia meu dinheiro. Olha o que mudou quando comecei a lançar tudo.”', cta: 'Mostrar a tela do app e deixar o link na bio.' },
  { id: 'app-1-minuto', category: 'app', title: 'Lançando um gasto em 1 minuto', hook: 'Gravar a tela lançando um gasto real do dia, sem enrolação.', cta: '“Quer fazer igual? Link na bio.”' },
  { id: 'app-reserva', category: 'app', title: 'Diário da reserva (só o seu progresso real)', hook: 'Contar o hábito de guardar um pouco por semana, mostrando só o seu progresso.', cta: 'Convidar a acompanhar e conhecer o app.' },
  { id: 'app-duvida', category: 'app', title: 'Respondendo dúvida de seguidor', hook: 'Pegar uma dúvida real dos comentários e responder mostrando a função no app.', cta: 'Fixar o comentário com o link.' },
  { id: 'app-bastidores', category: 'app', title: 'Bastidores: função nova do app', hook: 'Mostrar uma função que acabou de entrar e pra que ela serve no dia a dia.', cta: 'Pedir opinião nos comentários + link na bio.' },
  { id: 'afi-uso-real', category: 'afiliado', title: 'Produto em uso real em casa', hook: 'Usar o produto de verdade por 15–30s, mostrando o problema que ele resolve.', cta: '“Tá no link da bio” + Stories com o link.' },
  { id: 'afi-comparacao', category: 'afiliado', title: 'Vale a pena? Prós e contras honestos', hook: 'Falar 2 pontos bons e 1 ponto fraco — honestidade gera confiança.', cta: 'Link na bio pra quem quiser conferir preço/tamanho.' },
  { id: 'afi-unboxing', category: 'afiliado', title: 'Chegou! Abrindo e testando', hook: 'Abrir a caixa e testar na hora, reação real.', cta: 'Stories com link logo depois do Reels.' },
  { id: 'afi-top3', category: 'afiliado', title: 'Top 3 achadinhos da semana', hook: 'Carrossel ou Reels rápido com os 3 itens mais úteis da semana.', cta: 'Um link por item nos Stories.' },
  { id: 'con-enquete', category: 'conteudo', title: 'Enquete nos Stories', hook: '“Você controla seus gastos? Sim / Nem um pouco” — e responder quem votou.', cta: 'Conversar no direct sem forçar venda.' },
  { id: 'con-rotina', category: 'conteudo', title: 'Rotina real de quem trabalha o dia todo', hook: 'Mostrar um pedaço do dia e onde entra o cuidado com o dinheiro.', cta: 'Conectar com o app só no final, leve.' },
  { id: 'con-erro', category: 'conteudo', title: 'Um erro que eu já cometi com dinheiro', hook: 'História curta e verdadeira; o aprendizado vale mais que o produto.', cta: 'Perguntar: “já aconteceu com você?”' },
]

// ---------- localStorage (só neste aparelho) ----------
type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

export function loadMonetizacao(storage?: StorageLike): MonetizacaoState {
  try {
    const store = storage || (typeof localStorage !== 'undefined' ? localStorage : undefined)
    const raw = store?.getItem(MONETIZACAO_KEY)
    return raw ? normalizeMonetizacao(JSON.parse(raw)) : defaultMonetizacao()
  } catch { return defaultMonetizacao() }
}

export function saveMonetizacao(state: MonetizacaoState, storage?: StorageLike): boolean {
  try {
    const store = storage || (typeof localStorage !== 'undefined' ? localStorage : undefined)
    if (!store) return false
    store.setItem(MONETIZACAO_KEY, JSON.stringify(state))
    return true
  } catch { return false }
}
