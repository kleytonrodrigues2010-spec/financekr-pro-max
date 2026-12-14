import { describe, expect, it } from 'vitest'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'
import { CURSO_CLAUDE, CURSO_DADOS, CURSOS_COMPLETOS, ebookCurso, roteiroAudio, totalAulas } from './cursos'
import { COURSES, COURSE_CATEGORIES } from './master'

describe('cursos completos Claude + Analista de Dados', () => {
  it('Claude 4 semanas e Dados com Word/Excel/Sheets/SQL/Tableau/Power BI/Python', () => {
    expect(CURSO_CLAUDE.modulos).toHaveLength(4)
    const nomes = CURSO_DADOS.modulos.map((m) => m.nome).join(' ')
    for (const t of ['Word', 'Excel', 'Google Sheets', 'SQL', 'Tableau', 'Power BI', 'Python']) expect(nomes).toContain(t)
    expect(CURSO_DADOS.modulos).toHaveLength(7)
  })
  it('toda aula tem texto, tarefa prática e vídeo gratuito', () => {
    for (const curso of CURSOS_COMPLETOS) {
      expect(totalAulas(curso)).toBeGreaterThanOrEqual(17)
      for (const m of curso.modulos) {
        expect(m.oficial).toMatch(/^https:\/\//)
        for (const a of m.aulas) {
          expect(a.texto.length).toBeGreaterThan(40)
          expect(a.tarefa.length).toBeGreaterThan(15)
          expect(a.video).toContain('youtube.com/results')
        }
      }
    }
  })
  it('podcast/audiobook e ebook geram do conteúdo, sem certificado inventado', () => {
    const roteiro = roteiroAudio(CURSO_DADOS, CURSO_DADOS.modulos[1])
    expect(roteiro).toContain('Excel')
    expect(roteiro).toContain('Tarefa prática')
    const ebook = ebookCurso(CURSO_CLAUDE)
    expect(ebook).toContain('Semana 1')
    expect(ebook).toContain('Certificado: só nas plataformas oficiais')
  })
  it('cursos estão na Academy com categoria e progresso por módulo', () => {
    expect(COURSE_CATEGORIES).toContain('📈 Analista de Dados')
    for (const id of ['claude-master-completo', 'analista-dados-completo']) {
      const c = COURSES.find((x) => x.id === id)
      expect(c, id).toBeTruthy()
      expect(c!.modules.length).toBeGreaterThanOrEqual(4)
    }
    expect(COURSES.slice(0, 7).reduce((s, c) => s + c.modules.length, 0)).toBe(77)
  })
  it('Galaxy Elite: tema, tela inicial saúde/hidratação e barra inferior', () => {
    const app = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8')
    const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
    expect(app).toContain('gt-galaxy-elite')
    expect(app).toContain('GalaxyEliteHome')
    expect(app).toContain('Finalizei minha garrafa')
    expect(app).toContain('Biomarcadores')
    expect(css).toContain('.gt-galaxy-elite .bottomnav')
    expect(css).toContain('.curso-aula')
  })
})
