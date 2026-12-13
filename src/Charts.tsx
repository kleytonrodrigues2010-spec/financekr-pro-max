import { brl } from './lib'

const compactBrl = (cents: number) => Math.abs(cents) >= 100000
  ? `R$ ${(cents / 100000).toFixed(1).replace('.', ',')} mil` : brl(cents)
const COLORS = ['#7c5cff', '#22d3ee', '#f5c518', '#ec4899', '#22c55e', '#f97316', '#38bdf8', '#a3e635']

/** Gráfico ondulado de linha/área (saldo, evolução). */
export function WaveChart({ points, title }: { points: { label: string; cents: number }[]; title: string }) {
  const w = 320, h = 130, pad = 14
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
  return (
    <div className="chart-box">
      <div className="txrow"><strong>{title}</strong>{last && <b>{brl(last.cents)}</b>}</div>
      {points.every((p) => p.cents === 0)
        ? <p className="empty">Sem lançamentos ainda — o gráfico ondulado aparece quando você lançar receitas e despesas.</p>
        : <>
          <svg viewBox={`0 0 ${w} ${h}`} className="wave" role="img" aria-label={title}>
            <defs><linearGradient id="wavefill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent2)" stopOpacity="0.55" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.05" />
            </linearGradient></defs>
            <path d={area} fill="url(#wavefill)" />
            <path d={path} fill="none" stroke="var(--accent2)" strokeWidth="3" strokeLinecap="round" />
            {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.cents)} r="4" fill="var(--accent)" stroke="#fff" strokeWidth="1.5" />)}
          </svg>
          <div className="wave-labels">{points.map((p, i) => <span key={i}>{p.label}<br /><small title={brl(p.cents)}>{compactBrl(p.cents)}</small></span>)}</div>
        </>}
    </div>
  )
}

/** Rosca redonda com legenda. */
export function DonutChart({ items, title }: { items: { label: string; cents: number }[]; title: string }) {
  const total = items.reduce((s, i) => s + Math.abs(i.cents), 0)
  let acc = 0
  const bg = total === 0 ? 'conic-gradient(var(--surface) 0 100%)'
    : `conic-gradient(${items.map((it, i) => { const from = (acc / total) * 360; acc += Math.abs(it.cents); return `${COLORS[i % COLORS.length]} ${from}deg ${(acc / total) * 360}deg` }).join(',')})`
  return (
    <div>
      <strong>{title}</strong>
      {items.length === 0 || total === 0 ? <p className="empty">Nada para mostrar ainda.</p> : (
        <div className="charts">
          <div className="donut big" style={{ background: bg }} role="img" aria-label={title} />
          <div className="bars">
            {items.map((it, i) => (
              <div key={it.label} className="barrow">
                <span><i className="dot" style={{ background: COLORS[i % COLORS.length] }} />{it.label}</span>
                <b>{brl(it.cents)} · {Math.round((Math.abs(it.cents) / total) * 100)}%</b>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/** Barras receitas x despesas por mês. */
export function FlowBars({ rows }: { rows: { label: string; receitas: number; despesas: number }[] }) {
  const max = Math.max(1, ...rows.flatMap((r) => [r.receitas, r.despesas]))
  return (
    <div>
      <strong>📊 Receitas x Despesas (6 meses)</strong>
      {rows.every((r) => !r.receitas && !r.despesas)
        ? <p className="empty">Sem lançamentos ainda.</p>
        : <div className="flowbars">
          {rows.map((r) => (
            <div key={r.label} className="flowcol">
              <div className="flowpair">
                <span className="flowbar green-bg" style={{ height: `${Math.max(3, (r.receitas / max) * 100)}%` }} title={`Receitas ${brl(r.receitas)}`} />
                <span className="flowbar red-bg" style={{ height: `${Math.max(3, (r.despesas / max) * 100)}%` }} title={`Despesas ${brl(r.despesas)}`} />
              </div>
              <small>{r.label}</small>
            </div>
          ))}
        </div>}
      <p className="hint"><span className="green">■</span> Receitas · <span className="red">■</span> Despesas</p>
    </div>
  )
}
