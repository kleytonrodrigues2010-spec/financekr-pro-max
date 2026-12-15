// FINANCEKR PRO MAX — 🌡️ Barra do limite de faturamento anual (autônomo)
// Pedido do Kleyton em 14/12/2026, depois do Reels do "Pix 2027":
// barra com frio 🥶 longe do limite, perto 🥵 e 99% 🔥, regras/dicas da
// reforma tributária em linguagem simples, notícias online e alerta no app.
//
// Regras (conferidas em fontes públicas em 14/12/2026):
// - Nanoempreendedor: pessoa física, não MEI, receita bruta anual abaixo da
//   metade do teto do MEI (LC 214/2025, art. 26, IV). Não é contribuinte de
//   CBS/IBS e está dispensado do "CNPJ técnico" e da nota (Ato Conjunto
//   RFB/CGIBS nº 6/2026, até 31/12/2028; Decreto 13.140/2026 no âmbito federal).
// - Teto do MEI: R$ 81 mil em 2026; R$ 110 mil em 2027 (LC 238/2026, com
//   condição orçamentária). Metade: R$ 40,5 mil (2026) e R$ 55 mil (2027,
//   valor que o guia da Receita orienta usar para 2027).
// - A partir de 01/01/2027, quem for contribuinte de CBS/IBS como pessoa
//   física se inscreve no CNPJ (Decreto 13.075/2026). É cadastro, não é
//   abrir empresa, e por si só não cria imposto novo (Receita Federal).
// - Salário de emprego NÃO entra nessa conta. Entram comissões de afiliado,
//   vendas e entregas por conta própria.
// - Entregador/motorista de aplicativo: só 25% do que recebe conta para o
//   limite do nanoempreendedor (LC 214/2025, art. 26, § 10).
// Isto é informação geral, não orientação de contador.
import type { Tx } from './lib'
import type { MasterData } from './master'

export interface FiscalState {
  /** Ajuste manual por ano (centavos): renda por fora ainda não registrada. */
  manualByYear: Record<string, number>
  /** Limite editável por ano (centavos); vazio = usa o limite oficial da tabela. */
  limitByYear: Record<string, number>
  /** Maior faixa de alerta já avisada por ano (0, 50, 80, 90, 99, 100). */
  alertedByYear: Record<string, number>
}
export const emptyFiscal: FiscalState = { manualByYear: {}, limitByYear: {}, alertedByYear: {} }
export const normalizeFiscal = (s?: Partial<FiscalState> | null): FiscalState => ({
  manualByYear: s?.manualByYear || {}, limitByYear: s?.limitByYear || {}, alertedByYear: s?.alertedByYear || {},
})

/** Limite do nanoempreendedor (metade do teto do MEI) por ano, em centavos. */
export const NANO_LIMIT_CENTS: Record<number, number> = {
  2026: 4050000, // metade de R$ 81 mil
  2027: 5500000, // metade de R$ 110 mil (LC 238/2026)
  2028: 7000000, // metade de R$ 140 mil (LC 238/2028)
}
export const MEI_LIMIT_CENTS: Record<number, number> = {
  2026: 8100000, 2027: 11000000, 2028: 14000000,
}
export const nanoLimitCents = (year: number, state?: FiscalState) =>
  state?.limitByYear[String(year)] || NANO_LIMIT_CENTS[year] || NANO_LIMIT_CENTS[2027]

const inYear = (date: string, year: number) => date.slice(0, 4) === String(year)

/**
 * Soma do ano que conta para o limite, só com dados registrados no aparelho:
 * - comissões Achadinhos (Master) registradas no ano;
 * - receitas da categoria Vendas (comissão/venda lançada no Financeiro),
 *   sem duplicar comissão já registrada no Achadinhos no mesmo dia/valor;
 * - entregas por conta própria: só 25% do bruto conta (regra do entregador);
 * - diárias de limpeza e serviços freelancer recebidos (trabalho autônomo):
 *   conta o valor recebido (a receita lançada no Financeiro é categoria
 *   Trabalho Autônomo, que não entra de novo aqui — sem duplicar);
 * - ajuste manual dele.
 * Salário, diária e vale da empresa NUNCA entram.
 */
export function fiscalYearTotal(txs: Tx[], master: MasterData, state: FiscalState, year: number) {
  const commissions = master.achadinhos.filter((i) => inYear(i.date, year))
  const commissionsCents = commissions.reduce((s, i) => s + i.amountCents, 0)
  const commissionKeys = new Set(commissions.map((i) => `${i.date}|${i.amountCents}`))
  const vendas = txs.filter((t) => t.type === 'receita' && t.category === 'Vendas' && inYear(t.date, year)
    && !commissionKeys.has(`${t.date}|${t.amountCents}`))
  const vendasCents = vendas.reduce((s, t) => s + t.amountCents, 0)
  const runs = master.deliveryRuns.filter((r) => inYear(r.date, year))
  const deliveryGrossCents = runs.reduce((s, r) => s + r.grossCents + r.tipCents + r.bonusCents, 0)
  const deliveryCountedCents = Math.round(deliveryGrossCents * 0.25)
  const diaristaJobs = (master.diarista || []).filter((j) => j.status === 'recebido' && j.receivedCents > 0
    && inYear(j.receivedDate || j.date, year))
  const diaristaCents = diaristaJobs.reduce((s, j) => s + j.receivedCents, 0)
  const freelancerJobs = (master.freelancer || []).filter((j) => j.status === 'recebido' && j.receivedCents > 0
    && inYear(j.receivedDate || j.date, year))
  const freelancerCents = freelancerJobs.reduce((s, j) => s + j.receivedCents, 0)
  const manualCents = state.manualByYear[String(year)] || 0
  const totalCents = commissionsCents + vendasCents + deliveryCountedCents + diaristaCents + freelancerCents + manualCents
  return {
    year, totalCents, commissionsCents, commissionsCount: commissions.length,
    vendasCents, vendasCount: vendas.length,
    deliveryGrossCents, deliveryCountedCents, deliveryCount: runs.length,
    diaristaCents, diaristaCount: diaristaJobs.length,
    freelancerCents, freelancerCount: freelancerJobs.length,
    manualCents,
  }
}

export type FiscalZone = 'frio' | 'morno' | 'quente' | 'perto' | 'critico' | 'passou'
export interface FiscalStatus {
  year: number; limitCents: number; totalCents: number; remainingCents: number
  pct: number; zone: FiscalZone; emoji: string; label: string; tip: string
  monthlyPaceCents: number; projectedCents: number
}

/** Termômetro: 🥶 longe · 🙂 morno · 😅 esquentando · 🥵 perto · 🔥 99% · 🚨 passou. */
export function fiscalStatus(totalCents: number, year: number, state?: FiscalState, today = new Date()): FiscalStatus {
  const limitCents = nanoLimitCents(year, state)
  const pct = limitCents > 0 ? (totalCents / limitCents) * 100 : 0
  const remainingCents = Math.max(0, limitCents - totalCents)
  const zone: FiscalZone = pct >= 100 ? 'passou' : pct >= 99 ? 'critico' : pct >= 80 ? 'perto'
    : pct >= 50 ? 'quente' : pct >= 25 ? 'morno' : 'frio'
  const faces: Record<FiscalZone, [string, string, string]> = {
    frio: ['🥶', 'Frio — longe do limite', 'Tranquilo: você está bem longe do limite. Continua registrando cada comissão e entrega.'],
    morno: ['🙂', 'Morno — no caminho', 'Já passou de 1/4 do limite. Mantém o registro em dia para não ter surpresa.'],
    quente: ['😅', 'Esquentando — metade do limite', 'Metade do limite usada. Vale olhar o ritmo: quanto entra por mês por fora?'],
    perto: ['🥵', 'Perto do limite!', 'Atenção: falta pouco. Se continuar nesse ritmo, avalia MEI com calma antes de passar.'],
    critico: ['🔥', '99% — colado no limite!', 'Quase lá: qualquer entrada por fora pode passar do limite. Fala com um contador ou avalia MEI agora.'],
    passou: ['🚨', 'Passou do limite', 'Você passou do limite do ano. Procura um contador para regularizar e avalia MEI — não deixa para depois.'],
  }
  const [emoji, label, tip] = faces[zone]
  // Ritmo: média mensal do ano até hoje (só faz sentido no ano corrente).
  const monthsElapsed = today.getFullYear() === year ? today.getMonth() + 1 : 12
  const monthlyPaceCents = Math.round(totalCents / Math.max(1, monthsElapsed))
  const projectedCents = today.getFullYear() === year ? monthlyPaceCents * 12 : totalCents
  return { year, limitCents, totalCents, remainingCents, pct, zone, emoji, label, tip, monthlyPaceCents, projectedCents }
}

/** Faixa de alerta (para avisar uma vez ao cruzar 50/80/90/99/100%). */
export const fiscalAlertBand = (pct: number) =>
  pct >= 100 ? 100 : pct >= 99 ? 99 : pct >= 90 ? 90 : pct >= 80 ? 80 : pct >= 50 ? 50 : 0

/** Regras e dicas em linguagem simples (informação geral, não é contador). */
export const FISCAL_RULES: [string, string][] = [
  ['🧊 O que é esse limite?', 'Quem trabalha por conta própria e fatura menos da metade do teto do MEI no ano é "nanoempreendedor": não paga os impostos novos (CBS/IBS) e está dispensado do tal CNPJ técnico e de emitir nota dessa regra.'],
  ['💰 Quanto é?', 'Em 2026: até R$ 40.500 no ano. Em 2027: até R$ 55.000 no ano (metade do novo teto do MEI, R$ 110 mil). Dá uns R$ 4.583 por mês em 2027.'],
  ['🏢 Salário não conta', 'Seu salário, diária e vale da Ultragaz são de empregado: NÃO entram nessa conta. Só entra renda por conta própria.'],
  ['🛍️ O que conta para você', 'Comissões de afiliado (Shopee, TikTok Shop, Mercado Livre), vendas por fora, entregas por conta própria e diárias de limpeza recebidas. Pix, cartão ou dinheiro: soma tudo do mesmo jeito.'],
  ['🛵 Entrega conta só 25%', 'Para entregador/motorista de aplicativo, só 25% do que recebe entra na conta do limite. A barra já faz essa conta sozinha.'],
  ['🪪 O que é o CNPJ técnico?', 'É só um cadastro ligado ao seu CPF, para quem passar do limite a partir de 01/01/2027. Não é abrir empresa e, sozinho, não cria imposto novo.'],
  ['📄 E se passar do limite?', 'Aí a pessoa entra nos impostos novos (CBS/IBS), se inscreve no CNPJ e emite nota — ou avalia virar MEI, que em 2027 pode faturar até R$ 110 mil pagando o DAS mensal.'],
  ['⚠️ Cuidado com vídeo de medo', 'Não é "o Pix mudou": é a reforma tributária. Antes de pagar qualquer coisa ou se preocupar, confere em fonte oficial ou com um contador.'],
  ['✅ Dica de ouro', 'Registra cada comissão e entrega no app no dia que entrar. A barra soma sozinha e te avisa antes de chegar perto do limite.'],
]

/** Fontes para conferir (links reais, conferidos em 14/12/2026). */
export const FISCAL_SOURCES: [string, string][] = [
  ['🔎 Agência Lupa — checagem do CNPJ técnico', 'https://www.agencialupa.org/verificacao/2026/12/11/cnpj-tecnico-nao-sera-obrigatorio-para-todos-os-autonomos/'],
  ['📰 Guia: CNPJ técnico em 2027, quem precisa', 'https://salviano.adv.br/cnpj-tecnico-quem-precisa-se-inscrever-a-partir-de-2027-e-quem-esta-dispensado/'],
  ['🧾 CNPJ de pessoa física: afiliado, entregador, MEI', 'https://faznota.com.br/blog/cnpj-de-pessoa-fisica-duvidas-por-caso.php'],
  ['📚 Guia completo do CNPJ técnico', 'https://grupoaudicont.com.br/blog/reforma-tributaria/cnpj-tecnico-pessoa-fisica'],
]

export interface FiscalNews { title: string; url: string; domain: string; date: string }

/** Notícias online do assunto (GDELT, público e com CORS; sem chave). */
export const FISCAL_NEWS_URL = 'https://api.gdeltproject.org/api/v2/doc/doc?query='
  + encodeURIComponent('("CNPJ técnico" OR nanoempreendedor OR "reforma tributária" autônomo) sourcelang:portuguese')
  + '&mode=artlist&maxrecords=8&timespan=1month&sort=datedesc&format=json'

export function parseFiscalNews(json: unknown): FiscalNews[] {
  const articles = (json as { articles?: unknown[] })?.articles
  if (!Array.isArray(articles)) return []
  const seen = new Set<string>()
  const out: FiscalNews[] = []
  for (const a of articles as Record<string, unknown>[]) {
    const title = String(a.title || '').trim()
    const url = String(a.url || '').trim()
    if (!title || !/^https?:\/\//.test(url) || seen.has(url)) continue
    seen.add(url)
    const raw = String(a.seendate || '')
    const date = raw.length >= 8 ? `${raw.slice(6, 8)}/${raw.slice(4, 6)}/${raw.slice(0, 4)}` : ''
    out.push({ title, url, domain: String(a.domain || ''), date })
    if (out.length >= 6) break
  }
  return out
}

export async function fetchFiscalNews(timeoutMs = 15000): Promise<FiscalNews[]> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(FISCAL_NEWS_URL, { signal: ctrl.signal })
    if (!res.ok) return []
    return parseFiscalNews(await res.json())
  } catch { return [] } finally { clearTimeout(timer) }
}
