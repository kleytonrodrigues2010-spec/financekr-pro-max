import { describe, expect, it } from 'vitest'
import { applyTxToAccounts, categoryTotals, monthTotals, parseMoney, potProgress, COFRINHO_2027_POTS, cofrinho2027Totals, txStatus, type Account, type Tx } from './lib'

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

import { DEC2026_DESPESAS_IDS, SEED_TXS_20261213, mergeSeedData } from './lib'
describe('comprovantes 13/12/2026', () => {
  it('lista dez/2026 soma 9.871,28 e saldo a pagar é 8.007,77 após Supersom e obra pagos', () => {
    const lista = SEED_TXS_20261213.filter((t) => DEC2026_DESPESAS_IDS.includes(t.id))
    expect(lista).toHaveLength(15)
    expect(lista.reduce((a, t) => a + t.amountCents, 0)).toBe(987128)
    expect(lista.filter((t) => !t.paid).reduce((a, t) => a + t.amountCents, 0)).toBe(800777)
    expect(lista.find((t) => t.id === 'seed-desp-supersom-4-9')).toMatchObject({ amountCents: 29000, date: '2026-12-13', paid: true })
    expect(lista.find((t) => t.id === 'seed-desp-evolucao-obra')).toMatchObject({ amountCents: 64000, date: '2026-12-13', paid: true })
  })
  it('marca Supersom e Evolução de Obra pagos no aparelho sem duplicar', () => {
    const antigos = SEED_TXS_20261213.map((t) => ['seed-desp-supersom-4-9', 'seed-desp-evolucao-obra'].includes(t.id) ? { ...t, paid: false } : t)
    const once = mergeSeedData({ accounts: [], txs: antigos, pots: [], seededComprovantes20261213: true, seededDiaria20261213: true, seededCofrinho2027: true })
    const twice = mergeSeedData(once)
    expect(twice.txs).toHaveLength(once.txs.length)
    expect(once.txs.filter((t) => t.id === 'seed-desp-supersom-4-9')).toHaveLength(1)
    expect(once.txs.filter((t) => t.id === 'seed-desp-evolucao-obra')).toHaveLength(1)
    expect(once.txs.find((t) => t.id === 'seed-desp-supersom-4-9')?.paid).toBe(true)
    expect(once.txs.find((t) => t.id === 'seed-desp-evolucao-obra')?.paid).toBe(true)
  })
  it('merge uma vez, sem duplicar Koin/César, com Pix empresa 3.200', () => {
    const once = mergeSeedData({ accounts: [], txs: [], pots: [] })
    const twice = mergeSeedData(once)
    expect(twice.txs).toHaveLength(once.txs.length)
    expect(once.txs.filter((t) => t.description.includes('César'))).toHaveLength(1)
    expect(once.txs.filter((t) => t.id === 'seed-pago-koin-pix')).toHaveLength(1)
    expect(once.txs.find((t) => t.id === 'seed-recebido-empresa-dez')?.amountCents).toBe(320000)
  })
})

describe('parseMoney milhar + Cofrinho 2027', () => {
  it('10.000 e 10,000 são dez mil, não dez', () => {
    expect(parseMoney('10.000')).toBe(1000000); expect(parseMoney('10,000')).toBe(1000000)
    expect(parseMoney('10.000,00')).toBe(1000000); expect(parseMoney('10000')).toBe(1000000)
    expect(parseMoney('10,50')).toBe(1050); expect(parseMoney('135.00')).toBe(13500)
    expect(parseMoney('1.234,56')).toBe(123456)
  })
  it('12 caixinhas jan100..dez1200 total 7.800 destino Mercado Pago', () => {
    expect(COFRINHO_2027_POTS).toHaveLength(12)
    expect(COFRINHO_2027_POTS[0].goalCents).toBe(10000)
    expect(COFRINHO_2027_POTS[11].goalCents).toBe(120000)
    expect(cofrinho2027Totals(COFRINHO_2027_POTS).goalCents).toBe(780000)
    expect(COFRINHO_2027_POTS.every(p=>p.destination==='Mercado Pago')).toBe(true)
    const once = mergeSeedData({ accounts: [], txs: [], pots: [] })
    expect(once.pots.filter(p=>p.id.startsWith('cofrinho-2027-'))).toHaveLength(12)
    expect(mergeSeedData(once).pots.filter(p=>p.id.startsWith('cofrinho-2027-'))).toHaveLength(12)
    expect(once.txs.some(t=>t.id==='seed-diaria-2026-12-13' && t.amountCents===13500)).toBe(true)
  })
})

import { parseWhatsAppMessage } from './lib'
describe('Lançar pelo WhatsApp', () => {
  it('entende @FinanceKRPRO gastei 23,50 no Uber', () => {
    const p = parseWhatsAppMessage('@FinanceKRPRO gastei 23,50 no Uber')
    expect(p).toMatchObject({ type: 'despesa', amountCents: 2350, category: 'Transporte' })
    expect(p?.description.toLowerCase()).toContain('uber')
  })
  it('receita e gasolina', () => {
    expect(parseWhatsAppMessage('@FinanceKRPRO recebi 135 de diária')).toMatchObject({ type: 'receita', amountCents: 13500, category: 'Trabalho' })
    expect(parseWhatsAppMessage('gastei 40 de gasolina')).toMatchObject({ type: 'despesa', amountCents: 4000, category: 'Moto' })
    expect(parseWhatsAppMessage('oi tudo bem')).toBeNull()
    expect(parseWhatsAppMessage('@KR gasolina 40')).toMatchObject({ type: 'despesa', amountCents: 4000, category: 'Moto', description: 'Gasolina' })
    expect(parseWhatsAppMessage('@KR uber 23,50')).toMatchObject({ type: 'despesa', amountCents: 2350, category: 'Transporte' })
  })
})
