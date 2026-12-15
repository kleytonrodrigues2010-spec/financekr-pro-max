// 🆓 Freelancer — aba geral de serviços por diária/projeto.
// Pedido do Kleyton em 15/12/2026: aba geral, sem destacar nenhum nome
// específico — só registrar o nome do serviço prestado, valores, datas
// e horários. Separado do salário/diária da empresa e da Diarista KR.
// Valor recebido vira receita uma única vez (categoria Trabalho
// Autônomo) e soma na barra do limite anual do autônomo.

export type FreelancerStatus = 'orcamento' | 'agendado' | 'concluido' | 'recebido' | 'cancelado'

export interface FreelancerJob {
  id: string
  /** Nome do serviço prestado, escrito por ele (livre, qualquer serviço). */
  service: string
  /** Quem chamou/contratou (opcional). */
  client?: string
  /** Data do serviço (YYYY-MM-DD). */
  date: string
  /** Horário de início e de término (HH:MM, opcionais). */
  startTime?: string
  endTime?: string
  /** Local do serviço, escrito por ele (só no aparelho). */
  place?: string
  /** Valor combinado (centavos). 0 = a combinar. */
  agreedCents: number
  status: FreelancerStatus
  /** Valor realmente recebido (centavos) e dia do recebimento. */
  receivedCents: number
  receivedDate?: string
  payMethod?: string
  /** Custos do serviço: transporte, material etc. (centavos). */
  costsCents: number
  notes?: string
  /** Receita criada no Financeiro ao marcar recebido (evita duplicar). */
  txId?: string
  createdAt: string
  completedAt?: string
}

export const FREELANCER_STATUS: [FreelancerStatus, string][] = [
  ['orcamento', '💬 Orçamento'],
  ['agendado', '📅 Agendado'],
  ['concluido', '✅ Concluído (a receber)'],
  ['recebido', '💰 Recebido'],
  ['cancelado', '🚫 Cancelado'],
]
export const freelancerStatusLabel = (s: FreelancerStatus) =>
  FREELANCER_STATUS.find(([id]) => id === s)?.[1] || s

const STATUSES: FreelancerStatus[] = ['orcamento', 'agendado', 'concluido', 'recebido', 'cancelado']
const cents = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : 0)
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const dateOk = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(str(v)) ? str(v) : '')
const timeOk = (v: unknown) => (/^\d{2}:\d{2}$/.test(str(v)) ? str(v) : undefined)

/** Completa registros antigos/importados sem apagar nada. */
export function normalizeFreelancer(raw: unknown): FreelancerJob[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((j) => j && typeof j === 'object').map((j) => {
    const r = j as Partial<FreelancerJob>
    return {
      id: str(r.id) || `freelancer-${Math.random().toString(36).slice(2, 10)}`,
      service: str(r.service),
      client: str(r.client) || undefined,
      date: dateOk(r.date),
      startTime: timeOk(r.startTime),
      endTime: timeOk(r.endTime),
      place: str(r.place) || undefined,
      agreedCents: cents(r.agreedCents),
      status: STATUSES.includes(r.status as FreelancerStatus) ? (r.status as FreelancerStatus) : 'agendado',
      receivedCents: cents(r.receivedCents),
      receivedDate: dateOk(r.receivedDate) || undefined,
      payMethod: str(r.payMethod) || undefined,
      costsCents: cents(r.costsCents),
      notes: str(r.notes) || undefined,
      txId: str(r.txId) || undefined,
      createdAt: str(r.createdAt) || new Date().toISOString(),
      completedAt: str(r.completedAt) || undefined,
    }
  })
}

/** Quanto ainda falta receber de um serviço (combinado − recebido). */
export const freelancerPendingCents = (j: FreelancerJob) =>
  j.status === 'cancelado' || j.status === 'recebido' ? 0 : Math.max(0, j.agreedCents - j.receivedCents)

/** Lucro do serviço: recebido − custos (transporte/material). */
export const freelancerProfitCents = (j: FreelancerJob) => j.receivedCents - j.costsCents

/** Duração em minutos entre início e término (vira o dia se passar da meia-noite). */
export function freelancerMinutes(j: Pick<FreelancerJob, 'startTime' | 'endTime'>): number {
  if (!j.startTime || !j.endTime) return 0
  const [sh, sm] = j.startTime.split(':').map(Number)
  const [eh, em] = j.endTime.split(':').map(Number)
  let mins = eh * 60 + em - (sh * 60 + sm)
  if (mins < 0) mins += 24 * 60
  return mins
}
export const freelancerHoursLabel = (j: Pick<FreelancerJob, 'startTime' | 'endTime'>) => {
  const mins = freelancerMinutes(j)
  if (!mins) return ''
  const h = Math.floor(mins / 60); const m = mins % 60
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`
}

export interface FreelancerTotals {
  agendados: number; concluidosAReceber: number; pendingCents: number
  receivedMonthCents: number; receivedYearCents: number; profitMonthCents: number
  costsMonthCents: number; jobsReceivedMonth: number; minutesMonth: number
}

/** Totais do mês/ano só com o que ele registrou — nada inventado. */
export function freelancerTotals(jobs: FreelancerJob[], month: string, year: number): FreelancerTotals {
  const receivedDateOf = (j: FreelancerJob) => j.receivedDate || j.date
  const received = jobs.filter((j) => j.status === 'recebido' && j.receivedCents > 0)
  const inMonth = received.filter((j) => receivedDateOf(j).slice(0, 7) === month)
  return {
    agendados: jobs.filter((j) => j.status === 'agendado' || j.status === 'orcamento').length,
    concluidosAReceber: jobs.filter((j) => j.status === 'concluido').length,
    pendingCents: jobs.reduce((s, j) => s + freelancerPendingCents(j), 0),
    receivedMonthCents: inMonth.reduce((s, j) => s + j.receivedCents, 0),
    receivedYearCents: received.filter((j) => receivedDateOf(j).slice(0, 4) === String(year))
      .reduce((s, j) => s + j.receivedCents, 0),
    profitMonthCents: inMonth.reduce((s, j) => s + freelancerProfitCents(j), 0),
    costsMonthCents: inMonth.reduce((s, j) => s + j.costsCents, 0),
    jobsReceivedMonth: inMonth.length,
    minutesMonth: inMonth.reduce((s, j) => s + freelancerMinutes(j), 0),
  }
}

/** Ordena: próximos agendados primeiro, depois concluídos, recebidos por último. */
export function sortFreelancer(jobs: FreelancerJob[]): FreelancerJob[] {
  const rank: Record<FreelancerStatus, number> = { agendado: 0, orcamento: 1, concluido: 2, recebido: 3, cancelado: 4 }
  return [...jobs].sort((a, b) => rank[a.status] - rank[b.status]
    || (a.date || '9999').localeCompare(b.date || '9999')
    || (a.startTime || '99:99').localeCompare(b.startTime || '99:99'))
}
