// Apartamento — INCC/TR online (BCB SGS) + fluxo da construtora + cenários.
// Privacidade: o código público NÃO traz número completo de contrato nem o
// fluxo detalhado do usuário. Esses dados entram por importação privada
// (colar código/arquivo) ou edição manual e ficam só no aparelho/backup.
export interface ApartamentoFluxo {
  empreendimentoNome: string
  construtora: string
  contratoConstrutoraMascarado: string
  contratoCaixaMascarado: string
  dataBaseContrato: string
  reajuste: string
  totalNominalCents: number
  pagoRecebidoCents: number
  pagoNominalCents: number
  saldoBaseCents: number
  saldoNominalCents: number
  basePosicao: string // posição já corrigida (ex.: out/2026)
  mensalQtd: number; mensalNominalCents: number; mensalBaseCents: number
  mensalInicio: string; mensalFim: string
  anualQtd: number; anualNominalCents: number; anualBaseCents: number
  anualDatas: string[]
  posQtd: number; posNominalCents: number; posBaseCents: number
  posInicio: string; posFim: string
  caixaLiberadoTerrenoCents: number
  caixaAssinatura: string
  obraProgressoPct: number; obraProgressoData: string
  cenariosPct: number[] // INCC % a.a. de cada cenário
  fonte: string
}

export const emptyApartamentoFluxo: ApartamentoFluxo = {
  empreendimentoNome: '', construtora: '',
  contratoConstrutoraMascarado: '', contratoCaixaMascarado: '',
  dataBaseContrato: '', reajuste: 'Mensal (INCC)',
  totalNominalCents: 0, pagoRecebidoCents: 0, pagoNominalCents: 0,
  saldoBaseCents: 0, saldoNominalCents: 0, basePosicao: '',
  mensalQtd: 0, mensalNominalCents: 0, mensalBaseCents: 0, mensalInicio: '', mensalFim: '',
  anualQtd: 0, anualNominalCents: 0, anualBaseCents: 0, anualDatas: [],
  posQtd: 0, posNominalCents: 0, posBaseCents: 0, posInicio: '', posFim: '',
  caixaLiberadoTerrenoCents: 0, caixaAssinatura: '',
  obraProgressoPct: 0, obraProgressoData: '',
  cenariosPct: [5.5, 6.77, 8],
  fonte: '',
}

export const normalizeApartamentoFluxo = (raw?: Partial<ApartamentoFluxo> | null): ApartamentoFluxo => ({
  ...emptyApartamentoFluxo,
  ...(raw || {}),
  anualDatas: Array.isArray(raw?.anualDatas) ? raw.anualDatas.filter((d) => typeof d === 'string') : [],
  cenariosPct: Array.isArray(raw?.cenariosPct) && raw.cenariosPct.length
    ? raw.cenariosPct.map((n) => Number(n) || 0) : [...emptyApartamentoFluxo.cenariosPct],
})

// ── Índices oficiais online (Banco Central, SGS) ─────────────────────────────
// INCC é calculado pela FGV; o BCB republica as séries mensais no SGS.
// 7456 = INCC-M mensal (%) · 192 = INCC-DI mensal (%) · 7811 = TR mensal (%)
// 226 = TR diária do período (% no período de ~1 mês) · 432 = Selic (% a.a.)
export const BCB_SERIES = {
  inccM: 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.7456/dados/ultimos/13?formato=json',
  inccDi: 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.192/dados/ultimos/13?formato=json',
  trMensal: 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.7811/dados/ultimos/13?formato=json',
  trDiaria: 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.226/dados/ultimos/1?formato=json',
  selic: 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json',
} as const

export interface IndiceMensal { ultimoPct: number; ultimoMesBR: string; acumulado12Pct: number }
export interface IndicesOnline {
  inccM: IndiceMensal | null
  inccDi: IndiceMensal | null
  tr: IndiceMensal | null
  trPeriodo: { pct: number; inicioBR: string; fimBR: string } | null
  selicPct: number | null
  buscadoEm: string
}

const num = (v: unknown) => parseFloat(String(v ?? '').replace(',', '.'))
const rows = (json: unknown): Record<string, unknown>[] =>
  Array.isArray(json) ? json.filter((r): r is Record<string, unknown> => Boolean(r) && typeof r === 'object') : []

/** Acumula variações mensais (%) com juros compostos: Π(1+i) − 1. */
export const acumularPct = (vals: number[]): number =>
  (vals.reduce((acc, v) => acc * (1 + v / 100), 1) - 1) * 100

/** Lê série mensal do BCB ([{data:'01/11/2026',valor:'0.30'}]) → último mês + 12 meses. */
export function parseSerieMensal(json: unknown): IndiceMensal | null {
  const list = rows(json)
    .map((r) => ({ data: String(r.data ?? ''), valor: num(r.valor) }))
    .filter((r) => r.data && Number.isFinite(r.valor))
  if (!list.length) return null
  const last = list[list.length - 1]
  const ult12 = list.slice(-12).map((r) => r.valor)
  return { ultimoPct: last.valor, ultimoMesBR: last.data, acumulado12Pct: acumularPct(ult12) }
}

export function parseTrPeriodo(json: unknown): IndicesOnline['trPeriodo'] {
  const r = rows(json)[0]
  if (!r) return null
  const pct = num(r.valor)
  if (!Number.isFinite(pct)) return null
  return { pct, inicioBR: String(r.data ?? ''), fimBR: String(r.dataFim ?? '') }
}

export function parseSelic(json: unknown): number | null {
  const r = rows(json)[0]
  const pct = r ? num(r.valor) : NaN
  return Number.isFinite(pct) && pct > 0 ? pct : null
}

// ── Cenários de correção do fluxo da construtora ─────────────────────────────
const monthIndex = (iso: string): number | null => {
  const m = /^(\d{4})-(\d{2})/.exec(iso || '')
  return m ? Number(m[1]) * 12 + Number(m[2]) : null
}
const addMonthsISO = (iso: string, n: number): string => {
  const [y, mo, d] = iso.split('-').map(Number)
  const total = y * 12 + (mo - 1) + n
  const yy = Math.floor(total / 12); const mm = (total % 12) + 1
  return `${yy}-${String(mm).padStart(2, '0')}-${String(d || 1).padStart(2, '0')}`
}

export interface ParcelaFluxo { tipo: 'mensal' | 'anual' | 'pos'; data: string; mesesDaBase: number; baseCents: number }

/** Monta as parcelas restantes a partir do fluxo importado/editado. */
export function parcelasDoFluxo(f: ApartamentoFluxo): ParcelaFluxo[] {
  const base = monthIndex(f.basePosicao)
  if (base === null) return []
  const out: ParcelaFluxo[] = []
  const push = (tipo: ParcelaFluxo['tipo'], data: string, baseCents: number) => {
    const idx = monthIndex(data)
    if (idx !== null && baseCents > 0) out.push({ tipo, data, mesesDaBase: Math.max(0, idx - base), baseCents })
  }
  for (let i = 0; i < f.mensalQtd && f.mensalInicio; i++) push('mensal', addMonthsISO(f.mensalInicio, i), f.mensalBaseCents)
  const anuais = f.anualDatas.length ? f.anualDatas : []
  anuais.slice(0, f.anualQtd || anuais.length).forEach((d) => push('anual', d, f.anualBaseCents))
  for (let i = 0; i < f.posQtd && f.posInicio; i++) push('pos', addMonthsISO(f.posInicio, i), f.posBaseCents)
  return out.sort((a, b) => a.data.localeCompare(b.data))
}

export interface CenarioResultado {
  taxaAnualPct: number
  mensalEquivalentePct: number
  totalObraCents: number // mensais + anuais até o fim da obra
  totalComPosCents: number // + pós-chave
  extraObraCents: number // a mais que a base já corrigida (só obra)
  extraTotalCents: number // a mais que a base (com pós-chave)
  anuais: { data: string; cents: number }[]
  ultimaMensal: { data: string; cents: number } | null
  primeiraPos: { data: string; cents: number } | null
  ultimaPos: { data: string; cents: number } | null
}

/**
 * Corrige cada parcela: V = Vbase × (1 + i_m)^m, com i_m = (1+i_aa)^(1/12) − 1
 * e m = meses entre a posição-base e o vencimento. Estimativa — o contrato
 * (índice, defasagem e pós-Habite-se) manda no valor real do boleto.
 */
export function cenarioIncc(f: ApartamentoFluxo, taxaAnualPct: number): CenarioResultado {
  const parcelas = parcelasDoFluxo(f)
  const im = Math.pow(1 + taxaAnualPct / 100, 1 / 12) - 1
  const corrigida = (p: ParcelaFluxo) => Math.round(p.baseCents * Math.pow(1 + im, p.mesesDaBase))
  const obra = parcelas.filter((p) => p.tipo !== 'pos')
  const pos = parcelas.filter((p) => p.tipo === 'pos')
  const totalObra = obra.reduce((s, p) => s + corrigida(p), 0)
  const totalPos = pos.reduce((s, p) => s + corrigida(p), 0)
  const baseObra = obra.reduce((s, p) => s + p.baseCents, 0)
  const baseTotal = baseObra + pos.reduce((s, p) => s + p.baseCents, 0)
  const mensais = parcelas.filter((p) => p.tipo === 'mensal')
  const pick = (p?: ParcelaFluxo) => (p ? { data: p.data, cents: corrigida(p) } : null)
  return {
    taxaAnualPct,
    mensalEquivalentePct: im * 100,
    totalObraCents: totalObra,
    totalComPosCents: totalObra + totalPos,
    extraObraCents: totalObra - baseObra,
    extraTotalCents: totalObra + totalPos - baseTotal,
    anuais: parcelas.filter((p) => p.tipo === 'anual').map((p) => ({ data: p.data, cents: corrigida(p) })),
    ultimaMensal: pick(mensais[mensais.length - 1]),
    primeiraPos: pick(pos[0]),
    ultimaPos: pick(pos[pos.length - 1]),
  }
}

export const cenariosIncc = (f: ApartamentoFluxo): CenarioResultado[] =>
  f.cenariosPct.filter((t) => t > 0).map((t) => cenarioIncc(f, t))

// ── Importação privada do fluxo ──────────────────────────────────────────────
export interface ApartamentoImport {
  fluxo: ApartamentoFluxo
  financiamento: Record<string, number | string>
}

/** Aceita o código privado {app:'financekr-apartamento-import', fluxo:{…}, financiamento:{…}}. */
export function parseApartamentoImport(text: string): ApartamentoImport | null {
  try {
    const parsed = JSON.parse(text) as { app?: string; fluxo?: Partial<ApartamentoFluxo>; financiamento?: Record<string, unknown> }
    if (parsed?.app !== 'financekr-apartamento-import' || !parsed.fluxo) return null
    const fluxo = normalizeApartamentoFluxo(parsed.fluxo)
    if (!fluxo.basePosicao || fluxo.saldoBaseCents <= 0) return null
    const financiamento: Record<string, number | string> = {}
    for (const [k, v] of Object.entries(parsed.financiamento || {})) {
      if (typeof v === 'number' || typeof v === 'string') financiamento[k] = v
    }
    return { fluxo, financiamento }
  } catch { return null }
}
