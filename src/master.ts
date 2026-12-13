import { monthKey, monthTotals, type AppData } from './lib'

export interface Rec { id: string; title: string; amountCents: number; date: string; extra: string; status: string; kind?: string; competence?: string; dueDate?: string; bank?: string; txId?: string }
export interface FamilyMember { id: string; name: string; relation: string; birth: string; notes: string; linkedToId: string }
export const FAMILY_RELATIONS = ['Pai', 'Mãe', 'Filho(a)', 'Irmão/Irmã', 'Avô/Avó', 'Neto(a)', 'Cônjuge', 'Outro']
/** 11 tipos exatos do protótipo Condominio.html do pacote (2026-12-13). */
export const CONDO_TYPES = [
  'Taxa condominial', 'Água', 'Gás', 'Energia comum', 'Fundo de reserva', 'Manutenção',
  'Segurança e portaria', 'Limpeza', 'Taxa extraordinária', 'Multas e juros', 'Outras cobranças',
]
export interface MarketItem { id: string; name: string; qty: number; priceCents: number; store: string; bought: boolean }
export interface Asset { id: string; ticker: string; kind: string; qty: number; avgCents: number; priceCents: number; dividendCents: number }
export interface CourseProgress { doneModules: number[] }
export interface MasterData {
  condoFeeCents: number; condoOccupied: boolean; condo: Rec[]
  apartment: Rec[]; market: MarketItem[]; assets: Asset[]
  empresa: Rec[]; delivery: Rec[]; achadinhos: Rec[]
  health: Rec[]; workouts: Rec[]; agenda: Rec[]; fiscal: Rec[]
  courses: Record<string, CourseProgress>
  waterMl: number; bottleMl: number
  tickerManual: string; tickerSource: string; tickerAt: string
  ideasDone: string[]; diary: Rec[]; travel: Rec[]
  family: FamilyMember[]
}
export const emptyMaster: MasterData = {
  condoFeeCents: 32000, condoOccupied: false, condo: [], apartment: [], market: [], assets: [],
  empresa: [], delivery: [], achadinhos: [], health: [], workouts: [], agenda: [], fiscal: [],
  courses: {}, waterMl: 0, bottleMl: 710, tickerManual: '', tickerSource: '', tickerAt: '',
  ideasDone: [], diary: [], travel: [], family: [],
}

export const EVOLUTION_VERSIONS: [string, string, string][] = [
  ['Fase 1', 'Núcleo instalável', 'PIN/login, dashboard, lançamentos, contas, Minhas Despesas, Caixinhas, temas, sons, offline e backup JSON.'],
  ['Visual + 20 Melhorias', 'Galaxy Premium', 'Interface das referências, resumo roxo, Gasparzinho flutuante, 41 temas, 6 layouts e tela 20 Melhorias com dados reais.'],
  ['MASTER', 'Departamentos 2027–2030', 'Apartamento/condomínio, mercado, investimentos, empresa/delivery/achadinhos, saúde/academia, Academy, fiscal, agenda, gráficos e 10 ideias novas.'],
  ['Pacote ZIP', 'Extras do FinanceKR-Pacote.zip', 'Galaxy Edition, temas sazonais, fonte e claro/escuro, Família/árvore, Evolution e 11 tipos de condomínio.'],
]
export const EVOLUTION_ROADMAP: [string, string][] = [
  ['2027', 'Patrimônio: apartamento, consórcio, investimentos e empresa/delivery completos com seus valores reais.'],
  ['2028', 'Vida: Achadinhos, fitness/academia, agenda e fiscal com registros do dia a dia.'],
  ['2029', 'Academy e Biblioteca: aulas completas em texto e áudio, player e progresso.'],
  ['2030', 'Inteligência: Gasparzinho, scanner com revisão, busca universal e simuladores — só integrações autorizadas e testadas.'],
]

export const PHRASES = [
  '“De moeda em moeda, construindo patrimônio.”',
  '“O Senhor é o meu pastor; nada me faltará.” — Salmo 23:1',
  '“Quem guarda um pouco todo mês, um dia guarda muito.”',
  '“Antes de comprar, pergunte: cabe no meu limite?”',
  '“Reserva primeiro, gasto depois.”',
  '“Aprender 5 minutos por dia muda o ano inteiro.”',
]
export const phraseOfDay = (d = new Date()) => PHRASES[(d.getDate() + d.getMonth()) % PHRASES.length]

/** Série de saldo acumulado por mês (receitas − despesas pagas), para gráfico ondulado. */
export function balanceSeries(data: AppData, months = 6) {
  const now = new Date(); const out: { label: string; cents: number }[] = []; let acc = 0
  // saldo inicial estimado: total contas menos efeito dos lançamentos pagos conhecidos é complexo;
  // usamos fluxo acumulado realizado dos últimos meses, rotulado como evolução do fluxo.
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const t = monthTotals(data.txs, key)
    acc += t.receitas - t.despesasPagas
    out.push({ label: key.slice(5) + '/' + key.slice(2, 4), cents: acc })
  }
  return out
}
export function monthlyFlow(data: AppData, months = 6) {
  const now = new Date(); const out: { label: string; receitas: number; despesas: number }[] = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const t = monthTotals(data.txs, key)
    out.push({ label: key.slice(5) + '/' + key.slice(2, 4), receitas: t.receitas, despesas: t.despesas })
  }
  return out
}
export const marketTotal = (items: MarketItem[]) => items.reduce((s, i) => s + Math.round(i.qty * i.priceCents), 0)
export function marketByStore(items: MarketItem[]) {
  const m = new Map<string, number>()
  for (const i of items) m.set(i.store || 'Sem mercado', (m.get(i.store || 'Sem mercado') || 0) + Math.round(i.qty * i.priceCents))
  return [...m.entries()].map(([store, cents]) => ({ store, cents })).sort((a, b) => a.cents - b.cents)
}
export const assetValue = (a: Asset) => Math.round(a.qty * a.priceCents)
export const portfolioTotal = (assets: Asset[]) => assets.reduce((s, a) => s + assetValue(a), 0)
export const dividendsTotal = (assets: Asset[]) => assets.reduce((s, a) => s + a.dividendCents, 0)
/** Delivery: lucro líquido com custos editáveis R$0,20+0,20/km padrão do MASTER. */
export function deliveryProfit(grossCents: number, km: number, fuelPerKmCents = 20, maintPerKmCents = 20) {
  const cost = Math.round(km * (fuelPerKmCents + maintPerKmCents))
  return { costCents: cost, netCents: grossCents - cost, perKmCents: km > 0 ? Math.round((grossCents - cost) / km) : 0 }
}
export const KM_BANDS = [110, 150, 190] // baixo/médio/cheio R$/km em centavos (MASTER)

export interface Course { id: string; name: string; modules: string[]; hours?: string }
export const COURSES: Course[] = [
  { id: 'edfisica', name: '🏋️ Educação Física / Personal', modules: ['Introdução','Anatomia','Músculos','Esqueleto','Articulações','Fisiologia','Biomecânica','Avaliação','Musculação','Hipertrofia','Força','Emagrecimento','Cardio','Pernas','Mobilidade','Nutrição','Recuperação','Lesões','Periodização','Planejamento'] },
  { id: 'ia', name: '🤖 Inteligência Artificial', modules: ['Fundamentos','IA generativa','Prompts','ChatGPT','Imagens','Vídeos','Automação','Programação','Negócios','Agentes'] },
  { id: 'financas', name: '💰 Finanças Pessoais', modules: ['Mentalidade','Orçamento','Receitas e despesas','Dívidas','Reserva','Juros','Inflação, Selic e CDI','Metas','Crédito','Financiamento e consórcio','Patrimônio','Independência'] },
  { id: 'investidor', name: '📈 Investidor', modules: ['Fundamentos','Renda fixa','Tesouro','CDB, LCI e LCA','FIIs','Ações','ETFs e BDRs','Dividendos','Análise','Carteira'] },
  { id: 'afiliados', name: '🛍️ Marketing de Afiliados', modules: ['Fundamentos','Programas','Nichos','Produtos','Público','Orgânico','Sem rosto e sem voz','Vídeos com IA','Redes e conversão','Comissões','Automação'] },
  { id: 'produtividade', name: '⏰ Produtividade', modules: ['Organização','Planejamento','Prioridades','Hábitos','Foco','Procrastinação','Automação','Sustentabilidade'] },
  { id: 'emocional', name: '🧠 Inteligência Emocional', modules: ['Autoconhecimento','Controle emocional','Comunicação','Resiliência','Relacionamentos','Desenvolvimento'] },
  { id: 'mei', name: '🏢 Empreendedorismo e MEI', hours: '40h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'excel', name: '📊 Excel e Power BI', hours: '50h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'imobiliario', name: '🏠 Imobiliário, CAIXA e Consórcio', hours: '40h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'motofrete', name: '🏍️ Motofrete e Logística', hours: '40h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'programacao', name: '💻 Programação, Apps e Automação', hours: '60h', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'claude', name: '🤖 Claude IA Master', modules: Array.from({length:15},(_,i)=>`Lição ${i+1}`) },
  { id: 'rh', name: '👥 RH', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'administracao', name: '🏢 Administração', modules: Array.from({length:15},(_,i)=>`Módulo ${i+1}`) },
  { id: 'empresa-virtual', name: '🏭 Empresa Virtual (simulação)', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'empreendedorismo12', name: '🚀 Empreendedorismo', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'empreendimentos', name: '🏗️ Empreendimentos', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'desenv-pessoal', name: '🌱 Desenvolvimento Pessoal', modules: Array.from({length:15},(_,i)=>`Módulo ${i+1}`) },
  { id: 'bots', name: '🤖 Bots', modules: Array.from({length:15},(_,i)=>`Módulo ${i+1}`) },
  { id: 'apis', name: '🔌 APIs', modules: Array.from({length:15},(_,i)=>`Módulo ${i+1}`) },
  { id: 'agentes-ia', name: '🧠 Agentes IA', modules: Array.from({length:20},(_,i)=>`Módulo ${i+1}`) },
  { id: 'psicologia-social', name: '👥 Psicologia Social', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'psicanalise', name: '🛋️ Psicanálise Introdutória', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'problemas', name: '🧩 Resolução de Problemas', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'comunicacao', name: '🎤 Comunicação e Público', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'mentalidade', name: '💎 Mentalidade Financeira', modules: Array.from({length:15},(_,i)=>`Módulo ${i+1}`) },
  { id: 'conhecimento', name: '📚 Gestão do Conhecimento', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'pensamento-critico', name: '🔍 Pensamento Crítico', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'negociacao', name: '🤝 Negociação Ética', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'disciplina', name: '🎯 Disciplina', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'lideranca', name: '👑 Liderança', modules: Array.from({length:12},(_,i)=>`Módulo ${i+1}`) },
  { id: 'cultura-digital', name: '🌐 Cultura Digital', modules: Array.from({length:10},(_,i)=>`Módulo ${i+1}`) },
  { id: 'alimentar', name: '🥗 Educação Alimentar (trilha complementar)', modules: Array.from({length:8},(_,i)=>`Módulo ${i+1}`) },
]
export const LIBRARY_LINKS: [string, string][] = [
  ['Fundação Bradesco', 'https://www.ev.org.br/'],
  ['Sebrae', 'https://www.sebrae.com.br/'],
  ['FGV Educação', 'https://educacao-executiva.fgv.br/'],
  ['Escola Virtual de Governo', 'https://www.escolavirtual.gov.br/'],
  ['Aprenda Mais MEC', 'https://aprendamais.mec.gov.br/'],
  ['IFRS', 'https://ifrs.edu.br/'],
  ['SEST SENAT', 'https://www.sestsenat.org.br/'],
  ['Senado Saberes', 'https://saberes.senado.leg.br/'],
  ['Domínio Público', 'https://www.dominiopublico.gov.br/'],
  ['Project Gutenberg', 'https://www.gutenberg.org/'],
  ['LibriVox (audiolivros)', 'https://librivox.org/'],
  ['SciELO Livros', 'https://books.scielo.org/'],
]
export const NEW_IDEAS: [string, string, string][] = [
  ['domingo', '🏍️ Modo Domingo', 'Meta de R$135 em domingos e feriados oficiais (exceto facultativos), com contador do dia.'],
  ['sonhos', '🏰 Cofre de Sonhos', 'Caixinha com foto do sonho e barra de progresso grande.'],
  ['comparador', '🛒 Comparador de Mercado', 'Mesma lista em mercados diferentes, mostra o mais barato.'],
  ['diario', '🏆 Diário de Vitórias', 'Anote uma vitória por dia, por menor que seja.'],
  ['timeline', '📈 Linha do Tempo do Patrimônio', 'Gráfico ondulado da evolução mês a mês.'],
  ['documentos', '🪪 Carteira de Documentos', 'Validades de CNH, seguro da moto e documentos com alerta.'],
  ['viagem', '✈️ Modo Viagem', 'Orçamento da viagem separado, sem misturar com o mês.'],
  ['emergencia', '🚨 Botão de Emergência', 'Backup rápido e acessos importantes se perder o celular.'],
  ['resumo', '🎧 Resumo Semanal Falado', 'Gasparzinho lê o resumo da semana em voz alta.'],
  ['mapa', '🗺️ Mapa do Conhecimento', 'Veja o que já estudou na Academy e o próximo passo.'],
]
export const currentMonth = () => monthKey(new Date().toISOString().slice(0, 10))
