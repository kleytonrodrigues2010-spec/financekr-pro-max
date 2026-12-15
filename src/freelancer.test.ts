import { describe, expect, it } from 'vitest'
import {
  freelancerHoursLabel, freelancerMinutes, freelancerPendingCents, freelancerProfitCents,
  freelancerTotals, normalizeFreelancer, sortFreelancer, type FreelancerJob,
} from './freelancer'
import { emptyMaster, normalizeMaster } from './master'
import { fiscalYearTotal, emptyFiscal } from './fiscal'

const job = (p: Partial<FreelancerJob>): FreelancerJob => ({
  id: 'f1', service: 'Garçom em buffet', date: '2026-12-20', startTime: '18:00', endTime: '23:30',
  agreedCents: 15000, status: 'agendado', receivedCents: 0, costsCents: 0,
  createdAt: '2026-12-15T00:00:00.000Z', ...p,
})

describe('freelancer geral', () => {
  it('nome do serviço é livre, sem nome específico fixo', () => {
    const [j] = normalizeFreelancer([{ service: 'Ajudante de estoque', date: '2026-12-21' }])
    expect(j.service).toBe('Ajudante de estoque')
    expect(j.status).toBe('agendado')
  })

  it('normalize completa registros quebrados sem apagar', () => {
    expect(normalizeFreelancer(undefined)).toEqual([])
    expect(normalizeFreelancer('x')).toEqual([])
    const [j] = normalizeFreelancer([{ service: 'X', date: '20/12/2026', startTime: '9h', agreedCents: -5, status: 'zzz' }])
    expect(j.date).toBe('')
    expect(j.startTime).toBeUndefined()
    expect(j.agreedCents).toBe(0)
    expect(j.status).toBe('agendado')
  })

  it('duração pelos horários, inclusive virando a meia-noite', () => {
    expect(freelancerMinutes(job({}))).toBe(330)
    expect(freelancerHoursLabel(job({}))).toBe('5h30')
    expect(freelancerMinutes(job({ startTime: '22:00', endTime: '02:00' }))).toBe(240)
    expect(freelancerHoursLabel(job({ startTime: undefined, endTime: undefined }))).toBe('')
  })

  it('pendente e lucro', () => {
    expect(freelancerPendingCents(job({ status: 'concluido' }))).toBe(15000)
    expect(freelancerPendingCents(job({ status: 'recebido', receivedCents: 15000 }))).toBe(0)
    expect(freelancerPendingCents(job({ status: 'cancelado' }))).toBe(0)
    expect(freelancerProfitCents(job({ receivedCents: 15000, costsCents: 2000 }))).toBe(13000)
  })

  it('totais do mês/ano só com registrados', () => {
    const jobs = [
      job({ id: 'a', status: 'recebido', receivedCents: 15000, receivedDate: '2026-12-20', costsCents: 1000 }),
      job({ id: 'b', status: 'recebido', receivedCents: 20000, receivedDate: '2026-11-10', date: '2026-11-10' }),
      job({ id: 'c', status: 'concluido', agreedCents: 18000 }),
      job({ id: 'd', status: 'agendado', agreedCents: 12000 }),
    ]
    const t = freelancerTotals(jobs, '2026-12', 2026)
    expect(t.receivedMonthCents).toBe(15000)
    expect(t.receivedYearCents).toBe(35000)
    expect(t.profitMonthCents).toBe(14000)
    expect(t.pendingCents).toBe(30000)
    expect(t.minutesMonth).toBe(330)
    expect(t.agendados).toBe(1)
    expect(t.concluidosAReceber).toBe(1)
  })

  it('ordenação: agendado, concluído, recebido', () => {
    const sorted = sortFreelancer([
      job({ id: 'r', status: 'recebido' }), job({ id: 'c', status: 'concluido' }), job({ id: 'a', status: 'agendado' }),
    ])
    expect(sorted.map((j) => j.id)).toEqual(['a', 'c', 'r'])
  })

  it('master antigo sem freelancer ganha lista vazia e preserva a diarista', () => {
    const m = normalizeMaster({ ...emptyMaster, freelancer: undefined as never })
    expect(m.freelancer).toEqual([])
    expect(Array.isArray(m.diarista)).toBe(true)
  })

  it('recebido soma no limite anual sem duplicar com a receita', () => {
    const master = {
      ...emptyMaster,
      freelancer: [job({ status: 'recebido', receivedCents: 15000, receivedDate: '2026-12-20', txId: 'tx1' })],
    }
    const txs = [{ id: 'tx1', type: 'receita' as const, description: '🆓 Freelancer', category: 'Trabalho Autônomo', amountCents: 15000, date: '2026-12-20', paid: true, createdAt: '' }]
    const t = fiscalYearTotal(txs, master, emptyFiscal, 2026)
    expect(t.freelancerCents).toBe(15000)
    expect(t.freelancerCount).toBe(1)
    expect(t.totalCents).toBe(15000)
  })
})
