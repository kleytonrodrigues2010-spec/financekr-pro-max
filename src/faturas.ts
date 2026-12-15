// 💳 Previsão de faturas (importação privada — valores reais NUNCA vão no código)
// O Kleyton cola/escolhe o arquivo privado que a Pipa manda; fica só no
// aparelho (master.taskline.invoiceForecast → backup JSON/nuvem dele).
export interface InvoiceForecastEntry {
  card: string
  /** Mês da fatura YYYY-MM */
  month: string
  dueDate: string
  cents: number
  status: 'paga' | 'aberta' | 'previsao'
  note?: string
  items?: string[]
}

const isMonth = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s)
const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)

export function normalizeInvoiceForecast(raw: unknown): InvoiceForecastEntry[] {
  if (!Array.isArray(raw)) return []
  const out: InvoiceForecastEntry[] = []
  for (const r of raw as Partial<InvoiceForecastEntry>[]) {
    if (!r || typeof r.card !== 'string' || !r.card.trim() || !isMonth(r.month)) continue
    if (typeof r.cents !== 'number' || !Number.isFinite(r.cents) || r.cents < 0) continue
    out.push({
      card: r.card.trim(),
      month: r.month,
      dueDate: isDate(r.dueDate) ? r.dueDate : `${r.month}-01`,
      cents: Math.round(r.cents),
      status: r.status === 'paga' || r.status === 'aberta' ? r.status : 'previsao',
      note: typeof r.note === 'string' ? r.note : undefined,
      items: Array.isArray(r.items) ? r.items.filter((i) => typeof i === 'string') : undefined,
    })
  }
  return out.sort((a, b) => a.card.localeCompare(b.card) || a.month.localeCompare(b.month))
}

/** Aceita o código privado {app:'financekr-faturas-import', faturas:[…]} ou a lista direta. */
export function parseInvoiceForecastImport(text: string): InvoiceForecastEntry[] | null {
  try {
    const parsed = JSON.parse(text) as { app?: string; faturas?: unknown } | unknown[]
    const list = Array.isArray(parsed) ? parsed
      : parsed && parsed.app === 'financekr-faturas-import' ? parsed.faturas : null
    if (!list) return null
    const entries = normalizeInvoiceForecast(list)
    return entries.length ? entries : null
  } catch { return null }
}

export interface InvoiceForecastGroup {
  card: string
  entries: InvoiceForecastEntry[]
  totalCents: number
}
export function groupInvoiceForecast(entries: InvoiceForecastEntry[]): InvoiceForecastGroup[] {
  const map = new Map<string, InvoiceForecastEntry[]>()
  for (const e of entries) map.set(e.card, [...(map.get(e.card) || []), e])
  return [...map.entries()].map(([card, list]) => ({
    card,
    entries: [...list].sort((a, b) => a.month.localeCompare(b.month)),
    totalCents: list.reduce((a, e) => a + e.cents, 0),
  })).sort((a, b) => a.card.localeCompare(b.card))
}

/** Total somando todos os cartões, mês a mês. */
export function invoiceForecastByMonth(entries: InvoiceForecastEntry[]) {
  const map = new Map<string, number>()
  for (const e of entries) map.set(e.month, (map.get(e.month) || 0) + e.cents)
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([month, cents]) => ({ month, cents }))
}

export const MONTH_NAMES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const monthLabelKR = (month: string) =>
  `${MONTH_NAMES[Number(month.slice(5, 7)) - 1]}/${month.slice(0, 4)}`
