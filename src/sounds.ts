/** Super Mario Sound Engine 2027 — 28 eventos, 5 pacotes, WebAudio original offline.
 * Sem amostras/trilhas protegidas: tudo sintetizado. Contexto único retomado a
 * cada toque (iPhone/Safari nasce suspenso). Preferências salvas no aparelho. */

export type SoundEvent =
  | 'receita' | 'despesa' | 'pix-recebido' | 'pix-enviado' | 'dinheiro'
  | 'credito' | 'debito' | 'conta-paga' | 'a-vencer' | 'vencida'
  | 'aporte' | 'retirada' | 'renda-extra' | 'entrega' | 'meta'
  | 'dividendo' | 'salvo' | 'erro' | 'licao' | 'treino'
  | 'divida-quitada' | 'parcela-paga' | 'saldo-atualizado' | 'transferencia-bancos'
  | 'amortizacao-apartamento' | 'desafio-52' | 'backup' | 'botao-interface'
/** Nomes antigos usados no app, mapeados para os eventos novos. */
export type LegacySound = 'moedas' | 'depositar' | 'divida' | 'pagamento' | 'botao' | 'retirar' | 'sininho' | 'concluir'
export type AnySound = SoundEvent | LegacySound
export type SoundPack = 'mario' | 'tio-patinhas' | 'cash-register' | 'arcade-pro' | 'kr-premium' | 'miami-neon' | 'sino-ouro' | 'retro-8bit' | 'chuva-mar'

export const SOUND_EVENTS: { id: SoundEvent; label: string; desc: string }[] = [
  { id: 'receita', label: '💰 Receita', desc: 'Moedas sendo coletadas' },
  { id: 'despesa', label: '💸 Despesa', desc: 'Moeda saindo' },
  { id: 'pix-recebido', label: '🤑 Pix recebido', desc: 'Caixa registradora e moedas' },
  { id: 'pix-enviado', label: '📤 Pix enviado', desc: 'Transferência rápida' },
  { id: 'dinheiro', label: '💵 Dinheiro', desc: 'Contagem de moedas' },
  { id: 'credito', label: '💳 Cartão de crédito', desc: 'Confirmação eletrônica' },
  { id: 'debito', label: '💳 Cartão de débito', desc: 'Pagamento rápido' },
  { id: 'conta-paga', label: '🟢 Conta paga', desc: 'Vitória e missão concluída' },
  { id: 'a-vencer', label: '🟠 Conta a vencer', desc: 'Alerta suave' },
  { id: 'vencida', label: '🔴 Conta vencida', desc: 'Alerta de perigo' },
  { id: 'aporte', label: '🐷 Aporte no cofrinho', desc: 'Moedas acumulando' },
  { id: 'retirada', label: '🏧 Retirada', desc: 'Moedas sendo retiradas' },
  { id: 'renda-extra', label: '💎 Renda extra', desc: 'Conquista especial' },
  { id: 'entrega', label: '🏍️ Entrega concluída', desc: 'Missão cumprida' },
  { id: 'meta', label: '🏆 Meta atingida', desc: 'Celebração de vitória' },
  { id: 'dividendo', label: '📈 Dividendo recebido', desc: 'Recompensa financeira' },
  { id: 'salvo', label: '💾 Registro salvo', desc: 'Confirmação curta' },
  { id: 'erro', label: '❌ Erro', desc: 'Alerta de falha' },
  { id: 'licao', label: '🎓 Lição concluída', desc: 'Subida de nível' },
  { id: 'treino', label: '💪 Treino concluído', desc: 'Conquista esportiva' },
  { id: 'divida-quitada', label: '⚪ Dívida quitada', desc: 'Grande vitória' },
  { id: 'parcela-paga', label: '🧩 Parcela paga', desc: 'Avanço de fase' },
  { id: 'saldo-atualizado', label: '💼 Saldo atualizado', desc: 'Confirmação financeira' },
  { id: 'transferencia-bancos', label: '🔁 Transferência entre bancos', desc: 'Movimento de moedas' },
  { id: 'amortizacao-apartamento', label: '🏢 Amortização do apartamento', desc: 'Conquista patrimonial' },
  { id: 'desafio-52', label: '🏆 Desafio 52 semanas concluído', desc: 'Troféu especial' },
  { id: 'backup', label: '🛡️ Backup concluído', desc: 'Confirmação de segurança' },
  { id: 'botao-interface', label: '🔘 Botões da interface', desc: 'Toque curto e discreto' },
]
export const SOUND_PACKS: { id: SoundPack; label: string; desc: string }[] = [
  { id: 'mario', label: '🍄 Super Mario Style', desc: 'Efeitos retrô de videogame' },
  { id: 'tio-patinhas', label: '🦆 Tio Patinhas', desc: 'Moedas e riqueza, timbre dourado' },
  { id: 'cash-register', label: '💰 Cash Register', desc: 'Caixa registradora em tudo' },
  { id: 'arcade-pro', label: '🎮 Arcade PRO', desc: 'Conquistas e missões, mais energia' },
  { id: 'kr-premium', label: '💎 KR Premium', desc: 'Moderno e elegante, suave' },
  { id: 'miami-neon', label: '🌴 Miami Neon', desc: 'Synthwave rosa e ciano, clima da tela nova' },
  { id: 'sino-ouro', label: '🔔 Sino de Ouro', desc: 'Sininho dourado de cofre, bem limpo' },
  { id: 'retro-8bit', label: '👾 Retrô 8-Bit', desc: 'Fliperama antigo, rápido e agudo' },
  { id: 'chuva-mar', label: '🌧️ Chuva & Mar', desc: 'Suave e calmo, pra não assustar' },
]

export interface SoundPrefs {
  enabled: boolean; silent: boolean; volume: number; pack: SoundPack
  buttonTap: boolean; disabled: Partial<Record<SoundEvent, boolean>>
}
const KEY = 'financekr-sound-prefs-v2'
export const DEFAULT_PREFS: SoundPrefs = { enabled: true, silent: false, volume: 0.25, pack: 'mario', buttonTap: true, disabled: {} }
let prefs: SoundPrefs = (() => {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...DEFAULT_PREFS, ...JSON.parse(raw) }
  } catch { /* sem storage */ }
  return { ...DEFAULT_PREFS }
})()
export const getSoundPrefs = () => prefs
export function setSoundPrefs(p: Partial<SoundPrefs>) {
  prefs = { ...prefs, ...p, volume: Math.min(1, Math.max(0, p.volume ?? prefs.volume)) }
  try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* idem */ }
  return prefs
}
export const getSoundVolume = () => prefs.volume
export function setSoundVolume(v: number) { setSoundPrefs({ volume: v }) }

/** Cada evento: melodia, ritmo e timbre próprios (não é só mudar a frequência). */
interface Pattern { notes: number[]; type: OscillatorType; step: number; gain: number; slide?: number; noise?: number }
const PATTERNS: Record<SoundEvent, Pattern> = {
  receita: { notes: [1319, 1568, 2093, 2637], type: 'square', step: 0.07, gain: 0.5 },
  despesa: { notes: [1568, 1175, 880, 587], type: 'triangle', step: 0.09, gain: 0.45, slide: 0.8 },
  'pix-recebido': { notes: [2093, 2637, 3136, 2093, 3136, 4186], type: 'square', step: 0.055, gain: 0.55, noise: 2 },
  'pix-enviado': { notes: [880, 1319, 1760], type: 'sine', step: 0.05, gain: 0.5, slide: 1.6 },
  dinheiro: { notes: [1760, 1760, 2093, 1760, 2093, 2637, 2093], type: 'square', step: 0.06, gain: 0.45 },
  credito: { notes: [1047, 1047, 1568], type: 'sine', step: 0.11, gain: 0.5 },
  debito: { notes: [1568, 2093], type: 'sine', step: 0.07, gain: 0.5 },
  'conta-paga': { notes: [1047, 1319, 1568, 2093, 1568, 2093, 2637, 3136], type: 'square', step: 0.09, gain: 0.55 },
  'a-vencer': { notes: [880, 880], type: 'sine', step: 0.18, gain: 0.4 },
  vencida: { notes: [392, 392, 311, 262, 262], type: 'sawtooth', step: 0.15, gain: 0.45 },
  aporte: { notes: [988, 1175, 1319, 1568, 1760, 2093], type: 'triangle', step: 0.08, gain: 0.5 },
  retirada: { notes: [2093, 1760, 1319, 988, 784], type: 'triangle', step: 0.08, gain: 0.45, slide: 0.85 },
  'renda-extra': { notes: [1568, 2093, 2637, 2093, 3136, 4186], type: 'square', step: 0.07, gain: 0.55 },
  entrega: { notes: [784, 988, 784, 1175, 1568], type: 'square', step: 0.09, gain: 0.5 },
  meta: { notes: [1047, 1319, 1568, 2093, 2637, 3136, 4186], type: 'square', step: 0.11, gain: 0.6 },
  dividendo: { notes: [1319, 1760, 2093, 1760, 2637], type: 'sine', step: 0.1, gain: 0.5 },
  salvo: { notes: [1175, 1568], type: 'sine', step: 0.06, gain: 0.4 },
  erro: { notes: [233, 220, 185, 147], type: 'sawtooth', step: 0.14, gain: 0.45 },
  licao: { notes: [659, 784, 988, 1175, 1568, 2093], type: 'square', step: 0.08, gain: 0.5 },
  treino: { notes: [523, 523, 659, 784, 1047], type: 'square', step: 0.1, gain: 0.55 },
  'divida-quitada': { notes: [784, 1047, 1319, 1568, 2093, 1568, 2093, 2637, 3136, 4186], type: 'square', step: 0.1, gain: 0.6, noise: 2 },
  'parcela-paga': { notes: [659, 880, 1109, 1319], type: 'triangle', step: 0.09, gain: 0.5, slide: 1.2 },
  'saldo-atualizado': { notes: [1319, 1760, 1319, 2093], type: 'sine', step: 0.08, gain: 0.45 },
  'transferencia-bancos': { notes: [2093, 1568, 2093, 1568, 2637], type: 'triangle', step: 0.06, gain: 0.45, slide: 0.9 },
  'amortizacao-apartamento': { notes: [523, 659, 784, 1047, 784, 1047, 1319, 1568], type: 'triangle', step: 0.12, gain: 0.55 },
  'desafio-52': { notes: [1047, 1047, 1047, 1568, 1319, 1568, 2093, 2637], type: 'square', step: 0.09, gain: 0.6, noise: 1 },
  backup: { notes: [880, 1175, 880, 1175, 1760], type: 'sine', step: 0.1, gain: 0.45 },
  'botao-interface': { notes: [1568], type: 'sine', step: 0.03, gain: 0.3 },
}
const LEGACY: Record<LegacySound, SoundEvent> = {
  moedas: 'pix-recebido', depositar: 'receita', divida: 'vencida', pagamento: 'conta-paga',
  botao: 'botao-interface', retirar: 'retirada', sininho: 'a-vencer', concluir: 'licao',
}
/** Pacote muda timbre, altura, ritmo e caixa registradora — independente do tema visual. */
const PACK_FX: Record<SoundPack, { type?: OscillatorType; pitch: number; tempo: number; noise: number; gain: number }> = {
  mario: { pitch: 1, tempo: 1, noise: 0, gain: 1 },
  'tio-patinhas': { type: 'triangle', pitch: 1.25, tempo: 0.85, noise: 1, gain: 1 },
  'cash-register': { pitch: 0.9, tempo: 0.8, noise: 3, gain: 1.05 },
  'arcade-pro': { type: 'square', pitch: 1.12, tempo: 0.75, noise: 0, gain: 1.15 },
  'kr-premium': { type: 'sine', pitch: 0.84, tempo: 1.25, noise: 0, gain: 0.8 },
  'miami-neon': { type: 'sawtooth', pitch: 0.75, tempo: 1.15, noise: 0, gain: 0.55 },
  'sino-ouro': { type: 'sine', pitch: 1.5, tempo: 0.9, noise: 1, gain: 0.9 },
  'retro-8bit': { type: 'square', pitch: 1.4, tempo: 0.65, noise: 0, gain: 0.9 },
  'chuva-mar': { type: 'triangle', pitch: 0.6, tempo: 1.6, noise: 1, gain: 0.6 },
}

let audioCtx: AudioContext | null = null
function ensureCtx(): AudioContext | null {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    if (!audioCtx) audioCtx = new Ctx()
    if (audioCtx.state === 'suspended') void audioCtx.resume()
    return audioCtx
  } catch { return null }
}
export function unlockSound() { ensureCtx() }

function noiseBurst(ctx: AudioContext, t: number, vol: number) {
  try {
    const len = Math.floor(ctx.sampleRate * 0.05)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
    const src = ctx.createBufferSource(); src.buffer = buf
    const g = ctx.createGain(); g.gain.value = vol
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 4000
    src.connect(f).connect(g).connect(ctx.destination); src.start(t)
  } catch { /* sem ruído, segue a melodia */ }
}

export function playSound(kind: AnySound = 'receita', opts?: { force?: boolean }) {
  const event = (LEGACY as Record<string, SoundEvent>)[kind] ?? (kind as SoundEvent)
  if (!PATTERNS[event]) return
  if (!opts?.force && (!prefs.enabled || prefs.silent || prefs.volume <= 0 || prefs.disabled[event])) return
  if (kind === 'botao' && !prefs.buttonTap && !opts?.force) return
  const ctx = ensureCtx(); if (!ctx) return
  // Ducking: avisa a rádio para baixar o volume enquanto o efeito financeiro toca.
  try { window.dispatchEvent(new CustomEvent('kr-financial-sound', { detail: { event, ms: 900 } })) } catch { /* sem window */ }
  const run = () => {
    const p = PATTERNS[event]; const fx = PACK_FX[prefs.pack]
    const vol = Math.max(0.02, prefs.volume) * p.gain * fx.gain
    const t0 = ctx.currentTime + 0.01
    const bursts = (p.noise ?? 0) + fx.noise
    for (let i = 0; i < bursts; i++) noiseBurst(ctx, t0 + i * 0.07, vol * 0.5)
    p.notes.forEach((freq, i) => {
      const osc = ctx.createOscillator(); const g = ctx.createGain()
      osc.type = fx.type ?? p.type
      const t = t0 + i * p.step * fx.tempo
      osc.frequency.setValueAtTime(freq * fx.pitch, t)
      if (p.slide) osc.frequency.exponentialRampToValueAtTime(freq * fx.pitch * p.slide, t + 0.16)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32)
      osc.connect(g).connect(ctx.destination); osc.start(t); osc.stop(t + 0.36)
    })
  }
  if (ctx.state === 'suspended') ctx.resume().then(run).catch(() => {})
  else run()
}
export const playMoneySound = () => playSound('pix-recebido')
export const SOUND_LABELS: Record<string, string> = Object.fromEntries(SOUND_EVENTS.map((e) => [e.id, e.label]))
