import { describe, expect, it } from 'vitest'
import {
  DELIVERY_PLATFORMS, consorcioProjection, deliverySummary, emptyConsorcio,
  emptyFinancing, emptyMaster, financingBalanceCents, financingRatePct, normalizeMaster, payoffScenarios, payoffSimulation, pricePayment, simulateAmortization,
} from './master'

describe('Financiamento Griffe Club Sapopemba (valores do backup, editáveis)', () => {
  it('pré-preenche só o que consta nos arquivos', () => {
    expect(emptyFinancing.empreendimento).toBe('Griffe Club Sapopemba')
    expect(emptyFinancing.torreUnidade).toContain('712')
    expect(emptyFinancing.areaM2).toBe('38,2')
    expect(emptyFinancing.financiadoCents).toBe(23799838) // propertyStatement.financed
    expect(emptyFinancing.prazoMeses).toBe(420)
    expect(emptyFinancing.prestacaoReferenciaCents).toBe(178000) // propertyStatement.monthly
    expect(emptyFinancing.entradaParcelaCents).toBe(46039)
    expect(emptyFinancing.entradaParcelasTotal).toBe(36)
    expect(emptyFinancing.entradaAnualCents).toBe(426657)
    expect(emptyFinancing.obraProgressoPct).toBe(19.98)
    expect(emptyFinancing.jurosObraAtualCents).toBe(62319)
    expect(emptyFinancing.jurosObraHistorico).toHaveLength(5)
    // não consta nos arquivos → vazio, sem inventar
    expect(emptyFinancing.taxaJurosAnualPct).toBe(0)
    expect(emptyFinancing.valorImovelCents).toBe(0)
    expect(emptyFinancing.fgtsSaldoCents).toBe(0)
    expect(emptyFinancing.itbiCents).toBe(0)
  })
  it('PRICE e amortização com economia de juros', () => {
    const p = pricePayment(23799838, 10, 420)
    expect(p).toBeGreaterThan(190000); expect(p).toBeLessThan(210000)
    expect(pricePayment(120000, 0, 12)).toBe(10000)
    const prazo = simulateAmortization(23799838, 10, 420, 1000000, 'prazo')
    expect(prazo.monthsSaved).toBeGreaterThan(0)
    expect(prazo.interestSavedCents).toBeGreaterThan(1000000)
    const prest = simulateAmortization(23799838, 10, 420, 1000000, 'prestacao')
    expect(prest.newPaymentCents).toBeLessThan(prest.paymentCents)
    expect(prest.interestSavedCents).toBeGreaterThan(0)
  })
  it('amortização usa taxa/saldo conhecidos sem exigir preencher (80 mil caem 268 parcelas)', () => {
    expect(emptyFinancing.taxaJurosAnualPct).toBe(0) // campo vazio no aparelho dele
    expect(financingRatePct(emptyFinancing)).toBe(7.9347) // juros efetivos do contrato
    expect(financingBalanceCents(emptyFinancing)).toBe(23799838)
    const r = simulateAmortization(financingBalanceCents(emptyFinancing), financingRatePct(emptyFinancing), 420, 8000000, 'prazo')
    expect(r.monthsBefore).toBe(420); expect(r.monthsSaved).toBe(268); expect(r.monthsAfter).toBe(152)
    expect(r.paymentCents).toBe(163195); expect(r.interestSavedCents).toBeGreaterThan(35000000)
    const p = simulateAmortization(financingBalanceCents(emptyFinancing), financingRatePct(emptyFinancing), 420, 8000000, 'prestacao')
    expect(p.newPaymentCents).toBeLessThan(p.paymentCents); expect(p.interestSavedCents).toBeGreaterThan(0)
  })
  it('quitar em 15 anos: total com juros, prestação e comparação com 420 meses', () => {
    expect(emptyFinancing.metaAnosQuitar).toBe(15)
    const q = payoffSimulation(financingBalanceCents(emptyFinancing), financingRatePct(emptyFinancing), 15, 420)
    expect(q.months).toBe(180)
    expect(q.paymentCents).toBe(222796) // R$ 2.227,96/mês
    expect(q.totalCents).toBe(40103280) // R$ 401.032,80 no financiamento
    expect(q.interestCents).toBe(q.totalCents - 23799838)
    expect(q.contractPaymentCents).toBe(163195)
    expect(q.contractTotalCents).toBe(68541900)
    expect(q.savedCents).toBe(q.contractTotalCents - q.totalCents)
    expect(q.savedCents).toBeGreaterThan(28000000) // economiza > R$ 280 mil de juros
    expect(q.extraMonthlyCents).toBe(222796 - 163195)
    expect(q.monthsSaved).toBe(240)
    // anos editável: 10 anos paga menos juros que 15
    const q10 = payoffSimulation(23799838, 7.9347, 10, 420)
    expect(q10.months).toBe(120); expect(q10.totalCents).toBeLessThan(q.totalCents)
  })
  it('simulação Caixa em anos/meses com valor real, tarifa+seguros e cenários', () => {
    expect(emptyFinancing.metaMesesQuitar).toBe(180) // 15 anos sincronizado
    const fees = (emptyFinancing.posChavesTarifaCents || 0) + (emptyFinancing.posChavesSegurosCents || 0)
    expect(fees).toBe(7200) // R$ 25 tarifa + R$ 47 seguros
    const q = payoffSimulation(23799838, 7.9347, 15, 420, fees)
    expect(q.principalCents).toBe(23799838)
    expect(q.paymentWithFeesCents).toBe(222796 + 7200)
    expect(q.totalWithFeesCents).toBe(40103280 + 7200 * 180)
    expect(q.contractPaymentWithFeesCents).toBe(163195 + 7200) // R$ 1.703,95 pós-chaves
    expect(q.contractTotalWithFeesCents).toBe(68541900 + 7200 * 420)
    expect(q.savedWithFeesCents).toBeGreaterThan(q.savedCents)
    // meses editável: 90 meses = 7,5 anos
    const q90 = payoffSimulation(23799838, 7.9347, 90 / 12, 420, fees)
    expect(q90.months).toBe(90); expect(q90.years).toBe(7.5)
    expect(q90.totalCents).toBeLessThan(q.totalCents)
    // tabela de cenários 5–35 anos: total e juros crescem com o prazo
    const cen = payoffScenarios(23799838, 7.9347, [5, 10, 15, 20, 25, 30, 35], 420, fees)
    expect(cen.map((c) => c.months)).toEqual([60, 120, 180, 240, 300, 360, 420])
    for (let i = 1; i < cen.length; i++) {
      expect(cen[i].totalCents).toBeGreaterThan(cen[i - 1].totalCents)
      expect(cen[i].paymentCents).toBeLessThan(cen[i - 1].paymentCents)
    }
    expect(cen[6].totalCents).toBe(cen[6].contractTotalCents) // 35 anos = contrato
  })
})

describe('Consórcio (só 180 meses consta; resto vazio/editável)', () => {
  it('não inventa administradora, grupo/cota nem carta', () => {
    expect(emptyConsorcio.prazoMeses).toBe(180)
    expect(emptyConsorcio.administradora).toBe('')
    expect(emptyConsorcio.grupo).toBe(''); expect(emptyConsorcio.cota).toBe('')
    expect(emptyConsorcio.cartaCents).toBe(0)
    expect(consorcioProjection(emptyConsorcio).monthlyCents).toBe(0)
  })
  it('projeta 180 meses, taxas, fundo e lances quando preenchido', () => {
    const p = consorcioProjection({ ...emptyConsorcio, cartaCents: 18000000, taxaAdmPct: 18,
      fundoReservaPct: 2, parcelasPagas: 12, lanceProprioCents: 2000000, lanceEmbutidoPct: 10 })
    expect(p.monthlyCents).toBe(120000) // 180.000×1,20/180
    expect(p.feesCents).toBe(3600000)
    expect(p.remainingMonths).toBe(168)
    expect(p.lanceEmbutidoCents).toBe(1800000)
    expect(p.totalBidCents).toBe(3800000)
    expect(p.netCreditCents).toBe(16200000)
  })
})

describe('Entregas por plataforma', () => {
  it('tem todas as 12 plataformas pedidas', () => {
    expect([...DELIVERY_PLATFORMS]).toEqual(['99', 'iFood', 'Uber Envios/Motoboy', 'Rappi', 'Lalamove',
      'Mercado Envios', 'Shopee', 'Loggi', 'Keeta', 'Farmácia', 'Documentos', 'Particulares'])
  })
  it('lucro, repasse, lucro/km e lucro/hora por plataforma', () => {
    const s = deliverySummary([
      { id: '1', platform: 'iFood', date: '2026-12-13', kmPickup: 2, kmDelivery: 8, grossCents: 2000, tipCents: 500, bonusCents: 300, repasseCents: 2500, minutes: 60, notes: '' },
      { id: '2', platform: '99', date: '2026-12-13', kmPickup: 1, kmDelivery: 4, grossCents: 1500, tipCents: 0, bonusCents: 0, repasseCents: 1500, minutes: 30, notes: '' },
    ], 40)
    expect(s.totals.earned).toBe(4300)
    expect(s.totals.net).toBe(4300 - 15 * 40)
    expect(s.totals.repasse).toBe(4000)
    expect(s.byPlatform.find((p) => p.platform === 'iFood')?.perHourCents).toBe(2400)
    expect(s.perKmCents).toBe(Math.round(3700 / 15))
  })
  it('normalizeMaster completa dados antigos sem apagar o que existe', () => {
    const m = normalizeMaster({ condoFeeCents: 99900 } as never)
    expect(m.condoFeeCents).toBe(99900)
    expect(m.financing.financiadoCents).toBe(23799838)
    expect(m.consorcio.prazoMeses).toBe(180)
    expect(m.deliveryRuns).toEqual([])
    expect(emptyMaster.deliveryCostPerKmCents).toBe(40)
  })
})
