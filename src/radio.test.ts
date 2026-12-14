import { describe, expect, it } from 'vitest'
import { RADIO_CATALOG, RADIO_CATEGORIES, filterStations, parseRadioCommand, playableStations } from './radio'
import { GENERAL_THEMES } from './App'
import { COFRINHO_2027_POTS, cofrinho2027Totals } from './lib'

describe('KR Rádio FM — catálogo completo SP', () => {
  it('todas as emissoras da lista do Kleyton estão no catálogo', () => {
    expect(RADIO_CATALOG.length).toBeGreaterThanOrEqual(95)
    const names = RADIO_CATALOG.map((s) => `${s.freq} ${s.name}`).join(' | ')
    for (const expected of ['76,7 Classic Pan', '87,1 Rádio Nacional', '88,1 Gazeta FM', '92,5 Kiss FM',
      '97,7 Energia 97', '99,5 Rede Aleluia', '100,1 TMC', '105,7 Forbes Radio', '106,3 Mix FM',
      '107,9 Eldorado FM', 'Rádio Comunitária Tiradentes', 'Rádio Imigrantes Diadema'])
      expect(names).toContain(expected)
  })
  it('sem URL inventada: pendente não tem stream, validada tem https', () => {
    for (const s of RADIO_CATALOG) {
      if (s.validated) expect(s.url).toMatch(/^https:\/\//)
      else expect(s.url).toBeUndefined()
    }
    expect(playableStations(RADIO_CATALOG).length).toBeGreaterThanOrEqual(20)
    // Mix 106.3 SP e Nova Brasil 89.7 SP não herdam stream de outra cidade
    expect(RADIO_CATALOG.find((s) => s.freq === '106,3')?.validated).toBe(false)
    expect(RADIO_CATALOG.find((s) => s.freq === '89,7')?.validated).toBe(false)
    // Nativa FM 95,3 SP validada 13/12/2026 (StreamTheWorld HLS) — toca no sertanejo
    const nativa = RADIO_CATALOG.find((s) => s.freq === '95,3' && s.name === 'Nativa FM')
    expect(nativa?.validated).toBe(true)
    expect(nativa?.categories).toContain(RADIO_CATEGORIES[0])
  })
  it('busca e filtros por categoria/faixa/favoritas', () => {
    expect(filterStations(RADIO_CATALOG, 'kiss', '', '', [], false)).toHaveLength(1)
    expect(filterStations(RADIO_CATALOG, '', RADIO_CATEGORIES[1], '', [], false).map((s) => s.name)).toContain('Kiss FM')
    expect(filterStations(RADIO_CATALOG, '', '', 'Comunitária', [], false)).toHaveLength(10)
    const fav = [RADIO_CATALOG[0].id]
    expect(filterStations(RADIO_CATALOG, '', '', '', fav, true)).toHaveLength(1)
  })
  it('Gasparzinho entende comandos de rádio', () => {
    expect(parseRadioCommand('Gasparzinho, toque a Kiss FM', RADIO_CATALOG).type).toBe('play')
    expect(parseRadioCommand('coloque na 92,5', RADIO_CATALOG).type).toBe('play')
    expect(parseRadioCommand('quero louvores', RADIO_CATALOG).type).toBe('category')
    expect(parseRadioCommand('pare em 30 minutos', RADIO_CATALOG)).toEqual({ type: 'sleep', minutes: 30 })
    expect(parseRadioCommand('aumente o volume', RADIO_CATALOG).type).toBe('volume')
    expect(parseRadioCommand('mostre minhas favoritas', RADIO_CATALOG).type).toBe('favorites')
  })
})

describe('Cofrinho 2027 painel + 5 layouts novos', () => {
  it('12 caixinhas jan 100 → dez 1200 = R$ 7.800', () => {
    expect(COFRINHO_2027_POTS).toHaveLength(12)
    expect(COFRINHO_2027_POTS[0].goalCents).toBe(10000)
    expect(COFRINHO_2027_POTS[11].goalCents).toBe(120000)
    expect(cofrinho2027Totals(COFRINHO_2027_POTS).goalCents).toBe(780000)
  })
  it('26 layouts gerais incluindo GTA VI, God of War, Street Fighter, Mario, Hitman, Patinhas e Cadillac', () => {
    expect(GENERAL_THEMES).toHaveLength(26)
    const ids = GENERAL_THEMES.map(([id]) => id)
    for (const id of ['gt-galaxy-premium', 'gt-azul-neon', 'gt-academy-roxo', 'gt-master', 'gt-90-vermelho', 'gt-gta-neon', 'gt-god-war', 'gt-street-fighter', 'gt-super-mario', 'gt-hitman', 'gt-tio-patinhas', 'gt-cadillac'])
      expect(ids).toContain(id)
  })
})
