// ── 💡 10 Ideias Novas + QR Pix (aprovadas pelo Kleyton em 15/12/2026) ──────
// Radar de gasolina, cobrança duplicada, negociador, bairros que pagam,
// cronômetro freelancer, recibo/QR Pix, vistoria das chaves, diário de
// decisões, radar de renda da semana e hora extra x descanso.
// Tudo fica no aparelho (master.ideiasNovas → backup dele). Chaves Pix
// NUNCA vão para o código público: ele digita e ficam só no celular.
import type { Tx } from './lib'
import { addDaysISO, diffDays, holidayOn, parseISO, WEEKDAYS } from './taskline'

export interface GasPrice { id: string; station: string; place: string; priceCents: number; date: string }
export interface Negotiation { id: string; bill: string; currentCents: number; targetCents: number; savedCents: number; date: string; done: boolean }
export interface BairroJob { id: string; bairro: string; receivedCents: number; minutes: number; travelCents: number; date: string }
export interface TimerRecord { id: string; label: string; minutes: number; receivedCents: number; date: string }
export interface Decision { id: string; title: string; amountCents: number; reason: string; date: string; review: '' | 'valeu' | 'arrependeu' }
export interface IdeiasNovasState {
  gas: GasPrice[]; tankLiters: number
  negotiations: Negotiation[]
  bairroJobs: BairroJob[]
  timer: { label: string; startedAt: string; accumulatedSec: number; running: boolean }
  timerRecords: TimerRecord[]
  vistoria: Record<string, boolean>; vistoriaNotes: string
  decisions: Decision[]
  pixKeys: Record<string, string>; pixName: string; pixCity: string
}
export const emptyIdeiasNovas: IdeiasNovasState = {
  gas: [], tankLiters: 40, negotiations: [], bairroJobs: [],
  timer: { label: '', startedAt: '', accumulatedSec: 0, running: false },
  timerRecords: [], vistoria: {}, vistoriaNotes: '', decisions: [],
  pixKeys: {}, pixName: 'KLEYTON RODRIGUES', pixCity: 'SAO PAULO',
}
export function normalizeIdeiasNovas(raw: unknown): IdeiasNovasState {
  const r = (raw || {}) as Partial<IdeiasNovasState>
  return {
    ...emptyIdeiasNovas, ...r,
    gas: Array.isArray(r.gas) ? r.gas : [],
    negotiations: Array.isArray(r.negotiations) ? r.negotiations : [],
    bairroJobs: Array.isArray(r.bairroJobs) ? r.bairroJobs : [],
    timer: { ...emptyIdeiasNovas.timer, ...(r.timer || {}) },
    timerRecords: Array.isArray(r.timerRecords) ? r.timerRecords : [],
    vistoria: r.vistoria && typeof r.vistoria === 'object' ? r.vistoria : {},
    decisions: Array.isArray(r.decisions) ? r.decisions : [],
    pixKeys: r.pixKeys && typeof r.pixKeys === 'object' ? r.pixKeys : {},
  }
}

// 1) Radar de gasolina: mais barato e economia por tanque
export function gasRanking(gas: GasPrice[], tankLiters: number) {
  const sorted = [...gas].filter((g) => g.priceCents > 0).sort((a, b) => a.priceCents - b.priceCents)
  const best = sorted[0]; const worst = sorted[sorted.length - 1]
  return {
    sorted, best, worst,
    savingPerTankCents: best && worst && sorted.length > 1 ? Math.round((worst.priceCents - best.priceCents) * tankLiters) : 0,
  }
}

// 2) Detector de cobrança duplicada: mesmo valor, até 3 dias, descrição parecida
export interface DuplicatePair { a: Tx; b: Tx; daysApart: number }
const normDesc = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '').trim()
export function findDuplicates(txs: Tx[]): DuplicatePair[] {
  const paid = txs.filter((t) => t.type === 'despesa' && t.amountCents > 0)
    .sort((a, b) => a.date.localeCompare(b.date))
  const out: DuplicatePair[] = []
  for (let i = 0; i < paid.length; i++) for (let j = i + 1; j < paid.length; j++) {
    const a = paid[i]; const b = paid[j]
    const days = Math.abs(diffDays(a.date, b.date))
    if (days > 3) break
    if (a.amountCents !== b.amountCents || a.id === b.id) continue
    const da = normDesc(a.description); const db = normDesc(b.description)
    const similar = da === db || da.includes(db) || db.includes(da) ||
      da.split(' ').filter((w) => w.length > 3 && db.includes(w)).length >= 1
    if (similar) out.push({ a, b, daysApart: days })
  }
  return out.slice(0, 20)
}

// 3) Negociador: roteiro pronto
export const negotiationScript = (bill: string, current: string, target: string) =>
  `Olá! Sou cliente e pago ${current} por mês em ${bill}. Vi ofertas melhores e queria continuar com vocês: conseguem baixar para ${target}? Se não der, vou precisar cancelar e migrar. Pode verificar uma condição de retenção para mim?`

// 4) Bairros que pagam: lucro por hora (recebido − deslocamento)
export function bairroRanking(jobs: BairroJob[]) {
  const map = new Map<string, { bairro: string; profitCents: number; minutes: number; count: number }>()
  for (const j of jobs) {
    const key = j.bairro.trim().toLowerCase(); if (!key) continue
    const cur = map.get(key) || { bairro: j.bairro.trim(), profitCents: 0, minutes: 0, count: 0 }
    cur.profitCents += j.receivedCents - j.travelCents; cur.minutes += j.minutes; cur.count++
    map.set(key, cur)
  }
  return [...map.values()]
    .map((b) => ({ ...b, perHourCents: b.minutes > 0 ? Math.round((b.profitCents / b.minutes) * 60) : 0 }))
    .sort((a, b) => b.perHourCents - a.perHourCents)
}

// 5) Cronômetro freelancer
export function timerElapsedSec(timer: IdeiasNovasState['timer'], now = Date.now()): number {
  if (!timer.running || !timer.startedAt) return timer.accumulatedSec
  return timer.accumulatedSec + Math.max(0, Math.floor((now - new Date(timer.startedAt).getTime()) / 1000))
}
export const perHourCents = (receivedCents: number, minutes: number) =>
  minutes > 0 ? Math.round((receivedCents / minutes) * 60) : 0

// 7) Vistoria das chaves
export const VISTORIA_ROOMS = [
  'Sala — paredes e pintura', 'Sala — piso e rodapé', 'Cozinha — pia e bancada', 'Cozinha — torneira e vazamento',
  'Banheiro — vaso e descarga', 'Banheiro — chuveiro e ralo', 'Quarto — janela e fechadura', 'Porta de entrada e chaves',
  'Tomadas e interruptores', 'Quadro de energia', 'Área de serviço / tanque', 'Vaga e áreas comuns',
]

// 8) Diário de decisões: revisão 7 dias depois
export const decisionReviewDue = (d: Decision, today: string) =>
  !d.review && diffDays(d.date, today) >= 7

// 9) Radar de renda da semana: próximos 7 dias, domingo/feriado = chance de bico/diária
export interface WeekDayChance { date: string; weekday: string; label: string; chance: boolean }
export function weekChances(today: string): WeekDayChance[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDaysISO(today, i)
    const dow = parseISO(date).getDay()
    const hol = holidayOn(date)
    const chance = dow === 0 || dow === 6 || !!hol
    return {
      date, weekday: WEEKDAYS[dow], chance,
      label: hol ? `🎉 ${hol.name}${hol.official ? '' : ' (facultativo — confirmar)'}` : dow === 0 ? 'domingo — diária/bico' : dow === 6 ? 'sábado — bico' : 'dia de trabalho',
    }
  })
}

// 10) Hora extra x descanso
export function overtimeAdvice(gainCents: number, hours: number, sleepHours: number) {
  const perHour = hours > 0 ? Math.round(gainCents / hours) : 0
  const tired = sleepHours > 0 && sleepHours < 6
  return {
    perHourCents: perHour, tired,
    message: tired
      ? '⚠️ Sono curto: o ganho por hora cai e o risco de erro/acidente sobe. Descanso também é investimento.'
      : '✅ Sono ok: se o valor por hora compensar e não matar o treino, vale pegar.',
  }
}
