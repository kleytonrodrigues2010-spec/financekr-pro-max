// 🏋️ Treinos sociais locais: calendário com foto, retrospectiva, troféus,
// séries/reps/kg editáveis, progresso, desafios e clubes — só no aparelho.
export interface SerieRegistro { kg: number; reps: number }
export interface SessaoExercicio { id: string; exercicioId: string; nome: string; data: string; series: SerieRegistro[] }
export interface DiaCalendario { data: string; treinou: boolean; foto: string; nota: string; titulo: string }
export interface DesafioLocal { id: string; nome: string; tipo: 'desafio' | 'clube'; metaDias: number; inicio: string; checkins: string[]; criadoPor: string }
export interface TreinoSocialState { dias: Record<string, DiaCalendario>; sessoes: SessaoExercicio[]; desafios: DesafioLocal[] }

export const emptyTreinoSocial = (): TreinoSocialState => ({ dias: {}, sessoes: [], desafios: [
  { id: 'desafio-60-foco', nome: '60 dias em foco', tipo: 'desafio', metaDias: 60, inicio: '', checkins: [], criadoPor: 'KR' },
  { id: 'desafio-seca-barriga', nome: 'Seca barriga', tipo: 'desafio', metaDias: 30, inicio: '', checkins: [], criadoPor: 'KR' },
  { id: 'clube-sem-desculpa', nome: 'Clube Sem Desculpa 🔥', tipo: 'clube', metaDias: 30, inicio: '', checkins: [], criadoPor: 'KR' },
] })

export function normalizeTreinoSocial(raw: unknown): TreinoSocialState {
  const base = emptyTreinoSocial()
  if (!raw || typeof raw !== 'object') return base
  const r = raw as Partial<TreinoSocialState>
  return {
    dias: r.dias && typeof r.dias === 'object' ? r.dias : {},
    sessoes: Array.isArray(r.sessoes) ? r.sessoes.filter(s => s && s.exercicioId && Array.isArray(s.series)) : [],
    desafios: Array.isArray(r.desafios) && r.desafios.length ? r.desafios : base.desafios,
  }
}
export const volumeSessao = (s: SessaoExercicio) => s.series.reduce((t, x) => t + (Number(x.kg)||0) * (Number(x.reps)||0), 0)
export const maiorKg = (s: SessaoExercicio) => Math.max(0, ...s.series.map(x => Number(x.kg)||0))
export function progressoExercicio(sessoes: SessaoExercicio[], exercicioId: string) {
  return sessoes.filter(s => s.exercicioId === exercicioId).sort((a,b)=>a.data.localeCompare(b.data)).slice(-5)
    .map(s => ({ data: s.data, kg: maiorKg(s), volume: volumeSessao(s) }))
}
export function retrospectiva(state: TreinoSocialState, ano: number) {
  const dias = Object.values(state.dias).filter(d => d.treinou && d.data.startsWith(String(ano)))
  const porMes = Array.from({length:12},(_,i)=>dias.filter(d=>Number(d.data.slice(5,7))===i+1).length)
  const sessoes = state.sessoes.filter(s=>s.data.startsWith(String(ano)))
  return { totalDias: dias.length, porMes, melhorMes: porMes.indexOf(Math.max(...porMes)), totalSessoes: sessoes.length,
    volume: sessoes.reduce((t,s)=>t+volumeSessao(s),0), fotos: dias.filter(d=>d.foto).length }
}
export function trofeus(state: TreinoSocialState) {
  const dias = Object.values(state.dias).filter(d=>d.treinou).length
  const volume = state.sessoes.reduce((t,s)=>t+volumeSessao(s),0)
  return [
    { icon:'🌱', nome:'Primeiro treino', meta:1, atual:dias, conquistado:dias>=1 },
    { icon:'🔥', nome:'7 dias de treino', meta:7, atual:dias, conquistado:dias>=7 },
    { icon:'💪', nome:'30 dias de treino', meta:30, atual:dias, conquistado:dias>=30 },
    { icon:'🏆', nome:'100 dias de treino', meta:100, atual:dias, conquistado:dias>=100 },
    { icon:'🏋️', nome:'10.000 kg de volume', meta:10000, atual:Math.round(volume), conquistado:volume>=10000 },
    { icon:'👑', nome:'50.000 kg de volume', meta:50000, atual:Math.round(volume), conquistado:volume>=50000 },
  ]
}
export function diasDoMes(ano:number, mes:number) { // mes 0-11
  const primeiro = new Date(ano, mes, 1); const total = new Date(ano, mes+1, 0).getDate()
  return { vazios: primeiro.getDay(), dias: Array.from({length:total},(_,i)=>i+1) }
}
export const isoDia = (ano:number, mes:number, dia:number) => `${ano}-${String(mes+1).padStart(2,'0')}-${String(dia).padStart(2,'0')}`
