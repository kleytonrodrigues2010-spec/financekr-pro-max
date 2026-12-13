// YouTube Video Lite — busca e player DENTRO do FinanceKR.
// O caminho principal não passa pela App Store: ele pesquisa a música
// aqui, toca na lista e o player oficial do YouTube toca embutido.
// A App Store fica só como opção secundária (instalar o app de terceiros).
export const VIDEO_LITE_APP_STORE_URL = 'https://apps.apple.com/app/video-lite-media-browser/id1598997500'
export const OPEN_VIDEOLITE_EVENT = 'kr-open-videolite'

/** Chips de gênero: tocar já busca músicas daquele estilo, sem digitar. */
export const MUSIC_GENRES = [
  { id: 'funk', label: 'Funk', emoji: '🔥', query: 'funk músicas lançamento' },
  { id: 'sertanejo', label: 'Sertanejo', emoji: '🤠', query: 'sertanejo músicas ao vivo' },
  { id: 'pagode', label: 'Pagode', emoji: '🥁', query: 'pagode músicas ao vivo' },
  { id: 'gospel', label: 'Gospel', emoji: '🙏', query: 'gospel louvores músicas' },
  { id: 'rock', label: 'Rock', emoji: '🎸', query: 'rock músicas clássicas' },
  { id: 'pop', label: 'Pop', emoji: '🎧', query: 'pop músicas hits' },
] as const

/**
 * Servidor público de busca validado em 13/12/2026 (API + CORS, respondeu
 * "Funk 2027"). Entra como reserva se a descoberta de servidores falhar —
 * a lista oficial continua sendo a fonte principal, sem inventar servidor.
 */
export const FALLBACK_SEARCH_INSTANCES = ['https://yt.chocolatemoo53.com']

/** Chave estável p/ guardar resultados tocáveis de reserva no aparelho. */
export function searchCacheKey(query: string): string {
  return `kr-yt-cache:${(query || '').trim().toLowerCase().replace(/\s+/g, ' ')}`
}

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
 * Servidores de busca: lista oficial (https + API + CORS) + reserva validada.
 * Se a descoberta falhar, a reserva ainda permite buscar — era uma das causas
 * do "busca interna não respondeu" no print do Funk 2027.
 */
export async function discoverSearchInstances(fetchFn: FetchFn = fetch): Promise<string[]> {
  let found: string[] = []
  try {
    const list = await fetchJson(fetchFn, 'https://api.invidious.io/instances.json?sort_by=type,users', 8000)
    found = parseSearchInstances(list)
  } catch { /* usa só a reserva validada */ }
  return [...new Set([...found, ...FALLBACK_SEARCH_INSTANCES])]
}

/** Primeira resposta boa vence; servidor lento/travado não segura os outros. */
async function raceInstances<T>(instances: string[], run: (base: string) => Promise<T>, ok: (v: T) => boolean): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let pending = instances.length
    let lastError: unknown = new Error('busca indisponível agora')
    if (!pending) { reject(lastError); return }
    for (const base of instances) {
      run(base).then((value) => {
        if (ok(value)) resolve(value)
        else if (--pending === 0) reject(lastError)
      }).catch((e) => { lastError = e; if (--pending === 0) reject(lastError) })
    }
  })
}

export interface SearchOptions { timeoutMs?: number; retries?: number; instances?: string[] }

/**
 * Pesquisa músicas/vídeos sem sair do app. Servidores em paralelo, timeout
 * generoso (o servidor frio levou ~18s no teste do "Funk 2027"; cortar em 7s
 * era o erro do print) e uma nova tentativa automática se todos falharem.
 */
export async function searchYoutube(query: string, fetchFn: FetchFn = fetch, opts: SearchOptions = {}): Promise<YoutubeResult[]> {
  const q = (query || '').trim()
  if (!q) return []
  const id = youtubeId(q)
  if (id) return [{ videoId: id, title: 'Vídeo do link colado', author: '', lengthSeconds: 0, thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg` }]
  const instances = opts.instances?.length ? opts.instances : await discoverSearchInstances(fetchFn)
  const timeoutMs = opts.timeoutMs ?? 25000
  const attempts = (opts.retries ?? 1) + 1
  let lastError: unknown = null
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await raceInstances(instances, async (base) => {
        const raw = await fetchJson(fetchFn, `${base}/api/v1/search?q=${encodeURIComponent(q)}&type=video&hl=pt-BR&region=BR`, timeoutMs)
        return parseYoutubeResults(raw)
      }, (results) => results.length > 0)
    } catch (e) {
      lastError = e
      if (attempt + 1 < attempts) await new Promise((r) => setTimeout(r, 800))
    }
  }
  throw lastError instanceof Error ? lastError : new Error('busca indisponível agora')
}

/** Sugestões enquanto digita (artista, música, gênero) — tocar busca direto. */
export function parseSuggestions(raw: unknown, query = ''): string[] {
  const list = Array.isArray(raw) ? raw
    : Array.isArray((raw as { suggestions?: unknown })?.suggestions) ? (raw as { suggestions: unknown[] }).suggestions : []
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of list) {
    const text = typeof item === 'string' ? item.trim() : ''
    const key = text.toLowerCase()
    if (!text || key === query.trim().toLowerCase() || seen.has(key)) continue
    seen.add(key); out.push(text)
    if (out.length >= 8) break
  }
  return out
}

export async function fetchSuggestions(query: string, fetchFn: FetchFn = fetch, opts: SearchOptions = {}): Promise<string[]> {
  const q = (query || '').trim()
  if (q.length < 2 || youtubeId(q)) return []
  const instances = opts.instances?.length ? opts.instances : await discoverSearchInstances(fetchFn)
  try {
    return await raceInstances(instances, async (base) => {
      const raw = await fetchJson(fetchFn, `${base}/api/v1/search/suggestions?q=${encodeURIComponent(q)}&hl=pt-BR`, opts.timeoutMs ?? 8000)
      return parseSuggestions(raw, q)
    }, (s) => s.length > 0)
  } catch { return [] }
}

/**
 * "Parecidas com quem eu quero ouvir": artistas que apareceram nos resultados
 * + variações do gênero/busca, para tocar e já buscar semelhantes.
 */
export function similarQueries(query: string, results: YoutubeResult[], current?: YoutubeResult | null): string[] {
  const out: string[] = []
  const add = (text: string) => {
    const t = text.trim()
    if (t && !out.some((x) => x.toLowerCase() === t.toLowerCase())) out.push(t)
  }
  if (current?.author) add(`${current.author} músicas`)
  for (const r of results) { if (r.author) add(`${r.author} músicas`); if (out.length >= 5) break }
  const genre = MUSIC_GENRES.find((g) => query.toLowerCase().includes(g.id))
  if (genre) { add(`${genre.label} lançamento`); add(`${genre.label} ao vivo`); add(`playlist ${genre.label}`) }
  else if (query.trim()) { add(`${query.trim()} ao vivo`); add(`${query.trim()} playlist`) }
  return out.slice(0, 8)
}

export function formatDuration(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds < 0) return ''
  const h = Math.floor(totalSeconds / 3600); const m = Math.floor((totalSeconds % 3600) / 60); const s = totalSeconds % 60
  const mm = h ? String(m).padStart(2, '0') : String(m)
  return `${h ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`
}
