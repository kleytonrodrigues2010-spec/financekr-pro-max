import { describe, expect, it } from 'vitest'
import {
  DIARISTA_REFERENCIA, diaristaPendingCents, diaristaProfitCents, diaristaRef,
  diaristaTotals, normalizeDiarista, sortDiarista, type DiaristaJob,
} from './diarista'

const job = (p: Partial<DiaristaJob>): DiaristaJob => ({
  id: 'j1', client: 'Maria', service: 'Faxina completa', date: '2026-12-20',
  agreedCents: 22000, status: 'agendado', receivedCents: 0, costsCents: 0,
  createdAt: '2026-12-15T00:00:00.000Z', ...p,
})

describe('🧹 modo diarista — trabalho autônomo', () => {
  it('tabela de referência é a que o Kleyton mandou (estimada SP)', () => {
    expect(diaristaRef('Faxina simples')).toMatchObject({ minCents: 15000, maxCents: 18000 })
    expect(diaristaRef('Faxina completa')).toMatchObject({ minCents: 20000, maxCents: 25000 })
    expect(diaristaRef('Faxina pesada')).toMatchObject({ minCents: 28000, maxCents: 35000 })
    expect(diaristaRef('Limpeza comercial')).toMatchObject({ minCents: 20000, maxCents: 35000 })
    expect(diaristaRef('Pós-obra')?.note).toBe('A partir de R$ 350')
    expect(DIARISTA_REFERENCIA).toHaveLength(7)
  })

  it('pendente = combinado − recebido; recebido/cancelado não deve nada', () => {
    expect(diaristaPendingCents(job({ status: 'concluido', receivedCents: 10000 }))).toBe(12000)
    expect(diaristaPendingCents(job({ status: 'recebido', receivedCents: 22000 }))).toBe(0)
    expect(diaristaPendingCents(job({ status: 'cancelado' }))).toBe(0)
    expect(diaristaPendingCents(job({ agreedCents: 0 }))).toBe(0) // a combinar
  })

  it('lucro da diária desconta transporte/produtos', () => {
    expect(diaristaProfitCents(job({ receivedCents: 22000, costsCents: 3500 }))).toBe(18500)
  })

  it('totais separam agendado, a receber e recebido do mês/ano', () => {
    const jobs = [
      job({ id: 'a', status: 'agendado', agreedCents: 20000 }),
      job({ id: 'b', status: 'concluido', agreedCents: 25000, date: '2026-12-18' }),
      job({ id: 'c', status: 'recebido', agreedCents: 22000, receivedCents: 22000, receivedDate: '2026-12-10', costsCents: 2000 }),
      job({ id: 'd', status: 'recebido', agreedCents: 18000, receivedCents: 18000, receivedDate: '2026-11-05' }),
      job({ id: 'e', status: 'cancelado', agreedCents: 99900 }),
    ]
    const t = diaristaTotals(jobs, '2026-12', 2026)
    expect(t.agendados).toBe(1)
    expect(t.concluidosAReceber).toBe(1)
    expect(t.pendingCents).toBe(45000)
    expect(t.receivedMonthCents).toBe(22000)
    expect(t.receivedYearCents).toBe(40000)
    expect(t.profitMonthCents).toBe(20000)
    expect(t.jobsReceivedMonth).toBe(1)
  })

  it('normalize completa registro antigo sem apagar e rejeita lixo', () => {
    const list = normalizeDiarista([
      { id: 'x', client: 'João', date: '2026-12-21', agreedCents: 20000, status: 'agendado' },
      { client: 'Sem id', status: 'inventado', agreedCents: -5, date: '21/12' },
      null, 'lixo',
    ])
    expect(list).toHaveLength(2)
    expect(list[0]).toMatchObject({ client: 'João', agreedCents: 20000, receivedCents: 0 })
    expect(list[1].status).toBe('agendado')
    expect(list[1].agreedCents).toBe(0)
    expect(list[1].date).toBe('')
    expect(normalizeDiarista(undefined)).toEqual([])
  })

  it('ordenação: agendado primeiro, recebido por último', () => {
    const sorted = sortDiarista([
      job({ id: 'r', status: 'recebido', date: '2026-12-01' }),
      job({ id: 'a2', status: 'agendado', date: '2026-12-25' }),
      job({ id: 'a1', status: 'agendado', date: '2026-12-20' }),
      job({ id: 'c', status: 'concluido', date: '2026-12-10' }),
    ])
    expect(sorted.map((j) => j.id)).toEqual(['a1', 'a2', 'c', 'r'])
  })
})
