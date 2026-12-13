export type TxType = 'receita' | 'despesa' | 'transferencia'
export type TxStatus = 'pago' | 'a_vencer' | 'vencido'

export interface Account { id: string; name: string; kind: string; balanceCents: number; color: string }
export interface Tx {
  id: string; type: TxType; description: string; category: string;
  amountCents: number; date: string; dueDate?: string; paid: boolean;
  accountId?: string; toAccountId?: string; createdAt: string;
}
export interface Pot { id: string; name: string; emoji: string; goalCents: number; savedCents: number }
export interface AppData { accounts: Account[]; txs: Tx[]; pots: Pot[] }

export const CATEGORIES = [
  'Alimentação','Aluguel','Moto','Apartamento','Cartão Caixa','Cartão Nubank','Cartão Mercado Pago',
  'Cartão PicPay','Cartão Itaú','Cartão Santander','Cartão Inter','Cartão Koin','Caixa Habitação',
  'Caixa Conta Corrente','Caixa Débito','Lazer','Estudo','Farmácia','Transporte','Mercado','Moradia',
  'Contas','Saúde','Assinaturas','Vestuário','Beleza e Cuidados','Casa e Manutenção','Pets','Viagem',
  'Presentes e Doações','Impostos e Taxas','Investimentos','Trabalho','Vendas','Salário','Outros',
]
export const BANK_KINDS = ['Caixa Poupança','Caixa Habitação','Caixa Tem','Itaú','Inter','Mercado Pago','PicPay','Nubank','Santander','C6','Carteira (dinheiro)','Outro']

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
export const brl = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const parseMoney = (s: string): number => {
  const clean = s.replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.')
  const v = parseFloat(clean)
  return Number.isFinite(v) ? Math.round(v * 100) : 0
}
export const todayISO = () => new Date().toISOString().slice(0, 10)
export const monthKey = (iso: string) => iso.slice(0, 7)

export function txStatus(tx: Tx, today = todayISO()): TxStatus {
  if (tx.paid) return 'pago'
  const due = tx.dueDate || tx.date
  return due < today ? 'vencido' : 'a_vencer'
}

export function monthTotals(txs: Tx[], month: string) {
  let receitas = 0, despesas = 0, despesasPagas = 0, aPagar = 0
  for (const t of txs) {
    if (t.type === 'transferencia') continue
    if (monthKey(t.date) !== month) continue
    if (t.type === 'receita') receitas += t.amountCents
    else {
      despesas += t.amountCents
      if (t.paid) despesasPagas += t.amountCents; else aPagar += t.amountCents
    }
  }
  return { receitas, despesas, despesasPagas, aPagar, saldoMes: receitas - despesas }
}

export function categoryTotals(txs: Tx[], month: string) {
  const map = new Map<string, number>()
  for (const t of txs) {
    if (t.type !== 'despesa' || monthKey(t.date) !== month) continue
    map.set(t.category, (map.get(t.category) || 0) + t.amountCents)
  }
  return [...map.entries()].map(([category, cents]) => ({ category, cents })).sort((a, b) => b.cents - a.cents)
}

/** Aplica o efeito de um lançamento nos saldos das contas. Transferência move sem virar receita/despesa. */
export function applyTxToAccounts(accounts: Account[], tx: Tx, sign: 1 | -1): Account[] {
  return accounts.map((a) => {
    let delta = 0
    if (tx.type === 'receita' && a.id === tx.accountId) delta = tx.amountCents
    if (tx.type === 'despesa' && a.id === tx.accountId && tx.paid) delta = -tx.amountCents
    if (tx.type === 'transferencia') {
      if (a.id === tx.accountId) delta = -tx.amountCents
      if (a.id === tx.toAccountId) delta = tx.amountCents
    }
    return delta ? { ...a, balanceCents: a.balanceCents + sign * delta } : a
  })
}

export const totalBalance = (accounts: Account[]) => accounts.reduce((s, a) => s + a.balanceCents, 0)
export const reserveTotal = (pots: Pot[]) => pots.reduce((s, p) => s + p.savedCents, 0)
export const potProgress = (p: Pot) => (p.goalCents > 0 ? Math.min(100, Math.round((p.savedCents / p.goalCents) * 100)) : 0)

export async function hashPin(pin: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('financekr:' + pin))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Sons arcade originais via WebAudio (sem amostras protegidas), um por ação. */
export type SoundKind = 'moedas' | 'depositar' | 'divida' | 'pagamento' | 'botao' | 'retirar' | 'erro'
const SOUND_NOTES: Record<SoundKind, { notes: number[]; type: OscillatorType; step: number }> = {
  moedas: { notes: [1568, 2093, 2637, 3136], type: 'triangle', step: 0.07 },
  depositar: { notes: [880, 1175, 1568, 2093, 2637], type: 'square', step: 0.06 },
  divida: { notes: [392, 330, 262], type: 'sawtooth', step: 0.13 },
  pagamento: { notes: [1047, 1319, 1568, 2093], type: 'triangle', step: 0.09 },
  botao: { notes: [1320], type: 'square', step: 0.05 },
  retirar: { notes: [2093, 1568, 1175, 880], type: 'triangle', step: 0.06 },
  erro: { notes: [220, 185], type: 'sawtooth', step: 0.12 },
}
export function playSound(kind: SoundKind = 'moedas') {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    const { notes, type, step } = SOUND_NOTES[kind]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator(); const gain = ctx.createGain()
      osc.type = type; osc.frequency.value = freq
      const t = ctx.currentTime + i * step
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(kind === 'botao' ? 0.06 : 0.15, t + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32)
      osc.connect(gain).connect(ctx.destination); osc.start(t); osc.stop(t + 0.36)
    })
  } catch { /* som é opcional */ }
}
export function playMoneySound() { playSound('moedas') }
