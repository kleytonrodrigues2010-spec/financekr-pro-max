// Treinos com vídeo — emagrecimento, ganho de massa e fortalecimento do
// joelho acidentado. Cada exercício tem passo a passo simples e uma busca
// pronta no YouTube ("como fazer ... execução correta") para assistir
// dentro do app. Sem inventar vídeo: a busca traz vídeos reais do YouTube.
// Segurança: joelho acidentado pede cuidado — sem impacto, sem dor forte,
// e avaliação de médico/fisioterapeuta antes de progredir carga.

export type TreinoObjetivoId = 'emagrecimento' | 'massa' | 'joelho'

export interface Exercicio {
  id: string
  nome: string
  emoji: string
  /** Séries/repetições sugeridas (ponto de partida, ajustar sem dor). */
  dose: string
  /** Como fazer, em linguagem simples. */
  passos: string[]
  /** Busca pronta no YouTube para ver a execução em vídeo. */
  buscaVideo: string
  /** true = exige joelho; mostrar alerta de cuidado. */
  cuidadoJoelho?: boolean
}

export interface TreinoObjetivo {
  id: TreinoObjetivoId
  nome: string
  emoji: string
  resumo: string
  /** Quantas vezes por semana (sugestão inicial). */
  frequencia: string
  exercicios: Exercicio[]
}

export const AVISO_JOELHO =
  '⚠️ Joelho acidentado: pare se der dor forte, inchaço ou travamento. Comece sem peso, ' +
  'sem impacto e sem forçar a amplitude. O ideal é passar por médico ou fisioterapeuta ' +
  'antes de aumentar carga — este treino não substitui avaliação profissional.'

export const TREINOS: TreinoObjetivo[] = [
  {
    id: 'emagrecimento',
    nome: 'Emagrecimento',
    emoji: '🔥',
    resumo: 'Circuito leve de corpo inteiro + caminhada. Queima caloria sem impacto no joelho.',
    frequencia: '3x por semana + caminhada nos outros dias',
    exercicios: [
      {
        id: 'caminhada-inclinada', nome: 'Caminhada (esteira ou rua)', emoji: '🚶',
        dose: '20–40 min, ritmo que acelera a respiração mas ainda dá pra falar',
        passos: ['Postura ereta, olhando pra frente', 'Passos firmes, braços balançando', 'Se o joelho doer, diminua o ritmo e o tempo'],
        buscaVideo: 'caminhada na esteira para emagrecer como fazer corretamente',
      },
      {
        id: 'bicicleta-ergometrica', nome: 'Bicicleta ergométrica', emoji: '🚴',
        dose: '15–30 min, carga leve a moderada',
        passos: ['Banco na altura do quadril', 'Pedale redondo, sem balançar o tronco', 'Ótima opção sem impacto no joelho'],
        buscaVideo: 'bicicleta ergométrica para emagrecer como ajustar e pedalar',
      },
      {
        id: 'agachamento-cadeira', nome: 'Agachamento na cadeira (sentar e levantar)', emoji: '🪑',
        dose: '3 séries de 10–15 repetições',
        passos: ['Sente na ponta da cadeira, pés na largura do ombro', 'Levante empurrando o chão com os calcanhares', 'Sente devagar, sem despencar', 'Joelho alinhado com a ponta do pé'],
        buscaVideo: 'agachamento na cadeira sentar e levantar execução correta',
        cuidadoJoelho: true,
      },
      {
        id: 'flexao-parede', nome: 'Flexão na parede', emoji: '🧱',
        dose: '3 séries de 12–20 repetições',
        passos: ['Mãos na parede na altura do peito', 'Corpo reto da cabeça ao calcanhar', 'Dobre os cotovelos e empurre de volta'],
        buscaVideo: 'flexão na parede para iniciantes execução correta',
      },
      {
        id: 'remada-elastico', nome: 'Remada com elástico ou garrafa', emoji: '🎗️',
        dose: '3 séries de 12–15 repetições',
        passos: ['Puxe o elástico/garrafas em direção à barriga', 'Aperte as costas no final do movimento', 'Volte devagar, sem soltar de uma vez'],
        buscaVideo: 'remada com elástico em casa execução correta',
      },
      {
        id: 'elevacao-joelho-apoiado', nome: 'Marcha no lugar apoiado', emoji: '🦵',
        dose: '3 séries de 30–45 segundos',
        passos: ['Segure numa cadeira ou parede', 'Eleve um joelho de cada vez, sem pular', 'Ritmo constante, respiração controlada'],
        buscaVideo: 'marcha no lugar exercício em casa sem impacto',
        cuidadoJoelho: true,
      },
      {
        id: 'prancha', nome: 'Prancha abdominal', emoji: '🧘',
        dose: '3 séries de 20–40 segundos',
        passos: ['Antebraços no chão, corpo reto', 'Barriga contraída, bumbum na linha do corpo', 'Respire sem prender o ar'],
        buscaVideo: 'prancha abdominal execução correta para iniciantes',
      },
    ],
  },
  {
    id: 'massa',
    nome: 'Ganho de massa',
    emoji: '💪',
    resumo: 'Musculação progressiva: carga que desafia, técnica limpa, proteína e descanso.',
    frequencia: '4x por semana (superior / inferior alternando)',
    exercicios: [
      {
        id: 'supino', nome: 'Supino reto com halteres ou barra', emoji: '🏋️',
        dose: '4 séries de 8–12 repetições',
        passos: ['Pés firmes no chão, costas apoiadas no banco', 'Desça o peso até perto do peito, cotovelos a ~45°', 'Empurre sem travar os cotovelos no topo'],
        buscaVideo: 'supino reto execução correta passo a passo',
      },
      {
        id: 'remada-curvada', nome: 'Remada curvada', emoji: '🚣',
        dose: '4 séries de 8–12 repetições',
        passos: ['Tronco inclinado, coluna reta, joelhos levemente dobrados', 'Puxe o peso em direção à barriga', 'Não balance o corpo para levantar'],
        buscaVideo: 'remada curvada execução correta musculação',
      },
      {
        id: 'desenvolvimento-ombro', nome: 'Desenvolvimento de ombro', emoji: '🙆',
        dose: '3 séries de 8–12 repetições',
        passos: ['Peso na altura das orelhas', 'Empurre para cima até quase esticar os braços', 'Desça devagar, sem arquear as costas'],
        buscaVideo: 'desenvolvimento de ombro com halteres execução correta',
      },
      {
        id: 'rosca-direta', nome: 'Rosca direta (bíceps)', emoji: '💪',
        dose: '3 séries de 10–15 repetições',
        passos: ['Cotovelos colados no corpo', 'Suba sem balançar o tronco', 'Desça controlando até quase esticar'],
        buscaVideo: 'rosca direta bíceps execução correta',
      },
      {
        id: 'triceps-corda', nome: 'Tríceps na polia ou mergulho no banco', emoji: '🔱',
        dose: '3 séries de 10–15 repetições',
        passos: ['Cotovelos parados, só o antebraço se mexe', 'Estique o braço apertando o tríceps', 'Volte devagar'],
        buscaVideo: 'tríceps corda polia execução correta',
      },
      {
        id: 'leg-press', nome: 'Leg press (pernas, cuidando do joelho)', emoji: '🦿',
        dose: '3 séries de 10–15 repetições, carga leve no começo',
        passos: ['Pés altos na plataforma protegem mais o joelho', 'Desça só até onde não dói (amplitude parcial no início)', 'Não trave o joelho no topo', 'Se doer o joelho acidentado, pare e reduza a carga'],
        buscaVideo: 'leg press execução correta posição dos pés joelho',
        cuidadoJoelho: true,
      },
      {
        id: 'stiff', nome: 'Stiff / levantamento terra romeno', emoji: '🍑',
        dose: '3 séries de 8–12 repetições',
        passos: ['Joelhos quase retos, quadril vai para trás', 'Peso deslizando perto das pernas', 'Coluna reta o tempo todo'],
        buscaVideo: 'stiff levantamento terra romeno execução correta',
      },
      {
        id: 'panturrilha', nome: 'Panturrilha em pé', emoji: '🦶',
        dose: '4 séries de 12–20 repetições',
        passos: ['Suba na ponta dos pés o máximo que der', 'Segure 1 segundo no topo', 'Desça devagar até alongar'],
        buscaVideo: 'panturrilha em pé execução correta musculação',
      },
    ],
  },
  {
    id: 'joelho',
    nome: 'Fortalecimento do joelho acidentado',
    emoji: '🦵',
    resumo: 'Fortalecer coxa e glúteo sem impacto, para o joelho ficar mais estável e doer menos.',
    frequencia: '3–5x por semana, leve e sem dor forte',
    exercicios: [
      {
        id: 'isometria-quadriceps', nome: 'Isometria de quadríceps (apertar a coxa)', emoji: '🦵',
        dose: '3 séries de 10 apertos de 5 segundos',
        passos: ['Sentado ou deitado, perna esticada', 'Aperte a coxa empurrando a parte de trás do joelho contra o chão/cama', 'Relaxe entre cada aperto'],
        buscaVideo: 'isometria quadríceps fortalecimento joelho fisioterapia',
      },
      {
        id: 'elevacao-perna-reta', nome: 'Elevação da perna reta', emoji: '⬆️',
        dose: '3 séries de 10–15 repetições por perna',
        passos: ['Deitado, um joelho dobrado e o outro esticado', 'Levante a perna esticada até a altura do outro joelho', 'Desça devagar, sem deixar cair'],
        buscaVideo: 'elevação perna reta fortalecimento joelho como fazer',
      },
      {
        id: 'ponte-gluteo', nome: 'Ponte de glúteo', emoji: '🌉',
        dose: '3 séries de 12–15 repetições',
        passos: ['Deitado, joelhos dobrados, pés no chão', 'Levante o quadril apertando o bumbum', 'Segure 2 segundos e desça devagar'],
        buscaVideo: 'ponte de glúteo execução correta fortalecimento',
      },
      {
        id: 'abducao-quadril', nome: 'Abdução de quadril deitado de lado', emoji: '↔️',
        dose: '3 séries de 12–15 repetições por lado',
        passos: ['Deitado de lado, pernas esticadas', 'Levante a perna de cima sem girar o tronco', 'Desça devagar'],
        buscaVideo: 'abdução de quadril deitado fortalecimento joelho',
      },
      {
        id: 'mini-agachamento-parede', nome: 'Mini agachamento na parede (isometria)', emoji: '🧱',
        dose: '3 séries de 20–40 segundos',
        passos: ['Costas na parede, desça só um pouquinho (joelho pouco dobrado)', 'Peso nos calcanhares', 'Se doer, suba um pouco — menos amplitude'],
        buscaVideo: 'agachamento isométrico parede joelho fortalecimento fisioterapia',
        cuidadoJoelho: true,
      },
      {
        id: 'extensao-joelho-sentado', nome: 'Extensão do joelho sentado (sem peso)', emoji: '🪑',
        dose: '3 séries de 12–15 repetições por perna',
        passos: ['Sentado na cadeira, estique a perna devagar', 'Segure 2 segundos no topo apertando a coxa', 'Desça controlando'],
        buscaVideo: 'extensão joelho sentado fortalecimento quadríceps',
      },
      {
        id: 'equilibrio-um-pe', nome: 'Equilíbrio num pé só (apoiado)', emoji: '⚖️',
        dose: '3 séries de 20–30 segundos por perna',
        passos: ['Segure numa cadeira ou parede', 'Fique num pé só, joelho levemente dobrado', 'Quando ficar fácil, solte a mão aos poucos'],
        buscaVideo: 'equilíbrio um pé só propriocepção joelho exercício',
        cuidadoJoelho: true,
      },
      {
        id: 'alongamento-posterior', nome: 'Alongamento posterior da coxa e panturrilha', emoji: '🧘',
        dose: '2 séries de 30 segundos por lado',
        passos: ['Alongue sem forçar até doer', 'Respire fundo e relaxe no alongamento', 'Faça no final do treino'],
        buscaVideo: 'alongamento posterior coxa panturrilha joelho como fazer',
      },
    ],
  },
]

export function treinoPorId(id: TreinoObjetivoId): TreinoObjetivo {
  return TREINOS.find((t) => t.id === id) || TREINOS[0]
}

/** Todos os exercícios de todos os objetivos (para conferir unicidade). */
export function todosExercicios(): Exercicio[] {
  return TREINOS.flatMap((t) => t.exercicios)
}

// ─── 🤖 Personal Trainer KR (grátis, dentro do app) ─────────────────────────
// Monta o plano semanal pelas respostas dele: objetivo, dias por semana,
// tempo por treino, equipamento disponível e dor no joelho (0–10).
// É um assistente de regras claras (sem custo, sem internet) — não substitui
// médico, fisioterapeuta nem personal presencial, principalmente com o
// joelho acidentado.

export type Equipamento = 'academia' | 'casa' | 'elastico'

export interface PersonalPrefs {
  objetivo: TreinoObjetivoId
  diasSemana: number // 2–6
  minutos: number // por treino
  equipamento: Equipamento
  dorJoelho: number // 0–10
}

export interface DiaPlano {
  dia: string
  foco: string
  exercicios: Exercicio[]
  observacao: string
}

export interface PlanoSemanal {
  dias: DiaPlano[]
  avisos: string[]
  intensidade: 'leve' | 'moderada' | 'forte'
}

/** Exercícios que pedem equipamento de academia (polia/barra/banco). */
const SO_ACADEMIA = new Set(['supino', 'triceps-corda', 'leg-press', 'bicicleta-ergometrica'])
/** Em casa sem equipamento: troca por alternativa do próprio catálogo. */
const TROCA_CASA: Record<string, string> = {
  supino: 'flexao-parede',
  'triceps-corda': 'flexao-parede',
  'leg-press': 'agachamento-cadeira',
  'bicicleta-ergometrica': 'elevacao-joelho-apoiado',
  'remada-curvada': 'remada-elastico',
  stiff: 'ponte-gluteo',
}

function exercicioPorId(id: string): Exercicio | undefined {
  return todosExercicios().find((e) => e.id === id)
}

/** Ajusta a lista ao equipamento: em casa, troca o que é só de academia. */
export function ajustarEquipamento(exercicios: Exercicio[], equipamento: Equipamento): Exercicio[] {
  if (equipamento === 'academia') return exercicios
  const out: Exercicio[] = []
  for (const ex of exercicios) {
    if (SO_ACADEMIA.has(ex.id) || (equipamento === 'casa' && ex.id === 'remada-curvada')) {
      const troca = exercicioPorId(TROCA_CASA[ex.id] || '')
      if (troca && !out.some((e) => e.id === troca.id)) out.push(troca)
    } else if (!out.some((e) => e.id === ex.id)) out.push(ex)
  }
  return out
}

/**
 * Ajuste pela dor no joelho:
 * 0–3 segue normal · 4–6 tira o que força o joelho e reduz a dose ·
 * 7–10 só mobilidade/fortalecimento leve e procurar profissional.
 */
export function ajustarPorDor(exercicios: Exercicio[], dorJoelho: number): { exercicios: Exercicio[]; aviso: string } {
  const dor = Math.max(0, Math.min(10, dorJoelho || 0))
  if (dor >= 7) {
    const leves = treinoPorId('joelho').exercicios.filter((e) => !e.cuidadoJoelho)
    return {
      exercicios: leves.slice(0, 4),
      aviso: '🚨 Dor alta no joelho hoje: nada de treino pesado. Só fortalecimento leve sem dor e, se a dor continuar, procure médico/fisioterapeuta antes de treinar de novo.',
    }
  }
  if (dor >= 4) {
    return {
      exercicios: exercicios.filter((e) => !e.cuidadoJoelho),
      aviso: '⚠️ Dor moderada no joelho: tirei os exercícios que forçam o joelho e reduza a carga/amplitude. Dor que aumenta durante o exercício = pare.',
    }
  }
  return { exercicios, aviso: '' }
}

const DIAS_SEMANA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

/** Monta o plano da semana conforme objetivo, tempo, equipamento e dor. */
export function planoSemanal(prefs: PersonalPrefs): PlanoSemanal {
  const dias = Math.max(2, Math.min(6, Math.round(prefs.diasSemana) || 3))
  const minutos = Math.max(15, Math.min(120, prefs.minutos || 90))
  const porTreino = minutos <= 25 ? 4 : minutos <= 45 ? 6 : 8
  const base = treinoPorId(prefs.objetivo)
  const joelho = treinoPorId('joelho')
  const avisos: string[] = []
  const intensidade: PlanoSemanal['intensidade'] =
    prefs.dorJoelho >= 7 || prefs.objetivo === 'joelho' ? 'leve' : minutos >= 60 && dias >= 4 ? 'forte' : 'moderada'
  if (prefs.objetivo !== 'joelho') avisos.push('🦵 Todo plano inclui fortalecimento do joelho 2x na semana — joelho forte protege nos outros treinos.')
  if (minutos <= 25) avisos.push('⏱️ Treino curto: poucos exercícios, descanso curto entre séries (30–45s). Melhor feito que perfeito.')

  const plano: DiaPlano[] = []
  for (let i = 0; i < dias; i++) {
    const diaJoelho = prefs.objetivo !== 'joelho' && (i === 1 || i === dias - 1) && dias >= 3
    const fonte = diaJoelho ? joelho : base
    // alterna a ordem para não repetir sempre os mesmos primeiros exercícios
    const rotacionados = [...fonte.exercicios.slice(i % 3), ...fonte.exercicios.slice(0, i % 3)]
    let lista = ajustarEquipamento(rotacionados, prefs.equipamento)
    const ajuste = ajustarPorDor(lista, prefs.dorJoelho)
    lista = ajuste.exercicios.slice(0, porTreino)
    if (ajuste.aviso && !avisos.includes(ajuste.aviso)) avisos.push(ajuste.aviso)
    plano.push({
      dia: DIAS_SEMANA[Math.floor((i * 6) / dias)] || DIAS_SEMANA[i],
      foco: diaJoelho ? '🦵 Fortalecimento do joelho' : `${base.emoji} ${base.nome}`,
      exercicios: lista,
      observacao: prefs.dorJoelho >= 7
        ? 'Leve, sem dor. Parou de doer? Aí sim volta ao plano normal.'
        : `Aquecimento 5 min + ${lista.length} exercícios em ~${minutos} min. Anote a carga e tente progredir um pouquinho por semana.`,
    })
  }
  return { dias: plano, avisos, intensidade }
}

// ─── Registro de evolução ────────────────────────────────────────────────────

export interface EvolucaoEntry {
  data: string // ISO yyyy-mm-dd
  objetivo: TreinoObjetivoId
  feito: boolean
  pesoKg: number // 0 = não informado
  dorJoelho: number // 0–10
  nota: string
}

export const EVOLUCAO_KEY = 'kr-treino-evolucao'
export const PERSONAL_KEY = 'kr-personal-prefs'

export function parseEvolucao(raw: unknown): EvolucaoEntry[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((e): e is EvolucaoEntry => !!e && typeof e === 'object' && typeof (e as EvolucaoEntry).data === 'string')
    .map((e) => ({
      data: e.data,
      objetivo: (['emagrecimento', 'massa', 'joelho'].includes(e.objetivo) ? e.objetivo : 'joelho') as TreinoObjetivoId,
      feito: !!e.feito,
      pesoKg: typeof e.pesoKg === 'number' && e.pesoKg > 0 ? e.pesoKg : 0,
      dorJoelho: Math.max(0, Math.min(10, Number(e.dorJoelho) || 0)),
      nota: typeof e.nota === 'string' ? e.nota : '',
    }))
    .sort((a, b) => b.data.localeCompare(a.data))
    .slice(0, 180)
}

/** Resumo da evolução: treinos feitos, sequência e variação de peso/dor. */
export function resumoEvolucao(entries: EvolucaoEntry[], hojeISO: string) {
  const feitos = entries.filter((e) => e.feito)
  const ultimos7 = feitos.filter((e) => {
    const diff = (Date.parse(hojeISO) - Date.parse(e.data)) / 86400000
    return diff >= 0 && diff < 7
  }).length
  const comPeso = entries.filter((e) => e.pesoKg > 0)
  const pesoAtual = comPeso[0]?.pesoKg || 0
  const pesoInicial = comPeso[comPeso.length - 1]?.pesoKg || 0
  const dores = entries.slice(0, 7).map((e) => e.dorJoelho)
  const dorMedia = dores.length ? Math.round((dores.reduce((s, d) => s + d, 0) / dores.length) * 10) / 10 : 0
  return {
    totalFeitos: feitos.length,
    ultimos7,
    pesoAtual,
    variacaoPeso: pesoAtual && pesoInicial ? Math.round((pesoAtual - pesoInicial) * 10) / 10 : 0,
    dorMedia,
  }
}

// ─── Modos + rotina semanal de 5 dias (ele treina 5x/semana) ────────────────
// Rotina adaptada ao joelho acidentado SEM dor aguda: perna 2x com exercícios
// controlados, sem impacto (nada de pular/correr), amplitude parcial quando
// precisar. Dor aguda = parar o treino de perna e procurar profissional.

export type ModoTreino = 'academia' | 'casa' | 'corrido' | 'recuperacao'
export type Nivel = 'iniciante' | 'intermediario' | 'avancado'
export type Desconforto = 'nenhum' | 'leve' | 'moderado' | 'agudo'
export type Foco = 'equilibrio' | 'emagrecimento' | 'massa' | 'joelho' | 'forca'

export const MODOS: { id: ModoTreino; nome: string; emoji: string; desc: string }[] = [
  { id: 'academia', nome: 'Academia completa', emoji: '🏋️', desc: 'Equipamentos da academia, treino completo' },
  { id: 'casa', nome: 'Em casa', emoji: '🏠', desc: 'Sem equipamento ou só elástico/garrafas' },
  { id: 'corrido', nome: 'Dia corrido (20 min)', emoji: '⏱️', desc: 'Versão curta: só os exercícios principais' },
  { id: 'recuperacao', nome: 'Recuperação do joelho', emoji: '🦵', desc: 'Dia leve: fortalecimento e mobilidade, sem carga pesada' },
]

export interface DiaRotina {
  dia: string
  titulo: string
  foco: string
  exercicioIds: string[]
  cardio: string
}

export const ROTINA_5_DIAS: DiaRotina[] = [
  {
    dia: 'Segunda', titulo: 'A — Peito, ombro e tríceps', foco: 'Empurrar (parte de cima)',
    exercicioIds: ['supino', 'desenvolvimento-ombro', 'flexao-parede', 'triceps-corda'],
    cardio: '🚶 10 min caminhada leve no final',
  },
  {
    dia: 'Terça', titulo: 'B — Pernas + joelho protegido', foco: 'Perna controlada, sem impacto e sem dor aguda',
    exercicioIds: ['isometria-quadriceps', 'leg-press', 'ponte-gluteo', 'panturrilha', 'equilibrio-um-pe'],
    cardio: '🚴 10–15 min bicicleta leve (sem impacto no joelho)',
  },
  {
    dia: 'Quarta', titulo: 'C — Costas e bíceps', foco: 'Puxar (parte de cima)',
    exercicioIds: ['remada-curvada', 'remada-elastico', 'rosca-direta', 'prancha'],
    cardio: '🚶 10 min caminhada leve no final',
  },
  {
    dia: 'Quinta', titulo: 'D — Glúteo, posterior e core', foco: 'Parte de trás da perna + barriga, joelho descansando da carga',
    exercicioIds: ['stiff', 'ponte-gluteo', 'abducao-quadril', 'prancha', 'alongamento-posterior'],
    cardio: '🚴 10 min bicicleta leve',
  },
  {
    dia: 'Sexta', titulo: 'E — Corpo inteiro leve + joelho', foco: 'Circuito leve e fortalecimento final da semana',
    exercicioIds: ['agachamento-cadeira', 'elevacao-perna-reta', 'mini-agachamento-parede', 'extensao-joelho-sentado', 'marcha-apoiado'],
    cardio: '🚶 15–20 min caminhada (emagrecimento) ou bicicleta',
  },
]

export interface AjustePersonal {
  diasSemana: number
  minutos: number
  nivel: Nivel
  desconforto: Desconforto
  foco: Foco
  modo: ModoTreino
}

export interface RotinaAjustada {
  dias: (DiaRotina & { exercicios: Exercicio[]; observacao: string })[]
  avisos: string[]
  seriesSugeridas: string
}

/** Dor aguda/moderada muda a rotina: perna vira recuperação, sem forçar. */
export function rotinaAjustada(ajuste: AjustePersonal): RotinaAjustada {
  const avisos: string[] = []
  const seriesSugeridas =
    ajuste.nivel === 'iniciante' ? '2–3 séries por exercício, carga leve, técnica primeiro'
    : ajuste.nivel === 'intermediario' ? '3–4 séries por exercício, progredindo a carga aos poucos'
    : '4 séries por exercício, carga desafiadora com técnica limpa'
  if (ajuste.desconforto === 'agudo') {
    avisos.push('🚨 Desconforto agudo no joelho: NÃO treine perna com carga hoje. Só recuperação leve sem dor e procure médico/fisioterapeuta se persistir, inchar ou travar.')
  } else if (ajuste.desconforto === 'moderado') {
    avisos.push('⚠️ Desconforto moderado: reduzi os exercícios que forçam o joelho, amplitude parcial e carga leve. Aumentou a dor durante o exercício? Pare.')
  } else if (ajuste.desconforto === 'leve') {
    avisos.push('🦵 Desconforto leve: treino normal com atenção — aquecimento caprichado e nada de impacto.')
  }
  if (ajuste.foco === 'equilibrio') avisos.push('⚖️ Foco equilibrado — emagrecer + ganhar massa: musculação progressiva para segurar/construir músculo, cardio sem impacto no final, proteína em todas as refeições e sono. A balança pode descer devagar enquanto a cintura diminui e a força sobe: acompanhe medidas, fotos e cargas, não só o peso. Se usa remédio que reduz o apetite ou faz acompanhamento com nutricionista, mantenha as orientações deles e avise se faltar energia, enjoo ou perda rápida de força.')
  if (ajuste.foco === 'emagrecimento') avisos.push('🔥 Foco emagrecimento: mantenha o cardio no final de cada dia e descanso curto (30–60s) entre séries.')
  if (ajuste.foco === 'massa') avisos.push('💪 Foco massa: tente subir um pouquinho a carga ou 1 repetição por semana e capriche na proteína e no sono.')
  if (ajuste.foco === 'joelho') avisos.push('🦵 Foco joelho: os dias B e E são os mais importantes — não pule o fortalecimento.')
  if (ajuste.foco === 'forca') avisos.push('🏋️ Foco força: exercícios principais com mais descanso (2–3 min) entre séries pesadas.')
  if (ajuste.modo === 'corrido' || ajuste.minutos <= 25) avisos.push('⏱️ Modo corrido: só os 3 primeiros exercícios de cada dia, sem enrolar no celular. 😉')
  if (ajuste.modo === 'recuperacao') avisos.push('🦵 Modo recuperação: semana leve inteira para o joelho — mobilidade, isometria e cardio sem impacto.')

  const limite = ajuste.modo === 'corrido' || ajuste.minutos <= 25 ? 3 : ajuste.minutos <= 45 ? 5 : 8
  const equipamento: Equipamento = ajuste.modo === 'casa' ? 'casa' : 'academia'
  const dias = ROTINA_5_DIAS.slice(0, Math.max(2, Math.min(5, ajuste.diasSemana || 5))).map((d) => {
    let exercicios = d.exercicioIds
      .map((id) => exercicioPorId(id === 'marcha-apoiado' ? 'elevacao-joelho-apoiado' : id))
      .filter((e): e is Exercicio => !!e)
    exercicios = ajustarEquipamento(exercicios, equipamento)
    if (ajuste.modo === 'recuperacao' || ajuste.desconforto === 'agudo') {
      exercicios = treinoPorId('joelho').exercicios.filter((e) => !e.cuidadoJoelho)
    } else if (ajuste.desconforto === 'moderado') {
      exercicios = exercicios.filter((e) => !e.cuidadoJoelho)
    }
    return {
      ...d,
      exercicios: exercicios.slice(0, limite),
      observacao: `${seriesSugeridas}. Tempo do dia (~${ajuste.minutos} min): aquecimento 8 min + exercícios com descanso + ${d.cardio.replace(/^[^ ]+ /, '')} + alongamento 5 min.`,
    }
  })
  return { dias, avisos, seriesSugeridas }
}

// ─── 🌱 Iniciante: ele não conhece totalmente os exercícios ─────────────────
// Vídeo passo a passo é essencial: cada exercício tem dica de iniciante,
// erro comum para evitar e respiração, além do botão de vídeo bem visível.

export const DICAS_INICIANTE: Record<string, { dica: string; erro: string }> = {
  'caminhada-inclinada': { dica: 'Comece devagar nos primeiros 5 min para aquecer.', erro: 'Segurar nas barras da esteira o tempo todo (diminui o gasto).' },
  'bicicleta-ergometrica': { dica: 'Banco alto o bastante para a perna quase esticar embaixo.', erro: 'Banco baixo demais, forçando o joelho dobrado.' },
  'agachamento-cadeira': { dica: 'Use a cadeira como referência, sem sentar com tudo.', erro: 'Joelho caindo para dentro ao levantar.' },
  'flexao-parede': { dica: 'Quanto mais longe os pés da parede, mais difícil.', erro: 'Bumbum para trás, corpo quebrado no meio.' },
  'remada-elastico': { dica: 'Aperte as costas como se quisesse segurar um lápis entre elas.', erro: 'Encolher os ombros até a orelha.' },
  'elevacao-joelho-apoiado': { dica: 'Segure firme no apoio e suba só até onde não dói.', erro: 'Pular ou balançar o corpo para subir a perna.' },
  prancha: { dica: 'Comece com 15–20 segundos bem feitos.', erro: 'Bumbum muito alto ou quadril caindo.' },
  supino: { dica: 'Peça ajuda ou use halteres leves no começo.', erro: 'Descer a barra no pescoço e cotovelos abertos a 90°.' },
  'remada-curvada': { dica: 'Imagine puxar com os cotovelos, não com as mãos.', erro: 'Arredondar as costas ao puxar.' },
  'desenvolvimento-ombro': { dica: 'Barriga contraída para proteger a lombar.', erro: 'Arquear as costas para empurrar o peso.' },
  'rosca-direta': { dica: 'Cotovelo parado: só o antebraço se mexe.', erro: 'Balançar o corpo para levantar o peso.' },
  'triceps-corda': { dica: 'Abra a corda no final, apertando atrás do braço.', erro: 'Cotovelos abrindo para os lados.' },
  'leg-press': { dica: 'Pés altos na plataforma e amplitude curta no começo protegem o joelho.', erro: 'Travar o joelho esticado no topo e descer demais.' },
  stiff: { dica: 'Pense em empurrar o bumbum para trás, como fechar uma porta.', erro: 'Dobrar as costas em vez do quadril.' },
  panturrilha: { dica: 'Segure em algo para equilibrar e suba bem alto.', erro: 'Fazer rápido, sem alongar embaixo.' },
  'isometria-quadriceps': { dica: 'Você deve ver a coxa “acordar” e a patela subir um pouquinho.', erro: 'Prender a respiração durante o aperto.' },
  'elevacao-perna-reta': { dica: 'Aperte a coxa antes de levantar a perna.', erro: 'Levantar alto demais arquivando a lombar.' },
  'ponte-gluteo': { dica: 'Empurre pelos calcanhares e aperte o bumbum no topo.', erro: 'Subir arquivando as costas em vez do glúteo.' },
  'abducao-quadril': { dica: 'Ponta do pé apontando para frente, não para cima.', erro: 'Girar o tronco para levantar mais alto.' },
  'mini-agachamento-parede': { dica: 'Desça só um palmo no começo; tempo vale mais que amplitude.', erro: 'Joelho passando muito da ponta do pé com dor.' },
  'extensao-joelho-sentado': { dica: 'Segure 2 segundos no topo apertando a coxa.', erro: 'Chutar a perna para cima com impulso.' },
  'equilibrio-um-pe': { dica: 'Olhe para um ponto fixo na parede.', erro: 'Joelho travado esticado o tempo todo.' },
  'alongamento-posterior': { dica: 'Alongamento é desconforto leve, nunca dor forte.', erro: 'Forçar balançando o corpo.' },
}

export function dicaExercicio(id: string): { dica: string; erro: string } {
  return DICAS_INICIANTE[id] || { dica: 'Assista ao vídeo antes da primeira série e comece leve.', erro: 'Querer pegar peso antes de aprender o movimento.' }
}

export const GUIA_INICIANTE = [
  '▶️ Antes de cada exercício novo, toque em “Assistir passo a passo” e veja o vídeo inteiro uma vez.',
  '🏋️ Primeira semana: peso leve, só para aprender o movimento. Técnica primeiro, carga depois.',
  '😮‍💨 Respire: solte o ar no esforço (empurrar/puxar) e puxe o ar na volta. Nunca prenda a respiração.',
  '🦵 Joelho: desconforto leve pode acontecer; dor aguda, inchaço ou travamento = parar e avisar/procurar profissional.',
  '📈 Anote a carga de cada exercício na evolução — progredir um pouquinho por semana é o segredo.',
]

// ─── 🦵 Joelho que dói e limita a carga: plano SEM dor ──────────────────────
// Regra de ouro: treinar sem dor aguda. Desconforto leve (0–3/10) que some
// depois pode ser aceitável; dor que aumenta durante o exercício, passa de
// 3/10 ou fica pior no dia seguinte = carga/amplitude demais, reduzir.

export const REGRA_DOR = [
  '✅ Sem dor ou desconforto leve (0–3/10) durante e depois: pode continuar, progredindo devagar.',
  '⚠️ Dor 4–6/10 ou aumentando durante o exercício: pare aquele exercício, reduza carga e amplitude, ou troque pela alternativa de baixo impacto.',
  '🚨 Dor aguda/forte (7–10/10), fisgada, travamento, falseio ou inchaço: pare o treino de perna na hora. Não force.',
  '📅 No dia seguinte o joelho acordou pior que o normal? O treino anterior foi demais — reduza na próxima vez.',
  '🏋️ Carga certa para ele agora: a que permite fazer todas as repetições com técnica limpa e SEM dor, sobrando 2–3 repetições “no tanque”.',
]

export const SINAIS_ALERTA = [
  'Dor aguda que não passa em poucos dias',
  'Inchaço no joelho depois do treino',
  'Joelho travando, falseando ou “saindo do lugar”',
  'Dor que acorda à noite ou piora semana após semana',
  'Não conseguir apoiar o peso na perna',
]

export const AVALIACAO_PROFISSIONAL =
  '🩺 Como o joelho já foi acidentado, dói e limita a carga, o ideal é uma avaliação com ' +
  'ortopedista e/ou fisioterapeuta antes de progredir carga na perna. Leve esta rotina impressa/' +
  'no celular e mostre o que dói e o que não dói — isso ajuda muito na avaliação. Este plano ' +
  'é um guia geral sem dor, não substitui essa avaliação.'

/** Troca exercício que força o joelho por alternativa de baixo impacto. */
export const ALTERNATIVAS_BAIXO_IMPACTO: { de: string; para: string; motivo: string }[] = [
  { de: 'leg-press', para: 'agachamento-cadeira', motivo: 'Amplitude controlada pela cadeira, carga do próprio corpo' },
  { de: 'agachamento-cadeira', para: 'mini-agachamento-parede', motivo: 'Amplitude bem menor, isometria sem movimento' },
  { de: 'mini-agachamento-parede', para: 'isometria-quadriceps', motivo: 'Sem dobrar o joelho, só apertar a coxa' },
  { de: 'elevacao-joelho-apoiado', para: 'caminhada-inclinada', motivo: 'Caminhada leve em vez de elevar o joelho repetido' },
  { de: 'equilibrio-um-pe', para: 'ponte-gluteo', motivo: 'Fortalece glúteo deitado, sem apoiar todo o peso num joelho só' },
  { de: 'stiff', para: 'ponte-gluteo', motivo: 'Posterior/glúteo sem carga na coluna e joelho quase parado' },
]

export function alternativaBaixoImpacto(exercicioId: string): Exercicio | undefined {
  const alt = ALTERNATIVAS_BAIXO_IMPACTO.find((a) => a.de === exercicioId)
  return alt ? exercicioPorId(alt.para) : undefined
}

/**
 * Vídeo reserva de cada exercício: vídeos reais e gratuitos do YouTube,
 * conferidos um a um em 13/12/2026 (busca + oEmbed oficial respondendo =
 * vídeo existe e aceita tocar embutido). Tocar em "Assistir" abre ESTE
 * vídeo na hora, dentro do app, sem depender da busca interna responder;
 * a busca continua rodando atrás para trazer outras opções tocáveis.
 */
export interface VideoReserva { videoId: string; title: string; author: string; lengthSeconds: number; thumbnail: string }
export const VIDEOS_RESERVA: Record<string, VideoReserva> = {
  'caminhada-inclinada': { videoId: 'qPoethgMkrc', title: "EXERCÍCIO CAMINHADA NA ESTEIRA ERGOMÉTRICA - MÉTODO YOUFISIO", author: "Canal das Fraturas", lengthSeconds: 129, thumbnail: 'https://i.ytimg.com/vi/qPoethgMkrc/mqdefault.jpg' },
  'bicicleta-ergometrica': { videoId: 'D7oQfQiE00A', title: "Veja como regular a bike de ciclismo indoor - Spinning", author: "Danilo Heraclio", lengthSeconds: 57, thumbnail: 'https://i.ytimg.com/vi/D7oQfQiE00A/mqdefault.jpg' },
  'agachamento-cadeira': { videoId: 'Ow_BScDOP_o', title: "AGACHAMENTO NA CADEIRA  - Como Executar Corretamente", author: "Moisés Kalebbe - Assessoria Online", lengthSeconds: 68, thumbnail: 'https://i.ytimg.com/vi/Ow_BScDOP_o/mqdefault.jpg' },
  'flexao-parede': { videoId: 'FZri6wK5we4', title: "Flexão de braços na parede explicação", author: "Adrenalina Training", lengthSeconds: 35, thumbnail: 'https://i.ytimg.com/vi/FZri6wK5we4/mqdefault.jpg' },
  'remada-elastico': { videoId: 'nbeUmDlFwe4', title: "Remada com elástico | EXERCÍCIO PARA COSTAS", author: "Personal Fábio Silva", lengthSeconds: 24, thumbnail: 'https://i.ytimg.com/vi/nbeUmDlFwe4/mqdefault.jpg' },
  'elevacao-joelho-apoiado': { videoId: 'Jj10vOkrfzE', title: "Sair do sedentarismo em casa, sem equipamentos - CAMINHADA EM CASA 2025 - Carol Borba", author: "Carol Borba", lengthSeconds: 1060, thumbnail: 'https://i.ytimg.com/vi/Jj10vOkrfzE/mqdefault.jpg' },
  'prancha': { videoId: 'zV0BHmqB2jw', title: "Como fazer uma prancha isométrica?", author: "CliSantiago", lengthSeconds: 30, thumbnail: 'https://i.ytimg.com/vi/zV0BHmqB2jw/mqdefault.jpg' },
  'supino': { videoId: 'DrIZblSimW8', title: "CHEST PRESS - EXECUÇÃO CORRETA", author: "One More Academia", lengthSeconds: 88, thumbnail: 'https://i.ytimg.com/vi/DrIZblSimW8/mqdefault.jpg' },
  'remada-curvada': { videoId: '8hmYxGeYb8I', title: "Como definir as COSTAS - Remada Curvada", author: "Tay Training", lengthSeconds: 303, thumbnail: 'https://i.ytimg.com/vi/8hmYxGeYb8I/mqdefault.jpg' },
  'desenvolvimento-ombro': { videoId: 'MmHTcVK-1tU', title: "DESENVOLVIMENTO COM HALTERES #execução #ombro", author: "Jonathan Augusto Fit", lengthSeconds: 36, thumbnail: 'https://i.ytimg.com/vi/MmHTcVK-1tU/mqdefault.jpg' },
  'rosca-direta': { videoId: 'hemxXmD6l4w', title: "Rosca direta com barra w | Como fazer rosca direta", author: "Lukas Rodrigues Treinador", lengthSeconds: 257, thumbnail: 'https://i.ytimg.com/vi/hemxXmD6l4w/mqdefault.jpg' },
  'triceps-corda': { videoId: 'M-DTY40JG9M', title: "Tríceps Pulley na Polia com Corda | Execução Correta (Rope Pushdown)", author: "Atlas Treino", lengthSeconds: 31, thumbnail: 'https://i.ytimg.com/vi/M-DTY40JG9M/mqdefault.jpg' },
  'leg-press': { videoId: 'uAhwZitFh3g', title: "SAIBA A MANEIRA CORRETA DE FAZER LEG PRESS NA ACADEMIA!", author: "Canal das Fraturas", lengthSeconds: 183, thumbnail: 'https://i.ytimg.com/vi/uAhwZitFh3g/mqdefault.jpg' },
  'stiff': { videoId: 'jSomWOwLiGE', title: "LEVANTAMENTO TERRA ROMENO - COMO FAZER?", author: "Miqueias Alves Personal", lengthSeconds: 48, thumbnail: 'https://i.ytimg.com/vi/jSomWOwLiGE/mqdefault.jpg' },
  'panturrilha': { videoId: 'of5Z7yj-HqY', title: "Panturrilha em pé na máquina – execução correta – Via Brasil Club", author: "Via Brasil Club", lengthSeconds: 54, thumbnail: 'https://i.ytimg.com/vi/of5Z7yj-HqY/mqdefault.jpg' },
  'isometria-quadriceps': { videoId: 'RPkYRvJ7MU8', title: "Exercícios Isométricos para Joelho e Quadril FORTALECIMENTO Clínica de Fisioterapia Dr. Robson Sitta", author: "Dr. Robson Sitta", lengthSeconds: 756, thumbnail: 'https://i.ytimg.com/vi/RPkYRvJ7MU8/mqdefault.jpg' },
  'elevacao-perna-reta': { videoId: 'uqA_5jseMIc', title: "EXERCÍCIO: ELEVAÇÃO DA PERNA RETA", author: "ABIAS TEAM FIGHT", lengthSeconds: 87, thumbnail: 'https://i.ytimg.com/vi/uqA_5jseMIc/mqdefault.jpg' },
  'ponte-gluteo': { videoId: 'Luvxb1b_Thw', title: "Ponte de Glúteo - Execução do Exercício", author: "Alarcon Preparação Física", lengthSeconds: 51, thumbnail: 'https://i.ytimg.com/vi/Luvxb1b_Thw/mqdefault.jpg' },
  'abducao-quadril': { videoId: 'ptu1IDCO-Fc', title: "Abdução de Quadril no solo com Mini Band Joelhos", author: "Lifestyle App", lengthSeconds: 37, thumbnail: 'https://i.ytimg.com/vi/ptu1IDCO-Fc/mqdefault.jpg' },
  'mini-agachamento-parede': { videoId: 'i3dNhtvTJQ4', title: "Exercícios p/ FORTALECER O JOELHO em casa  - Nível 0 - Técnicas simples p/ atrites e condropatias", author: "Dr. Rodrigo Lopes - Fisioterapeuta", lengthSeconds: 1193, thumbnail: 'https://i.ytimg.com/vi/i3dNhtvTJQ4/mqdefault.jpg' },
  'extensao-joelho-sentado': { videoId: 'lmK4wsg8GAM', title: "Extensão de Joelhos - Exercício para Coxa", author: "MyTrainingPRO", lengthSeconds: 58, thumbnail: 'https://i.ytimg.com/vi/lmK4wsg8GAM/mqdefault.jpg' },
  'equilibrio-um-pe': { videoId: 'W-kw8Mn6F8Y', title: "Exercícios de equilíbrio e propriocepção", author: "Keyner Luiz", lengthSeconds: 41, thumbnail: 'https://i.ytimg.com/vi/W-kw8Mn6F8Y/mqdefault.jpg' },
  'alongamento-posterior': { videoId: 'O2qEPsnrxYY', title: "Rotina de Alongamento / Mobilidade para Posterior de Coxa", author: "Rafael Andrade", lengthSeconds: 1126, thumbnail: 'https://i.ytimg.com/vi/O2qEPsnrxYY/mqdefault.jpg' },
}
export function videoReserva(exercicioId: string): VideoReserva | null {
  return VIDEOS_RESERVA[exercicioId] || null
}
