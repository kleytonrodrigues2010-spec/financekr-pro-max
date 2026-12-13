import { describe, expect, it } from 'vitest'
import { ytId, spotifyEmbed, brasiliaNow, STATIONS, MELHORIAS_10 } from './Media'
import { COURSES } from './master'
describe('mídia e arquivos 2026-12-13', () => {
  it('rádio Kiss recuperada e 10 melhorias', () => { expect(STATIONS[0].name).toContain('Kiss FM'); expect(MELHORIAS_10).toHaveLength(10) })
  it('embeds oficiais', () => { expect(ytId('https://youtu.be/pyq80Q6uziQ?x=1')).toBe('pyq80Q6uziQ'); expect(spotifyEmbed('https://open.spotify.com/playlist/abc123')).toContain('open.spotify.com/embed/playlist/abc123') })
  it('hora Brasília e 28+ cursos', () => { expect(brasiliaNow(new Date('2026-12-13T15:00:00Z'))).toContain('12:00'); expect(COURSES.length).toBeGreaterThanOrEqual(28) })
})
