import { describe, expect, it } from 'vitest'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'
import {
  CHAVE_PROGRESSO_OFFICE, CURSO_OFFICE, MODULOS_OFFICE,
  alternarAulaOffice, ebookOffice, minutosCursoOffice, notaModuloOffice,
  parseProgressoOffice, pedacosParaFala, responderExercicioOffice,
  resumoProgressoOffice, roteiroAudioAulaOffice, roteiroAudiobookModuloOffice,
  totalAulasOffice, totalExerciciosOffice,
} from './cursoOffice'

describe('curso gratuito completo de Office', () => {
  it('cobre Word, Excel, PowerPoint, Outlook e OneDrive, com começo e projeto final', () => {
    const apps = MODULOS_OFFICE.map((m) => m.app)
    for (const app of ['Word', 'Excel', 'PowerPoint', 'Outlook', 'OneDrive']) expect(apps).toContain(app)
    expect(MODULOS_OFFICE).toHaveLength(7)
    expect(totalAulasOffice()).toBeGreaterThanOrEqual(35)
    expect(totalExerciciosOffice()).toBe(MODULOS_OFFICE.length * 3)
    expect(minutosCursoOffice()).toBeGreaterThan(300)
  })

  it('toda aula tem texto simples, passos, tarefa, dica e vídeo gratuito por busca', () => {
    const ids = new Set<string>()
    for (const m of MODULOS_OFFICE) {
      expect(m.oficial.url).toMatch(/^https:\/\/(support|learn)\.microsoft\.com\//)
      expect(m.projeto.length).toBeGreaterThan(40)
      expect(m.aulas.length).toBeGreaterThanOrEqual(4)
      for (const a of m.aulas) {
        expect(ids.has(a.id), `id duplicado ${a.id}`).toBe(false)
        ids.add(a.id)
        expect(a.texto.length).toBeGreaterThan(120)
        expect(a.passos.length).toBeGreaterThanOrEqual(3)
        expect(a.tarefa.length).toBeGreaterThan(30)
        expect(a.dica.length).toBeGreaterThan(20)
        expect(a.minutos).toBeGreaterThan(0)
        expect(a.video).toContain('youtube.com/results?search_query=')
      }
      for (const e of m.exercicios) {
        expect(e.opcoes.length).toBeGreaterThanOrEqual(3)
        expect(e.correta).toBeGreaterThanOrEqual(0)
        expect(e.correta).toBeLessThan(e.opcoes.length)
        expect(e.explicacao.length).toBeGreaterThan(20)
      }
    }
  })

  it('não inventa certificado oficial e explica o MOS como exame separado', () => {
    expect(CURSO_OFFICE.avisoCertificado).toContain('NÃO emite certificado oficial')
    expect(CURSO_OFFICE.avisoCertificado).toContain('MOS')
    const ebook = ebookOffice()
    expect(ebook).toContain('NÃO emite certificado oficial')
    expect(ebook).not.toMatch(/certificado (grátis|gratuito) (da|de) Microsoft/i)
  })

  it('ebook baixável reúne módulos, aulas, exercícios com gabarito e links', () => {
    const ebook = ebookOffice()
    for (const termo of ['Word', 'Excel', 'PowerPoint', 'Outlook', 'OneDrive', 'PROCV', 'Tarefa prática', 'Exercícios do módulo', 'Resposta:']) {
      expect(ebook).toContain(termo)
    }
    expect(ebook).toContain('youtube.com/results')
    expect(ebook).toContain('microsoft.com')
    expect(ebook.length).toBeGreaterThan(20000)
  })

  it('áudio por aula e audiobook por módulo geram roteiro completo', () => {
    const excel = MODULOS_OFFICE.find((m) => m.app === 'Excel')!
    const roteiroAula = roteiroAudioAulaOffice(excel, excel.aulas[1])
    expect(roteiroAula).toContain('SOMA')
    expect(roteiroAula).toContain('Passo a passo')
    expect(roteiroAula).toContain('Tarefa prática')
    const audiobook = roteiroAudiobookModuloOffice(excel)
    for (const a of excel.aulas) expect(audiobook).toContain(a.titulo)
    expect(audiobook).toContain('Projeto do módulo')
    const pedacos = pedacosParaFala(audiobook)
    expect(pedacos.length).toBeGreaterThan(10)
    for (const p of pedacos) expect(p.length).toBeLessThanOrEqual(220)
    expect(pedacosParaFala('')).toEqual([])
  })

  it('progresso local: alternar aula, responder, nota e resumo', () => {
    let p = parseProgressoOffice(null)
    expect(resumoProgressoOffice(p).pctAulas).toBe(0)
    const primeira = MODULOS_OFFICE[0].aulas[0]
    p = alternarAulaOffice(p, primeira.id)
    expect(p.aulasFeitas).toContain(primeira.id)
    p = alternarAulaOffice(p, primeira.id)
    expect(p.aulasFeitas).not.toContain(primeira.id)
    expect(alternarAulaOffice(p, 'aula-que-nao-existe')).toBe(p)

    const modulo = MODULOS_OFFICE[0]
    for (const e of modulo.exercicios) p = responderExercicioOffice(p, e.id, e.correta)
    expect(notaModuloOffice(modulo, p)).toEqual({ acertos: 3, respondidos: 3, total: 3 })
    expect(responderExercicioOffice(p, modulo.exercicios[0].id, 99)).toBe(p)
    expect(responderExercicioOffice(p, 'exercicio-falso', 0)).toBe(p)
  })

  it('parse do progresso salvo descarta lixo, duplicados e ids desconhecidos', () => {
    expect(parseProgressoOffice('não é json')).toEqual({ aulasFeitas: [], respostas: {} })
    expect(parseProgressoOffice('')).toEqual({ aulasFeitas: [], respostas: {} })
    const valida = MODULOS_OFFICE[1].aulas[0].id
    const exercicio = MODULOS_OFFICE[1].exercicios[0]
    const p = parseProgressoOffice(JSON.stringify({
      aulasFeitas: [valida, valida, 'inventada', 42],
      respostas: { [exercicio.id]: exercicio.correta, falso: 0, [MODULOS_OFFICE[1].exercicios[1].id]: 99 },
    }))
    expect(p.aulasFeitas).toEqual([valida])
    expect(p.respostas).toEqual({ [exercicio.id]: exercicio.correta })
  })

  it('componente usa speechSynthesis, localStorage e download gerado no navegador', () => {
    const tsx = readFileSync(new URL('./CursoOffice.tsx', import.meta.url), 'utf8')
    expect(tsx).toContain('speechSynthesis')
    expect(tsx).toContain('SpeechSynthesisUtterance')
    expect(tsx).toContain('CHAVE_PROGRESSO_OFFICE')
    expect(CHAVE_PROGRESSO_OFFICE).toBe('financekr-curso-office-v1')
    expect(tsx).toContain('localStorage')
    expect(tsx).toContain('new Blob([ebookOffice()]')
    expect(tsx).toContain('URL.createObjectURL')
    expect(tsx).toContain('export default function CursoOffice')
    expect(tsx).toContain('audiobook do módulo')
    expect(tsx).toContain('Exercícios de fixação')
  })
})
