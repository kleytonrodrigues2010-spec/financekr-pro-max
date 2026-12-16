// 🏋️ Treino da semana (Seg–Sex) — divisão das imagens que o Kleyton mandou:
// Seg peito+tríceps · Ter costas+bíceps · Qua pernas · Qui ombro+abdômen ·
// Sex braços. Exercícios e séries/repetições exatamente como nas imagens.
// Iniciante: cada exercício tem dica simples, erro comum e busca de vídeo.
// 🦵 Joelho acidentado: a dor do dia (0–10) ajusta o treino de pernas —
// dor moderada troca o que força o joelho por alternativa segura e reduz o
// resto; dor alta transforma a quarta em recuperação leve, sem carga.
// Este plano é um guia geral e não substitui médico/fisioterapeuta.

/** Movimento da figurinha animada (SVG desenhado no app, sem imagem externa). */
export type Movimento =
  | 'supino-reto' | 'supino-inclinado' | 'crucifixo' | 'triceps-corda'
  | 'triceps-testa' | 'mergulho-banco'
  | 'puxada' | 'remada-baixa' | 'remada-unilateral' | 'rosca-direta'
  | 'rosca-martelo' | 'rosca-scott'
  | 'agachamento' | 'leg-press' | 'cadeira-extensora' | 'mesa-flexora'
  | 'stiff' | 'panturrilha'
  | 'desenvolvimento' | 'elevacao-lateral' | 'crucifixo-inverso'
  | 'abdominal-polia' | 'elevacao-pernas' | 'prancha'
  | 'rosca-alternada' | 'rosca-concentrada' | 'rosca-inversa'
  | 'triceps-pulley' | 'triceps-frances' | 'paralelas'
  // alternativas seguras para o joelho
  | 'agachamento-cadeira' | 'mini-agachamento-parede' | 'extensao-sentado'
  | 'isometria-quadriceps' | 'ponte-gluteo' | 'elevacao-perna-reta'
  | 'abducao-quadril' | 'panturrilha-sentado'

export type ImpactoJoelho = 'nenhum' | 'baixo' | 'medio' | 'alto'

export interface AlternativaSegura {
  nome: string
  dose: string
  movimento: Movimento
  dica: string
  buscaVideo: string
}

export interface ExercicioSemana {
  id: string
  nome: string
  grupo: string
  series: number
  reps: string
  /** Ex.: "4 × 8–10" — séries/repetições da imagem. */
  dose: string
  movimento: Movimento
  /** O que a figurinha mostra, em linguagem simples. */
  descricaoMovimento: string
  dica: string
  erro: string
  descanso: string
  buscaVideo: string
  impactoJoelho: ImpactoJoelho
  /** Troca quando a dor no joelho está moderada (4–6). */
  alternativaModerada?: AlternativaSegura
  /** Troca quando a dor está alta (7–10): recuperação leve, sem carga. */
  alternativaAlta?: AlternativaSegura
}

export interface DiaTreino {
  id: 'seg' | 'ter' | 'qua' | 'qui' | 'sex'
  dia: string
  curto: string
  titulo: string
  emoji: string
  foco: string
  aquecimento: string
  exercicios: ExercicioSemana[]
}

const busca = (nome: string) => `${nome} execução correta iniciante musculação`

type ExInput = Omit<ExercicioSemana, 'dose' | 'buscaVideo' | 'descanso' | 'impactoJoelho'> &
  Partial<Pick<ExercicioSemana, 'buscaVideo' | 'descanso' | 'impactoJoelho'>>

function ex(e: ExInput): ExercicioSemana {
  return {
    descanso: '60–90s',
    impactoJoelho: 'nenhum',
    ...e,
    dose: `${e.series} × ${e.reps}`,
    buscaVideo: e.buscaVideo || busca(e.nome),
  }
}

function alt(nome: string, dose: string, movimento: Movimento, dica: string): AlternativaSegura {
  return { nome, dose, movimento, dica, buscaVideo: busca(nome) }
}

export const TREINO_SEMANA: DiaTreino[] = [
  {
    id: 'seg', dia: 'Segunda-feira', curto: 'Seg', titulo: 'Peito + Tríceps', emoji: '🫁',
    foco: 'Empurrar: peito primeiro, tríceps (atrás do braço) depois.',
    aquecimento: '5 min de caminhada leve + 1 série bem leve do supino só para aprender o movimento.',
    exercicios: [
      ex({ id: 'supino-reto', nome: 'Supino reto', grupo: 'Peito', series: 4, reps: '8–10', movimento: 'supino-reto',
        descricaoMovimento: 'Deitado no banco, empurra a barra para cima e desce até perto do peito.',
        dica: 'Pés firmes no chão e costas apoiadas. Comece com halteres leves ou peça ajuda na barra.',
        erro: 'Descer a barra no pescoço e abrir os cotovelos a 90°.' }),
      ex({ id: 'supino-inclinado', nome: 'Supino inclinado', grupo: 'Peito', series: 3, reps: '10–12', movimento: 'supino-inclinado',
        descricaoMovimento: 'Banco inclinado: empurra o peso para cima, trabalhando a parte de cima do peito.',
        dica: 'Inclinação leve do banco (uns 30°). Desça controlando, sem deixar o peso cair.',
        erro: 'Inclinar demais o banco e virar exercício de ombro.' }),
      ex({ id: 'crucifixo', nome: 'Crucifixo', grupo: 'Peito', series: 3, reps: '12', movimento: 'crucifixo',
        descricaoMovimento: 'Deitado, abre os braços para os lados e fecha como um abraço.',
        dica: 'Peso leve e cotovelos levemente dobrados o tempo todo, como abraçar uma árvore.',
        erro: 'Esticar totalmente os cotovelos e descer demais, forçando o ombro.' }),
      ex({ id: 'triceps-corda', nome: 'Tríceps corda', grupo: 'Tríceps', series: 3, reps: '12', movimento: 'triceps-corda',
        descricaoMovimento: 'Na polia alta, empurra a corda para baixo esticando os braços.',
        dica: 'Cotovelos colados no corpo: só o antebraço se mexe. Abra a corda no final.',
        erro: 'Balançar o corpo e abrir os cotovelos para os lados.' }),
      ex({ id: 'triceps-testa', nome: 'Tríceps testa', grupo: 'Tríceps', series: 3, reps: '10', movimento: 'triceps-testa',
        descricaoMovimento: 'Deitado, desce a barra em direção à testa dobrando só os cotovelos e estica de volta.',
        dica: 'Peso leve no começo e cotovelos apontando para o teto, sem abrir.',
        erro: 'Mover os ombros junto e descer rápido demais perto do rosto.' }),
      ex({ id: 'mergulho-banco', nome: 'Mergulho no banco', grupo: 'Tríceps', series: 3, reps: '12', movimento: 'mergulho-banco',
        descricaoMovimento: 'Mãos no banco atrás do corpo: desce dobrando os cotovelos e empurra para subir.',
        dica: 'Pés mais perto do corpo = mais fácil. Desça só até onde o ombro não dói.',
        erro: 'Descer fundo demais forçando o ombro e afastar o bumbum do banco.' }),
    ],
  },
  {
    id: 'ter', dia: 'Terça-feira', curto: 'Ter', titulo: 'Costas + Bíceps', emoji: '🦅',
    foco: 'Puxar: costas primeiro, bíceps (frente do braço) depois.',
    aquecimento: '5 min de caminhada leve + 1 série leve da puxada sentindo as costas.',
    exercicios: [
      ex({ id: 'puxada', nome: 'Puxada na polia', grupo: 'Costas', series: 4, reps: '10', movimento: 'puxada',
        descricaoMovimento: 'Sentado, puxa a barra de cima até perto do peito e volta devagar.',
        dica: 'Peito aberto e ombros para baixo. Imagine puxar com os cotovelos, não com as mãos.',
        erro: 'Balançar o tronco para trás para “roubar” no movimento.' }),
      ex({ id: 'remada-baixa', nome: 'Remada baixa', grupo: 'Costas', series: 3, reps: '10–12', movimento: 'remada-baixa',
        descricaoMovimento: 'Sentado, puxa o cabo em direção à barriga apertando as costas.',
        dica: 'Coluna reta e aperte as costas no final, como segurar um lápis entre elas.',
        erro: 'Arredondar as costas e puxar só com os braços.' }),
      ex({ id: 'remada-unilateral', nome: 'Remada unilateral', grupo: 'Costas', series: 3, reps: '10 por lado', movimento: 'remada-unilateral',
        descricaoMovimento: 'Um joelho e uma mão no banco; com a outra mão puxa o halter até a barriga.',
        dica: 'Costas retas, paralelas ao chão. Puxe o cotovelo para trás, perto do corpo.',
        erro: 'Girar o tronco para levantar o peso.' }),
      ex({ id: 'rosca-direta', nome: 'Rosca direta', grupo: 'Bíceps', series: 3, reps: '10', movimento: 'rosca-direta',
        descricaoMovimento: 'Em pé, sobe a barra/halteres dobrando os cotovelos e desce controlando.',
        dica: 'Cotovelos parados, colados no corpo: só o antebraço se mexe.',
        erro: 'Balançar o corpo para ajudar a subir o peso.' }),
      ex({ id: 'rosca-martelo', nome: 'Rosca martelo', grupo: 'Bíceps', series: 3, reps: '12', movimento: 'rosca-martelo',
        descricaoMovimento: 'Igual à rosca direta, mas com as palmas viradas uma para a outra, como segurar um martelo.',
        dica: 'Pegada neutra (polegar para cima) o movimento inteiro.',
        erro: 'Subir rápido e descer despencando, sem controlar.' }),
      ex({ id: 'rosca-scott', nome: 'Rosca Scott', grupo: 'Bíceps', series: 3, reps: '12', movimento: 'rosca-scott',
        descricaoMovimento: 'Braços apoiados no banco Scott: sobe e desce o peso sem tirar o braço do apoio.',
        dica: 'Peso leve: o apoio não deixa roubar. Não estique totalmente embaixo no começo.',
        erro: 'Levantar o bumbum do banco e usar impulso.' }),
    ],
  },
  {
    id: 'qua', dia: 'Quarta-feira', curto: 'Qua', titulo: 'Pernas', emoji: '🦵',
    foco: 'Coxa, posterior e panturrilha — sempre sem dor aguda no joelho acidentado.',
    aquecimento: '5–8 min de bicicleta leve (sem impacto) + apertar a coxa algumas vezes para “acordar” o joelho.',
    exercicios: [
      ex({ id: 'agachamento', nome: 'Agachamento', grupo: 'Pernas', series: 4, reps: '8–10', movimento: 'agachamento', descanso: '90s–2min',
        impactoJoelho: 'alto',
        descricaoMovimento: 'Em pé, senta para trás como numa cadeira invisível e levanta empurrando o chão.',
        dica: 'Comece sem peso ou com peso leve, descendo só até onde NÃO dói. Joelho alinhado com a ponta do pé.',
        erro: 'Joelho caindo para dentro e descer fundo com dor.',
        alternativaModerada: alt('Agachamento na cadeira (sentar e levantar)', '3 × 10–12', 'agachamento-cadeira',
          'A cadeira limita a descida e protege o joelho. Sente só encostando e levante pelos calcanhares, sem dor.'),
        alternativaAlta: alt('Isometria de quadríceps (apertar a coxa)', '3 × 10 apertos de 5s', 'isometria-quadriceps',
          'Deitado ou sentado, perna esticada: aperte a coxa empurrando atrás do joelho contra o chão. Sem dobrar o joelho, sem carga.') }),
      ex({ id: 'leg-press', nome: 'Leg press', grupo: 'Pernas', series: 3, reps: '10–12', movimento: 'leg-press', descanso: '90s',
        impactoJoelho: 'alto',
        descricaoMovimento: 'Sentado na máquina, empurra a plataforma com os pés e volta controlando.',
        dica: 'Pés altos na plataforma protegem mais o joelho. Amplitude curta no começo e carga leve.',
        erro: 'Travar o joelho esticado no topo e descer a plataforma demais.',
        alternativaModerada: alt('Mini agachamento na parede (isometria)', '3 × 20–40s', 'mini-agachamento-parede',
          'Costas na parede, desça só um pouquinho e segure. Se doer, suba um pouco — menos amplitude.'),
        alternativaAlta: alt('Ponte de glúteo', '3 × 12–15', 'ponte-gluteo',
          'Deitado, joelhos dobrados: levante o quadril apertando o bumbum, segure 2s e desça devagar. Joelho quase parado.') }),
      ex({ id: 'cadeira-extensora', nome: 'Cadeira extensora', grupo: 'Pernas', series: 3, reps: '12', movimento: 'cadeira-extensora',
        impactoJoelho: 'medio',
        descricaoMovimento: 'Sentado, estica as pernas levantando o peso da máquina e desce controlando.',
        dica: 'Carga leve e movimento devagar. Se der dor no joelho, reduza a carga ou pare.',
        erro: 'Chutar o peso para cima com impulso e deixar cair na volta.',
        alternativaModerada: alt('Extensão do joelho sentado (sem peso)', '3 × 12–15 por perna', 'extensao-sentado',
          'Sentado na cadeira, estique a perna devagar, segure 2s apertando a coxa e desça controlando.'),
        alternativaAlta: alt('Elevação da perna reta', '3 × 10–15 por perna', 'elevacao-perna-reta',
          'Deitado, um joelho dobrado e o outro esticado: levante a perna esticada até a altura do outro joelho e desça devagar.') }),
      ex({ id: 'mesa-flexora', nome: 'Mesa flexora', grupo: 'Posterior', series: 3, reps: '12', movimento: 'mesa-flexora',
        impactoJoelho: 'baixo',
        descricaoMovimento: 'Deitado de bruços na máquina, dobra os joelhos trazendo o peso em direção ao bumbum.',
        dica: 'Quadril colado no banco e movimento controlado, sem impulso.',
        erro: 'Levantar o quadril do banco para ajudar.' ,
        alternativaAlta: alt('Abdução de quadril deitado de lado', '3 × 12–15 por lado', 'abducao-quadril',
          'Deitado de lado, levante a perna de cima sem girar o tronco. Fortalece o quadril que protege o joelho.') }),
      ex({ id: 'stiff', nome: 'Stiff', grupo: 'Posterior', series: 3, reps: '10', movimento: 'stiff', descanso: '90s',
        impactoJoelho: 'baixo',
        descricaoMovimento: 'Em pé, empurra o bumbum para trás descendo o peso perto das pernas, joelhos quase retos.',
        dica: 'Pense em fechar uma porta com o bumbum. Coluna reta o tempo todo, peso leve no começo.',
        erro: 'Dobrar as costas em vez do quadril e afastar o peso das pernas.',
        alternativaAlta: alt('Ponte de glúteo (pés afastados)', '3 × 12–15', 'ponte-gluteo',
          'Mesma ponte, com os pés um pouco mais longe do corpo para pegar mais o posterior, sem carga.') }),
      ex({ id: 'panturrilha', nome: 'Panturrilha em pé', grupo: 'Panturrilha', series: 4, reps: '15', movimento: 'panturrilha',
        impactoJoelho: 'baixo',
        descricaoMovimento: 'Sobe na ponta dos pés o máximo que der, segura 1s e desce devagar.',
        dica: 'Segure em algo para equilibrar. Alongue bem embaixo antes de subir de novo.',
        erro: 'Fazer rápido, quicando, sem alongar embaixo.',
        alternativaAlta: alt('Panturrilha sentado (sem peso)', '3 × 15–20', 'panturrilha-sentado',
          'Sentado, suba e desça a ponta dos pés devagar, sem apoiar peso no joelho.') }),
    ],
  },
  {
    id: 'qui', dia: 'Quinta-feira', curto: 'Qui', titulo: 'Ombro + Abdômen', emoji: '🏔️',
    foco: 'Ombros primeiro, barriga (core) depois.',
    aquecimento: '5 min de caminhada leve + girar os braços devagar para aquecer os ombros.',
    exercicios: [
      ex({ id: 'desenvolvimento', nome: 'Desenvolvimento', grupo: 'Ombro', series: 4, reps: '8–10', movimento: 'desenvolvimento', descanso: '90s',
        descricaoMovimento: 'Halteres na altura das orelhas: empurra para cima até quase esticar os braços.',
        dica: 'Barriga contraída para proteger a lombar. Pode fazer sentado, com encosto.',
        erro: 'Arquear as costas para empurrar o peso.' }),
      ex({ id: 'elevacao-lateral', nome: 'Elevação lateral', grupo: 'Ombro', series: 4, reps: '12–15', movimento: 'elevacao-lateral',
        descricaoMovimento: 'Abre os braços para os lados até a altura dos ombros, como asas.',
        dica: 'Peso leve e cotovelos levemente dobrados. Suba até a linha do ombro, sem passar.',
        erro: 'Usar impulso do corpo e encolher os ombros até a orelha.' }),
      ex({ id: 'crucifixo-inverso', nome: 'Crucifixo inverso', grupo: 'Ombro', series: 3, reps: '12', movimento: 'crucifixo-inverso',
        descricaoMovimento: 'Tronco inclinado para frente: abre os braços para os lados apertando atrás dos ombros.',
        dica: 'Peso bem leve e costas retas. Imagine abrir os braços como asas.',
        erro: 'Levantar o tronco junto e balançar os halteres.' }),
      ex({ id: 'abdominal-polia', nome: 'Abdominal na polia', grupo: 'Abdômen', series: 3, reps: '15', movimento: 'abdominal-polia',
        descricaoMovimento: 'Ajoelhado de frente para a polia alta, enrola o tronco para baixo contraindo a barriga.',
        dica: 'Use um colchonete nos joelhos. O movimento é enrolar a coluna, não puxar com os braços.',
        erro: 'Sentar nos calcanhares usando o quadril em vez da barriga.' }),
      ex({ id: 'elevacao-pernas', nome: 'Elevação de pernas', grupo: 'Abdômen', series: 3, reps: '12', movimento: 'elevacao-pernas',
        descricaoMovimento: 'Pendurado na barra (ou apoiado), levanta as pernas contraindo a barriga e desce devagar.',
        dica: 'Difícil no começo: dobre os joelhos e suba só um pouco. Sem balançar o corpo.',
        erro: 'Balançar para ganhar impulso e descer despencando.' }),
      ex({ id: 'prancha', nome: 'Prancha', grupo: 'Abdômen', series: 3, reps: '30–45s', movimento: 'prancha',
        descricaoMovimento: 'Antebraços no chão e corpo reto como uma tábua, segurando o tempo da série.',
        dica: 'Barriga contraída e bumbum na linha do corpo. Comece com 20–30s bem feitos.',
        erro: 'Bumbum muito alto ou quadril caindo para o chão.' }),
    ],
  },
  {
    id: 'sex', dia: 'Sexta-feira', curto: 'Sex', titulo: 'Braços', emoji: '💪',
    foco: 'Bíceps e tríceps no mesmo dia para fechar a semana.',
    aquecimento: '5 min de caminhada leve + 1 série leve da rosca alternada.',
    exercicios: [
      ex({ id: 'rosca-alternada', nome: 'Rosca alternada', grupo: 'Bíceps', series: 3, reps: '10 por braço', movimento: 'rosca-alternada',
        descricaoMovimento: 'Sobe um halter de cada vez, girando a palma para cima durante a subida.',
        dica: 'Cotovelos colados no corpo e sem balançar o tronco.',
        erro: 'Alternar rápido demais, usando impulso.' }),
      ex({ id: 'rosca-concentrada', nome: 'Rosca concentrada', grupo: 'Bíceps', series: 3, reps: '12 por braço', movimento: 'rosca-concentrada',
        descricaoMovimento: 'Sentado, cotovelo apoiado na parte interna da coxa: sobe o halter apertando o bíceps.',
        dica: 'Peso leve e movimento devagar, sentindo o bíceps trabalhar.',
        erro: 'Ajudar com o ombro e tirar o cotovelo da coxa.' }),
      ex({ id: 'rosca-inversa', nome: 'Rosca inversa', grupo: 'Bíceps/antebraço', series: 3, reps: '12', movimento: 'rosca-inversa',
        descricaoMovimento: 'Igual à rosca direta, mas com as palmas viradas para baixo (pegada pronada).',
        dica: 'Peso mais leve que na rosca direta — o antebraço cansa rápido.',
        erro: 'Dobrar os punhos para trás durante a subida.' }),
      ex({ id: 'triceps-pulley', nome: 'Tríceps pulley', grupo: 'Tríceps', series: 3, reps: '12', movimento: 'triceps-pulley',
        descricaoMovimento: 'Na polia alta com barra, empurra para baixo esticando os braços.',
        dica: 'Cotovelos parados ao lado do corpo; aperte atrás do braço no final.',
        erro: 'Inclinar o corpo todo para empurrar com o peso do corpo.' }),
      ex({ id: 'triceps-frances', nome: 'Tríceps francês', grupo: 'Tríceps', series: 3, reps: '10', movimento: 'triceps-frances',
        descricaoMovimento: 'Halter atrás da cabeça: estica os braços para cima e desce dobrando só os cotovelos.',
        dica: 'Cotovelos apontando para frente, sem abrir. Peso leve e controlado.',
        erro: 'Abrir os cotovelos para os lados e arquear a lombar.' }),
      ex({ id: 'paralelas', nome: 'Paralelas (mergulho)', grupo: 'Tríceps', series: 3, reps: 'até a falha', movimento: 'paralelas',
        descricaoMovimento: 'Nas barras paralelas, desce dobrando os cotovelos e empurra para subir.',
        dica: 'Iniciante: apoie os pés no chão ou use a máquina assistida e pare 1–2 repetições ANTES da falha total. Desça só até onde o ombro não dói.',
        erro: 'Descer fundo demais e balançar as pernas para subir.' }),
    ],
  },
]

export const GUIA_SEMANA_INICIANTE = [
  '▶️ Antes de cada exercício novo, toque em “Ver vídeo” e assista uma vez inteira.',
  '🏋️ Primeiras semanas: peso leve, só para aprender o movimento. A carga certa deixa sobrar 2–3 repetições “no tanque”.',
  '😮‍💨 Respire: solte o ar no esforço (empurrar/puxar) e puxe o ar na volta. Nunca prenda a respiração.',
  '⏱️ Descanse 60–90s entre séries (90s–2min nos exercícios pesados) e anote a carga que usou.',
  '🦵 Joelho: desconforto leve (0–3/10) pode acontecer; dor que aumenta, inchaço ou travamento = pare e ajuste a dor aqui no app.',
  '📈 Progresso: quando completar todas as repetições com técnica limpa, suba um pouquinho a carga na semana seguinte.',
]

export const AVISO_SEMANA_JOELHO =
  '🦵 Joelho acidentado: informe a dor de hoje (0–10) antes de treinar. Na quarta (pernas), ' +
  'dor moderada troca os exercícios que forçam o joelho por alternativas seguras e reduz o resto; ' +
  'dor alta vira recuperação leve sem carga. Dor aguda, inchaço, travamento ou falseio = pare e ' +
  'procure médico/fisioterapeuta. Este plano não substitui avaliação profissional.'

// ─── 🦵 Ajuste pela dor no joelho (0–10) ────────────────────────────────────

export type FaixaDor = 'ok' | 'moderada' | 'alta'

export function clampDor(dor: number): number {
  if (!Number.isFinite(dor)) return 0
  return Math.max(0, Math.min(10, Math.round(dor)))
}

export function faixaDor(dor: number): FaixaDor {
  const d = clampDor(dor)
  return d >= 7 ? 'alta' : d >= 4 ? 'moderada' : 'ok'
}

export interface ExercicioAjustado {
  original: ExercicioSemana
  nome: string
  dose: string
  series: number
  movimento: Movimento
  dica: string
  buscaVideo: string
  status: 'normal' | 'reduzido' | 'trocado'
  motivo: string
}

export interface DiaAjustado {
  dia: DiaTreino
  faixa: FaixaDor
  exercicios: ExercicioAjustado[]
  aviso: string
  /** true quando a quarta virou recuperação (dor alta). */
  recuperacao: boolean
}

function normal(e: ExercicioSemana): ExercicioAjustado {
  return { original: e, nome: e.nome, dose: e.dose, series: e.series, movimento: e.movimento,
    dica: e.dica, buscaVideo: e.buscaVideo, status: 'normal', motivo: '' }
}

function trocado(e: ExercicioSemana, a: AlternativaSegura, motivo: string): ExercicioAjustado {
  const series = parseInt(a.dose, 10) || 3
  return { original: e, nome: a.nome, dose: a.dose, series, movimento: a.movimento,
    dica: a.dica, buscaVideo: a.buscaVideo, status: 'trocado', motivo }
}

/**
 * Ajusta o dia pela dor no joelho:
 * 0–3 segue o plano · 4–6 (pernas) troca o que força o joelho e reduz o
 * resto em 1 série · 7–10 (pernas) só recuperação leve sem carga.
 * Nos outros dias o treino segue, com aviso para treinar sentado/apoiado.
 */
export function ajustarDiaPorDor(dia: DiaTreino, dor: number): DiaAjustado {
  const d = clampDor(dor)
  const faixa = faixaDor(d)
  const ehPernas = dia.id === 'qua'

  if (!ehPernas) {
    const aviso = faixa === 'alta'
      ? `🚨 Dor ${d}/10 no joelho: hoje é ${dia.titulo.toLowerCase()}, então dá para treinar a parte de cima sentado ou apoiado, sem carregar peso andando pela academia. Se a dor estiver forte mesmo parado, descanse e procure médico/fisioterapeuta.`
      : faixa === 'moderada'
        ? `⚠️ Dor ${d}/10 no joelho: treino de ${dia.titulo.toLowerCase()} segue normal, mas evite carregar peso pesado andando e apoie-se ao levantar. Amanhã a gente reavalia a perna.`
        : `✅ Dor ${d}/10: pode seguir o plano. Peso leve de iniciante, técnica primeiro.`
    return { dia, faixa, exercicios: dia.exercicios.map(normal), aviso, recuperacao: false }
  }

  if (faixa === 'ok') {
    return { dia, faixa, exercicios: dia.exercicios.map(normal), recuperacao: false,
      aviso: `✅ Dor ${d}/10: pernas liberadas no plano normal — mas carga leve, amplitude só até onde não dói e sem impacto. Aumentou a dor durante um exercício? Pare ele e suba a dor aqui.` }
  }

  if (faixa === 'moderada') {
    const exercicios = dia.exercicios.map((e) => {
      if (e.alternativaModerada && (e.impactoJoelho === 'alto' || e.impactoJoelho === 'medio')) {
        return trocado(e, e.alternativaModerada,
          `Trocado por dor ${d}/10: ${e.nome.toLowerCase()} força o joelho hoje.`)
      }
      const series = Math.max(2, e.series - 1)
      return { ...normal(e), series, dose: `${series} × ${e.reps} · carga leve`, status: 'reduzido' as const,
        motivo: `Reduzido por dor ${d}/10: 1 série a menos e carga leve, sem dor.` }
    })
    return { dia, faixa, exercicios, recuperacao: false,
      aviso: `⚠️ Dor ${d}/10 no joelho: troquei agachamento, leg press e extensora por alternativas seguras e reduzi o resto. Nada de forçar amplitude nem carga hoje — dor que aumenta durante o exercício = pare.` }
  }

  const exercicios = dia.exercicios.map((e) =>
    e.alternativaAlta
      ? trocado(e, e.alternativaAlta, `Recuperação por dor ${d}/10: sem carga no joelho hoje.`)
      : normal(e))
  return { dia, faixa, exercicios, recuperacao: true,
    aviso: `🚨 Dor ${d}/10 no joelho: hoje NÃO é dia de treinar perna com carga. Virou recuperação leve (fortalecimento sem dobrar/forçar o joelho). Se a dor continuar alta, inchar, travar ou falsear, procure médico/fisioterapeuta antes de voltar à perna.` }
}

export function diaPorId(id: DiaTreino['id']): DiaTreino {
  return TREINO_SEMANA.find((d) => d.id === id) || TREINO_SEMANA[0]
}

/** Dia do plano para uma data (Seg–Sex); sábado/domingo = descanso (null). */
export function diaDeHoje(data: Date = new Date()): DiaTreino | null {
  const dow = data.getDay() // 0 dom … 6 sáb
  return dow >= 1 && dow <= 5 ? TREINO_SEMANA[dow - 1] : null
}

export function totalSeries(exercicios: ExercicioAjustado[]): number {
  return exercicios.reduce((s, e) => s + e.series, 0)
}

export function todosExerciciosSemana(): ExercicioSemana[] {
  return TREINO_SEMANA.flatMap((d) => d.exercicios)
}
