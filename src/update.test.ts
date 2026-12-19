import { describe, expect, it } from 'vitest'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'

const sw: string = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')
const main: string = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8')
const app: string = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8')
const css: string = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')

describe('atualização forçada — não segurar versão antiga no iPhone', () => {
  it('service worker: cache novo e navegação network-first', () => {
    expect(sw).toContain("financekr-max-v48-20261219-academia-ia")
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
  it('rádio/YouTube/temas numa fileira só no cabeçalho e calculadora no Gasparzinho continuam no app', () => {
    // v45: nada de botão flutuante fixed no canto (ficava cortado no iPhone);
    // a fileira é flex dentro do .topbar e os minis entram via portal.
    expect(css).toContain('.top-actions{display:flex;align-items:center;gap:8px;flex:none}')
    expect(css).not.toContain('.radio-mini,.video-fab{position:fixed;top:calc(16px + var(--safe-top))')
    expect(app).toContain('id="top-actions"')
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

describe('layout Gasparzinho + empresa cabendo no iPhone (14/12)', () => {
  it('tamanho centralizado em 3 colunas e calculadora menor', () => {
    expect(css).toContain('.gaspar-size{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))')
    expect(css).toContain('.gaspar-panel{left:max(10px,var(--safe-left));right:max(10px,var(--safe-right));max-width:430px;margin-inline:auto')
    expect(css).toContain('.calc-keys button{padding:8px 0')
    expect(css).toContain('.calc-display b{font-size:21px}')
  })
  it('áudio/voz para registrar despesa no Gasparzinho', () => {
    expect(app).toContain('Falar despesa (áudio)')
    expect(app).toContain("rec.lang = 'pt-BR'")
    expect(app).toContain('microfone do teclado do iPhone')
  })
  it('campos da empresa sem vazar: data encolhe dentro do mês', () => {
    expect(css).toContain('.ultra-months{grid-template-columns:repeat(2,minmax(0,1fr))')
    expect(css).toContain('.ultra-month input[type="date"]{font-size:14px')
    expect(css).toContain('input[type="date"],input[type="month"]{min-width:0;max-width:100%}')
  })
})


describe('🌡️ barra do limite visível — destaque na tela inicial (14/12)', () => {
  const melhorias: string = readFileSync(new URL('./Melhorias.tsx', import.meta.url), 'utf8')
  const limite: string = readFileSync(new URL('./LimiteFiscal.tsx', import.meta.url), 'utf8')
  it('resumo 🥶🥵🔥 na tela inicial com botão para regras e notícias', () => {
    expect(app).toContain('LimiteFiscalResumo')
    expect(app).toContain("getElementById('limite-fiscal')")
    expect(limite).toContain('Limite anual {year} — reforma tributária')
    expect(limite).toContain('Ver regras, dicas e notícias online')
    expect(css).toContain('.fiscal-destaque{')
  })
  it('barra completa é o primeiro card de Melhorias, com notícias online', () => {
    expect(melhorias.indexOf('<LimiteFiscal')).toBeLessThan(melhorias.indexOf('<small>✨ 20 Melhorias'))
    expect(melhorias.match(/<LimiteFiscal /g)).toHaveLength(1)
    expect(limite).toContain('id="limite-fiscal"')
    expect(limite).toContain('Notícias online do assunto')
    expect(limite).toContain('fetchFiscalNews')
  })
})
