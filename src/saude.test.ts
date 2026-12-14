import { describe, expect, it } from 'vitest'
import { biomarkerTrend, dayScore, emptySaude, normalizeSaude, proteinOn, upsertDay, waterOn, waterPct } from './saude'
import { themeCoverImage } from './ThemeScene'
import { normalizeMaster } from './master'

describe('saúde por categorias', () => {
  it('hidratação soma o dia e calcula % da meta', () => {
    const s = { ...emptySaude, waterGoalMl: 2000, water: [
      { id: '1', date: '2026-12-14', time: '08:00', ml: 710 },
      { id: '2', date: '2026-12-14', time: '10:00', ml: 290 },
      { id: '3', date: '2026-12-13', time: '10:00', ml: 500 },
    ] }
    expect(waterOn(s, '2026-12-14')).toBe(1000)
    expect(waterPct(s, '2026-12-14')).toBe(50)
  })
  it('anéis do dia: upsert sem duplicar a data', () => {
    let s = upsertDay(emptySaude, { date: '2026-12-14', esforco: 61, recuperacao: 66, sono: 58, sonoHoras: 6.5 })
    s = upsertDay(s, { date: '2026-12-14', esforco: 70, recuperacao: 66, sono: 58, sonoHoras: 6.5 })
    expect(s.days).toHaveLength(1)
    expect(dayScore(s, '2026-12-14').esforco).toBe(70)
    expect(dayScore(s, '2026-12-15').esforco).toBe(0)
  })
  it('proteína do dia e tendência de biomarcador', () => {
    const s = { ...emptySaude,
      meals: [{ id: '1', date: '2026-12-14', time: '12:00', name: 'frango', proteinG: 40, kcal: 650 }],
      biomarkers: [
        { id: '1', date: '2026-12-01', kind: 'peso', value: 126.2 },
        { id: '2', date: '2026-12-09', kind: 'peso', value: 121.8 },
      ] }
    expect(proteinOn(s, '2026-12-14')).toBe(40)
    expect(biomarkerTrend(s, 'peso')).toBe('diminuindo')
  })
  it('dados antigos sem saude ganham padrão sem apagar o resto', () => {
    expect(normalizeSaude(undefined).waterGoalMl).toBeGreaterThan(0)
    const m = normalizeMaster({ waterMl: 710, bottleMl: 710 } as never)
    expect(m.waterMl).toBe(710)
    expect(m.saude.days).toEqual([])
  })
  it('capas reais para os temas com arte enviada; sem arte volta null (cena)', () => {
    for (const id of ['gt-gta-neon', 'gt-god-war', 'gt-street-fighter', 'gt-vida-fitness-academy', 'miami', 'patinhas', 'ref-patrimonio-azul-ouro', 'galaxy']) {
      expect(themeCoverImage(id), id).toMatch(/^data:image\/jpeg/)
    }
    expect(themeCoverImage('gt-hitman')).toBeNull()
    expect(themeCoverImage('gt-super-mario')).toBeNull()
  })
})
