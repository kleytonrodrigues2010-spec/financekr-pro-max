/** Carteira KR — Financial Intelligence 2027–2030. Saldos históricos editáveis, conferir. */
export interface WalletAccount { id: string; nome: string; tipo: string; grupo: 'fisica' | 'digital'; classe: 'disponivel' | 'investimento' | 'reserva'; cor: string; saldoCents: number | null; limiteCents: number; conferir?: boolean; arquivada?: boolean; atualizadoEm?: string }
export interface WalletMove { id: string; tipo: 'deposito' | 'retirada' | 'transferencia' | 'ajuste'; de?: string; para?: string; valorCents: number; obs: string; data: string }
export interface Carteira { accounts: WalletAccount[]; moves: WalletMove[]; hide: boolean }
const a = (id: string, nome: string, tipo: string, grupo: WalletAccount['grupo'], classe: WalletAccount['classe'], cor: string, saldoCents: number | null, conferir = true): WalletAccount =>
  ({ id, nome, tipo, grupo, classe, cor, saldoCents, limiteCents: 0, conferir })
export const seedCarteira = (): Carteira => ({
  hide: false, moves: [],
  accounts: [
    a('fisica', 'Carteira física', 'Dinheiro em espécie', 'fisica', 'disponivel', '#10b981', 35000),
    a('mp', 'Mercado Pago', 'Conta digital', 'digital', 'disponivel', '#009ee3', 31953),
    a('mp-cofrinhos', 'Mercado Pago', 'Cofrinhos', 'digital', 'reserva', '#009ee3', 42280),
    a('caixa-poupanca', 'Caixa', 'Poupança', 'digital', 'reserva', '#005ca9', 197074),
    a('caixa-habitacao', 'Caixa', 'Conta corrente habitação', 'digital', 'disponivel', '#005ca9', 4350),
    a('santander', 'Santander', 'Conta bancária', 'digital', 'disponivel', '#ec0000', 3042),
    a('nubank', 'Nubank', 'Conta digital', 'digital', 'disponivel', '#8a05be', 35204),
    a('nu-reserva1', 'Nubank', 'Reserva 1', 'digital', 'reserva', '#8a05be', 13500),
    a('nu-reserva2', 'Nubank', 'Reserva 2', 'digital', 'reserva', '#8a05be', 20000),
    a('itau-invest', 'Itaú', 'Investimentos ⚠️ divergente, conferir', 'digital', 'investimento', '#ec7000', 85657),
    a('inter', 'Inter', 'Conta bancária', 'digital', 'disponivel', '#ff7a00', 0),
    a('c6', 'C6 Bank', 'Conta digital', 'digital', 'disponivel', '#242424', 0),
    a('picpay', 'PicPay', 'Conta digital · não informado', 'digital', 'disponivel', '#21c25e', null),
    a('caixa-tem', 'Caixa Tem', 'Conta digital · não informado', 'digital', 'disponivel', '#005ca9', null),
  ],
})
export function normalizeCarteira(raw: unknown): Carteira {
  if (!raw || typeof raw !== 'object') return seedCarteira()
  const c = raw as Partial<Carteira>
  if (!Array.isArray(c.accounts) || !c.accounts.length) return seedCarteira()
  return { accounts: c.accounts, moves: Array.isArray(c.moves) ? c.moves : [], hide: Boolean(c.hide) }
}
export const walletTotals = (c: Carteira) => {
  const ativas = c.accounts.filter((x) => !x.arquivada)
  const soma = (f: (x: WalletAccount) => boolean) => ativas.filter(f).reduce((s, x) => s + (x.saldoCents || 0), 0)
  return {
    total: soma(() => true), disponivel: soma((x) => x.classe === 'disponivel'),
    investimentos: soma((x) => x.classe === 'investimento'), reservas: soma((x) => x.classe === 'reserva'),
    limites: ativas.reduce((s, x) => s + (x.limiteCents || 0), 0),
    naoInformados: ativas.filter((x) => x.saldoCents === null).length,
  }
}
/** Transferência interna não é receita nem despesa: total não muda. */
export function applyMove(c: Carteira, m: WalletMove): Carteira {
  const accounts = c.accounts.map((x) => {
    let saldo = x.saldoCents || 0
    if ((m.tipo === 'retirada' || m.tipo === 'transferencia') && m.de === x.id) saldo -= m.valorCents
    if ((m.tipo === 'deposito' || m.tipo === 'transferencia') && m.para === x.id) saldo += m.valorCents
    if (m.tipo === 'ajuste' && m.para === x.id) saldo = m.valorCents
    return saldo === (x.saldoCents || 0) ? x : { ...x, saldoCents: saldo, atualizadoEm: m.data }
  })
  return { ...c, accounts, moves: [m, ...c.moves] }
}
