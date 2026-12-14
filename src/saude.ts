// Saúde por categorias (2026-12-14): esforço, recuperação, sono, hidratação,
// alimentação e biomarcadores organizados, sem bagunça. Tudo manual e só no
// aparelho (vai no MasterData/backup dele). Sem diagnóstico, sem prescrição.

export interface DayScore { date: string; esforco: number; recuperacao: number; sono: number; sonoHoras: number }
export interface WaterEntry { id: string; date: string; time: string; ml: number }
export interface MealEntry { id: string; date: string; time: string; name: string; proteinG: number; kcal: number }
export interface Biomarker { id: string; date: string; kind: string; value: number }

export interface SaudeData {
  days: DayScore[]
  water: WaterEntry[]
  waterGoalMl: number
  meals: MealEntry[]
  biomarkers: Biomarker[]
  cafeinaMg: number
  alcoolDoses: number
  dispositivoCama: boolean
  statusAtividade: 'ativo' | 'doente' | 'lesionado' | 'pausa'
}

export const emptySaude: SaudeData = {
  days: [], water: [], waterGoalMl: 2840, meals: [], biomarkers: [],
  cafeinaMg: 0, alcoolDoses: 0, dispositivoCama: false, statusAtividade: 'ativo',
}

export function normalizeSaude(raw: Partial<SaudeData> | undefined | null): SaudeData {
  if (!raw) return { ...emptySaude }
  return {
    days: Array.isArray(raw.days) ? raw.days : [],
    water: Array.isArray(raw.water) ? raw.water : [],
    waterGoalMl: raw.waterGoalMl && raw.waterGoalMl > 0 ? raw.waterGoalMl : emptySaude.waterGoalMl,
    meals: Array.isArray(raw.meals) ? raw.meals : [],
    biomarkers: Array.isArray(raw.biomarkers) ? raw.biomarkers : [],
    cafeinaMg: raw.cafeinaMg || 0,
    alcoolDoses: raw.alcoolDoses || 0,
    dispositivoCama: Boolean(raw.dispositivoCama),
    statusAtividade: raw.statusAtividade || 'ativo',
  }
}

export const BIOMARKERS: { kind: string; label: string; unit: string; hint: string }[] = [
  { kind: 'peso', label: '⚖️ Peso', unit: 'kg', hint: 'tendência importa mais que 1 dia' },
  { kind: 'idade-biologica', label: '🧬 Idade biológica', unit: 'anos', hint: 'valor do seu app/avaliação, registrado por você' },
  { kind: 'vfc', label: '💓 VFC (variabilidade)', unit: 'ms', hint: 'do relógio/app, se você usar' },
  { kind: 'fcr', label: '❤️ FCR (repouso)', unit: 'bpm', hint: 'frequência cardíaca em repouso' },
  { kind: 'gordura', label: '🧈 Gordura corporal', unit: '%', hint: 'bioimpedância varia com água e horário' },
  { kind: 'massa-magra', label: '💪 Massa corporal magra', unit: 'kg', hint: 'proteger o músculo é a meta' },
  { kind: 'vo2', label: '🫁 VO₂ Max', unit: 'ml/kg/min', hint: 'condicionamento cardiorrespiratório' },
]

export const waterOn = (s: SaudeData, date: string) =>
  s.water.filter((w) => w.date === date).reduce((sum, w) => sum + w.ml, 0)

export const waterPct = (s: SaudeData, date: string) =>
  Math.min(100, Math.round((waterOn(s, date) / Math.max(1, s.waterGoalMl)) * 100))

export const dayScore = (s: SaudeData, date: string): DayScore =>
  s.days.find((d) => d.date === date) || { date, esforco: 0, recuperacao: 0, sono: 0, sonoHoras: 0 }

export const upsertDay = (s: SaudeData, day: DayScore): SaudeData => ({
  ...s, days: [day, ...s.days.filter((d) => d.date !== day.date)].sort((a, b) => b.date.localeCompare(a.date)),
})

export const mealsOn = (s: SaudeData, date: string) => s.meals.filter((m) => m.date === date)
export const proteinOn = (s: SaudeData, date: string) =>
  mealsOn(s, date).reduce((sum, m) => sum + (m.proteinG || 0), 0)

export const latestBiomarker = (s: SaudeData, kind: string) =>
  s.biomarkers.filter((b) => b.kind === kind).sort((a, b) => b.date.localeCompare(a.date))[0]

export const biomarkerTrend = (s: SaudeData, kind: string): 'subindo' | 'diminuindo' | 'estável' | '' => {
  const list = s.biomarkers.filter((b) => b.kind === kind).sort((a, b) => b.date.localeCompare(a.date))
  if (list.length < 2) return ''
  const diff = list[0].value - list[1].value
  if (Math.abs(diff) < 0.05) return 'estável'
  return diff > 0 ? 'subindo' : 'diminuindo'
}

export const clampPct = (v: number) => Math.max(0, Math.min(100, Math.round(v || 0)))
export const fmtNum = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',')
