// 🧹 Trabalho autônomo — Diarista KR (KR Limpeza & Organização)
// Pedido do Kleyton em 15/12/2026: se um dia for chamado para uma diária
// de limpeza, registrar nome da pessoa, valores (mais ou menos), dia
// marcado, conclusão do serviço e valor recebido — separado do salário
// e da diária da empresa. Valor recebido vira receita uma única vez e
// soma na barra do limite anual do autônomo.

export type DiaristaStatus = 'orcamento' | 'agendado' | 'concluido' | 'recebido' | 'cancelado'

export interface DiaristaJob {
  id: string
  /** Nome da pessoa/cliente da limpeza. */
  client: string
  service: string
  /** Dia marcado (YYYY-MM-DD) e hora combinada (HH:MM, opcional). */
  date: string
  time?: string
  /** Bairro/cidade ou endereço escrito por ele (só no aparelho). */
  place?: string
  /** Valor combinado, mais ou menos (centavos). 0 = a combinar. */
  agreedCents: number
  status: DiaristaStatus
  /** Valor realmente recebido (centavos) e dia do recebimento. */
  receivedCents: number
  receivedDate?: string
  payMethod?: string
  /** Custos da diária: transporte, produtos etc. (centavos). */
  costsCents: number
  notes?: string
  /** Receita criada no Financeiro ao marcar recebido (evita duplicar). */
  txId?: string
  createdAt: string
  completedAt?: string
}

export const DIARISTA_STATUS: [DiaristaStatus, string][] = [
  ['orcamento', '💬 Orçamento'],
  ['agendado', '📅 Agendado'],
  ['concluido', '✅ Concluído (a receber)'],
  ['recebido', '💰 Recebido'],
  ['cancelado', '🚫 Cancelado'],
]
export const diaristaStatusLabel = (s: DiaristaStatus) =>
  DIARISTA_STATUS.find(([id]) => id === s)?.[1] || s

/** Tabela de referência que o Kleyton mandou em 15/12/2026.
 *  É referência inicial estimada para São Paulo, sem pesquisa de preços
 *  atualizada — na arte e na negociação continua "valor a combinar". */
export interface DiaristaRef { service: string; minCents: number; maxCents: number; note: string }
export const DIARISTA_REFERENCIA: DiaristaRef[] = [
  { service: 'Faxina simples', minCents: 15000, maxCents: 18000, note: 'R$ 150 a R$ 180' },
  { service: 'Faxina completa', minCents: 20000, maxCents: 25000, note: 'R$ 200 a R$ 250' },
  { service: 'Faxina pesada', minCents: 28000, maxCents: 35000, note: 'R$ 280 a R$ 350' },
  { service: 'Limpeza comercial', minCents: 20000, maxCents: 35000, note: 'R$ 200 a R$ 350' },
  { service: 'Pós-obra', minCents: 35000, maxCents: 0, note: 'A partir de R$ 350' },
  { service: 'Limpeza residencial', minCents: 0, maxCents: 0, note: 'Valor a combinar' },
  { service: 'Organização de ambientes', minCents: 0, maxCents: 0, note: 'Valor a combinar' },
]
export const DIARISTA_SERVICOS = DIARISTA_REFERENCIA.map((r) => r.service)
export const diaristaRef = (service: string) => DIARISTA_REFERENCIA.find((r) => r.service === service)

const STATUSES: DiaristaStatus[] = ['orcamento', 'agendado', 'concluido', 'recebido', 'cancelado']
const cents = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : 0)
const str = (v: unknown) => (typeof v === 'string' ? v : '')

/** Completa registros antigos/importados sem apagar nada. */
export function normalizeDiarista(raw: unknown): DiaristaJob[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((j) => j && typeof j === 'object').map((j) => {
    const r = j as Partial<DiaristaJob>
    return {
      id: str(r.id) || `diarista-${Math.random().toString(36).slice(2, 10)}`,
      client: str(r.client),
      service: str(r.service) || 'Faxina completa',
      date: /^\d{4}-\d{2}-\d{2}$/.test(str(r.date)) ? str(r.date) : '',
      time: str(r.time) || undefined,
      place: str(r.place) || undefined,
      agreedCents: cents(r.agreedCents),
      status: STATUSES.includes(r.status as DiaristaStatus) ? (r.status as DiaristaStatus) : 'agendado',
      receivedCents: cents(r.receivedCents),
      receivedDate: /^\d{4}-\d{2}-\d{2}$/.test(str(r.receivedDate)) ? str(r.receivedDate) : undefined,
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
export const diaristaPendingCents = (j: DiaristaJob) =>
  j.status === 'cancelado' || j.status === 'recebido' ? 0 : Math.max(0, j.agreedCents - j.receivedCents)

/** Lucro da diária: recebido − custos (transporte/produtos). */
export const diaristaProfitCents = (j: DiaristaJob) => j.receivedCents - j.costsCents

export interface DiaristaTotals {
  agendados: number; concluidosAReceber: number; pendingCents: number
  receivedMonthCents: number; receivedYearCents: number; profitMonthCents: number
  costsMonthCents: number; jobsReceivedMonth: number
}

/** Totais do mês/ano só com o que ele registrou — nada inventado. */
export function diaristaTotals(jobs: DiaristaJob[], month: string, year: number): DiaristaTotals {
  const receivedDateOf = (j: DiaristaJob) => j.receivedDate || j.date
  const received = jobs.filter((j) => j.status === 'recebido' && j.receivedCents > 0)
  const inMonth = received.filter((j) => receivedDateOf(j).slice(0, 7) === month)
  return {
    agendados: jobs.filter((j) => j.status === 'agendado' || j.status === 'orcamento').length,
    concluidosAReceber: jobs.filter((j) => j.status === 'concluido').length,
    pendingCents: jobs.reduce((s, j) => s + diaristaPendingCents(j), 0),
    receivedMonthCents: inMonth.reduce((s, j) => s + j.receivedCents, 0),
    receivedYearCents: received.filter((j) => receivedDateOf(j).slice(0, 4) === String(year))
      .reduce((s, j) => s + j.receivedCents, 0),
    profitMonthCents: inMonth.reduce((s, j) => s + diaristaProfitCents(j), 0),
    costsMonthCents: inMonth.reduce((s, j) => s + j.costsCents, 0),
    jobsReceivedMonth: inMonth.length,
  }
}

/** Ordena: próximos agendados primeiro, depois concluídos, recebidos por último. */
export function sortDiarista(jobs: DiaristaJob[]): DiaristaJob[] {
  const rank: Record<DiaristaStatus, number> = { agendado: 0, orcamento: 1, concluido: 2, recebido: 3, cancelado: 4 }
  return [...jobs].sort((a, b) => rank[a.status] - rank[b.status] || (a.date || '9999').localeCompare(b.date || '9999'))
}
