import { describe, expect, it } from 'vitest'
import { CONDO_TYPES, COURSES, EVOLUTION_ROADMAP, EVOLUTION_VERSIONS, NEW_IDEAS, balanceSeries, deliveryProfit, emptyMaster, marketTotal } from './master'
import { SEASONAL_THEMES, THEMES } from './themes'

describe('MASTER', () => {
  it('começa vazio, condomínio é estimativa R$320 e não ocupado', () => {
    expect(emptyMaster.condo).toEqual([])
    expect(emptyMaster.condoFeeCents).toBe(32000)
    expect(emptyMaster.condoOccupied).toBe(false)
    expect(emptyMaster.bottleMl).toBe(710)
  })
  it('academy: 7 originais somam 77 módulos + 5 adicionais', () => {
    expect(COURSES.slice(0, 7).reduce((s, c) => s + c.modules.length, 0)).toBe(77)
    expect(COURSES.length).toBeGreaterThanOrEqual(28)
  })
  it('10 ideias novas e tema Mapa Master Galaxy com capa', () => {
    expect(NEW_IDEAS).toHaveLength(10)
    const t = THEMES.find((x) => x.id === 'mapa-master-galaxy')
    expect(t?.name).toContain('Mapa Master Galaxy')
    expect(t?.cover).toBe('mapa-master-galaxy') // capa SVG inline, sem binário .webp
  })
  it('pacote ZIP: Galaxy Edition, 6 sazonais, família vazia e Evolution', () => {
    const galaxy = THEMES.find((x) => x.id === 'galaxy-edition')
    expect(galaxy?.description).toContain('nebulosa')
    expect(SEASONAL_THEMES.map((t) => t.name)).toEqual(['Natal', 'Festas', 'Dia das Mães', 'Dia dos Pais', 'Dia das Crianças', 'Dia dos Namorados'])
    expect(emptyMaster.family).toEqual([])
    expect(EVOLUTION_VERSIONS.length).toBeGreaterThanOrEqual(4)
    expect(EVOLUTION_ROADMAP.map(([y]) => y)).toEqual(['2027', '2028', '2029', '2030'])
  })
  it('condomínio tem os 11 tipos exatos do pacote', () => {
    expect(CONDO_TYPES).toEqual(['Taxa condominial', 'Água', 'Gás', 'Energia comum', 'Fundo de reserva', 'Manutenção', 'Segurança e portaria', 'Limpeza', 'Taxa extraordinária', 'Multas e juros', 'Outras cobranças'])
  })
  it('mercado, delivery e série de saldo calculam dos dados', () => {
    expect(marketTotal([{ id: '1', name: 'arroz', qty: 2, priceCents: 2000, store: 'A', bought: false }])).toBe(4000)
    expect(deliveryProfit(2400, 16).netCents).toBe(2400 - 640)
    expect(balanceSeries({ accounts: [], txs: [], pots: [] })).toHaveLength(6)
  })
})
