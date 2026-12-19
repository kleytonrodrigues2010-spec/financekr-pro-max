export interface Theme { id: string; name: string; emoji: string; bg: string; surface: string; text: string; muted: string; accent: string; accent2: string; cover?: 'mapa-master-galaxy'; group?: 'principal' | 'sazonal' | 'referencias'; description?: string }
export const THEMES: Theme[] = [
  // 🌸 Tema PADRÃO / PRIMÁRIO (aprovado pelo Kleyton em 17/12/2026 a partir das
  // artes de referência limpas): visual claro e espaçoso, rosa como cor padrão.
  // A cor principal pode ser trocada em Ajustes (ACCENT_COLORS) sem sair dele.
  { id: 'padrao-limpo', name: 'Padrão Limpo KR', emoji: '👻', bg: '#fdf2f7', surface: '#ffffff', text: '#4a1030', muted: '#a05a7d', accent: '#e91e63', accent2: '#f9a8d4', group: 'principal', description: 'Tema principal do app: tela inicial limpa, saldo grande, Pago × A pagar, quanto posso gastar por dia, banner fino e últimas despesas. Rosa padrão, cor trocável nos Ajustes.' },
  { id: 'galaxy', name: 'Galaxy OS', emoji: '🌌', bg: '#0b1026', surface: '#161d42', text: '#f2f4ff', muted: '#9aa6d8', accent: '#7c5cff', accent2: '#22d3ee' },
  { id: 'rosa', name: 'Rosa Fantasminha', emoji: '👻', bg: '#fff0f6', surface: '#ffffff', text: '#4a1030', muted: '#a05a7d', accent: '#ec4899', accent2: '#f9a8d4' },
  { id: 'patinhas', name: 'Tio Patinhas Gold', emoji: '💰', bg: '#1a1405', surface: '#2b2108', text: '#fff7dd', muted: '#d8c58a', accent: '#f5c518', accent2: '#b8860b' },
  { id: 'carbon', name: 'Galaxy Carbon', emoji: '🖤', bg: '#0a0a0c', surface: '#1b1b20', text: '#f5f5f7', muted: '#9a9aa5', accent: '#e5e7eb', accent2: '#6b7280' },
  { id: 'spfc', name: 'Tricolor SPFC', emoji: '🔴', bg: '#12060a', surface: '#241016', text: '#fff5f5', muted: '#d8a7b0', accent: '#e11d2e', accent2: '#ffffff' },
  { id: 'vice', name: 'Vice City', emoji: '🌴', bg: '#160a2e', surface: '#25124a', text: '#fdf4ff', muted: '#c4a7e8', accent: '#ff2e9a', accent2: '#22d3ee' },
  { id: 'saiyan', name: 'Saiyan Power', emoji: '⚡', bg: '#170f02', surface: '#2a1c05', text: '#fff8e6', muted: '#e0c48f', accent: '#ff8a00', accent2: '#ffd60a' },
  { id: 'cyber', name: 'Cyber Finance', emoji: '🤖', bg: '#02141a', surface: '#062530', text: '#e6fbff', muted: '#7fc4d4', accent: '#00e5ff', accent2: '#00ff9d' },
  { id: 'alpes', name: 'Alpes Glaciais', emoji: '🏔️', bg: '#eef6fb', surface: '#ffffff', text: '#0f2b3d', muted: '#5b7d92', accent: '#0284c7', accent2: '#7dd3fc' },
  { id: 'manhattan', name: 'Manhattan Noturna', emoji: '🌃', bg: '#0d1117', surface: '#1a2230', text: '#eef2f8', muted: '#93a4bb', accent: '#f0b429', accent2: '#3b82f6' },
  { id: 'orbita', name: 'Órbita Azul', emoji: '🛰️', bg: '#04122e', surface: '#0a2150', text: '#eaf2ff', muted: '#93b4e8', accent: '#3b82f6', accent2: '#93c5fd' },
  { id: 'zodiac', name: 'Gold Zodiac', emoji: '♌', bg: '#140b24', surface: '#221240', text: '#f7efff', muted: '#bda6e0', accent: '#c9a227', accent2: '#8b5cf6' },
]
// Temas das referências aprovadas + recuperados (2026-12-13)
THEMES.push(
  { id: 'miami', name: 'Miami Neon', emoji: '🌴', bg: '#1b0533', surface: '#2d0a52', text: '#fff0fa', muted: '#d8a7e8', accent: '#ff2e9a', accent2: '#8b5cf6' },
  { id: 'patrimonio-gold', name: 'Patrimônio Gold', emoji: '🏆', bg: '#04122e', surface: '#0a2150', text: '#fff7dd', muted: '#a8bde0', accent: '#f5c518', accent2: '#3b82f6' },
  { id: 'fitness-academy', name: 'Fitness + Academy', emoji: '💚', bg: '#061a12', surface: '#0d2b1e', text: '#eafff3', muted: '#8fd8b0', accent: '#22c55e', accent2: '#a855f7' },
  { id: 'resumo-roxo', name: 'Resumo Roxo', emoji: '💜', bg: '#2a0a6e', surface: '#4c1dcc', text: '#ffffff', muted: '#cdbfff', accent: '#8b5cf6', accent2: '#c4b5fd' },
  { id: 'street-fighter', name: 'Street Fighter', emoji: '🥊', bg: '#17051f', surface: '#2b0a3d', text: '#fff3e6', muted: '#d8a7c4', accent: '#ff6b00', accent2: '#a855f7' },
  { id: 'galaxy-premium', name: 'Galaxy Premium Carro', emoji: '🏎️', bg: '#120826', surface: '#221040', text: '#f4ffe6', muted: '#b8a7e0', accent: '#a3e635', accent2: '#a855f7' },
  { id: 'god-finance', name: 'God of Finance Gelo', emoji: '❄️', bg: '#0a1620', surface: '#14283a', text: '#eaf6ff', muted: '#93b8cc', accent: '#38bdf8', accent2: '#bae6fd' },
  { id: 'pink-premium', name: 'Pink Premium', emoji: '🌸', bg: '#2b0a1e', surface: '#471233', text: '#fff0f7', muted: '#e8a7c8', accent: '#ff4da6', accent2: '#ffd1e8' },
  { id: 'neon-purple', name: 'Neon Purple', emoji: '🟣', bg: '#12002b', surface: '#22004d', text: '#f3eaff', muted: '#b79ae8', accent: '#a855f7', accent2: '#e879f9' },
  { id: 'black-neon', name: 'Black Neon', emoji: '🌑', bg: '#050505', surface: '#141414', text: '#f5f5f5', muted: '#9a9a9a', accent: '#00ff9d', accent2: '#00e5ff' },
  { id: 'ice-tiffany', name: 'Ice Tiffany', emoji: '🩵', bg: '#062a2e', surface: '#0b3d42', text: '#e6fffc', muted: '#8fd8d2', accent: '#0abab5', accent2: '#99f6e4' },
  { id: 'royal-violet', name: 'Royal Violet', emoji: '👑', bg: '#1e0a3d', surface: '#2f1460', text: '#f5efff', muted: '#bfa8e8', accent: '#7c3aed', accent2: '#f5c518' },
  { id: 'nordic-ice', name: 'Nordic Ice', emoji: '🧊', bg: '#e8f1f8', surface: '#ffffff', text: '#122a3d', muted: '#5b7d92', accent: '#0369a1', accent2: '#a5d8ff' },
  { id: 'vice-neon', name: 'Vice Neon', emoji: '🌆', bg: '#1a0533', surface: '#2d0a52', text: '#fff0fa', muted: '#d8a7e8', accent: '#ff71ce', accent2: '#01cdfe' },
  // KR Garage Studio
  { id: 'emerald-black', name: 'Emerald Black', emoji: '💚', bg: '#04120c', surface: '#0a2418', text: '#eafff3', muted: '#8fd8b0', accent: '#10b981', accent2: '#f5c518' },
  { id: 'executive-orange', name: 'Executive Orange', emoji: '🧡', bg: '#1c0f02', surface: '#2e1a05', text: '#fff6e6', muted: '#e0b48f', accent: '#f97316', accent2: '#1f2937' },
  { id: 'ocean-blue', name: 'Ocean Blue', emoji: '🌊', bg: '#02182e', surface: '#062a4d', text: '#e6f4ff', muted: '#8fb8d8', accent: '#0ea5e9', accent2: '#22d3ee' },
  { id: 'liquid-white', name: 'Liquid White', emoji: '🤍', bg: '#f4f6fb', surface: '#ffffff', text: '#1a2333', muted: '#64748b', accent: '#6366f1', accent2: '#a5b4fc' },
  { id: 'royal-gold', name: 'Royal Gold', emoji: '⚜️', bg: '#171106', surface: '#2a1f0a', text: '#fff7dd', muted: '#d8c58a', accent: '#d4af37', accent2: '#8b5cf6' },
  { id: 'neon-cyber', name: 'Neon Cyber', emoji: '🕹️', bg: '#0d0221', surface: '#1c0545', text: '#f0eaff', muted: '#a78bfa', accent: '#00e5ff', accent2: '#ff2e9a' },
  { id: 'titanium', name: 'Titanium', emoji: '🔩', bg: '#14181d', surface: '#232a33', text: '#eef2f6', muted: '#94a3b8', accent: '#c0c8d4', accent2: '#64748b' },
  { id: 'rose-premium', name: 'Rose Premium', emoji: '🌹', bg: '#200a14', surface: '#381426', text: '#fff0f5', muted: '#e0a8bc', accent: '#f43f5e', accent2: '#fda4af' },
  { id: 'midnight-black', name: 'Midnight Black', emoji: '🌙', bg: '#030712', surface: '#111827', text: '#f1f5f9', muted: '#94a3b8', accent: '#60a5fa', accent2: '#1e3a8a' },
  { id: 'racing-carbon', name: 'Racing Carbon', emoji: '🏁', bg: '#0a0a0a', surface: '#1c1c1c', text: '#fafafa', muted: '#a3a3a3', accent: '#ef4444', accent2: '#facc15' },
  { id: 'black-diamond', name: 'Black Diamond', emoji: '💎', bg: '#08080f', surface: '#171724', text: '#f0f0ff', muted: '#9a9ac4', accent: '#a78bfa', accent2: '#e2e8f0' },
  { id: 'exclusive-pro', name: 'Exclusive PRO', emoji: '⭐', bg: '#101014', surface: '#1e1e26', text: '#fffbeb', muted: '#b8b09a', accent: '#f59e0b', accent2: '#78350f' },
  { id: 'liquid-glass', name: 'Liquid Glass', emoji: '🫧', bg: '#0c1a24', surface: '#17303f', text: '#ecfeff', muted: '#8fc4d4', accent: '#22d3ee', accent2: '#a5f3fc' },
  { id: 'arctic-silver', name: 'Arctic Silver', emoji: '🥈', bg: '#eef2f6', surface: '#ffffff', text: '#1e293b', muted: '#64748b', accent: '#475569', accent2: '#cbd5e1' },
)

// Interface Mapa Master Galaxy (2026-12-13): capa em SVG inline no código
// (src/Cover.tsx), sem binário no snapshot — o .webp antigo dava 404 e a
// imagem sumia. A capa aparece no painel, na tela de abertura e em Ajustes.
THEMES.push({ id: 'mapa-master-galaxy', name: 'Mapa Master Galaxy 💙👻', emoji: '💙', bg: '#04122e', surface: '#0a2150', text: '#eaf2ff', muted: '#93b4e8', accent: '#2563eb', accent2: '#22d3ee', cover: 'mapa-master-galaxy' })

// Pacote FinanceKR-Pacote.zip (2026-12-13): Galaxy Edition + temas sazonais selecionáveis
THEMES.push(
  { id: 'galaxy-edition', name: 'Galaxy Edition', emoji: '🚀', bg: '#050816', surface: '#101736', text: '#f4f1ff', muted: '#a7a8d8', accent: '#d4af37', accent2: '#ff5da2', description: 'Azul-marinho, preto, dourado e rosa, com estrelas e nebulosa roxa 🪐' },
  { id: 'sazonal-natal', name: 'Natal', emoji: '🎄', bg: '#071a12', surface: '#0f2f20', text: '#f2fff6', muted: '#9fd8b4', accent: '#dc2626', accent2: '#f5c518', group: 'sazonal' },
  { id: 'sazonal-festas', name: 'Festas', emoji: '🎉', bg: '#1c0b2e', surface: '#31154d', text: '#fff7ed', muted: '#d8b4e8', accent: '#f59e0b', accent2: '#ec4899', group: 'sazonal' },
  { id: 'sazonal-maes', name: 'Dia das Mães', emoji: '💐', bg: '#2b1020', surface: '#451a33', text: '#fff0f6', muted: '#e8a7c8', accent: '#ec4899', accent2: '#f9a8d4', group: 'sazonal' },
  { id: 'sazonal-pais', name: 'Dia dos Pais', emoji: '👔', bg: '#0a1a2e', surface: '#142c47', text: '#eaf4ff', muted: '#93b8d8', accent: '#2563eb', accent2: '#38bdf8', group: 'sazonal' },
  { id: 'sazonal-criancas', name: 'Dia das Crianças', emoji: '🧸', bg: '#10233b', surface: '#1b3a5f', text: '#fffbeb', muted: '#a8c8e8', accent: '#facc15', accent2: '#fb7185', group: 'sazonal' },
  { id: 'sazonal-namorados', name: 'Dia dos Namorados', emoji: '❤️', bg: '#2b0a14', surface: '#471426', text: '#fff0f3', muted: '#e8a7b8', accent: '#e11d48', accent2: '#fb7185', group: 'sazonal' },
)
export const SEASONAL_THEMES = THEMES.filter((t) => t.group === 'sazonal')

// 6.0.21: 9 imersivos + Signature (2026-12-13)
THEMES.push(
  { id: 'pink-fusion', name: 'Pink Fusion', emoji: '🩷', bg: '#2b0718', surface: '#47102a', text: '#fff0f6', muted: '#e8a7c8', accent: '#ED197B', accent2: '#f9a8d4' },
  { id: 'blue-ocean', name: 'Blue Ocean', emoji: '🌊', bg: '#04122e', surface: '#0a2150', text: '#eaf2ff', muted: '#93b4e8', accent: '#1254DB', accent2: '#38bdf8' },
  { id: 'purple-galaxy', name: 'Purple Galaxy', emoji: '🪐', bg: '#150733', surface: '#261254', text: '#f3eaff', muted: '#b79ae8', accent: '#6324CE', accent2: '#e879f9' },
  { id: 'orange-fire', name: 'Orange Fire', emoji: '🔥', bg: '#240d02', surface: '#3d1a05', text: '#fff4e6', muted: '#e0b48f', accent: '#DF4B08', accent2: '#f59e0b' },
  { id: 'emerald-life', name: 'Emerald Life', emoji: '💚', bg: '#03231a', surface: '#073d2c', text: '#eafff5', muted: '#8fd8b8', accent: '#087F59', accent2: '#34d399' },
  { id: 'red-passion', name: 'Red Passion', emoji: '❤️', bg: '#26040e', surface: '#420a1a', text: '#fff0f3', muted: '#e8a7b8', accent: '#BE123C', accent2: '#fb7185' },
  { id: 'cyan-electric', name: 'Cyan Electric', emoji: '⚡', bg: '#03202b', surface: '#073647', text: '#e6fbff', muted: '#8fc4d4', accent: '#087F9C', accent2: '#22d3ee' },
  { id: 'gold-luxury', name: 'Gold Luxury', emoji: '🏆', bg: '#1c1503', surface: '#33270a', text: '#fff7dd', muted: '#d8c58a', accent: '#987020', accent2: '#f5c518' },
  { id: 'burgundy-royal', name: 'Burgundy Royal', emoji: '🍷', bg: '#22060f', surface: '#3a0f1e', text: '#fff0f3', muted: '#d8a7b8', accent: '#9f1239', accent2: '#d4af37' },
  { id: 'midnight-sapphire', name: 'Midnight Sapphire', emoji: '💙', bg: '#050d24', surface: '#0d1c42', text: '#eaf0ff', muted: '#93a8d8', accent: '#2563eb', accent2: '#93c5fd' },
  { id: 'sunset-copper', name: 'Sunset Copper', emoji: '🌇', bg: '#240f04', surface: '#3d1e0a', text: '#fff4e6', muted: '#e0b48f', accent: '#c2703d', accent2: '#f59e0b' },
  { id: 'amethyst-crystal', name: 'Amethyst Crystal', emoji: '🔮', bg: '#1a0a33', surface: '#2d1454', text: '#f3eaff', muted: '#bfa8e8', accent: '#8b5cf6', accent2: '#e9d5ff' },
  { id: 'forest-gold', name: 'Forest Gold', emoji: '🌲', bg: '#071a10', surface: '#0f2f1e', text: '#f2fff6', muted: '#9fd8b4', accent: '#16a34a', accent2: '#d4af37' },
  { id: 'carbon-red', name: 'Carbon Red', emoji: '🏎️', bg: '#0a0a0a', surface: '#1c1c1c', text: '#fafafa', muted: '#a3a3a3', accent: '#dc2626', accent2: '#7f1d1d' },
  { id: 'ocean-aurora', name: 'Ocean Aurora', emoji: '🌌', bg: '#02181f', surface: '#06303d', text: '#e6fffa', muted: '#8fd8cc', accent: '#14b8a6', accent2: '#a78bfa' },
  { id: 'champagne-luxury', name: 'Champagne Luxury', emoji: '🥂', bg: '#211a08', surface: '#3a2f12', text: '#fffbeb', muted: '#d8c58a', accent: '#d4af37', accent2: '#fde68a' },
  { id: 'tricolor-kr', name: 'Tricolor KR', emoji: '🔴', bg: '#12060a', surface: '#241016', text: '#fff5f5', muted: '#d8a7b0', accent: '#e11d2e', accent2: '#111827' },
)

// 10 referências de interface enviadas em 2026-12-13 (referencias/ref-01..10).
// Valores nas imagens são exemplos de interface, nunca saldos reais.
THEMES.push(
  { id: 'ref-kr90-vermelho', name: 'FinanceKR PRO 9.0 Carro KR', emoji: '🏎️', bg: '#0a0505', surface: '#1f0a0a', text: '#fff5f5', muted: '#d8a7a7', accent: '#e11d2e', accent2: '#facc15', group: 'referencias', description: 'Vermelho/preto carro KR' },
  { id: 'ref-patrimonio-azul-ouro', name: 'Patrimônio Dourado/Azul', emoji: '🏆', bg: '#04122e', surface: '#0a2150', text: '#fff7dd', muted: '#a8bde0', accent: '#f5c518', accent2: '#2563eb', group: 'referencias' },
  { id: 'ref-patinhas-verde-ouro', name: 'Tio Patinhas Verde/Dourado', emoji: '💰', bg: '#06231a', surface: '#0d3d2c', text: '#fffbeb', muted: '#a7d8b8', accent: '#22c55e', accent2: '#f5c518', group: 'referencias' },
  { id: 'ref-galaxy-roxo', name: 'Galaxy Roxo', emoji: '🌌', bg: '#150733', surface: '#261254', text: '#f3eaff', muted: '#b79ae8', accent: '#8b5cf6', accent2: '#e879f9', group: 'referencias' },
  { id: 'ref-god-war-gelo', name: 'God of War Gelo', emoji: '❄️', bg: '#08131d', surface: '#12283a', text: '#eaf6ff', muted: '#93b8cc', accent: '#7dd3fc', accent2: '#e11d2e', group: 'referencias' },
  { id: 'ref-miami-neon', name: 'Miami Neon Ref', emoji: '🌴', bg: '#1b0533', surface: '#2d0a52', text: '#fff0fa', muted: '#d8a7e8', accent: '#ff2e9a', accent2: '#00e5ff', group: 'referencias' },
  { id: 'ref-street-fighter', name: 'Street Fighter Ref', emoji: '🥊', bg: '#17051f', surface: '#2b0a3d', text: '#fff3e6', muted: '#d8a7c4', accent: '#ff6b00', accent2: '#facc15', group: 'referencias' },
  { id: 'ref-finest-laranja', name: 'Finest Laranja', emoji: '🧡', bg: '#fff7ed', surface: '#ffffff', text: '#2b1605', muted: '#9a6a4a', accent: '#f97316', accent2: '#facc15', group: 'referencias', description: 'Dashboard pessoal: gastos fixos/variáveis e evolução ondulada' },
  { id: 'ref-galaxy-elite-saude', name: 'Galaxy Elite Saúde', emoji: '💜', bg: '#1e0a3d', surface: '#2f1460', text: '#f5efff', muted: '#bfa8e8', accent: '#a855f7', accent2: '#22c55e', group: 'referencias' },
  { id: 'ref-bolhas', name: 'Bolhas Galaxy', emoji: '🫧', bg: '#0c1a24', surface: '#17303f', text: '#ecfeff', muted: '#8fc4d4', accent: '#22d3ee', accent2: '#a78bfa', group: 'referencias' },
)

// Referências lote 2 (2026-12-13)
THEMES.push(
  { id: 'ref2-galaxy-carro', name: 'Galaxy Carro KR', emoji: '🏎️', bg: '#120826', surface: '#221040', text: '#f4ffe6', muted: '#b8a7e0', accent: '#a3e635', accent2: '#a855f7', group: 'referencias' },
  { id: 'ref2-elite-saude-clima', name: 'Galaxy Elite Saúde/Clima', emoji: '🌤️', bg: '#1e0a3d', surface: '#2f1460', text: '#f5efff', muted: '#bfa8e8', accent: '#38bdf8', accent2: '#a855f7', group: 'referencias' },
  { id: 'ref2-street-fighter', name: 'Street Fighter Arena', emoji: '🥊', bg: '#1a0510', surface: '#330a1e', text: '#fff3e6', muted: '#d8a7b8', accent: '#ff6b00', accent2: '#e11d2e', group: 'referencias' },
  { id: 'ref2-meu-ape-tricolor', name: 'Meu Apê Tricolor', emoji: '🏢', bg: '#12060a', surface: '#241016', text: '#fff5f5', muted: '#d8a7b0', accent: '#e11d2e', accent2: '#ffffff', group: 'referencias' },
)

export const REFERENCE_THEMES = THEMES.filter((t) => t.group === 'referencias')

// Cenas cinematográficas pedidas 2026-12-13 (imagem muda por tema)
THEMES.push(
  { id: 'jurassic', name: 'Jurassic', emoji: '🦖', bg: '#0a1a0d', surface: '#14301c', text: '#f0fff2', muted: '#9fd8a8', accent: '#22c55e', accent2: '#f59e0b', group: 'referencias' },
  { id: 'super-mario', name: 'Super Mario', emoji: '🍄', bg: '#0d2b6e', surface: '#173f8f', text: '#ffffff', muted: '#b8d0f0', accent: '#e11d2e', accent2: '#facc15', group: 'referencias' },
  { id: 'futebol-arena', name: 'Futebol Arena', emoji: '⚽', bg: '#052e16', surface: '#0a4726', text: '#f0fff4', muted: '#9fd8b4', accent: '#22c55e', accent2: '#38bdf8', group: 'referencias' },
  { id: 'warzone', name: 'Warzone', emoji: '🪖', bg: '#141a12', surface: '#232b1f', text: '#f4f7ee', muted: '#a8b89a', accent: '#84cc16', accent2: '#f59e0b', group: 'referencias' },
  { id: 'cadillac', name: 'Cadillac Luxo', emoji: '🚗', bg: '#0b0b10', surface: '#1c1c26', text: '#fffbeb', muted: '#b8b09a', accent: '#d4af37', accent2: '#93c5fd', group: 'referencias' },
  { id: 'hitman', name: 'Hitman', emoji: '🎯', bg: '#0a0a0a', surface: '#1c1c1c', text: '#fafafa', muted: '#a3a3a3', accent: '#dc2626', accent2: '#e5e7eb', group: 'referencias' },
)

// 🎨 Cores principais do Tema Padrão Limpo (17/12/2026): o rosa é o padrão e o
// Kleyton pode trocar em Ajustes → "Cor do tema padrão". A escolha fica salva
// nas configurações (settings.accentColor) e vale ao fechar e abrir o app.
// 'preto-dourado' traz também a paleta escura (fundo/superfície/texto) para o
// dourado continuar legível; as demais cores trazem a paleta CLARA tingida da
// própria cor (fundo/superfície/texto/apagado), para a cor valer no app todo —
// fundo, cartões, botões, gráficos e barra inferior — e não só no destaque.
// 🖌️ Painel de cores (v44, 17/12/2026): além da paleta pronta, ele pode montar
// a PRÓPRIA cor no seletor dos Ajustes; ela fica salva como 'custom:#rrggbb'
// em settings.accentColor e é resolvida por resolveAccentColor().
export interface AccentPalette { bg: string; surface: string; text: string; muted: string }
export interface AccentColor { id: string; name: string; emoji: string; accent: string; accent2: string; dark?: AccentPalette; light?: AccentPalette }
export const ACCENT_COLORS: AccentColor[] = [
  { id: 'rosa', name: 'Rosa', emoji: '🌸', accent: '#e91e63', accent2: '#f9a8d4', light: { bg: '#fdf2f7', surface: '#ffffff', text: '#4a1030', muted: '#a05a7d' } },
  { id: 'azul', name: 'Azul', emoji: '💙', accent: '#2563eb', accent2: '#38bdf8', light: { bg: '#eef4ff', surface: '#ffffff', text: '#12264d', muted: '#5b74a3' } },
  { id: 'roxo', name: 'Roxo', emoji: '💜', accent: '#7c3aed', accent2: '#c4b5fd', light: { bg: '#f3efff', surface: '#ffffff', text: '#2a1060', muted: '#7d68b0' } },
  { id: 'verde', name: 'Verde', emoji: '💚', accent: '#16a34a', accent2: '#4ade80', light: { bg: '#edf9f0', surface: '#ffffff', text: '#0e3319', muted: '#5f8a6a' } },
  { id: 'preto-dourado', name: 'Preto e Dourado', emoji: '🖤', accent: '#d4af37', accent2: '#f5c518', dark: { bg: '#0d0b06', surface: '#1d1810', text: '#fff7dd', muted: '#c9b98a' } },
  { id: 'laranja', name: 'Laranja', emoji: '🧡', accent: '#ea580c', accent2: '#fbbf24', light: { bg: '#fff5eb', surface: '#ffffff', text: '#431407', muted: '#a06a4a' } },
  { id: 'vermelho', name: 'Vermelho', emoji: '❤️', accent: '#dc2626', accent2: '#fb7185', light: { bg: '#fdf0f1', surface: '#ffffff', text: '#450a0f', muted: '#a05a5e' } },
  { id: 'ciano', name: 'Ciano', emoji: '🩵', accent: '#0891b2', accent2: '#22d3ee', light: { bg: '#ecfafe', surface: '#ffffff', text: '#083344', muted: '#54808f' } },
  { id: 'turquesa', name: 'Turquesa', emoji: '🪼', accent: '#0d9488', accent2: '#2dd4bf', light: { bg: '#ecfdf9', surface: '#ffffff', text: '#06302a', muted: '#4f857c' } },
  { id: 'magenta', name: 'Magenta', emoji: '🩷', accent: '#c026d3', accent2: '#e879f9', light: { bg: '#fdf0fb', surface: '#ffffff', text: '#42083a', muted: '#a05a98' } },
  { id: 'indigo', name: 'Índigo', emoji: '🔷', accent: '#4f46e5', accent2: '#818cf8', light: { bg: '#eef0fe', surface: '#ffffff', text: '#1a1450', muted: '#6668a8' } },
  { id: 'chocolate', name: 'Chocolate', emoji: '🤎', accent: '#92400e', accent2: '#d97706', light: { bg: '#faf3ec', surface: '#ffffff', text: '#33190a', muted: '#96755a' } },
  { id: 'grafite', name: 'Grafite', emoji: '🩶', accent: '#475569', accent2: '#94a3b8', light: { bg: '#f1f5f9', surface: '#ffffff', text: '#1e293b', muted: '#64748b' } },
]
export const DEFAULT_THEME_ID = 'padrao-limpo'
export const DEFAULT_ACCENT_ID = 'rosa'

// 🖌️ Cor personalizada: settings.accentColor pode ser o id de ACCENT_COLORS
// ou 'custom:#rrggbb' (a cor que ele montou no seletor dos Ajustes).
export const CUSTOM_ACCENT_PREFIX = 'custom:'
export const isCustomAccent = (value?: string) => Boolean(value && value.startsWith(CUSTOM_ACCENT_PREFIX) && /^#[0-9a-fA-F]{6}$/.test(value.slice(CUSTOM_ACCENT_PREFIX.length)))
export const customAccentHex = (value?: string) => isCustomAccent(value) ? value!.slice(CUSTOM_ACCENT_PREFIX.length).toLowerCase() : null

/** Mistura duas cores hex (#rrggbb): t=0 devolve a, t=1 devolve b. */
export function mixHex(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16))
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16))
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

export interface ResolvedAccent { id: string; name: string; emoji: string; accent: string; accent2: string; dark?: AccentPalette; light?: AccentPalette; custom?: boolean }

/** Resolve a escolha salva (id da paleta ou 'custom:#hex') na cor aplicada:
 *  destaque, destaque claro e a paleta clara tingida da cor. */
export function resolveAccentColor(value?: string): ResolvedAccent {
  const hex = customAccentHex(value)
  if (hex) {
    return {
      id: CUSTOM_ACCENT_PREFIX + hex, name: 'Minha cor', emoji: '🖌️', custom: true,
      accent: hex, accent2: mixHex(hex, '#ffffff', 0.45),
      light: { bg: mixHex(hex, '#ffffff', 0.94), surface: '#ffffff', text: mixHex(hex, '#160409', 0.78), muted: mixHex(hex, '#64748b', 0.35) },
    }
  }
  const found = ACCENT_COLORS.find((a) => a.id === (value || DEFAULT_ACCENT_ID)) || ACCENT_COLORS[0]
  return { ...found }
}
