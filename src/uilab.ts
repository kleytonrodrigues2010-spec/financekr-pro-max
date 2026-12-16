// 🎨 UI Lab KR — 10 ideias aprovadas em 16/12/2026 (modelo Muse UI Lab).
// Lógica pura e testável; a tela fica em UiLab.tsx. Nada aqui guarda dado
// pessoal: participantes/checklist ficam só no aparelho (localStorage).

export const UILAB_KEY = 'financekr-ui-lab-v1'

export interface Participante { id: string; nome: string; papel: string; foto: string }
export interface CheckItem { id: string; texto: string; feito: boolean }
export interface UiLabState { participantes: Participante[]; checklist: CheckItem[] }
export const emptyUiLab: UiLabState = { participantes: [], checklist: [] }

export function normalizeUiLab(raw: unknown): UiLabState {
  const r = (raw || {}) as Partial<UiLabState>
  return {
    participantes: Array.isArray(r.participantes)
      ? r.participantes.filter((p) => p && p.id && typeof p.nome === 'string').map((p) => ({ id: p.id, nome: p.nome, papel: p.papel || '', foto: typeof p.foto === 'string' ? p.foto : '' }))
      : [],
    checklist: Array.isArray(r.checklist)
      ? r.checklist.filter((c) => c && c.id && typeof c.texto === 'string').map((c) => ({ id: c.id, texto: c.texto, feito: Boolean(c.feito) }))
      : [],
  }
}
export function loadUiLab(): UiLabState {
  try { return normalizeUiLab(JSON.parse(localStorage.getItem(UILAB_KEY) || 'null')) } catch { return emptyUiLab }
}
export function saveUiLab(state: UiLabState): boolean {
  try { localStorage.setItem(UILAB_KEY, JSON.stringify(state)); return true } catch { return false }
}

/** Iniciais pra fotinha quando não tem foto (ex.: "Maria Silva" → "MS"). */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (!partes.length) return '?'
  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase()
}

// ---- 6. Busca global ----
export interface BuscaItem { id: string; titulo: string; detalhe: string; tipo: 'funcao' | 'conta' | 'lancamento' | 'meta'; tab: string }
const semAcento = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
/** Acha por pedaço do texto, sem ligar pra acento/maiúscula. Vazio = nada. */
export function buscarGlobal(itens: BuscaItem[], termo: string, limite = 12): BuscaItem[] {
  const q = semAcento(termo.trim())
  if (q.length < 2) return []
  return itens
    .filter((i) => semAcento(`${i.titulo} ${i.detalhe}`).includes(q))
    .sort((a, b) => Number(semAcento(b.titulo).startsWith(q)) - Number(semAcento(a.titulo).startsWith(q)))
    .slice(0, limite)
}

// ---- 2. Swipe de contas ----
export type SwipeAcao = 'paguei' | 'adiar' | 'nenhuma'
/** Arrastou ≥70px: direita = paguei, esquerda = adiar. Menos que isso volta. */
export function swipeAcao(dx: number, limiar = 70): SwipeAcao {
  if (dx >= limiar) return 'paguei'
  if (dx <= -limiar) return 'adiar'
  return 'nenhuma'
}
/** Adiar = empurrar o vencimento 7 dias (data ISO yyyy-mm-dd). */
export function adiarData(iso: string, dias = 7): string {
  const d = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  d.setDate(d.getDate() + dias)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// ---- 4. Slider de simulação (PRICE) ----
export interface Simulacao { parcelaCents: number; totalCents: number; jurosCents: number }
/** Parcela fixa: valor, taxa mensal (%) e meses → parcela, total e juros. */
export function simularParcela(valorCents: number, taxaMesPct: number, meses: number): Simulacao {
  const n = Math.max(1, Math.round(meses))
  const i = Math.max(0, taxaMesPct) / 100
  const parcela = i === 0 ? valorCents / n : (valorCents * i) / (1 - Math.pow(1 + i, -n))
  const parcelaCents = Math.round(parcela)
  const totalCents = parcelaCents * n
  return { parcelaCents, totalCents, jurosCents: Math.max(0, totalCents - valorCents) }
}

// ---- 3. Saldo animado (count-up) ----
/** Valor no meio da animação: começa em 0, termina no total, suave (ease-out). */
export function countUpValue(totalCents: number, progresso: number): number {
  const p = Math.min(1, Math.max(0, progresso))
  const suave = 1 - Math.pow(1 - p, 3)
  return Math.round(totalCents * suave)
}

// ---- 7. Anel do dia ----
export interface AnelDia { pct: number; aguaPct: number; treinoPct: number; gastoPct: number }
/** Água (meta ml), treino feito e gasto do dia vs limite — média dos três. */
export function anelDoDia(aguaMl: number, metaAguaMl: number, treinoFeito: boolean, gastoHojeCents: number, limiteGastoCents: number): AnelDia {
  const aguaPct = metaAguaMl > 0 ? Math.min(100, Math.round((aguaMl / metaAguaMl) * 100)) : 0
  const treinoPct = treinoFeito ? 100 : 0
  const gastoPct = limiteGastoCents > 0 ? Math.max(0, Math.min(100, Math.round((1 - gastoHojeCents / limiteGastoCents) * 100))) : 100
  return { pct: Math.round((aguaPct + treinoPct + gastoPct) / 3), aguaPct, treinoPct, gastoPct }
}

// ---- 8. Checklist animada ----
export function checklistProgresso(itens: CheckItem[]): { feitos: number; total: number; pct: number } {
  const feitos = itens.filter((i) => i.feito).length
  return { feitos, total: itens.length, pct: itens.length ? Math.round((feitos / itens.length) * 100) : 0 }
}

// ---- 10. Gráficos vivos ----
/** Altura % de cada barra em relação à maior (mínimo visível 4%). */
export function alturasBarras(valores: number[]): number[] {
  const max = Math.max(0, ...valores)
  if (!max) return valores.map(() => 0)
  return valores.map((v) => (v <= 0 ? 0 : Math.max(4, Math.round((v / max) * 100))))
}
/** Fatias do donut: % de cada parte no total. */
export function fatiasDonut(partes: { nome: string; valorCents: number }[]): { nome: string; valorCents: number; pct: number }[] {
  const total = partes.reduce((s, p) => s + Math.max(0, p.valorCents), 0)
  return partes
    .filter((p) => p.valorCents > 0)
    .sort((a, b) => b.valorCents - a.valorCents)
    .map((p) => ({ ...p, pct: total ? Math.round((p.valorCents / total) * 100) : 0 }))
}

// ---- 5. Botões que avisam ----
export type EstadoBotao = 'pronto' | 'salvando' | 'salvo' | 'erro'
export const ROTULO_BOTAO: Record<EstadoBotao, string> = {
  pronto: 'Salvar', salvando: '⏳ Salvando…', salvo: '✅ Salvo!', erro: '⚠️ Não salvou — tentar de novo',
}
