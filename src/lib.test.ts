import { describe, expect, it } from 'vitest'
import { applyTxToAccounts, categoryTotals, monthTotals, parseMoney, potProgress, txStatus, type Account, type Tx } from './lib'

const tx = (p: Partial<Tx>): Tx => ({ id: '1', type: 'despesa', description: 'x', category: 'Mercado', amountCents: 1000, date: '2026-12-10', paid: true, createdAt: '', ...p })

describe('parseMoney', () => {
  it('lê formato brasileiro', () => { expect(parseMoney('1.234,56')).toBe(123456); expect(parseMoney('23,50')).toBe(2350) })
})
describe('txStatus', () => {
  it('pago verde, vencido vermelho, a vencer laranja', () => {
    expect(txStatus(tx({ paid: true }), '2026-12-12')).toBe('pago')
    expect(txStatus(tx({ paid: false, dueDate: '2026-12-01' }), '2026-12-12')).toBe('vencido')
    expect(txStatus(tx({ paid: false, dueDate: '2026-12-20' }), '2026-12-12')).toBe('a_vencer')
  })
})
describe('monthTotals', () => {
  it('transferência não conta como receita nem despesa', () => {
    const txs = [tx({ type: 'receita', amountCents: 500000 }), tx({ amountCents: 100000 }), tx({ type: 'transferencia', amountCents: 999999 }), tx({ amountCents: 50000, paid: false })]
    const t = monthTotals(txs, '2026-12')
    expect(t.receitas).toBe(500000); expect(t.despesas).toBe(150000); expect(t.aPagar).toBe(50000); expect(t.saldoMes).toBe(350000)
  })
})
describe('applyTxToAccounts', () => {
  const acc: Account[] = [{ id: 'a', name: 'Caixa', kind: 'Caixa Poupança', balanceCents: 10000, color: '#000' }, { id: 'b', name: 'Nubank', kind: 'Nubank', balanceCents: 0, color: '#000' }]
  it('despesa paga baixa da conta; não paga não baixa', () => {
    expect(applyTxToAccounts(acc, tx({ accountId: 'a', amountCents: 3000 }), 1)[0].balanceCents).toBe(7000)
    expect(applyTxToAccounts(acc, tx({ accountId: 'a', amountCents: 3000, paid: false }), 1)[0].balanceCents).toBe(10000)
  })
  it('transferência move entre contas sem criar dinheiro', () => {
    const r = applyTxToAccounts(acc, tx({ type: 'transferencia', accountId: 'a', toAccountId: 'b', amountCents: 4000 }), 1)
    expect(r[0].balanceCents + r[1].balanceCents).toBe(10000)
  })
})
describe('categorias e caixinhas', () => {
  it('soma por categoria e progresso', () => {
    expect(categoryTotals([tx({}), tx({ amountCents: 500 })], '2026-12')[0].cents).toBe(1500)
    expect(potProgress({ id: 'p', name: 'Reserva', emoji: '👻', goalCents: 1000000, savedCents: 250000 })).toBe(25)
  })
})
