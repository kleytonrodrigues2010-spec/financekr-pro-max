import { describe, expect, it } from 'vitest'
import type { AppData } from './lib'
import { seedPlanning } from './planning2027'
import {
  bestPrice, challenge7Progress, emptyGestao, envelopesDoMes, monthlyReportHtml,
  previsaoSaldo, quitarDivida, radarVencimentos, resumoGasparzinho, shouldAutoBackup,
} from './gestao'

const data: AppData = {
  accounts: [{ id: 'a1', name: 'Nubank', kind: 'Nubank', balanceCents: 500000, color: '#000' }],
  pots: [{ id: 'p1', name: 'Reserva', emoji: '🐷', goalCents: 1000000, savedCents: 200000 }],
  txs: [
    { id: 't1', type: 'despesa', description: 'Enel', category: 'Moradia', amountCents: 17000, date: '2026-12-14', dueDate: '2026-12-14', paid: false, createdAt: '' },
    { id: 't2', type: 'despesa', description: 'Mercado', category: 'Mercado', amountCents: 30000, date: '2026-12-10', paid: true, createdAt: '' },
    { id: 't3', type: 'receita', description: 'Salário', category: 'Salário', amountCents: 320000, date: '2026-12-08', paid: true, createdAt: '' },
  ],
}
const planning = seedPlanning(null)
const today = '2026-12-13'

describe('10 ideias gestão financeira', () => {
  it('radar junta despesas e planejamento sem duplicar, ordenado', () => {
    const radar = radarVencimentos(data, planning, today, 30)
    expect(radar[0].dueDate <= radar[radar.length - 1].dueDate).toBe(true)
    expect(radar.some((r) => r.name === 'Enel' && r.status === 'urgente')).toBe(true)
    const keys = radar.map((r) => `${r.name}|${r.amountCents}|${r.dueDate}`)
    expect(new Set(keys).size).toBe(keys.length)
  })
  it('previsão de saldo usa saldo real menos a pagar do mês', () => {
    const p = previsaoSaldo(data, planning, today)
    expect(p.balance).toBe(500000)
    expect(p.projected).toBe(p.balance - p.aPagar + p.aReceber)
    expect(p.perDayCents).toBeGreaterThanOrEqual(0)
  })
  it('quitar dívida: menor primeiro e extra encurta o prazo', () => {
    const d = quitarDivida(planning, 50000)
    expect(d.totalRemaining).toBe(762095) // CLT 11×586,45 + César 3×200 + Shopee 3×190
    expect(d.first?.name).toBe('Shopee') // menor saldo: 3×190
    expect(d.monthsWithExtra).toBeLessThan(d.monthsNow)
  })
  it('envelopes comparam orçamento e gasto real', () => {
    const env = envelopesDoMes(data, { Mercado: 60000 }, '2026-12')
    const mercado = env.find((e) => e.category === 'Mercado')!
    expect(mercado.spentCents).toBe(30000)
    expect(mercado.leftCents).toBe(30000)
    expect(mercado.pct).toBe(50)
  })
  it('scanner de preços escolhe menor preço por unidade', () => {
    const best = bestPrice([
      { id: '1', product: 'Arroz', store: 'A', priceCents: 2500, qty: 5, unit: 'kg', date: today },
      { id: '2', product: 'Arroz', store: 'B', priceCents: 1200, qty: 1, unit: 'kg', date: today },
    ], 'arroz')
    expect(best?.store).toBe('A')
  })
  it('relatório mensal contém valores reais do mês', () => {
    const html = monthlyReportHtml(data, planning, '2026-12', today)
    expect(html).toContain('Relatório mensal')
    expect(html).toContain('Mercado')
    expect(html).toContain('window.print')
  })
  it('backup automático semanal e desafio 7 dias', () => {
    expect(shouldAutoBackup(emptyGestao, '2026-12-13T10:00:00')).toBe(true)
    expect(shouldAutoBackup({ ...emptyGestao, lastBackupAt: '2026-12-12T10:00:00' }, '2026-12-13T10:00:00')).toBe(false)
    expect(challenge7Progress({ ...emptyGestao, challenge7Days: [1, 2, 3] }).pct).toBe(43)
  })
  it('resumo do Gasparzinho cita números reais', () => {
    const r = resumoGasparzinho(data, planning, today)
    expect(r).toContain('Gasparzinho')
    expect(r).toContain('5.000')
    expect(r).toContain('Shopee')
  })
})
