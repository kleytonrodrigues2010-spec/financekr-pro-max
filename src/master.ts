import { monthKey, monthTotals, type AppData } from './lib'

export interface Rec { id: string; title: string; amountCents: number; date: string; extra: string; status: string; kind?: string; competence?: string; dueDate?: string; bank?: string; txId?: string }
export interface FamilyMember { id: string; name: string; relation: string; birth: string; notes: string; linkedToId: string }
export const FAMILY_RELATIONS = ['Pai', 'Mãe', 'Filho(a)', 'Irmão/Irmã', 'Avô/Avó', 'Neto(a)', 'Cônjuge', 'Outro']
/** 11 tipos exatos do protótipo Condominio.html do pacote (2026-12-13). */
export const CONDO_TYPES = [
  'Taxa condominial', 'Água', 'Gás', 'Energia comum', 'Fundo de reserva', 'Manutenção',
  'Segurança e portaria', 'Limpeza', 'Taxa extraordinária', 'Multas e juros', 'Outras cobranças',
]
export interface MarketItem { id: string; name: string; qty: number; priceCents: number; store: string; bought: boolean }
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
  fonte: string; obs: string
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
  amortizacaoExtraCents: 0, amortizacaoModo: 'prazo',
  fonte: 'Backup FinanceKR-backup_3.json (propertyStatement, home e itens do apartamento) + Super Master 6.2.0 (Torre B, unidade 712) + MASTER (38,2m², PRICE 420 a confirmar). Confira no contrato.',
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
  const totalInterest = (principal: number, pay: number, maxMonths: number) => {
    let bal = principal, interest = 0, n = 0
    while (bal > 0 && n < maxMonths + 1200) { const j = bal * i; interest += j; bal -= Math.min(bal, pay - j); n++ }
    return { interest: Math.round(interest), months: n }
  }
  const before = totalInterest(balanceCents, payment, monthsLeft)
  const newBalance = Math.max(0, balanceCents - extraCents)
  const newPayment = mode === 'prestacao' ? pricePayment(newBalance, annualRatePct, monthsLeft) : payment
  const after = totalInterest(newBalance, newPayment, monthsLeft)
  return {
    paymentCents: payment, newPaymentCents: newPayment,
    interestBeforeCents: before.interest, interestAfterCents: after.interest,
    interestSavedCents: Math.max(0, before.interest - after.interest),
    monthsBefore: before.months, monthsAfter: after.months,
    monthsSaved: Math.max(0, before.months - after.months), newBalanceCents: newBalance,
  }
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
  vales: UltragazVale[]; pix: Rec[]; diarias: Rec[]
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
  diarias: [], receivedByMonthCents: [...EMPRESA_2026_CENTS], receivedDetails: EMPRESA_2026_DETAILS.map((d) => ({ ...d })), receivedYear: 2026,
  lastPixDate: '2026-12-08', lastPixCents: 320000, lastPixFrom: 'Comércio de Gás Nossa Senhora Aparecida', lastPixNotes: 'Último comprovante de dezembro/2026',
  seededEmpresa20261213: true,
}
export const ultragazPendingCents = (u: Ultragaz) => u.vales.filter(v=>v.status==='a-descontar').reduce((s,v)=>s+v.amountCents,0)
export const ultragazByDiscountMonth = (u: Ultragaz) => { const m=new Map<string,number>(); for(const v of u.vales) if(v.status==='a-descontar') m.set(v.discountMonth,(m.get(v.discountMonth)||0)+v.amountCents); return [...m.entries()].sort().map(([month,cents])=>({month,cents})) }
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
}
export const emptyMaster: MasterData = {
  condoFeeCents: 32000, condoOccupied: false, condo: [], apartment: [], market: [], assets: [],
  empresa: [], delivery: [], achadinhos: [], health: [], workouts: [], agenda: [], fiscal: [],
  courses: {}, waterMl: 0, bottleMl: 710, tickerManual: '', tickerSource: '', tickerAt: '',
  ideasDone: [], diary: [], travel: [], family: [],
  financing: { ...emptyFinancing, jurosObraHistorico: emptyFinancing.jurosObraHistorico.map((r) => ({ ...r })) },
  consorcio: { ...emptyConsorcio }, deliveryRuns: [], deliveryCostPerKmCents: 40,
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
        diarias: Array.isArray(rawU.diarias) ? rawU.diarias : [],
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
  { tema: '💰 Finanças', texto: 'De moeda em moeda, construindo patrimônio.', fonte: 'FinanceKR PRO MAX' },
  { tema: '📈 Investimentos', texto: 'O tempo no mercado costuma vencer tentar adivinhar o mercado.', fonte: 'Princípio clássico de investimentos' },
  { tema: '🚀 Empreendedorismo', texto: 'Comece pequeno, venda todo dia, reinvista no que funciona.', fonte: 'Sebrae — gestão de pequenos negócios' },
  { tema: '📚 Livro', texto: 'Pague-se primeiro: guarde antes de gastar.', fonte: 'O Homem Mais Rico da Babilônia — George S. Clason' },
  { tema: '💰 Finanças', texto: 'Reserva primeiro, gasto depois.', fonte: 'FinanceKR PRO MAX' },
  { tema: '🌎 Economia', texto: 'Inflação é o imposto silencioso: dinheiro parado perde poder de compra.', fonte: 'Banco Central — educação financeira' },
  { tema: '📚 Livro', texto: 'Hábitos pequenos, repetidos, viram resultado grande.', fonte: 'Hábitos Atômicos — James Clear' },
  { tema: '📈 Investimentos', texto: 'Diversificar é não depender de uma única fonte.', fonte: 'B3 Educação' },
  { tema: '🚀 Empreendedorismo', texto: 'Quem conhece o cliente, vende sem empurrar.', fonte: 'Sebrae — marketing para pequenos negócios' },
  { tema: '📚 Livro', texto: 'Ativos colocam dinheiro no bolso; passivos tiram.', fonte: 'Pai Rico, Pai Pobre — Robert Kiyosaki' },
  { tema: '💰 Finanças', texto: 'Antes de comprar, pergunte: cabe no meu limite?', fonte: 'FinanceKR PRO MAX' },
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

export interface Course { id: string; name: string; modules: string[]; hours?: string }
export const COURSES: Course[] = [
  { id: 'edfisica', name: '🏋️ Educação Física / Personal', modules: ['Introdução','Anatomia','Músculos','Esqueleto','Articulações','Fisiologia','Biomecânica','Avaliação','Musculação','Hipertrofia','Força','Emagrecimento','Cardio','Pernas','Mobilidade','Nutrição','Recuperação','Lesões','Periodização','Planejamento'] },
  { id: 'ia', name: '🤖 Inteligência Artificial', modules: ['Fundamentos','IA generativa','Prompts','ChatGPT','Imagens','Vídeos','Automação','Programação','Negócios','Agentes'] },
  { id: 'financas', name: '💰 Finanças Pessoais', modules: ['Mentalidade','Orçamento','Receitas e despesas','Dívidas','Reserva','Juros','Inflação, Selic e CDI','Metas','Crédito','Financiamento e consórcio','Patrimônio','Independência'] },
  { id: 'investidor', name: '📈 Investidor', modules: ['Fundamentos','Renda fixa','Tesouro','CDB, LCI e LCA','FIIs','Ações','ETFs e BDRs','Dividendos','Análise','Carteira'] },
  { id: 'afiliados', name: '🛍️ Marketing de Afiliados', modules: ['Fundamentos','Programas','Nichos','Produtos','Público','Orgânico','Sem rosto e sem voz','Vídeos com IA','Redes e conversão','Comissões','Automação'] },
  { id: 'produtividade', name: '⏰ Produtividade', modules: ['Organização','Planejamento','Prioridades','Hábitos','Foco','Procrastinação','Automação','Sustentabilidade'] },
  { id: 'emocional', name: '🧠 Inteligência Emocional', modules: ['Autoconhecimento','Controle emocional','Comunicação','Resiliência','Relacionamentos','Desenvolvimento'] },
  { id: 'mei', name: '🏢 Empreendedorismo e MEI', hours: '40h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'excel', name: '📊 Excel e Power BI', hours: '50h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'imobiliario', name: '🏠 Imobiliário, CAIXA e Consórcio', hours: '40h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'motofrete', name: '🏍️ Motofrete e Logística', hours: '40h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'programacao', name: '💻 Programação, Apps e Automação', hours: '60h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'claude', name: '🤖 Claude IA Master', modules: Array.from({length:15},(_,i)=>`Lição ${i+1}`) },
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
  { id: 'alimentar', name: '🥗 Educação Alimentar (trilha complementar)', modules: Array.from({length:8},(_,i)=>`Módulo ${i+1}`) },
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
