import { describe, expect, it } from 'vitest'
import {
  TREINO_SEMANA, ajustarDiaPorDor, clampDor, diaDeHoje, diaPorId, faixaDor,
  todosExerciciosSemana, totalSeries,
} from './treinoSemana'

describe('🏋️ treino da semana Seg–Sex (imagens do Kleyton)', () => {
  it('divisão é Seg peito+tríceps, Ter costas+bíceps, Qua pernas, Qui ombro+abdômen, Sex braços', () => {
    expect(TREINO_SEMANA.map((d) => `${d.curto}:${d.titulo}`)).toEqual([
      'Seg:Peito + Tríceps', 'Ter:Costas + Bíceps', 'Qua:Pernas', 'Qui:Ombro + Abdômen', 'Sex:Braços',
    ])
    expect(TREINO_SEMANA.every((d) => d.exercicios.length === 6)).toBe(true)
  })

  it('exercícios e séries/repetições são exatamente os das imagens', () => {
    const doses = Object.fromEntries(TREINO_SEMANA.map((d) => [d.id, d.exercicios.map((e) => `${e.nome} ${e.dose}`)]))
    expect(doses.seg).toEqual([
      'Supino reto 4 × 8–10', 'Supino inclinado 3 × 10–12', 'Crucifixo 3 × 12',
      'Tríceps corda 3 × 12', 'Tríceps testa 3 × 10', 'Mergulho no banco 3 × 12',
    ])
    expect(doses.ter).toEqual([
      'Puxada na polia 4 × 10', 'Remada baixa 3 × 10–12', 'Remada unilateral 3 × 10 por lado',
      'Rosca direta 3 × 10', 'Rosca martelo 3 × 12', 'Rosca Scott 3 × 12',
    ])
    expect(doses.qua).toEqual([
      'Agachamento 4 × 8–10', 'Leg press 3 × 10–12', 'Cadeira extensora 3 × 12',
      'Mesa flexora 3 × 12', 'Stiff 3 × 10', 'Panturrilha em pé 4 × 15',
    ])
    expect(doses.qui).toEqual([
      'Desenvolvimento 4 × 8–10', 'Elevação lateral 4 × 12–15', 'Crucifixo inverso 3 × 12',
      'Abdominal na polia 3 × 15', 'Elevação de pernas 3 × 12', 'Prancha 3 × 30–45s',
    ])
    expect(doses.sex).toEqual([
      'Rosca alternada 3 × 10 por braço', 'Rosca concentrada 3 × 12 por braço', 'Rosca inversa 3 × 12',
      'Tríceps pulley 3 × 12', 'Tríceps francês 3 × 10', 'Paralelas (mergulho) 3 × até a falha',
    ])
  })

  it('todo exercício tem figurinha (movimento), dica de iniciante, erro comum e busca de vídeo', () => {
    const todos = todosExerciciosSemana()
    expect(todos).toHaveLength(30)
    expect(new Set(todos.map((e) => e.id)).size).toBe(30)
    for (const e of todos) {
      expect(e.movimento, e.id).toBeTruthy()
      expect(e.descricaoMovimento.length, e.id).toBeGreaterThan(20)
      expect(e.dica.length, e.id).toBeGreaterThan(20)
      expect(e.erro.length, e.id).toBeGreaterThan(10)
      expect(e.buscaVideo, e.id).toContain('execução correta')
      expect(e.series, e.id).toBeGreaterThanOrEqual(3)
    }
    // movimentos distintos: a figurinha de cada exercício mostra o seu movimento
    expect(new Set(todos.map((e) => e.movimento)).size).toBe(30)
  })

  it('diaDeHoje mapeia Seg–Sex e fim de semana é descanso', () => {
    expect(diaDeHoje(new Date(2026, 11, 14))?.id).toBe('seg') // segunda
    expect(diaDeHoje(new Date(2026, 11, 16))?.id).toBe('qua') // quarta
    expect(diaDeHoje(new Date(2026, 11, 18))?.id).toBe('sex') // sexta
    expect(diaDeHoje(new Date(2026, 11, 19))).toBeNull() // sábado
    expect(diaDeHoje(new Date(2026, 11, 20))).toBeNull() // domingo
  })
})

describe('🦵 dor no joelho 0–10 ajusta o treino', () => {
  it('clamp e faixas: 0–3 ok, 4–6 moderada, 7–10 alta', () => {
    expect(clampDor(-2)).toBe(0)
    expect(clampDor(15)).toBe(10)
    expect(clampDor(Number.NaN)).toBe(0)
    expect(faixaDor(0)).toBe('ok')
    expect(faixaDor(3)).toBe('ok')
    expect(faixaDor(4)).toBe('moderada')
    expect(faixaDor(6)).toBe('moderada')
    expect(faixaDor(7)).toBe('alta')
    expect(faixaDor(10)).toBe('alta')
  })

  it('dor baixa (0–3): quarta segue o plano normal de pernas', () => {
    const a = ajustarDiaPorDor(diaPorId('qua'), 2)
    expect(a.recuperacao).toBe(false)
    expect(a.exercicios.every((e) => e.status === 'normal')).toBe(true)
    expect(a.exercicios.map((e) => e.nome)).toContain('Agachamento')
    expect(totalSeries(a.exercicios)).toBe(20)
  })

  it('dor moderada (4–6): troca agachamento/leg/extensora e reduz o resto', () => {
    const a = ajustarDiaPorDor(diaPorId('qua'), 5)
    expect(a.recuperacao).toBe(false)
    const porOriginal = Object.fromEntries(a.exercicios.map((e) => [e.original.id, e]))
    expect(porOriginal.agachamento.status).toBe('trocado')
    expect(porOriginal.agachamento.nome).toContain('cadeira')
    expect(porOriginal['leg-press'].status).toBe('trocado')
    expect(porOriginal['leg-press'].nome).toContain('parede')
    expect(porOriginal['cadeira-extensora'].status).toBe('trocado')
    expect(porOriginal['cadeira-extensora'].nome).toContain('sem peso')
    // mesa flexora, stiff e panturrilha ficam, com 1 série a menos e carga leve
    expect(porOriginal['mesa-flexora']).toMatchObject({ status: 'reduzido', series: 2 })
    expect(porOriginal.stiff).toMatchObject({ status: 'reduzido', series: 2 })
    expect(porOriginal.panturrilha).toMatchObject({ status: 'reduzido', series: 3 })
    expect(porOriginal.stiff.dose).toContain('carga leve')
    // alternativa também tem figurinha, dica e vídeo próprios
    for (const e of a.exercicios.filter((x) => x.status === 'trocado')) {
      expect(e.movimento).not.toBe(e.original.movimento)
      expect(e.buscaVideo).toContain('execução correta')
      expect(e.motivo).toContain('5/10')
    }
    expect(a.aviso).toContain('Dor 5/10')
  })

  it('dor alta (7–10): quarta vira recuperação leve, sem exercício com carga', () => {
    const a = ajustarDiaPorDor(diaPorId('qua'), 8)
    expect(a.recuperacao).toBe(true)
    expect(a.exercicios.every((e) => e.status === 'trocado')).toBe(true)
    const nomes = a.exercicios.map((e) => e.nome).join(' | ')
    expect(nomes).not.toMatch(/Agachamento$|Leg press|extensora|Mesa flexora|Stiff/)
    expect(nomes).toContain('Isometria de quadríceps')
    expect(nomes).toContain('Ponte de glúteo')
    expect(a.aviso).toMatch(/NÃO é dia de treinar perna com carga/)
    expect(a.aviso).toMatch(/médico\/fisioterapeuta/)
  })

  it('dor alta em dia de parte de cima: treino segue, com aviso de treinar sentado/apoiado', () => {
    for (const id of ['seg', 'ter', 'qui', 'sex'] as const) {
      const a = ajustarDiaPorDor(diaPorId(id), 9)
      expect(a.recuperacao).toBe(false)
      expect(a.exercicios.every((e) => e.status === 'normal')).toBe(true)
      expect(a.exercicios).toHaveLength(6)
      expect(a.aviso).toContain('9/10')
    }
    expect(ajustarDiaPorDor(diaPorId('seg'), 9).aviso).toContain('sentado ou apoiado')
    expect(ajustarDiaPorDor(diaPorId('ter'), 5).aviso).toContain('5/10')
    expect(ajustarDiaPorDor(diaPorId('sex'), 1).aviso).toContain('seguir o plano')
  })

  it('dor fora da faixa é limitada (não quebra o ajuste)', () => {
    expect(ajustarDiaPorDor(diaPorId('qua'), 99).recuperacao).toBe(true)
    expect(ajustarDiaPorDor(diaPorId('qua'), -5).exercicios.every((e) => e.status === 'normal')).toBe(true)
  })
})
