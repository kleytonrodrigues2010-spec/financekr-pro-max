// ☀️ Meu Dia — tarefas diárias + hábitos (água, meditar, semente de luz, foco…)
// Fica só no aparelho (localStorage), entra no backup JSON pelo App.
export interface DiaTask { id: string; title: string; date: string; time?: string; done: boolean; createdAt: string }
export interface MeuDiaState { tasks: DiaTask[]; habits: Record<string, string[]>; water: Record<string, number>; prioridades: string[] }
export const MEU_DIA_KEY = 'financekr-meu-dia-v1'
export const HABITS: [string, string, string][] = [
  ['agua', '💧', 'Água'], ['meditar', '🧘', 'Meditar'], ['semente', '✨', 'Semente de Luz'],
  ['foco', '⏱️', 'Foco'], ['exercicio', '🏋️', 'Exercício'], ['leitura', '📖', 'Leitura / Estudo'],
]
export const emptyMeuDia: MeuDiaState = { tasks: [], habits: {}, water: {}, prioridades: [] }
// 📓 Prioridades 2027 do caderno dele — sem desculpa, com progresso e concluir.
export const PRIORIDADES_2027: { id: string; icon: string; title: string; detail: string; destaque?: boolean }[] = [
  { id: 'alimentar', icon: '🥗', title: 'Alimentar melhor', detail: 'Comida de verdade, proteína e água todo dia' },
  { id: 'exercicios', icon: '🏋️', title: 'Exercícios', detail: 'Treinar 5x na semana, respeitando o joelho direito' },
  { id: 'familia', icon: '👨‍👩‍👧', title: 'Família', detail: 'Tempo e presença com quem importa' },
  { id: 'investir', icon: '📈', title: 'Começar a investir', detail: 'Reserva primeiro, depois investir todo mês sem falhar', destaque: true },
]
export function prioridadesProgress(state: MeuDiaState): { done: number; total: number; pct: number } {
  const done = PRIORIDADES_2027.filter((p) => state.prioridades.includes(p.id)).length
  return { done, total: PRIORIDADES_2027.length, pct: Math.round((done / PRIORIDADES_2027.length) * 100) }
}
export function normalizeMeuDia(raw: unknown): MeuDiaState {
  const r = (raw || {}) as Partial<MeuDiaState>
  return {
    tasks: Array.isArray(r.tasks) ? r.tasks.filter((t) => t && t.id && t.title && t.date) : [],
    habits: r.habits && typeof r.habits === 'object' ? r.habits : {},
    water: r.water && typeof r.water === 'object' ? r.water : {},
    prioridades: Array.isArray(r.prioridades) ? r.prioridades : [],
  }
}
export function tasksForDay(state: MeuDiaState, date: string): DiaTask[] {
  return state.tasks.filter((t) => t.date === date).sort((a, b) => Number(a.done) - Number(b.done) || (a.time || '99:99').localeCompare(b.time || '99:99'))
}
export function dayProgress(state: MeuDiaState, date: string): { done: number; total: number; pct: number } {
  const tasks = tasksForDay(state, date)
  const habitDone = (state.habits[date] || []).length
  const done = tasks.filter((t) => t.done).length + habitDone
  const total = tasks.length + HABITS.length
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 }
}
export function dueNow(tasks: DiaTask[], now = new Date()): DiaTask[] {
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  return tasks.filter((t) => !t.done && t.date === today && t.time && t.time <= hhmm)
}
export const FRASES_DIA = [
  'A energia que você busca começa dentro de você.',
  'Um passo de cada vez: hoje eu cuido do meu dia.',
  'Foco no que importa, sem pressa e sem parar.',
  'De moeda em moeda, construindo patrimônio.',
  'Disciplina é fazer o combinado com você mesmo.',
]
export function fraseDoDia(date = new Date()): string {
  const seed = date.getFullYear() * 372 + (date.getMonth() + 1) * 31 + date.getDate()
  return FRASES_DIA[seed % FRASES_DIA.length]
}
