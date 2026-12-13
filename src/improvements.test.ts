import { describe, expect, it } from 'vitest'
import { challengeGoal, challengeTotal, consorcioBid, dueSoon, emptyExtras, krScore, monthTrafficLight, purchaseGuardian, subscriptions, timeMoneyHours, txsToCsv } from './improvements'
import type { AppData, Tx } from './lib'

const tx = (p: Partial<Tx>): Tx => ({ id: Math.random().toString(), type: 'despesa', description: 'X', category: 'Mercado', amountCents: 1000, date: '2026-12-10', paid: true, createdAt: '', ...p })
const data: AppData = {
  accounts: [{ id: 'a', name: 'Nubank', kind: 'Nubank', balanceCents: 100000, color: '' }],
  pots: [{ id: 'p', name: 'Reserva', emoji: '🛡️', goalCents: 1000000, savedCents: 500000 }],
  txs: [tx({ type: 'receita', description: 'Salário', amountCents: 200000 }), tx({ amountCents: 50000 })],
}

describe('20 melhorias', () => {
  it('KR Score entre 0 e 1000 com dados reais', () => {
    const { score } = krScore(data, { ...emptyExtras, monthlyLimitCents: 100000 }, '2026-12')
    expect(score).toBeGreaterThan(0); expect(score).toBeLessThanOrEqual(1000)
  })
  it('Time Money e Purchase Guardian', () => {
    expect(timeMoneyHours(5000, 1000)).toBe(5)
    expect(purchaseGuardian(data, emptyExtras, 200000, '2026-12').verdict).toContain('negativo')
    expect(purchaseGuardian(data, emptyExtras, 1000, '2026-12').verdict).toContain('Cabe')
  })
  it('semáforo e assinaturas', () => {
    expect(monthTrafficLight(data, { ...emptyExtras, monthlyLimitCents: 40000 }, '2026-12').pct).toBe(125)
    const subs = subscriptions([tx({ description: 'Netflix', category: 'Assinaturas', date: '2026-11-10' }), tx({ description: 'Netflix', category: 'Assinaturas' })])
    expect(subs[0].months).toBe(2)
  })
  it('vencendo em 3 dias, consórcio, desafio e CSV', () => {
    expect(dueSoon([tx({ paid: false, dueDate: '2026-12-15' }), tx({ paid: false, dueDate: '2026-12-20' })], '2026-12-13')).toHaveLength(1)
    expect(consorcioBid(10000000, 30, 100).bidCents).toBe(3000000)
    expect(challengeTotal([1, 2, 3])).toBe(600); expect(challengeGoal()).toBe(137800)
    expect(txsToCsv(data.txs)).toContain('Salário')
  })
})
