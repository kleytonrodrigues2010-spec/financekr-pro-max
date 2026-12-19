import { useEffect, useState } from 'react'
import { brl } from './lib'

// 🎨 Gráficos premium (pedido do Kleyton em 17/12/2026): nível dos
// melhores apps de finanças — gradientes suaves, cantos arredondados,
// animações leves, total no centro da rosca, valores nas barras e
// números grandes e legíveis no iPhone, seguindo o tema do app
// (superfícies e acentos do tema, nada de bloco branco estranho).

const compactBrl = (cents: number) => Math.abs(cents) >= 100000
  ? `R$ ${(cents / 100000).toFixed(1).replace('.', ',')} mil` : brl(cents)
const COLORS = ['#8b5cf6', '#22d3ee', '#fbbf24', '#fb7185', '#34d399', '#fb923c', '#38bdf8', '#a3e635', '#e879f9', '#facc15']

/** Liga a animação de entrada (crescer/girar) logo após montar. */
function useAnimatedIn() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setOn(true), 40)
    return () => window.clearTimeout(t)
  }, [])
  return on
}

/** Gráfico de linha/área premium: evolução do saldo/reserva. */
export function WaveChart({ points, title }: { points: { label: string; cents: number }[]; title: string }) {
  const on = useAnimatedIn()
  const w = 340, h = 160, pad = 16
  const vals = points.map((p) => p.cents)
  const min = Math.min(0, ...vals), max = Math.max(1, ...vals)
  const x = (i: number) => pad + (i * (w - pad * 2)) / Math.max(1, points.length - 1)
  const y = (v: number) => h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2)
  let path = ''
  points.forEach((p, i) => {
    if (i === 0) path = `M ${x(i)} ${y(p.cents)}`
    else {
      const px = x(i - 1), py = y(points[i - 1].cents), cx = (px + x(i)) / 2
      path += ` C ${cx} ${py}, ${cx} ${y(p.cents)}, ${x(i)} ${y(p.cents)}`
    }
  })
  const area = `${path} L ${x(points.length - 1)} ${h - pad} L ${x(0)} ${h - pad} Z`
  const last = points[points.length - 1]
  const gridVals = [0.25, 0.5, 0.75].map((f) => min + (max - min) * f)
  return (
    <div className="chart-box">
      <div className="txrow"><strong>{title}</strong>{last && <b className="chart-big-value">{brl(last.cents)}</b>}</div>
      {points.every((p) => p.cents === 0)
        ? <p className="empty">Sem lançamentos ainda — o gráfico aparece quando você lançar receitas e despesas.</p>
        : <>
          <svg viewBox={`0 0 ${w} ${h}`} className="wave" role="img" aria-label={title}>
            <defs>
              <linearGradient id="wavefill2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent2)" stopOpacity="0.5" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.04" />
              </linearGradient>
              <linearGradient id="waveline" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="var(--accent)" />
                <stop offset="100%" stopColor="var(--accent2)" />
              </linearGradient>
            </defs>
            {gridVals.map((v, i) => <line key={i} x1={pad} x2={w - pad} y1={y(v)} y2={y(v)} stroke="var(--muted)" strokeOpacity="0.18" strokeDasharray="3 5" />)}
            <path d={area} fill="url(#wavefill2)" style={{ opacity: on ? 1 : 0, transition: 'opacity .9s ease .15s' }} />
            <path d={path} fill="none" stroke="url(#waveline)" strokeWidth="3.5" strokeLinecap="round"
              pathLength={1} strokeDasharray={1} strokeDashoffset={on ? 0 : 1} style={{ transition: 'stroke-dashoffset 1s ease' }} />
            {points.map((p, i) => i === points.length - 1
              ? <g key={i}><circle cx={x(i)} cy={y(p.cents)} r="10" fill="var(--accent2)" opacity="0.25" /><circle cx={x(i)} cy={y(p.cents)} r="5" fill="var(--accent2)" stroke="#fff" strokeWidth="2" /></g>
              : <circle key={i} cx={x(i)} cy={y(p.cents)} r="3.5" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2" />)}
          </svg>
          <div className="wave-labels">{points.map((p, i) => <span key={i}>{p.label}<br /><small title={brl(p.cents)}>{compactBrl(p.cents)}</small></span>)}</div>
        </>}
    </div>
  )
}

/** Rosca premium estilo "Guia de Consumo": % por categoria, total no
 *  centro, segmentos arredondados com respiro e legenda limpa. */
export function DonutChart({ items, title, centerLabel }: { items: { label: string; cents: number }[]; title: string; centerLabel?: string }) {
  const on = useAnimatedIn()
  const clean = items.filter((i) => Math.abs(i.cents) > 0)
  const total = clean.reduce((s, i) => s + Math.abs(i.cents), 0)
  const R = 80, C = 2 * Math.PI * R, GAP = clean.length > 1 ? 3 : 0
  let acc = 0
  const segs = clean.map((it, i) => {
    const frac = Math.abs(it.cents) / (total || 1)
    const start = acc; acc += frac
    return { it, i, frac, start }
  })
  return (
    <div className="chart-box">
      <strong>{title}</strong>
      {clean.length === 0 || total === 0 ? <p className="empty">Nada para mostrar ainda.</p> : (
        <div className="donut-flex">
          <div className="donut-wrap">
            <svg viewBox="0 0 200 200" className="donut-svg" role="img" aria-label={title}
              style={{ transform: on ? 'rotate(-90deg) scale(1)' : 'rotate(-90deg) scale(.92)', opacity: on ? 1 : 0, transition: 'transform .8s ease, opacity .8s ease' }}>
              <circle cx="100" cy="100" r={R} fill="none" stroke="var(--muted)" strokeOpacity="0.15" strokeWidth="26" />
              {segs.map(({ it, i, frac, start }) => {
                const len = Math.max(0, frac * C - GAP)
                return <circle key={it.label} cx="100" cy="100" r={R} fill="none"
                  stroke={COLORS[i % COLORS.length]} strokeWidth="26" strokeLinecap="round"
                  strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-start * C}
                  style={{ transition: 'stroke-dasharray .8s ease, stroke-dashoffset .8s ease' }} />
              })}
            </svg>
            <div className="donut-center">
              <small>{centerLabel || 'Total'}</small>
              <strong>{compactBrl(total)}</strong>
            </div>
          </div>
          <div className="donut-legend">
            {segs.map(({ it, i, frac }) => (
              <div key={it.label} className="donut-row">
                <span className="donut-name"><i className="dot" style={{ background: COLORS[i % COLORS.length] }} />{it.label}</span>
                <span className="donut-nums"><b>{Math.round(frac * 100)}%</b><small>{brl(it.cents)}</small></span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/** Barras premium receitas x despesas por mês: gradiente, cantos
 *  arredondados, valor em cima de cada barra e crescimento animado. */
export function FlowBars({ rows }: { rows: { label: string; receitas: number; despesas: number }[] }) {
  const on = useAnimatedIn()
  const max = Math.max(1, ...rows.flatMap((r) => [r.receitas, r.despesas]))
  return (
    <div className="chart-box">
      <strong>📊 Receitas x Despesas (6 meses)</strong>
      {rows.every((r) => !r.receitas && !r.despesas)
        ? <p className="empty">Sem lançamentos ainda.</p>
        : <div className="flowbars premium">
          {rows.map((r) => (
            <div key={r.label} className="flowcol">
              <div className="flowvals">
                <small className="green" title={`Receitas ${brl(r.receitas)}`}>{r.receitas ? compactBrl(r.receitas) : '—'}</small>
                <small className="red" title={`Despesas ${brl(r.despesas)}`}>{r.despesas ? compactBrl(r.despesas) : '—'}</small>
              </div>
              <div className="flowpair">
                <span className="flowbar green-bg premium-bar" style={{ height: on ? `${Math.max(3, (r.receitas / max) * 100)}%` : '3%' }} title={`Receitas ${brl(r.receitas)}`} />
                <span className="flowbar red-bg premium-bar" style={{ height: on ? `${Math.max(3, (r.despesas / max) * 100)}%` : '3%' }} title={`Despesas ${brl(r.despesas)}`} />
              </div>
              <small className="flowmonth">{r.label}</small>
            </div>
          ))}
        </div>}
      <p className="hint"><span className="green">■</span> Receitas · <span className="red">■</span> Despesas</p>
    </div>
  )
}
