import { describe, expect, it } from 'vitest'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'

const sw: string = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')
const main: string = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8')
const app: string = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8')
const css: string = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')

describe('atualização forçada — não segurar versão antiga no iPhone', () => {
  it('service worker: cache novo e navegação network-first', () => {
    expect(sw).toContain("financekr-max-v7-20261213-letreiro-videos-treino")
    expect(sw).not.toContain("financekr-max-v2'")
    expect(sw).toContain("event.request.mode === 'navigate'")
    // network-first: fetch vem antes de responder com cache na navegação
    const nav = sw.slice(sw.indexOf('isNavigation'))
    expect(nav.indexOf('fetch(event.request)')).toBeLessThan(nav.indexOf("caches.match('./')"))
    expect(sw).toContain('skipWaiting')
    expect(sw).toContain('clients.claim')
  })
  it('main: registra sem cache HTTP, checa update e recarrega ao trocar o controle', () => {
    expect(main).toContain("updateViaCache: 'none'")
    expect(main).toContain('reg.update()')
    expect(main).toContain('controllerchange')
    expect(main).toContain('visibilitychange')
  })
  it('ícones pequenos no topo e calculadora no Gasparzinho continuam no app', () => {
    expect(css).toContain('.radio-mini,.video-fab{position:fixed;top:calc(16px + var(--safe-top))')
    expect(css).toContain('width:32px;height:32px')
    expect(app).toContain('Calculadora do Gasparzinho')
    expect(app).toContain('Atualizar agora')
    expect(app).toContain('ícones 📻 ▶️ no topo')
  })
})

describe('letreiro fluorescente — rolagem contínua sem faixa preta', () => {
  const media: string = readFileSync(new URL('./Media.tsx', import.meta.url), 'utf8')
  it('dois grupos idênticos, chaves únicas e largura total da tela', () => {
    expect(media).toContain("grupo('g1')")
    expect(media).toContain("grupo('g2', true)")
    expect(media).not.toContain('{items}{items}')
    expect(css).toContain('width:100dvw')
    expect(css).toContain('.ticker-group{display:flex')
    expect(css).toContain('translateX(-50%)')
    expect(css).not.toContain('.ticker{max-width:100%')
  })
})
