import type { SupabaseClient } from '@supabase/supabase-js'
import { todayISO, uid, type AppData, type Tx, type TxType } from './lib'
import { addValeDedup, type MasterData } from './master'
import type { Extras } from './improvements'
import type { Planning2027 } from './planning2027'
import type { Carteira } from './carteira'

/**
 * Ponte WhatsApp → FINANCEKR PRO MAX (caixa de entrada na nuvem).
 *
 * Como funciona: a Pipa deposita os lançamentos do WhatsApp na tabela
 * kr_inbox do Supabase (pela função kr_add_entry, com senha secreta da
 * ponte). Quando o app abre logado (e-mail/senha), ele lê a caixa, mistura
 * com os dados do aparelho SEM apagar nem sobrescrever nada, e marca os
 * itens como lidos. Sem login/PIN local, nada muda: o app segue 100% local.
 *
 * Contratos de payload (o que a Pipa deposita):
 * - kind 'tx':   { id?, type, description, category, amountCents, date,
 *                  paid, dueDate?, accountId?, toAccountId? }
 * - kind 'vale': { date, amountCents, notes? }
 */

export interface InboxRow {
  id: string
  kind: 'tx' | 'vale'
  payload: unknown
  created_at?: string
}

export interface MergeResult {
  data: AppData
  master: MasterData
  /** Lançamentos novos que entraram de verdade. */
  addedTxs: number
  /** Vales novos que entraram de verdade. */
  addedVales: number
  /** Avisos de vale no mesmo dia com valor diferente (confirmar com ele). */
  valeWarnings: string[]
  /** Itens ignorados (duplicados ou payload inválido). */
  skipped: number
}

const TX_TYPES: TxType[] = ['receita', 'despesa', 'transferencia']
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

const asObject = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null

const asText = (v: unknown, fallback: string): string =>
  typeof v === 'string' && v.trim() ? v.trim() : fallback

const asCents = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : 0

const asDate = (v: unknown): string =>
  typeof v === 'string' && DATE_RE.test(v) ? v : todayISO()

/** Converte o payload depositado em um Tx válido, ou null se estiver quebrado. */
export function payloadToTx(payload: unknown): Tx | null {
  const p = asObject(payload)
  if (!p) return null
  const amountCents = asCents(p.amountCents)
  if (amountCents <= 0) return null
  const type = TX_TYPES.includes(p.type as TxType) ? (p.type as TxType) : 'despesa'
  const tx: Tx = {
    id: asText(p.id, uid()),
    type,
    description: asText(p.description, 'Lançamento do WhatsApp'),
    category: asText(p.category, 'Outros'),
    amountCents,
    date: asDate(p.date),
    paid: typeof p.paid === 'boolean' ? p.paid : true,
    createdAt: asText(p.createdAt, new Date().toISOString()),
  }
  if (typeof p.dueDate === 'string' && DATE_RE.test(p.dueDate)) tx.dueDate = p.dueDate
  if (typeof p.accountId === 'string' && p.accountId) tx.accountId = p.accountId
  if (typeof p.toAccountId === 'string' && p.toAccountId) tx.toAccountId = p.toAccountId
  return tx
}

/**
 * Mistura os itens da caixa de entrada com o estado atual.
 * Regra de ouro: NUNCA apaga nem sobrescreve dado local — só acrescenta
 * o que é novo. Anti-duplicata de lançamento: mesmo id OU mesma
 * descrição|valor|data (mesma regra da importação em 20 Melhorias).
 * Vale usa o addValeDedup que já existe (mesmo dia+valor não duplica;
 * mesmo dia com valor diferente entra separado e gera aviso).
 */
export function mergeInboxEntries(
  current: { data: AppData; master: MasterData },
  rows: InboxRow[],
): MergeResult {
  let data = current.data
  let master = current.master
  let addedTxs = 0
  let addedVales = 0
  let skipped = 0
  const valeWarnings: string[] = []

  const knownIds = new Set(data.txs.map((t) => t.id))
  const knownKeys = new Set(data.txs.map((t) => `${t.description}|${t.amountCents}|${t.date}`))
  const freshTxs: Tx[] = []

  for (const row of rows) {
    if (row.kind === 'tx') {
      const tx = payloadToTx(row.payload)
      if (!tx) { skipped += 1; continue }
      const key = `${tx.description}|${tx.amountCents}|${tx.date}`
      if (knownIds.has(tx.id) || knownKeys.has(key)) { skipped += 1; continue }
      knownIds.add(tx.id)
      knownKeys.add(key)
      freshTxs.push(tx)
      addedTxs += 1
    } else if (row.kind === 'vale') {
      const p = asObject(row.payload)
      const amountCents = p ? asCents(p.amountCents) : 0
      if (!p || amountCents <= 0) { skipped += 1; continue }
      const date = asDate(p.date)
      const result = addValeDedup(master.ultragaz, {
        date,
        amountCents,
        notes: asText(p.notes, 'Vale registrado pelo WhatsApp.'),
      })
      if (!result.added) { skipped += 1; continue }
      master = { ...master, ultragaz: result.ultragaz }
      addedVales += 1
      if (result.pendingConfirmation) {
        valeWarnings.push(
          `Vale de ${date.split('-').reverse().join('/')} entrou separado: já havia outro vale nesse dia. Confira na Empresa se são dois vales mesmo.`,
        )
      }
    } else {
      skipped += 1
    }
  }

  if (freshTxs.length) data = { ...data, txs: [...freshTxs, ...data.txs] }
  return { data, master, addedTxs, addedVales, valeWarnings, skipped }
}

/**
 * Lê a caixa de entrada, mistura e marca tudo como lido.
 * Retorna null quando não há nada pendente. Lança erro se a rede falhar
 * (quem chama decide: no app, falha de sync nunca trava o uso local).
 */
export async function pullInbox(
  supabase: SupabaseClient,
  userId: string,
  current: { data: AppData; master: MasterData },
): Promise<MergeResult | null> {
  const { data: rows, error } = await supabase
    .from('kr_inbox')
    .select('id, kind, payload, created_at')
    .eq('user_id', userId)
    .is('consumed_at', null)
    .order('created_at', { ascending: true })
  if (error) throw error
  if (!rows || rows.length === 0) return null

  const merged = mergeInboxEntries(current, rows as InboxRow[])

  const { error: updateError } = await supabase
    .from('kr_inbox')
    .update({ consumed_at: new Date().toISOString() })
    .in('id', (rows as InboxRow[]).map((r) => r.id))
  if (updateError) throw updateError

  return merged
}

/** Estado completo do app para o backup na nuvem (mesmo formato do backup JSON). */
export interface CloudState {
  app: 'financekr-pro-max'
  version: number
  exportedAt: string
  data: AppData
  extras: Extras
  master: MasterData
  planning2027: Planning2027
  carteira: Carteira
  settings?: unknown
  meuDia?: unknown
  radio?: Record<string, string | null>
}

/** Salva (ou atualiza) o backup do estado na nuvem. Só o dono lê (RLS). */
export async function pushStateBackup(
  supabase: SupabaseClient,
  userId: string,
  state: CloudState,
): Promise<void> {
  const { error } = await supabase
    .from('financekr_state')
    .upsert(
      { user_id: userId, state, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    )
  if (error) throw error
}
