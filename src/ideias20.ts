// FINANCEKR PRO MAX — 20 Ideias Novas (aprovadas 13/12/2026)
// Motor puro e testável: tudo calculado dos dados reais do aparelho
// (lançamentos, contas, caixinhas, Planejamento 2027, Master e Gestão).
// Nada inventado: sem API de loja/banco, comissões e taxas são as que ele
// registra; valores de imagem são exemplo e não entram aqui.
import { monthKey, monthTotals, reserveTotal, totalBalance, type AppData, type Tx } from './lib'
import { debtsOf, type Planning2027 } from './planning2027'
import { diariasCalendar, specialDays, type MasterData, type Rec } from './master'
import type { PriceItem } from './gestao'

export interface PromoWatch { id: string; product: string; targetCents: number; store: string }
export interface TimelineItem { id: string; year: number; title: string }
export interface Ideias20State {
  roundStepCents: number
  roundApplied: Record<string, number> // mês -> troco já guardado (centavos)
  promos: PromoWatch[]
  healthGoalWorkouts: number
  missionDone: Record<string, string[]> // data ISO -> missões feitas
  subsCancel: string[] // assinaturas marcadas para cancelar
  cardLimits: Record<string, number> // cartão -> limite (centavos, informado por ele)
  familyGoalCents: number
  timeline: TimelineItem[]
  shieldDone: string[]
  decimoSplit: { reserva: number; divida: number; ape: number; lazer: number } // %
}
export const emptyIdeias20: Ideias20State = {
  roundStepCents: 500, roundApplied: {}, promos: [], healthGoalWorkouts: 3,
  missionDone: {}, subsCancel: [], cardLimits: {}, familyGoalCents: 0,
  timeline: [], shieldDone: [], decimoSplit: { reserva: 40, divida: 30, ape: 20, lazer: 10 },
}
export const normalizeIdeias20 = (s?: Partial<Ideias20State> | null): Ideias20State => ({
  ...emptyIdeias20, ...(s || {}),
  decimoSplit: { ...emptyIdeias20.decimoSplit, ...(s?.decimoSplit || {}) },
})

export const IDEIAS20 = [
  ['🐷', 'Cofrinho Inteligente'], ['🏗️', 'Mapa da Obra do Apê'], ['🎡', 'Simulador de Consórcio'],
  ['📡', 'Radar de Promoções'], ['💸', 'Comissões ao Vivo'], ['📆', 'Previsão de Diárias'],
  ['🏍️', 'Controle da Moto'], ['🛒', 'Lista de Mercado Esperta'], ['💪', 'Saúde e Treino KR'],
  ['⭐', 'Missão do Dia XP'], ['🧮', 'Calculadora Financeira'], ['🔎', 'Caçador de Assinaturas'],
  ['🏔️', 'Trilha dos R$ 10 Mil'], ['💳', 'Radar de Cartões'], ['🏦', 'Comparador de Bancos'],
  ['🎁', 'Planejador do 13º'], ['🎙️', 'Gasparzinho por Voz'], ['🏠', 'Modo Família'],
  ['🛤️', 'Linha do Tempo 2027–2030'], ['🛡️', 'Escudo Anti-Golpe'],
] as const

// 1. Cofrinho Inteligente — troco de arredondar cada despesa do mês.
export function roundUpTroco(txs: Tx[], month: string, stepCents: number) {
  const step = Math.max(100, stepCents)
  const despesas = txs.filter((t) => t.type === 'despesa' && monthKey(t.date) === month)
  const troco = despesas.reduce((s, t) => s + ((step - (t.amountCents % step)) % step), 0)
  return { trocoCents: troco, count: despesas.length, stepCents: step }
}

// 4. Radar de Promoções — preço guardado × preço-alvo dele.
export function promoStatus(watch: PromoWatch, prices: PriceItem[]) {
  const list = prices.filter((p) => p.product.toLowerCase().trim() === watch.product.toLowerCase().trim())
  const best = list.length ? [...list].sort((a, b) => a.priceCents - b.priceCents)[0] : null
  return { best, hit: Boolean(best && watch.targetCents > 0 && best.priceCents <= watch.targetCents),
    missingCents: best && watch.targetCents > 0 ? Math.max(0, best.priceCents - watch.targetCents) : 0 }
}

// 5. Comissões ao Vivo — registros dele (Shopee/ML/TikTok), sem API inventada.
export const COMMISSION_PLATFORMS = ['Shopee', 'Mercado Livre', 'TikTok Shop', 'Outra'] as const
export function commissionsSummary(items: Rec[], month: string) {
  const sum = (l: Rec[]) => l.reduce((s, i) => s + i.amountCents, 0)
  const received = items.filter((i) => i.status === 'recebido')
  const pending = items.filter((i) => i.status !== 'recebido')
  const byPlatform = COMMISSION_PLATFORMS.map((platform) => ({
    platform,
    cents: sum(items.filter((i) => `${i.title} ${i.extra}`.toLowerCase().includes(platform.toLowerCase().split(' ')[0]))),
  })).filter((p) => p.cents > 0)
  return { totalCents: sum(items), receivedCents: sum(received), pendingCents: sum(pending),
    monthCents: sum(items.filter((i) => monthKey(i.date) === month)), count: items.length, byPlatform }
}

// 6. Previsão de Diárias — próximos domingos/feriados oficiais × valor da diária.
export function diariasForecast(master: MasterData, today: string, daysAhead = 90) {
  const goal = master.ultragaz.diariaGoalCents || 13500
  const limit = new Date(today + 'T12:00:00'); limit.setDate(limit.getDate() + daysAhead)
  const limitISO = limit.toISOString().slice(0, 10)
  const upcoming = [Number(today.slice(0, 4)), Number(today.slice(0, 4)) + 1]
    .flatMap((y) => specialDays(y))
    .filter((d) => d.kind !== 'facultativo' && d.date >= today && d.date <= limitISO)
  const year = diariasCalendar(Number(today.slice(0, 4)), master.ultragaz.diarias, goal)
  return { goalCents: goal, upcoming, upcomingCents: upcoming.length * goal,
    next: upcoming[0] || null, yearPrevistoCents: year.previstoCents, yearRecebidoCents: year.recebidoCents,
    yearPrevistas: year.previstas, yearRecebidas: year.recebidas }
}

// 7. Controle da Moto — gastos reais da categoria Moto.
export function motoSummary(txs: Tx[], month: string) {
  const moto = txs.filter((t) => t.type === 'despesa' && t.category === 'Moto')
  const monthList = moto.filter((t) => monthKey(t.date) === month)
  const fuel = moto.filter((t) => /gasolina|combust/i.test(t.description))
  const sum = (l: Tx[]) => l.reduce((s, t) => s + t.amountCents, 0)
  return { monthCents: sum(monthList), totalCents: sum(moto), count: moto.length,
    fuelCount: fuel.length, fuelAvgCents: fuel.length ? Math.round(sum(fuel) / fuel.length) : 0,
    last: [...moto].sort((a, b) => b.date.localeCompare(a.date))[0] || null }
}

// 10. Missão do Dia XP — missões derivadas do dia real dele.
export const MISSIONS: [string, string, number][] = [
  ['lancar', 'Registrar um gasto ou receita de hoje', 10],
  ['guardar', 'Guardar qualquer valor numa caixinha', 15],
  ['vencimento', 'Conferir os próximos vencimentos', 10],
  ['agua-treino', 'Beber água ou registrar um treino', 10],
  ['desafio', 'Fazer a missão do Desafio 7 Dias', 15],
  ['resumo', 'Ouvir o Resumo do Gasparzinho', 10],
]
export function missionXp(state: Ideias20State, today: string) {
  const xpOf = (ids: string[]) => MISSIONS.filter(([id]) => ids.includes(id)).reduce((s, [, , xp]) => s + xp, 0)
  const todayXp = xpOf(state.missionDone[today] || [])
  const totalXp = Object.values(state.missionDone).reduce((s, ids) => s + xpOf(ids), 0)
  return { todayXp, totalXp, level: Math.floor(totalXp / 100) + 1, levelPct: totalXp % 100 }
}

// 11. Calculadora Financeira — juros compostos e desconto.
export function compoundInterest(initialCents: number, monthlyCents: number, ratePctMonth: number, months: number) {
  const i = ratePctMonth / 100
  let balance = initialCents
  for (let m = 0; m < Math.max(0, months); m++) balance = balance * (1 + i) + monthlyCents
  const invested = initialCents + monthlyCents * Math.max(0, months)
  return { investedCents: invested, finalCents: Math.round(balance), interestCents: Math.round(balance) - invested }
}
export const discountCalc = (priceCents: number, pct: number) => ({
  offCents: Math.round(priceCents * (pct / 100)),
  finalCents: priceCents - Math.round(priceCents * (pct / 100)),
})
export function budget503020(incomeCents: number) {
  return { necessidades: Math.round(incomeCents * 0.5), desejos: Math.round(incomeCents * 0.3), futuro: Math.round(incomeCents * 0.2) }
}

// 12. Caçador de Assinaturas — detector existente + economia ao cancelar.
export function subscriptionHunt(txs: Tx[], cancelNames: string[]) {
  // Detector local (mesma regra do Financial Radar, sem import circular):
  const map = new Map<string, { cents: number; months: Set<string>; isSub: boolean }>()
  for (const t of txs) {
    if (t.type !== 'despesa') continue
    const key = t.description.toLowerCase().trim()
    const cur = map.get(key) || { cents: t.amountCents, months: new Set<string>(), isSub: false }
    cur.months.add(monthKey(t.date)); cur.cents = t.amountCents
    if (t.category === 'Assinaturas') cur.isSub = true
    map.set(key, cur)
  }
  const subs = [...map.entries()].filter(([, v]) => v.months.size >= 2 || v.isSub)
    .map(([name, v]) => ({ name, cents: v.cents, months: v.months.size }))
    .sort((a, b) => b.cents - a.cents)
  const monthly = subs.reduce((s, x) => s + x.cents, 0)
  const saving = subs.filter((x) => cancelNames.includes(x.name)).reduce((s, x) => s + x.cents, 0)
  return { subs, monthlyCents: monthly, yearlyCents: monthly * 12, savingMonthCents: saving, savingYearCents: saving * 12 }
}

// 13. Trilha dos R$ 10 Mil — reserva real nas caixinhas × meta.
export const TRILHA_GOAL_CENTS = 1000000
export function trilha10Mil(data: AppData, monthlyCents: number) {
  const saved = reserveTotal(data.pots)
  const missing = Math.max(0, TRILHA_GOAL_CENTS - saved)
  const milestones = [100000, 250000, 500000, 750000, 1000000].map((goal) => ({ goal, done: saved >= goal }))
  return { savedCents: saved, missingCents: missing, pct: Math.min(100, Math.round((saved / TRILHA_GOAL_CENTS) * 100)),
    milestones, monthsToGoal: monthlyCents > 0 && missing > 0 ? Math.ceil(missing / monthlyCents) : missing === 0 ? 0 : null }
}

// 14. Radar de Cartões — faturas do planejamento + despesas de cartão.
export function cardRadar(data: AppData, planning: Planning2027, limits: Record<string, number>, today: string) {
  const map = new Map<string, { name: string; openCents: number; nextDue: string }>()
  const push = (name: string, cents: number, due: string) => {
    const cur = map.get(name) || { name, openCents: 0, nextDue: '' }
    cur.openCents += cents
    if (due >= today && (!cur.nextDue || due < cur.nextDue)) cur.nextDue = due
    map.set(name, cur)
  }
  for (const e of planning.entries) if (!e.paid && !e.deleted && e.kind === 'fatura') push(e.name, e.amountCents, e.dueDate)
  for (const t of data.txs) if (t.type === 'despesa' && !t.paid && /^cartão/i.test(t.category)) push(t.category, t.amountCents, t.dueDate || t.date)
  return [...map.values()].map((c) => ({ ...c, limitCents: limits[c.name] || 0,
    usePct: limits[c.name] > 0 ? Math.round((c.openCents / limits[c.name]) * 100) : 0 }))
    .sort((a, b) => b.openCents - a.openCents)
}

// 15. Comparador de Bancos — saldos reais das contas.
export function bankCompare(data: AppData) {
  const banks = [...data.accounts].sort((a, b) => b.balanceCents - a.balanceCents)
  return { banks, totalCents: totalBalance(data.accounts), best: banks[0] || null }
}

// 16. Planejador do 13º — proporcional aos meses trabalhados + divisão dele.
export function decimoTerceiro(salaryCents: number, monthsWorked: number, split: Ideias20State['decimoSplit']) {
  const months = Math.max(0, Math.min(12, monthsWorked))
  const total = Math.round((salaryCents * months) / 12)
  const pctSum = split.reserva + split.divida + split.ape + split.lazer
  const part = (pct: number) => (pctSum > 0 ? Math.round((total * pct) / pctSum) : 0)
  return { totalCents: total, months, pctSum,
    parts: { reserva: part(split.reserva), divida: part(split.divida), ape: part(split.ape), lazer: part(split.lazer) } }
}

// 19. Linha do Tempo 2027–2030 — marcos reais + os que ele adicionar.
export function timelineMilestones(data: AppData, master: MasterData, planning: Planning2027, custom: TimelineItem[]) {
  const out: { year: number; title: string; custom?: string }[] = []
  const cofrinho = data.pots.filter((p) => p.id.startsWith('cofrinho-2027-'))
  if (cofrinho.length) out.push({ year: 2027, title: `🐷 Cofrinho 2027 completo: ${cofrinho.length} caixinhas` })
  for (const d of debtsOf(planning).filter((x) => !x.quitada && x.lastMonth))
    out.push({ year: Number(d.lastMonth.slice(0, 4)), title: `✅ Quitar ${d.name} (${d.lastMonth.split('-').reverse().join('/')})` })
  const f = master.financing
  if (f.prazoConstrucaoMeses) out.push({ year: 2029, title: `🏠 Obra do ${f.empreendimento} — prazo de construção de ${f.prazoConstrucaoMeses} meses (conferir entrega no contrato)` })
  if (master.consorcio.prazoMeses) out.push({ year: 2030, title: `🎡 Consórcio: prazo de ${master.consorcio.prazoMeses} meses — seguir lances e assembleias` })
  out.push({ year: 2030, title: '🏔️ Meta Trilha dos R$ 10 Mil de reserva' })
  for (const c of custom) out.push({ year: c.year, title: c.title, custom: c.id })
  return out.filter((m) => m.year >= 2027 && m.year <= 2030).sort((a, b) => a.year - b.year)
}

// 20. Escudo Anti-Golpe — sinais de risco numa mensagem colada (sem clicar em nada).
const SCAM_SIGNS: [RegExp, string][] = [
  [/https?:\/\/|bit\.ly|tinyurl|encurtad/i, 'Tem link — não clique; digite o endereço oficial você mesmo'],
  [/pix|transfer[êe]ncia|deposite|pague agora/i, 'Pede Pix/pagamento com pressa'],
  [/c[óo]digo|senha|token|verifica[çc][ãa]o/i, 'Pede código ou senha — banco nunca pede isso'],
  [/pr[êe]mio|sorteio|ganhou|resgate/i, 'Promete prêmio/resgate fácil'],
  [/urgente|agora|imediat|bloquead|suspens|cancelad/i, 'Usa urgência ou ameaça de bloqueio'],
  [/banco|caixa|nubank|ita[úu]|mercado pago/i, 'Se passa por banco — confira no app oficial'],
]
export function scamCheck(text: string) {
  const signs = SCAM_SIGNS.filter(([re]) => re.test(text)).map(([, label]) => label)
  const score = Math.min(100, signs.length * 25)
  return { signs, score, verdict: !text.trim() ? 'Cole a mensagem suspeita para analisar.'
    : score >= 50 ? '🔴 RISCO ALTO: não clique, não pague, não passe código. Confira no app oficial.'
    : score >= 25 ? '🟠 Cuidado: tem sinal de golpe. Confira pelos canais oficiais antes de qualquer coisa.'
    : '🟢 Nenhum sinal clássico achado — mesmo assim, confira remetente e não clique por impulso.' }
}
export const SHIELD_CHECKLIST: [string, string][] = [
  ['senha-unica', 'Senha diferente em cada banco/app importante'],
  ['dois-fatores', 'Verificação em duas etapas ativada (e-mail, gov.br, bancos)'],
  ['sem-link', 'Nunca clico em link de e-mail/SMS de banco — digito o endereço ou abro o app'],
  ['sem-codigo', 'Nunca passo código que chega por SMS/e-mail para ninguém'],
  ['pix-confere', 'Antes de Pix, confiro nome e valor na tela de confirmação'],
  ['app-oficial', 'Apps só da loja oficial, com o nome certo do banco'],
]

// 2. Mapa da Obra — marcos a partir do financiamento real/editável.
export function obraMap(master: MasterData) {
  const f = master.financing
  const entradaPct = f.entradaParcelasTotal > 0 ? Math.round((f.entradaParcelasPagas / f.entradaParcelasTotal) * 100) : 0
  return { progressoPct: f.obraProgressoPct, pagoCents: f.obraPagoCents, restanteCents: f.obraRestanteCents,
    jurosAtualCents: f.jurosObraAtualCents, entradaPagas: f.entradaParcelasPagas,
    entradaTotal: f.entradaParcelasTotal, entradaPct, empreendimento: f.empreendimento, unidade: f.torreUnidade }
}

// 8/9/18 resumos simples dos dados do Master.
export function marketSummary(master: MasterData) {
  const open = master.market.filter((i) => !i.bought)
  const total = (l: typeof open) => l.reduce((s, i) => s + Math.round(i.qty * i.priceCents), 0)
  return { openCount: open.length, boughtCount: master.market.length - open.length,
    openCents: total(open), exampleCount: master.market.filter((i) => i.example).length }
}
export function healthSummary(master: MasterData, today: string) {
  const weekAgo = new Date(today + 'T12:00:00'); weekAgo.setDate(weekAgo.getDate() - 6)
  const weekISO = weekAgo.toISOString().slice(0, 10)
  const workoutsWeek = master.workouts.filter((w) => w.status === 'feito' && w.date >= weekISO && w.date <= today).length
  const waterGoal = Math.max(1, master.bottleMl * 4)
  return { workoutsWeek, waterMl: master.waterMl, waterGoalMl: waterGoal,
    waterPct: Math.min(100, Math.round((master.waterMl / waterGoal) * 100)) }
}
export function monthIncomeCents(data: AppData, month: string) {
  return monthTotals(data.txs, month).receitas
}
