import { describe, expect, it } from 'vitest'
import { ytId, spotifyEmbed, brasiliaNow, STATIONS, MELHORIAS_10, nextStationIndex } from './Media'
import { COURSES } from './master'
describe('mídia e arquivos 2026-12-13', () => {
  it('rádio Kiss recuperada e 10 melhorias', () => { expect(STATIONS[0].name).toContain('Kiss FM'); expect(MELHORIAS_10).toHaveLength(10) })
  it('embeds oficiais', () => { expect(ytId('https://youtu.be/pyq80Q6uziQ?x=1')).toBe('pyq80Q6uziQ'); expect(spotifyEmbed('https://open.spotify.com/playlist/abc123')).toContain('open.spotify.com/embed/playlist/abc123') })
  it('hora Brasília e 28+ cursos', () => { expect(brasiliaNow(new Date('2026-12-13T15:00:00Z'))).toContain('12:00'); expect(COURSES.length).toBeGreaterThanOrEqual(28) })
})

import { REFERENCE_THEMES } from './themes'
describe('referências 2026-12-13', () => {
  it('10 temas de referência', () => { expect(REFERENCE_THEMES).toHaveLength(14); expect(REFERENCE_THEMES.map(t=>t.id)).toContain('ref-finest-laranja') })
})

describe('rádio com controles e busca automática', () => {
  it('busca pula estações que falharam e gira', () => {
    expect(STATIONS.length).toBeGreaterThanOrEqual(20); expect(STATIONS.map(x=>x.name).join(' ')).toMatch(/Jovem Pan/); expect(STATIONS.map(x=>x.name).join(' ')).toMatch(/Band FM/); expect(STATIONS.map(x=>x.name).join(' ')).toMatch(/TMC/)
    expect(nextStationIndex(0, new Set())).toBe(1)
    expect(nextStationIndex(0, new Set([1,2]))).toBe(3)
    expect(nextStationIndex(0, new Set(), -1)).toBe(STATIONS.length-1)
    expect(nextStationIndex(0, new Set(STATIONS.map((_,i)=>i)))).toBe(-1)
  })
})
