/**
 * Carteira KR — Financial Intelligence 2027–2030.
 *
 * PRIVACIDADE: nenhum saldo pessoal fica no código publicado (GitHub Pages é
 * público). O catálogo abaixo só tem os NOMES das contas, sem valores.
 * Os saldos entram no aparelho dele por importação local (arquivo ou código
 * colado na tela da Carteira KR) e ficam só no localStorage/backup dele.
 */
export interface WalletAccount { id: string; nome: string; tipo: string; grupo: 'fisica' | 'digital'; classe: 'disponivel' | 'investimento' | 'reserva'; cor: string; saldoCents: number | null; limiteCents: number; conferir?: boolean; arquivada?: boolean; atualizadoEm?: string }
export interface WalletMove { id: string; tipo: 'deposito' | 'retirada' | 'transferencia' | 'ajuste'; de?: string; para?: string; valorCents: number; obs: string; data: string }
export interface Carteira { accounts: WalletAccount[]; moves: WalletMove[]; hide: boolean }

const a = (id: string, nome: string, tipo: string, grupo: WalletAccount['grupo'], classe: WalletAccount['classe'], cor: string): WalletAccount =>
  ({ id, nome, tipo, grupo, classe, cor, saldoCents: null, limiteCents: 0, conferir: true })

/** Catálogo de contas (só nomes, SEM saldos). Saldo começa "não informado". */
export const CARTEIRA_CATALOGO: WalletAccount[] = [
  a('fisica', 'Carteira física', 'Dinheiro em espécie', 'fisica', 'disponivel', '#10b981'),
  a('mp', 'Mercado Pago', 'Conta digital', 'digital', 'disponivel', '#009ee3'),
  a('mp-cofrinhos', 'Mercado Pago', 'Cofrinhos', 'digital', 'reserva', '#009ee3'),
  a('caixa-poupanca', 'Caixa', 'Poupança', 'digital', 'reserva', '#005ca9'),
  a('caixa-habitacao', 'Caixa', 'Conta corrente habitação', 'digital', 'disponivel', '#005ca9'),
  a('santander', 'Santander', 'Conta bancária', 'digital', 'disponivel', '#ec0000'),
  a('nubank', 'Nubank', 'Conta digital', 'digital', 'disponivel', '#8a05be'),
  a('nu-reserva1', 'Nubank', 'Reserva 1', 'digital', 'reserva', '#8a05be'),
  a('nu-reserva2', 'Nubank', 'Reserva 2', 'digital', 'reserva', '#8a05be'),
  a('itau-invest', 'Itaú', 'Investimentos ⚠️ conferir', 'digital', 'investimento', '#ec7000'),
  a('inter', 'Inter', 'Conta bancária', 'digital', 'disponivel', '#ff7a00'),
  a('c6', 'C6 Bank', 'Conta digital', 'digital', 'disponivel', '#242424'),
  a('picpay', 'PicPay', 'Conta digital', 'digital', 'disponivel', '#21c25e'),
  a('caixa-tem', 'Caixa Tem', 'Conta digital', 'digital', 'disponivel', '#005ca9'),
  a('pagbank', 'PagBank', 'Conta digital', 'digital', 'disponivel', '#00b04f'),
  a('recargapay', 'Recarga Pay', 'Conta digital', 'digital', 'disponivel', '#7c3aed'),
  a('99pay', '99 Pay', 'Conta digital', 'digital', 'disponivel', '#eab308'),
  a('infinipay', 'InfiniPay', 'Conta digital', 'digital', 'disponivel', '#0ea5e9'),
]

export const seedCarteira = (): Carteira => ({
  hide: false, moves: [],
  accounts: CARTEIRA_CATALOGO.map((x) => ({ ...x })),
})

const numOrNull = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null

/**
 * Repara o estado salvo no aparelho:
 * - garante TODAS as contas do catálogo (física + cada banco digital),
 *   mesmo se o estado antigo veio vazio, zerado ou sem grupo válido
 *   (era isso que deixava os cards "Carteira Física"/"Bancos Digitais"
 *   vazios e o total em R$ 0,00);
 * - preserva saldos/limites/movimentações já salvos e contas criadas por ele;
 * - se TODAS estavam arquivadas (estado quebrado), desarquiva.
 */
export function normalizeCarteira(raw: unknown): Carteira {
  if (!raw || typeof raw !== 'object') return seedCarteira()
  const c = raw as Partial<Carteira>
  const salvas = Array.isArray(c.accounts) ? c.accounts.filter((x) => x && typeof x === 'object') : []
  const porId = new Map(salvas.filter((x) => typeof x.id === 'string').map((x) => [x.id, x]))
  const catalogo: WalletAccount[] = CARTEIRA_CATALOGO.map((base) => {
    const s = porId.get(base.id)
    if (!s) return { ...base }
    return {
      ...base,
      saldoCents: numOrNull(s.saldoCents),
      limiteCents: numOrNull(s.limiteCents) ?? 0,
      conferir: s.conferir !== false,
      arquivada: Boolean(s.arquivada),
      atualizadoEm: typeof s.atualizadoEm === 'string' ? s.atualizadoEm : undefined,
    }
  })
  const idsCatalogo = new Set(CARTEIRA_CATALOGO.map((x) => x.id))
  const extras: WalletAccount[] = salvas
    .filter((x) => typeof x.id === 'string' && !idsCatalogo.has(x.id) && typeof x.nome === 'string' && x.nome.trim())
    .map((x) => ({
      id: x.id, nome: x.nome, tipo: typeof x.tipo === 'string' ? x.tipo : 'Conta',
      grupo: x.grupo === 'fisica' ? 'fisica' as const : 'digital' as const,
      classe: x.classe === 'investimento' || x.classe === 'reserva' ? x.classe : 'disponivel' as const,
      cor: typeof x.cor === 'string' ? x.cor : '#10b981',
      saldoCents: numOrNull(x.saldoCents), limiteCents: numOrNull(x.limiteCents) ?? 0,
      conferir: Boolean(x.conferir), arquivada: Boolean(x.arquivada),
      atualizadoEm: typeof x.atualizadoEm === 'string' ? x.atualizadoEm : undefined,
    }))
  let accounts = [...catalogo, ...extras]
  // Estado quebrado: tudo que estava salvo arquivado = cards vazios na tela.
  if (salvas.length && salvas.every((x) => x.arquivada)) {
    accounts = accounts.map((x) => ({ ...x, arquivada: false }))
  }
  return {
    accounts,
    moves: Array.isArray(c.moves) ? c.moves.filter((m) => m && typeof m === 'object') : [],
    hide: Boolean(c.hide),
  }
}

export const walletTotals = (c: Carteira) => {
  const ativas = c.accounts.filter((x) => !x.arquivada)
  const soma = (f: (x: WalletAccount) => boolean) => ativas.filter(f).reduce((s, x) => s + (x.saldoCents || 0), 0)
  return {
    total: soma(() => true),
    fisica: soma((x) => x.grupo === 'fisica'),
    digital: soma((x) => x.grupo === 'digital'),
    disponivel: soma((x) => x.classe === 'disponivel'),
    investimentos: soma((x) => x.classe === 'investimento'),
    reservas: soma((x) => x.classe === 'reserva'),
    limites: ativas.reduce((s, x) => s + (x.limiteCents || 0), 0),
    naoInformados: ativas.filter((x) => x.saldoCents === null).length,
    informados: ativas.filter((x) => x.saldoCents !== null).length,
  }
}

/**
 * Zera TODOS os saldos (carteira física + cada banco digital, inclusive
 * contas arquivadas e criadas por ele) para ele lançar os valores reais.
 * Mantém contas, limites (limite não é saldo) e o histórico; registra o
 * zeramento no histórico. Só roda depois da confirmação na tela.
 */
export function zeroCarteira(c: Carteira, data: string, makeId: () => string): Carteira {
  const atual = normalizeCarteira(c)
  return {
    ...atual,
    accounts: atual.accounts.map((x) => ({ ...x, saldoCents: 0, conferir: false, atualizadoEm: data })),
    moves: [{
      id: makeId(), tipo: 'ajuste' as const, valorCents: 0, data,
      obs: '🧹 Carteira zerada por você — todos os saldos em R$ 0,00 para lançar os valores reais',
    }, ...atual.moves],
  }
}

/**
 * Altera o saldo de UMA conta (salvamento automático ao sair do campo).
 * Registra no histórico só quando o valor realmente muda.
 */
export function updateAccountBalance(c: Carteira, id: string, saldoCents: number, data: string, makeId: () => string): Carteira {
  const conta = c.accounts.find((x) => x.id === id)
  if (!conta || conta.saldoCents === saldoCents) {
    return conta ? { ...c, accounts: c.accounts.map((x) => x.id === id ? { ...x, conferir: false } : x) } : c
  }
  const ajustada = applyMove(c, {
    id: makeId(), tipo: 'ajuste', para: id, valorCents: saldoCents, data,
    obs: `Saldo atualizado — ${conta.nome} · ${conta.tipo}`,
  })
  return { ...ajustada, accounts: ajustada.accounts.map((x) => x.id === id ? { ...x, conferir: false, atualizadoEm: data } : x) }
}

// ── Persistência neste aparelho (localStorage) ─────────────────────────────
// Grava NA HORA (sem esperar efeito/render) e lê de volta para conferir:
// se a gravação falhar (ex.: armazenamento cheio), retorna false e a tela
// avisa, em vez de fingir que salvou e perder tudo ao recarregar.
export const CARTEIRA_STORAGE_KEY = 'financekr-carteira-v1'
export interface CarteiraStorage { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void }

export function saveCarteiraToStorage(storage: CarteiraStorage, c: Carteira): boolean {
  try {
    const texto = JSON.stringify(c)
    storage.setItem(CARTEIRA_STORAGE_KEY, texto)
    return storage.getItem(CARTEIRA_STORAGE_KEY) === texto
  } catch { return false }
}

export function loadCarteiraFromStorage(storage: CarteiraStorage): Carteira {
  try {
    const raw = storage.getItem(CARTEIRA_STORAGE_KEY)
    return normalizeCarteira(raw ? JSON.parse(raw) : null)
  } catch { return seedCarteira() }
}

/** Transferência interna não é receita nem despesa: total não muda. */
export function applyMove(c: Carteira, m: WalletMove): Carteira {
  const accounts = c.accounts.map((x) => {
    let saldo = x.saldoCents || 0
    if ((m.tipo === 'retirada' || m.tipo === 'transferencia') && m.de === x.id) saldo -= m.valorCents
    if ((m.tipo === 'deposito' || m.tipo === 'transferencia') && m.para === x.id) saldo += m.valorCents
    if (m.tipo === 'ajuste' && m.para === x.id) saldo = m.valorCents
    return saldo === (x.saldoCents || 0) && x.saldoCents !== null ? x : { ...x, saldoCents: saldo, atualizadoEm: m.data }
  })
  return { ...c, accounts, moves: [m, ...c.moves] }
}

// ── Importação local de saldos (arquivo privado ou código colado) ───────────
// Formatos aceitos:
// 1) { "app": "financekr-carteira-import", "version": 1,
//      "accounts": [{ "id": "fisica", "saldoCents": 12345 }, ...] }
// 2) { "accounts": [{ "id": "fisica", "saldo": 123.45 }] }   (saldo em reais)
// 3) backup completo do app: { "carteira": { "accounts": [...] } }
// 4) mapa simples em reais: { "fisica": 123.45, "nubank": 67.89 }
// Nada é enviado para servidor: a leitura acontece só neste aparelho.
export interface CarteiraImportEntry { id: string; saldoCents: number }

const centsDe = (item: Record<string, unknown>): number | null => {
  if (typeof item.saldoCents === 'number' && Number.isFinite(item.saldoCents)) return Math.round(item.saldoCents)
  if (typeof item.saldo === 'number' && Number.isFinite(item.saldo)) return Math.round(item.saldo * 100)
  return null
}

export function parseCarteiraImport(text: string, idsValidos?: Set<string>): CarteiraImportEntry[] {
  const limpo = (text || '').trim()
  if (!limpo) throw new Error('Cole o código ou escolha o arquivo de saldos primeiro.')
  let parsed: unknown
  try { parsed = JSON.parse(limpo) } catch { throw new Error('Não consegui ler esse código/arquivo. Confira se copiou ele inteiro.') }
  if (!parsed || typeof parsed !== 'object') throw new Error('Formato não reconhecido.')
  const root = parsed as Record<string, unknown>
  const carteiraObj = (root.carteira && typeof root.carteira === 'object' ? root.carteira : root) as Record<string, unknown>
  const entries: CarteiraImportEntry[] = []
  if (Array.isArray(carteiraObj.accounts)) {
    for (const item of carteiraObj.accounts) {
      if (!item || typeof item !== 'object') continue
      const it = item as Record<string, unknown>
      const cents = centsDe(it)
      if (typeof it.id === 'string' && cents !== null) entries.push({ id: it.id, saldoCents: cents })
    }
  } else {
    for (const [id, v] of Object.entries(root)) {
      if (typeof v === 'number' && Number.isFinite(v)) entries.push({ id, saldoCents: Math.round(v * 100) })
    }
  }
  const validos = idsValidos ?? new Set(CARTEIRA_CATALOGO.map((x) => x.id))
  const filtradas = entries.filter((e) => validos.has(e.id))
  if (!filtradas.length) throw new Error('Nenhuma conta conhecida nesse arquivo/código. Nada foi alterado.')
  // Último valor de cada conta vence, sem duplicar.
  return [...new Map(filtradas.map((e) => [e.id, e])).values()]
}

/** Aplica a importação: grava cada saldo, marca "conferir" e registra no histórico. */
export function applyCarteiraImport(c: Carteira, entries: CarteiraImportEntry[], data: string, makeId: () => string): Carteira {
  let atual = normalizeCarteira(c)
  for (const e of entries) {
    const conta = atual.accounts.find((x) => x.id === e.id)
    if (!conta) continue
    atual = applyMove(atual, {
      id: makeId(), tipo: 'ajuste', para: e.id, valorCents: e.saldoCents, data,
      obs: `Importação local de saldos — ${conta.nome} · ${conta.tipo} (conferir)`,
    })
    atual = { ...atual, accounts: atual.accounts.map((x) => x.id === e.id ? { ...x, conferir: true, arquivada: false, atualizadoEm: data } : x) }
  }
  return atual
}
