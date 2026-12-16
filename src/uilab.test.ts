import { describe, expect, it } from 'vitest'
import {
  adiarData, alturasBarras, anelDoDia, buscarGlobal, checklistProgresso, countUpValue,
  fatiasDonut, iniciais, normalizeUiLab, simularParcela, swipeAcao, type BuscaItem,
} from './uilab'

describe('UI Lab KR — 10 ideias', () => {
  it('busca global acha sem acento e prioriza começo do título', () => {
    const itens: BuscaItem[] = [
      { id: '1', titulo: 'Treino Seg–Sex', detalhe: 'exercícios', tipo: 'funcao', tab: 'treinosemana' },
      { id: '2', titulo: 'Conta Nubank', detalhe: 'banco', tipo: 'conta', tab: 'contas' },
      { id: '3', titulo: 'Pagar treino academia', detalhe: 'lançamento', tipo: 'lancamento', tab: 'despesas' },
    ]
    expect(buscarGlobal(itens, 'treino').map((i) => i.id)).toEqual(['1', '3'])
    expect(buscarGlobal(itens, 'nubank')).toHaveLength(1)
    expect(buscarGlobal(itens, 'x')).toEqual([])
  })

  it('swipe: direita paguei, esquerda adiar, curto volta', () => {
    expect(swipeAcao(90)).toBe('paguei')
    expect(swipeAcao(-90)).toBe('adiar')
    expect(swipeAcao(20)).toBe('nenhuma')
    expect(adiarData('2026-12-25')).toBe('2027-01-01')
  })

  it('slider PRICE: parcela, total e juros batem', () => {
    const s = simularParcela(100000, 0, 10)
    expect(s).toEqual({ parcelaCents: 10000, totalCents: 100000, jurosCents: 0 })
    const comJuros = simularParcela(100000, 2, 12)
    expect(comJuros.parcelaCents).toBeGreaterThan(100000 / 12)
    expect(comJuros.jurosCents).toBe(comJuros.totalCents - 100000)
  })

  it('saldo animado começa 0 e termina no total', () => {
    expect(countUpValue(50000, 0)).toBe(0)
    expect(countUpValue(50000, 1)).toBe(50000)
    expect(countUpValue(50000, 0.5)).toBeGreaterThan(25000) // ease-out: passa da metade
  })

  it('anel do dia mistura água, treino e gasto', () => {
    expect(anelDoDia(2000, 2000, true, 0, 10000).pct).toBe(100)
    expect(anelDoDia(0, 2000, false, 10000, 10000).pct).toBe(0)
    expect(anelDoDia(1000, 2000, false, 5000, 10000)).toEqual({ pct: 33, aguaPct: 50, treinoPct: 0, gastoPct: 50 })
  })

  it('checklist, barras, donut e iniciais', () => {
    expect(checklistProgresso([{ id: 'a', texto: 'x', feito: true }, { id: 'b', texto: 'y', feito: false }]).pct).toBe(50)
    expect(alturasBarras([100, 50, 0])).toEqual([100, 50, 0])
    expect(fatiasDonut([{ nome: 'A', valorCents: 300 }, { nome: 'B', valorCents: 100 }]).map((f) => f.pct)).toEqual([75, 25])
    expect(iniciais('Maria Silva')).toBe('MS')
    expect(iniciais('Jujuba')).toBe('J')
  })

  it('normalize ignora lixo e mantém participantes/checklist', () => {
    const s = normalizeUiLab({ participantes: [{ id: '1', nome: 'Ana' }, { nome: 'sem id' }], checklist: [{ id: 'c', texto: 'ok', feito: 1 }] })
    expect(s.participantes).toHaveLength(1)
    expect(s.checklist[0].feito).toBe(true)
    expect(normalizeUiLab(null)).toEqual({ participantes: [], checklist: [] })
  })
})
