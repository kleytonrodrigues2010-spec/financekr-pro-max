// YouTube Video Lite — busca e player DENTRO do FinanceKR.
// O caminho principal não passa pela App Store: ele pesquisa a música
// aqui, toca na lista e o player oficial do YouTube toca embutido.
// A App Store fica só como opção secundária (instalar o app de terceiros).
export const VIDEO_LITE_APP_STORE_URL = 'https://apps.apple.com/app/video-lite-media-browser/id1598997500'
export const OPEN_VIDEOLITE_EVENT = 'kr-open-videolite'

/** ID de vídeo a partir de link do YouTube (watch, youtu.be, embed, shorts, live) ou ID puro. */
export function youtubeId(input: string): string {
  const raw = (input || '').trim()
  if (/^[\w-]{11}$/.test(raw)) return raw
  const m = raw.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?[^#]*v=|embed\/|shorts\/|live\/|v\/))([\w-]{6,})/)
  return m ? m[1] : ''
}

/** Busca oficial do YouTube (só como reserva externa, se a busca interna falhar). */
export function youtubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent((query || '').trim())}`
}

export function youtubeOpenUrl(input: string): string {
  const id = youtubeId(input)
  if (id) return `https://www.youtube.com/watch?v=${id}`
  const q = (input || '').trim()
  return q ? youtubeSearchUrl(q) : 'https://www.youtube.com/'
}

/** Player oficial embutido, tocando ao clicar (playsinline p/ iPhone não forçar tela cheia). */
export function youtubeEmbedUrl(input: string, autoplay = false): string {
  const id = youtubeId(input)
  return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1${autoplay ? '&autoplay=1' : ''}` : ''
}

export interface YoutubeResult {
  videoId: string
  title: string
  author: string
  lengthSeconds: number
  thumbnail: string
}

/** Normaliza a resposta de busca (formato Invidious) em vídeos tocáveis. */
export function parseYoutubeResults(raw: unknown): YoutubeResult[] {
  if (!Array.isArray(raw)) return []
  const out: YoutubeResult[] = []
  for (const item of raw as Record<string, unknown>[]) {
    if (!item || item.type !== 'video') continue
    const videoId = typeof item.videoId === 'string' ? item.videoId : ''
    if (!/^[\w-]{6,}$/.test(videoId)) continue
    const thumbs = Array.isArray(item.videoThumbnails) ? item.videoThumbnails as Record<string, unknown>[] : []
    const thumb = thumbs.find((t) => t.quality === 'medium') || thumbs[0]
    out.push({
      videoId,
      title: typeof item.title === 'string' && item.title ? item.title : 'Vídeo do YouTube',
      author: typeof item.author === 'string' ? item.author : '',
      lengthSeconds: typeof item.lengthSeconds === 'number' ? item.lengthSeconds : 0,
      thumbnail: typeof thumb?.url === 'string' ? thumb.url : `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
    })
    if (out.length >= 20) break
  }
  return out
}

/**
 * Instâncias públicas de busca utilizáveis do navegador (https + API + CORS),
 * a partir da lista oficial api.invidious.io. Sem inventar servidor.
 */
export function parseSearchInstances(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const rows: { uri: string; users: number }[] = []
  for (const entry of raw as unknown[]) {
    const info = (Array.isArray(entry) ? entry[1] : entry) as Record<string, unknown> | undefined
    if (!info || typeof info.uri !== 'string') continue
    if (!info.uri.startsWith('https://') || info.api !== true || info.cors !== true) continue
    const stats = info.stats as { usage?: { users?: { total?: number } } } | undefined
    rows.push({ uri: info.uri.replace(/\/$/, ''), users: stats?.usage?.users?.total || 0 })
  }
  return rows.sort((a, b) => b.users - a.users).map((r) => r.uri).slice(0, 8)
}

type FetchFn = typeof fetch

async function fetchJson(fetchFn: FetchFn, url: string, timeoutMs: number): Promise<unknown> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const r = await fetchFn(url, { signal: ctrl.signal })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return await r.json()
  } finally { clearTimeout(timer) }
}

/**
 * Pesquisa músicas/vídeos sem sair do app. Descobre servidores públicos de
 * busca, tenta um a um (pulando os que falham) e devolve a lista para tocar
 * no player embutido. Lança erro se nenhum responder (a tela oferece reserva).
 */
export async function searchYoutube(query: string, fetchFn: FetchFn = fetch): Promise<YoutubeResult[]> {
  const q = (query || '').trim()
  if (!q) return []
  const id = youtubeId(q)
  if (id) return [{ videoId: id, title: 'Vídeo do link colado', author: '', lengthSeconds: 0, thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg` }]
  const list = await fetchJson(fetchFn, 'https://api.invidious.io/instances.json?sort_by=type,users', 8000)
  const instances = parseSearchInstances(list)
  if (!instances.length) throw new Error('sem servidor de busca disponível agora')
  let lastError: unknown = null
  for (const base of instances) {
    try {
      const raw = await fetchJson(fetchFn, `${base}/api/v1/search?q=${encodeURIComponent(q)}&type=video&hl=pt-BR&region=BR`, 7000)
      const results = parseYoutubeResults(raw)
      if (results.length) return results
    } catch (e) { lastError = e }
  }
  throw lastError instanceof Error ? lastError : new Error('busca indisponível agora')
}

export function formatDuration(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds < 0) return ''
  const h = Math.floor(totalSeconds / 3600); const m = Math.floor((totalSeconds % 3600) / 60); const s = totalSeconds % 60
  const mm = h ? String(m).padStart(2, '0') : String(m)
  return `${h ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`
}
