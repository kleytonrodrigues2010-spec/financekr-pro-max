import { useEffect, useMemo, useRef, useState } from 'react'
import { brl, parseMoney, type AppData } from './lib'
import type { Extras } from './improvements'
import type { MasterData } from './master'
import {
  FISCAL_RULES, FISCAL_SOURCES, MEI_LIMIT_CENTS, fetchFiscalNews, fiscalAlertBand,
  fiscalStatus, fiscalYearTotal, normalizeFiscal, type FiscalNews,
} from './fiscal'

interface Props {
  data: AppData; extras: Extras; setExtras: (e: Extras) => void
  master: MasterData; notify: (m: string) => void
}

const ZONE_COLOR: Record<string, string> = {
  frio: '#38bdf8', morno: '#34d399', quente: '#facc15', perto: '#fb923c', critico: '#ef4444', passou: '#dc2626',
}

/** 🌡️ Barra do limite anual do autônomo: 🥶 longe · 🥵 perto · 🔥 99%. */
export default function LimiteFiscal({ data, extras, setExtras, master, notify }: Props) {
  const fiscal = normalizeFiscal(extras.fiscal)
  const thisYear = new Date().getFullYear()
  const [year, setYear] = useState(thisYear >= 2027 ? thisYear : 2027)
  const [news, setNews] = useState<FiscalNews[] | null>(null)
  const [loadingNews, setLoadingNews] = useState(false)
  const [manual, setManual] = useState('')
  const [limitEdit, setLimitEdit] = useState('')
  const alertedRef = useRef(false)

  const totals = useMemo(() => fiscalYearTotal(data.txs, master, fiscal, year), [data.txs, master, fiscal, year])
  const status = fiscalStatus(totals.totalCents, year, fiscal)
  const pctShow = Math.min(100, status.pct)

  // Alerta dentro do app: avisa uma vez ao cruzar 50/80/90/99/100% do limite.
  useEffect(() => {
    const band = fiscalAlertBand(status.pct)
    const already = fiscal.alertedByYear[String(year)] || 0
    if (band > already && !alertedRef.current) {
      alertedRef.current = true
      notify(`${status.emoji} Limite anual ${year}: você está em ${status.pct.toFixed(0)}% de ${brl(status.limitCents)}. ${status.tip}`)
      setExtras({ ...extras, fiscal: { ...fiscal, alertedByYear: { ...fiscal.alertedByYear, [String(year)]: band } } })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.pct, year])

  const loadNews = async () => {
    setLoadingNews(true)
    const items = await fetchFiscalNews()
    setNews(items); setLoadingNews(false)
    if (!items.length) notify('📰 Notícias não responderam agora — usa os links de fontes abaixo.')
  }
  useEffect(() => { void loadNews() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const saveManual = () => {
    const cents = parseMoney(manual)
    setExtras({ ...extras, fiscal: { ...fiscal, manualByYear: { ...fiscal.manualByYear, [String(year)]: cents } } })
    setManual(''); notify(`✅ Ajuste de ${year} salvo: ${brl(cents)} de renda por fora não registrada.`)
  }
  const saveLimit = () => {
    const cents = parseMoney(limitEdit)
    const limitByYear = { ...fiscal.limitByYear }
    if (cents > 0) limitByYear[String(year)] = cents; else delete limitByYear[String(year)]
    setExtras({ ...extras, fiscal: { ...fiscal, limitByYear } })
    setLimitEdit(''); notify(cents > 0 ? `✅ Limite de ${year} ajustado para ${brl(cents)}.` : `↩️ Limite de ${year} voltou ao oficial.`)
  }

  return (
    <div className="card fiscal-card" id="limite-fiscal">
      <h3>🌡️ Limite anual do autônomo — barra do frio ao fogo</h3>
      <p className="hint">Quanto da sua renda <b>por conta própria</b> já entrou no ano, perto do limite de {brl(status.limitCents)}.
        Salário, diária e vale da empresa <b>não contam</b>.</p>

      <div className="segmented" role="tablist" aria-label="Ano do limite">
        {[2026, 2027, 2028].map((y) => (
          <button key={y} className={year === y ? 'active' : ''} onClick={() => setYear(y)}>{y}</button>
        ))}
      </div>

      <div className="fiscal-head">
        <span className="fiscal-face" aria-hidden>{status.emoji}</span>
        <div>
          <strong className="big-num">{status.pct.toFixed(status.pct > 0 && status.pct < 10 ? 1 : 0)}%</strong>
          <p><b>{status.label}</b><br />
            <span className="hint">{brl(totals.totalCents)} de {brl(status.limitCents)} em {year}
              {status.zone === 'passou' ? ` · passou ${brl(totals.totalCents - status.limitCents)}` : ` · faltam ${brl(status.remainingCents)}`}</span></p>
        </div>
      </div>

      <div className="fiscal-bar" role="progressbar" aria-valuenow={Math.round(pctShow)} aria-valuemin={0} aria-valuemax={100}
        aria-label={`Limite anual ${year}: ${status.pct.toFixed(0)} por cento`}>
        <span style={{ width: `${Math.max(pctShow, totals.totalCents > 0 ? 2 : 0)}%`, background: ZONE_COLOR[status.zone] }} />
        {[25, 50, 80, 99].map((m) => <i key={m} style={{ left: `${m}%` }} title={`${m}%`} />)}
      </div>
      <div className="fiscal-scale"><span>🥶 frio</span><span>🙂</span><span>😅 metade</span><span>🥵 perto</span><span>🔥 99%</span></div>

      {(status.zone === 'perto' || status.zone === 'critico' || status.zone === 'passou') &&
        <p className="fiscal-alert">{status.emoji} <b>Alerta:</b> {status.tip}</p>}
      {status.zone !== 'perto' && status.zone !== 'critico' && status.zone !== 'passou' && <p>{status.tip}</p>}

      <div className="grid2">
        <p>🛍️ Comissões Achadinhos<br /><b>{brl(totals.commissionsCents)}</b> <small>({totals.commissionsCount} registro(s))</small></p>
        <p>💸 Vendas lançadas<br /><b>{brl(totals.vendasCents)}</b> <small>({totals.vendasCount} lançamento(s))</small></p>
        <p>🛵 Entregas por conta própria<br /><b>{brl(totals.deliveryCountedCents)}</b> <small>conta 25% de {brl(totals.deliveryGrossCents)} · {totals.deliveryCount} corrida(s)</small></p>
        <p>🧹 Diárias de limpeza recebidas<br /><b>{brl(totals.diaristaCents)}</b> <small>{totals.diaristaCount} diária(s) do Trabalho Autônomo</small></p>
        <p>🆓 Serviços freelancer recebidos<br /><b>{brl(totals.freelancerCents)}</b> <small>{totals.freelancerCount} serviço(s) da aba Freelancer</small></p>
        <p>✍️ Ajuste manual<br /><b>{brl(totals.manualCents)}</b> <small>renda por fora não registrada</small></p>
      </div>
      {year === thisYear && totals.totalCents > 0 &&
        <p className="hint">📈 Ritmo atual: uns {brl(status.monthlyPaceCents)}/mês por fora → projeção de {brl(status.projectedCents)} no ano
          {status.projectedCents >= status.limitCents ? ' — nesse ritmo passa do limite, fica de olho! 🥵' : ' — dentro do limite nesse ritmo. 🥶'}</p>}
      <p className="hint">Teto do MEI em {year}: {brl(MEI_LIMIT_CENTS[year] || MEI_LIMIT_CENTS[2027])}. O limite da barra é a metade dele.
        Registra comissão em Comissões ao Vivo/Achadinhos e corrida em Entregas que a barra soma sozinha.</p>

      <div className="grid2">
        <label>Renda por fora não registrada em {year} (R$)
          <input inputMode="decimal" value={manual} onChange={(e) => setManual(e.target.value)} placeholder={totals.manualCents ? (totals.manualCents / 100).toFixed(2).replace('.', ',') : 'Ex.: 350,00'} /></label>
        <label>Limite de {year} (R$) — só se a regra mudar
          <input inputMode="decimal" value={limitEdit} onChange={(e) => setLimitEdit(e.target.value)} placeholder={(status.limitCents / 100).toLocaleString('pt-BR')} /></label>
      </div>
      <div className="row">
        <button onClick={saveManual}>Salvar ajuste</button>
        <button onClick={saveLimit}>Salvar limite</button>
      </div>

      <h4 style={{ marginTop: 18 }}>📜 Regras e dicas — reforma tributária sem complicação</h4>
      {FISCAL_RULES.map(([title, text]) => <p key={title}><b>{title}</b><br /><span className="hint">{text}</span></p>)}
      <p className="hint">Informação geral para você se organizar — não substitui contador. Regras conferidas em fontes públicas em 14/12/2026 e podem mudar.</p>

      <h4 style={{ marginTop: 18 }}>📰 Notícias online do assunto</h4>
      {loadingNews && <p className="hint">Buscando notícias de CNPJ técnico, nanoempreendedor e reforma tributária…</p>}
      {news && news.length > 0 && news.map((n) => (
        <p key={n.url}>🗞️ <a href={n.url} target="_blank" rel="noreferrer">{n.title}</a>
          <br /><small className="hint">{n.domain}{n.date ? ` · ${n.date}` : ''}</small></p>
      ))}
      {news && news.length === 0 && !loadingNews &&
        <p className="hint">Sem notícias agora (sem internet ou fonte fora do ar). Confere nas fontes abaixo.</p>}
      <div className="row"><button onClick={() => void loadNews()}>🔄 Atualizar notícias</button></div>

      <h4 style={{ marginTop: 18 }}>🔗 Fontes para conferir</h4>
      {FISCAL_SOURCES.map(([label, url]) => (
        <p key={url}><a href={url} target="_blank" rel="noreferrer">{label}</a></p>
      ))}
    </div>
  )
}

/** Destaque compacto na tela inicial: a barra 🥶🥵🔥 visível sem procurar. */
export function LimiteFiscalResumo({ data, extras, master, onOpen }: {
  data: AppData; extras: Extras; master: MasterData; onOpen: () => void
}) {
  const fiscal = normalizeFiscal(extras.fiscal)
  const thisYear = new Date().getFullYear()
  const year = thisYear >= 2027 ? thisYear : 2027
  const totals = fiscalYearTotal(data.txs, master, fiscal, year)
  const status = fiscalStatus(totals.totalCents, year, fiscal)
  const pctShow = Math.min(100, status.pct)
  return (
    <div className="card fiscal-card fiscal-destaque">
      <h3>🌡️ Limite anual {year} — reforma tributária</h3>
      <div className="fiscal-head">
        <span className="fiscal-face" aria-hidden>{status.emoji}</span>
        <div>
          <strong className="big-num">{status.pct.toFixed(status.pct > 0 && status.pct < 10 ? 1 : 0)}%</strong>
          <p><b>{status.label}</b><br />
            <span className="hint">{brl(totals.totalCents)} de {brl(status.limitCents)} de renda por conta própria
              {status.zone === 'passou' ? ` · passou ${brl(totals.totalCents - status.limitCents)}` : ` · faltam ${brl(status.remainingCents)}`}. Salário não conta.</span></p>
        </div>
      </div>
      <div className="fiscal-bar" role="progressbar" aria-valuenow={Math.round(pctShow)} aria-valuemin={0} aria-valuemax={100}
        aria-label={`Limite anual ${year}: ${status.pct.toFixed(0)} por cento`}>
        <span style={{ width: `${Math.max(pctShow, totals.totalCents > 0 ? 2 : 0)}%`, background: ZONE_COLOR[status.zone] }} />
        {[25, 50, 80, 99].map((m) => <i key={m} style={{ left: `${m}%` }} title={`${m}%`} />)}
      </div>
      <div className="fiscal-scale"><span>🥶 frio</span><span>🙂</span><span>😅 metade</span><span>🥵 perto</span><span>🔥 99%</span></div>
      <button className="primary big fiscal-open" onClick={onOpen}>📰 Ver regras, dicas e notícias online</button>
    </div>
  )
}
