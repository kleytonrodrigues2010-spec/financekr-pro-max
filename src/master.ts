import { monthKey, monthTotals, type AppData } from './lib'
import { emptySaude, normalizeSaude, type SaudeData } from './saude'
import { normalizeDiarista, type DiaristaJob } from './diarista'
import { normalizeFreelancer, type FreelancerJob } from './freelancer'
import { emptyTaskLine, normalizeTaskLine, type TaskLineState } from './taskline'
import { emptyIdeiasNovas, normalizeIdeiasNovas, type IdeiasNovasState } from './ideiasNovas'
import { emptyAdm, normalizeAdm, type AdmState } from './atualizador'
import { emptyKrClean, normalizeKrClean, type KrCleanState } from './krclean'
import type { ApartamentoFluxo } from './apartamento'
export type { SaudeData } from './saude'

export interface Rec { id: string; title: string; amountCents: number; date: string; extra: string; status: string; kind?: string; competence?: string; dueDate?: string; bank?: string; txId?: string }
export interface FamilyMember { id: string; name: string; relation: string; birth: string; notes: string; linkedToId: string }
export const FAMILY_RELATIONS = ['Pai', 'Mãe', 'Filho(a)', 'Irmão/Irmã', 'Avô/Avó', 'Neto(a)', 'Cônjuge', 'Outro']
/** 11 tipos exatos do protótipo Condominio.html do pacote (2026-12-13). */
export const CONDO_TYPES = [
  'Taxa condominial', 'Água', 'Gás', 'Energia comum', 'Fundo de reserva', 'Manutenção',
  'Segurança e portaria', 'Limpeza', 'Taxa extraordinária', 'Multas e juros', 'Outras cobranças',
]
export interface MarketItem { id: string; name: string; qty: number; priceCents: number; store: string; bought: boolean; category?: string; example?: boolean }
export interface Note { id: string; title: string; body: string; emoji: string; color: string; reminderAt: string; done: boolean; createdAt: string }
export const NOTE_COLORS = ['#facc15','#22c55e','#38bdf8','#f472b6','#a78bfa','#fb923c','#f87171','#2dd4bf']
export const NOTE_EMOJIS = ['📌','🔔','💰','🏠','🏍️','🛒','🎓','❤️','⭐','⚠️']
/** Notas vencidas ou vencendo em até 24h (não concluídas), para o sininho. */
export function dueNotes(notes: Note[], now = new Date()) {
  return notes.filter((n) => !n.done && n.reminderAt && new Date(n.reminderAt).getTime() <= now.getTime() + 24*3600*1000)
    .sort((a,b)=>a.reminderAt.localeCompare(b.reminderAt))
}
export const noteStatus = (n: Note, now = new Date()) => n.done ? '✅ feito'
  : !n.reminderAt ? '📌 sem lembrete'
  : new Date(n.reminderAt).getTime() < now.getTime() ? '🔴 venceu'
  : new Date(n.reminderAt).getTime() <= now.getTime()+24*3600*1000 ? '🟠 vai vencer' : '🔔 agendado'
export interface Asset { id: string; ticker: string; kind: string; qty: number; avgCents: number; priceCents: number; dividendCents: number }

// ── Financiamento do apartamento + consórcio + entregas (2026-12-13) ──────────
// Fontes dos valores pré-preenchidos (todos editáveis na tela):
//  • FinanceKR-backup_3.json → settings.propertyStatement: financed, monthly,
//    annual, term 420, installments "11 parcelas de entrada pagas · 40 em aberto",
//    next (evolução de obra 13/12/2026) e caixaRows (histórico jul–nov/2026).
//  • FinanceKR-backup_3.json → home: progress 19,98%, paid, remaining, caixa.
//  • FinanceKR-backup_3.json → items "Apartamento": entrada parcelada R$460,39
//    (12/36 em 25/12/2026), entrada anual R$4.266,57 e evolução de obra mensal.
//  • FinanceKR-Super-Master-6.2.0.txt: Griffe Club Sapopemba, Torre B, unidade 712.
//  • MASTER-2027-2030.md: 38,2m², CAIXA PRICE 420 meses (referência a confirmar),
//    INCC e consórcio de 180 meses. Consórcio: NENHUM outro dado consta nos
//    arquivos/backups (sem administradora, grupo/cota, carta ou taxas) — campos
//    vazios/editáveis, sem inventar. Taxa de juros, valor do imóvel, FGTS e
//    ITBI/cartório também não constam: vazios até ele conferir no contrato.
export interface JurosObraRow { date: string; dueCents: number; paidCents: number }
export interface Financing {
  empreendimento: string; torreUnidade: string; areaM2: string
  valorImovelCents: number; entradaTotalCents: number
  entradaParcelaCents: number; entradaParcelasTotal: number; entradaParcelasPagas: number
  entradaDiaVencimento: number; entradaAnualCents: number; entradaAnualData: string
  intermediariaCents: number; intermediariasQtd: number; intermediariaObs: string
  banco: string; sistema: string; financiadoCents: number; prazoMeses: number
  taxaJurosAnualPct: number; prestacaoReferenciaCents: number; saldoDevedorCents: number
  parcelasPagasPosChaves: number; posChavesInicio: string
  obraProgressoPct: number; obraPagoCents: number; obraRestanteCents: number; caixaBackupCents: number
  jurosObraAtualCents: number; jurosObraData: string; jurosObraHistorico: JurosObraRow[]
  inccPct: number; trPct: number
  fgtsSaldoCents: number; fgtsUsoCents: number; fgtsObs: string
  itbiCents: number; cartorioCents: number; itbiPct: number
  amortizacaoExtraCents: number; amortizacaoModo: 'prazo' | 'prestacao'
  metaAnosQuitar?: number // em quantos anos quer quitar (simulação, padrão 15)
  metaMesesQuitar?: number // o mesmo prazo em meses (sincronizado com os anos)
  fonte: string; obs: string
  // Financial Intelligence 2027–2030 (contrato CAIXA, editável)
  aquisicaoContratoCents?: number; garantiaCents?: number; recursosPropriosDeclaradosCents?: number
  comercialCents?: number; prazoConstrucaoMeses?: number; jurosNominalPct?: number; jurosEfetivoPct?: number; taxaMensalPct?: number
  subsidioCents?: number; fgtsContratoCents?: number; primeiroVencimento?: string; diaVencimento?: number
  pagoIncorporadoraCents?: number; saldoIncorporadoraCents?: number; totalPagoCaixaCents?: number; saldoDevedorCaixaCents?: number; saldoDevedorData?: string
  posChavesAmortJurosCents?: number; posChavesTarifaCents?: number; posChavesSegurosCents?: number; condominioEstimadoCents?: number
  documentos?: string[]
  fluxoIncc?: ApartamentoFluxo // fluxo construtora importado/editado no aparelho (sem contrato completo no código)
}
export const emptyFinancing: Financing = {
  empreendimento: 'Griffe Club Sapopemba', torreUnidade: 'Torre B · unidade 712', areaM2: '38,2',
  valorImovelCents: 0, entradaTotalCents: 0,
  entradaParcelaCents: 46039, entradaParcelasTotal: 36, entradaParcelasPagas: 11,
  entradaDiaVencimento: 25, entradaAnualCents: 426657, entradaAnualData: '2026-12-25',
  intermediariaCents: 0, intermediariasQtd: 0, intermediariaObs: '',
  banco: 'CAIXA', sistema: 'PRICE', financiadoCents: 23799838, prazoMeses: 420,
  taxaJurosAnualPct: 0, prestacaoReferenciaCents: 178000, saldoDevedorCents: 0,
  parcelasPagasPosChaves: 0, posChavesInicio: '',
  obraProgressoPct: 19.98, obraPagoCents: 456292, obraRestanteCents: 3056324, caixaBackupCents: 232850,
  jurosObraAtualCents: 62319, jurosObraData: '2026-12-13',
  jurosObraHistorico: [
    { date: '2026-07-13', dueCents: 28454, paidCents: 31119 },
    { date: '2026-08-13', dueCents: 44910, paidCents: 44247 },
    { date: '2026-09-13', dueCents: 47619, paidCents: 47602 },
    { date: '2026-10-13', dueCents: 51593, paidCents: 52275 },
    { date: '2026-11-13', dueCents: 59105, paidCents: 57607 },
  ],
  inccPct: 0, trPct: 0,
  fgtsSaldoCents: 0, fgtsUsoCents: 0, fgtsObs: '',
  itbiCents: 0, cartorioCents: 0, itbiPct: 0,
  amortizacaoExtraCents: 0, amortizacaoModo: 'prazo', metaAnosQuitar: 15, metaMesesQuitar: 180,
  aquisicaoContratoCents: 35000000, garantiaCents: 30000000, recursosPropriosDeclaradosCents: 11200162,
  comercialCents: 26400000, prazoConstrucaoMeses: 36, jurosNominalPct: 7.66, jurosEfetivoPct: 7.9347, taxaMensalPct: 0.6383,
  subsidioCents: 0, fgtsContratoCents: 0, primeiroVencimento: '2026-07-13', diaVencimento: 13,
  pagoIncorporadoraCents: 456292, saldoIncorporadoraCents: 3056324, totalPagoCaixaCents: 232850,
  saldoDevedorCaixaCents: 7353779, saldoDevedorData: '2026-12-02',
  posChavesAmortJurosCents: 163195, posChavesTarifaCents: 2500, posChavesSegurosCents: 4700, condominioEstimadoCents: 32000,
  documentos: ['Contrato de financiamento CAIXA','Contrato de ressalva','Planilha de financiamento','Contrato comercial da incorporadora','Boletos','Comprovantes','Fotografias','Planta do apartamento','ITBI e cartório'],
  fonte: 'Contrato CAIXA (Financial Intelligence 13/12/2026) + backup FinanceKR-backup_3.json (propertyStatement, home e itens do apartamento) + Super Master 6.2.0 (Torre B, unidade 712) + MASTER (38,2m², PRICE 420 a confirmar). Confira no contrato.',
  obs: '',
}
export interface Consorcio {
  administradora: string; grupo: string; cota: string; bem: string
  cartaCents: number; prazoMeses: number; parcelasPagas: number; parcelaAtualCents: number
  taxaAdmPct: number; fundoReservaPct: number; seguroCents: number
  lanceProprioCents: number; lanceEmbutidoPct: number
  assembleiaDia: string; assembleiaObs: string
  contemplado: boolean; contemplacaoData: string; contemplacaoObs: string
  reajusteObs: string; fonte: string; obs: string
}
export const emptyConsorcio: Consorcio = {
  administradora: '', grupo: '', cota: '', bem: '',
  cartaCents: 0, prazoMeses: 180, parcelasPagas: 0, parcelaAtualCents: 0,
  taxaAdmPct: 0, fundoReservaPct: 0, seguroCents: 0,
  lanceProprioCents: 0, lanceEmbutidoPct: 0,
  assembleiaDia: '', assembleiaObs: '',
  contemplado: false, contemplacaoData: '', contemplacaoObs: '',
  reajusteObs: '', fonte: 'Só o prazo de 180 meses consta no MASTER-2027-2030.md. Administradora, grupo/cota, carta e taxas não constam nos arquivos/backups — preencha do seu contrato, sem inventar.',
  obs: '',
}
/** Taxa anual conhecida do contrato: campo editável, senão juros efetivos,
 *  senão taxa mensal convertida, senão nominais. Sem exigir preencher de novo. */
export function financingRatePct(f: Financing): number {
  if (f.taxaJurosAnualPct > 0) return f.taxaJurosAnualPct
  if ((f.jurosEfetivoPct || 0) > 0) return f.jurosEfetivoPct || 0
  if ((f.taxaMensalPct || 0) > 0) return (Math.pow(1 + (f.taxaMensalPct || 0) / 100, 12) - 1) * 100
  return f.jurosNominalPct || 0
}
/** Saldo para simular: saldo devedor informado, senão valor financiado contratado. */
export const financingBalanceCents = (f: Financing) => f.saldoDevedorCents || f.financiadoCents
/** Prestação PRICE: P = PV·i / (1 − (1+i)^−n), i mensal da taxa anual efetiva. */
export function pricePayment(principalCents: number, annualRatePct: number, months: number): number {
  if (principalCents <= 0 || months <= 0) return 0
  const i = Math.pow(1 + annualRatePct / 100, 1 / 12) - 1
  if (i <= 0) return Math.round(principalCents / months)
  return Math.round((principalCents * i) / (1 - Math.pow(1 + i, -months)))
}
/** Amortização extra: economia de juros reduzindo prazo (mantém prestação) ou prestação (mantém prazo). */
export function simulateAmortization(balanceCents: number, annualRatePct: number, monthsLeft: number, extraCents: number, mode: 'prazo' | 'prestacao') {
  const payment = pricePayment(balanceCents, annualRatePct, monthsLeft)
  const i = Math.pow(1 + annualRatePct / 100, 1 / 12) - 1
  const totalInterest = (principal: number, pay: number, exactMonths?: number) => {
    let bal = principal, interest = 0, n = 0
    // Última parcela do prazo contratado quita o resíduo de arredondamento:
    // 420 meses são 420, nunca 421 por centavos.
    while (bal > 0 && n < (exactMonths || monthsLeft + 1200)) {
      const j = bal * i; interest += j
      bal = exactMonths && n + 1 >= exactMonths ? 0 : bal - Math.min(bal, pay - j)
      n++
    }
    return { interest: Math.round(interest), months: n }
  }
  const before = totalInterest(balanceCents, payment, monthsLeft)
  const newBalance = Math.max(0, balanceCents - extraCents)
  const newPayment = mode === 'prestacao' ? pricePayment(newBalance, annualRatePct, monthsLeft) : payment
  const after = totalInterest(newBalance, newPayment, mode === 'prestacao' ? monthsLeft : undefined)
  return {
    paymentCents: payment, newPaymentCents: newPayment,
    interestBeforeCents: before.interest, interestAfterCents: after.interest,
    interestSavedCents: Math.max(0, before.interest - after.interest),
    monthsBefore: before.months, monthsAfter: after.months,
    monthsSaved: Math.max(0, before.months - after.months), newBalanceCents: newBalance,
  }
}
/** Quitar em X anos/meses: prestação necessária, total pago e juros,
 *  comparado ao prazo do contrato (420 meses). PRICE sobre o valor real do
 *  financiamento Caixa (ou saldo informado). monthlyFeesCents = tarifa +
 *  seguros atuais por mês, somados à parte para mostrar a prestação cheia;
 *  TR futura não entra (varia mês a mês). */
export function payoffSimulation(balanceCents: number, annualRatePct: number, years: number, contractMonths: number, monthlyFeesCents = 0) {
  const months = Math.max(1, Math.round(years * 12))
  const payment = pricePayment(balanceCents, annualRatePct, months)
  const total = payment * months
  const contractPayment = pricePayment(balanceCents, annualRatePct, contractMonths)
  const contractTotal = contractPayment * contractMonths
  const fees = Math.max(0, monthlyFeesCents)
  return {
    principalCents: balanceCents, annualRatePct,
    years: months / 12, months, paymentCents: payment, totalCents: total,
    interestCents: Math.max(0, total - balanceCents),
    monthlyFeesCents: fees,
    paymentWithFeesCents: payment + fees,
    totalWithFeesCents: total + fees * months,
    feesTotalCents: fees * months,
    contractMonths, contractPaymentCents: contractPayment, contractTotalCents: contractTotal,
    contractInterestCents: Math.max(0, contractTotal - balanceCents),
    contractPaymentWithFeesCents: contractPayment + fees,
    contractTotalWithFeesCents: contractTotal + fees * contractMonths,
    savedCents: Math.max(0, contractTotal - total),
    savedWithFeesCents: Math.max(0, (contractTotal + fees * contractMonths) - (total + fees * months)),
    extraMonthlyCents: payment - contractPayment,
    monthsSaved: Math.max(0, contractMonths - months),
  }
}
/** Tabela de cenários da simulação: quanto paga em cada prazo (anos/meses). */
export function payoffScenarios(balanceCents: number, annualRatePct: number, yearsList: number[], contractMonths: number, monthlyFeesCents = 0) {
  return yearsList.map((y) => payoffSimulation(balanceCents, annualRatePct, y, contractMonths, monthlyFeesCents))
}
/** Projeção do consórcio: parcela = carta·(1+adm+fundo)/prazo + seguro (estimativa, conferir contrato). */
export function consorcioProjection(c: Consorcio) {
  const totalFeesPct = c.taxaAdmPct + c.fundoReservaPct
  const monthly = c.cartaCents > 0 && c.prazoMeses > 0
    ? Math.round((c.cartaCents * (1 + totalFeesPct / 100)) / c.prazoMeses) + c.seguroCents : 0
  const lanceEmbutidoCents = Math.round(c.cartaCents * (c.lanceEmbutidoPct / 100))
  const totalBid = c.lanceProprioCents + lanceEmbutidoCents
  return {
    monthlyCents: monthly,
    totalPaidCents: monthly * c.prazoMeses,
    feesCents: Math.round(c.cartaCents * (totalFeesPct / 100)),
    paidSoFarCents: monthly * Math.min(c.parcelasPagas, c.prazoMeses),
    remainingMonths: Math.max(0, c.prazoMeses - c.parcelasPagas),
    lanceEmbutidoCents, totalBidCents: totalBid,
    bidPct: c.cartaCents > 0 ? (totalBid / c.cartaCents) * 100 : 0,
    netCreditCents: Math.max(0, c.cartaCents - lanceEmbutidoCents),
  }
}
export const DELIVERY_PLATFORMS = [
  '99', 'iFood', 'Uber Envios/Motoboy', 'Rappi', 'Lalamove', 'Mercado Envios',
  'Shopee', 'Loggi', 'Keeta', 'Farmácia', 'Documentos', 'Particulares',
] as const
export interface DeliveryRun {
  id: string; platform: string; date: string
  kmPickup: number; kmDelivery: number
  grossCents: number; tipCents: number; bonusCents: number; repasseCents: number
  minutes: number; notes: string
}
export function deliveryRunTotals(r: DeliveryRun, costPerKmCents: number) {
  const km = r.kmPickup + r.kmDelivery
  const earned = r.grossCents + r.tipCents + r.bonusCents
  const cost = Math.round(km * costPerKmCents)
  const net = earned - cost
  return { km, earnedCents: earned, costCents: cost, netCents: net,
    perKmCents: km > 0 ? Math.round(net / km) : 0,
    perHourCents: r.minutes > 0 ? Math.round(net / (r.minutes / 60)) : 0 }
}
export function deliverySummary(runs: DeliveryRun[], costPerKmCents: number) {
  const byPlatform = DELIVERY_PLATFORMS.map((platform) => {
    const list = runs.filter((r) => r.platform === platform)
    const t = list.reduce((acc, r) => {
      const x = deliveryRunTotals(r, costPerKmCents)
      return { km: acc.km + x.km, earned: acc.earned + x.earnedCents, net: acc.net + x.netCents,
        repasse: acc.repasse + r.repasseCents, minutes: acc.minutes + r.minutes, count: acc.count + 1 }
    }, { km: 0, earned: 0, net: 0, repasse: 0, minutes: 0, count: 0 })
    return { platform, ...t, perKmCents: t.km > 0 ? Math.round(t.net / t.km) : 0,
      perHourCents: t.minutes > 0 ? Math.round(t.net / (t.minutes / 60)) : 0 }
  }).filter((p) => p.count > 0)
  const totals = byPlatform.reduce((acc, p) => ({ km: acc.km + p.km, earned: acc.earned + p.earned,
    net: acc.net + p.net, repasse: acc.repasse + p.repasse, minutes: acc.minutes + p.minutes, count: acc.count + p.count }),
    { km: 0, earned: 0, net: 0, repasse: 0, minutes: 0, count: 0 })
  return { byPlatform, totals,
    perKmCents: totals.km > 0 ? Math.round(totals.net / totals.km) : 0,
    perHourCents: totals.minutes > 0 ? Math.round(totals.net / (totals.minutes / 60)) : 0 }
}

export interface UltragazVale { id: string; date: string; amountCents: number; discountMonth: string; notes: string; status: 'a-descontar' | 'descontado' }
export interface ReceivedDetail { bank: string; date: string; notes: string }
export interface Ultragaz {
  empresa: string; razaoSocial: string; cargo: string; admissao: string
  salarioContratualCents: number; localTrabalho: string
  vales: UltragazVale[]; pix: Rec[]; diarias: Rec[]; diariaGoalCents?: number; seededDiaria20261213?: boolean
  receivedByMonthCents: number[]; receivedDetails: ReceivedDetail[]; receivedYear: number
  lastPixDate: string; lastPixCents: number; lastPixFrom: string; lastPixNotes: string
  seededEmpresa20261213?: boolean
}
// Valores recebidos da empresa em 2026 (foto de planejamento + comprovante
// Pix de dezembro). Julho estava com "?" na foto: marcado conferir. Agosto
// sem banco anotado. Tudo editável na tela Empresa.
export const EMPRESA_2026_CENTS = [350000,400000,350000,350000,350000,350000,350000,240000,350000,350000,400000,320000]
export const EMPRESA_2026_DETAILS: ReceivedDetail[] = [
  { bank: 'Inter', date: '2026-01-15', notes: '' },
  { bank: 'Nubank', date: '2026-02-10', notes: '' },
  { bank: 'Nubank', date: '2026-03-11', notes: '' },
  { bank: 'Nubank', date: '2026-04-11', notes: '' },
  { bank: 'Nubank', date: '2026-05-11', notes: '' },
  { bank: 'Nubank', date: '2026-06-18', notes: '' },
  { bank: 'Nubank', date: '2026-07-07', notes: 'Conferir — estava com ? na foto' },
  { bank: '', date: '2026-08-13', notes: 'Banco não anotado na foto' },
  { bank: 'Nubank', date: '2026-09-09', notes: '' },
  { bank: 'Nubank', date: '2026-10-08', notes: '' },
  { bank: 'Nubank', date: '2026-11-11', notes: '' },
  { bank: 'Nubank', date: '2026-12-08', notes: 'Pix — comprovante de dezembro' },
]
export const emptyUltragaz: Ultragaz = {
  empresa: 'Ultragaz', razaoSocial: 'Ultra Leste Comércio de Gás Ltda', cargo: 'Ajudante geral',
  admissao: '2019-07-19', salarioContratualCents: 180400, localTrabalho: 'Vila Antonieta, São Paulo/SP',
  vales: [{ id: 'vale-2026-12-13-30', date: '2026-12-13', amountCents: 3000, discountMonth: '2027-01', notes: 'Vale de domingo, registrado por ele em 13/12/2026 — descontar no pagamento de janeiro/2027.', status: 'a-descontar' }],
  pix: [{ id: 'pix-empresa-2026-12-08', title: 'Pix da empresa — Comércio de Gás Nossa Senhora Aparecida', amountCents: 320000, date: '2026-12-08', extra: 'Último comprovante de dezembro/2026', status: 'recebido' }],
  diarias: [{ id: 'diaria-2026-12-13', title: 'Diária de domingo — Ultragaz', amountCents: 13500, date: '2026-12-13', extra: 'Domingo · registrada por ele em 13/12/2026', status: 'recebido', kind: 'domingo', txId: 'seed-diaria-2026-12-13' }], diariaGoalCents: 13500, seededDiaria20261213: true, receivedByMonthCents: [...EMPRESA_2026_CENTS], receivedDetails: EMPRESA_2026_DETAILS.map((d) => ({ ...d })), receivedYear: 2026,
  lastPixDate: '2026-12-08', lastPixCents: 320000, lastPixFrom: 'Comércio de Gás Nossa Senhora Aparecida', lastPixNotes: 'Último comprovante de dezembro/2026',
  seededEmpresa20261213: true,
}
/** Mês do pagamento em que o vale desconta: mês seguinte ao vale. */
export const nextDiscountMonth = (dateISO: string) => {
  const [y, m] = dateISO.split('-').map(Number)
  const d = new Date(y, (m || 1), 1) // m é 1-12; Date usa 0-11, então isto já é o mês seguinte
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
export interface AddValeResult { ultragaz: Ultragaz; added: boolean; duplicate: boolean; pendingConfirmation: boolean }
/**
 * Registra vale sem duplicar: mesmo dia + mesmo valor = duplicidade (não
 * entra de novo). Mesmo dia com valor diferente (ex.: R$ 30 e R$ 35 em
 * 13/12/2026) NÃO junta nem apaga: entra separado, marcado para ele
 * confirmar se são dois vales mesmo.
 */
export function addValeDedup(u: Ultragaz, v: { date: string; amountCents: number; notes?: string; discountMonth?: string }): AddValeResult {
  if (u.vales.some((x) => x.date === v.date && x.amountCents === v.amountCents)) {
    return { ultragaz: u, added: false, duplicate: true, pendingConfirmation: false }
  }
  const sameDay = u.vales.filter((x) => x.date === v.date)
  const pendingConfirmation = sameDay.length > 0
  const notes = [v.notes || '', pendingConfirmation
    ? `⚠️ Outro vale no mesmo dia (${sameDay.map((x) => `R$ ${(x.amountCents / 100).toFixed(2).replace('.', ',')}`).join(', ')}) — confirmar se são vales separados, não juntar.`
    : ''].filter(Boolean).join(' ')
  const vale: UltragazVale = {
    id: `vale-${v.date}-${v.amountCents}-${Math.random().toString(36).slice(2, 7)}`,
    date: v.date, amountCents: v.amountCents,
    discountMonth: v.discountMonth || nextDiscountMonth(v.date),
    notes, status: 'a-descontar',
  }
  return { ultragaz: { ...u, vales: [vale, ...u.vales] }, added: true, duplicate: false, pendingConfirmation }
}
export const ultragazPendingCents = (u: Ultragaz) => u.vales.filter(v=>v.status==='a-descontar').reduce((s,v)=>s+v.amountCents,0)
export const ultragazByDiscountMonth = (u: Ultragaz) => { const m=new Map<string,number>(); for(const v of u.vales) if(v.status==='a-descontar') m.set(v.discountMonth,(m.get(v.discountMonth)||0)+v.amountCents); return [...m.entries()].sort().map(([month,cents])=>({month,cents})) }

// ── Lista de compras de EXEMPLO (foto enviada por ele, total R$ 776,69) ──────
// Fictícia/demonstração editável: NÃO é gasto real, NÃO entra nas despesas
// automaticamente. Só vira lançamento se ele tocar em "Lançar" no Mercado.
const ex = (category: string, name: string, qty: number, priceCents: number): MarketItem =>
  ({ id: `exemplo-${category}-${name}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, qty, priceCents, store: '', bought: false, category, example: true })
export const SHOPPING_EXAMPLE: MarketItem[] = [
  ex('🥦 Alimentos básicos','Arroz (5 kg)',1,1695), ex('🥦 Alimentos básicos','Feijão (1 kg)',4,399),
  ex('🥦 Alimentos básicos','Macarrão (400 g)',1,399), ex('🥦 Alimentos básicos','Espaguete (1 kg)',1,549),
  ex('🥦 Alimentos básicos','Café (500 g)',1,1998), ex('🥦 Alimentos básicos','Açúcar (1 kg)',5,369),
  ex('🥦 Alimentos básicos','Achocolatado',1,990), ex('🥦 Alimentos básicos','Molho de tomate (6 sachês)',6,99),
  ex('🥦 Alimentos básicos','Óleo',3,699), ex('🥦 Alimentos básicos','Azeite',1,2290),
  ex('🥦 Alimentos básicos','Sal',1,347), ex('🥦 Alimentos básicos','Vinagre',1,229),
  ex('🥩 Carnes e proteínas','Ovos (cartela c/20)',2,899), ex('🥩 Carnes e proteínas','Frango a passarinho (kg)',1.212,990),
  ex('🥩 Carnes e proteínas','Fígado bovino (kg)',1.054,1598), ex('🥩 Carnes e proteínas','Acém em pedaço (kg)',1.55,3699),
  ex('🥩 Carnes e proteínas','Acém moído (kg)',1.2,3699), ex('🥩 Carnes e proteínas','Contra filé (kg)',1.5,4999),
  ex('🥩 Carnes e proteínas','Coxa (kg)',1.503,699), ex('🥩 Carnes e proteínas','Coxinha da asa (kg)',1.98,1098),
  ex('🥩 Carnes e proteínas','Peito de frango (kg)',2.43,1098),
  ex('🥬 Hortifruti','Hortifruti — legumes e frutas (média prevista, R$ 50/semana)',1,20000),
  ex('🥛 Laticínios','Leite em pó',2,1099), ex('🥛 Laticínios','Margarina',1,399),
  ex('🧼 Limpeza e higiene','Detergente',3,189), ex('🧼 Limpeza e higiene','Sabão em pasta',1,598),
  ex('🧼 Limpeza e higiene','Sabão em pó',2,1098), ex('🧼 Limpeza e higiene','Amaciante',1,549),
  ex('🧼 Limpeza e higiene','Água sanitária',1,699), ex('🧼 Limpeza e higiene','Desinfetante',1,699),
  ex('🧼 Limpeza e higiene','Papel higiênico (12 rolos)',2,899), ex('🧼 Limpeza e higiene','Sabonete',4,199),
  ex('🧼 Limpeza e higiene','Shampoo/condicionador kit',2,1699), ex('🧼 Limpeza e higiene','Creme dental',3,299),
]
export const shoppingExampleByCategory = (items: MarketItem[]) => {
  const m = new Map<string, number>()
  for (const i of items) m.set(i.category || 'Outros', (m.get(i.category || 'Outros') || 0) + Math.round(i.qty * i.priceCents))
  return [...m.entries()].map(([category, cents]) => ({ category, cents }))
}

export interface CourseProgress { doneModules: number[] }
export interface MasterData {
  condoFeeCents: number; condoOccupied: boolean; condo: Rec[]
  apartment: Rec[]; market: MarketItem[]; assets: Asset[]
  empresa: Rec[]; delivery: Rec[]; achadinhos: Rec[]
  health: Rec[]; workouts: Rec[]; agenda: Rec[]; fiscal: Rec[]
  courses: Record<string, CourseProgress>
  waterMl: number; bottleMl: number
  tickerManual: string; tickerSource: string; tickerAt: string
  ideasDone: string[]; diary: Rec[]; travel: Rec[]
  family: FamilyMember[]
  financing: Financing; consorcio: Consorcio; ultragaz: Ultragaz
  deliveryRuns: DeliveryRun[]; deliveryCostPerKmCents: number
  notes: Note[]; seededMarketExample?: boolean
  saude: SaudeData
  /** 🧹 Trabalho autônomo — diárias de limpeza (KR Limpeza & Organização). */
  diarista: DiaristaJob[]
  /** 🆓 Freelancer — aba geral de serviços (nome, valores, datas, horários). */
  freelancer: FreelancerJob[]
  /** 📆 TaskLine KR + Feriados — as 20 ideias aprovadas em 15/12/2026. */
  taskline: TaskLineState
  /** 💡 10 Ideias Novas + QR Pix (chaves só no aparelho). */
  ideiasNovas: IdeiasNovasState
  /** 👑 Área Adm + atualizador (foto só no aparelho). */
  adm: AdmState
  /** 🧹 KR Clean Express — pedidos/agenda/orçamento (proxy só no aparelho). */
  krclean: KrCleanState
}
export const emptyMaster: MasterData = {
  condoFeeCents: 32000, condoOccupied: false, condo: [], apartment: [], market: SHOPPING_EXAMPLE.map(i=>({...i})), assets: [],
  empresa: [], delivery: [], achadinhos: [], health: [], workouts: [], agenda: [], fiscal: [],
  courses: {}, waterMl: 0, bottleMl: 710, tickerManual: '', tickerSource: '', tickerAt: '',
  ideasDone: [], diary: [], travel: [], family: [],
  financing: { ...emptyFinancing, jurosObraHistorico: emptyFinancing.jurosObraHistorico.map((r) => ({ ...r })) },
  consorcio: { ...emptyConsorcio }, deliveryRuns: [], deliveryCostPerKmCents: 40,
  notes: [], seededMarketExample: true, saude: { ...emptySaude }, diarista: [], freelancer: [], taskline: { ...emptyTaskLine }, ideiasNovas: { ...emptyIdeiasNovas }, adm: { ...emptyAdm }, krclean: { ...emptyKrClean, orders: [], dates: [], travel: { ...emptyKrClean.travel } },
  ultragaz: { ...emptyUltragaz, vales: emptyUltragaz.vales.map(v=>({...v})), pix: emptyUltragaz.pix.map(v=>({...v})), receivedByMonthCents: [...emptyUltragaz.receivedByMonthCents], receivedDetails: emptyUltragaz.receivedDetails.map(d=>({...d})) },
}

/** Completa dados antigos/importados com os padrões novos (financiamento, consórcio, entregas). */
export function normalizeMaster(raw: Partial<MasterData> | undefined | null): MasterData {
  const base = { ...emptyMaster, ...(raw || {}) }
  return {
    ...base,
    financing: { ...emptyFinancing, ...(raw?.financing || {}) },
    consorcio: { ...emptyConsorcio, ...(raw?.consorcio || {}) },
    deliveryRuns: Array.isArray(raw?.deliveryRuns) ? raw.deliveryRuns : [],
    deliveryCostPerKmCents: raw?.deliveryCostPerKmCents ?? 40,
    family: Array.isArray(raw?.family) ? raw.family : [],
    notes: Array.isArray(raw?.notes) ? raw.notes : [],
    saude: normalizeSaude(raw?.saude),
    diarista: normalizeDiarista(raw?.diarista),
    freelancer: normalizeFreelancer(raw?.freelancer),
    taskline: normalizeTaskLine(raw?.taskline),
    ideiasNovas: normalizeIdeiasNovas(raw?.ideiasNovas),
    adm: normalizeAdm(raw?.adm),
    krclean: normalizeKrClean(raw?.krclean),
    // Exemplo de compras entra uma única vez (quem já usa o app também recebe);
    // se ele excluir, a flag impede voltar. Nunca lança em despesas sozinho.
    market: raw?.seededMarketExample ? (Array.isArray(raw?.market) ? raw.market : [])
      : [...SHOPPING_EXAMPLE.map(i=>({...i})), ...(Array.isArray(raw?.market) ? raw.market : [])],
    seededMarketExample: true,
    ultragaz: (() => {
      const rawU = raw?.ultragaz
      if (!rawU) return { ...emptyUltragaz, vales: emptyUltragaz.vales.map(v=>({...v})), pix: emptyUltragaz.pix.map(v=>({...v})), receivedByMonthCents: [...emptyUltragaz.receivedByMonthCents], receivedDetails: emptyUltragaz.receivedDetails.map(d=>({...d})) }
      const seeded = Boolean(rawU.seededEmpresa20261213)
      const months = Array.from({length:12},(_,i)=>rawU.receivedByMonthCents?.[i]||0)
      const details = Array.from({length:12},(_,i)=>rawU.receivedDetails?.[i] || { bank: '', date: '', notes: '' })
      const pix = Array.isArray(rawU.pix) ? rawU.pix : []
      return { ...emptyUltragaz, ...rawU,
        vales: Array.isArray(rawU.vales) ? rawU.vales : [],
        pix: seeded || pix.some((x) => x.id === 'pix-empresa-2026-12-08') ? pix : [...emptyUltragaz.pix.map(v=>({...v})), ...pix],
        diarias: (() => { const list = Array.isArray(rawU.diarias) ? rawU.diarias : []
          return rawU.seededDiaria20261213 || list.some((x) => x.id === 'diaria-2026-12-13') ? list
            : [{ id: 'diaria-2026-12-13', title: 'Diária de domingo — Ultragaz', amountCents: 13500, date: '2026-12-13', extra: 'Domingo · registrada por ele em 13/12/2026', status: 'recebido', kind: 'domingo', txId: 'seed-diaria-2026-12-13' }, ...list] })(),
        diariaGoalCents: rawU.diariaGoalCents || 13500, seededDiaria20261213: true,
        // Migração única: preenche jan–dez/empresa só onde estava vazio.
        receivedByMonthCents: seeded ? months : months.map((v,i)=>v || EMPRESA_2026_CENTS[i]),
        receivedDetails: seeded ? details : details.map((d,i)=>({ bank: d.bank || EMPRESA_2026_DETAILS[i].bank, date: d.date || EMPRESA_2026_DETAILS[i].date, notes: d.notes || EMPRESA_2026_DETAILS[i].notes })),
        razaoSocial: rawU.razaoSocial || emptyUltragaz.razaoSocial,
        cargo: rawU.cargo || emptyUltragaz.cargo,
        admissao: rawU.admissao || emptyUltragaz.admissao,
        salarioContratualCents: rawU.salarioContratualCents || emptyUltragaz.salarioContratualCents,
        localTrabalho: rawU.localTrabalho || emptyUltragaz.localTrabalho,
        lastPixDate: seeded ? (rawU.lastPixDate || '') : (rawU.lastPixDate || emptyUltragaz.lastPixDate),
        lastPixCents: seeded ? (rawU.lastPixCents || 0) : (rawU.lastPixCents || emptyUltragaz.lastPixCents),
        lastPixFrom: seeded ? (rawU.lastPixFrom || '') : (rawU.lastPixFrom || emptyUltragaz.lastPixFrom),
        lastPixNotes: seeded ? (rawU.lastPixNotes || '') : (rawU.lastPixNotes || emptyUltragaz.lastPixNotes),
        seededEmpresa20261213: true }
    })(),
  }
}

export const EVOLUTION_VERSIONS: [string, string, string][] = [
  ['Fase 1', 'Núcleo instalável', 'PIN/login, dashboard, lançamentos, contas, Minhas Despesas, Caixinhas, temas, sons, offline e backup JSON.'],
  ['Visual + 20 Melhorias', 'Galaxy Premium', 'Interface das referências, resumo roxo, Gasparzinho flutuante, 41 temas, 6 layouts e tela 20 Melhorias com dados reais.'],
  ['MASTER', 'Departamentos 2027–2030', 'Apartamento/condomínio, mercado, investimentos, empresa/delivery/achadinhos, saúde/academia, Academy, fiscal, agenda, gráficos e 10 ideias novas.'],
  ['Pacote ZIP', 'Extras do FinanceKR-Pacote.zip', 'Galaxy Edition, temas sazonais, fonte e claro/escuro, Família/árvore, Evolution e 11 tipos de condomínio.'],
]
export const EVOLUTION_ROADMAP: [string, string][] = [
  ['2027', 'Patrimônio: apartamento, consórcio, investimentos e empresa/delivery completos com seus valores reais.'],
  ['2028', 'Vida: Achadinhos, fitness/academia, agenda e fiscal com registros do dia a dia.'],
  ['2029', 'Academy e Biblioteca: aulas completas em texto e áudio, player e progresso.'],
  ['2030', 'Inteligência: Gasparzinho, scanner com revisão, busca universal e simuladores — só integrações autorizadas e testadas.'],
]

export const DAILY_MESSAGES: { tema: string; texto: string; fonte: string }[] = [
  { tema: '💰 Finanças', texto: 'De moeda em moeda, construindo patrimônio.', fonte: 'FinanceKR PRO' },
  { tema: '📈 Investimentos', texto: 'O tempo no mercado costuma vencer tentar adivinhar o mercado.', fonte: 'Princípio clássico de investimentos' },
  { tema: '🚀 Empreendedorismo', texto: 'Comece pequeno, venda todo dia, reinvista no que funciona.', fonte: 'Sebrae — gestão de pequenos negócios' },
  { tema: '📚 Livro', texto: 'Pague-se primeiro: guarde antes de gastar.', fonte: 'O Homem Mais Rico da Babilônia — George S. Clason' },
  { tema: '💰 Finanças', texto: 'Reserva primeiro, gasto depois.', fonte: 'FinanceKR PRO' },
  { tema: '🌎 Economia', texto: 'Inflação é o imposto silencioso: dinheiro parado perde poder de compra.', fonte: 'Banco Central — educação financeira' },
  { tema: '📚 Livro', texto: 'Hábitos pequenos, repetidos, viram resultado grande.', fonte: 'Hábitos Atômicos — James Clear' },
  { tema: '📈 Investimentos', texto: 'Diversificar é não depender de uma única fonte.', fonte: 'B3 Educação' },
  { tema: '🚀 Empreendedorismo', texto: 'Quem conhece o cliente, vende sem empurrar.', fonte: 'Sebrae — marketing para pequenos negócios' },
  { tema: '📚 Livro', texto: 'Ativos colocam dinheiro no bolso; passivos tiram.', fonte: 'Pai Rico, Pai Pobre — Robert Kiyosaki' },
  { tema: '💰 Finanças', texto: 'Antes de comprar, pergunte: cabe no meu limite?', fonte: 'FinanceKR PRO' },
  { tema: '🌎 Economia', texto: 'Juros compostos trabalham a favor de quem guarda e contra quem deve.', fonte: 'Banco Central — educação financeira' },
  { tema: '📚 Livro', texto: 'Aprender 5 minutos por dia muda o ano inteiro.', fonte: 'KR Academy' },
  { tema: '🙏 Fé', texto: 'O Senhor é o meu pastor; nada me faltará.', fonte: 'Salmo 23:1' },
]
export const PHRASES = DAILY_MESSAGES.map((m) => `${m.tema}: “${m.texto}” — ${m.fonte}`)
export const dailyMessage = (d = new Date()) => {
  const start = new Date(d.getFullYear(), 0, 0)
  const day = Math.floor((d.getTime() - start.getTime()) / 86400000)
  return DAILY_MESSAGES[day % DAILY_MESSAGES.length]
}
export const phraseOfDay = (d = new Date()) => { const m = dailyMessage(d); return `${m.tema}: “${m.texto}” — ${m.fonte}` }

/** Série de saldo acumulado por mês (receitas − despesas pagas), para gráfico ondulado. */
export function balanceSeries(data: AppData, months = 6) {
  const now = new Date(); const out: { label: string; cents: number }[] = []; let acc = 0
  // saldo inicial estimado: total contas menos efeito dos lançamentos pagos conhecidos é complexo;
  // usamos fluxo acumulado realizado dos últimos meses, rotulado como evolução do fluxo.
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const t = monthTotals(data.txs, key)
    acc += t.receitas - t.despesasPagas
    out.push({ label: key.slice(5) + '/' + key.slice(2, 4), cents: acc })
  }
  return out
}
export function monthlyFlow(data: AppData, months = 6) {
  const now = new Date(); const out: { label: string; receitas: number; despesas: number }[] = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const t = monthTotals(data.txs, key)
    out.push({ label: key.slice(5) + '/' + key.slice(2, 4), receitas: t.receitas, despesas: t.despesas })
  }
  return out
}
export const marketTotal = (items: MarketItem[]) => items.reduce((s, i) => s + Math.round(i.qty * i.priceCents), 0)
export function marketByStore(items: MarketItem[]) {
  const m = new Map<string, number>()
  for (const i of items) m.set(i.store || 'Sem mercado', (m.get(i.store || 'Sem mercado') || 0) + Math.round(i.qty * i.priceCents))
  return [...m.entries()].map(([store, cents]) => ({ store, cents })).sort((a, b) => a.cents - b.cents)
}
export const assetValue = (a: Asset) => Math.round(a.qty * a.priceCents)
export const portfolioTotal = (assets: Asset[]) => assets.reduce((s, a) => s + assetValue(a), 0)
export const dividendsTotal = (assets: Asset[]) => assets.reduce((s, a) => s + a.dividendCents, 0)
/** Delivery: lucro líquido com custos editáveis R$0,20+0,20/km padrão do MASTER. */
export function deliveryProfit(grossCents: number, km: number, fuelPerKmCents = 20, maintPerKmCents = 20) {
  const cost = Math.round(km * (fuelPerKmCents + maintPerKmCents))
  return { costCents: cost, netCents: grossCents - cost, perKmCents: km > 0 ? Math.round((grossCents - cost) / km) : 0 }
}
export const KM_BANDS = [110, 150, 190] // baixo/médio/cheio R$/km em centavos (MASTER)

export interface Course { id: string; name: string; modules: string[]; hours?: string; category?: string; provider?: string; url?: string; desc?: string }
export const COURSE_CATEGORIES = ['Todas','🤖 IA e Agentes','📈 Analista de Dados','📱 Apps e Desenvolvimento','🎬 Criador de Conteúdo','💰 Finanças e Negócios','❤️ Saúde e Vida','🧠 Desenvolvimento Pessoal']
export const COURSES: Course[] = [
  { id: 'edfisica', category: '❤️ Saúde e Vida', name: '🏋️ Educação Física / Personal', modules: ['Introdução','Anatomia','Músculos','Esqueleto','Articulações','Fisiologia','Biomecânica','Avaliação','Musculação','Hipertrofia','Força','Emagrecimento','Cardio','Pernas','Mobilidade','Nutrição','Recuperação','Lesões','Periodização','Planejamento'] },
  { id: 'ia', category: '🤖 IA e Agentes', provider: 'Fundação Bradesco (grátis)', url: 'https://www.ev.org.br/', desc: 'Comece grátis e avance no seu ritmo; confira a gratuidade no site oficial.', name: '🤖 Inteligência Artificial', modules: ['Fundamentos','IA generativa','Prompts','ChatGPT','Imagens','Vídeos','Automação','Programação','Negócios','Agentes'] },
  { id: 'financas', category: '💰 Finanças e Negócios', provider: 'Fundação Bradesco / Banco Central (grátis)', url: 'https://www.ev.org.br/', name: '💰 Finanças Pessoais', modules: ['Mentalidade','Orçamento','Receitas e despesas','Dívidas','Reserva','Juros','Inflação, Selic e CDI','Metas','Crédito','Financiamento e consórcio','Patrimônio','Independência'] },
  { id: 'investidor', category: '💰 Finanças e Negócios', provider: 'B3 Educação (grátis)', url: 'https://edu.b3.com.br/', name: '📈 Investidor', modules: ['Fundamentos','Renda fixa','Tesouro','CDB, LCI e LCA','FIIs','Ações','ETFs e BDRs','Dividendos','Análise','Carteira'] },
  { id: 'afiliados', category: '🎬 Criador de Conteúdo', provider: 'Sebrae (grátis)', url: 'https://www.sebrae.com.br/', name: '🛍️ Marketing de Afiliados', modules: ['Fundamentos','Programas','Nichos','Produtos','Público','Orgânico','Sem rosto e sem voz','Vídeos com IA','Redes e conversão','Comissões','Automação'] },
  { id: 'produtividade', name: '⏰ Produtividade', modules: ['Organização','Planejamento','Prioridades','Hábitos','Foco','Procrastinação','Automação','Sustentabilidade'] },
  { id: 'emocional', name: '🧠 Inteligência Emocional', modules: ['Autoconhecimento','Controle emocional','Comunicação','Resiliência','Relacionamentos','Desenvolvimento'] },
  { id: 'mei', category: '💰 Finanças e Negócios', provider: 'Sebrae (grátis)', url: 'https://www.sebrae.com.br/', name: '🏢 Empreendedorismo e MEI', hours: '40h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'excel', category: '📱 Apps e Desenvolvimento', provider: 'Fundação Bradesco (grátis)', url: 'https://www.ev.org.br/', name: '📊 Excel e Power BI', hours: '50h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'imobiliario', name: '🏠 Imobiliário, CAIXA e Consórcio', hours: '40h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'motofrete', category: '💰 Finanças e Negócios', provider: 'SEST SENAT (grátis)', url: 'https://www.sestsenat.org.br/', name: '🏍️ Motofrete e Logística', hours: '40h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'programacao', category: '📱 Apps e Desenvolvimento', provider: 'freeCodeCamp + MDN (grátis)', url: 'https://www.freecodecamp.org/', name: '💻 Programação, Apps e Automação', hours: '60h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'claude', category: '🤖 IA e Agentes', provider: 'Anthropic — cursos oficiais (grátis)', url: 'https://anthropic.skilljar.com/', desc: '100 lições em 10 blocos (imagem dele) + plano de 12 semanas, 15 min/dia: sem.1-2 noções básicas (32 aulas), 3-4 prompts (45), 5-6 documentos (21), 7-8 conteúdo (28), 9-10 produtividade (24), 11-12 projetos (20). Confira no site oficial.', name: '🤖 Claude IA Master — 100 lições / 12 semanas', modules: ['1. Getting Started — lições 1–10','2. Prompting — lições 11–20','3. Content Creation — lições 21–30','4. Skills — lições 31–40','5. Collaboration — lições 41–50','6. Integrations — lições 51–60','7. Automation — lições 61–70','8. Claude Code — lições 71–80','9. Use Cases — lições 81–90','10. Advanced User — lições 91–100'] },
  { id: 'rh', name: '👥 RH', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'administracao', name: '🏢 Administração', modules: Array.from({length:15},(_,i)=>`Módulo ${i+1}`) },
  { id: 'empresa-virtual', name: '🏭 Empresa Virtual (simulação)', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'empreendedorismo12', name: '🚀 Empreendedorismo', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'empreendimentos', name: '🏗️ Empreendimentos', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'desenv-pessoal', name: '🌱 Desenvolvimento Pessoal', modules: Array.from({length:15},(_,i)=>`Módulo ${i+1}`) },
  { id: 'bots', name: '🤖 Bots', modules: Array.from({length:15},(_,i)=>`Módulo ${i+1}`) },
  { id: 'apis', name: '🔌 APIs', modules: Array.from({length:15},(_,i)=>`Módulo ${i+1}`) },
  { id: 'agentes-ia', name: '🧠 Agentes IA', modules: Array.from({length:20},(_,i)=>`Módulo ${i+1}`) },
  { id: 'psicologia-social', name: '👥 Psicologia Social', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'psicanalise', name: '🛋️ Psicanálise Introdutória', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'problemas', name: '🧩 Resolução de Problemas', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'comunicacao', name: '🎤 Comunicação e Público', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'mentalidade', name: '💎 Mentalidade Financeira', modules: Array.from({length:15},(_,i)=>`Módulo ${i+1}`) },
  { id: 'conhecimento', name: '📚 Gestão do Conhecimento', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'pensamento-critico', name: '🔍 Pensamento Crítico', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'negociacao', name: '🤝 Negociação Ética', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'disciplina', name: '🎯 Disciplina', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'lideranca', name: '👑 Liderança', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'cultura-digital', name: '🌐 Cultura Digital', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'agentes-pessoais', category: '🤖 IA e Agentes', provider: 'Sites oficiais de cada agente', url: 'https://muse.ai', desc: 'Das imagens dele (Ana de Castro): Muse grátis+planos na nuvem da Meta, o mais simples; OpenBot grátis p/ uso pessoal no seu computador; Grok Bot na nuvem, só com assinatura; Hermes plano grátis, modelos pagos; OpenClaw grátis código aberto, técnico. Preço/acesso mudam: confira no site oficial. Nunca compartilhe senha/chave.', name: '🤖 Agentes Pessoais de IA (Muse, OpenBot, Grok Bot, Hermes, OpenClaw)', modules: ['Muse — nuvem da Meta, o mais simples (muse.ai)','OpenBot — equipe de agentes no seu computador (openbot.run)','Grok Bot — bots na nuvem, com assinatura (grok.com)','Hermes — agente que aprende e lembra (hermesagent.com)','OpenClaw — código aberto no seu computador (openclaw.ai)','Segurança: senhas, chaves e permissões','Exercício prático no FinanceKR/Achadinhos'] },
  { id: 'ia-gratis', category: '🤖 IA e Agentes', provider: 'Fundação Bradesco + Escola Virtual de Governo (grátis)', url: 'https://www.ev.org.br/', desc: 'IA do zero, em português e grátis, com certificado conforme a instituição.', name: '🤖 IA na Prática — cursos gratuitos', modules: ['O que é IA','Prompts no dia a dia','IA para finanças','IA para vendas e Achadinhos','Imagens e vídeos com IA','Automação simples','Segurança e limites da IA'] },
  { id: 'criar-apps', category: '📱 Apps e Desenvolvimento', provider: 'freeCodeCamp + MDN + web.dev (grátis)', url: 'https://www.freecodecamp.org/', desc: 'Do HTML ao primeiro app publicado, grátis e no seu ritmo.', name: '📱 Criação de Aplicativos do Zero', modules: ['HTML e CSS','JavaScript','React','PWA instalável (igual este app)','GitHub e publicação grátis','Banco de dados e login','Publicar e atualizar seu app'] },
  { id: 'desenvolvedor', category: '📱 Apps e Desenvolvimento', provider: 'freeCodeCamp + GitHub Skills + MDN (grátis)', url: 'https://skills.github.com/', desc: 'Trilha de desenvolvedor iniciante, 100% gratuita.', name: '💻 Desenvolvedor — trilha gratuita', modules: ['Lógica de programação','HTML, CSS e JavaScript','Git e GitHub','APIs','Banco de dados','Testes','Portfólio e primeiros projetos'] },
  { id: 'criador-conteudo', category: '🎬 Criador de Conteúdo', provider: 'Sebrae + YouTube Creators (grátis)', url: 'https://www.youtube.com/creators/', desc: 'Reels, TikTok e YouTube sem gastar: roteiro, gravação no celular e IA.', name: '🎬 Criador de Conteúdo do Zero', modules: ['Nicho e público','Roteiro curto que prende','Gravar no celular','Editar grátis (CapCut)','Reels e TikTok Shop','YouTube e Shorts','Calendário de postagens'] },
  { id: 'alimentar', name: '🥗 Educação Alimentar (trilha complementar)', modules: Array.from({length:8},(_,i)=>`Módulo ${i+1}`) },
  { id: 'claude-master-completo', category: '🤖 IA e Agentes', provider: 'FinanceKR Academy + Anthropic oficial (grátis)', url: 'https://anthropic.skilljar.com/', desc: 'Curso completo dentro do app: 4 semanas, aulas em texto simples, tarefa prática, vídeo gratuito, podcast/audiobook pela voz do aparelho e ebook para baixar. Sem promessa de certificado oficial — certificado só na plataforma oficial, se houver.', name: '🤖 Claude Master Completo — 4 semanas (no app)', modules: ['Semana 1 — Fundamentos do Claude','Semana 2 — Claude Code e automação','Semana 3 — Criar com o Claude','Semana 4 — Projetos reais'] },
  { id: 'analista-dados-completo', category: '📈 Analista de Dados', provider: 'FinanceKR Academy + oficiais gratuitos (Bradesco, freeCodeCamp, Microsoft Learn)', url: 'https://learn.microsoft.com/pt-br/training/powerplatform/power-bi', desc: 'Curso completo dentro do app: Word, Excel (40 tarefas), Google Sheets, SQL, Tableau, Power BI e Python, com aulas, tarefas usando suas finanças/vendas, vídeo gratuito, podcast/audiobook e ebook. 80% prática, no seu ritmo.', name: '📈 Analista de Dados Completo (no app)', modules: ['01 · Word e documentos','02 · Excel (40 tarefas)','03 · Google Sheets (12 tarefas)','04 · SQL (25 tarefas)','05 · Tableau (12 tarefas)','06 · Power BI (43 tarefas)','07 · Python (12 tarefas)'] },
]
export const LIBRARY_LINKS: [string, string][] = [
  ['Fundação Bradesco', 'https://www.ev.org.br/'],
  ['Sebrae', 'https://www.sebrae.com.br/'],
  ['FGV Educação', 'https://educacao-executiva.fgv.br/'],
  ['Escola Virtual de Governo', 'https://www.escolavirtual.gov.br/'],
  ['Aprenda Mais MEC', 'https://aprendamais.mec.gov.br/'],
  ['IFRS', 'https://ifrs.edu.br/'],
  ['SEST SENAT', 'https://www.sestsenat.org.br/'],
  ['Senado Saberes', 'https://saberes.senado.leg.br/'],
  ['Domínio Público', 'https://www.dominiopublico.gov.br/'],
  ['Project Gutenberg', 'https://www.gutenberg.org/'],
  ['LibriVox (audiolivros)', 'https://librivox.org/'],
  ['SciELO Livros', 'https://books.scielo.org/'],
]
export const NEW_IDEAS: [string, string, string][] = [
  ['domingo', '🏍️ Modo Domingo', 'Meta de R$135 em domingos e feriados oficiais (exceto facultativos), com contador do dia.'],
  ['sonhos', '🏰 Cofre de Sonhos', 'Caixinha com foto do sonho e barra de progresso grande.'],
  ['comparador', '🛒 Comparador de Mercado', 'Mesma lista em mercados diferentes, mostra o mais barato.'],
  ['diario', '🏆 Diário de Vitórias', 'Anote uma vitória por dia, por menor que seja.'],
  ['timeline', '📈 Linha do Tempo do Patrimônio', 'Gráfico ondulado da evolução mês a mês.'],
  ['documentos', '🪪 Carteira de Documentos', 'Validades de CNH, seguro da moto e documentos com alerta.'],
  ['viagem', '✈️ Modo Viagem', 'Orçamento da viagem separado, sem misturar com o mês.'],
  ['emergencia', '🚨 Botão de Emergência', 'Backup rápido e acessos importantes se perder o celular.'],
  ['resumo', '🎧 Resumo Semanal Falado', 'Gasparzinho lê o resumo da semana em voz alta.'],
  ['mapa', '🗺️ Mapa do Conhecimento', 'Veja o que já estudou na Academy e o próximo passo.'],
]
export const currentMonth = () => monthKey(new Date().toISOString().slice(0, 10))

/** Diárias de domingos/feriados: totais sem duplicar (o lançamento financeiro é único, via txId). */
export function diariasSummary(diarias: Rec[], goalCents = 13500, ref = new Date()) {
  const month = `${ref.getFullYear()}-${String(ref.getMonth()+1).padStart(2,'0')}`
  const received = diarias.filter(d=>d.status==='recebido')
  const monthList = received.filter(d=>d.date.startsWith(month))
  const yearList = received.filter(d=>d.date.startsWith(String(ref.getFullYear())))
  const sum=(l:Rec[])=>l.reduce((a,d)=>a+d.amountCents,0)
  return { totalCents: sum(received), monthCents: sum(monthList), monthCount: monthList.length,
    yearCents: sum(yearList), yearCount: yearList.length,
    sundays: received.filter(d=>d.kind==='domingo').length,
    holidays: received.filter(d=>d.kind==='feriado').length,
    pendingCents: sum(diarias.filter(d=>d.status!=='recebido')),
    goalCents, goalPct: goalCents>0 && monthList.length ? Math.min(100, Math.round(sum(monthList)/(goalCents*monthList.length)*100)) : 0 }
}
export const isSundayISO = (iso: string) => new Date(iso+'T12:00:00').getDay()===0

/** Feriados nacionais oficiais BR (fixos + Sexta-feira Santa). Carnaval/Corpus Christi são ponto facultativo federal: separados, só contam se ele marcar. */
export function easterSunday(year: number) {
  const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3)
  const h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451)
  const month=Math.floor((h+l-7*m+114)/31),day=((h+l-7*m+114)%31)+1
  return new Date(Date.UTC(year,month-1,day))
}
const isoUTC=(d:Date)=>d.toISOString().slice(0,10)
const addDays=(d:Date,n:number)=>new Date(d.getTime()+n*86400000)
export interface Holiday { date: string; name: string; official: boolean }
export function brHolidays(year: number): Holiday[] {
  const easter=easterSunday(year)
  const fixed:[string,string][]=[['01-01','Confraternização Universal'],['04-21','Tiradentes'],['05-01','Dia do Trabalho'],
    ['09-07','Independência'],['10-12','Nossa Senhora Aparecida'],['11-02','Finados'],['11-15','Proclamação da República'],
    ['11-20','Consciência Negra'],['12-25','Natal']]
  const official: Holiday[]=[...fixed.map(([md,name])=>({date:`${year}-${md}`,name,official:true})),
    {date:isoUTC(addDays(easter,-2)),name:'Sexta-feira Santa',official:true}]
  const facultative: Holiday[]=[
    {date:isoUTC(addDays(easter,-48)),name:'Carnaval (segunda) — ponto facultativo',official:false},
    {date:isoUTC(addDays(easter,-47)),name:'Carnaval (terça) — ponto facultativo',official:false},
    {date:isoUTC(addDays(easter,-46)),name:'Quarta-feira de Cinzas — ponto facultativo',official:false},
    {date:isoUTC(addDays(easter,60)),name:'Corpus Christi — ponto facultativo',official:false}]
  return [...official,...facultative].sort((a,b)=>a.date.localeCompare(b.date))
}
export interface SpecialDay { date: string; label: string; kind: 'domingo'|'feriado'|'facultativo' }
export function specialDays(year: number): SpecialDay[] {
  const map=new Map<string,SpecialDay>()
  for(let d=new Date(Date.UTC(year,0,1)); d.getUTCFullYear()===year; d=addDays(d,1))
    if(d.getUTCDay()===0) map.set(isoUTC(d),{date:isoUTC(d),label:'Domingo',kind:'domingo'})
  for(const h of brHolidays(year)) {
    const existing=map.get(h.date)
    if(h.official) map.set(h.date,{date:h.date,label:existing?`Domingo + ${h.name}`:h.name,kind:'feriado'})
    else if(!existing) map.set(h.date,{date:h.date,label:h.name,kind:'facultativo'})
  }
  return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date))
}
/** Previsto = domingos + feriados oficiais (sem duplicar domingo-feriado, sem facultativo). Recebido = registros dele. */
export function diariasCalendar(year: number, diarias: Rec[], goalCents = 13500) {
  const days=specialDays(year)
  const payable=days.filter(d=>d.kind!=='facultativo')
  const received=diarias.filter(d=>d.status==='recebido' && d.date.startsWith(String(year)))
  const months=Array.from({length:12},(_,i)=>{
    const mk=`${year}-${String(i+1).padStart(2,'0')}`
    const prev=payable.filter(d=>d.date.startsWith(mk))
    const rec=received.filter(d=>d.date.startsWith(mk))
    return { month: mk, previstas: prev.length, previstoCents: prev.length*goalCents,
      recebidas: rec.length, recebidoCents: rec.reduce((a,d)=>a+d.amountCents,0) }
  })
  return { days, months, previstas: payable.length, previstoCents: payable.length*goalCents,
    recebidas: received.length, recebidoCents: received.reduce((a,d)=>a+d.amountCents,0) }
}
