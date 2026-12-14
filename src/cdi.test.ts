import { describe, expect, it } from 'vitest'
import { DEFAULT_CDI_BANKS, irRatePct, normalizeCdiBanks, parseBcbCdi, piggyProjection, rankCdiBanks, simulateCdi, type CdiBank } from './cdi'

const bank = (name: string, pctCdi: number): CdiBank => ({ id: name, name, product: 'CDB', pctCdi, note: '' })

describe('Radar CDI', () => {
  it('lê o CDI da API do Banco Central (SGS 4389)', () => {
    expect(parseBcbCdi([{ data: '10/12/2026', valor: '13.65' }])).toEqual({ annualPct: 13.65, dateBR: '10/12/2026' })
    expect(parseBcbCdi([])).toBeNull()
    expect(parseBcbCdi([{ data: 'x', valor: 'abc' }])).toBeNull()
  })

  it('bancos padrão vêm sem taxa inventada (%CDI = 0, ele preenche)', () => {
    expect(DEFAULT_CDI_BANKS.length).toBeGreaterThanOrEqual(8)
    expect(DEFAULT_CDI_BANKS.every((b) => b.pctCdi === 0)).toBe(true)
    expect(normalizeCdiBanks(undefined).length).toBe(DEFAULT_CDI_BANKS.length)
    expect(normalizeCdiBanks([bank('X', 110)])).toHaveLength(1)
  })

  it('IR regressivo por prazo', () => {
    expect(irRatePct(90)).toBe(22.5)
    expect(irRatePct(270)).toBe(20)
    expect(irRatePct(540)).toBe(17.5)
    expect(irRatePct(900)).toBe(15)
  })

  it('simula 100% do CDI por 12 meses com IR de 20%', () => {
    const s = simulateCdi(bank('A', 100), 13.65, 100000, 0, 12) // R$ 1.000
    expect(s.effectiveAnnualPct).toBeCloseTo(13.65)
    expect(s.grossCents).toBe(113650)
    expect(s.profitGrossCents).toBe(13650)
    expect(s.irPct).toBe(20)
    expect(s.irCents).toBe(2730)
    expect(s.netCents).toBe(110920)
  })

  it('aporte mensal entra no investido e no rendimento', () => {
    const s = simulateCdi(bank('A', 100), 12, 0, 10000, 12) // R$ 100/mês
    expect(s.investedCents).toBe(120000)
    expect(s.profitGrossCents).toBeGreaterThan(0)
    expect(s.netMonthlyAvgCents).toBeGreaterThan(0)
  })

  it('ranking coloca o maior %CDI primeiro e ignora quem não informou', () => {
    const ranked = rankCdiBanks([bank('Baixo', 90), bank('Alto', 120), bank('Sem taxa', 0), bank('Meio', 100)], 13.65, 50000, 0, 12)
    expect(ranked.map((r) => r.bank.name)).toEqual(['Alto', 'Meio', 'Baixo'])
    expect(rankCdiBanks([bank('A', 100)], 0, 50000, 0, 12)).toEqual([])
  })
})

describe('🐷 Projeção do Porquinho por anos', () => {
  it('anos 1–10 com aporte inicial + mensal + CDI, líquido de IR', () => {
    const years = piggyProjection(5000000, 100000, 13.65, 100, 10) // exemplo da imagem: R$ 50 mil + R$ 1 mil/mês
    expect(years).toHaveLength(10)
    expect(years[0].investedCents).toBe(6200000)
    expect(years[5].investedCents).toBe(12200000)
    expect(years[5].netCents).toBeGreaterThan(years[5].investedCents)
    expect(years[5].irPct).toBe(15)
    for (let i = 1; i < 10; i++) expect(years[i].netCents).toBeGreaterThan(years[i - 1].netCents)
    expect(piggyProjection(0, 0, 13.65, 100, 6).every((y) => y.netCents === 0)).toBe(true)
  })
})
