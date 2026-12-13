import { describe, expect, it } from 'vitest'
import { VIDEO_LITE_APP_STORE_URL, youtubeEmbedUrl, youtubeId, youtubeOpenUrl, youtubeSearchUrl } from './videolite'

describe('YouTube Video Lite', () => {
  it('atalho é o link da App Store que ele mandou', () => {
    expect(VIDEO_LITE_APP_STORE_URL).toBe('https://apps.apple.com/app/video-lite-media-browser/id1598997500')
  })
  it('entende links de vídeo e monta a janela leve oficial', () => {
    expect(youtubeId('https://youtu.be/pyq80Q6uziQ?x=1')).toBe('pyq80Q6uziQ')
    expect(youtubeId('https://www.youtube.com/watch?v=pyq80Q6uziQ&t=10')).toBe('pyq80Q6uziQ')
    expect(youtubeId('https://www.youtube.com/shorts/pyq80Q6uziQ')).toBe('pyq80Q6uziQ')
    expect(youtubeEmbedUrl('https://youtu.be/pyq80Q6uziQ')).toContain('youtube-nocookie.com/embed/pyq80Q6uziQ')
    expect(youtubeEmbedUrl('sertanejo ao vivo')).toBe('')
  })
  it('texto livre vira busca; link vira vídeo', () => {
    expect(youtubeSearchUrl('sertanejo ao vivo')).toBe('https://www.youtube.com/results?search_query=sertanejo%20ao%20vivo')
    expect(youtubeOpenUrl('sertanejo ao vivo')).toContain('results?search_query=')
    expect(youtubeOpenUrl('https://youtu.be/pyq80Q6uziQ')).toBe('https://www.youtube.com/watch?v=pyq80Q6uziQ')
    expect(youtubeOpenUrl('')).toBe('https://www.youtube.com/')
  })
})
