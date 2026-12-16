// Ferramentas KR — funções puras (testáveis) das ferramentas das imagens + 10 novas.
export interface ToolDef { id: string; icon: string; name: string; cat: string; desc: string; nova?: boolean }
export const TOOLS: ToolDef[] = [
  // Das imagens (UTILIXS) que faltavam no app
  { id: 'qr', icon: '📷', name: 'Leitor de QR', cat: 'escanear', desc: 'Lê QR pela câmera ou foto' },
  { id: 'loterias', icon: '🍀', name: 'Loterias', cat: 'resultados', desc: 'Conferir números e resultado oficial' },
  { id: 'arquivos', icon: '🗂️', name: 'Arquivos', cat: 'PDF e converter', desc: 'Foto vira PDF, comprimir e converter' },
  { id: 'cep', icon: '📍', name: 'Buscar CEP', cat: 'endereço', desc: 'Endereço pelo CEP' },
  { id: 'ondeassistir', icon: '🎬', name: 'Onde assistir', cat: 'filmes e séries', desc: 'Acha em qual streaming está' },
  { id: 'moedas', icon: '💱', name: 'Moedas', cat: 'cotação', desc: 'Converter dólar, euro e mais' },
  { id: 'medidas', icon: '📐', name: 'Conversor de medidas', cat: 'converter', desc: 'km, kg, litros, polegadas…' },
  { id: 'tradutor', icon: '🌐', name: 'Tradutor', cat: 'idiomas', desc: 'Traduz texto na hora' },
  { id: 'dicionario', icon: '📖', name: 'Dicionário', cat: 'palavras', desc: 'Significado da palavra' },
  { id: 'corrigir', icon: '✏️', name: 'Corrigir textos', cat: 'revisar', desc: 'Arruma pontuação e espaços' },
  { id: 'transcrever', icon: '🎙️', name: 'Transcrever áudio', cat: 'áudio → texto', desc: 'Fala e vira texto' },
  { id: 'mares', icon: '🌊', name: 'Marés', cat: 'praias', desc: 'Tábua de marés oficial' },
  { id: 'clima', icon: '🌦️', name: 'Clima', cat: 'tempo', desc: 'Tempo agora e próximos dias' },
  { id: 'plantas', icon: '🌱', name: 'Plantas e plantio', cat: 'horta', desc: 'Agenda de rega das plantas' },
  { id: 'fuso', icon: '🕐', name: 'Fuso horário', cat: 'relógio', desc: 'Hora nas cidades do mundo' },
  { id: 'removerfundo', icon: '🖼️', name: 'Remover fundo', cat: 'foto → PNG', desc: 'Fundo simples vira transparente' },
  { id: 'sollua', icon: '🌙', name: 'Sol e lua', cat: 'céu', desc: 'Nascer/pôr do sol e fase da lua' },
  { id: 'astronomia', icon: '🪐', name: 'Astronomia', cat: 'universo', desc: 'Lua, ISS e céu de hoje' },
  { id: 'cronometro', icon: '⏱️', name: 'Cronômetro', cat: 'tempo', desc: 'Cronômetro e timer' },
  { id: 'receitas', icon: '🍳', name: 'Receitas', cat: 'cozinha', desc: 'Buscar receita e ajustar porções' },
  { id: 'esportes', icon: '⚽', name: 'Esportes ao vivo', cat: 'ao vivo', desc: 'Placar e jogos de hoje' },
  { id: 'encomenda', icon: '📦', name: 'Rastrear encomenda', cat: 'encomenda', desc: 'Correios, Shopee e transportadoras' },
  { id: 'velocidade', icon: '🚀', name: 'Teste de velocidade', cat: 'internet', desc: 'Velocidade da sua internet' },
  { id: 'sons', icon: '🌧️', name: 'Sons para relaxar', cat: 'dormir', desc: 'Chuva, mar e ruído pra dormir' },
  { id: 'noticias', icon: '📰', name: 'Notícias do dia', cat: 'manchetes', desc: 'Manchetes de agora' },
  { id: 'farmacia', icon: '💊', name: 'Farmácia perto', cat: 'perto de mim', desc: 'Farmácias perto de você' },
  { id: 'socorros', icon: '🆘', name: 'Primeiros socorros', cat: 'emergência', desc: 'O que fazer e telefones úteis' },
  { id: 'palavras', icon: '🔤', name: 'Jogos de palavras', cat: 'passatempo', desc: 'Desembaralhe a palavra' },
  { id: 'capitais', icon: '🌍', name: 'Mapa-múndi e capitais', cat: 'geografia', desc: 'Capitais dos países' },
  { id: 'distancia', icon: '🧭', name: 'Distância entre lugares', cat: 'viagem', desc: 'Quantos km entre duas cidades' },
  { id: 'guia', icon: '🗺️', name: 'Guia turístico', cat: 'viagem', desc: 'O que fazer na cidade' },
  { id: 'flashcards', icon: '🃏', name: 'Flashcards', cat: 'estudar', desc: 'Cartões pra memorizar' },
  { id: 'libras', icon: '🤟', name: 'Libras', cat: 'traduzir', desc: 'Alfabeto e tradutor VLibras' },
  { id: 'xadrez', icon: '♟️', name: 'Xadrez', cat: 'jogar', desc: 'Tabuleiro pra jogar a dois' },
  { id: 'quiz', icon: '❓', name: 'Quiz', cat: 'perguntas', desc: 'Perguntas e respostas' },
  { id: 'enem', icon: '🎓', name: 'Simulado ENEM e concursos', cat: 'estudar', desc: 'Questões com cronômetro' },
  { id: 'wikipedia', icon: '📚', name: 'Wikipédia de bolso', cat: 'ler e aprender', desc: 'Buscar qualquer assunto' },
  { id: 'atlas', icon: '🗣️', name: 'Atlas de idiomas', cat: 'línguas do mundo', desc: 'Frases úteis em vários idiomas' },
  { id: 'invencoes', icon: '💡', name: 'Linha do tempo das invenções', cat: 'história', desc: 'Invenções por ano' },
  { id: 'cientistas', icon: '🔬', name: 'Cientistas', cat: 'descobertas', desc: 'Quem descobriu o quê' },
  { id: 'letras', icon: '🎵', name: 'Letras de música', cat: 'cantar junto', desc: 'Achar a letra da música' },
  { id: 'citacoes', icon: '💬', name: 'Citações', cat: 'poesia', desc: 'Frase do dia pra compartilhar' },
  { id: 'arte', icon: '🎨', name: 'Arte', cat: 'arte', desc: 'Desenhar e paleta de cores' },
  { id: 'onibus', icon: '🚌', name: 'Ônibus e metrô', cat: 'transporte', desc: 'Rotas e horários em SP' },
  { id: 'barras', icon: '🏷️', name: 'Leitor de código de barras', cat: 'escanear', desc: 'Lê e gera código de barras' },
  { id: 'etiquetas', icon: '🏷️', name: 'Etiquetas para lojas', cat: 'loja', desc: 'Etiqueta de preço pra imprimir' },
  { id: 'ingredientes', icon: '🧪', name: 'Leitor de ingredientes', cat: 'saúde', desc: 'Alerta de açúcar, sódio e alergênicos' },
  { id: 'fakenews', icon: '🛡️', name: 'Detector de fake news', cat: 'checar antes', desc: 'Confira antes de compartilhar' },
  { id: 'jogos', icon: '🎲', name: 'Jogos clássicos', cat: 'jogar', desc: 'Jogo da velha contra o celular' },
  // 10 novas baseadas nas imagens
  { id: 'pomodoro', icon: '🍅', name: 'Pomodoro Foco', cat: 'foco', desc: '25 min de foco, 5 de pausa', nova: true },
  { id: 'senha', icon: '🔐', name: 'Gerador de senha forte', cat: 'segurança', desc: 'Senha difícil de adivinhar', nova: true },
  { id: 'wifiqr', icon: '📶', name: 'QR do Wi-Fi', cat: 'compartilhar', desc: 'Visita escaneia e conecta', nova: true },
  { id: 'dividir', icon: '🧾', name: 'Dividir a conta', cat: 'restaurante', desc: 'Conta + gorjeta por pessoa', nova: true },
  { id: 'datas', icon: '📅', name: 'Dias entre datas', cat: 'calendário', desc: 'Quantos dias faltam ou passaram', nova: true },
  { id: 'sorteador', icon: '🎰', name: 'Sorteador', cat: 'sorteio', desc: 'Sortear nome ou número', nova: true },
  { id: 'contador', icon: '🔢', name: 'Contador de palavras', cat: 'texto', desc: 'Palavras, letras e tempo de leitura', nova: true },
  { id: 'lanterna', icon: '🔦', name: 'Lanterna de tela', cat: 'emergência', desc: 'Tela branca bem forte', nova: true },
  { id: 'nivel', icon: '📏', name: 'Nível bolha', cat: 'obra', desc: 'Veja se está reto', nova: true },
  { id: 'decibel', icon: '🔊', name: 'Medidor de barulho', cat: 'som', desc: 'Decibéis pelo microfone', nova: true },
]

export const UNITS: Record<string, { label: string; toBase: number }[]> = {
  comprimento: [
    { label: 'km', toBase: 1000 }, { label: 'm', toBase: 1 }, { label: 'cm', toBase: 0.01 },
    { label: 'mm', toBase: 0.001 }, { label: 'milha', toBase: 1609.34 }, { label: 'polegada', toBase: 0.0254 }, { label: 'pé', toBase: 0.3048 },
  ],
  peso: [
    { label: 'kg', toBase: 1 }, { label: 'g', toBase: 0.001 }, { label: 'tonelada', toBase: 1000 }, { label: 'libra', toBase: 0.4536 },
  ],
  volume: [
    { label: 'litro', toBase: 1 }, { label: 'ml', toBase: 0.001 }, { label: 'galão', toBase: 3.785 }, { label: 'xícara', toBase: 0.24 },
  ],
  temperatura: [
    { label: '°C', toBase: 1 }, { label: '°F', toBase: 1 }, { label: 'K', toBase: 1 },
  ],
}
export function convertUnit(kind: string, value: number, from: string, to: string): number {
  if (kind === 'temperatura') {
    const c = from === '°C' ? value : from === '°F' ? (value - 32) * 5 / 9 : value - 273.15
    return to === '°C' ? c : to === '°F' ? c * 9 / 5 + 32 : c + 273.15
  }
  const list = UNITS[kind] || []
  const f = list.find((u) => u.label === from); const t = list.find((u) => u.label === to)
  if (!f || !t) return 0
  return (value * f.toBase) / t.toBase
}

export function moonPhase(date = new Date()): { age: number; illum: number; name: string; emoji: string } {
  const synodic = 29.53058867
  const known = Date.UTC(2000, 0, 6, 18, 14) / 86400000
  const age = (((date.getTime() / 86400000 - known) % synodic) + synodic) % synodic
  const illum = Math.round((1 - Math.cos((2 * Math.PI * age) / synodic)) / 2 * 100)
  const names: [string, string][] = [['Lua nova', '🌑'], ['Crescente', '🌒'], ['Quarto crescente', '🌓'], ['Crescente gibosa', '🌔'], ['Lua cheia', '🌕'], ['Minguante gibosa', '🌖'], ['Quarto minguante', '🌗'], ['Minguante', '🌘']]
  const idx = Math.floor(((age / synodic) * 8 + 0.5)) % 8
  return { age: Math.round(age * 10) / 10, illum, name: names[idx][0], emoji: names[idx][1] }
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(lat2 - lat1); const dLon = rad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
}

export function fixText(raw: string): string {
  let t = raw.replace(/\s+/g, ' ').replace(/\s+([,.!?;:])/g, '$1').replace(/([,.!?;:])([^\s\d])/g, '$1 $2').trim()
  t = t.replace(/(^\w|[.!?]\s+\w)/g, (m) => m.toUpperCase())
  t = t.replace(/\bi\b/g, 'eu').replace(/\bvc\b/gi, 'você').replace(/\btbm\b/gi, 'também').replace(/\bpq\b/gi, 'porque').replace(/\bta\b/gi, 'tá')
  if (t && !/[.!?…]$/.test(t)) t += '.'
  return t
}

export function analyzeIngredients(raw: string): { alerts: string[]; count: number } {
  const t = raw.toLowerCase()
  const checks: [RegExp, string][] = [
    [/açúcar|acucar|glicose|xarope|maltodextrina|frutose/, '🍬 Tem açúcar (ou parecido) — cuidado se controla glicose.'],
    [/sódio|sodio|sal\b|glutamato/, '🧂 Tem sódio/sal — cuidado com pressão.'],
    [/leite|lactose|caseína|caseina|soro de leite/, '🥛 Tem leite/lactose.'],
    [/glúten|gluten|trigo|cevada|centeio/, '🌾 Tem glúten/trigo.'],
    [/amendoim|castanha|nozes|avelã/, '🥜 Tem oleaginosas (alergia comum).'],
    [/soja/, '🫘 Tem soja.'],
    [/ovo|albumina/, '🥚 Tem ovo.'],
    [/gordura hidrogenada|gordura vegetal|óleo de palma/, '🛢️ Tem gordura hidrogenada/palma.'],
    [/cafeína|cafeina|taurina/, '⚡ Tem cafeína/energético.'],
    [/corante|conservante|aromatizante|edulcorante|aspartame|sucralose/, '🧪 Tem aditivos (corante/conservante/adoçante).'],
  ]
  const alerts = checks.filter(([re]) => re.test(t)).map(([, m]) => m)
  const count = raw.split(/[,;]/).map((s) => s.trim()).filter(Boolean).length
  if (!alerts.length && raw.trim()) alerts.push('✅ Nada dos alertas comuns apareceu na lista colada.')
  return { alerts, count }
}

export function fakeNewsScore(answers: boolean[]): { score: number; verdict: string } {
  const score = answers.filter(Boolean).length
  const verdict = score >= 4 ? '🟢 Parece confiável, mas confira a fonte mesmo assim.'
    : score >= 2 ? '🟡 Desconfie: confira em outro site antes de compartilhar.'
    : '🔴 Alto risco de fake news: não compartilhe sem checar.'
  return { score, verdict }
}

export function splitBill(totalCents: number, people: number, tipPct: number): { withTip: number; each: number } {
  const withTip = Math.round(totalCents * (1 + tipPct / 100))
  return { withTip, each: people > 0 ? Math.ceil(withTip / people) : withTip }
}

export function daysBetween(a: string, b: string): number {
  const d1 = new Date(a + 'T12:00:00').getTime(); const d2 = new Date(b + 'T12:00:00').getTime()
  return Math.round((d2 - d1) / 86400000)
}

export function wordStats(text: string): { words: number; chars: number; sentences: number; readMin: number } {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  const sentences = (text.match(/[.!?…]+/g) || []).length
  return { words, chars: text.length, sentences, readMin: Math.max(words ? 1 : 0, Math.ceil(words / 180)) }
}

export function strongPassword(len = 16, rand: () => number = Math.random): string {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789!@#$%&*?'
  return Array.from({ length: len }, () => chars[Math.floor(rand() * chars.length)]).join('')
}

export const CAPITALS: [string, string][] = [
  ['Brasil', 'Brasília'], ['Argentina', 'Buenos Aires'], ['Chile', 'Santiago'], ['Peru', 'Lima'], ['Colômbia', 'Bogotá'],
  ['México', 'Cidade do México'], ['Estados Unidos', 'Washington'], ['Canadá', 'Ottawa'], ['Portugal', 'Lisboa'], ['Espanha', 'Madri'],
  ['França', 'Paris'], ['Itália', 'Roma'], ['Alemanha', 'Berlim'], ['Inglaterra/Reino Unido', 'Londres'], ['Japão', 'Tóquio'],
  ['China', 'Pequim'], ['Coreia do Sul', 'Seul'], ['Índia', 'Nova Délhi'], ['Austrália', 'Camberra'], ['Egito', 'Cairo'],
  ['África do Sul', 'Pretória'], ['Rússia', 'Moscou'], ['Turquia', 'Ancara'], ['Uruguai', 'Montevidéu'], ['Paraguai', 'Assunção'],
  ['Bolívia', 'Sucre (constitucional) / La Paz (governo)'], ['Venezuela', 'Caracas'], ['Equador', 'Quito'], ['Cuba', 'Havana'], ['Angola', 'Luanda'],
]
export const INVENTIONS: [number, string][] = [
  [1440, 'Imprensa de Gutenberg'], [1769, 'Máquina a vapor (Watt)'], [1804, 'Locomotiva a vapor'], [1826, 'Primeira fotografia'],
  [1876, 'Telefone (Bell)'], [1879, 'Lâmpada elétrica (Edison)'], [1885, 'Automóvel (Benz)'], [1895, 'Cinema (irmãos Lumière)'],
  [1903, 'Avião (irmãos Wright)'], [1906, '14-bis de Santos Dumont'], [1928, 'Penicilina (Fleming)'], [1930, 'Televisão'],
  [1947, 'Transistor'], [1969, 'Homem na Lua'], [1973, 'Celular (Motorola)'], [1983, 'Internet (TCP/IP)'],
  [1989, 'World Wide Web (Tim Berners-Lee)'], [2007, 'iPhone'], [2022, 'IA generativa popular (ChatGPT)'],
]
export const SCIENTISTS: [string, string][] = [
  ['Isaac Newton', 'Gravidade e leis do movimento'], ['Marie Curie', 'Radioatividade (2 Nobel)'], ['Albert Einstein', 'Relatividade E=mc²'],
  ['Charles Darwin', 'Evolução das espécies'], ['Ada Lovelace', 'Primeiro programa de computador'], ['Santos Dumont', 'Aviação (14-bis e dirigíveis)'],
  ['Nikola Tesla', 'Corrente alternada'], ['Galileu Galilei', 'Telescópio e método científico'], ['Louis Pasteur', 'Vacinas e pasteurização'],
  ['Katherine Johnson', 'Cálculos da NASA'], ['César Lattes', 'Méson pi (físico brasileiro)'], ['Johanna Döbereiner', 'Fixação de nitrogênio (Brasil)'],
]
export const QUOTES: string[] = [
  '“A persistência é o caminho do êxito.” — Charles Chaplin',
  '“Quem tem um porquê enfrenta qualquer como.” — Nietzsche',
  '“Não é o mais forte que sobrevive, é o que melhor se adapta.” — Darwin',
  '“A melhor hora de plantar uma árvore foi há 20 anos. A segunda melhor é agora.” — Provérbio chinês',
  '“Disciplina é fazer o que precisa, mesmo sem vontade.”',
  '“Pequenos passos todos os dias vencem grandes saltos de vez em quando.”',
  '“O dinheiro é um ótimo servo, mas um péssimo patrão.”',
  '“Comece onde você está, use o que você tem, faça o que você pode.” — Arthur Ashe',
]
export const QUIZ: { q: string; opts: string[]; ok: number }[] = [
  { q: 'Qual é a capital do Brasil?', opts: ['Rio de Janeiro', 'Brasília', 'São Paulo', 'Salvador'], ok: 1 },
  { q: 'Quantos minutos tem 2 horas e meia?', opts: ['120', '140', '150', '180'], ok: 2 },
  { q: 'Quem pintou a Mona Lisa?', opts: ['Van Gogh', 'Picasso', 'Da Vinci', 'Michelangelo'], ok: 2 },
  { q: 'Qual planeta é o maior do sistema solar?', opts: ['Saturno', 'Júpiter', 'Netuno', 'Terra'], ok: 1 },
  { q: 'Quanto é 15% de 200?', opts: ['15', '20', '25', '30'], ok: 3 },
  { q: 'Em que ano o homem pisou na Lua?', opts: ['1959', '1969', '1979', '1989'], ok: 1 },
]
export const ENEM: { q: string; opts: string[]; ok: number; area: string }[] = [
  { area: 'Matemática', q: 'Um produto de R$ 80 teve 25% de desconto. Quanto custa?', opts: ['R$ 55', 'R$ 60', 'R$ 65', 'R$ 70'], ok: 1 },
  { area: 'Português', q: 'Qual palavra está escrita corretamente?', opts: ['Excessão', 'Exceção', 'Esceção', 'Excessão'], ok: 1 },
  { area: 'História', q: 'A Proclamação da República no Brasil foi em:', opts: ['1822', '1888', '1889', '1930'], ok: 2 },
  { area: 'Ciências', q: 'Qual gás as plantas absorvem na fotossíntese?', opts: ['Oxigênio', 'Nitrogênio', 'Gás carbônico', 'Hidrogênio'], ok: 2 },
  { area: 'Matemática', q: 'Se 3 trabalhadores fazem um muro em 12 dias, 6 trabalhadores fazem em:', opts: ['4 dias', '6 dias', '8 dias', '24 dias'], ok: 1 },
  { area: 'Geografia', q: 'O maior rio do Brasil em extensão é:', opts: ['São Francisco', 'Paraná', 'Amazonas', 'Tocantins'], ok: 2 },
]
export const PHRASES: Record<string, [string, string][]> = {
  Inglês: [['Olá', 'Hello'], ['Obrigado', 'Thank you'], ['Quanto custa?', 'How much is it?'], ['Onde fica o banheiro?', 'Where is the bathroom?'], ['Preciso de ajuda', 'I need help']],
  Espanhol: [['Olá', 'Hola'], ['Obrigado', 'Gracias'], ['Quanto custa?', '¿Cuánto cuesta?'], ['Onde fica o banheiro?', '¿Dónde está el baño?'], ['Preciso de ajuda', 'Necesito ayuda']],
  Francês: [['Olá', 'Bonjour'], ['Obrigado', 'Merci'], ['Quanto custa?', 'Combien ça coûte ?'], ['Onde fica o banheiro?', 'Où sont les toilettes ?'], ['Preciso de ajuda', "J'ai besoin d'aide"]],
  Italiano: [['Olá', 'Ciao'], ['Obrigado', 'Grazie'], ['Quanto custa?', 'Quanto costa?'], ['Onde fica o banheiro?', "Dov'è il bagno?"], ['Preciso de ajuda', 'Ho bisogno di aiuto']],
  Alemão: [['Olá', 'Hallo'], ['Obrigado', 'Danke'], ['Quanto custa?', 'Wie viel kostet das?'], ['Onde fica o banheiro?', 'Wo ist die Toilette?'], ['Preciso de ajuda', 'Ich brauche Hilfe']],
  Japonês: [['Olá', 'こんにちは (Konnichiwa)'], ['Obrigado', 'ありがとう (Arigatō)'], ['Quanto custa?', 'いくらですか (Ikura desu ka)'], ['Onde fica o banheiro?', 'トイレはどこですか'], ['Preciso de ajuda', '助けてください (Tasukete kudasai)']],
}
export const LIBRAS: Record<string, string> = {
  A: '✊ polegar ao lado', B: '✋ dedos juntos, polegar dobrado', C: '🤏 mão em C', D: '☝️ indicador pra cima, resto em círculo',
  E: '✊ dedos dobrados', F: '👌 indicador e polegar em círculo', G: '👉 indicador de lado', H: '✌️ dois dedos de lado',
  I: '🤙 mindinho pra cima', J: '🤙 mindinho desenhando J', K: '✌️ dois dedos pra cima com polegar', L: '👍 indicador e polegar em L',
  M: '✊ três dedos sobre o polegar', N: '✊ dois dedos sobre o polegar', O: '👌 mão em O', P: '👇 K apontando pra baixo',
  Q: '👇 G apontando pra baixo', R: '🤞 dedos cruzados', S: '✊ punho fechado', T: '✊ polegar entre indicador e médio',
  U: '✌️ dois dedos juntos pra cima', V: '✌️ dois dedos em V', W: '🖖 três dedos pra cima', X: '☝️ indicador dobrado em gancho',
  Y: '🤙 polegar e mindinho abertos', Z: '☝️ indicador desenhando Z',
}


export function weatherCodeLabel(code: number): string {
  if (code === 0) return '☀️ Céu limpo'
  if ([1, 2].includes(code)) return '🌤️ Poucas nuvens'
  if (code === 3) return '☁️ Nublado'
  if ([45, 48].includes(code)) return '🌫️ Neblina'
  if ([51, 53, 55, 56, 57].includes(code)) return '🌦️ Garoa'
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return '🌧️ Chuva'
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '❄️ Neve'
  if ([95, 96, 99].includes(code)) return '⛈️ Tempestade'
  return '🌦️ Tempo agora'
}
