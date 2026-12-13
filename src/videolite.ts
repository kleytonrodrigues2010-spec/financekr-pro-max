// YouTube Video Lite — atalho oficial + janela leve do YouTube.
// App de terceiros (iOS) não roda dentro de um PWA: o atalho abre a
// App Store (e, se já instalado, o iPhone oferece abrir o Video Lite).
// Dentro do FinanceKR, a janela leve usa o player oficial do YouTube.
export const VIDEO_LITE_APP_STORE_URL = 'https://apps.apple.com/app/video-lite-media-browser/id1598997500'

/** ID de vídeo a partir de link do YouTube (watch, youtu.be, embed, shorts, live). */
export function youtubeId(input: string): string {
  const m = (input || '').trim().match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?[^#]*v=|embed\/|shorts\/|live\/|v\/))([\w-]{6,})/)
  return m ? m[1] : ''
}

/** Busca oficial do YouTube para um texto livre. */
export function youtubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent((query || '').trim())}`
}

/**
 * O que abrir a partir do que ele digitou/colou:
 * link de vídeo → página do vídeo; texto livre → busca no YouTube.
 */
export function youtubeOpenUrl(input: string): string {
  const id = youtubeId(input)
  if (id) return `https://www.youtube.com/watch?v=${id}`
  const q = (input || '').trim()
  return q ? youtubeSearchUrl(q) : 'https://www.youtube.com/'
}

/** Player oficial embutido (janela leve), sem cookies de rastreio. */
export function youtubeEmbedUrl(input: string): string {
  const id = youtubeId(input)
  return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : ''
}
