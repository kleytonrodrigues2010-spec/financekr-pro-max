import { describe, expect, it } from 'vitest'
import type { Tx } from './lib'
import { emptyMaster, type MasterData } from './master'
import {
  FISCAL_NEWS_URL, emptyFiscal, fiscalAlertBand, fiscalStatus, fiscalYearTotal,
  nanoLimitCents, parseFiscalNews,
} from './fiscal'

const tx = (p: Partial<Tx>): Tx => ({
  id: Math.random().toString(36), type: 'receita', description: 'x', category: 'Vendas',
  amountCents: 10000, date: '2027-03-10', paid: true, createdAt: '2027-03-10T00:00:00Z', ...p,
})
const master = (p: Partial<MasterData>): MasterData => ({ ...emptyMaster, ...p })

describe('🌡️ limite anual do autônomo', () => {
  it('limites oficiais: 2026 R$ 40,5 mil e 2027 R$ 55 mil', () => {
    expect(nanoLimitCents(2026)).toBe(4050000)
    expect(nanoLimitCents(2027)).toBe(5500000)
  })

  it('salário/diária da empresa NÃO contam; comissão e venda contam', () => {
    const txs = [
      tx({ category: 'Salário', amountCents: 4160000, date: '2027-01-10' }),
      tx({ category: 'Trabalho', description: 'Diária de domingo — Ultragaz', amountCents: 13500 }),
      tx({ category: 'Vendas', description: 'Comissão Shopee', amountCents: 5000 }),
    ]
    const t = fiscalYearTotal(txs, master({}), emptyFiscal, 2027)
    expect(t.totalCents).toBe(5000)
    expect(t.vendasCents).toBe(5000)
  })

  it('comissão do Achadinhos soma e não duplica com lançamento igual', () => {
    const m = master({ achadinhos: [{ id: 'a1', title: 'Shopee', amountCents: 1234, date: '2027-03-10', extra: '', status: 'recebido' }] })
    const t = fiscalYearTotal([tx({ amountCents: 1234 })], m, emptyFiscal, 2027)
    expect(t.commissionsCents).toBe(1234)
    expect(t.vendasCents).toBe(0)
    expect(t.totalCents).toBe(1234)
  })

  it('entrega por conta própria conta só 25% do bruto', () => {
    const m = master({ deliveryRuns: [{ id: 'r1', platform: 'iFood', date: '2027-05-01', kmPickup: 2, kmDelivery: 8, grossCents: 30000, tipCents: 5000, bonusCents: 5000, repasseCents: 0, minutes: 120, notes: '' }] })
    const t = fiscalYearTotal([], m, emptyFiscal, 2027)
    expect(t.deliveryGrossCents).toBe(40000)
    expect(t.deliveryCountedCents).toBe(10000)
    expect(t.totalCents).toBe(10000)
  })

  it('diária de limpeza recebida conta no limite, sem duplicar a receita', () => {
    const m = master({ diarista: [
      { id: 'd1', client: 'Maria', service: 'Faxina completa', date: '2027-04-10', agreedCents: 22000, status: 'recebido', receivedCents: 22000, receivedDate: '2027-04-10', costsCents: 2000, txId: 'tx-d1', createdAt: '2027-04-01T00:00:00Z' },
      { id: 'd2', client: 'João', service: 'Faxina simples', date: '2027-04-12', agreedCents: 18000, status: 'agendado', receivedCents: 0, costsCents: 0, createdAt: '2027-04-01T00:00:00Z' },
    ] })
    const receita = tx({ id: 'tx-d1', category: 'Trabalho Autônomo', amountCents: 22000, date: '2027-04-10' })
    const t = fiscalYearTotal([receita], m, emptyFiscal, 2027)
    expect(t.diaristaCents).toBe(22000)
    expect(t.diaristaCount).toBe(1)
    expect(t.totalCents).toBe(22000) // uma vez só, agendada não conta
  })

  it('outro ano não entra e ajuste manual soma', () => {
    const state = { ...emptyFiscal, manualByYear: { '2027': 70000 } }
    const t = fiscalYearTotal([tx({ date: '2026-12-01' })], master({}), state, 2027)
    expect(t.totalCents).toBe(70000)
  })

  it('termômetro: 🥶 longe, 🥵 perto, 🔥 99%, 🚨 passou', () => {
    expect(fiscalStatus(0, 2027).emoji).toBe('🥶')
    expect(fiscalStatus(1500000, 2027).zone).toBe('morno')
    expect(fiscalStatus(3000000, 2027).zone).toBe('quente')
    expect(fiscalStatus(4700000, 2027).emoji).toBe('🥵')
    expect(fiscalStatus(5450000, 2027).emoji).toBe('🔥')
    expect(fiscalStatus(5500000, 2027).zone).toBe('passou')
    expect(fiscalStatus(6000000, 2027).remainingCents).toBe(0)
  })

  it('faixas de alerta 50/80/90/99/100', () => {
    expect(fiscalAlertBand(10)).toBe(0)
    expect(fiscalAlertBand(55)).toBe(50)
    expect(fiscalAlertBand(85)).toBe(80)
    expect(fiscalAlertBand(95)).toBe(90)
    expect(fiscalAlertBand(99.2)).toBe(99)
    expect(fiscalAlertBand(101)).toBe(100)
  })

  it('limite editável vence o oficial', () => {
    const state = { ...emptyFiscal, limitByYear: { '2027': 6000000 } }
    expect(fiscalStatus(3000000, 2027, state).pct).toBe(50)
  })

  it('notícias: URL pública sem chave e parse com dedupe', () => {
    expect(FISCAL_NEWS_URL).toContain('api.gdeltproject.org')
    const items = parseFiscalNews({ articles: [
      { title: 'CNPJ técnico em 2027', url: 'https://exemplo.com/a', domain: 'exemplo.com', seendate: '20261213T120000Z' },
      { title: 'repetida', url: 'https://exemplo.com/a', domain: 'exemplo.com', seendate: '20261213T120000Z' },
      { title: '', url: 'https://exemplo.com/b' },
      { title: 'sem link válido', url: 'javascript:alert(1)' },
    ] })
    expect(items).toHaveLength(1)
    expect(items[0].date).toBe('13/12/2026')
    expect(parseFiscalNews(null)).toEqual([])
  })
})
