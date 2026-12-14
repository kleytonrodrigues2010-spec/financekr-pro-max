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

import { emptyUltragaz, normalizeMaster, diariasSummary, isSundayISO, diariasCalendar, brHolidays, ultragazPendingCents, ultragazByDiscountMonth } from './master'
import { sceneKind } from './ThemeScene'
describe('ultragaz + cena por tema', () => {
  it('vale R$30 em 13/12/2026 desconta em jan/2027', () => {
    expect(emptyUltragaz.vales[0]).toMatchObject({ date: '2026-12-13', amountCents: 3000, discountMonth: '2027-01' })
    expect(ultragazPendingCents(emptyUltragaz)).toBe(3000)
    expect(ultragazByDiscountMonth(emptyUltragaz)).toEqual([{ month: '2027-01', cents: 3000 }])
    expect(normalizeMaster({} as never).ultragaz.vales).toHaveLength(1)
    expect(normalizeMaster({ ultragaz: { ...emptyUltragaz, vales: [] } } as never).ultragaz.vales).toHaveLength(0)
  })
  it('cena muda por tema', () => {
    expect(sceneKind('ref2-galaxy-carro')).toBe('car')
    expect(sceneKind('ref-god-war-gelo')).toBe('warrior')
    expect(sceneKind('jurassic')).toBe('jurassic')
    expect(sceneKind('super-mario')).toBe('mario')
    expect(sceneKind('ref-patinhas-verde-ouro')).toBe('coins')
    expect(sceneKind('ref-finest-laranja')).toBe('finest')
    expect(sceneKind('spfc')).toBe('spfc')
    expect(sceneKind('gt-gta-neon')).toBe('gta')
    expect(sceneKind('gt-god-war')).toBe('warrior')
    expect(sceneKind('gt-cadillac')).toBe('cadillac')
    expect(sceneKind('cadillac')).toBe('cadillac')
    expect(sceneKind('gt-street-fighter')).toBe('fighter')
    expect(sceneKind('gt-super-mario')).toBe('mario')
    expect(sceneKind('gt-tio-patinhas')).toBe('coins')
    expect(sceneKind('gt-hitman')).toBe('hitman')
  })
})

describe('empresa jan–dez 2026', () => {
  it('preenche valores/banco/data e total anual', () => {
    expect(emptyUltragaz.receivedByMonthCents).toEqual([350000,400000,350000,350000,350000,350000,350000,240000,350000,350000,400000,320000])
    expect(emptyUltragaz.receivedByMonthCents.reduce((a,b)=>a+b,0)).toBe(4160000)
    expect(emptyUltragaz.receivedDetails[0]).toMatchObject({ bank: 'Inter', date: '2026-01-15' })
    expect(emptyUltragaz.receivedDetails[6].notes).toContain('Conferir')
    expect(emptyUltragaz.receivedDetails[7].bank).toBe('')
    expect(emptyUltragaz).toMatchObject({ razaoSocial: 'Ultra Leste Comércio de Gás Ltda', cargo: 'Ajudante geral', admissao: '2019-07-19', salarioContratualCents: 180400, lastPixCents: 320000 })
    const migrated = normalizeMaster({ ultragaz: { ...emptyUltragaz, seededEmpresa20261213: false, receivedByMonthCents: Array(12).fill(0), receivedDetails: [], pix: [] } } as never)
    expect(migrated.ultragaz.receivedByMonthCents[11]).toBe(320000)
    expect(migrated.ultragaz.pix).toHaveLength(1)
  })
})

describe('diárias domingos/feriados', () => {
  it('diária inicial domingo 13/12/2026 R$135 editável, sem duplicar na migração', () => {
    expect(isSundayISO('2026-12-13')).toBe(true)
    expect(emptyUltragaz.diarias).toHaveLength(1)
    expect(emptyUltragaz.diarias[0]).toMatchObject({ amountCents: 13500, date: '2026-12-13', kind: 'domingo', txId: 'seed-diaria-2026-12-13' })
    const old = normalizeMaster({ ultragaz: { ...emptyUltragaz, diarias: [], seededDiaria20261213: false } } as never)
    expect(old.ultragaz.diarias).toHaveLength(1)
    const again = normalizeMaster(old)
    expect(again.ultragaz.diarias).toHaveLength(1)
    const deleted = normalizeMaster({ ultragaz: { ...emptyUltragaz, diarias: [] } } as never)
    expect(deleted.ultragaz.diarias).toHaveLength(0)
  })
  it('resumo mês/ano/meta', () => {
    const sum = diariasSummary(emptyUltragaz.diarias, 13500, new Date('2026-12-13T12:00:00'))
    expect(sum).toMatchObject({ monthCents: 13500, monthCount: 1, yearCents: 13500, sundays: 1, goalPct: 100 })
  })
})

describe('calendário diárias 2027-2030', () => {
  it('feriados oficiais sem facultativo no previsto', () => {
    const cal = diariasCalendar(2027, [], 13500)
    expect(cal.previstas).toBeGreaterThanOrEqual(52)
    expect(cal.previstoCents).toBe(cal.previstas * 13500)
    expect(brHolidays(2027).some(h=>h.name==='Natal'&&h.official)).toBe(true)
    expect(brHolidays(2027).some(h=>h.name.includes('Corpus Christi')&&!h.official)).toBe(true)
    expect(cal.days.some(d=>d.kind==='facultativo')).toBe(true)
    expect(cal.months).toHaveLength(12)
    for (const y of [2028,2029,2030]) expect(diariasCalendar(y, [], 13500).previstas).toBeGreaterThanOrEqual(52)
  })
})
