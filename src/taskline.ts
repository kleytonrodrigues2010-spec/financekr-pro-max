// 📆 TaskLine KR + Feriados — as 20 ideias aprovadas em 15/12/2026
// (base: imagens do TaskLine + feriados 2027 que o Kleyton mandou).
// Regra: o que tem, mantém; o que não tem, acrescenta. Nada entra sem
// confirmação dele (revisar transações, diária de feriado, importar extrato).
// Estado fica em master.taskline → entra no backup JSON/nuvem existente.
import { CATEGORIES, brl, categoryTotals, monthKey, monthTotals, parseMoney, todayISO, uid, type Tx } from './lib'
import type { Rec } from './master'
import { normalizeInvoiceForecast, normalizeInvoiceLimits, type InvoiceCardLimit, type InvoiceForecastEntry } from './faturas'

export interface LearnedRule { keyword: string; category: string }
export interface CardInfo { id: string; name: string; closingDay: number; dueDay: number; limitCents: number }
export interface TaskLineState {
  /** Limite por categoria (centavos). 0/ausente = sem meta definida. */
  categoryLimits: Record<string, number>
  /** Meta de gasto do mês (centavos). 0 = sem meta. */
  monthGoalCents: number
  /** Gasparzinho aprende: palavra-chave → categoria (editável). */
  learnedRules: LearnedRule[]
  /** Lançamentos já confirmados na fila de revisão. */
  reviewedIds: string[]
  /** Cartões cadastrados na mão (fechamento/vencimento/limite). */
  cards: CardInfo[]
  /** Resposta dele por data de domingo/feriado: trabalhei ou folguei. */
  holidayAnswers: Record<string, 'trabalhei' | 'folguei'>
  /** Orçamento da ponte de feriado (centavos). */
  bridgeBudgetCents: number
  /** Horário de silêncio da central de lembretes (trabalho). */
  quietStart: string; quietEnd: string
  /** Relatório sem mostrar saldo. */
  reportHideBalance: boolean
  /** Previsão de faturas importada do arquivo privado (valores só no aparelho). */
  invoiceForecast: InvoiceForecastEntry[]
  /** Limites dos cartões (privado, importado ou digitado por ele). */
  invoiceLimits: InvoiceCardLimit[]
}
export const emptyTaskLine: TaskLineState = {
  categoryLimits: {}, monthGoalCents: 0, learnedRules: [], reviewedIds: [], cards: [],
  holidayAnswers: {}, bridgeBudgetCents: 0, quietStart: '08:00', quietEnd: '22:00',
  reportHideBalance: false, invoiceForecast: [], invoiceLimits: [],
}
export function normalizeTaskLine(raw: unknown): TaskLineState {
  const r = (raw || {}) as Partial<TaskLineState>
  return {
    categoryLimits: r.categoryLimits && typeof r.categoryLimits === 'object' ? r.categoryLimits : {},
    monthGoalCents: typeof r.monthGoalCents === 'number' ? r.monthGoalCents : 0,
    learnedRules: Array.isArray(r.learnedRules) ? r.learnedRules.filter((x) => x && x.keyword && x.category) : [],
    reviewedIds: Array.isArray(r.reviewedIds) ? r.reviewedIds.filter((x) => typeof x === 'string') : [],
    cards: Array.isArray(r.cards) ? r.cards.filter((c) => c && c.id && c.name) : [],
    holidayAnswers: r.holidayAnswers && typeof r.holidayAnswers === 'object' ? r.holidayAnswers : {},
    bridgeBudgetCents: typeof r.bridgeBudgetCents === 'number' ? r.bridgeBudgetCents : 0,
    quietStart: r.quietStart || '08:00', quietEnd: r.quietEnd || '22:00',
    reportHideBalance: Boolean(r.reportHideBalance),
    invoiceForecast: normalizeInvoiceForecast(r.invoiceForecast),
    invoiceLimits: normalizeInvoiceLimits(r.invoiceLimits),
  }
}

// ── Datas (sempre meio-dia local, sem virar o dia por fuso) ──────────────
export const parseISO = (iso: string) => new Date(iso + 'T12:00:00')
export const toISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const addDaysISO = (iso: string, n: number) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d) }
export const diffDays = (fromISO: string, toISODate: string) =>
  Math.round((parseISO(toISODate).getTime() - parseISO(fromISO).getTime()) / 86400000)
export const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
export const weekdayName = (iso: string) => WEEKDAYS[parseISO(iso).getDay()]
export const fmtDate = (iso: string) => iso.split('-').reverse().join('/')

// ── 1. Feriados (imagem de 2027 conferida; outros anos calculados) ──────
export interface HolidayKR { date: string; name: string; official: boolean }
/** Feriados do ano igual à imagem que ele mandou (sem Quarta de Cinzas).
 *  Carnaval/Corpus Christi = ponto facultativo (official=false): confirmar na empresa.
 *  Cálculo próprio (Páscoa) para não criar import circular com master.ts;
 *  mesma regra de brHolidays/specialDays já usados nas diárias. */
function easterSunday(year: number) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}
export function holidaysKR(year: number): HolidayKR[] {
  const easter = easterSunday(year)
  const fixed: [string, string][] = [['01-01', 'Ano Novo'], ['04-21', 'Tiradentes'], ['05-01', 'Dia do Trabalho'],
    ['09-07', 'Independência'], ['10-12', 'N. Sra. Aparecida'], ['11-02', 'Finados'],
    ['11-15', 'Proclamação da República'], ['11-20', 'Consciência Negra'], ['12-25', 'Natal']]
  return [
    ...fixed.map(([md, name]) => ({ date: `${year}-${md}`, name, official: true })),
    { date: addDaysISO(easter, -2), name: 'Sexta Santa', official: true },
    { date: addDaysISO(easter, -48), name: 'Carnaval', official: false },
    { date: addDaysISO(easter, -47), name: 'Carnaval', official: false },
    { date: addDaysISO(easter, 60), name: 'Corpus Christi', official: false },
  ].sort((a, b) => a.date.localeCompare(b.date))
}
export const holidayOn = (iso: string): HolidayKR | undefined =>
  holidaysKR(Number(iso.slice(0, 4))).find((h) => h.date === iso)
export function nextHolidays(today = todayISO(), count = 5): (HolidayKR & { inDays: number })[] {
  const year = Number(today.slice(0, 4))
  return [...holidaysKR(year), ...holidaysKR(year + 1)]
    .filter((h) => h.date >= today)
    .slice(0, count)
    .map((h) => ({ ...h, inDays: diffDays(today, h.date) }))
}
export interface Reminder { id: string; icon: string; title: string; detail: string; date: string; kind: string }
/** Lembretes de feriado: 7 dias antes, 1 dia antes e na manhã do feriado. */
export function holidayReminders(today = todayISO()): Reminder[] {
  const out: Reminder[] = []
  for (const h of nextHolidays(today, 3)) {
    const when = `${weekdayName(h.date)} ${fmtDate(h.date)}`
    const facultativo = h.official ? '' : ' (ponto facultativo — confirmar na empresa)'
    if (h.inDays === 0) out.push({ id: `fer-hoje-${h.date}`, icon: '📣', kind: 'feriado', date: h.date,
      title: `Hoje é feriado: ${h.name}`, detail: `${when}${facultativo}. Vai trabalhar e ganhar diária? Responda no card Diária de Feriado.` })
    else if (h.inDays === 1) out.push({ id: `fer-amanha-${h.date}`, icon: '📝', kind: 'feriado', date: h.date,
      title: `Amanhã é feriado: ${h.name}`, detail: `${when}${facultativo}. Vai trabalhar e ganhar diária?` })
    else if (h.inDays <= 7) out.push({ id: `fer-semana-${h.date}`, icon: '🗓️', kind: 'feriado', date: h.date,
      title: `Feriado chegando: ${h.name} em ${h.inDays} dias`, detail: `${when}${facultativo}.` })
  }
  return out
}

// ── 2. Diária de feriado/domingo inteligente ─────────────────────────────
export interface DiariaPendente { date: string; label: string; kind: 'domingo' | 'feriado' | 'facultativo' }
/** Domingos/feriados recentes (últimos 14 dias) e de hoje sem resposta dele
 *  e sem diária registrada. Facultativo entra só para ele confirmar. */
export function pendingDiarias(today: string, diarias: Rec[], answers: Record<string, string>): DiariaPendente[] {
  const from = addDaysISO(today, -14)
  const years = [...new Set([Number(from.slice(0, 4)), Number(today.slice(0, 4))])]
  const map = new Map<string, DiariaPendente>()
  for (let d = from; d <= today; d = addDaysISO(d, 1))
    if (parseISO(d).getDay() === 0) map.set(d, { date: d, label: 'Domingo', kind: 'domingo' })
  for (const y of years) for (const h of holidaysKR(y)) {
    if (h.date < from || h.date > today) continue
    const existing = map.get(h.date)
    if (h.official) map.set(h.date, { date: h.date, label: existing ? `Domingo + ${h.name}` : h.name, kind: 'feriado' })
    else if (!existing) map.set(h.date, { date: h.date, label: h.name, kind: 'facultativo' })
  }
  return [...map.values()]
    .filter((d) => !answers[d.date] && !diarias.some((r) => r.date === d.date))
    .sort((a, b) => b.date.localeCompare(a.date))
}
/** Monta a diária + receita uma única vez (ids fixos por data = sem duplicar). */
export function buildDiariaRecebida(date: string, label: string, kind: string, goalCents: number): { rec: Rec; tx: Tx } {
  const id = `diaria-kr-${date}`
  const rec: Rec = { id, title: `Diária de ${kind === 'domingo' ? 'domingo' : 'feriado'} — Ultragaz`,
    amountCents: goalCents, date, extra: label, status: 'recebido',
    kind: kind === 'domingo' ? 'domingo' : 'feriado', txId: `diaria-tx-${id}` }
  const tx: Tx = { id: rec.txId!, type: 'receita', description: rec.title, category: 'Trabalho',
    amountCents: goalCents, date, paid: true, createdAt: new Date().toISOString() }
  return { rec, tx }
}

// ── 3+4. Revisar transações + Gasparzinho aprende a categoria ────────────
export const needsReview = (t: Tx) => !t.category || t.category === 'Outros' || !CATEGORIES.includes(t.category)
export function reviewQueue(txs: Tx[], reviewedIds: string[]): Tx[] {
  const done = new Set(reviewedIds)
  return txs.filter((t) => t.type !== 'transferencia' && needsReview(t) && !done.has(t.id))
    .sort((a, b) => b.date.localeCompare(a.date))
}
const STOPWORDS = new Set(['pix', 'pagamento', 'compra', 'de', 'do', 'da', 'no', 'na', 'com', 'para', 'recebido', 'enviado', 'transferencia', 'transferência'])
/** Palavra-chave aprendida a partir da descrição (ex.: "Posto Shell" → "posto"). */
export function keywordFrom(description: string): string {
  const words = description.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 3 && !STOPWORDS.has(w))
  return words[0] || description.toLowerCase().trim()
}
export function suggestCategory(description: string, rules: LearnedRule[]): string | null {
  const text = description.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  const rule = rules.find((r) => r.keyword && text.includes(r.keyword.toLowerCase()))
  return rule ? rule.category : null
}
/** Aprende/atualiza regra sem duplicar palavra-chave. */
export function learnRule(rules: LearnedRule[], description: string, category: string): LearnedRule[] {
  const keyword = keywordFrom(description)
  if (!keyword || !category || category === 'Outros') return rules
  return [...rules.filter((r) => r.keyword !== keyword), { keyword, category }]
}

// ── 5. Onde foi seu dinheiro (barra de limite por categoria) ─────────────
export interface CategoryBar { category: string; cents: number; limitCents: number; pct: number; status: 'sem-meta' | 'ok' | 'perto' | 'passou'; overCents: number }
export function categoryBars(txs: Tx[], month: string, limits: Record<string, number>): CategoryBar[] {
  return categoryTotals(txs, month).map(({ category, cents }) => {
    const limitCents = limits[category] || 0
    const pct = limitCents > 0 ? Math.round((cents / limitCents) * 100) : 0
    const status = limitCents <= 0 ? 'sem-meta' : cents > limitCents ? 'passou' : pct >= 80 ? 'perto' : 'ok'
    return { category, cents, limitCents, pct, status, overCents: Math.max(0, cents - limitCents) }
  })
}

// ── 6. Mapa de calor KR 2.0 ──────────────────────────────────────────────
export interface HeatDay { date: string; day: number; cents: number; level: 0 | 1 | 2 | 3 | 4 }
export function heatmapMonth(txs: Tx[], month: string): { days: HeatDay[]; totalCents: number; maxDay: HeatDay | null; avgCents: number; firstWeekday: number } {
  const [y, m] = month.split('-').map(Number)
  const daysInMonth = new Date(y, m, 0).getDate()
  const byDay = new Map<string, number>()
  for (const t of txs) if (t.type === 'despesa' && monthKey(t.date) === month)
    byDay.set(t.date, (byDay.get(t.date) || 0) + t.amountCents)
  const raw = Array.from({ length: daysInMonth }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, '0')}`
    return { date, day: i + 1, cents: byDay.get(date) || 0 }
  })
  const max = Math.max(0, ...raw.map((d) => d.cents))
  const days: HeatDay[] = raw.map((d) => ({ ...d,
    level: (d.cents === 0 || max === 0 ? 0 : d.cents >= max * 0.75 ? 4 : d.cents >= max * 0.5 ? 3 : d.cents >= max * 0.25 ? 2 : 1) as HeatDay['level'] }))
  const totalCents = raw.reduce((a, d) => a + d.cents, 0)
  const spentDays = raw.filter((d) => d.cents > 0).length
  return { days, totalCents, maxDay: max > 0 ? days.find((d) => d.cents === max)! : null,
    avgCents: spentDays ? Math.round(totalCents / spentDays) : 0,
    firstWeekday: new Date(y, m - 1, 1).getDay() }
}

// ── 7. Fim de semana mais caro? ──────────────────────────────────────────
export function weekendCompare(txs: Tx[], month: string) {
  let weekendCents = 0, weekendDays = new Set<string>(), weekdayCents = 0, weekdayDays = new Set<string>()
  for (const t of txs) {
    if (t.type !== 'despesa' || monthKey(t.date) !== month) continue
    const dow = parseISO(t.date).getDay()
    if (dow === 0 || dow === 6) { weekendCents += t.amountCents; weekendDays.add(t.date) }
    else { weekdayCents += t.amountCents; weekdayDays.add(t.date) }
  }
  const weekendAvg = weekendDays.size ? Math.round(weekendCents / weekendDays.size) : 0
  const weekdayAvg = weekdayDays.size ? Math.round(weekdayCents / weekdayDays.size) : 0
  return { weekendCents, weekdayCents, weekendAvg, weekdayAvg,
    ratio: weekdayAvg > 0 ? Math.round((weekendAvg / weekdayAvg) * 10) / 10 : 0 }
}

// ── 8. Meta do mês em anel ───────────────────────────────────────────────
export function monthGoal(txs: Tx[], month: string, goalCents: number) {
  const spentCents = monthTotals(txs, month).despesas
  return { spentCents, goalCents,
    pct: goalCents > 0 ? Math.round((spentCents / goalCents) * 100) : 0,
    overCents: Math.max(0, spentCents - goalCents),
    leftCents: Math.max(0, goalCents - spentCents) }
}

// ── 9. Mês anterior x agora ──────────────────────────────────────────────
export const prevMonthKey = (month: string) => {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 2, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
export function categoryCompare(txs: Tx[], month: string) {
  const now = new Map(categoryTotals(txs, month).map((c) => [c.category, c.cents]))
  const prev = new Map(categoryTotals(txs, prevMonthKey(month)).map((c) => [c.category, c.cents]))
  return [...new Set([...now.keys(), ...prev.keys()])].map((category) => {
    const cents = now.get(category) || 0, prevCents = prev.get(category) || 0
    return { category, cents, prevCents, deltaCents: cents - prevCents,
      deltaPct: prevCents > 0 ? Math.round(((cents - prevCents) / prevCents) * 100) : null }
  }).sort((a, b) => b.cents - a.cents)
}

// ── 10. Áreas KR (sem misturar comissão com salário/diária) ──────────────
export type AreaKR = 'Pessoal' | 'Trabalho' | 'Família' | 'Achadinhos'
export const AREAS: AreaKR[] = ['Pessoal', 'Trabalho', 'Família', 'Achadinhos']
const AREA_BY_CATEGORY: Record<string, AreaKR> = {
  'Trabalho': 'Trabalho', 'Salário': 'Trabalho', 'Trabalho Autônomo': 'Trabalho',
  'Vendas': 'Achadinhos',
  'Apartamento': 'Família', 'Moradia': 'Família', 'Aluguel': 'Família', 'Mercado': 'Família',
  'Casa e Manutenção': 'Família', 'Pets': 'Família', 'Presentes e Doações': 'Família',
  'Caixa Habitação': 'Família',
}
export const areaOf = (t: Tx): AreaKR => AREA_BY_CATEGORY[t.category] || 'Pessoal'
export function areaTotals(txs: Tx[], month: string) {
  return AREAS.map((area) => {
    let receitas = 0, despesas = 0
    for (const t of txs) {
      if (monthKey(t.date) !== month || areaOf(t) !== area) continue
      if (t.type === 'receita') receitas += t.amountCents
      else if (t.type === 'despesa') despesas += t.amountCents
    }
    return { area, receitas, despesas, saldo: receitas - despesas }
  })
}

// ── 12. Faturas num lugar só ─────────────────────────────────────────────
/** Próxima data de um dia do mês (vencimento/fechamento), a partir de hoje. */
export function nextDayOfMonth(day: number, today = todayISO()): string {
  const [y, m] = today.split('-').map(Number)
  const clamp = (yy: number, mm: number) => Math.min(day, new Date(yy, mm, 0).getDate())
  const thisMonth = `${today.slice(0, 7)}-${String(clamp(y, m)).padStart(2, '0')}`
  if (thisMonth >= today) return thisMonth
  const d = new Date(y, m, 1)
  const mk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  return `${mk}-${String(clamp(d.getFullYear(), d.getMonth() + 1)).padStart(2, '0')}`
}
export function cardAlerts(cards: CardInfo[], today = todayISO()) {
  return cards.map((c) => {
    const due = nextDayOfMonth(c.dueDay, today)
    return { card: c, due, inDays: diffDays(today, due), closing: nextDayOfMonth(c.closingDay, today) }
  }).sort((a, b) => a.inDays - b.inDays)
}
/** Faturas que já aparecem nos lançamentos (categorias Cartão X a pagar). */
export function openInvoices(txs: Tx[], today = todayISO()) {
  const map = new Map<string, { category: string; cents: number; due: string; count: number }>()
  for (const t of txs) {
    if (t.type !== 'despesa' || t.paid || !t.category.startsWith('Cartão')) continue
    const due = t.dueDate || t.date
    const cur = map.get(t.category) || { category: t.category, cents: 0, due, count: 0 }
    cur.cents += t.amountCents; cur.count += 1
    if (due < cur.due) cur.due = due
    map.set(t.category, cur)
  }
  return [...map.values()].map((i) => ({ ...i, inDays: diffDays(today, i.due) }))
    .sort((a, b) => a.due.localeCompare(b.due))
}

// ── 13. Relatório em 1 toque ─────────────────────────────────────────────
export function monthReportText(txs: Tx[], month: string, hideBalance: boolean): string {
  const t = monthTotals(txs, month)
  const cats = categoryTotals(txs, month).slice(0, 5)
  const lines = [
    `📊 FINANCEKR PRO MAX — resumo de ${month.split('-').reverse().join('/')}`,
    `Receitas: ${brl(t.receitas)}`,
    `Despesas: ${brl(t.despesas)} (pagas ${brl(t.despesasPagas)} · a pagar ${brl(t.aPagar)})`,
  ]
  if (!hideBalance) lines.push(`Saldo do mês: ${brl(t.saldoMes)}`)
  if (cats.length) lines.push('Onde foi: ' + cats.map((c) => `${c.category} ${brl(c.cents)}`).join(' · '))
  return lines.join('\n')
}

// ── 14. Importar extrato sem senha (OFX/CSV) ─────────────────────────────
export interface ImportedTx { date: string; description: string; amountCents: number; type: 'receita' | 'despesa' }
export function parseOFX(text: string): ImportedTx[] {
  const out: ImportedTx[] = []
  for (const block of text.split(/<STMTTRN>/i).slice(1)) {
    const dt = block.match(/<DTPOSTED>(\d{8})/i)?.[1]
    const amt = block.match(/<TRNAMT>(-?[\d.,]+)/i)?.[1]
    const memo = (block.match(/<MEMO>([^<\n\r]+)/i)?.[1] || block.match(/<NAME>([^<\n\r]+)/i)?.[1] || 'Extrato importado').trim()
    if (!dt || !amt) continue
    const cents = parseMoney(amt.replace('.', ','))
    if (!cents) continue
    out.push({ date: `${dt.slice(0, 4)}-${dt.slice(4, 6)}-${dt.slice(6, 8)}`, description: memo,
      amountCents: Math.abs(cents), type: cents < 0 ? 'despesa' : 'receita' })
  }
  return out
}
export function parseCSVExtrato(text: string): ImportedTx[] {
  const out: ImportedTx[] = []
  for (const line of text.split(/\r?\n/).slice(1)) {
    if (!line.trim()) continue
    const parts = line.split(';').length >= 3 ? line.split(';') : line.split(',')
    // aceita: data;descricao;valor  ou  data;tipo;descricao;categoria;valor (formato do app)
    let date = '', description = '', value = ''
    if (parts.length >= 5) { date = parts[0]; description = parts[2]; value = parts[4] }
    else if (parts.length >= 3) { date = parts[0]; description = parts[1]; value = parts[parts.length - 1] }
    else continue
    const dm = date.trim().match(/(\d{4})-(\d{2})-(\d{2})/) || date.trim().match(/(\d{2})\/(\d{2})\/(\d{4})/)
    if (!dm) continue
    const iso = dm[0].includes('-') ? dm[0] : `${dm[3]}-${dm[2]}-${dm[1]}`
    const cents = parseMoney(value.replace(/"/g, ''))
    if (!cents) continue
    out.push({ date: iso, description: description.replace(/"/g, '').trim() || 'Extrato importado',
      amountCents: Math.abs(cents), type: cents < 0 || /despesa/i.test(parts[1] || '') ? 'despesa' : 'receita' })
  }
  return out
}
/** Converte importados em Tx com categoria sugerida (regra aprendida), sem duplicar. */
export function importedToTxs(items: ImportedTx[], existing: Tx[], rules: LearnedRule[]): { txs: Tx[]; skipped: number } {
  const seen = new Set(existing.map((t) => `${t.date}|${t.amountCents}|${t.description.toLowerCase()}`))
  const txs: Tx[] = []; let skipped = 0
  for (const i of items) {
    const key = `${i.date}|${i.amountCents}|${i.description.toLowerCase()}`
    if (seen.has(key)) { skipped += 1; continue }
    seen.add(key)
    txs.push({ id: uid(), type: i.type, description: i.description,
      category: suggestCategory(i.description, rules) || 'Outros',
      amountCents: i.amountCents, date: i.date, paid: true, createdAt: new Date().toISOString() })
  }
  return { txs, skipped }
}

// ── 17. Compromissos x Patrimônio ────────────────────────────────────────
export function compromissosPatrimonio(txs: Tx[], accountsCents: number, potsCents: number, assetsCents: number, financingCents: number, consorcioCents: number) {
  const aPagar = txs.filter((t) => t.type === 'despesa' && !t.paid).reduce((a, t) => a + t.amountCents, 0)
  const patrimonio = accountsCents + potsCents + assetsCents
  const compromissos = aPagar + financingCents + consorcioCents
  return { aPagar, financingCents, consorcioCents, compromissos,
    accountsCents, potsCents, assetsCents, patrimonio, liquido: patrimonio - compromissos }
}

// ── 18. Ponte de feriado planejada ───────────────────────────────────────
export function nextBridge(today = todayISO()) {
  for (const h of nextHolidays(today, 8)) {
    const dow = parseISO(h.date).getDay()
    if (dow === 2 || dow === 4) { // terça (emenda segunda) ou quinta (emenda sexta)
      const bridgeDay = dow === 2 ? addDaysISO(h.date, -1) : addDaysISO(h.date, 1)
      return { holiday: h, bridgeDay, inDays: h.inDays,
        weeksLeft: Math.max(1, Math.ceil(h.inDays / 7)) }
    }
  }
  return null
}

// ── 19. Vencimento caiu no feriado/fim de semana ─────────────────────────
export function dueOnHoliday(txs: Tx[], today = todayISO(), windowDays = 14): Reminder[] {
  const limit = addDaysISO(today, windowDays)
  return txs.filter((t) => t.type === 'despesa' && !t.paid)
    .map((t) => ({ t, due: t.dueDate || t.date }))
    .filter(({ due }) => due >= today && due <= limit)
    .flatMap(({ t, due }) => {
      const h = holidayOn(due)
      const dow = parseISO(due).getDay()
      if (!h && dow !== 0 && dow !== 6) return []
      const motivo = h ? `feriado (${h.name})` : dow === 0 ? 'domingo' : 'sábado'
      return [{ id: `venc-fer-${t.id}`, icon: '⚠️', kind: 'vencimento', date: due,
        title: `${t.description} vence em ${motivo}`,
        detail: `${brl(t.amountCents)} · vence ${weekdayName(due)} ${fmtDate(due)}. Banco fecha, Pix funciona — antecipe se for boleto.` }]
    })
}

// ── 20. Central de lembretes do Gasparzinho ──────────────────────────────
export function centralReminders(opts: {
  today?: string; txs: Tx[]; diarias: Rec[]; answers: Record<string, string>
  cards: CardInfo[]; monthGoalCents: number
}): Reminder[] {
  const today = opts.today || todayISO()
  const out: Reminder[] = [...holidayReminders(today), ...dueOnHoliday(opts.txs, today)]
  for (const p of pendingDiarias(today, opts.diarias, opts.answers).slice(0, 2))
    out.push({ id: `diaria-pend-${p.date}`, icon: '💰', kind: 'diaria', date: p.date,
      title: `Você trabalhou em ${fmtDate(p.date)} (${p.label})?`,
      detail: 'Responda Trabalhei/Folguei no card Diária de Feriado para a diária entrar certinha.' })
  for (const a of cardAlerts(opts.cards, today).filter((x) => x.inDays <= 3))
    out.push({ id: `fatura-${a.card.id}-${a.due}`, icon: '💳', kind: 'fatura', date: a.due,
      title: `Fatura ${a.card.name} vence ${a.inDays === 0 ? 'hoje' : `em ${a.inDays} dia(s)`}`,
      detail: `Vencimento ${fmtDate(a.due)} · fechamento dia ${a.card.closingDay}.` })
  const goal = monthGoal(opts.txs, monthKey(today), opts.monthGoalCents)
  if (opts.monthGoalCents > 0 && goal.pct >= 80)
    out.push({ id: `meta-${monthKey(today)}`, icon: goal.pct >= 100 ? '🔥' : '🎯', kind: 'meta', date: today,
      title: goal.pct >= 100 ? `Meta do mês passou ${brl(goal.overCents)}` : `Meta do mês em ${goal.pct}%`,
      detail: `Gasto ${brl(goal.spentCents)} de ${brl(goal.goalCents)}.` })
  return out.sort((a, b) => a.date.localeCompare(b.date))
}
/** Está no horário de silêncio? (suporta virar a meia-noite) */
export function inQuietHours(now: Date, start: string, end: string): boolean {
  const cur = now.getHours() * 60 + now.getMinutes()
  const toMin = (s: string) => { const [h, m] = s.split(':').map(Number); return (h || 0) * 60 + (m || 0) }
  const s = toMin(start), e = toMin(end)
  return s <= e ? cur >= s && cur < e : cur >= s || cur < e
}
