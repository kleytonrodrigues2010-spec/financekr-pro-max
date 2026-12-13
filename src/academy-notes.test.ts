import { describe, expect, it } from 'vitest'
import { COURSES, SHOPPING_EXAMPLE, dueNotes, emptyMaster, marketTotal, normalizeMaster, noteStatus, shoppingExampleByCategory, type Note } from './master'

describe('Academy repaginada', () => {
  it('cursos novos gratuitos IA/apps/dev/conteúdo/agentes com link oficial', () => {
    for (const id of ['agentes-pessoais', 'ia-gratis', 'criar-apps', 'desenvolvedor', 'criador-conteudo']) {
      const c = COURSES.find((x) => x.id === id)
      expect(c, id).toBeTruthy()
      expect(c!.url).toMatch(/^https:\/\//)
      expect(c!.category).toBeTruthy()
    }
    const agentes = COURSES.find((c) => c.id === 'agentes-pessoais')!
    for (const name of ['Muse', 'OpenBot', 'Grok Bot', 'Hermes', 'OpenClaw'])
      expect(agentes.modules.join(' ')).toContain(name)
    expect(agentes.desc).toContain('assinatura') // honesto: nem tudo é grátis
  })
  it('Claude 100 lições em 10 blocos + plano 12 semanas', () => {
    const claude = COURSES.find((c) => c.id === 'claude')!
    expect(claude.modules).toHaveLength(10)
    expect(claude.modules[9]).toContain('91–100')
    expect(claude.desc).toContain('12 semanas')
    expect(claude.url).toContain('anthropic')
  })
  it('7 originais continuam somando 77 módulos', () => {
    expect(COURSES.slice(0, 7).reduce((s, c) => s + c.modules.length, 0)).toBe(77)
  })
})

describe('lista de compras de exemplo', () => {
  it('total R$ 776,69 e subtotais da foto', () => {
    expect(marketTotal(SHOPPING_EXAMPLE)).toBe(77669)
    const by = Object.fromEntries(shoppingExampleByCategory(SHOPPING_EXAMPLE).map((g) => [g.category, g.cents]))
    expect(by['🥦 Alimentos básicos']).toBe(14629)
    expect(by['🥩 Carnes e proteínas']).toBe(28246)
    expect(by['🥬 Hortifruti']).toBe(20000)
    expect(by['🥛 Laticínios']).toBe(2597)
    expect(by['🧼 Limpeza e higiene']).toBe(12197)
    expect(SHOPPING_EXAMPLE.every((i) => i.example)).toBe(true)
  })
  it('entra uma vez na migração e não volta se excluir', () => {
    const migrated = normalizeMaster({ market: [] } as never)
    expect(marketTotal(migrated.market)).toBe(77669)
    const cleared = normalizeMaster({ market: [], seededMarketExample: true } as never)
    expect(cleared.market).toEqual([])
    expect(emptyMaster.notes).toEqual([])
  })
})

describe('notas coloridas e lembretes', () => {
  const note = (p: Partial<Note>): Note => ({ id: '1', title: 'Pagar conta', body: '', emoji: '💰', color: '#facc15', reminderAt: '', done: false, createdAt: '', ...p })
  const now = new Date('2026-12-13T12:00:00')
  it('sininho: vencida e vencendo em 24h, ignora feita/futura', () => {
    const notes = [
      note({ id: 'a', reminderAt: '2026-12-13T11:00' }),
      note({ id: 'b', reminderAt: '2026-12-14T10:00' }),
      note({ id: 'c', reminderAt: '2026-12-20T10:00' }),
      note({ id: 'd', reminderAt: '2026-12-13T11:00', done: true }),
      note({ id: 'e' }),
    ]
    expect(dueNotes(notes, now).map((n) => n.id)).toEqual(['a', 'b'])
    expect(noteStatus(notes[0], now)).toContain('venceu')
    expect(noteStatus(notes[1], now)).toContain('vai vencer')
    expect(noteStatus(notes[4], now)).toContain('sem lembrete')
  })
  it('notas antigas/importadas normalizam vazias', () => {
    expect(normalizeMaster({} as never).notes).toEqual([])
  })
})
