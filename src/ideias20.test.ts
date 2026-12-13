import { describe, expect, it } from 'vitest'
import { mergeSeedData, type AppData, type Tx } from './lib'
import { emptyMaster, normalizeMaster } from './master'
import { seedPlanning } from './planning2027'
import {
  IDEIAS20, bankCompare, budget503020, cardRadar, commissionsSummary, compoundInterest,
  decimoTerceiro, diariasForecast, discountCalc, emptyIdeias20, healthSummary, marketSummary,
  missionXp, motoSummary, normalizeIdeias20, obraMap, promoStatus, roundUpTroco, scamCheck,
  subscriptionHunt, timelineMilestones, trilha10Mil,
} from './ideias20'

const tx = (id: string, type: Tx['type'], description: string, category: string, amountCents: number, date: string, paid = true): Tx =>
  ({ id, type, description, category, amountCents, date, paid, createdAt: date + 'T00:00:00Z' })
const data: AppData = mergeSeedData({
  accounts: [
    { id: 'nu', name: 'Nubank', kind: 'Nubank', balanceCents: 35204, color: '#8b5cf6' },
    { id: 'mp', name: 'Mercado Pago', kind: 'Mercado Pago', balanceCents: 31953, color: '#38bdf8' },
  ],
  txs: [
    tx('t1', 'despesa', 'Gasolina', 'Moto', 4000, '2026-12-13'),
    tx('t2', 'despesa', 'Netflix', 'Assinaturas', 4490, '2026-11-04'),
    tx('t3', 'despesa', 'Netflix', 'Assinaturas', 4490, '2026-12-04', false),
    tx('t4', 'despesa', 'Mercado', 'Mercado', 12345, '2026-12-10'),
    tx('t5', 'despesa', 'Fatura Nubank', 'Cartão Nubank', 50000, '2026-12-20', false),
  ],
  pots: [{ id: 'reserva', name: 'Reserva', emoji: '🎯', goalCents: 1000000, savedCents: 250000 }],
})
const master = normalizeMaster(null)
const planning = seedPlanning(null)

describe('20 Ideias Novas', () => {
  it('catálogo tem as 20 ideias aprovadas', () => {
    expect(IDEIAS20).toHaveLength(20)
    expect(IDEIAS20.map(([, n]) => n)).toContain('Escudo Anti-Golpe')
    expect(normalizeIdeias20(null)).toEqual(emptyIdeias20)
  })
  it('1 Cofrinho Inteligente: troco de arredondar despesas do mês', () => {
    const r = roundUpTroco(data.txs, '2026-12', 500)
    // gasolina 40,00 troco 0; Netflix 44,90 -> 0,10; mercado 123,45 -> 1,55; fatura 500 -> 0 (+ seeds dez)
    expect(r.trocoCents).toBeGreaterThanOrEqual(165)
    expect(roundUpTroco([tx('x', 'despesa', 'A', 'Outros', 4490, '2026-12-01')], '2026-12', 500).trocoCents).toBe(10)
  })
  it('2 Mapa da Obra usa financiamento real editável', () => {
    const o = obraMap(master)
    expect(o.empreendimento).toContain('Griffe Club')
    expect(o.entradaTotal).toBe(36)
    expect(o.progressoPct).toBeGreaterThan(0)
  })
  it('4 Radar de Promoções compara alvo com preço guardado', () => {
    const watch = { id: 'p1', product: 'Arroz 5kg', targetCents: 2000, store: '' }
    const prices = [{ id: 'a', product: 'arroz 5kg', store: 'Mercado X', priceCents: 1890, qty: 1, unit: 'un', date: '2026-12-13' }]
    expect(promoStatus(watch, prices).hit).toBe(true)
    expect(promoStatus({ ...watch, targetCents: 1500 }, prices).missingCents).toBe(390)
    expect(promoStatus(watch, []).best).toBeNull()
  })
  it('5 Comissões soma recebido/pendente sem inventar', () => {
    const items = [
      { id: '1', title: 'Comissão Shopee', amountCents: 890, date: '2026-12-10', extra: 'Shopee', status: 'recebido' },
      { id: '2', title: 'Comissão TikTok Shop', amountCents: 330, date: '2026-12-11', extra: 'TikTok Shop', status: 'pendente' },
    ]
    const c = commissionsSummary(items, '2026-12')
    expect(c.receivedCents).toBe(890); expect(c.pendingCents).toBe(330); expect(c.monthCents).toBe(1220)
  })
  it('6 Previsão de Diárias: domingos/feriados oficiais × R$135', () => {
    const f = diariasForecast(master, '2026-12-13', 30)
    expect(f.goalCents).toBe(13500)
    expect(f.upcoming.length).toBeGreaterThanOrEqual(4)
    expect(f.upcomingCents).toBe(f.upcoming.length * 13500)
    expect(f.next?.date).toBe('2026-12-13')
  })
  it('7 Controle da Moto soma categoria Moto e média de gasolina', () => {
    const m = motoSummary(data.txs, '2026-12')
    expect(m.monthCents).toBe(4000); expect(m.fuelAvgCents).toBe(4000)
  })
  it('8/9 Mercado e Saúde leem o Master (exemplo marcado)', () => {
    const mk = marketSummary(master)
    expect(mk.exampleCount).toBeGreaterThan(0)
    const h = healthSummary({ ...master, waterMl: 1420, workouts: [{ id: 'w', title: 'Treino', amountCents: 0, date: '2026-12-13', extra: '', status: 'feito' }] }, '2026-12-13')
    expect(h.workoutsWeek).toBe(1); expect(h.waterPct).toBe(50)
  })
  it('10 Missão do Dia XP soma pontos e nível', () => {
    const xp = missionXp({ ...emptyIdeias20, missionDone: { '2026-12-13': ['lancar', 'guardar'] } }, '2026-12-13')
    expect(xp.todayXp).toBe(25); expect(xp.level).toBe(1)
  })
  it('11 Calculadora: juros compostos, desconto e 50/30/20', () => {
    const c = compoundInterest(100000, 20000, 1, 12)
    expect(c.investedCents).toBe(340000); expect(c.finalCents).toBeGreaterThan(c.investedCents)
    expect(discountCalc(10000, 10)).toEqual({ offCents: 1000, finalCents: 9000 })
    expect(budget503020(320000)).toEqual({ necessidades: 160000, desejos: 96000, futuro: 64000 })
  })
  it('12 Caçador de Assinaturas detecta Netflix e economia', () => {
    const h = subscriptionHunt(data.txs, ['netflix'])
    expect(h.subs.some((s) => s.name === 'netflix')).toBe(true)
    expect(h.savingYearCents).toBe(4490 * 12)
  })
  it('13 Trilha dos R$ 10 Mil usa reserva real das caixinhas', () => {
    const t = trilha10Mil(data, 30000)
    expect(t.savedCents).toBe(250000); expect(t.pct).toBe(25); expect(t.monthsToGoal).toBe(25)
  })
  it('14 Radar de Cartões junta faturas e cartão a pagar com limite dele', () => {
    const cards = cardRadar(data, planning, { 'Cartão Nubank': 100000 }, '2026-12-13')
    expect(cards.length).toBeGreaterThan(0)
    const nu = cards.find((c) => c.name === 'Cartão Nubank')
    expect(nu?.openCents).toBe(50000); expect(nu?.usePct).toBe(50)
  })
  it('15 Comparador de Bancos ordena por saldo real', () => {
    const b = bankCompare(data)
    expect(b.best?.name).toBe('Nubank'); expect(b.totalCents).toBe(67157)
  })
  it('16 Planejador do 13º proporcional e divisão', () => {
    const d = decimoTerceiro(180400, 12, emptyIdeias20.decimoSplit)
    expect(d.totalCents).toBe(180400)
    expect(d.parts.reserva).toBe(72160)
    expect(decimoTerceiro(180400, 6, emptyIdeias20.decimoSplit).totalCents).toBe(90200)
  })
  it('19 Linha do Tempo 2027–2030 com marcos reais e dele', () => {
    const tl = timelineMilestones(data, master, planning, [{ id: 'x', year: 2028, title: '🎯 Trocar a moto' }])
    expect(tl.some((m) => m.title.includes('Cofrinho 2027'))).toBe(true)
    expect(tl.some((m) => m.custom === 'x')).toBe(true)
    expect(tl.every((m) => m.year >= 2027 && m.year <= 2030)).toBe(true)
  })
  it('20 Escudo Anti-Golpe detecta sinais e não inventa risco', () => {
    const bad = scamCheck('URGENTE: seu banco bloqueou! Clique em bit.ly/x e passe o código do Pix agora')
    expect(bad.score).toBeGreaterThanOrEqual(50)
    expect(scamCheck('Oi filho, almoço domingo?').score).toBe(0)
    expect(emptyMaster.family).toEqual([])
  })
})
