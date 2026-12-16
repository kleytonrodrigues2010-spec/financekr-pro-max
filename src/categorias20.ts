// 🌈 Categorias 20 — 20 ideias novas por categoria (16/12/2026).
// Estado próprio em localStorage (chave separada): nada aqui apaga ou
// altera os dados do resto do app. Cálculos reais sobre o que ele digita;
// nenhum valor inventado. Dinheiro sempre em centavos.
import { uid } from './lib'

export const CATEGORIAS20_KEY = 'financekr-categorias20-v1'

export interface Item { id: string; [k: string]: unknown }

export interface Categorias20State {
  /** Entradas das calculadoras, salvas pra não perder ao sair da tela. */
  inputs: Record<string, string>
  naoComprar: { id: string; nome: string; valorCents: number; data: string }[]
  joelho: { id: string; data: string; dor: number; cargaKg: number }[]
  proteinas: { id: string; nome: string; precoCents: number; proteinaG: number }[]
  janela: { id: string; tarefa: string; minutos: number; feita: boolean }[]
  cartas: { id: string; texto: string; criada: string; entrega: string; lida: boolean }[]
  exames: { id: string; nome: string; data: string; resultado: string; valor?: number; arquivo?: string }[]
  manutencao: { id: string; item: string; ultima: string; intervaloDias: number }[]
  flashcards: { id: string; pergunta: string; resposta: string; acertos: number; proxima: string }[]
  livros: { id: string; titulo: string; totalPaginas: number; paginaAtual: number; paginasDia: number }[]
  beleza: { id: string; produto: string; precoCents: number; duraDias: number }[]
  tarefasBrain: { id: string; texto: string; categoria: string; feita: boolean; data: string }[]
  datas: { id: string; nome: string; data: string; tipo: string }[]
  pets: { id: string; nome: string; especie: string }[]
  jujuba: { id: string; petId: string; tipo: string; descricao: string; valorCents: number; data: string; proxima?: string }[]
  detox: { id: string; data: string; telaH: number; sonoH: number; gastoCents: number }[]
  garantias: { id: string; item: string; compra: string; meses: number; loja: string }[]
  portfolio: { id: string; servico: string; cliente: string; data: string; valorCents: number; nota: number }[]
  estresse: { id: string; data: string; nivel: number; gastoCents: number }[]
}

export const emptyCategorias20 = (): Categorias20State => ({
  inputs: {}, naoComprar: [], joelho: [], proteinas: [], janela: [], cartas: [],
  exames: [], manutencao: [], flashcards: [], livros: [], beleza: [],
  tarefasBrain: [], datas: [], pets: [{ id: 'jujuba', nome: 'Jujuba', especie: 'Gata' }], jujuba: [], detox: [], garantias: [],
  portfolio: [], estresse: [],
})

const arr = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') as Record<string, unknown>[] : []
const s = (v: unknown) => (typeof v === 'string' ? v : '')
const n = (v: unknown, min = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, v) : min)
const cents = (v: unknown) => Math.round(n(v))
const dateOk = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(s(v)) ? s(v) : '')
const idOf = (r: Record<string, unknown>) => s(r.id) || uid()

/** Completa estado antigo/quebrado sem apagar o que existe. */
export function normalizeCategorias20(raw: unknown): Categorias20State {
  const e = emptyCategorias20()
  if (!raw || typeof raw !== 'object') return e
  const r = raw as Record<string, unknown>
  if (r.inputs && typeof r.inputs === 'object') {
    for (const [k, v] of Object.entries(r.inputs as Record<string, unknown>)) if (typeof v === 'string') e.inputs[k] = v
  }
  e.naoComprar = arr(r.naoComprar).map((x) => ({ id: idOf(x), nome: s(x.nome), valorCents: cents(x.valorCents), data: dateOk(x.data) }))
  e.joelho = arr(r.joelho).map((x) => ({ id: idOf(x), data: dateOk(x.data), dor: Math.min(10, n(x.dor)), cargaKg: n(x.cargaKg) }))
  e.proteinas = arr(r.proteinas).map((x) => ({ id: idOf(x), nome: s(x.nome), precoCents: cents(x.precoCents), proteinaG: n(x.proteinaG) }))
  e.janela = arr(r.janela).map((x) => ({ id: idOf(x), tarefa: s(x.tarefa), minutos: n(x.minutos), feita: x.feita === true }))
  e.cartas = arr(r.cartas).map((x) => ({ id: idOf(x), texto: s(x.texto), criada: dateOk(x.criada), entrega: dateOk(x.entrega), lida: x.lida === true }))
  e.exames = arr(r.exames).map((x) => ({ id: idOf(x), nome: s(x.nome), data: dateOk(x.data), resultado: s(x.resultado), valor: typeof x.valor === 'number' && Number.isFinite(x.valor) ? x.valor : undefined, arquivo: s(x.arquivo) || undefined }))
  e.manutencao = arr(r.manutencao).map((x) => ({ id: idOf(x), item: s(x.item), ultima: dateOk(x.ultima), intervaloDias: Math.max(1, Math.round(n(x.intervaloDias, 1))) }))
  e.flashcards = arr(r.flashcards).map((x) => ({ id: idOf(x), pergunta: s(x.pergunta), resposta: s(x.resposta), acertos: Math.round(n(x.acertos)), proxima: dateOk(x.proxima) }))
  e.livros = arr(r.livros).map((x) => ({ id: idOf(x), titulo: s(x.titulo), totalPaginas: Math.round(n(x.totalPaginas)), paginaAtual: Math.round(n(x.paginaAtual)), paginasDia: n(x.paginasDia) }))
  e.beleza = arr(r.beleza).map((x) => ({ id: idOf(x), produto: s(x.produto), precoCents: cents(x.precoCents), duraDias: Math.max(1, n(x.duraDias, 1)) }))
  e.tarefasBrain = arr(r.tarefasBrain).map((x) => ({ id: idOf(x), texto: s(x.texto), categoria: s(x.categoria) || 'Outros', feita: x.feita === true, data: dateOk(x.data) }))
  e.datas = arr(r.datas).map((x) => ({ id: idOf(x), nome: s(x.nome), data: dateOk(x.data), tipo: s(x.tipo) || 'Aniversário' }))
  const petsRaw = arr(r.pets).map((x) => ({ id: idOf(x), nome: s(x.nome) || 'Pet', especie: s(x.especie) }))
  if (petsRaw.length) e.pets = petsRaw
  e.jujuba = arr(r.jujuba).map((x) => ({ id: idOf(x), petId: s(x.petId) || e.pets[0].id, tipo: s(x.tipo) || 'Outro', descricao: s(x.descricao), valorCents: cents(x.valorCents), data: dateOk(x.data), proxima: dateOk(x.proxima) || undefined }))
  e.detox = arr(r.detox).map((x) => ({ id: idOf(x), data: dateOk(x.data), telaH: n(x.telaH), sonoH: n(x.sonoH), gastoCents: cents(x.gastoCents) }))
  e.garantias = arr(r.garantias).map((x) => ({ id: idOf(x), item: s(x.item), compra: dateOk(x.compra), meses: Math.max(0, Math.round(n(x.meses))), loja: s(x.loja) }))
  e.portfolio = arr(r.portfolio).map((x) => ({ id: idOf(x), servico: s(x.servico), cliente: s(x.cliente), data: dateOk(x.data), valorCents: cents(x.valorCents), nota: Math.min(5, n(x.nota)) }))
  e.estresse = arr(r.estresse).map((x) => ({ id: idOf(x), data: dateOk(x.data), nivel: Math.min(10, n(x.nivel)), gastoCents: cents(x.gastoCents) }))
  return e
}

export function loadCategorias20(): Categorias20State {
  try {
    const raw = localStorage.getItem(CATEGORIAS20_KEY)
    return normalizeCategorias20(raw ? JSON.parse(raw) : null)
  } catch { return emptyCategorias20() }
}
export function saveCategorias20(st: Categorias20State): boolean {
  try { localStorage.setItem(CATEGORIAS20_KEY, JSON.stringify(st)); return true } catch { return false }
}

// ---------- datas (UTC pra não virar o dia pelo fuso) ----------
export const addDays = (iso: string, days: number): string => {
  if (!dateOk(iso)) return ''
  const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + Math.round(days))
  return d.toISOString().slice(0, 10)
}
export const diffDays = (fromIso: string, toIso: string): number => {
  if (!dateOk(fromIso) || !dateOk(toIso)) return 0
  return Math.round((Date.parse(toIso + 'T00:00:00Z') - Date.parse(fromIso + 'T00:00:00Z')) / 86400000)
}
export const addMonths = (iso: string, months: number): string => {
  if (!dateOk(iso)) return ''
  const d = new Date(iso + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + Math.round(months))
  return d.toISOString().slice(0, 10)
}

// 1. E se eu não comprar? — juros compostos sobre o valor guardado.
export function naoComprarProjecao(valorCents: number, taxaMesPct: number) {
  const t = Math.max(0, taxaMesPct) / 100
  const em = (anos: number) => Math.round(Math.max(0, valorCents) * Math.pow(1 + t, anos * 12))
  return { ano1: em(1), ano5: em(5), ano10: em(10) }
}

// 2. Termômetro das dívidas — parcelas do mês x renda do mês.
export function termometroDividas(parcelasMesCents: number, rendaMesCents: number, totalDividaCents = 0) {
  const pct = rendaMesCents > 0 ? (parcelasMesCents / rendaMesCents) * 100 : 0
  const nivel = rendaMesCents <= 0 ? 'sem-renda' : pct < 30 ? 'verde' : pct < 50 ? 'amarelo' : 'vermelho'
  const mesesPraQuitar = parcelasMesCents > 0 && totalDividaCents > 0 ? Math.ceil(totalDividaCents / parcelasMesCents) : 0
  return { pct, nivel, mesesPraQuitar, sobraCents: rendaMesCents - parcelasMesCents }
}

// 3. Treino pelo joelho do dia — dor ajusta carga (não é diagnóstico).
export function joelhoPlano(dor: number, cargaBaseKg: number) {
  const d = Math.min(10, Math.max(0, dor))
  const fator = d <= 2 ? 1 : d <= 4 ? 0.8 : d <= 6 ? 0.6 : d <= 8 ? 0.4 : 0
  const dica = d <= 2 ? 'Dor leve: treino normal, sem exagerar na carga.'
    : d <= 4 ? 'Reduz a carga e evita impacto (pulo/corrida). Prefere bike, leg press leve e amplitude confortável.'
    : d <= 6 ? 'Carga bem leve, foco em mobilidade e fortalecimento sem dor. Nada de agachamento profundo hoje.'
    : d <= 8 ? 'Hoje é recuperação: gelo, mobilidade leve e descanso do joelho. Se repetir, procura um profissional.'
    : 'Dor forte: não treina perna hoje. Se não melhorar, procura atendimento médico/fisioterapia.'
  return { fator, cargaSugeridaKg: Math.round(cargaBaseKg * fator * 2) / 2, dica }
}

// 4. Proteína por real — centavos por cada 10 g de proteína (menor = melhor).
export const proteinaCusto10g = (precoCents: number, proteinaG: number) =>
  proteinaG > 0 ? (precoCents / proteinaG) * 10 : Infinity
export const rankProteinas = <T extends { precoCents: number; proteinaG: number }>(itens: T[]) =>
  [...itens].sort((a, b) => proteinaCusto10g(a.precoCents, a.proteinaG) - proteinaCusto10g(b.precoCents, b.proteinaG))

// 5. Janela de 10 minutos — o que cabe na janela da manhã (06:20–07:30 = 70 min).
export function janelaResumo(tarefas: { minutos: number; feita: boolean }[], janelaMin = 70) {
  const pendentes = tarefas.filter((t) => !t.feita)
  const minutosPendentes = pendentes.reduce((s2, t) => s2 + t.minutos, 0)
  return {
    pendentes: pendentes.length, minutosPendentes,
    cabem: pendentes.filter((t) => t.minutos <= 10).length,
    cabeNaJanela: minutosPendentes <= janelaMin,
    sobraMin: janelaMin - minutosPendentes,
  }
}

// 6. Carta pro eu de 90 dias.
export const cartaEntrega = (criadaIso: string, dias = 90) => addDays(criadaIso, dias)
export const cartaLiberada = (entregaIso: string, hojeIso: string) =>
  !!entregaIso && diffDays(entregaIso, hojeIso) >= 0

// 7. Cofre de exames — evolução do mesmo exame (valor numérico).
export function exameEvolucao(exames: Categorias20State['exames'], nome: string) {
  const serie = exames.filter((e) => e.nome.trim().toLowerCase() === nome.trim().toLowerCase() && typeof e.valor === 'number')
    .sort((a, b) => a.data.localeCompare(b.data))
  if (serie.length < 2) return { serie, variacao: 0, variacaoPct: 0 }
  const primeiro = serie[0].valor as number; const ultimo = serie[serie.length - 1].valor as number
  return { serie, variacao: ultimo - primeiro, variacaoPct: primeiro !== 0 ? ((ultimo - primeiro) / Math.abs(primeiro)) * 100 : 0 }
}

// 8. Manutenção do apê.
export function manutencaoStatus(ultimaIso: string, intervaloDias: number, hojeIso: string) {
  const proxima = addDays(ultimaIso, intervaloDias)
  const faltam = proxima ? diffDays(hojeIso, proxima) : 0
  return { proxima, faltam, status: !proxima ? 'sem-data' : faltam < 0 ? 'vencida' : faltam <= 7 ? 'urgente' : 'ok' }
}

// 9. Erro vira flashcard — repetição espaçada simples.
export const FLASH_INTERVALOS = [1, 3, 7, 15, 30, 60]
export function flashcardRevisar(acertos: number, acertou: boolean, hojeIso: string) {
  const novos = acertou ? acertos + 1 : 0
  const dias = FLASH_INTERVALOS[Math.min(novos, FLASH_INTERVALOS.length - 1)]
  return { acertos: novos, proxima: addDays(hojeIso, dias), dias }
}

// 10. Termino em quantos dias?
export function livroPrevisao(totalPaginas: number, paginaAtual: number, paginasDia: number, hojeIso: string) {
  const restantes = Math.max(0, totalPaginas - paginaAtual)
  const dias = paginasDia > 0 ? Math.ceil(restantes / paginasDia) : 0
  return {
    restantes, dias, fim: restantes === 0 ? hojeIso : dias ? addDays(hojeIso, dias) : '',
    pct: totalPaginas > 0 ? Math.min(100, (paginaAtual / totalPaginas) * 100) : 0,
  }
}

// 11. Custo da rotina de beleza — custo por mês (30 dias).
export const belezaCustoMes = (precoCents: number, duraDias: number) =>
  duraDias > 0 ? Math.round((precoCents / duraDias) * 30) : 0

// 12. Viagem por dia.
export function viagemPorDia(metaCents: number, guardadoCents: number, dataViagemIso: string, hojeIso: string) {
  const faltaCents = Math.max(0, metaCents - guardadoCents)
  const dias = Math.max(0, diffDays(hojeIso, dataViagemIso))
  return {
    faltaCents, dias,
    porDiaCents: dias > 0 ? Math.ceil(faltaCents / dias) : faltaCents,
    porSemanaCents: dias > 0 ? Math.ceil(faltaCents / Math.max(1, dias / 7)) : faltaCents,
    pct: metaCents > 0 ? Math.min(100, (guardadoCents / metaCents) * 100) : 0,
  }
}

// 13. Preço da minha hora — (quer ganhar + custos) ÷ horas, já com imposto.
export function precoHora(queroMesCents: number, custosMesCents: number, horasMes: number, impostoPct = 0) {
  if (horasMes <= 0) return { horaCents: 0, diaria8hCents: 0 }
  const bruto = (queroMesCents + custosMesCents) / horasMes
  const horaCents = Math.round(bruto / Math.max(0.01, 1 - Math.min(90, Math.max(0, impostoPct)) / 100))
  return { horaCents, diaria8hCents: horaCents * 8 }
}

// 14. Descarrego de 3 min — organiza cada linha por palavra-chave.
const BRAIN_REGRAS: [string, string[]][] = [
  ['🐈 Jujuba', ['jujuba', 'gata', 'ração', 'racao', 'areia', 'veterinário', 'veterinario', 'vacina']],
  ['💰 Dinheiro', ['pagar', 'boleto', 'pix', 'conta', 'cartão', 'cartao', 'dinheiro', 'fatura', 'empréstimo', 'emprestimo', 'dívida', 'divida', 'comprar', 'preço', 'preco']],
  ['🏠 Casa', ['casa', 'apê', 'ape', 'apartamento', 'limpar', 'faxina', 'mercado', 'consertar', 'lâmpada', 'lampada', 'roupa']],
  ['💼 Trabalho', ['trabalho', 'cliente', 'freela', 'diarista', 'entrega', 'reunião', 'reuniao', 'chefe', 'serviço', 'servico']],
  ['❤️ Saúde', ['médico', 'medico', 'exame', 'remédio', 'remedio', 'academia', 'treino', 'joelho', 'dieta', 'sono']],
  ['📚 Estudos', ['estudar', 'curso', 'livro', 'aula', 'prova', 'ler']],
]
export function organizarDescarrego(texto: string): { texto: string; categoria: string }[] {
  return texto.split('\n').map((l) => l.trim()).filter(Boolean).map((linha) => {
    const low = linha.toLowerCase()
    const regra = BRAIN_REGRAS.find(([, palavras]) => palavras.some((p) => low.includes(p)))
    return { texto: linha, categoria: regra ? regra[0] : '📌 Outros' }
  })
}

// 15. Datas que importam — próxima ocorrência anual.
export function proximaDataAnual(dataIso: string, hojeIso: string) {
  if (!dateOk(dataIso) || !dateOk(hojeIso)) return { proxima: '', faltam: 0, anos: 0 }
  const [, m, d] = dataIso.split('-'); const anoHoje = Number(hojeIso.slice(0, 4))
  let proxima = `${anoHoje}-${m}-${d}`
  if (diffDays(hojeIso, proxima) < 0) proxima = `${anoHoje + 1}-${m}-${d}`
  return { proxima, faltam: diffDays(hojeIso, proxima), anos: Number(proxima.slice(0, 4)) - Number(dataIso.slice(0, 4)) }
}

// 16. Carteira da Jujuba.
export function jujubaResumo(itens: Categorias20State['jujuba'], mes: string, petId?: string) {
  const doMes = itens.filter((i) => i.data.slice(0, 7) === mes && (!petId || i.petId === petId))
  const totalMesCents = doMes.reduce((s2, i) => s2 + i.valorCents, 0)
  const porTipo: Record<string, number> = {}
  for (const i of doMes) porTipo[i.tipo] = (porTipo[i.tipo] || 0) + i.valorCents
  return { totalMesCents, porDiaCents: Math.round(totalMesCents / 30), porTipo, qtdMes: doMes.length }
}
export const racaoDias = (kg: number, gramasDia: number) =>
  gramasDia > 0 ? Math.floor((kg * 1000) / gramasDia) : 0

// 17 + 20. Médias cruzadas e correlação simples (Pearson).
const media = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
export function correlacao(xs: number[], ys: number[]): number {
  const pares = xs.map((x, i) => [x, ys[i]] as const).filter(([, y]) => typeof y === 'number')
  if (pares.length < 3) return 0
  const mx = media(pares.map((p) => p[0])); const my = media(pares.map((p) => p[1]))
  let num = 0, dx = 0, dy = 0
  for (const [x, y] of pares) { num += (x - mx) * (y - my); dx += (x - mx) ** 2; dy += (y - my) ** 2 }
  return dx && dy ? num / Math.sqrt(dx * dy) : 0
}
export function detoxResumo(logs: Categorias20State['detox']) {
  const muitaTela = logs.filter((l) => l.telaH >= 5); const poucaTela = logs.filter((l) => l.telaH < 5)
  const poucoSono = logs.filter((l) => l.sonoH > 0 && l.sonoH < 6); const bomSono = logs.filter((l) => l.sonoH >= 6)
  return {
    dias: logs.length,
    mediaTelaH: media(logs.map((l) => l.telaH)), mediaSonoH: media(logs.map((l) => l.sonoH)),
    mediaGastoCents: Math.round(media(logs.map((l) => l.gastoCents))),
    gastoMuitaTelaCents: Math.round(media(muitaTela.map((l) => l.gastoCents))),
    gastoPoucaTelaCents: Math.round(media(poucaTela.map((l) => l.gastoCents))),
    gastoPoucoSonoCents: Math.round(media(poucoSono.map((l) => l.gastoCents))),
    gastoBomSonoCents: Math.round(media(bomSono.map((l) => l.gastoCents))),
    corrTelaGasto: correlacao(logs.map((l) => l.telaH), logs.map((l) => l.gastoCents)),
  }
}
export function estresseResumo(logs: Categorias20State['estresse']) {
  const alto = logs.filter((l) => l.nivel >= 7); const baixo = logs.filter((l) => l.nivel <= 4)
  const mediaAlto = media(alto.map((l) => l.gastoCents)); const mediaBaixo = media(baixo.map((l) => l.gastoCents))
  return {
    dias: logs.length, diasAltos: alto.length, diasBaixos: baixo.length,
    mediaAltoCents: Math.round(mediaAlto), mediaBaixoCents: Math.round(mediaBaixo),
    diferencaPct: mediaBaixo > 0 ? ((mediaAlto - mediaBaixo) / mediaBaixo) * 100 : 0,
    corr: correlacao(logs.map((l) => l.nivel), logs.map((l) => l.gastoCents)),
  }
}

// 18. Garantias num toque.
export function garantiaStatus(compraIso: string, meses: number, hojeIso: string) {
  const fim = addMonths(compraIso, meses)
  const faltam = fim ? diffDays(hojeIso, fim) : 0
  return { fim, faltam, status: !fim ? 'sem-data' : faltam < 0 ? 'vencida' : faltam <= 30 ? 'acabando' : 'ativa' }
}

// 19. Portfólio KR.
export function portfolioResumo(itens: Categorias20State['portfolio']) {
  const comNota = itens.filter((i) => i.nota > 0)
  return {
    servicos: itens.length,
    totalCents: itens.reduce((s2, i) => s2 + i.valorCents, 0),
    clientes: new Set(itens.map((i) => i.cliente.trim().toLowerCase()).filter(Boolean)).size,
    notaMedia: media(comNota.map((i) => i.nota)),
  }
}
export function portfolioTexto(itens: Categorias20State['portfolio']): string {
  const r = portfolioResumo(itens)
  const linhas = [...itens].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 10)
    .map((i) => `• ${i.servico}${i.cliente ? ` — ${i.cliente}` : ''}${i.nota ? ` (${'⭐'.repeat(Math.round(i.nota))})` : ''}`)
  return [`👑 Portfólio KR — ${r.servicos} serviço(s) feito(s)${r.notaMedia ? ` · nota média ${r.notaMedia.toFixed(1)}/5` : ''}`, ...linhas].join('\n')
}

export const IDEIAS20: { id: string; categoria: string; titulo: string; emoji: string }[] = [
  { id: 'nao-comprar', categoria: 'Finanças', titulo: 'E se eu não comprar?', emoji: '🛑' },
  { id: 'dividas', categoria: 'Finanças', titulo: 'Termômetro das dívidas', emoji: '🌡️' },
  { id: 'joelho', categoria: 'Treino', titulo: 'Treino pelo joelho do dia', emoji: '🦵' },
  { id: 'proteina', categoria: 'Dieta', titulo: 'Proteína por real', emoji: '🥩' },
  { id: 'janela', categoria: 'Rotina', titulo: 'Janela de 10 minutos', emoji: '⏱️' },
  { id: 'carta', categoria: 'Dev. Pessoal', titulo: 'Carta pro eu de 90 dias', emoji: '✉️' },
  { id: 'exames', categoria: 'Saúde', titulo: 'Cofre de exames', emoji: '🩺' },
  { id: 'manutencao', categoria: 'Casa', titulo: 'Manutenção do apê', emoji: '🔧' },
  { id: 'flashcard', categoria: 'Estudos', titulo: 'Erro vira flashcard', emoji: '🃏' },
  { id: 'livro', categoria: 'Biblioteca', titulo: 'Termino em quantos dias?', emoji: '📖' },
  { id: 'beleza', categoria: 'Beleza', titulo: 'Custo da rotina', emoji: '🧴' },
  { id: 'viagem', categoria: 'Viagens', titulo: 'Viagem por dia', emoji: '✈️' },
  { id: 'hora', categoria: 'Carreira', titulo: 'Preço da minha hora', emoji: '⏰' },
  { id: 'descarrego', categoria: 'Mente', titulo: 'Descarrego de 3 min', emoji: '🧠' },
  { id: 'datas', categoria: 'Relações', titulo: 'Datas que importam', emoji: '🎂' },
  { id: 'jujuba', categoria: 'Pet', titulo: 'Carteira dos pets', emoji: '🐾' },
  { id: 'detox', categoria: 'Detox', titulo: 'Tela x sono x gasto', emoji: '📵' },
  { id: 'garantias', categoria: 'Casa', titulo: 'Garantias num toque', emoji: '🧾' },
  { id: 'portfolio', categoria: 'Carreira', titulo: 'Portfólio KR', emoji: '👑' },
  { id: 'estresse', categoria: 'Mente', titulo: 'Estresse x bolso', emoji: '😤' },
]
