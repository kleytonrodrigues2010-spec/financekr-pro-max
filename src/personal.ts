// KR PERSONAL PRO MAX — motor puro/testável.
// PRIVACIDADE: nenhum dado de saúde/exame do usuário fica neste código
// público. Histórico, medidas, suplementos e contexto são digitados por ele
// e salvos só no aparelho (localStorage). Nada aqui prescreve remédio,
// suplemento ou dose — histórico e educação apenas.

export const PERSONAL_MEASURES_KEY = 'kr-personal-medidas-v1'
export const PERSONAL_SUPPLEMENTS_KEY = 'kr-personal-suplementos-v1'
export const PERSONAL_PROFILE_KEY = 'kr-personal-perfil-v1'
export const PERSONAL_THEME_KEY = 'kr-personal-tema-v1'

export interface MeasureEntry {
  id: string; date: string; weightKg: number; heightCm: number
  bodyFatPct: number; muscleKg: number; waistCm: number; abdomenCm: number
  chestCm: number; armCm: number; thighCm: number; calfCm: number; note: string
}
export interface SupplementEntry { id: string; date: string; name: string; dose: string; note: string }
export interface PersonalProfile {
  birthYear: number; sex: 'masculino' | 'feminino' | ''; goalWeightKg: number
  confirmedHeightCm: number; context: string; nutritionMonths: number
}
export const emptyProfile: PersonalProfile = {
  birthYear: 0, sex: '', goalWeightKg: 0, confirmedHeightCm: 0, context: '', nutritionMonths: 0,
}
const num = (v: unknown, max = 1000) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 && n <= max ? Math.round(n * 100) / 100 : 0
}
export function parseMeasures(raw: unknown): MeasureEntry[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((e) => e && typeof e === 'object').map((e: any, i) => ({
    id: String(e.id || `medida-${i}`), date: String(e.date || ''),
    weightKg: num(e.weightKg, 500), heightCm: num(e.heightCm, 260),
    bodyFatPct: num(e.bodyFatPct, 80), muscleKg: num(e.muscleKg, 300),
    waistCm: num(e.waistCm, 300), abdomenCm: num(e.abdomenCm, 300),
    chestCm: num(e.chestCm, 300), armCm: num(e.armCm, 120),
    thighCm: num(e.thighCm, 160), calfCm: num(e.calfCm, 120),
    note: String(e.note || '').slice(0, 300),
  })).filter((e) => e.date).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 365)
}
export function parseSupplements(raw: unknown): SupplementEntry[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((e) => e && typeof e === 'object').map((e: any, i) => ({
    id: String(e.id || `sup-${i}`), date: String(e.date || ''),
    name: String(e.name || '').slice(0, 80), dose: String(e.dose || '').slice(0, 80),
    note: String(e.note || '').slice(0, 300),
  })).filter((e) => e.date && e.name).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 365)
}
export function parseProfile(raw: unknown): PersonalProfile {
  const p: any = raw && typeof raw === 'object' ? raw : {}
  return {
    birthYear: num(p.birthYear, 2100), sex: p.sex === 'masculino' || p.sex === 'feminino' ? p.sex : '',
    goalWeightKg: num(p.goalWeightKg, 500), confirmedHeightCm: num(p.confirmedHeightCm, 260),
    context: String(p.context || '').slice(0, 600), nutritionMonths: num(p.nutritionMonths, 120),
  }
}

/** Divergências para ele confirmar — nunca “corrige” dado de saúde sozinho. */
export function measureDivergences(entries: MeasureEntry[], confirmedHeightCm = 0): string[] {
  const out: string[] = []
  const heights = [...new Set(entries.map((e) => e.heightCm).filter(Boolean))]
  if (heights.length > 1 && Math.max(...heights) - Math.min(...heights) > 1)
    out.push(`⚠️ Altura divergente no histórico (${heights.join(' cm · ')} cm). Confirme sua altura certa no campo “Altura confirmada”.`)
  if (!confirmedHeightCm && heights.length)
    out.push('📏 Confirme sua altura uma vez: IMC e calculadoras dependem dela.')
  const byDate = [...entries].sort((a, b) => a.date.localeCompare(b.date))
  for (let i = 1; i < byDate.length; i++) {
    const a = byDate[i - 1], b = byDate[i]
    if (a.weightKg && b.weightKg && Math.abs(b.weightKg - a.weightKg) >= 5)
      out.push(`⚠️ Peso mudou ${Math.abs(Math.round((b.weightKg - a.weightKg) * 10) / 10)} kg entre ${a.date.split('-').reverse().join('/')} e ${b.date.split('-').reverse().join('/')} — confira se foi isso mesmo ou erro de digitação/balança.`)
    if (b.muscleKg && b.weightKg && b.muscleKg > b.weightKg)
      out.push('⚠️ Massa muscular maior que o peso total numa medição — provável divergência da bioimpedância; confirme antes de usar.')
  }
  return [...new Set(out)].slice(0, 6)
}

export const bmi = (weightKg: number, heightCm: number) =>
  weightKg > 0 && heightCm > 0 ? Math.round((weightKg / Math.pow(heightCm / 100, 2)) * 10) / 10 : 0
export function bmiLabel(v: number): string {
  if (!v) return 'preencha peso e altura'
  if (v < 18.5) return 'abaixo do peso (referência geral)'
  if (v < 25) return 'faixa considerada saudável (referência geral)'
  if (v < 30) return 'sobrepeso (referência geral)'
  if (v < 35) return 'obesidade grau I (referência geral)'
  if (v < 40) return 'obesidade grau II (referência geral)'
  return 'obesidade grau III (referência geral)'
}
/** Mifflin-St Jeor — estimativa educacional, não prescrição. */
export function bmrTdee(sex: string, weightKg: number, heightCm: number, age: number, activity: number) {
  if (!sex || !weightKg || !heightCm || !age) return { bmr: 0, tdee: 0 }
  const bmr = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'masculino' ? 5 : -161))
  return { bmr, tdee: Math.round(bmr * Math.max(1.1, Math.min(2, activity || 1.4))) }
}
export const proteinRange = (weightKg: number) => weightKg > 0
  ? { min: Math.round(weightKg * 1.6), max: Math.round(weightKg * 2.2) } : { min: 0, max: 0 }
export const waterMl = (weightKg: number) => weightKg > 0 ? Math.round(weightKg * 35) : 0
export const oneRepMax = (weightKg: number, reps: number) =>
  weightKg > 0 && reps > 0 ? Math.round(weightKg * (1 + Math.min(30, reps) / 30) * 10) / 10 : 0
export function heartZones(age: number) {
  if (!age) return []
  const max = 220 - age
  return [50, 60, 70, 80, 90].map((pct) => ({ pct, bpm: Math.round(max * pct / 100) }))
}

/** Treino noturno: regra da meia-noite (começou 23h40, virou o dia = conta
 *  no dia em que começou; sono e refeição pós-treino planejados). */
export function nightTraining(startHHMM: string, minutes: number) {
  const [h, m] = String(startHHMM || '23:40').split(':').map((v) => parseInt(v) || 0)
  const start = ((h % 24) * 60 + (m % 60))
  const endTotal = start + Math.max(10, Math.min(240, minutes || 90))
  const crossesMidnight = endTotal >= 1440
  const end = endTotal % 1440
  const fmt = (t: number) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
  return {
    start: fmt(start), end: fmt(end), crossesMidnight,
    rules: [
      crossesMidnight
        ? '🌙 Regra da meia-noite: o treino conta no dia em que começou, mesmo terminando no dia seguinte. Registre a evolução com a data do início.'
        : '🌙 Treino noturno sem virar o dia: registre normalmente na data de hoje.',
      '☕ Evite cafeína/pré-treino estimulante perto da hora de dormir — pode atrapalhar o sono, e sono é onde o músculo se recupera.',
      '🍽️ Deixe a refeição pós-treino pronta antes de sair (proteína + carboidrato), para não pular nem exagerar de madrugada.',
      '🚿 Banho morno, luz baixa e celular longe ao chegar ajudam o corpo a “desligar”.',
      '🦵 Joelho direito: se o treino de perna cair de madrugada e você estiver muito cansado, troque por recuperação — técnica cansada machuca.',
      '😴 Meta: proteger 7–9h de sono sempre que a rotina permitir; se dormiu pouco, reduza carga/volume no dia seguinte.',
    ],
  }
}

export type ModuleStatus = 'implementado' | 'parcial' | 'pendente'
export const PERSONAL_MODULES: { emoji: string; name: string; status: ModuleStatus; detail: string }[] = [
  { emoji: '⚖️', name: 'Foco equilibrado', status: 'implementado', detail: 'Emagrecer + ganhar massa na rotina de 5 dias, com cardio sem impacto e proteína.' },
  { emoji: '🏋️', name: 'Treinos com vídeo', status: 'implementado', detail: '23 exercícios com passo a passo e vídeo dentro do app.' },
  { emoji: '🤖', name: 'Personal Trainer KR', status: 'parcial', detail: 'Plano por regras (dias, tempo, nível, dor). Não é IA conversacional em tempo real nem substitui personal presencial.' },
  { emoji: '👻', name: 'Gasparzinho Coach', status: 'parcial', detail: 'Respostas rápidas por palavras-chave aqui no app; conversa livre com IA fica pendente.' },
  { emoji: '❤️', name: 'Saúde / Dashboard', status: 'implementado', detail: 'Peso, IMC, medidas e evolução a partir do histórico que você digita.' },
  { emoji: '🥗', name: 'Nutrição', status: 'parcial', detail: 'Prato, proteína, água e lista base. Cardápio personalizado é com sua nutricionista.' },
  { emoji: '🦵', name: 'Recovery joelho direito', status: 'implementado', detail: 'Regra da dor, checklist, alternativas sem impacto e sinais de alerta.' },
  { emoji: '🧍', name: 'Body / Muscle', status: 'implementado', detail: 'Histórico de peso, bioimpedância e medidas editável, com divergências para confirmar.' },
  { emoji: '⚡', name: 'Performance', status: 'parcial', detail: 'Calculadoras e registro de cargas/evolução; testes físicos guiados ficam pendentes.' },
  { emoji: '🎓', name: 'Academy — 20 trilhas', status: 'parcial', detail: '20 trilhas com roteiro de estudo no app; aulas longas em vídeo são busca guiada no YouTube.' },
  { emoji: '🌙', name: 'Treino noturno 23h40', status: 'implementado', detail: 'Regra da meia-noite, sono, cafeína e pós-treino planejado.' },
  { emoji: '🧮', name: 'Calculadoras', status: 'implementado', detail: 'IMC, gasto calórico, proteína, água, 1RM e zonas de frequência.' },
  { emoji: '💊', name: 'Suplementos / Mounjaro (histórico)', status: 'implementado', detail: 'Só registro do que você já usa/tomou. O app não prescreve, não indica dose e não manda começar/parar.' },
  { emoji: '🎨', name: 'Temas esportivos', status: 'implementado', detail: 'Futebol, corrida, musculação e neon neste módulo, salvo no aparelho.' },
  { emoji: '⌚', name: 'Relógio / balança Bluetooth', status: 'pendente', detail: 'Sem sincronização automática por enquanto: digite os valores dos seus aparelhos aqui.' },
  { emoji: '🔔', name: 'Lembretes com app fechado', status: 'pendente', detail: 'Notificação push confiável depende de serviço externo; não prometemos.' },
  { emoji: '🧪', name: 'Importar exames (PDF/foto)', status: 'pendente', detail: 'Exames detalhados não vão para código público. Por ora, anote só o resumo no seu contexto privado.' },
]

export const ACADEMY_TRAILS: { emoji: string; name: string; lessons: string[] }[] = [
  ['🌱', 'Começando do zero', ['Como funciona a academia', 'Etiqueta e segurança', 'Primeira semana sem dor']],
  ['🏋️', 'Musculação base', ['Séries e repetições', 'Descanso entre séries', 'Progressão de carga']],
  ['🦵', 'Joelho protegido', ['Anatomia simples do joelho', 'Fortalecer sem impacto', 'Quando procurar fisioterapeuta']],
  ['🔥', 'Emagrecimento', ['Déficit sem passar fome', 'Cardio sem impacto', 'Platô: o que fazer']],
  ['💪', 'Ganho de massa', ['Superávit leve', 'Proteína na prática', 'Sono e crescimento']],
  ['⚖️', 'Recomposição corporal', ['Perder gordura e ganhar músculo', 'Medidas x balança', 'Fotos de progresso']],
  ['🥗', 'Nutrição prática', ['Montar o prato', 'Ler rótulos', 'Marmitas da semana']],
  ['🍗', 'Proteína sem complicar', ['Fontes baratas', 'Quanto por refeição', 'Whey: quando faz sentido']],
  ['💧', 'Hidratação e eletrólitos', ['Quanto beber', 'Treino no calor', 'Sinais de desidratação']],
  ['😴', 'Sono e recovery', ['Higiene do sono', 'Treino noturno', 'Descanso ativo']],
  ['🧠', 'Mente e constância', ['Hábito de 5 dias', 'Dia ruim também conta', 'Metas semanais']],
  ['📏', 'Medidas e bioimpedância', ['Como medir cintura', 'Erros da balança', 'Tendência, não dia isolado']],
  ['🧮', 'Calculadoras do corpo', ['IMC e limites', 'Gasto calórico', '1RM com segurança']],
  ['🏃', 'Cardio inteligente', ['Caminhada inclinada', 'Bike sem impacto', 'HIIT: para quem serve']],
  ['🦴', 'Mobilidade e alongamento', ['Quadril', 'Tornozelo', 'Coluna torácica']],
  ['🏠', 'Treino em casa', ['Sem equipamento', 'Elásticos e garrafas', 'Espaço pequeno']],
  ['⏱️', 'Treino corrido', ['20 minutos que contam', 'Superséries', 'Circuito seguro']],
  ['🛒', 'Mercado esperto', ['Lista base', 'Proteína barata', 'Evitar armadilhas']],
  ['💊', 'Suplementos sem mito', ['Creatina: o básico', 'O que é marketing', 'Conversar com profissional']],
  ['🏆', 'Performance e metas', ['Testes simples', 'Periodização básica', 'Revisar a cada 8 semanas']],
].map(([emoji, name, lessons]) => ({ emoji: emoji as string, name: name as string, lessons: lessons as string[] }))

export const SPORT_THEMES = [
  { id: 'futebol', emoji: '⚽', name: 'Futebol' },
  { id: 'corrida', emoji: '🏃', name: 'Corrida' },
  { id: 'musculacao', emoji: '🏋️', name: 'Musculação' },
  { id: 'neon', emoji: '🌌', name: 'Neon' },
] as const

/** Gasparzinho Coach: respostas seguras por palavra-chave (parcial, honesto). */
export function coachAnswer(question: string): string {
  const q = question.toLowerCase()
  if (/joelho|dor/.test(q)) return '🦵 Joelho direito: dor 0–3 segue, 4–6 reduz carga/amplitude e troca por baixo impacto, 7–10 ou dor aguda para na hora. Inchaço, travamento ou falseio = procurar médico/fisioterapeuta. Não force carga para “testar”.'
  if (/prote[ií]na|comer|dieta|nutri/.test(q)) return '🥗 Equilibrar emagrecer + massa pede proteína em todas as refeições e comida de verdade na maior parte do tempo. Use a calculadora de proteína aqui e siga o plano da sua nutricionista — eu não monto cardápio personalizado.'
  if (/sono|dormir|madrugada|23|noite/.test(q)) return '🌙 Treino 23h40: vale a regra da meia-noite (conta no dia que começou), pós-treino pronto, nada de cafeína estimulante antes de dormir e luz baixa ao chegar. Sono protegido = músculo recuperado.'
  if (/peso|balan[çc]a|emagrec/.test(q)) return '⚖️ Não olhe só a balança: cintura, fotos, força e como a roupa veste contam a história da recomposição. Registre peso/medidas 1x por semana, mesmo horário, e veja a tendência.'
  if (/suplemento|creatina|whey|mounjaro|rem[eé]dio/.test(q)) return '💊 Eu só registro seu histórico de suplementos/remédios — não prescrevo, não indico dose e não mando começar ou parar. Qualquer mudança é com seu médico/nutricionista. Efeito colateral forte = procurar atendimento.'
  if (/treino|hoje|exerc[ií]cio/.test(q)) return '🏋️ Hoje: siga o dia da rotina de 5 dias aqui em cima, vídeo passo a passo em cada exercício, carga que sobra 2–3 repetições com técnica limpa e cardio sem impacto no final.'
  return '👻 Posso ajudar com: joelho/dor, proteína e comida, sono e treino noturno, peso e medidas, suplementos (só histórico) e treino de hoje. Pergunta de um jeito simples que eu respondo.'
}
