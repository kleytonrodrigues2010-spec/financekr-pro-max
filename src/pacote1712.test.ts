import { describe, expect, it } from 'vitest'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'

// Pacote 17/12/2026 (pedidos do Kleyton, mesma prévia):
// 1) capa FinanceKR PRO em cima, barra do Limite anual embaixo;
// 2) Editar abre visível e salva; endereço captado ao lançar e editável;
// 3) gráficos premium (rosca com total no centro, barras com valor, linha);
// 4) Diarista unificado dentro do KR Clean, sem item separado no menu.
const app = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8')
const krClean = readFileSync(new URL('./KrClean.tsx', import.meta.url), 'utf8')
const diarista = readFileSync(new URL('./Diarista.tsx', import.meta.url), 'utf8')
const charts = readFileSync(new URL('./Charts.tsx', import.meta.url), 'utf8')

describe('pacote 17/12/2026', () => {
  it('tela inicial: capa vem antes do card do limite', () => {
    const cover = app.indexOf('cover cover-4k')
    const limite = app.indexOf('{limiteCard}', cover)
    expect(cover).toBeGreaterThan(-1)
    expect(limite).toBeGreaterThan(cover)
    // o painel não renderiza mais o limite solto antes das telas iniciais
    expect(app).not.toContain('<LimiteFiscalResumo data={data} extras={extras} master={master}\n            onOpen=')
    expect(app).toContain('limiteCard={limiteCard}')
  })

  it('editar: formulário no topo da lista, com rolagem até ele e gravação imediata', () => {
    expect(app).toContain('id="editar-lancamento"')
    expect(app).toContain("getElementById('editar-lancamento')")
    expect(app).toContain('localStorage.setItem(DATA_KEY, JSON.stringify(nextData))')
    const editorPos = app.indexOf('id="editar-lancamento"')
    const listPos = app.indexOf('{list.map((tx)')
    expect(editorPos).toBeGreaterThan(-1)
    expect(editorPos).toBeLessThan(listPos)
  })

  it('endereço: captura única no ato de salvar o lançamento', () => {
    expect(app).toContain('await capturePlace()')
    expect(app).toContain('placeFinal')
  })

  it('gráficos premium: rosca com total no centro e barras com valores', () => {
    expect(charts).toContain('donut-center')
    expect(charts).toContain('strokeLinecap="round"')
    expect(charts).toContain('flowvals')
    expect(charts).toContain('premium-bar')
  })

  it('unificação: KR Clean ganha a aba Diárias e o menu perde o Diarista separado', () => {
    expect(krClean).toContain("['diarias', '🧹 Diárias']")
    expect(krClean).toContain('<Diarista embedded')
    expect(diarista).toContain('embedded?: boolean')
    expect(app).not.toContain("tab === 'diarista'")
    expect(app).not.toContain('Trabalho Autônomo — Diarista KR')
    expect(app).toContain('KR Clean Express + Diárias')
    // Freelancer (não é limpeza) continua existindo separado
    expect(app).toContain("tab === 'freelancer'")
  })
})
