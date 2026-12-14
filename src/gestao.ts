// FINANCEKR PRO MAX — 10 Ideias de Gestão Financeira (aprovadas 13/12/2026)
// Motor puro e testável: tudo calculado dos dados reais do aparelho
// (lançamentos, contas, caixinhas e Planejamento 2027). Nada inventado.
import { brl, categoryTotals, monthKey, monthTotals, reserveTotal, totalBalance, type AppData } from './lib'
import { debtsOf, type Planning2027 } from './planning2027'
import type { CdiBank } from './cdi'

export interface PriceItem { id: string; product: string; store: string; priceCents: number; qty: number; unit: string; date: string }
export interface VaultDoc { id: string; name: string; kind: string; expires: string; note: string }
export interface GestaoState {
  envelopes: Record<string, number> // categoria -> orçamento do mês (centavos)
  prices: PriceItem[]
  vault: VaultDoc[]
  debtExtraCents: number
  autoBackup: boolean
  lastBackupAt: string
  challenge7Start: string
  challenge7Days: number[]
  cdiBanks: CdiBank[] // Radar CDI: %CDI editável por banco (informado por ele)
  piggy: { initialCents:number; monthlyCents:number; pctCdi:number; years:number } // 🐷 projeção por anos (exemplo editável)
}
export const emptyGestao: GestaoState = {
  envelopes: {}, prices: [], vault: [], debtExtraCents: 0,
  autoBackup: true, lastBackupAt: '', challenge7Start: '', challenge7Days: [], cdiBanks: [],
  piggy: { initialCents: 5000000, monthlyCents: 100000, pctCdi: 100, years: 6 }, // valores da imagem de exemplo, editáveis
}
export const normalizeGestao = (g?: Partial<GestaoState> | null): GestaoState => ({ ...emptyGestao, ...(g || {}), piggy: { ...emptyGestao.piggy, ...((g || {}).piggy || {}) } })

const dayMs = 86400000
export const daysBetween = (fromISO: string, toISO: string) =>
  Math.round((new Date(toISO + 'T12:00:00').getTime() - new Date(fromISO + 'T12:00:00').getTime()) / dayMs)
const addDays = (iso: string, n: number) => {
  const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

// 1. Radar de Vencimentos — despesas a pagar + Planejamento 2027, sem duplicar.
export interface RadarItem { name: string; amountCents: number; dueDate: string; daysLeft: number; status: 'vencido' | 'hoje' | 'urgente' | 'semana' | 'mes'; source: string }
export function radarVencimentos(data: AppData, planning: Planning2027, today: string, horizonDays = 30): RadarItem[] {
  const limit = addDays(today, horizonDays)
  const seen = new Set<string>()
  const out: RadarItem[] = []
  const push = (name: string, amountCents: number, dueDate: string, source: string) => {
    if (!dueDate || dueDate > limit) return
    const key = `${name.toLowerCase().trim()}|${amountCents}|${dueDate}`
    if (seen.has(key)) return
    seen.add(key)
    const daysLeft = daysBetween(today, dueDate)
    out.push({ name, amountCents, dueDate, daysLeft, source,
      status: daysLeft < 0 ? 'vencido' : daysLeft === 0 ? 'hoje' : daysLeft <= 3 ? 'urgente' : daysLeft <= 7 ? 'semana' : 'mes' })
  }
  for (const t of data.txs) if (t.type === 'despesa' && !t.paid) push(t.description, t.amountCents, t.dueDate || t.date, 'Minhas Despesas')
  for (const e of planning.entries) if (!e.paid && !e.deleted) push(e.name, e.amountCents, e.dueDate, 'Planejamento 2027')
  return out.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || b.amountCents - a.amountCents)
}

// 2. Previsão de Saldo — saldo das contas − a pagar até o fim do mês + a receber.
export function previsaoSaldo(data: AppData, planning: Planning2027, today: string) {
  const month = monthKey(today)
  const balance = totalBalance(data.accounts)
  const radar = radarVencimentos(data, planning, today, 31).filter((r) => monthKey(r.dueDate) === month || r.daysLeft < 0)
  const aPagar = radar.reduce((s, r) => s + r.amountCents, 0)
  const aReceber = data.txs.filter((t) => t.type === 'receita' && !t.paid && monthKey(t.date) === month)
    .reduce((s, t) => s + t.amountCents, 0)
  const projected = balance - aPagar + aReceber
  const lastDay = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()
  const daysLeft = Math.max(1, lastDay - Number(today.slice(8, 10)) + 1)
  return { balance, aPagar, aReceber, projected, daysLeft,
    perDayCents: Math.floor(Math.max(0, projected) / daysLeft),
    status: projected < 0 ? '🔴 Previsão negativa: segure gastos e priorize vencimentos.' : projected < balance * 0.2 ? '🟠 Apertado: sobra pouco até o fim do mês.' : '🟢 Saudável: previsão positiva até o fim do mês.' }
}

// 3. Quitar Dívida Inteligente — bola de neve: menor saldo primeiro.
export function quitarDivida(planning: Planning2027, extraMonthlyCents: number) {
  const debts = debtsOf(planning).filter((d) => !d.quitada)
    .sort((a, b) => a.remainingCents - b.remainingCents)
  const totalRemaining = debts.reduce((s, d) => s + d.remainingCents, 0)
  const monthlyNow = debts.reduce((s, d) => s + d.amountCents, 0)
  const monthsNow = debts.length ? Math.max(...debts.map((d) => d.remainingInstallments)) : 0
  const withExtra = monthlyNow + Math.max(0, extraMonthlyCents)
  const monthsWithExtra = withExtra > 0 ? Math.ceil(totalRemaining / withExtra) : monthsNow
  return { debts, totalRemaining, monthlyNow, monthsNow, monthsWithExtra,
    monthsSaved: Math.max(0, monthsNow - monthsWithExtra),
    first: debts[0] || null }
}

// 4. Envelopes do Mês — orçamento por categoria × gasto real do mês.
export function envelopesDoMes(data: AppData, budgets: Record<string, number>, month: string) {
  const spent = new Map(categoryTotals(data.txs, month).map((c) => [c.category, c.cents]))
  const cats = [...new Set([...Object.keys(budgets), ...spent.keys()])]
  return cats.map((category) => {
    const budgetCents = budgets[category] || 0
    const spentCents = spent.get(category) || 0
    return { category, budgetCents, spentCents, leftCents: budgetCents - spentCents,
      pct: budgetCents > 0 ? Math.round((spentCents / budgetCents) * 100) : 0 }
  }).sort((a, b) => b.spentCents - a.spentCents)
}

// 5. Scanner de Preços — compara preço por unidade; menor vence.
export const unitPriceCents = (p: PriceItem) => (p.qty > 0 ? Math.round(p.priceCents / p.qty) : p.priceCents)
export function bestPrice(prices: PriceItem[], product: string): PriceItem | null {
  const list = prices.filter((p) => p.product.toLowerCase().trim() === product.toLowerCase().trim())
  if (!list.length) return null
  return [...list].sort((a, b) => unitPriceCents(a) - unitPriceCents(b))[0]
}

// 6. Cofre de Documentos — validades próximas primeiro.
export function vaultAlerts(vault: VaultDoc[], today: string, days = 30) {
  return vault.filter((d) => d.expires && daysBetween(today, d.expires) <= days)
    .sort((a, b) => a.expires.localeCompare(b.expires))
}

// 7. Relatório Mensal em PDF — HTML pronto para imprimir/salvar em PDF.
export function monthlyReportHtml(data: AppData, planning: Planning2027, month: string, today: string): string {
  const t = monthTotals(data.txs, month)
  const cats = categoryTotals(data.txs, month)
  const radar = radarVencimentos(data, planning, today, 30)
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const rows = data.txs.filter((x) => monthKey(x.date) === month && x.type !== 'transferencia')
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((x) => `<tr><td>${x.date.split('-').reverse().join('/')}</td><td>${esc(x.description)}</td><td>${esc(x.category)}</td><td style="text-align:right;color:${x.type === 'receita' ? '#15803d' : '#b91c1c'}">${x.type === 'receita' ? '+' : '−'} ${brl(x.amountCents)}</td><td>${x.paid ? 'Pago' : 'A pagar'}</td></tr>`).join('')
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>FinanceKR PRO MAX — Relatório ${month}</title>
<style>body{font-family:Arial,sans-serif;margin:32px;color:#111}h1{color:#4c1d95}table{width:100%;border-collapse:collapse;margin:16px 0}td,th{border-bottom:1px solid #ddd;padding:6px;font-size:13px}.cards{display:flex;gap:12px}.card{border:1px solid #ddd;border-radius:10px;padding:12px;flex:1}.card b{font-size:20px}</style></head>
<body><h1>👻 FinanceKR PRO MAX — Relatório mensal</h1><p>Mês: <b>${month.split('-').reverse().join('/')}</b> · gerado em ${today.split('-').reverse().join('/')} com os dados reais do aparelho.</p>
<div class="cards"><div class="card">Receitas<br><b>${brl(t.receitas)}</b></div><div class="card">Despesas<br><b>${brl(t.despesas)}</b></div><div class="card">Saldo do mês<br><b>${brl(t.saldoMes)}</b></div><div class="card">A pagar<br><b>${brl(t.aPagar)}</b></div><div class="card">Reserva nas caixinhas<br><b>${brl(reserveTotal(data.pots))}</b></div></div>
<h2>Gastos por categoria</h2><table>${cats.map((c) => `<tr><td>${esc(c.category)}</td><td style="text-align:right">${brl(c.cents)}</td></tr>`).join('') || '<tr><td>Sem despesas no mês.</td></tr>'}</table>
<h2>Próximos vencimentos (30 dias)</h2><table>${radar.slice(0, 15).map((r) => `<tr><td>${r.dueDate.split('-').reverse().join('/')}</td><td>${esc(r.name)}</td><td style="text-align:right">${brl(r.amountCents)}</td></tr>`).join('') || '<tr><td>Nenhum vencimento próximo.</td></tr>'}</table>
<h2>Lançamentos do mês</h2><table><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Valor</th><th>Status</th></tr>${rows}</table>
<p><small>FinanceKR PRO MAX · Galaxy OS 2027–2030 · Gasparzinho 👻</small></p>
<script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`
}

// 8. Backup Automático — snapshot local semanal + download manual.
export const shouldAutoBackup = (g: GestaoState, nowISO: string, everyDays = 7) =>
  g.autoBackup && (!g.lastBackupAt || daysBetween(g.lastBackupAt.slice(0, 10), nowISO.slice(0, 10)) >= everyDays)

// 9. Desafio 7 Dias — uma missão financeira por dia.
export const CHALLENGE7 = [
  'Anote todos os gastos de hoje, sem exceção',
  'Guarde qualquer valor na caixinha da reserva',
  'Revise as assinaturas e cancele uma que não usa',
  'Compare o preço de um item em 2 lojas antes de comprar',
  'Pague ou agende uma conta antes do vencimento',
  'Dia sem gasto supérfluo: só o essencial',
  'Revise a semana com o Resumo do Gasparzinho',
] as const
export const challenge7Progress = (g: GestaoState) => ({
  done: g.challenge7Days.length, total: 7,
  pct: Math.round((g.challenge7Days.length / 7) * 100),
  complete: g.challenge7Days.length >= 7,
})

// 10. Resumo do Gasparzinho — texto com os números reais, pronto para ouvir/ler.
export function resumoGasparzinho(data: AppData, planning: Planning2027, today: string): string {
  const month = monthKey(today)
  const t = monthTotals(data.txs, month)
  const prev = previsaoSaldo(data, planning, today)
  const radar = radarVencimentos(data, planning, today, 7)
  const debt = quitarDivida(planning, 0)
  const top = categoryTotals(data.txs, month)[0]
  const parts = [
    `Oi, Kleyton! Sou o Gasparzinho 👻 Resumo de ${today.split('-').reverse().join('/')}.`,
    `Saldo nas contas: ${brl(prev.balance)}. Reserva nas caixinhas: ${brl(reserveTotal(data.pots))}.`,
    `Neste mês: receitas ${brl(t.receitas)}, despesas ${brl(t.despesas)}, saldo do mês ${brl(t.saldoMes)}.`,
    top ? `Maior gasto: ${top.category}, ${brl(top.cents)}.` : 'Ainda sem despesas lançadas neste mês.',
    radar.length ? `Atenção: ${radar.length} vencimento(s) em até 7 dias, somando ${brl(radar.reduce((s, r) => s + r.amountCents, 0))}. O próximo é ${radar[0].name}, ${brl(radar[0].amountCents)}, dia ${radar[0].dueDate.split('-').reverse().join('/')}.` : 'Nenhum vencimento nos próximos 7 dias. 🎉',
    `Previsão até o fim do mês: ${brl(prev.projected)} (cerca de ${brl(prev.perDayCents)} por dia).`,
    debt.totalRemaining > 0 ? `Dívidas parceladas restantes: ${brl(debt.totalRemaining)}${debt.first ? `; a menor é ${debt.first.name}, boa para quitar primeiro` : ''}.` : 'Sem dívidas parceladas no planejamento. 🎉',
  ]
  return parts.join(' ')
}

export const GESTAO_IDEAS = [
  ['📡', 'Radar de Vencimentos'], ['🔮', 'Previsão de Saldo'], ['🧠', 'Quitar Dívida Inteligente'],
  ['✉️', 'Envelopes do Mês'], ['🏷️', 'Scanner de Preços'], ['🔐', 'Cofre de Documentos'],
  ['📄', 'Relatório Mensal em PDF'], ['💾', 'Backup Automático'], ['🔥', 'Desafio 7 Dias'],
  ['👻', 'Resumo do Gasparzinho'],
] as const
