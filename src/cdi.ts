// FINANCEKR PRO MAX — Radar CDI dos bancos online (pedido 13/12/2026)
// CDI atual vem da API pública do Banco Central (SGS série 4389, CDI
// anualizado base 252, % a.a.). A taxa de cada banco (% do CDI do CDB ou
// da caixinha) é editável e informada pelo Kleyton no app do banco —
// nenhuma taxa de banco é inventada aqui.
export const BCB_CDI_URL = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.4389/dados/ultimos/1?formato=json'

export interface CdiBank {
  id: string
  name: string
  product: string // CDB, Caixinha, Conta remunerada…
  pctCdi: number // % do CDI (ex.: 100, 110) — 0 = ainda não informado
  note: string
}

/** Bancos que o Kleyton já usa, sem taxa inventada: ele preenche o %CDI. */
export const DEFAULT_CDI_BANKS: CdiBank[] = [
  'Nubank', 'Mercado Pago', 'Itaú', 'Caixa', 'Santander', 'Inter', 'PicPay', 'C6 Bank',
].map((name, i) => ({ id: `cdi-banco-${i + 1}`, name, product: 'CDB / Caixinha', pctCdi: 0, note: '' }))

export const normalizeCdiBanks = (banks?: CdiBank[] | null): CdiBank[] =>
  Array.isArray(banks) && banks.length ? banks : DEFAULT_CDI_BANKS.map((b) => ({ ...b }))

/** Lê a resposta do BCB: [{ data: '10/12/2026', valor: '13.65' }]. */
export function parseBcbCdi(json: unknown): { annualPct: number; dateBR: string } | null {
  const row = Array.isArray(json) ? json[0] : null
  if (!row || typeof row !== 'object') return null
  const annualPct = parseFloat(String((row as { valor?: unknown }).valor ?? '').replace(',', '.'))
  const dateBR = String((row as { data?: unknown }).data ?? '')
  if (!Number.isFinite(annualPct) || annualPct <= 0 || annualPct > 100) return null
  return { annualPct, dateBR }
}

/** IR regressivo sobre o lucro do CDB (tabela oficial por prazo em dias). */
export const irRatePct = (days: number): number =>
  days <= 180 ? 22.5 : days <= 360 ? 20 : days <= 720 ? 17.5 : 15

export interface CdiSimulation {
  bank: CdiBank
  effectiveAnnualPct: number
  investedCents: number
  grossCents: number
  profitGrossCents: number
  irCents: number
  irPct: number
  netCents: number
  profitNetCents: number
  netMonthlyAvgCents: number
}

/**
 * Simula valor inicial + aporte mensal por N meses a X% do CDI.
 * Rendimento composto mensal equivalente à taxa anual efetiva
 * (CDI anual × %CDI). Estimativa: CDI pode mudar no período.
 */
export function simulateCdi(
  bank: CdiBank, cdiAnnualPct: number, initialCents: number, monthlyCents: number, months: number,
): CdiSimulation {
  const m = Math.max(1, Math.round(months))
  const effectiveAnnualPct = cdiAnnualPct * (bank.pctCdi / 100)
  const monthlyRate = Math.pow(1 + effectiveAnnualPct / 100, 1 / 12) - 1
  let balance = Math.max(0, initialCents)
  for (let i = 0; i < m; i++) balance = balance * (1 + monthlyRate) + Math.max(0, monthlyCents)
  const investedCents = Math.max(0, initialCents) + Math.max(0, monthlyCents) * m
  const grossCents = Math.round(balance)
  const profitGrossCents = Math.max(0, grossCents - investedCents)
  const irPct = irRatePct(m * 30)
  const irCents = Math.round(profitGrossCents * (irPct / 100))
  const netCents = grossCents - irCents
  const profitNetCents = netCents - investedCents
  return {
    bank, effectiveAnnualPct, investedCents, grossCents, profitGrossCents,
    irCents, irPct, netCents, profitNetCents,
    netMonthlyAvgCents: Math.round(profitNetCents / m),
  }
}

/** Ranking: maior rendimento líquido primeiro. Sem %CDI informado fica fora. */
export function rankCdiBanks(
  banks: CdiBank[], cdiAnnualPct: number, initialCents: number, monthlyCents: number, months: number,
): CdiSimulation[] {
  if (cdiAnnualPct <= 0) return []
  return banks
    .filter((b) => b.pctCdi > 0)
    .map((b) => simulateCdi(b, cdiAnnualPct, initialCents, monthlyCents, months))
    .sort((a, b) => b.netCents - a.netCents)
}

export interface PiggyYear { year:number; investedCents:number; grossCents:number; profitNetCents:number; irCents:number; irPct:number; netCents:number }
/** 🐷 Projeção por anos (1–10): aporte inicial + mensal rendendo a % do CDI.
 * Estimativa com CDI constante e IR se resgatar naquele ano; não é garantia. */
export function piggyProjection(initialCents:number, monthlyCents:number, cdiAnnualPct:number, pctCdi:number, years=10): PiggyYear[] {
  const total=Math.max(1,Math.min(10,Math.round(years)||10))
  const bank:CdiBank={id:'porquinho',name:'Porquinho',product:'CDB / Caixinha',pctCdi:Math.max(0,pctCdi||0),note:''}
  return Array.from({length:total},(_,i)=>{
    const year=i+1; const sim=simulateCdi(bank,Math.max(0,cdiAnnualPct||0),initialCents,monthlyCents,year*12)
    return {year,investedCents:sim.investedCents,grossCents:sim.grossCents,profitNetCents:sim.profitNetCents,irCents:sim.irCents,irPct:sim.irPct,netCents:sim.netCents}
  })
}
