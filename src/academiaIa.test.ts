import { describe, expect, it } from 'vitest'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'
import {
  CURSOS_GRATIS, IA_CHECKS_KEY, IA_TIPOS, LIVROS_AUDIOS, PLANO_30_DIAS, PROMPTS_VENDAS,
  iaProgress, loadIaChecks, saveIaChecks, toggleIaCheck,
} from './academiaIa'

const master: string = readFileSync(new URL('./Master.tsx', import.meta.url), 'utf8')
const comp: string = readFileSync(new URL('./AcademiaIa.tsx', import.meta.url), 'utf8')
const dados: string = readFileSync(new URL('./academiaIa.ts', import.meta.url), 'utf8')

const storageFake = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } }
}

describe('🤖 Academia IA & Negócios — conteúdo fiel à página do Kleyton', () => {
  it('5 abas de conteúdo: 6 tipos de IA, 8 blocos, 4 prompts, 5 livros, 5 cursos', () => {
    expect(IA_TIPOS).toHaveLength(6)
    expect(PLANO_30_DIAS).toHaveLength(8)
    expect(PROMPTS_VENDAS).toHaveLength(4)
    expect(LIVROS_AUDIOS).toHaveLength(5)
    expect(CURSOS_GRATIS).toHaveLength(5)
  })
  it('tipos de IA cobrem texto, imagem, vídeo, áudio, código e agentes', () => {
    const titulos = IA_TIPOS.map((t) => t.titulo).join(' ')
    for (const x of ['LLMs', 'Imagem', 'Vídeo', 'Áudio', 'Código', 'Agentes']) expect(titulos).toContain(x)
  })
  it('hospedagem corrigida: GitHub Pages, nada de Netlify no conteúdo', () => {
    expect(dados).toContain('GitHub Pages')
    expect(dados).not.toContain('Netlify')
    expect(comp).not.toContain('Netlify')
  })
  it('nome certo: FINANCEKR PRO, nunca MAX no conteúdo novo', () => {
    expect(dados).toContain('FinanceKR PRO')
    expect(comp).toContain('FINANCEKR PRO')
    expect(dados + comp).not.toMatch(/FINANCEKR PRO MAX|FinanceKR PRO MAX/)
  })
  it('prompts de vendas são os 4 da fonte, com placeholders', () => {
    const textos = PROMPTS_VENDAS.map((p) => p.texto).join('\n')
    expect(textos).toContain('[PRODUTO]')
    expect(textos).toContain('Comente EU QUERO que te mando o link')
    expect(textos).toContain('link na bio')
    expect(PROMPTS_VENDAS[0].titulo).toContain('Sem Rosto')
  })
  it('livros têm link de busca no YouTube e no Spotify', () => {
    for (const l of LIVROS_AUDIOS) {
      expect(l.youtube).toContain('youtube.com/results?search_query=')
      expect(l.spotify).toContain('open.spotify.com/search/')
    }
    expect(LIVROS_AUDIOS.map((l) => l.titulo)).toEqual(expect.arrayContaining(['Pai Rico, Pai Pobre', 'Hábitos Atômicos']))
  })
  it('cursos grátis apontam pros sites oficiais da fonte', () => {
    const urls = CURSOS_GRATIS.flatMap((c) => c.links.map(([, u]) => u)).join(' ')
    for (const u of ['grow.google', 'learn.microsoft.com', 'sebrae.com.br', 'ev.org.br', 'santanderopenacademy.com']) expect(urls).toContain(u)
  })
})

describe('🤖 Academia IA & Negócios — checklist salva no aparelho', () => {
  it('chave própria kr_ia_checks', () => {
    expect(IA_CHECKS_KEY).toBe('kr_ia_checks')
  })
  it('salvar e reler mantém os blocos marcados', () => {
    const s = storageFake()
    saveIaChecks({ 0: true, 3: true }, s)
    expect(loadIaChecks(s)).toEqual({ 0: true, 3: true })
  })
  it('alternar marca e desmarca sem mexer nos outros', () => {
    expect(toggleIaCheck({}, 2)).toEqual({ 2: true })
    expect(toggleIaCheck({ 2: true, 5: true }, 2)).toEqual({ 5: true })
  })
  it('progresso: 0% vazio, 50% com 4 de 8, 100% completo', () => {
    expect(iaProgress({})).toBe(0)
    expect(iaProgress({ 0: true, 1: true, 2: true, 3: true })).toBe(50)
    expect(iaProgress(Object.fromEntries(PLANO_30_DIAS.map((_, i) => [i, true])))).toBe(100)
  })
  it('lixo salvo no aparelho não quebra a leitura', () => {
    const s = storageFake()
    s.setItem(IA_CHECKS_KEY, '{"x":true,"1":"sim","2":true}')
    expect(loadIaChecks(s)).toEqual({ 2: true })
  })
})

describe('🤖 Academia IA & Negócios — integração dentro da KR Academy', () => {
  it('Master renderiza a nova área a partir de um card na Academy', () => {
    expect(master).toContain("import AcademiaIa from './AcademiaIa'")
    expect(master).toContain('🤖 Abrir Academia IA & Negócios')
    expect(master).toContain('<AcademiaIa notify={notify}')
  })
  it('nada removido: cursos completos e Biblioteca continuam na Academy', () => {
    expect(master).toContain('<CursosCompletos master={master}')
    expect(master).toContain('📚 Biblioteca gratuita oficial')
  })
  it('componente tem as 5 abas, copiar prompt e links em nova aba', () => {
    for (const aba of ['Tipos de IA', 'Plano 30 Dias', 'Prompts Vendas', 'Livros & Áudios', 'Cursos Grátis']) expect(comp).toContain(aba)
    expect(comp).toContain('navigator.clipboard.writeText')
    expect(comp).toContain('target="_blank"')
    expect(comp).toContain('saveIaChecks')
  })
})
