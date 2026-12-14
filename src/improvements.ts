import { monthKey, monthTotals, reserveTotal, totalBalance, type AppData, type Tx } from './lib'
import { emptyGestao, type GestaoState } from './gestao'
import { emptyIdeias20, type Ideias20State } from './ideias20'
import { emptyFiscal, type FiscalState } from './fiscal'
import { emptyIdeias40, type Ideias40State } from './ideias40'

export interface DocItem { id: string; name: string; expires: string }
export interface Coupon { id: string; name: string; code: string; expires: string }
export interface Room { id: string; name: string; budgetCents: number; spentCents: number }
export interface CalcEntry { id: string; expr: string; result: number; at: string }
export type LayoutId = 'cards' | 'lista' | 'minimalista' | 'compacto' | 'premium' | 'desktop'
export interface Extras {
  monthlyLimitCents: number; salaryDay: number; hourlyCents: number
  docs: DocItem[]; coupons: Coupon[]; rooms: Room[]
  challengeWeeks: number[]; motoKm: number; motoNextReviewKm: number; layout: LayoutId
  gestao: GestaoState
  calcHistory: CalcEntry[]
  ideias20: Ideias20State
  fiscal: FiscalState
  ideias40: Ideias40State
}
export const emptyExtras: Extras = {
  monthlyLimitCents: 0, salaryDay: 5, hourlyCents: 0,
  docs: [], coupons: [], rooms: [], challengeWeeks: [], motoKm: 0, motoNextReviewKm: 0, layout: 'premium', gestao: emptyGestao, calcHistory: [], ideias20: emptyIdeias20, fiscal: emptyFiscal, ideias40: emptyIdeias40,
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** 1. KR Score 0–1000 a partir dos dados reais: reserva, saldo do mês, contas em dia, limite. */
export function krScore(data: AppData, extras: Extras, month: string): { score: number; parts: { label: string; points: number; max: number }[] } {
  const t = monthTotals(data.txs, month)
  const reserve = reserveTotal(data.pots)
  const overdue = data.txs.filter((x) => x.type === 'despesa' && !x.paid && (x.dueDate || x.date) < new Date().toISOString().slice(0, 10)).length
  const parts = [
    { label: 'Reserva guardada', points: Math.round(clamp(reserve / 1000000, 0, 1) * 300), max: 300 },
    { label: 'Sobrou no mês', points: t.receitas > 0 ? Math.round(clamp(t.saldoMes / t.receitas, 0, 1) * 300) : 0, max: 300 },
    { label: 'Contas em dia', points: Math.max(0, 200 - overdue * 50), max: 200 },
    { label: 'Dentro do limite mensal', points: extras.monthlyLimitCents > 0 ? (t.despesas <= extras.monthlyLimitCents ? 200 : Math.round(clamp(1 - (t.despesas - extras.monthlyLimitCents) / extras.monthlyLimitCents, 0, 1) * 200)) : 100, max: 200 },
  ]
  return { score: parts.reduce((s, p) => s + p.points, 0), parts }
}

/** 2. Time Money: compra em horas de trabalho. */
export const timeMoneyHours = (amountCents: number, hourlyCents: number) => (hourlyCents > 0 ? amountCents / hourlyCents : 0)

/** 3. Purchase Guardian: impacto da compra no saldo e no limite. */
export function purchaseGuardian(data: AppData, extras: Extras, amountCents: number, month: string) {
  const balance = totalBalance(data.accounts)
  const t = monthTotals(data.txs, month)
  const after = balance - amountCents
  const limitUse = extras.monthlyLimitCents > 0 ? ((t.despesas + amountCents) / extras.monthlyLimitCents) * 100 : 0
  const verdict = amountCents <= 0 ? 'Informe o valor.' : after < 0 ? '🔴 Não cabe: ficaria negativo nas contas.' : limitUse > 100 ? '🟠 Cabe no saldo, mas estoura seu limite mensal.' : '🟢 Cabe no saldo e no limite.'
  return { after, limitUse: Math.round(limitUse), verdict }
}

/** 4. Financial Radar: duplicatas prováveis + gastos repetidos. */
export function financialRadar(txs: Tx[]): string[] {
  const alerts: string[] = []
  const seen = new Map<string, Tx>()
  for (const t of txs) {
    if (t.type !== 'despesa') continue
    const key = `${t.description.toLowerCase().trim()}|${t.amountCents}|${t.date}`
    if (seen.has(key)) alerts.push(`Possível duplicata: "${t.description}" no mesmo dia e valor.`)
    seen.set(key, t)
  }
  return [...new Set(alerts)].slice(0, 8)
}

/** 9. Detector de assinaturas: mesma descrição/valor em meses diferentes ou categoria Assinaturas. */
export function subscriptions(txs: Tx[]): { name: string; cents: number; months: number }[] {
  const map = new Map<string, { cents: number; months: Set<string> }>()
  for (const t of txs) {
    if (t.type !== 'despesa') continue
    const key = t.description.toLowerCase().trim()
    const cur = map.get(key) || { cents: t.amountCents, months: new Set<string>() }
    cur.months.add(monthKey(t.date)); cur.cents = t.amountCents
    map.set(key, cur)
  }
  return [...map.entries()]
    .filter(([name, v]) => v.months.size >= 2 || txs.some((t) => t.description.toLowerCase().trim() === name && t.category === 'Assinaturas'))
    .map(([name, v]) => ({ name, cents: v.cents, months: v.months.size }))
    .sort((a, b) => b.cents - a.cents)
}

/** 5. KR Replay: últimos N meses. */
export function replay(txs: Tx[], months = 6) {
  const out: { month: string; receitas: number; despesas: number; saldo: number }[] = []
  const now = new Date()
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const t = monthTotals(txs, key)
    out.push({ month: key, receitas: t.receitas, despesas: t.despesas, saldo: t.saldoMes })
  }
  return out
}

/** 6. Modo Salário + quanto posso gastar por dia. */
export function salaryMode(data: AppData, extras: Extras, today = new Date()) {
  const day = clamp(extras.salaryDay || 5, 1, 28)
  let next = new Date(today.getFullYear(), today.getMonth(), day)
  if (next <= today) next = new Date(today.getFullYear(), today.getMonth() + 1, day)
  const daysLeft = Math.max(1, Math.ceil((next.getTime() - today.getTime()) / 86400000))
  const t = monthTotals(data.txs, monthKey(today.toISOString().slice(0, 10)))
  const available = totalBalance(data.accounts) - t.aPagar
  return { daysLeft, nextISO: next.toISOString().slice(0, 10), perDayCents: Math.floor(Math.max(0, available) / daysLeft), available }
}

/** 7. Semáforo do mês pelo limite (ou receitas). */
export function monthTrafficLight(data: AppData, extras: Extras, month: string) {
  const t = monthTotals(data.txs, month)
  const base = extras.monthlyLimitCents > 0 ? extras.monthlyLimitCents : t.receitas
  const pct = base > 0 ? Math.round((t.despesas / base) * 100) : 0
  const status = base === 0 ? '⚪ Defina um limite mensal para ativar o semáforo.' : pct < 70 ? '🟢 Verde: gastos sob controle.' : pct <= 100 ? '🟠 Amarelo: perto do limite, segure os gastos.' : '🔴 Vermelho: passou do limite.'
  return { pct, status }
}

/** 8. Alerta de fatura/conta vencendo em até 3 dias (e vencidas). */
export function dueSoon(txs: Tx[], todayISODate: string) {
  const limit = new Date(todayISODate + 'T12:00:00'); limit.setDate(limit.getDate() + 3)
  const limitISO = limit.toISOString().slice(0, 10)
  return txs.filter((t) => t.type === 'despesa' && !t.paid && (t.dueDate || t.date) <= limitISO)
    .sort((a, b) => (a.dueDate || a.date).localeCompare(b.dueDate || b.date))
}

/** 10. Simulador de lance do consórcio (estimativa simples, sem promessa). */
export function consorcioBid(creditCents: number, bidPct: number, months: number) {
  const bid = Math.round(creditCents * (bidPct / 100))
  return { bidCents: bid, remainingCents: creditCents - bid, monthlyCents: months > 0 ? Math.round((creditCents - bid) / months) : 0 }
}

/** 14. Desafio 52 semanas: semana N guarda N × base. */
export const challengeTotal = (weeksDone: number[], baseCents = 100) => weeksDone.reduce((s, w) => s + w * baseCents, 0)
export const challengeGoal = (baseCents = 100) => (52 * 53 / 2) * baseCents

/** 12/15. Validades próximas (documentos/cupons). */
export function expiring<T extends { expires: string }>(items: T[], todayISODate: string, days = 30) {
  const limit = new Date(todayISODate + 'T12:00:00'); limit.setDate(limit.getDate() + days)
  const limitISO = limit.toISOString().slice(0, 10)
  return items.filter((i) => i.expires && i.expires <= limitISO).sort((a, b) => a.expires.localeCompare(b.expires))
}

export const AGENTS = [
  ['🎓', 'KR Professor', 'Ensina passo a passo, do zero'],
  ['💻', 'KR Developer', 'Bots, APIs e automações'],
  ['🤖', 'Bot Creator', 'Cria assistentes para você'],
  ['🧩', 'Agent Builder', 'Monta agentes sob medida'],
  ['👔', 'KR CEO', 'Visão de negócio e decisões'],
  ['👥', 'KR RH', 'Escalas, benefícios e férias'],
  ['💡', 'KR Mentor', 'Conselhos e próximos passos'],
  ['📚', 'Bibliotecário', 'Livros, cursos e audiolivros'],
  ['🎧', 'Narrador', 'Resumo falado e audiobooks'],
  ['🎯', 'KR Estratégia', 'Plano 2027 e metas'],
  ['📈', 'KR Investidor', 'Carteira, FIIs e dividendos'],
  ['👻', 'Gasparzinho', 'Seu assistente financeiro'],
] as const

export const LAYOUTS: { id: LayoutId; name: string }[] = [
  { id: 'cards', name: 'Cards' }, { id: 'lista', name: 'Lista' }, { id: 'minimalista', name: 'Minimalista' },
  { id: 'compacto', name: 'Compacto' }, { id: 'premium', name: 'Premium' }, { id: 'desktop', name: 'Desktop' },
]

/** CSV dos lançamentos reais. */
export function txsToCsv(txs: Tx[]): string {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
  const rows = txs.map((t) => [t.date, t.type, esc(t.description), esc(t.category), (t.amountCents / 100).toFixed(2).replace('.', ','), t.paid ? 'pago' : 'a pagar'].join(';'))
  return ['data;tipo;descricao;categoria;valor;status', ...rows].join('\n')
}
