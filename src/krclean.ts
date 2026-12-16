// 🧹 KR Clean Express dentro do FINANCEKR PRO (16/12/2026)
// Painel privado do Kleyton: pedidos, agenda/folgas, orçamento, atendimento
// e avaliação. O segredo admin do Express NUNCA fica neste app público:
// a sincronização passa por um proxy privado (URL + código só no aparelho).
export const KR_CLEAN_SITE = 'https://kr-clean-express-kleyton.leisurelyibex4.chatgpt.site/solicitar'
export const KR_CLEAN_TUTORIAL = 'https://kr-clean-express-kleyton.leisurelyibex4.chatgpt.site/tutorial'

export interface KrCatalogItem { id: string; name: string; extra: boolean; priceCents: number; minutes: number }
/** Catálogo do Express v6: 29 ambientes + 29 extras (preços de referência). */
export const KR_CATALOG: KrCatalogItem[] = [
  { id: "quarto", name: "Quarto", extra: false, priceCents: 2500, minutes: 30 },
  { id: "suite", name: "Suíte (quarto + banheiro)", extra: false, priceCents: 5000, minutes: 65 },
  { id: "sala", name: "Sala de estar", extra: false, priceCents: 3000, minutes: 40 },
  { id: "jantar", name: "Sala de jantar", extra: false, priceCents: 2500, minutes: 25 },
  { id: "cozinha", name: "Cozinha", extra: false, priceCents: 4500, minutes: 60 },
  { id: "banheiro", name: "Banheiro", extra: false, priceCents: 3500, minutes: 40 },
  { id: "lavabo", name: "Lavabo", extra: false, priceCents: 2000, minutes: 25 },
  { id: "lavanderia", name: "Lavanderia / área de serviço", extra: false, priceCents: 2500, minutes: 25 },
  { id: "corredor", name: "Corredor / hall", extra: false, priceCents: 1500, minutes: 15 },
  { id: "escritorio", name: "Escritório / home office", extra: false, priceCents: 2500, minutes: 30 },
  { id: "varanda", name: "Varanda / sacada", extra: false, priceCents: 3000, minutes: 30 },
  { id: "escada", name: "Escada interna", extra: false, priceCents: 2500, minutes: 25 },
  { id: "garagem", name: "Garagem", extra: false, priceCents: 4000, minutes: 40 },
  { id: "quintal", name: "Quintal pequeno", extra: false, priceCents: 4000, minutes: 45 },
  { id: "gourmet", name: "Área gourmet / churrasqueira externa", extra: false, priceCents: 4500, minutes: 45 },
  { id: "despensa", name: "Despensa", extra: false, priceCents: 2000, minutes: 25 },
  { id: "closet", name: "Closet", extra: false, priceCents: 2500, minutes: 25 },
  { id: "entrada", name: "Entrada / vestíbulo", extra: false, priceCents: 1500, minutes: 15 },
  { id: "sotao", name: "Depósito / sótão acessível", extra: false, priceCents: 3500, minutes: 40 },
  { id: "brinquedos", name: "Brinquedoteca", extra: false, priceCents: 3000, minutes: 35 },
  { id: "pet", name: "Área pet", extra: false, priceCents: 3000, minutes: 35 },
  { id: "recepcao", name: "Recepção / balcão de atendimento", extra: false, priceCents: 3500, minutes: 45 },
  { id: "salaocomercial", name: "Salão comercial / área de atendimento (até 20 m²)", extra: false, priceCents: 6500, minutes: 75 },
  { id: "loja", name: "Área de vendas / loja (até 20 m²)", extra: false, priceCents: 6000, minutes: 70 },
  { id: "estetica", name: "Salão de beleza / barbearia (até 20 m²)", extra: false, priceCents: 7000, minutes: 80 },
  { id: "reuniao", name: "Sala de reunião", extra: false, priceCents: 3500, minutes: 40 },
  { id: "copa", name: "Copa comercial", extra: false, priceCents: 4000, minutes: 45 },
  { id: "sanitariocom", name: "Sanitário comercial", extra: false, priceCents: 4500, minutes: 50 },
  { id: "estoque", name: "Estoque / depósito comercial (até 10 m²)", extra: false, priceCents: 4500, minutes: 60 },
  { id: "gelpeq", name: "Geladeira pequena (interior)", extra: true, priceCents: 4500, minutes: 45 },
  { id: "gelgr", name: "Geladeira grande (interior)", extra: true, priceCents: 6500, minutes: 75 },
  { id: "freezer", name: "Freezer (interior)", extra: true, priceCents: 6500, minutes: 70 },
  { id: "micro", name: "Micro-ondas (interior)", extra: true, priceCents: 2000, minutes: 20 },
  { id: "forno", name: "Forno — comum", extra: true, priceCents: 4500, minutes: 45 },
  { id: "fornopesado", name: "Forno — gordura pesada", extra: true, priceCents: 7500, minutes: 90 },
  { id: "fogao", name: "Fogão detalhado", extra: true, priceCents: 4500, minutes: 45 },
  { id: "armario", name: "Armários da cozinha (interior)", extra: true, priceCents: 9000, minutes: 90 },
  { id: "roupa", name: "Guarda-roupa / organização", extra: true, priceCents: 10000, minutes: 120 },
  { id: "janp", name: "Janela pequena acessível", extra: true, priceCents: 2000, minutes: 20 },
  { id: "jang", name: "Janela grande acessível", extra: true, priceCents: 3500, minutes: 40 },
  { id: "porta", name: "Porta de vidro", extra: true, priceCents: 4000, minutes: 45 },
  { id: "box", name: "Box com sujeira acumulada", extra: true, priceCents: 4000, minutes: 45 },
  { id: "louca", name: "Louça acumulada", extra: true, priceCents: 3500, minutes: 40 },
  { id: "quintalg", name: "Lavagem de quintal grande", extra: true, priceCents: 10000, minutes: 120 },
  { id: "varextra", name: "Lavagem detalhada de varanda", extra: true, priceCents: 4000, minutes: 40 },
  { id: "sofá", name: "Aspiração superficial de sofá", extra: true, priceCents: 3000, minutes: 30 },
  { id: "cama", name: "Troca de roupa de cama", extra: true, priceCents: 1500, minutes: 10 },
  { id: "rodape", name: "Rodapés detalhados", extra: true, priceCents: 4500, minutes: 45 },
  { id: "pelos", name: "Pelos de animais em excesso", extra: true, priceCents: 4500, minutes: 45 },
  { id: "orgdesp", name: "Organização de despensa", extra: true, priceCents: 6500, minutes: 75 },
  { id: "poobra", name: "Poeira fina pós-obra (até 10 m²)", extra: true, priceCents: 6500, minutes: 75 },
  { id: "residuoleve", name: "Resíduos leves de obra em superfícies (até 10 m²)", extra: true, priceCents: 8000, minutes: 90 },
  { id: "trilhosobra", name: "Trilhos e esquadrias acessíveis pós-obra (unidade)", extra: true, priceCents: 3500, minutes: 40 },
  { id: "lavpisocom", name: "Lavagem de piso lavável (até 10 m²)", extra: true, priceCents: 4500, minutes: 45 },
  { id: "lavpatio", name: "Lavagem de pátio / garagem (até 20 m²)", extra: true, priceCents: 8500, minutes: 90 },
  { id: "orgcom", name: "Organização de prateleiras comerciais (1 hora)", extra: true, priceCents: 5000, minutes: 60 },
  { id: "orgres", name: "Organização de ambientes / objetos (1 hora)", extra: true, priceCents: 5000, minutes: 60 },
  { id: "lavroupa", name: "Lavagem de roupas na máquina (por ciclo)", extra: true, priceCents: 3000, minutes: 30 },
]
export const krItem = (id: string) => KR_CATALOG.find((i) => i.id === id)

export type KrStatus = 'novo' | 'orcamento' | 'aprovado' | 'agendado' | 'concluido' | 'recebido' | 'cancelado' | 'recusado'
export const KR_STATUS: [KrStatus, string][] = [
  ['novo','🆕 Pedido novo'],['orcamento','💬 Orçamento enviado'],['aprovado','✅ Cliente aprovou'],
  ['agendado','📅 Agendado'],['concluido','🏁 Concluído (a receber)'],['recebido','💰 Recebido'],
  ['cancelado','🚫 Cancelado'],['recusado','❌ Cliente recusou'],
]
export const krStatusLabel = (s: KrStatus) => KR_STATUS.find(([id]) => id === s)?.[1] || s

export interface KrOrder {
  id: string; source: 'express' | 'manual'
  client: string; phone: string; address: string
  property: string; size: string; type: string
  date: string; start: string; supply: string
  items: Record<string, number>; notes: string
  status: KrStatus; createdAt: string
  quoteToken?: string; quoteUrl?: string; quoteTotalCents?: number; quoteExpires?: string
  travelCents: number; discountCents: number
  receivedCents: number; receivedDate?: string; payMethod?: string; txId?: string; diaristaId?: string
  reviewToken?: string; reviewUrl?: string; stars?: number; reviewComment?: string
}
export interface KrDate { day: string; active: boolean; booked?: string | null }
export interface KrTravel { label: string; freeKm: number; outboundCents: number; returnCents: number }
export interface KrCleanState {
  orders: KrOrder[]; dates: KrDate[]; travel: KrTravel
  proxyUrl: string; proxyCode: string; lastSync: string; professional: string
}
export const emptyKrClean: KrCleanState = {
  orders: [], dates: [],
  travel: { label: 'Fazenda da Juta, São Paulo – SP', freeKm: 3, outboundCents: 530, returnCents: 530 },
  proxyUrl: '', proxyCode: '', lastSync: '', professional: 'Kleyton Rodrigues',
}
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : 0)
const STATUSES = KR_STATUS.map(([id]) => id)
export function normalizeKrOrder(raw: unknown): KrOrder | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<KrOrder>
  const items: Record<string, number> = {}
  if (r.items && typeof r.items === 'object') for (const [k, v] of Object.entries(r.items)) {
    if (krItem(k) && typeof v === 'number' && v > 0) items[k] = Math.min(20, Math.floor(v))
  }
  return {
    id: str(r.id) || `kr-${Math.random().toString(36).slice(2, 10)}`,
    source: r.source === 'express' ? 'express' : 'manual',
    client: str(r.client), phone: str(r.phone), address: str(r.address),
    property: str(r.property) || 'Apartamento', size: str(r.size) || 'normal', type: str(r.type) || 'completa',
    date: /^\d{4}-\d{2}-\d{2}$/.test(str(r.date)) ? str(r.date) : '',
    start: /^\d{2}:\d{2}$/.test(str(r.start)) ? str(r.start) : '08:00',
    supply: str(r.supply) || 'Materiais combinados à parte', items, notes: str(r.notes),
    status: STATUSES.includes(r.status as KrStatus) ? (r.status as KrStatus) : 'novo',
    createdAt: str(r.createdAt) || new Date().toISOString(),
    quoteToken: str(r.quoteToken) || undefined, quoteUrl: str(r.quoteUrl) || undefined,
    quoteTotalCents: num(r.quoteTotalCents) || undefined, quoteExpires: str(r.quoteExpires) || undefined,
    travelCents: num(r.travelCents), discountCents: num(r.discountCents),
    receivedCents: num(r.receivedCents), receivedDate: str(r.receivedDate) || undefined,
    payMethod: str(r.payMethod) || undefined, txId: str(r.txId) || undefined, diaristaId: str(r.diaristaId) || undefined,
    reviewToken: str(r.reviewToken) || undefined, reviewUrl: str(r.reviewUrl) || undefined,
    stars: typeof r.stars === 'number' && r.stars >= 1 && r.stars <= 5 ? Math.round(r.stars) : undefined,
    reviewComment: str(r.reviewComment) || undefined,
  }
}
export function normalizeKrClean(raw: Partial<KrCleanState> | undefined | null): KrCleanState {
  if (!raw) return { ...emptyKrClean, orders: [], dates: [], travel: { ...emptyKrClean.travel } }
  return {
    orders: Array.isArray(raw.orders) ? raw.orders.map(normalizeKrOrder).filter(Boolean) as KrOrder[] : [],
    dates: Array.isArray(raw.dates) ? raw.dates.filter((d) => d && /^\d{4}-\d{2}-\d{2}$/.test(d.day)).map((d) => ({ day: d.day, active: Boolean(d.active), booked: d.booked || null })) : [],
    travel: { ...emptyKrClean.travel, ...(raw.travel || {}) },
    proxyUrl: str(raw.proxyUrl), proxyCode: str(raw.proxyCode), lastSync: str(raw.lastSync),
    professional: str(raw.professional) || emptyKrClean.professional,
  }
}
/** Linhas do orçamento a partir dos itens escolhidos. */
export function krQuoteLines(order: KrOrder) {
  return Object.entries(order.items).map(([id, qty]) => {
    const item = krItem(id)!
    return { id, name: item.name, qty, unitCents: item.priceCents, totalCents: item.priceCents * qty, minutes: item.minutes * qty }
  }).filter((l) => l.qty > 0)
}
export const krItemsTotalCents = (o: KrOrder) => krQuoteLines(o).reduce((s, l) => s + l.totalCents, 0)
export const krMinutes = (o: KrOrder) => krQuoteLines(o).reduce((s, l) => s + l.minutes, 0)
export const krQuoteTotalCents = (o: KrOrder) => Math.max(0, krItemsTotalCents(o) + o.travelCents - o.discountCents)
/** Deslocamento: ida+volta da condução quando passa dos km grátis. */
export function krTravelCents(km: number, t: KrTravel) {
  if (!Number.isFinite(km) || km <= t.freeKm) return 0
  return t.outboundCents + t.returnCents
}
export const krWhatsApp = (phone: string, text: string) => {
  const d = phone.replace(/\D/g, '')
  const full = d.startsWith('55') ? d : `55${d}`
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`
}
export const krToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16))).map((b) => b.toString(16).padStart(2, '0')).join('')
/** Mescla pedidos vindos do proxy sem duplicar e sem apagar o trabalho local. */
export function mergeKrOrders(local: KrOrder[], remote: KrOrder[]): KrOrder[] {
  const byId = new Map(local.map((o) => [o.id, o]))
  for (const r of remote) {
    const cur = byId.get(r.id)
    if (!cur) { byId.set(r.id, r); continue }
    byId.set(r.id, { ...r, ...cur, status: cur.status === 'novo' && r.status !== 'novo' ? r.status : cur.status,
      stars: r.stars ?? cur.stars, reviewComment: r.reviewComment || cur.reviewComment })
  }
  return [...byId.values()].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
}
/** Converte o estado admin do Express (via proxy) para pedidos locais. */
export function krOrdersFromAdminState(state: any): KrOrder[] {
  const quotes = Array.isArray(state?.quotes) ? state.quotes : []
  const reviews = Array.isArray(state?.reviews) ? state.reviews : []
  const requests = Array.isArray(state?.requests) ? state.requests : []
  return requests.map((req: any) => {
    const p = req.payload || {}
    const quote = quotes.find((q: any) => q.request_id === req.id)
    const review = reviews.find((r: any) => r.record_id === req.id)
    const qStatus = quote?.status
    const status: KrStatus = qStatus === 'accepted' ? 'aprovado' : qStatus === 'rejected' ? 'recusado'
      : qStatus === 'cancelled' ? 'cancelado' : quote ? 'orcamento' : 'novo'
    return normalizeKrOrder({
      id: req.id, source: 'express', client: p.client, phone: p.phone, address: p.address,
      property: p.property, size: p.size, type: p.type, date: p.date || req.day, start: p.start,
      supply: p.supply, items: p.items, notes: p.notes, status, createdAt: req.created,
      quoteToken: quote?.token, quoteTotalCents: quote?.payload?.total ? Math.round(quote.payload.total * 100) : undefined,
      quoteExpires: quote?.expires, travelCents: quote?.payload?.travel ? Math.round(quote.payload.travel * 100) : 0,
      reviewToken: review?.token, stars: review?.stars || undefined, reviewComment: review?.comment || undefined,
    })!
  }).filter(Boolean)
}
export function krTotals(orders: KrOrder[], month: string) {
  const received = orders.filter((o) => o.status === 'recebido' && o.receivedCents > 0)
  const rated = orders.filter((o) => o.stars)
  return {
    novos: orders.filter((o) => o.status === 'novo').length,
    aguardando: orders.filter((o) => o.status === 'orcamento').length,
    aprovados: orders.filter((o) => o.status === 'aprovado' || o.status === 'agendado').length,
    aReceberCents: orders.filter((o) => o.status === 'concluido').reduce((s, o) => s + (o.quoteTotalCents || krQuoteTotalCents(o)), 0),
    receivedMonthCents: received.filter((o) => (o.receivedDate || o.date).slice(0, 7) === month).reduce((s, o) => s + o.receivedCents, 0),
    avgStars: rated.length ? rated.reduce((s, o) => s + (o.stars || 0), 0) / rated.length : 0,
    reviews: rated.length,
  }
}
/** WhatsApp sem número fixo: abre para escolher a pessoa e enviar. */
export const krWhatsAppPicker = (text: string) => `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`
export function krQuoteText(order: KrOrder, professional: string) {
  const lines = krQuoteLines(order).map((l) => `• ${l.qty}x ${l.name} — ${(l.totalCents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}`)
  const total = (krQuoteTotalCents(order)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
  const day = order.date ? order.date.split('-').reverse().join('/') : 'a combinar'
  return [`🧹 *KR Clean Express — Orçamento*`, `Cliente: ${order.client || '—'}`, `📅 ${day} às ${order.start}`, ...lines,
    order.travelCents ? `🚌 Deslocamento: ${(order.travelCents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}` : '',
    order.discountCents ? `🏷️ Desconto: -${(order.discountCents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}` : '',
    `💰 *Total: ${total}*`, order.quoteUrl ? `✅ Aprovar aqui: ${order.quoteUrl}` : '',
    `Profissional: ${professional}`].filter(Boolean).join('\n')
}
