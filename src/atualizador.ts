/** 🔄 Atualizador automático + 👑 Área Adm + 🌴 Miami Neon PRO (15/12/2026).
 * Estado fica em master.adm (só no aparelho, entra no backup JSON/nuvem).
 * Nenhum valor pessoal no código: foto/nome do Adm são escolhidos por ele. */
import type { AppData, Tx } from './lib'
import { monthKey, monthTotals, todayISO, totalBalance, reserveTotal } from './lib'

export const APP_VERSION = 'v41-20261216-kr-clean-tutorial-humano'
export const APP_VERSION_LABEL = '16/12/2026 · Tutorial KR Clean com voz humana'

export const CHANGELOG: { version: string; items: string[] }[] = [
  { version: 'v41 · 16/12/2026', items: ['🎬 Tutorial do KR Clean dentro do app, com voz natural humana e passo a passo','📲 Enviar o tutorial no WhatsApp escolhendo a pessoa'] },
  { version: 'v40 · 16/12/2026', items: ['🧹 KR Clean Express no menu: pedidos, agenda de folgas, orçamento com PDF e WhatsApp escolhendo a pessoa','💰 Recebi vira receita Trabalho Autônomo uma vez · ⭐ avaliações','🔐 Conexão segura por proxy privado — segredo do site nunca fica no app'] },
  { version: 'v39 · 16/12/2026', items: ['🏋️ Treinos agora com GIF anatômico: corpo cinza, movimento animado e músculo trabalhado em vermelho em cada exercício'] },
  { version: 'v38 · 16/12/2026', items: ['📅 Treinos: calendário mensal com foto do dia e retrospectiva','🏋️ Exercício com séries, reps e kg editáveis + gráfico de progresso','🔥 Desafios/clubes locais, troféus e compartilhar'] },
  { version: 'v37 · 16/12/2026', items: ['🎨 UI Lab KR no menu: busca global, swipe de contas, saldo animado, slider de simulação, botões que avisam, anel do dia, checklist animada, quem participa, gráficos vivos e lab de temas'] },
  { version: 'v36 · 16/12/2026', items: ['💡 20 ideias categorias + vários pets editáveis','🏋️ Treino Seg–Sex animado com vídeo e joelho','💻 Curso Office completo gratuito com áudio/ebook','💰 Monetização de vendas e conteúdo','♿ Botões maiores, contraste e busca no menu'] },
  { version: 'v35 · 16/12/2026', items: ['🌦️ Clima em tempo real do bairro/cidade onde você está, com sensação térmica e botão atualizar'] },
  { version: 'v34 · 16/12/2026', items: ['🏗️ Obra, evolução de janeiro editável e saldos na importação privada, sem duplicar'] },
  { version: 'v33 · 15/12/2026', items: ['💳 Dívidas parceladas na importação privada, sem duplicar'] },
  { version: 'v32 · 15/12/2026', items: ['✨ Nome novo: FINANCEKR PRO (saiu o MAX)', '💾 Suas funções e dados continuam os mesmos'] },
  { version: 'v31 · 15/12/2026', items: ['🔄 Atualizador automático (verifica, baixa backup e aplica)', '👑 Área Adm com foto e nome', '🌴 Interface Miami Neon completa (imagem original, sem print)', '📊 Gráficos novos: fluxo, rosca, patrimônio e previsão', '🔊 4 pacotes de sons novos com escolha', '🌳 Árvore estrutural: recorrência, tags, cartões, NFC-e e CSV'] },
  { version: 'v30 · 15/12/2026', items: ['🧰 Ferramentas KR (59 ferramentas)'] },
  { version: 'v29 · 15/12/2026', items: ['📥 Importação privada única (carteira, Pix, faturas, seguro, consignado)'] },
  { version: 'v28 · 15/12/2026', items: ['🔑 Chaves Pix por banco + Itaú', '💳 Consignado CLT 11x corrigido'] },
]

export interface AdmCard { id: string; name: string; brand: string; limitCents: number; closingDay: number; dueDay: number; usedCents: number }
export interface AdmState {
  adminName: string
  adminPhoto: string // dataURL reduzida, só no aparelho
  autoUpdate: boolean
  autoBackup: boolean
  lastCheck: string
  lastBackup: string
  lastAutoSnapshot: string
  cards: AdmCard[]
  applied: string[]
}
export const emptyAdm: AdmState = {
  adminName: 'Kleyton', adminPhoto: '', autoUpdate: true, autoBackup: true,
  lastCheck: '', lastBackup: '', lastAutoSnapshot: '', cards: [], applied: [],
}
export function normalizeAdm(raw: Partial<AdmState> | undefined | null): AdmState {
  if (!raw) return { ...emptyAdm, cards: [], applied: [] }
  return {
    ...emptyAdm, ...raw,
    adminName: typeof raw.adminName === 'string' && raw.adminName.trim() ? raw.adminName : emptyAdm.adminName,
    adminPhoto: typeof raw.adminPhoto === 'string' && raw.adminPhoto.startsWith('data:image/') ? raw.adminPhoto : '',
    cards: Array.isArray(raw.cards) ? raw.cards.filter((c) => c && typeof c.name === 'string') : [],
    applied: Array.isArray(raw.applied) ? raw.applied.filter((x) => typeof x === 'string') : [],
  }
}

/** Diagnóstico dos dados para o atualizador sugerir melhorias reais. */
export interface AppStats {
  txs: number; accounts: number; pots: number; pending: number; overdue: number
  semCategoria: number; saldoCents: number; guardadoCents: number
  receitasMes: number; despesasMes: number; storageBytes: number
}
export function appStats(data: AppData, storageBytes = 0): AppStats {
  const today = todayISO()
  const t = monthTotals(data.txs, monthKey(today))
  return {
    txs: data.txs.length, accounts: data.accounts.length, pots: data.pots.length,
    pending: data.txs.filter((x) => !x.paid).length,
    overdue: data.txs.filter((x) => !x.paid && (x.dueDate || x.date) < today).length,
    semCategoria: data.txs.filter((x) => !x.category || x.category === 'Outros').length,
    saldoCents: totalBalance(data.accounts), guardadoCents: reserveTotal(data.pots),
    receitasMes: t.receitas, despesasMes: t.despesas, storageBytes,
  }
}

export interface Suggestion { id: string; icon: string; title: string; desc: string; action: string }
export function improvementSuggestions(stats: AppStats, adm: AdmState, generalTheme?: string): Suggestion[] {
  const out: Suggestion[] = []
  if (!adm.adminPhoto) out.push({ id: 'foto-adm', icon: '👑', title: 'Colocar sua foto na Área Adm', desc: 'Sua foto aparece na tela Miami e no menu, igual à imagem.', action: 'foto' })
  if (generalTheme !== 'gt-miami-pro-max') out.push({ id: 'tema-miami', icon: '🌴', title: 'Ativar a interface Miami Neon', desc: 'A tela completa estilo a imagem: neon rosa/ciano, palmeiras e cards.', action: 'miami' })
  if (!adm.lastBackup) out.push({ id: 'backup-1', icon: '💾', title: 'Baixar o primeiro backup', desc: 'Guarda carteira, Pix, faturas e lançamentos num arquivo seu.', action: 'backup' })
  if (stats.overdue > 0) out.push({ id: 'vencidas', icon: '🔴', title: `${stats.overdue} conta(s) vencida(s)`, desc: 'Confira em Minhas Despesas para não pagar juros.', action: 'despesas' })
  if (stats.semCategoria > 3) out.push({ id: 'categorias', icon: '🏷️', title: `${stats.semCategoria} lançamentos sem categoria clara`, desc: 'Revisar em Feriados + TaskLine melhora os gráficos.', action: 'taskline' })
  if (stats.guardadoCents === 0) out.push({ id: 'reserva', icon: '🐷', title: 'Começar a reserva de R$ 10 mil', desc: 'Qualquer valor nas Caixinhas já aparece no gráfico de patrimônio.', action: 'caixinhas' })
  out.push({ id: 'sons', icon: '🔊', title: 'Testar os sons novos', desc: 'Miami Neon, Sino de Ouro, 8-Bit e Chuva & Mar — escolha o seu.', action: 'sons' })
  out.push({ id: 'graficos', icon: '📊', title: 'Ver os gráficos novos', desc: 'Receitas x despesas, rosca por categoria e previsão de saldo.', action: 'graficos' })
  return out.filter((s) => !adm.applied.includes(s.id))
}

/** Previsão simples de saldo: média dos últimos 3 meses de fluxo realizado. */
export function forecastBalance(data: AppData, months = 3): { label: string; cents: number }[] {
  const now = new Date()
  const flows: number[] = []
  for (let i = 3; i >= 1; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const t = monthTotals(data.txs, key)
    flows.push(t.receitas - t.despesasPagas)
  }
  const avg = flows.length ? Math.round(flows.reduce((a, b) => a + b, 0) / flows.length) : 0
  let acc = totalBalance(data.accounts)
  const out = [{ label: 'hoje', cents: acc }]
  for (let i = 1; i <= months; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1)
    acc += avg
    out.push({ label: `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear()).slice(2)}`, cents: acc })
  }
  return out
}

/** 🌳 Árvore estrutural do app (prompt dele) com onde cada parte vive. */
export interface TreeNode { icon: string; title: string; status: 'pronto' | 'parcial'; where: string; items: string[] }
export const APP_TREE: TreeNode[] = [
  { icon: '🗄️', title: '1. Núcleo de Registros', status: 'pronto', where: 'Contas · Lançar · Carteira KR', items: ['Contas e carteiras (corrente, poupança, físico, digitais)', 'Transferências entre contas sem duplicar', 'Receitas e despesas fixas/variáveis', 'Valor, data, categoria, local, hora e status pago/pendente', 'Recorrência mensal (novo, aqui na Adm)', 'Tags nos lançamentos (novo, aqui na Adm)'] },
  { icon: '💳', title: '2. Gestão de Crédito', status: 'pronto', where: 'Faturas + cartões aqui na Adm', items: ['Cartões com bandeira, limite, fechamento e vencimento (novo)', 'Previsão de faturas Caixa/Santander mês a mês', 'Compras parceladas projetadas', 'Limite total e disponível por cartão'] },
  { icon: '🎯', title: '3. Planejamento e Metas', status: 'pronto', where: 'Caixinhas · Planejamento 2027 · TaskLine', items: ['Orçamento por categoria com barra verde/amarelo/vermelho', 'Metas com valor-alvo e prazo (reserva R$ 10 mil)', 'Planejamento 2027 mês a mês'] },
  { icon: '📈', title: '4. Patrimônio e Investimentos', status: 'pronto', where: 'Departamentos · Radar CDI · Apartamento', items: ['Renda fixa e variável cadastráveis', 'Patrimônio líquido (ativos menos dívidas) no gráfico', 'Distribuição da carteira por classe'] },
  { icon: '🧠', title: '5. Inteligência e Relatórios', status: 'pronto', where: 'Adm (gráficos) · TaskLine · Melhorias', items: ['Receitas x despesas (barras)', 'Rosca de gastos por categoria', 'Previsão de saldo futuro (novo)', 'Alertas de vencimento e resumo da semana'] },
  { icon: '🔌', title: '6. Automação e Ecossistema', status: 'parcial', where: 'Scanner · TaskLine · Adm', items: ['Importar extrato OFX/CSV sem senha do banco', 'Exportar CSV/planilha (novo, aqui na Adm)', 'QR Code de nota fiscal NFC-e (novo, aqui na Adm)', 'Backup JSON + nuvem quando logado', 'Open Finance: só pelo canal oficial do banco (sem senha aqui)'] },
]

/** Recorrência: gera os próximos meses sem duplicar (mesma descrição+data). */
export function recurringTxs(base: Tx, months: number, existing: Tx[]): Tx[] {
  const out: Tx[] = []
  const [y, m, d] = (base.dueDate || base.date).split('-').map(Number)
  for (let i = 1; i <= months; i++) {
    const dt = new Date(y, m - 1 + i, Math.min(d, 28))
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    if (existing.some((t) => t.description === base.description && (t.dueDate || t.date) === iso)) continue
    out.push({ ...base, id: `rec-${base.id}-${iso}`, date: iso, dueDate: iso, paid: false, createdAt: new Date().toISOString() })
  }
  return out
}

/** NFC-e: extrai a chave de 44 dígitos do conteúdo do QR Code da nota. */
export function parseNfce(qr: string): { chave: string; uf: string; valorCents: number } | null {
  const digits = qr.replace(/\D/g, '')
  const match = digits.match(/\d{44}/)
  if (!match) return null
  const chave = match[0]
  // vNF pode vir no parâmetro p= do QR (valor em reais com ponto)
  const vm = qr.match(/[?&]vNF=([\d.]+)/) || qr.match(/\|([\d]+\.\d{2})\|/)
  return { chave, uf: chave.slice(0, 2), valorCents: vm ? Math.round(parseFloat(vm[1]) * 100) : 0 }
}

export function txsToCsv(txs: Tx[]): string {
  const esc = (s: string) => `"${String(s ?? '').replace(/"/g, '""')}"`
  const rows = [['data', 'vencimento', 'tipo', 'descricao', 'categoria', 'valor', 'pago', 'tags'].join(';')]
  for (const t of [...txs].sort((a, b) => a.date.localeCompare(b.date))) {
    rows.push([t.date, t.dueDate || '', t.type, esc(t.description), esc(t.category), (t.amountCents / 100).toFixed(2).replace('.', ','), t.paid ? 'sim' : 'nao', esc((t.tags || []).join(' '))].join(';'))
  }
  return rows.join('\n')
}

export const daysSince = (iso: string) => iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : Infinity
