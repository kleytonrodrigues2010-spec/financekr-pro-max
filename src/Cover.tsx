// Capa "Mapa Master Galaxy" em SVG inline (2026-12-13): sem binário no snapshot,
// sem depender de mapa-master-galaxy.webp (que dava 404 e escondia a imagem).
// Galáxia + Gasparzinho + departamentos + mini gráficos, tudo desenhado no código.
const STARS: [number, number, number][] = [
  [30, 40, 2], [90, 22, 1.4], [160, 55, 1.8], [240, 28, 1.3], [330, 48, 2], [430, 30, 1.5],
  [520, 60, 1.8], [600, 34, 1.4], [680, 52, 2], [740, 26, 1.3], [60, 130, 1.4], [720, 140, 1.6],
  [120, 300, 1.5], [660, 310, 1.4], [40, 380, 1.8], [750, 390, 1.5], [200, 420, 1.3], [580, 425, 1.6],
]
const DEPARTMENTS: [string, string, number, number][] = [
  ['🏢', 'Apartamento', 96, 118], ['📈', 'Investimentos', 96, 196], ['🏍️', 'Entregas', 96, 274],
  ['🎓', 'Academy', 704, 118], ['❤️', 'Saúde', 704, 196], ['🛍️', 'Achadinhos', 704, 274],
]

export function GasparzinhoSvg({ x = 0, y = 0, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="58" rx="34" ry="7" fill="#000" opacity=".35" />
      <path d="M-34 52 L-34 -6 Q-34 -44 0 -44 Q34 -44 34 -6 L34 52 L22 40 L11 52 L0 40 L-11 52 L-22 40 Z"
        fill="#f8fbff" stroke="#93c5fd" strokeWidth="3" />
      <circle cx="-12" cy="-12" r="5" fill="#0a2150" /><circle cx="12" cy="-12" r="5" fill="#0a2150" />
      <circle cx="-10.5" cy="-14" r="1.7" fill="#fff" /><circle cx="13.5" cy="-14" r="1.7" fill="#fff" />
      <path d="M-8 2 Q0 10 8 2" fill="none" stroke="#0a2150" strokeWidth="3" strokeLinecap="round" />
      <circle cx="-21" cy="0" r="5" fill="#f9a8d4" opacity=".8" /><circle cx="21" cy="0" r="5" fill="#f9a8d4" opacity=".8" />
      <text x="0" y="-56" textAnchor="middle" fontSize="22">👑</text>
    </g>
  )
}

export default function MapaMasterGalaxyCover() {
  return (
    <svg className="cover-svg" viewBox="0 0 800 460" role="img"
      aria-label="Mapa Master Galaxy — galáxia com Gasparzinho, departamentos e gráficos do FinanceKR PRO MAX">
      <defs>
        <radialGradient id="mmg-bg" cx="50%" cy="38%" r="80%">
          <stop offset="0%" stopColor="#123a8f" /><stop offset="45%" stopColor="#0a2150" /><stop offset="100%" stopColor="#030b24" />
        </radialGradient>
        <radialGradient id="mmg-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff7dd" /><stop offset="35%" stopColor="#f5c518" />
          <stop offset="70%" stopColor="#7c3aed" stopOpacity=".55" /><stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mmg-wave" x1="0" x2="1">
          <stop offset="0%" stopColor="#22d3ee" /><stop offset="100%" stopColor="#a3e635" />
        </linearGradient>
      </defs>
      <rect width="800" height="460" rx="26" fill="url(#mmg-bg)" />
      {STARS.map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} fill="#eaf2ff" opacity=".9" />)}
      {/* galáxia espiral */}
      <g transform="translate(400 205)">
        <ellipse rx="215" ry="82" fill="url(#mmg-core)" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path key={a} d="M0 0 Q90 -46 205 -18" fill="none" stroke="#93c5fd" strokeWidth="7"
            strokeLinecap="round" opacity=".35" transform={`rotate(${a}) scale(1 .42)`} />
        ))}
        <ellipse rx="150" ry="52" fill="none" stroke="#22d3ee" strokeWidth="2" strokeDasharray="5 8" opacity=".8" />
        <ellipse rx="215" ry="82" fill="none" stroke="#f5c518" strokeWidth="1.6" strokeDasharray="3 9" opacity=".7" />
      </g>
      {/* departamentos ligados ao centro */}
      {DEPARTMENTS.map(([icon, label, x, y]) => (
        <g key={label}>
          <line x1="400" y1="205" x2={x} y2={y} stroke="#2563eb" strokeWidth="1.6" strokeDasharray="4 6" opacity=".65" />
          <rect x={x - 62} y={y - 24} width="124" height="48" rx="14" fill="#0a2150" stroke="#2563eb" strokeWidth="1.6" opacity=".95" />
          <text x={x} y={y - 2} textAnchor="middle" fontSize="19">{icon}</text>
          <text x={x} y={y + 16} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#eaf2ff">{label}</text>
        </g>
      ))}
      <GasparzinhoSvg x={400} y={196} scale={1.15} />
      {/* mini gráficos */}
      <g transform="translate(238 330)">
        <rect width="150" height="72" rx="12" fill="#06163c" stroke="#2563eb" opacity=".95" />
        {[18, 30, 24, 42, 54].map((h, i) => (
          <rect key={i} x={16 + i * 26} y={62 - h} width="16" height={h} rx="3"
            fill={['#2563eb', '#22d3ee', '#f5c518', '#ec4899', '#a3e635'][i]} />
        ))}
      </g>
      <g transform="translate(412 330)">
        <rect width="150" height="72" rx="12" fill="#06163c" stroke="#2563eb" opacity=".95" />
        <circle cx="38" cy="36" r="22" fill="none" stroke="#1e3a8a" strokeWidth="10" />
        <circle cx="38" cy="36" r="22" fill="none" stroke="#22d3ee" strokeWidth="10" strokeDasharray="82 56"
          transform="rotate(-90 38 36)" />
        <path d="M74 54 Q92 30 106 42 T140 20" fill="none" stroke="url(#mmg-wave)" strokeWidth="4" strokeLinecap="round" />
      </g>
      <text x="400" y="52" textAnchor="middle" fontSize="34" fontWeight="900" fill="#ffffff" letterSpacing="1">
        FINANCEKR <tspan fill="#f5c518">PRO MAX</tspan>
      </text>
      <text x="400" y="80" textAnchor="middle" fontSize="16" fontWeight="700" fill="#93b4e8" letterSpacing="4">
        MAPA MASTER GALAXY 💙👻 · 2027–2030
      </text>
      <text x="400" y="440" textAnchor="middle" fontSize="14" fill="#c7dbff">
        De moeda em moeda, construindo patrimônio.
      </text>
    </svg>
  )
}
