import { describe, expect, it } from 'vitest'
import type { AppData, Tx } from './lib'
import { emptyMaster } from './master'
import { seedPlanning } from './planning2027'
import {
  IDEIAS40, anoRevista, assinaturaFantasma, checkup, compra48, desafioSemGastar, gasolina,
  mapaCalor, mapaLojas, normalizeIdeias40, pixOuCartao, precoJusto, semaforoDia, termometroDivida,
} from './ideias40'

const tx = (id: string, type: Tx['type'], description: string, category: string, amountCents: number, date: string, paid = true): Tx =>
  ({ id, type, description, category, amountCents, date, paid, createdAt: date })
const data: AppData = {
  accounts: [{ id: 'a1', name: 'Nubank', kind: 'Nubank', balanceCents: 50000, color: '#000' }],
  pots: [{ id: 'p1', name: 'Reserva', emoji: '🐷', goalCents: 1000000, savedCents: 200000 }],
  txs: [
    tx('1', 'receita', 'Salário', 'Salário', 320000, '2026-12-08'),
    tx('2', 'despesa', 'Netflix', 'Assinaturas', 4490, '2026-11-04'),
    tx('3', 'despesa', 'Netflix', 'Assinaturas', 4490, '2026-12-04'),
    { ...tx('4', 'despesa', 'Gasolina', 'Moto', 5000, '2026-12-14'), place: { label: 'Sapopemba · São Paulo · SP', source: 'gps' as const, capturedAt: '2026-12-14T09:00:00Z' } },
  ],
}

describe('40 ideias novas', () => {
  it('são 40 ideias e estado normaliza vazio', () => {
    expect(IDEIAS40).toHaveLength(40)
    expect(normalizeIdeias40(null).noSpend).toEqual([])
  })
  it('semáforo e mapa de calor usam lançamentos reais', () => {
    const s = semaforoDia(data, '2026-12', '2026-12-14', 0)
    expect(s.gastoHojeCents).toBe(5000)
    expect(s.livreCents).toBe(320000 - 9490)
    expect(mapaCalor(data.txs, '2026-12')[13].cents).toBe(5000)
  })
  it('pix x cartão escolhe o mais barato', () => {
    const r = pixOuCartao(100000, 10, 1, 10, 0)
    expect(r.pixCents).toBe(90000); expect(r.melhor).toBe('Pix')
  })
  it('assinatura fantasma, mapa das lojas e preço justo', () => {
    expect(assinaturaFantasma(data.txs)[0].nome).toBe('netflix')
    expect(mapaLojas(data.txs)[0].lugar).toContain('Sapopemba')
    expect(precoJusto(data.txs, 'netflix', 9000).veredito).toContain('Caro')
  })
  it('desafio, compra 48h e gasolina', () => {
    expect(desafioSemGastar(['2026-12-12', '2026-12-13', '2026-12-14'], '2026-12-14').sequencia).toBe(3)
    expect(compra48([{ id: 'x', label: 'TV', amountCents: 100, date: '2026-12-12T00:00:00Z', extra: '' }], '2026-12-14T01:00:00Z')[0].liberado).toBe(true)
    const g = gasolina([
      { id: 'a', label: 'Posto A', amountCents: 589, date: '2026-12-14', extra: '' },
      { id: 'b', label: 'Posto B', amountCents: 629, date: '2026-12-14', extra: '' }], 5)
    expect(g.economiaTanqueCents).toBe(200)
  })
  it('check-up, dívida do planejamento e ano em revista', () => {
    const planning = seedPlanning(null)
    expect(termometroDivida(planning).totalCents).toBeGreaterThan(0)
    expect(checkup(data, planning, '2026-12', '2026-12-14').nota).toBeGreaterThan(0)
    const ano = anoRevista(data.txs, '2026')
    expect(ano.receitasCents).toBe(320000)
    expect(emptyMaster.ultragaz.salarioContratualCents).toBe(180400)
  })
})
