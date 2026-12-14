import type { Theme } from './themes'
import { FITNESS_IMG, GALAXY_IMG, GOD_IMG, GTA_IMG, MIAMI_IMG, PATINHAS_IMG, PATRIMONIO_IMG, SF_IMG, VIDA_IMG } from './themeImages'

/** Capa com a arte real enviada pelo Kleyton, quando existe para o tema.
 *  Sem arte real, volta para a cena desenhada (ThemeScene). */
export function themeCoverImage(themeId: string): string | null {
  const id = themeId.toLowerCase()
  if (id.includes('gta')) return GTA_IMG
  if (id.includes('vida-fitness')) return VIDA_IMG
  if (id.includes('god')) return GOD_IMG
  if (id.includes('street') || id.includes('90-vermelho')) return SF_IMG
  if (id.includes('miami') || id.includes('vice')) return MIAMI_IMG
  if (id.includes('patinhas') || id.includes('verde-dinheiro')) return PATINHAS_IMG
  if (id.includes('patrimonio')) return PATRIMONIO_IMG
  if (id.includes('fitness') || id.includes('academy') || id.includes('elite')) return FITNESS_IMG
  if (id.includes('galaxy') || id.includes('orbita')) return GALAXY_IMG
  return null
}

/** Cena original SVG/CSS por tema — a imagem principal muda com o tema escolhido. */
export function sceneKind(themeId: string): string {
  const id = themeId.toLowerCase()
  if (id.includes('gta')) return 'gta'
  if (id.includes('cadillac')) return 'cadillac'
  if (id.includes('jurassic')) return 'jurassic'
  if (id.includes('mario')) return 'mario'
  if (id.includes('futebol')) return 'futebol'
  if (id.includes('warzone')) return 'warzone'
  if (id.includes('hitman')) return 'hitman'
  if (id.includes('street') || id.includes('90-vermelho')) return 'fighter'
  if (id.includes('god')) return 'warrior'
  if (id.includes('patinhas') || id.includes('verde-dinheiro')) return 'coins'
  if (id.includes('miami') || id.includes('vice')) return 'miami'
  if (id.includes('finest') || id.includes('executive') || id.includes('orange')) return 'finest'
  if (id.includes('spfc') || id.includes('tricolor')) return 'spfc'
  if (id.includes('saiyan')) return 'saiyan'
  if (id.includes('fitness') || id.includes('saude') || id.includes('elite') || id.includes('academy')) return 'fitness'
  if (id.includes('ape') || id.includes('apartamento')) return 'building'
  if (id.includes('alpes') || id.includes('nordic') || id.includes('ice') || id.includes('arctic')) return 'ice'
  if (id.includes('patrimonio') || id.includes('gold') || id.includes('royal') || id.includes('zodiac') || id.includes('champagne') || id.includes('exclusive') || id.includes('ouro') || id.includes('master')) return 'gold'
  if (id.includes('rosa') || id.includes('pink') || id.includes('rose') || id.includes('maes') || id.includes('namorados')) return 'ghost-pink'
  if (id.includes('natal')) return 'natal'
  if (id.includes('bolhas') || id.includes('liquid') || id.includes('ocean') || id.includes('blue') || id.includes('orbita')) return 'ocean'
  if (id.includes('carro') || id.includes('racing') || id.includes('carbon') || id.includes('kr90') || id.includes('premium')) return 'car'
  if (id.includes('tricolor')) return 'spfc'
  return 'galaxy'
}
const LABELS: Record<string,string> = {
  galaxy:'🌌 Galaxy · cidade neon e estrelas', gta:'🌴 GTA VI · Vice City neon', cadillac:'🚗 Cadillac luxo na cidade', car:'🏎️ Carro KR na cidade neon', warrior:'🪓 Guerreiro no gelo',
  fighter:'🥊 Lutador na arena neon', jurassic:'🦖 Dinossauro na selva', mario:'🍄 Encanador arcade e moedas',
  futebol:'⚽ Estádio iluminado', warzone:'🪖 Soldado em missão', hitman:'🎯 Agente de terno',
  spfc:'🔴⚪⚫ Tricolor SPFC', coins:'💰 Moedas e cofre dourado', miami:'🌴 Miami neon ao pôr do sol',
  finest:'🧡 Dashboard laranja', saiyan:'⚡ Energia Saiyan', fitness:'💪 Saúde e treino',
  building:'🏢 Meu apê', ice:'❄️ Montanhas de gelo', gold:'👑 Ouro e patrimônio',
  'ghost-pink':'👻 Gasparzinho rosa', natal:'🎄 Natal', ocean:'🌊 Oceano e bolhas',
}
export default function ThemeScene({ theme }: { theme: Theme }) {
  const k = sceneKind(theme.id)
  const a = theme.accent, b = theme.accent2
  return (
    <svg className="theme-scene" viewBox="0 0 800 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Imagem do tema ${theme.name}: ${LABELS[k]}`}>
      <defs>
        <linearGradient id="ts-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={theme.bg}/><stop offset="1" stopColor={theme.surface}/>
        </linearGradient>
        <radialGradient id="ts-glow" cx="78%" cy="25%" r="55%">
          <stop offset="0" stopColor={b} stopOpacity=".85"/><stop offset="1" stopColor={a} stopOpacity="0"/>
        </radialGradient>
      </defs>
      <rect width="800" height="300" fill="url(#ts-bg)"/><rect width="800" height="300" fill="url(#ts-glow)"/>
      {Array.from({length:36},(_,i)=><circle key={i} cx={(i*97)%800} cy={(i*53)%170} r={i%3+1} fill="#fff" opacity=".7"/>)}
      {/* skyline */}
      {[40,110,190,610,680,740].map((x,i)=><rect key={x} x={x} y={120+(i%3)*25} width="52" height={180-(i%3)*25} fill="#000" opacity=".45"/>)}
      <rect y="262" width="800" height="38" fill="#000" opacity=".5"/>
      <line x1="0" y1="282" x2="800" y2="282" stroke={a} strokeWidth="4" strokeDasharray="36 24"/>
      {k==='car' && <g><path d="M430 238 Q470 185 560 180 Q660 182 705 225 L720 245 L425 248 Z" fill="#111" stroke={a} strokeWidth="4"/><circle cx="500" cy="250" r="24" fill="#222" stroke={b} strokeWidth="5"/><circle cx="650" cy="250" r="24" fill="#222" stroke={b} strokeWidth="5"/><rect x="690" y="218" width="34" height="10" rx="5" fill="#ff2244"/><text x="565" y="228" fontSize="30" fontWeight="900" fill={b}>KR</text></g>}
      {k==='warrior' && <g><polygon points="430,262 540,90 650,262" fill="#dbeafe" opacity=".8"/><polygon points="540,262 640,130 730,262" fill="#93c5fd" opacity=".8"/><text x="545" y="225" fontSize="110">🪓</text></g>}
      {k==='fighter' && <g><circle cx="585" cy="150" r="95" fill="none" stroke={a} strokeWidth="8"/><text x="520" y="215" fontSize="120">🥊</text><path d="M470 70 L700 240 M700 70 L470 240" stroke={b} strokeWidth="4" opacity=".6"/></g>}
      {k==='jurassic' && <g><text x="500" y="250" fontSize="170">🦖</text>{[450,700].map(x=><path key={x} d={`M${x} 262 Q${x-25} 180 ${x} 130 Q${x+25} 180 ${x+8} 262`} fill="#14532d"/>)}</g>}
      {k==='mario' && <g>{[470,545,620].map(x=><g key={x}><rect x={x} y="215" width="58" height="48" fill="#b45309" stroke="#facc15" strokeWidth="3"/><text x={x+14} y="250" fontSize="30" fill="#fff">?</text></g>)}<text x="545" y="205" fontSize="105">🍄</text>{[455,640,700].map(x=><circle key={x} cx={x} cy="120" r="17" fill="#facc15" stroke="#b45309" strokeWidth="4"/>)}</g>}
      {k==='futebol' && <g><ellipse cx="585" cy="245" rx="170" ry="42" fill="#166534"/><ellipse cx="585" cy="245" rx="70" ry="20" fill="none" stroke="#fff" strokeWidth="3"/><text x="535" y="190" fontSize="105">⚽</text>{[450,720].map(x=><g key={x}><rect x={x} y="70" width="8" height="130" fill="#ddd"/><circle cx={x+4} cy="62" r="20" fill="#fef9c3"/></g>)}</g>}
      {k==='warzone' && <g><text x="525" y="240" fontSize="140">🪖</text><path d="M440 262 L520 205 L610 262 L680 210 L740 262" fill="none" stroke={a} strokeWidth="7"/></g>}
      {k==='hitman' && <g><circle cx="585" cy="160" r="92" fill="none" stroke={a} strokeWidth="6"/><circle cx="585" cy="160" r="46" fill="none" stroke={a} strokeWidth="4"/><line x1="585" y1="40" x2="585" y2="280" stroke={a} strokeWidth="3"/><line x1="465" y1="160" x2="705" y2="160" stroke={a} strokeWidth="3"/><text x="545" y="200" fontSize="80">🎩</text></g>}
      {k==='gta' && <g><circle cx="610" cy="145" r="78" fill="#ff7a18" opacity=".95"/><circle cx="610" cy="145" r="98" fill="none" stroke="#ff2e9a" strokeWidth="5" opacity=".8"/><text x="452" y="262" fontSize="150">🌴</text><text x="668" y="266" fontSize="110">🌴</text><path d="M500 248 Q535 205 610 202 Q685 205 718 240 L728 256 L495 258 Z" fill="#12041f" stroke="#00e5ff" strokeWidth="4"/><circle cx="548" cy="258" r="19" fill="#111" stroke="#ff2e9a" strokeWidth="5"/><circle cx="672" cy="258" r="19" fill="#111" stroke="#ff2e9a" strokeWidth="5"/><text x="585" y="120" fontSize="64" fontWeight="900" fill="#fff" stroke="#ff2e9a" strokeWidth="2">VI</text></g>}
      {k==='cadillac' && <g><path d="M445 242 L470 205 Q545 178 640 188 Q705 196 738 228 L748 248 L440 250 Z" fill="#0b0b10" stroke="#d4af37" strokeWidth="4"/><path d="M505 205 Q560 188 625 194 L655 212 L520 214 Z" fill="#93c5fd" opacity=".75"/><circle cx="515" cy="252" r="24" fill="#151515" stroke="#e5e7eb" strokeWidth="6"/><circle cx="678" cy="252" r="24" fill="#151515" stroke="#e5e7eb" strokeWidth="6"/><rect x="724" y="226" width="24" height="9" rx="4" fill="#fde68a"/><text x="565" y="238" fontSize="24" fontWeight="900" fill="#d4af37">KR</text><text x="520" y="120" fontSize="76">👑</text></g>}
      {k==='spfc' && <g><path d="M500 60 H675 V175 Q675 240 588 268 Q500 240 500 175 Z" fill="#fff" stroke="#111" strokeWidth="6"/><rect x="500" y="105" width="175" height="34" fill="#e11d2e"/><rect x="500" y="139" width="175" height="30" fill="#111"/><text x="540" y="92" fontSize="34" fontWeight="900" fill="#111">SPFC</text></g>}
      {k==='coins' && <g>{[500,575,650].map((x,i)=><g key={x}><circle cx={x} cy={190-(i%2)*45} r="48" fill="#f5c518" stroke="#b8860b" strokeWidth="7"/><text x={x-15} y={205-(i%2)*45} fontSize="48" fontWeight="900" fill="#7c5a00">$</text></g>)}<text x="545" y="275" fontSize="58">💰</text></g>}
      {k==='miami' && <g><circle cx="620" cy="150" r="72" fill="#ff7a18" opacity=".9"/><text x="475" y="255" fontSize="135">🌴</text><text x="650" y="260" fontSize="95">🌴</text></g>}
      {k==='finest' && <g><rect x="455" y="80" width="280" height="175" rx="24" fill="#fff" opacity=".94"/><path d="M480 220 Q545 150 600 190 T715 120" fill="none" stroke="#f97316" strokeWidth="9"/><rect x="480" y="105" width="105" height="26" rx="13" fill="#ffedd5"/><rect x="480" y="142" width="150" height="20" rx="10" fill="#fed7aa"/></g>}
      {k==='saiyan' && <g><polygon points="590,35 520,165 575,165 500,275 665,140 600,140 675,35" fill="#ffd60a" stroke="#ff8a00" strokeWidth="5"/><circle cx="590" cy="155" r="105" fill="none" stroke={a} strokeWidth="6" opacity=".7"/></g>}
      {k==='fitness' && <g><text x="520" y="235" fontSize="140">🏋️</text><path d="M450 120 H530 L555 80 L590 160 L615 120 H720" fill="none" stroke="#22c55e" strokeWidth="8"/></g>}
      {k==='building' && <g>{[480,580].map(x=><g key={x}><rect x={x} y="70" width="88" height="195" fill="#334155" stroke={a} strokeWidth="3"/>{[95,135,175,215].map(y=><rect key={y} x={x+16} y={y} width="20" height="24" fill="#fde68a"/>)}</g>)}</g>}
      {k==='ice' && <g><polygon points="420,265 545,75 670,265" fill="#e0f2fe"/><polygon points="545,75 600,150 545,175 500,140" fill="#fff"/><polygon points="590,265 680,130 760,265" fill="#bae6fd"/></g>}
      {k==='gold' && <g><text x="520" y="220" fontSize="140">👑</text>{[480,650,705].map(x=><circle key={x} cx={x} cy="245" r="26" fill="#f5c518" stroke="#b8860b" strokeWidth="5"/>)}</g>}
      {k==='ghost-pink' && <g><text x="520" y="245" fontSize="155">👻</text>{[470,680].map(x=><text key={x} x={x} y="130" fontSize="58">💗</text>)}</g>}
      {k==='natal' && <g><text x="525" y="255" fontSize="165">🎄</text>{[470,690].map(x=><circle key={x} cx={x} cy="110" r="14" fill="#facc15"/>)}</g>}
      {k==='ocean' && <g><path d="M420 215 Q500 165 585 215 T760 215 V300 H420 Z" fill="#0284c7" opacity=".75"/>{[500,590,670].map((x,i)=><circle key={x} cx={x} cy={130-i*28} r={20+i*7} fill="none" stroke="#bae6fd" strokeWidth="4"/>)}</g>}
      {k==='galaxy' && <g><circle cx="610" cy="135" r="62" fill={a} opacity=".85"/><ellipse cx="610" cy="145" rx="115" ry="28" fill="none" stroke={b} strokeWidth="9" transform="rotate(-14 610 145)"/><text x="455" y="255" fontSize="72">🚀</text></g>}
      <text x="28" y="282" fontSize="25" fontWeight="800" fill="#fff">{LABELS[k]}</text>
    </svg>
  )
}

/** Paleta/nome da capa para os temas gerais (gt-*) e clássicos. */
export const GENERAL_COVER: Record<string, { name: string; emoji: string; bg: string; surface: string; accent: string; accent2: string }> = {
  'classico': { name: 'Clássico Galaxy Premium', emoji: '👑', bg: '#120826', surface: '#221040', accent: '#a3e635', accent2: '#a855f7' },
  'galaxy-os2': { name: 'Galaxy OS', emoji: '🌌', bg: '#050816', surface: '#101736', accent: '#7c5cff', accent2: '#22d3ee' },
  'gt-neon-miami': { name: 'Neon Miami', emoji: '🌴', bg: '#1b0533', surface: '#2d0a52', accent: '#ff2e9a', accent2: '#00e5ff' },
  'gt-ouro-imperio': { name: 'Ouro Império', emoji: '👑', bg: '#171106', surface: '#2a1f0a', accent: '#f5c518', accent2: '#ff8a00' },
  'gt-gelo-god': { name: 'God of War Gelo', emoji: '❄️', bg: '#08131d', surface: '#12283a', accent: '#7dd3fc', accent2: '#e11d2e' },
  'gt-god-war': { name: 'God of War', emoji: '🪓', bg: '#08131d', surface: '#12283a', accent: '#7dd3fc', accent2: '#e11d2e' },
  'gt-tricolor': { name: 'Tricolor SPFC', emoji: '🔴', bg: '#12060a', surface: '#241016', accent: '#e11d2e', accent2: '#ffffff' },
  'gt-verde-dinheiro': { name: 'Tio Patinhas', emoji: '💰', bg: '#06231a', surface: '#0d3d2c', accent: '#22c55e', accent2: '#f5c518' },
  'gt-tio-patinhas': { name: 'Tio Patinhas Gold', emoji: '💰', bg: '#06231a', surface: '#0d3d2c', accent: '#f5c518', accent2: '#22c55e' },
  'gt-roxo-royal': { name: 'Roxo Royal', emoji: '💜', bg: '#150826', surface: '#261254', accent: '#a855f7', accent2: '#ec4899' },
  'gt-laranja-finest': { name: 'Laranja Finest', emoji: '🧡', bg: '#1a0e02', surface: '#3d1a05', accent: '#f97316', accent2: '#facc15' },
  'gt-azul-oceano': { name: 'Azul Oceano', emoji: '🌊', bg: '#02141f', surface: '#062a4d', accent: '#0ea5e9', accent2: '#2dd4bf' },
  'gt-vermelho-racing': { name: 'Vermelho Racing', emoji: '🏎️', bg: '#180404', surface: '#2e0a0a', accent: '#ef4444', accent2: '#f97316' },
  'gt-rosa-fantasminha': { name: 'Rosa Fantasminha', emoji: '👻', bg: '#1c0716', surface: '#381426', accent: '#ec4899', accent2: '#c084fc' },
  'gt-galaxy-premium': { name: 'Galaxy Premium', emoji: '🌌', bg: '#120826', surface: '#221040', accent: '#a3e635', accent2: '#a855f7' },
  'gt-azul-neon': { name: 'Azul Neon', emoji: '💙', bg: '#04122e', surface: '#0a2150', accent: '#2563eb', accent2: '#22d3ee' },
  'gt-academy-roxo': { name: 'Academy Roxo', emoji: '🎓', bg: '#1e0a3d', surface: '#2f1460', accent: '#a855f7', accent2: '#22c55e' },
  'gt-master': { name: 'Master', emoji: '🏆', bg: '#101014', surface: '#1e1e26', accent: '#f59e0b', accent2: '#f5c518' },
  'gt-90-vermelho': { name: 'Street Fighter', emoji: '🥊', bg: '#17051f', surface: '#2b0a3d', accent: '#ff6b00', accent2: '#facc15' },
  'gt-street-fighter': { name: 'Street Fighter', emoji: '🥊', bg: '#17051f', surface: '#2b0a3d', accent: '#ff6b00', accent2: '#a855f7' },
  'gt-gta-neon': { name: 'GTA VI Neon — Vice City', emoji: '🌴', bg: '#1b0533', surface: '#2d0a52', accent: '#ff2e9a', accent2: '#00e5ff' },
  'gt-super-mario': { name: 'Super Mario', emoji: '🍄', bg: '#0d2b6e', surface: '#173f8f', accent: '#e11d2e', accent2: '#facc15' },
  'gt-hitman': { name: 'Hitman', emoji: '🎯', bg: '#0a0a0a', surface: '#1c1c1c', accent: '#dc2626', accent2: '#e5e7eb' },
  'gt-cadillac': { name: 'Cadillac Luxo', emoji: '🚗', bg: '#0b0b10', surface: '#1c1c26', accent: '#d4af37', accent2: '#93c5fd' },
  'gt-vida-fitness-academy': { name: 'Vida Fitness & Academy Plus', emoji: '💚', bg: '#061a12', surface: '#0d2b1e', accent: '#22c55e', accent2: '#a855f7' },
  'gt-galaxy-elite': { name: 'Galaxy Elite Health & Personal AI', emoji: '💎', bg: '#050816', surface: '#101736', accent: '#7c5cff', accent2: '#22d3ee' },
}
