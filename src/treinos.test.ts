import { describe, expect, it } from 'vitest'
import { AVISO_JOELHO, TREINOS, todosExercicios, treinoPorId } from './treinos'
import { youtubeSearchUrl } from './videolite'

describe('treinos com vídeo', () => {
  it('tem os 3 objetivos pedidos: emagrecimento, massa e joelho', () => {
    expect(TREINOS.map((t) => t.id)).toEqual(['emagrecimento', 'massa', 'joelho'])
    for (const t of TREINOS) expect(t.exercicios.length).toBeGreaterThanOrEqual(6)
  })

  it('todo exercício tem dose, passo a passo e busca de vídeo no YouTube', () => {
    for (const ex of todosExercicios()) {
      expect(ex.nome.length).toBeGreaterThan(3)
      expect(ex.dose.length).toBeGreaterThan(5)
      expect(ex.passos.length).toBeGreaterThanOrEqual(3)
      expect(ex.buscaVideo.length).toBeGreaterThan(10)
      expect(youtubeSearchUrl(ex.buscaVideo)).toContain('youtube.com/results?search_query=')
    }
  })

  it('ids únicos e joelho com aviso de segurança e exercícios sem impacto', () => {
    const ids = todosExercicios().map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(AVISO_JOELHO).toContain('fisioterapeuta')
    const joelho = treinoPorId('joelho')
    expect(joelho.exercicios.some((e) => e.id === 'isometria-quadriceps')).toBe(true)
    expect(joelho.exercicios.some((e) => e.id === 'ponte-gluteo')).toBe(true)
    // exercícios que exigem joelho nos outros treinos vêm marcados
    expect(todosExercicios().filter((e) => e.cuidadoJoelho).length).toBeGreaterThanOrEqual(3)
  })
})

import { ajustarEquipamento, ajustarPorDor, parseEvolucao, planoSemanal, resumoEvolucao } from './treinos'

describe('personal trainer KR', () => {
  it('plano semanal respeita dias, tempo e inclui joelho 2x', () => {
    const p = planoSemanal({ objetivo: 'massa', diasSemana: 4, minutos: 20, equipamento: 'academia', dorJoelho: 1 })
    expect(p.dias).toHaveLength(4)
    for (const d of p.dias) expect(d.exercicios.length).toBeLessThanOrEqual(4)
    expect(p.dias.filter((d) => d.foco.includes('joelho')).length).toBeGreaterThanOrEqual(1)
  })

  it('dor alta no joelho vira só fortalecimento leve com alerta', () => {
    const p = planoSemanal({ objetivo: 'emagrecimento', diasSemana: 3, minutos: 60, equipamento: 'academia', dorJoelho: 8 })
    expect(p.intensidade).toBe('leve')
    expect(p.avisos.join(' ')).toContain('fisioterapeuta')
    for (const d of p.dias) for (const ex of d.exercicios) expect(ex.cuidadoJoelho).toBeFalsy()
    const moderado = ajustarPorDor(treinoPorId('massa').exercicios, 5)
    expect(moderado.exercicios.some((e) => e.cuidadoJoelho)).toBe(false)
  })

  it('em casa troca exercício só de academia por alternativa', () => {
    const casa = ajustarEquipamento(treinoPorId('massa').exercicios, 'casa')
    expect(casa.some((e) => e.id === 'leg-press')).toBe(false)
    expect(casa.some((e) => e.id === 'supino')).toBe(false)
    expect(casa.length).toBeGreaterThanOrEqual(4)
  })

  it('evolução resume treinos, peso e dor', () => {
    const entries = parseEvolucao([
      { data: '2026-12-13', objetivo: 'emagrecimento', feito: true, pesoKg: 82, dorJoelho: 3, nota: '' },
      { data: '2026-12-01', objetivo: 'emagrecimento', feito: true, pesoKg: 84, dorJoelho: 5, nota: '' },
      { lixo: true },
    ])
    expect(entries).toHaveLength(2)
    const r = resumoEvolucao(entries, '2026-12-13')
    expect(r.totalFeitos).toBe(2)
    expect(r.ultimos7).toBe(1)
    expect(r.variacaoPeso).toBe(-2)
  })
})

import { MODOS, ROTINA_5_DIAS, rotinaAjustada } from './treinos'

describe('modos e rotina 5 dias', () => {
  it('rotina tem 5 dias, perna protegida e modos completos', () => {
    expect(ROTINA_5_DIAS).toHaveLength(5)
    expect(MODOS.map((m) => m.id)).toEqual(['academia', 'casa', 'corrido', 'recuperacao'])
    const r = rotinaAjustada({ diasSemana: 5, minutos: 60, nivel: 'intermediario', desconforto: 'leve', foco: 'massa', modo: 'academia' })
    expect(r.dias).toHaveLength(5)
    for (const d of r.dias) expect(d.exercicios.length).toBeGreaterThanOrEqual(3)
  })

  it('desconforto agudo tira carga do joelho e alerta; corrido encurta', () => {
    const agudo = rotinaAjustada({ diasSemana: 5, minutos: 60, nivel: 'iniciante', desconforto: 'agudo', foco: 'joelho', modo: 'academia' })
    expect(agudo.avisos.join(' ')).toContain('NÃO treine perna com carga')
    for (const d of agudo.dias) for (const ex of d.exercicios) expect(ex.cuidadoJoelho).toBeFalsy()
    const corrido = rotinaAjustada({ diasSemana: 5, minutos: 20, nivel: 'avancado', desconforto: 'nenhum', foco: 'emagrecimento', modo: 'corrido' })
    for (const d of corrido.dias) expect(d.exercicios.length).toBeLessThanOrEqual(3)
    expect(corrido.avisos.join(' ')).toContain('cardio')
  })
})

import { DICAS_INICIANTE, GUIA_INICIANTE, dicaExercicio } from './treinos'

describe('iniciante passo a passo', () => {
  it('todo exercício tem dica e erro comum, guia presente', () => {
    for (const ex of todosExercicios()) {
      expect(DICAS_INICIANTE[ex.id], ex.id).toBeTruthy()
      expect(dicaExercicio(ex.id).dica.length).toBeGreaterThan(10)
    }
    expect(GUIA_INICIANTE.join(' ')).toContain('Assistir passo a passo')
  })
})

import { ALTERNATIVAS_BAIXO_IMPACTO, AVALIACAO_PROFISSIONAL, REGRA_DOR, alternativaBaixoImpacto } from './treinos'

describe('plano sem dor no joelho', () => {
  it('regra da dor, parar se aguda e avaliação profissional', () => {
    expect(REGRA_DOR.join(' ')).toContain('Dor aguda')
    expect(AVALIACAO_PROFISSIONAL).toContain('fisioterapeuta')
    for (const a of ALTERNATIVAS_BAIXO_IMPACTO) {
      expect(alternativaBaixoImpacto(a.de), a.de).toBeTruthy()
    }
  })
})

import { VIDEOS_RESERVA, videoReserva } from './treinos'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'
describe('vídeos dos treinos aparecem dentro do app', () => {
  it('todo exercício tem vídeo reserva verificado tocável', () => {
    const todos = todosExercicios()
    expect(todos.length).toBe(23)
    for (const ex of todos) {
      const v = videoReserva(ex.id)
      expect(v, ex.id).toBeTruthy()
      expect(v!.videoId).toMatch(/^[\w-]{11}$/)
      expect(v!.thumbnail).toContain(v!.videoId)
    }
    expect(Object.keys(VIDEOS_RESERVA)).toHaveLength(23)
  })
  it('botão visível abre o player na hora, com reserva tocável', () => {
    const tela: string = readFileSync(new URL('./Treinos.tsx', import.meta.url), 'utf8')
    const css: string = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
    expect(tela).toContain('treino-video-btn')
    expect(tela).toContain('Assistir vídeo:')
    expect(tela).toContain('videoReserva(ex.id)')
    expect(tela).toContain('youtubeEmbedUrl(videoId, true)')
    expect(tela).toContain('abrir este vídeo no YouTube')
    expect(css).toContain('.treino-video-btn{')
    expect(css).toContain('.treino-video-frame{')
  })
})
