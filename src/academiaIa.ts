/** 🤖 Academia IA & Negócios (19/12/2026) — trilha 100% gratuita enviada pelo
 * Kleyton: tipos de IA, plano de 30 dias com checklist salvo no aparelho,
 * prompts de vendas pro KR Achadinhos PRO, livros/áudios e cursos grátis.
 * Conteúdo fiel à página dele; hospedagem dos projetos é GitHub Pages.
 * Progresso fica só neste aparelho,
 * na chave própria kr_ia_checks (mesmo padrão do app). */

export const IA_CHECKS_KEY = 'kr_ia_checks'

export interface IaTipo { tag: string; titulo: string; texto: string }
export const IA_TIPOS: IaTipo[] = [
  { tag: 'Texto & Raciocínio', titulo: '1. LLMs (Modelos de Linguagem)', texto: 'Ex.: Gemini, ChatGPT, Claude, DeepSeek, Perplexity. Leem padrões de texto para escrever, resumir, planejar finanças, responder dúvidas e montar códigos.' },
  { tag: 'Visual', titulo: '2. IA de Imagem (Difusão)', texto: 'Ex.: Midjourney, Imagen / Nano Banana, Ideogram, Canva IA. Transformam descrição em banners, capas e imagens de produtos para o KR Achadinhos PRO.' },
  { tag: 'Audiovisual', titulo: '3. IA de Vídeo', texto: 'Ex.: Veo, Sora, Runway, Kling, CapCut IA. Geram cenas, animam fotos e criam legendas dinâmicas para vender sem aparecer em câmera.' },
  { tag: 'Voz & Som', titulo: '4. IA de Áudio e Voz', texto: 'Ex.: ElevenLabs, Whisper, Suno. Transformam texto em narração natural (TTS), transcrevem áudios de WhatsApp (STT) e criam trilhas.' },
  { tag: 'Desenvolvimento', titulo: '5. IA de Código & Apps', texto: 'Ex.: Gemini, Claude, Cursor, Bolt.new, Lovable. Geram e corrigem HTML/CSS/JS direto para seus projetos no GitHub Pages.' },
  { tag: 'Automação', titulo: '6. Bots e Agentes de IA', texto: 'Ex.: n8n, Make, Zapier, Gems (Gemini), GPTs. Unem o cérebro da IA a ferramentas externas (planilha, WhatsApp, site) seguindo: Gatilho → IA Decide → Ação.' },
]

export const PLANO_30_DIAS: string[] = [
  'Dias 1–3: Aprender fórmula P-C-T-F e usar IA por voz',
  'Dias 4–7: Curso grátis Fundamentos de IA do Google',
  'Dias 8–11: Diferença entre Chatbot, Bot e Agente',
  'Dias 12–15: Estudar Make e n8n no YouTube',
  'Dias 16–19: Curso grátis Sebrae (Vendas no WhatsApp)',
  'Dias 20–23: Criar e postar vídeo sem aparecer pro KR Achadinhos PRO',
  'Dias 24–26: Ouvir Pai Rico, Pai Pobre + estudar Selic/CDI e FIIs',
  'Dias 27–30: Ouvir A Psicologia Financeira + revisar metas no FinanceKR PRO',
]

export interface IaPrompt { tag: string; titulo: string; texto: string }
export const PROMPTS_VENDAS: IaPrompt[] = [
  { tag: 'KR Achadinhos PRO', titulo: 'Roteiro de Vídeo Curto (15s, Sem Rosto)', texto: 'Aja como especialista em vendas virais de afiliados. Crie 3 roteiros de 15 segundos para Reels/TikTok do produto [PRODUTO] que custa [PREÇO]. Não posso aparecer em câmera: descreva apenas cenas do produto em uso e texto na tela. Comece com um gancho forte no primeiro segundo e termine com chamada para o link na bio.' },
  { tag: 'KR Achadinhos PRO', titulo: 'Legenda que Converte (3 linhas)', texto: 'Escreva 3 legendas curtas e diretas (máximo 3 linhas) para vender [PRODUTO] focado na dor [PROBLEMA]. Linguagem simples, sem parecer robô, terminando com "Comente EU QUERO que te mando o link".' },
  { tag: 'WhatsApp / Direct', titulo: 'Resposta Automática de Link', texto: 'Crie uma mensagem curta, amigável e profissional para enviar o link de afiliado do produto [PRODUTO]. Inclua o benefício principal, aviso de que o preço/estoque pode mudar rápido e o espaço para o link.' },
  { tag: 'Imagem / Banner', titulo: 'Prompt para Arte de Oferta', texto: 'Crie um prompt detalhado em português para gerar uma imagem promocional clean e moderna para o produto [PRODUTO], fundo escuro elegante com destaque em dourado ou azul, e espaço livre no topo para colocar o texto "[OFERTA]".' },
]

export interface IaLivro { tag: string; titulo: string; autor: string; texto: string; youtube: string; spotify: string }
const ytBusca = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
const spBusca = (q: string) => `https://open.spotify.com/search/${encodeURIComponent(q)}`
export const LIVROS_AUDIOS: IaLivro[] = [
  { tag: 'Finanças & Ativos', titulo: 'Pai Rico, Pai Pobre', autor: 'Robert Kiyosaki', texto: 'Mentalidade de ativos x passivos e como construir renda que trabalha por você.', youtube: ytBusca('audiobook pai rico pai pobre completo portugues'), spotify: spBusca('pai rico pai pobre resumo') },
  { tag: 'Dinheiro & Disciplina', titulo: 'O Homem Mais Rico da Babilônia', autor: 'George S. Clason', texto: 'As leis clássicas para guardar parte do que ganha, evitar dívidas ruins e multiplicar dinheiro.', youtube: ytBusca('audiobook o homem mais rico da babilonia portugues'), spotify: spBusca('o homem mais rico da babilonia') },
  { tag: 'Comportamento', titulo: 'A Psicologia Financeira', autor: 'Morgan Housel', texto: 'Por que paciência, consistência e controle emocional vencem nos investimentos (Selic, CDI, FIIs).', youtube: ytBusca('audiobook a psicologia financeira resumo portugues'), spotify: spBusca('a psicologia financeira') },
  { tag: 'Mentalidade', titulo: 'Os Segredos da Mente Milionária', autor: 'T. Harv Eker', texto: 'Como reprogramar hábitos financeiros e pensar como empreendedor.', youtube: ytBusca('audiobook os segredos da mente milionaria portugues'), spotify: spBusca('os segredos da mente milionaria') },
  { tag: 'Produtividade', titulo: 'Hábitos Atômicos', autor: 'James Clear', texto: 'Como manter 20 min/dia de estudo, treino, dieta e vendas sem desistir.', youtube: ytBusca('audiobook habitos atomicos resumo portugues'), spotify: spBusca('habitos atomicos') },
]

export interface IaCurso { tag: string; titulo: string; texto: string; links: [string, string][] }
export const CURSOS_GRATIS: IaCurso[] = [
  { tag: 'Certificado Grátis', titulo: 'Google — Fundamentos de IA', texto: 'Curso prático oficial para usar IA no dia a dia, melhorar prompts e ganhar produtividade.', links: [['Acessar Grow with Google', 'https://grow.google/intl/pt-BR/']] },
  { tag: 'Certificado Grátis', titulo: 'Microsoft Learn — IA Generativa & Agentes', texto: 'Trilhas gratuitas de introdução à IA Generativa e conceitos de agentes e automação.', links: [['Acessar Microsoft Learn', 'https://learn.microsoft.com/pt-br/training/']] },
  { tag: 'Negócios & Vendas', titulo: 'Sebrae — Cursos Online Gratuitos', texto: 'Vendas pelo WhatsApp, atendimento digital e gestão simples para pequenos negócios e MEI.', links: [['Acessar Sebrae', 'https://sebrae.com.br/sites/PortalSebrae/cursosonline']] },
  { tag: 'Certificado Grátis', titulo: 'Fundação Bradesco & Santander Open Academy', texto: 'Cursos rápidos e 100% gratuitos de IA, produtividade, tecnologia e educação financeira.', links: [['Fundação Bradesco', 'https://www.ev.org.br/'], ['Santander Open Academy', 'https://www.santanderopenacademy.com/pt_br/index.html']] },
  { tag: 'Prática em Vídeo', titulo: 'Playlists Gratuitas no YouTube', texto: 'Buscas prontas para assistir direto na tela real, sem pagar nada:', links: [['Bots n8n', ytBusca('curso gratis agente de ia n8n passo a passo')], ['Make IA', ytBusca('automacao com ia make para iniciantes')], ['Afiliado Sem Aparecer', ytBusca('como vender afiliado shopee sem aparecer')]] },
]

/** Checklist do Plano 30 Dias: lê o que está salvo neste aparelho. */
export function loadIaChecks(storage?: Pick<Storage, 'getItem'>): Record<number, boolean> {
  try {
    const raw = (storage ?? localStorage).getItem(IA_CHECKS_KEY)
    const parsed = raw ? JSON.parse(raw) as Record<string, unknown> : {}
    const out: Record<number, boolean> = {}
    for (const [k, v] of Object.entries(parsed)) { const i = Number(k); if (Number.isInteger(i) && v === true) out[i] = true }
    return out
  } catch { return {} }
}

export function saveIaChecks(checks: Record<number, boolean>, storage?: Pick<Storage, 'setItem'>): void {
  try { (storage ?? localStorage).setItem(IA_CHECKS_KEY, JSON.stringify(checks)) } catch { /* aparelho sem storage: segue sem salvar */ }
}

export function toggleIaCheck(checks: Record<number, boolean>, idx: number): Record<number, boolean> {
  const next = { ...checks }
  if (next[idx]) delete next[idx]; else next[idx] = true
  return next
}

/** Progresso do Plano 30 Dias em % (0–100), sobre os 8 blocos. */
export function iaProgress(checks: Record<number, boolean>): number {
  const done = PLANO_30_DIAS.filter((_, i) => checks[i]).length
  return Math.round((done / PLANO_30_DIAS.length) * 100)
}
