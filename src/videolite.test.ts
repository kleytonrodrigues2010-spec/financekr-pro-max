import { describe, expect, it, vi } from 'vitest'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'

const css: string = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
const media: string = readFileSync(new URL('./Media.tsx', import.meta.url), 'utf8')
import {
  FALLBACK_SEARCH_INSTANCES, MUSIC_GENRES, VIDEO_LITE_APP_STORE_URL, discoverSearchInstances,
  fetchSuggestions, formatDuration, parseSearchInstances, parseSuggestions, parseYoutubeResults,
  searchCacheKey, searchYoutube, similarQueries, youtubeEmbedUrl, youtubeId, youtubeOpenUrl, youtubeSearchUrl,
} from './videolite'

describe('YouTube Video Lite direto no app', () => {
  it('App Store é só o link secundário que ele mandou', () => {
    expect(VIDEO_LITE_APP_STORE_URL).toBe('https://apps.apple.com/app/video-lite-media-browser/id1598997500')
  })
  it('entende links/ID e monta player embutido com autoplay ao clicar', () => {
    expect(youtubeId('https://youtu.be/pyq80Q6uziQ?x=1')).toBe('pyq80Q6uziQ')
    expect(youtubeId('pyq80Q6uziQ')).toBe('pyq80Q6uziQ')
    expect(youtubeEmbedUrl('pyq80Q6uziQ', true)).toContain('youtube-nocookie.com/embed/pyq80Q6uziQ?rel=0&playsinline=1&autoplay=1')
    expect(youtubeEmbedUrl('sertanejo ao vivo')).toBe('')
  })
  it('busca externa é só reserva; texto livre vira busca', () => {
    expect(youtubeSearchUrl('sertanejo ao vivo')).toBe('https://www.youtube.com/results?search_query=sertanejo%20ao%20vivo')
    expect(youtubeOpenUrl('sertanejo ao vivo')).toContain('results?search_query=')
  })
  it('normaliza resultados de busca em músicas tocáveis', () => {
    const results = parseYoutubeResults([
      { type: 'video', videoId: 'abcdefghijk', title: 'Música X', author: 'Cantor', lengthSeconds: 215, videoThumbnails: [{ quality: 'medium', url: 'https://img/x.jpg' }] },
      { type: 'channel', authorId: 'UC123' },
      { type: 'video', videoId: 'inválido!' },
      null,
    ])
    expect(results).toEqual([{ videoId: 'abcdefghijk', title: 'Música X', author: 'Cantor', lengthSeconds: 215, thumbnail: 'https://img/x.jpg' }])
    expect(formatDuration(215)).toBe('3:35')
    expect(formatDuration(3725)).toBe('1:02:05')
  })
  it('só usa servidor de busca https com API e CORS', () => {
    const instances = parseSearchInstances([
      ['a', { uri: 'https://busca.exemplo', api: true, cors: true, stats: { usage: { users: { total: 10 } } } }],
      ['b', { uri: 'https://sem-cors.exemplo', api: true, cors: false }],
      ['c', { uri: 'http://inseguro.exemplo', api: true, cors: true }],
      ['d', { uri: 'https://maior.exemplo/', api: true, cors: true, stats: { usage: { users: { total: 99 } } } }],
    ])
    expect(instances).toEqual(['https://maior.exemplo', 'https://busca.exemplo'])
  })
  it('pesquisa dentro do app, pulando servidor que falha', async () => {
    const fetchFn = vi.fn(async (url: string) => {
      if (url.includes('api.invidious.io')) {
        return { ok: true, json: async () => [
          ['x', { uri: 'https://falha.exemplo', api: true, cors: true, stats: { usage: { users: { total: 99 } } } }],
          ['y', { uri: 'https://ok.exemplo', api: true, cors: true, stats: { usage: { users: { total: 1 } } } }],
        ] }
      }
      if (url.startsWith('https://falha.exemplo')) throw new Error('caiu')
      expect(url).toContain('/api/v1/search?q=sertanejo')
      return { ok: true, json: async () => [{ type: 'video', videoId: 'abcdefghijk', title: 'Sertanejo', author: 'Dupla', lengthSeconds: 180 }] }
    })
    const results = await searchYoutube('sertanejo', fetchFn as unknown as typeof fetch)
    expect(results[0].videoId).toBe('abcdefghijk')
  })
  it('link colado na pesquisa vira vídeo direto, sem rede', async () => {
    const fetchFn = vi.fn()
    const results = await searchYoutube('https://youtu.be/pyq80Q6uziQ', fetchFn as unknown as typeof fetch)
    expect(results[0].videoId).toBe('pyq80Q6uziQ')
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('chips de gênero pedidos: Funk, Sertanejo, Pagode, Gospel, Rock e Pop', () => {
    expect(MUSIC_GENRES.map((g) => g.label)).toEqual(['Funk', 'Sertanejo', 'Pagode', 'Gospel', 'Rock', 'Pop'])
    expect(MUSIC_GENRES[0].query).toContain('funk')
  })
  it('descoberta falhando ainda usa servidor reserva validado', async () => {
    const fetchFn = vi.fn(async () => { throw new Error('sem rede') })
    await expect(discoverSearchInstances(fetchFn as unknown as typeof fetch)).resolves.toEqual(FALLBACK_SEARCH_INSTANCES)
  })
  it('busca tenta de novo sozinha se o servidor frio falhar (print Funk 2027)', async () => {
    let calls = 0
    const fetchFn = vi.fn(async () => {
      calls++
      if (calls === 1) throw new Error('timeout frio')
      return { ok: true, json: async () => [{ type: 'video', videoId: 'jHq4ik-xQDI', title: 'MC Tuto - 2027', author: 'MC Tuto', lengthSeconds: 180 }] }
    })
    const results = await searchYoutube('Funk 2027', fetchFn as unknown as typeof fetch, { instances: ['https://ok.exemplo'] })
    expect(results[0].title).toContain('2027')
    expect(calls).toBe(2)
  })
  it('sugestões semelhantes ao digitar, sem repetir a própria busca', async () => {
    expect(parseSuggestions({ suggestions: ['funk', 'funk 2026', 'funk 2026', 'mc tuto'] }, 'funk')).toEqual(['funk 2026', 'mc tuto'])
    const fetchFn = vi.fn(async (url: string) => {
      expect(url).toContain('/api/v1/search/suggestions?q=mc%20tu')
      return { ok: true, json: async () => ({ query: 'mc tu', suggestions: ['mc tuto', 'mc tuto 2027'] }) }
    })
    await expect(fetchSuggestions('mc tu', fetchFn as unknown as typeof fetch, { instances: ['https://ok.exemplo'] }))
      .resolves.toEqual(['mc tuto', 'mc tuto 2027'])
  })
  it('minimizar some da tela escondido tocando, só play discreto sem cobrir fantasminha', () => {
    // Player minimizado invisível e intocável, sem display:none (pausaria o YouTube)
    const mini = css.match(/\.video-lite\.mini\{[^}]+\}/)?.[0] ?? ''
    expect(mini).toContain('opacity:.01')
    expect(mini).toContain('pointer-events:none')
    expect(mini).toContain('transform:scale(.01)')
    expect(mini).not.toContain('display:none')
    // Play bem pequeno no topo, junto do painel de temas, fora da parte inferior
    const fab = css.match(/\.video-fab\.top-icon|\.radio-mini,\.video-fab\{[^}]+\}/)?.[0] ?? ''
    expect(css).toContain('.radio-mini,.video-fab{position:fixed;top:calc(16px + var(--safe-top));bottom:auto;width:32px;height:32px')
    expect(css).toContain('.video-fab{right:calc(62px + var(--safe-right))}')
    expect(css).toContain('.radio-mini{left:auto;right:calc(100px + var(--safe-right))}')
    // Iframe segue montado no mini (mesma key) e o play reabre
    expect(media).toContain("view === 'mini' && (")
    expect(media).toContain('video-fab playing')
    expect(media).toContain('key={current.videoId}')
  })
  it('minimizar sensível: botão grande, pointerdown imediato e arrastar para baixo', () => {
    expect(css).toContain('.video-minimize{flex:none;min-width:148px;min-height:58px')
    expect(css).toContain('.video-lite-grab{min-height:56px')
    expect(css).toContain('touch-action:none')
    expect(media).toContain('onPointerDown={(e) => { e.preventDefault(); minimizar() }}')
    expect(media).toContain('arrasta para baixo para minimizar')
    expect(media).toContain('dy > 36')
    // continua escondido tocando, só ícone no topo
    expect(css).toContain('.video-lite.mini{')
    expect(media).toContain("setView('mini')")
  })
  it('semelhantes traz mais do artista e variações do gênero', () => {
    const results = [{ videoId: 'jHq4ik-xQDI', title: 'MC Tuto - 2027', author: 'MC Tuto', lengthSeconds: 1, thumbnail: '' }]
    const sim = similarQueries('funk músicas lançamento', results, results[0])
    expect(sim[0]).toBe('MC Tuto músicas')
    expect(sim).toContain('Funk lançamento')
    expect(searchCacheKey('  Funk   2027 ')).toBe('kr-yt-cache:funk 2027')
  })
})
