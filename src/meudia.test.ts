import { describe, expect, it } from 'vitest'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'
import { HABITS, PRIORIDADES_2027, dayProgress, dueNow, emptyMeuDia, normalizeMeuDia, prioridadesProgress, tasksForDay } from './meudia'

const app: string = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8')
const css: string = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')

describe('☀️ Meu Dia — tarefas e metas diárias', () => {
  it('hábitos da referência: água, meditar, semente de luz, foco', () => {
    expect(HABITS.map((h) => h[2])).toEqual(expect.arrayContaining(['Água', 'Meditar', 'Semente de Luz', 'Foco']))
  })
  it('tarefa do dia com hora, concluir e progresso', () => {
    const state = normalizeMeuDia({ tasks: [
      { id: '1', title: 'Mandar 2 carros para o mecânico', date: '2026-12-14', time: '08:00', done: false, createdAt: '' },
      { id: '2', title: 'Treinar', date: '2026-12-14', done: true, createdAt: '' },
      { id: '3', title: 'Outro dia', date: '2026-12-15', done: false, createdAt: '' },
    ], habits: { '2026-12-14': ['agua', 'foco'] }, water: { '2026-12-14': 3 } })
    expect(tasksForDay(state, '2026-12-14')).toHaveLength(2)
    expect(dayProgress(state, '2026-12-14')).toEqual({ done: 3, total: 8, pct: 38 })
    expect(dueNow(state.tasks, new Date(2026, 11, 14, 9, 0)).map((t) => t.id)).toEqual(['1'])
    expect(normalizeMeuDia(null)).toEqual(emptyMeuDia)
  })
  it('Prioridades 2027 do caderno: alimentar, exercícios, família, investir destaque', () => {
    expect(PRIORIDADES_2027.map((p) => p.title)).toEqual(['Alimentar melhor', 'Exercícios', 'Família', 'Começar a investir'])
    expect(PRIORIDADES_2027.find((p) => p.id === 'investir')?.destaque).toBe(true)
    expect(prioridadesProgress(normalizeMeuDia({ prioridades: ['investir', 'familia'] }))).toEqual({ done: 2, total: 4, pct: 50 })
  })
  it('barra inferior com mais opções e temas GTA/Vida no app', () => {
    expect(app).toContain("'meudia','☀️','Meu Dia'")
    expect(app).toContain('gt-gta-neon')
    expect(app).toContain('gt-vida-fitness-academy')
    expect(app).toContain('cover-hero-img')
    expect(css).toContain('.gt-gta-neon .bottomnav')
    expect(css).toContain('.gt-vida-fitness-academy .bottomnav')
    expect(css).toContain('.meudia-habits')
  })
})
