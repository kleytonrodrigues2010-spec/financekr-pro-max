import { describe, expect, it } from 'vitest'
import { COURSES, NEW_IDEAS, balanceSeries, deliveryProfit, emptyMaster, marketTotal } from './master'
import { THEMES } from './themes'

describe('MASTER', () => {
  it('começa vazio, condomínio é estimativa R$320 e não ocupado', () => {
    expect(emptyMaster.condo).toEqual([])
    expect(emptyMaster.condoFeeCents).toBe(32000)
    expect(emptyMaster.condoOccupied).toBe(false)
    expect(emptyMaster.bottleMl).toBe(710)
  })
  it('academy: 7 originais somam 77 módulos + 5 adicionais', () => {
    expect(COURSES.slice(0, 7).reduce((s, c) => s + c.modules.length, 0)).toBe(77)
    expect(COURSES).toHaveLength(12)
  })
  it('10 ideias novas e tema Mapa Master Galaxy com capa', () => {
    expect(NEW_IDEAS).toHaveLength(10)
    const t = THEMES.find((x) => x.id === 'mapa-master-galaxy')
    expect(t?.name).toContain('Mapa Master Galaxy')
    expect(t?.coverImage).toBe('mapa-master-galaxy.webp')
  })
  it('mercado, delivery e série de saldo calculam dos dados', () => {
    expect(marketTotal([{ id: '1', name: 'arroz', qty: 2, priceCents: 2000, store: 'A', bought: false }])).toBe(4000)
    expect(deliveryProfit(2400, 16).netCents).toBe(2400 - 640)
    expect(balanceSeries({ accounts: [], txs: [], pots: [] })).toHaveLength(6)
  })
})
