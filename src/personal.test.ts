import { describe, expect, it } from 'vitest'
import {
  ACADEMY_TRAILS, PERSONAL_MODULES, bmi, bmrTdee, coachAnswer, emptyProfile,
  measureDivergences, nightTraining, oneRepMax, parseMeasures, parseProfile,
  parseSupplements, proteinRange,
} from './personal'
import { rotinaAjustada } from './treinos'

describe('KR PERSONAL PRO MAX', () => {
  it('foco equilibrado emagrecer + ganhar massa na rotina', () => {
    const r = rotinaAjustada({ diasSemana: 5, minutos: 90, nivel: 'iniciante', desconforto: 'moderado', foco: 'equilibrio', modo: 'academia' })
    expect(r.dias).toHaveLength(5)
    expect(r.avisos.join(' ')).toContain('emagrecer + ganhar massa')
    expect(r.avisos.join(' ')).toContain('proteína')
  })

  it('privacidade: perfil nasce vazio, sem dado de saúde no código', () => {
    expect(emptyProfile).toEqual({ birthYear: 0, sex: '', goalWeightKg: 0, confirmedHeightCm: 0, context: '', nutritionMonths: 0 })
    expect(parseProfile(null)).toEqual(emptyProfile)
    expect(parseMeasures(null)).toEqual([])
    expect(parseSupplements('lixo')).toEqual([])
  })

  it('histórico editável ordena e divergências pedem confirmação de altura', () => {
    const entries = parseMeasures([
      { id: 'b', date: '2026-12-01', weightKg: 90, heightCm: 178 },
      { id: 'a', date: '2026-11-01', weightKg: 98, heightCm: 182 },
      { lixo: true },
    ])
    expect(entries.map((e) => e.id)).toEqual(['b', 'a'])
    const d = measureDivergences(entries, 0).join(' ')
    expect(d).toContain('Altura divergente')
    expect(d).toContain('Confirme sua altura')
    expect(measureDivergences(entries, 180).join(' ')).not.toContain('Confirme sua altura uma vez')
  })

  it('calculadoras: IMC, gasto, proteína e 1RM', () => {
    expect(bmi(80, 180)).toBe(24.7)
    const e = bmrTdee('masculino', 80, 180, 30, 1.55)
    expect(e.bmr).toBeGreaterThan(1700)
    expect(e.tdee).toBeGreaterThan(e.bmr)
    expect(proteinRange(80)).toEqual({ min: 128, max: 176 })
    expect(oneRepMax(60, 10)).toBe(80)
  })

  it('treino noturno 23h40 vira o dia e aplica regra da meia-noite', () => {
    const n = nightTraining('23:40', 90)
    expect(n.end).toBe('01:10')
    expect(n.crossesMidnight).toBe(true)
    expect(n.rules.join(' ')).toContain('Regra da meia-noite')
    expect(n.rules.join(' ')).toContain('cafeína')
    expect(nightTraining('20:00', 60).crossesMidnight).toBe(false)
  })

  it('academy tem 20 trilhas e módulos classificados honestamente', () => {
    expect(ACADEMY_TRAILS).toHaveLength(20)
    for (const t of ACADEMY_TRAILS) expect(t.lessons.length).toBeGreaterThanOrEqual(3)
    const by = (s: string) => PERSONAL_MODULES.filter((m) => m.status === s).length
    expect(by('implementado')).toBeGreaterThanOrEqual(8)
    expect(by('parcial')).toBeGreaterThanOrEqual(3)
    expect(by('pendente')).toBeGreaterThanOrEqual(3)
  })

  it('Gasparzinho não prescreve suplemento/remédio', () => {
    const a = coachAnswer('posso aumentar a dose do Mounjaro e creatina?')
    expect(a).toContain('não prescrevo')
    expect(a).toContain('médico')
    expect(coachAnswer('meu joelho dói')).toContain('fisioterapeuta')
  })
})
