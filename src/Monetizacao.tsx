import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import { brl, monthKey, parseMoney, todayISO, uid } from './lib'
import {
  CONTENT_STATUS, EARNING_STATUS, FORMATS, GOAL_BASES, SALE_CHANNELS, SALE_IDEAS, SALE_STATUS,
  brlToUsdCents, contentTotals, earningBrlCents, formatLabel, goalProgress, loadMonetizacao,
  parseRate, planLate, saleCommissionCents, salesTotals, saveMonetizacao, sortPlans,
  upcomingPlans, usd, usdToBrlCents,
  type ContentEarning, type ContentFormat, type ContentPlan, type ContentStatus,
  type Currency, type EarningStatus, type GoalBase, type MonetizacaoState,
  type MoneyGoal, type SaleChannel, type SaleRecord, type SaleStatus,
} from './monetizacao'

const fmtDate = (iso: string) => (iso ? iso.split('-').reverse().join('/') : 'sem data')
const moneyInput = (cents: number) => (cents ? (cents / 100).toFixed(2).replace('.', ',') : '')

/** 💵 Monetização — vendas e conteúdo.
 *  Ganhos de Reels/Stories/Fotos, conversão USD/BRL editável, metas,
 *  calendário de conteúdo, ideias de venda (app/afiliados) e registro de
 *  vendas/comissões. Começa vazio, tudo editável e salvo só neste aparelho
 *  (localStorage). Nada aqui promete ganho: só organiza o que ele lançar. */
export default function Monetizacao({ notify }: { notify?: (m: string) => void }) {
  const [state, setState] = useState<MonetizacaoState>(() => loadMonetizacao())
  const today = todayISO()
  const month = monthKey(today)
  useEffect(() => { saveMonetizacao(state) }, [state])
  const say = (m: string) => notify?.(m)
  const patch = (p: Partial<MonetizacaoState>) => setState((s) => ({ ...s, ...p }))

  const content = useMemo(() => contentTotals(state.earnings, state.usdBrlRate, month), [state.earnings, state.usdBrlRate, month])
  const sales = useMemo(() => salesTotals(state.sales, month), [state.sales, month])
  const upcoming = useMemo(() => upcomingPlans(state.plans, today), [state.plans, today])

  // ---- cotação / conversão ----
  const [rateText, setRateText] = useState(String(state.usdBrlRate).replace('.', ','))
  const [convUsd, setConvUsd] = useState('')
  const [convBrl, setConvBrl] = useState('')
  const applyRate = () => {
    const rate = parseRate(rateText)
    if (!rate) { say('Coloca a cotação assim: 5,25 (quantos reais vale 1 dólar).'); return }
    patch({ usdBrlRate: rate })
    say(`💱 Cotação salva: 1 USD = ${brl(Math.round(rate * 100))}. É a sua cotação editável, não é cotação ao vivo.`)
  }

  // ---- ganhos de conteúdo ----
  const [editEarning, setEditEarning] = useState<string | null>(null)
  const [eFormat, setEFormat] = useState<ContentFormat>('reels')
  const [ePlatform, setEPlatform] = useState('')
  const [eTitle, setETitle] = useState('')
  const [eDate, setEDate] = useState(today)
  const [eCurrency, setECurrency] = useState<Currency>('USD')
  const [eAmount, setEAmount] = useState('')
  const [eStatus, setEStatus] = useState<EarningStatus>('pendente')
  const clearEarning = () => { setEditEarning(null); setETitle(''); setEAmount(''); setEStatus('pendente') }
  const saveEarning = () => {
    const amountCents = parseMoney(eAmount)
    if (!eTitle.trim() && !ePlatform.trim()) { say('Coloca o nome do conteúdo ou a plataforma (ex.: Instagram).'); return }
    if (!amountCents) { say('Coloca o valor do ganho (ex.: 12,50). Se ainda não ganhou, não precisa lançar.'); return }
    const item: ContentEarning = {
      id: editEarning || uid(), format: eFormat, platform: ePlatform.trim(), title: eTitle.trim(),
      date: eDate, currency: eCurrency, amountCents, status: eStatus,
    }
    patch({ earnings: editEarning ? state.earnings.map((x) => (x.id === editEarning ? item : x)) : [item, ...state.earnings] })
    say(`💵 Ganho ${editEarning ? 'atualizado' : 'lançado'}: ${formatLabel(eFormat)} · ${eCurrency === 'USD' ? usd(amountCents) : brl(amountCents)} (≈ ${brl(earningBrlCents(item, state.usdBrlRate))})`)
    clearEarning()
  }
  const startEditEarning = (e: ContentEarning) => {
    setEditEarning(e.id); setEFormat(e.format); setEPlatform(e.platform); setETitle(e.title)
    setEDate(e.date || today); setECurrency(e.currency); setEAmount(moneyInput(e.amountCents)); setEStatus(e.status)
  }

  // ---- calendário de conteúdo ----
  const [editPlan, setEditPlan] = useState<string | null>(null)
  const [pDate, setPDate] = useState(today)
  const [pFormat, setPFormat] = useState<ContentFormat>('reels')
  const [pPlatform, setPPlatform] = useState('')
  const [pTitle, setPTitle] = useState('')
  const [pStatus, setPStatus] = useState<ContentStatus>('ideia')
  const clearPlan = () => { setEditPlan(null); setPTitle(''); setPStatus('ideia') }
  const savePlan = () => {
    if (!pTitle.trim()) { say('Coloca o tema do conteúdo (ex.: achadinho da cozinha).'); return }
    const item: ContentPlan = {
      id: editPlan || uid(), date: pDate, format: pFormat, platform: pPlatform.trim(),
      title: pTitle.trim(), status: pStatus,
    }
    patch({ plans: editPlan ? state.plans.map((x) => (x.id === editPlan ? item : x)) : [...state.plans, item] })
    say(`📅 Conteúdo ${editPlan ? 'atualizado' : 'agendado'}: ${item.title} · ${fmtDate(item.date)}`)
    clearPlan()
  }
  const startEditPlan = (p: ContentPlan) => {
    setEditPlan(p.id); setPDate(p.date || today); setPFormat(p.format); setPPlatform(p.platform)
    setPTitle(p.title); setPStatus(p.status)
  }

  // ---- vendas / comissões ----
  const [editSale, setEditSale] = useState<string | null>(null)
  const [sDate, setSDate] = useState(today)
  const [sProduct, setSProduct] = useState('')
  const [sChannel, setSChannel] = useState<SaleChannel>('afiliado')
  const [sQty, setSQty] = useState('1')
  const [sGross, setSGross] = useState('')
  const [sPct, setSPct] = useState('')
  const [sCommission, setSCommission] = useState('')
  const [sStatus, setSStatus] = useState<SaleStatus>('pendente')
  const clearSale = () => { setEditSale(null); setSProduct(''); setSQty('1'); setSGross(''); setSPct(''); setSCommission(''); setSStatus('pendente') }
  const saveSale = () => {
    if (!sProduct.trim()) { say('Coloca o nome do produto/app vendido.'); return }
    const pct = Number(sPct.replace(',', '.')) || 0
    const item: SaleRecord = {
      id: editSale || uid(), date: sDate, product: sProduct.trim(), channel: sChannel,
      qty: Math.max(1, parseInt(sQty, 10) || 1), grossCents: parseMoney(sGross),
      commissionPct: pct > 0 && pct <= 100 ? pct : 0,
      commissionCents: pct > 0 ? 0 : parseMoney(sCommission), status: sStatus,
    }
    if (!item.grossCents && !saleCommissionCents(item)) { say('Coloca o valor da venda ou o valor da comissão.'); return }
    patch({ sales: editSale ? state.sales.map((x) => (x.id === editSale ? item : x)) : [item, ...state.sales] })
    say(`🛒 Venda ${editSale ? 'atualizada' : 'registrada'}: ${item.product} · comissão ${brl(saleCommissionCents(item))}`)
    clearSale()
  }
  const startEditSale = (s: SaleRecord) => {
    setEditSale(s.id); setSDate(s.date || today); setSProduct(s.product); setSChannel(s.channel)
    setSQty(String(s.qty)); setSGross(moneyInput(s.grossCents))
    setSPct(s.commissionPct ? String(s.commissionPct).replace('.', ',') : '')
    setSCommission(moneyInput(s.commissionCents)); setSStatus(s.status)
  }

  // ---- metas ----
  const [editGoal, setEditGoal] = useState<string | null>(null)
  const [gTitle, setGTitle] = useState('')
  const [gTarget, setGTarget] = useState('')
  const [gBase, setGBase] = useState<GoalBase>('geral')
  const [gDeadline, setGDeadline] = useState('')
  const clearGoal = () => { setEditGoal(null); setGTitle(''); setGTarget(''); setGDeadline('') }
  const saveGoal = () => {
    const targetCents = parseMoney(gTarget)
    if (!gTitle.trim() || !targetCents) { say('Coloca o nome da meta e o valor (ex.: primeira meta · 500,00).'); return }
    const item: MoneyGoal = { id: editGoal || uid(), title: gTitle.trim(), targetCents, base: gBase, deadline: gDeadline || undefined }
    patch({ goals: editGoal ? state.goals.map((x) => (x.id === editGoal ? item : x)) : [...state.goals, item] })
    say(`🎯 Meta ${editGoal ? 'atualizada' : 'criada'}: ${item.title} · ${brl(targetCents)} (meta é objetivo seu, não promessa de ganho)`)
    clearGoal()
  }

  // ---- ideias ----
  const [ideaTitle, setIdeaTitle] = useState('')
  const toggleIdea = (id: string) => patch({
    ideasDone: state.ideasDone.includes(id) ? state.ideasDone.filter((x) => x !== id) : [...state.ideasDone, id],
  })
  const ideaToCalendar = (title: string) => {
    patch({ plans: [...state.plans, { id: uid(), date: today, format: 'reels', platform: '', title, status: 'ideia' }] })
    say(`📅 Ideia jogada no calendário de hoje: ${title} — é só trocar a data se quiser.`)
  }

  const select = <T extends string>(value: T, set: Dispatch<SetStateAction<T>>, options: [T, string][]) => (
    <select value={value} onChange={(ev) => set(ev.target.value as T)}>
      {options.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
    </select>
  )

  return (
    <div>
      <section className="card hero">
        <h2>💵 Monetização</h2>
        <p className="hint">Vendas e conteúdo num lugar só: ganhos de Reels, Stories e Fotos, vendas do app e comissões de afiliado. Começa vazio — você lança o que realmente acontecer, edita quando quiser, e fica salvo só neste aparelho. <strong>Nada aqui promete ganho</strong>: é organização, o resultado depende do seu trabalho e das plataformas.</p>
        <div className="grid2">
          <div className="card"><span>🎬 Conteúdo (total lançado)</span><strong>{brl(content.totalBrlCents)}</strong><small className="hint">recebido {brl(content.receivedBrlCents)} · a receber {brl(content.pendingBrlCents)}{content.totalUsdCents ? ` · ${usd(content.totalUsdCents)} em dólar` : ''}</small></div>
          <div className="card"><span>🛒 Comissões de vendas</span><strong>{brl(sales.commissionCents)}</strong><small className="hint">pagas {brl(sales.paidCents)} · aprovadas {brl(sales.approvedCents)} · pendentes {brl(sales.pendingCents)}</small></div>
          <div className="card"><span>📆 Este mês</span><strong>{brl(content.monthBrlCents + sales.monthCommissionCents)}</strong><small className="hint">conteúdo {brl(content.monthBrlCents)} + comissões {brl(sales.monthCommissionCents)}</small></div>
          <div className="card"><span>💰 Já entrou (recebido + pago)</span><strong>{brl(content.receivedBrlCents + sales.paidCents)}</strong><small className="hint">{content.count} ganho(s) de conteúdo · {sales.count} venda(s)</small></div>
        </div>
      </section>

      <section className="card">
        <h3>💱 Conversão USD ⇄ BRL</h3>
        <p className="hint">A cotação é sua e editável (não é cotação ao vivo): confira a do dia e ajuste. Ela vale para converter os ganhos em dólar desta área.</p>
        <div className="grid2">
          <label>1 USD vale quantos BRL?<input inputMode="decimal" value={rateText} onChange={(e) => setRateText(e.target.value)} placeholder="Ex.: 5,25" /></label>
          <div><span className="hint">Cotação salva agora</span><strong style={{ display: 'block', fontSize: 22 }}>1 USD = {brl(Math.round(state.usdBrlRate * 100))}</strong>
            <button className="primary" onClick={applyRate}>Salvar cotação</button></div>
          <label>Dólar → Real (USD)<input inputMode="decimal" value={convUsd} onChange={(e) => setConvUsd(e.target.value)} placeholder="Ex.: 10,00" />
            <small className="hint">= {brl(usdToBrlCents(parseMoney(convUsd), state.usdBrlRate))}</small></label>
          <label>Real → Dólar (BRL)<input inputMode="decimal" value={convBrl} onChange={(e) => setConvBrl(e.target.value)} placeholder="Ex.: 52,50" />
            <small className="hint">= {usd(brlToUsdCents(parseMoney(convBrl), state.usdBrlRate))}</small></label>
        </div>
      </section>

      <section className="card">
        <h3>🎬 Ganhos de conteúdo — Reels, Stories e Fotos</h3>
        <div className="grid2">
          {FORMATS.map(([id, label]) => (
            <div className="card" key={id}><span>{label}</span><strong>{brl(content.byFormatBrl[id])}</strong></div>
          ))}
        </div>
        <div className="grid2">
          <label>Formato{select(eFormat, setEFormat, FORMATS)}</label>
          <label>Plataforma<input value={ePlatform} onChange={(e) => setEPlatform(e.target.value)} placeholder="Ex.: Instagram, TikTok, Facebook" /></label>
          <label>Qual conteúdo?<input value={eTitle} onChange={(e) => setETitle(e.target.value)} placeholder="Ex.: Reels do achadinho da cozinha" /></label>
          <label>Data<input type="date" value={eDate} onChange={(e) => setEDate(e.target.value)} /></label>
          <label>Moeda{select(eCurrency, setECurrency, [['USD', '💵 USD (dólar)'], ['BRL', '💰 BRL (real)']] as [Currency, string][])}</label>
          <label>Valor<input inputMode="decimal" value={eAmount} onChange={(e) => setEAmount(e.target.value)} placeholder="Ex.: 12,50" /></label>
          <label>Status{select(eStatus, setEStatus, EARNING_STATUS)}</label>
        </div>
        <div className="row">
          <button className="primary big" onClick={saveEarning}>{editEarning ? '💾 Salvar ganho' : '➕ Lançar ganho'}</button>
          {editEarning && <button onClick={clearEarning}>Cancelar edição</button>}
        </div>
        {state.earnings.length === 0
          ? <p className="empty card">Nenhum ganho lançado ainda — e tudo bem. Quando a plataforma mostrar algum valor pra você, lança aqui do jeito que ela mostrou (em dólar ou real) que o app soma e converte.</p>
          : [...state.earnings].sort((a, b) => (b.date || '').localeCompare(a.date || '')).map((e) => (
            <div className="card txrow" key={e.id}>
              <div className="txmain"><strong>{formatLabel(e.format)}{e.platform ? ` · ${e.platform}` : ''}</strong>
                <div className="hint">{e.title || 'sem título'} · {fmtDate(e.date)} · {EARNING_STATUS.find(([id]) => id === e.status)?.[1]}</div></div>
              <div className="txside"><strong>{e.currency === 'USD' ? usd(e.amountCents) : brl(e.amountCents)}</strong>
                {e.currency === 'USD' && <div className="hint">≈ {brl(earningBrlCents(e, state.usdBrlRate))}</div>}
                <div className="row small">
                  {e.status !== 'recebido' && <button onClick={() => patch({ earnings: state.earnings.map((x) => x.id === e.id ? { ...x, status: 'recebido' } : x) })}>💰 Recebi</button>}
                  <button onClick={() => startEditEarning(e)}>✏️ Editar</button>
                  <button onClick={() => patch({ earnings: state.earnings.filter((x) => x.id !== e.id) })}>🗑️</button>
                </div></div>
            </div>
          ))}
      </section>

      <section className="card">
        <h3>🎯 Metas</h3>
        <p className="hint">A meta anda só com o que já foi <strong>recebido/pago</strong> de verdade — pendente não conta. Meta é objetivo seu, não promessa.</p>
        <div className="grid2">
          <label>Nome da meta<input value={gTitle} onChange={(e) => setGTitle(e.target.value)} placeholder="Ex.: primeira meta do conteúdo" /></label>
          <label>Valor da meta (R$)<input inputMode="decimal" value={gTarget} onChange={(e) => setGTarget(e.target.value)} placeholder="Ex.: 500,00" /></label>
          <label>Conta o quê?{select(gBase, setGBase, GOAL_BASES)}</label>
          <label>Até quando? (opcional)<input type="date" value={gDeadline} onChange={(e) => setGDeadline(e.target.value)} /></label>
        </div>
        <div className="row">
          <button className="primary" onClick={saveGoal}>{editGoal ? '💾 Salvar meta' : '🎯 Criar meta'}</button>
          {editGoal && <button onClick={clearGoal}>Cancelar</button>}
        </div>
        {state.goals.length === 0 && <p className="empty card">Nenhuma meta ainda. Cria uma do seu tamanho — pode editar ou apagar quando quiser.</p>}
        {state.goals.map((g) => {
          const p = goalProgress(g, content, sales)
          return (
            <div className="card" key={g.id}>
              <strong>{p.done ? '🏆' : '🎯'} {g.title}</strong>
              <div className="hint">{brl(p.currentCents)} de {brl(g.targetCents)} · {p.pct}%{p.done ? ' · meta batida! 🎉' : ` · faltam ${brl(p.remainingCents)}`}{g.deadline ? ` · até ${fmtDate(g.deadline)}` : ''}</div>
              <div style={{ height: 12, borderRadius: 8, background: 'rgba(127,127,127,.25)', overflow: 'hidden', margin: '8px 0' }}>
                <div style={{ width: `${p.pct}%`, height: '100%', background: 'linear-gradient(90deg,#22c55e,#a3e635)' }} />
              </div>
              <div className="row small">
                <button onClick={() => { setEditGoal(g.id); setGTitle(g.title); setGTarget(moneyInput(g.targetCents)); setGBase(g.base); setGDeadline(g.deadline || '') }}>✏️ Editar</button>
                <button onClick={() => patch({ goals: state.goals.filter((x) => x.id !== g.id) })}>🗑️ Apagar</button>
              </div>
            </div>
          )
        })}
      </section>

      <section className="card">
        <h3>📅 Calendário de conteúdo</h3>
        <div className="grid2">
          <label>Data<input type="date" value={pDate} onChange={(e) => setPDate(e.target.value)} /></label>
          <label>Formato{select(pFormat, setPFormat, FORMATS)}</label>
          <label>Plataforma<input value={pPlatform} onChange={(e) => setPPlatform(e.target.value)} placeholder="Ex.: Instagram, TikTok" /></label>
          <label>Tema<input value={pTitle} onChange={(e) => setPTitle(e.target.value)} placeholder="Ex.: achadinho de organização" /></label>
          <label>Status{select(pStatus, setPStatus, CONTENT_STATUS)}</label>
        </div>
        <div className="row">
          <button className="primary" onClick={savePlan}>{editPlan ? '💾 Salvar conteúdo' : '📅 Agendar conteúdo'}</button>
          {editPlan && <button onClick={clearPlan}>Cancelar</button>}
        </div>
        {upcoming.length === 0 && <p className="empty card">Nada agendado. Agenda o próximo Reels/Stories/foto ou joga uma ideia da lista abaixo pra cá.</p>}
        {sortPlans(state.plans).map((p) => (
          <div className="card txrow" key={p.id}>
            <div className="txmain"><strong>{formatLabel(p.format)} · {p.title}</strong>
              <div className="hint">{fmtDate(p.date)}{p.date === today ? ' (hoje)' : ''}{planLate(p, today) ? ' ⚠️ atrasado' : ''}{p.platform ? ` · ${p.platform}` : ''} · {CONTENT_STATUS.find(([id]) => id === p.status)?.[1]}</div></div>
            <div className="txside"><div className="row small">
              {p.status !== 'postado' && <button onClick={() => patch({ plans: state.plans.map((x) => x.id === p.id ? { ...x, status: 'postado' } : x) })}>🚀 Postei</button>}
              <button onClick={() => startEditPlan(p)}>✏️ Editar</button>
              <button onClick={() => patch({ plans: state.plans.filter((x) => x.id !== p.id) })}>🗑️</button>
            </div></div>
          </div>
        ))}
      </section>

      <section className="card">
        <h3>💡 Ideias de vendas — app e afiliados</h3>
        <p className="hint">Ideias pra testar, sem promessa de resultado: o que funciona é constância e conteúdo honesto. Marca ✅ quando fizer, ou joga direto no calendário.</p>
        {SALE_IDEAS.map((idea) => {
          const done = state.ideasDone.includes(idea.id)
          return (
            <div className="card" key={idea.id} style={done ? { opacity: 0.65 } : undefined}>
              <strong>{idea.category === 'app' ? '📱 App' : idea.category === 'afiliado' ? '🔗 Afiliado' : '🎬 Conteúdo'} · {idea.title}</strong>
              <div className="hint">Gancho: {idea.hook}</div>
              <div className="hint">Chamada: {idea.cta}</div>
              <div className="row small">
                <button onClick={() => toggleIdea(idea.id)}>{done ? '↩️ Desmarcar' : '✅ Já fiz'}</button>
                <button onClick={() => ideaToCalendar(idea.title)}>📅 Jogar no calendário</button>
              </div>
            </div>
          )
        })}
        <div className="grid2">
          <label>Sua ideia<input value={ideaTitle} onChange={(e) => setIdeaTitle(e.target.value)} placeholder="Ex.: mostrar o app no intervalo do trabalho" /></label>
        </div>
        <div className="row">
          <button className="primary" onClick={() => {
            if (!ideaTitle.trim()) { say('Escreve a ideia primeiro.'); return }
            patch({ customIdeas: [{ id: uid(), title: ideaTitle.trim(), done: false }, ...state.customIdeas] })
            setIdeaTitle(''); say('💡 Ideia salva.')
          }}>➕ Salvar ideia</button>
        </div>
        {state.customIdeas.map((i) => (
          <div className="card txrow" key={i.id} style={i.done ? { opacity: 0.65 } : undefined}>
            <div className="txmain"><strong>💡 {i.title}</strong></div>
            <div className="txside"><div className="row small">
              <button onClick={() => patch({ customIdeas: state.customIdeas.map((x) => x.id === i.id ? { ...x, done: !x.done } : x) })}>{i.done ? '↩️ Desmarcar' : '✅ Já fiz'}</button>
              <button onClick={() => ideaToCalendar(i.title)}>📅 Calendário</button>
              <button onClick={() => patch({ customIdeas: state.customIdeas.filter((x) => x.id !== i.id) })}>🗑️</button>
            </div></div>
          </div>
        ))}
      </section>

      <section className="card">
        <h3>🛒 Registro de vendas e comissões</h3>
        <p className="hint">Venda do app ou de afiliado: coloca o valor da venda e a % da comissão (ou o valor da comissão direto). Só conta como “já entrou” quando você marcar <strong>paga</strong>.</p>
        <div className="grid2">
          <label>Produto/app<input value={sProduct} onChange={(e) => setSProduct(e.target.value)} placeholder="Ex.: FINANCEKR PRO, achadinho Shopee" /></label>
          <label>Canal{select(sChannel, setSChannel, SALE_CHANNELS)}</label>
          <label>Data<input type="date" value={sDate} onChange={(e) => setSDate(e.target.value)} /></label>
          <label>Quantidade<input inputMode="numeric" value={sQty} onChange={(e) => setSQty(e.target.value)} /></label>
          <label>Valor da venda (R$)<input inputMode="decimal" value={sGross} onChange={(e) => setSGross(e.target.value)} placeholder="Ex.: 47,00" /></label>
          <label>Comissão % (se tiver)<input inputMode="decimal" value={sPct} onChange={(e) => setSPct(e.target.value)} placeholder="Ex.: 50" /></label>
          <label>Ou comissão em R$<input inputMode="decimal" value={sCommission} onChange={(e) => setSCommission(e.target.value)} placeholder="Ex.: 4,70" /></label>
          <label>Status{select(sStatus, setSStatus, SALE_STATUS)}</label>
        </div>
        <div className="row">
          <button className="primary big" onClick={saveSale}>{editSale ? '💾 Salvar venda' : '➕ Registrar venda'}</button>
          {editSale && <button onClick={clearSale}>Cancelar edição</button>}
        </div>
        {state.sales.length === 0
          ? <p className="empty card">Nenhuma venda registrada ainda. Quando vender (app ou afiliado), registra aqui pra acompanhar pendente → aprovada → paga.</p>
          : [...state.sales].sort((a, b) => (b.date || '').localeCompare(a.date || '')).map((s) => (
            <div className="card txrow" key={s.id}>
              <div className="txmain"><strong>{SALE_CHANNELS.find(([id]) => id === s.channel)?.[1]} · {s.product}</strong>
                <div className="hint">{fmtDate(s.date)} · {s.qty}x {brl(s.grossCents)}{s.commissionPct ? ` · comissão ${String(s.commissionPct).replace('.', ',')}%` : ''} · {SALE_STATUS.find(([id]) => id === s.status)?.[1]}</div></div>
              <div className="txside"><strong>{brl(saleCommissionCents(s))}</strong>
                <div className="row small">
                  {s.status === 'pendente' && <button onClick={() => patch({ sales: state.sales.map((x) => x.id === s.id ? { ...x, status: 'aprovada' } : x) })}>✅ Aprovou</button>}
                  {s.status !== 'paga' && s.status !== 'cancelada' && <button onClick={() => patch({ sales: state.sales.map((x) => x.id === s.id ? { ...x, status: 'paga' } : x) })}>💰 Pagou</button>}
                  <button onClick={() => startEditSale(s)}>✏️ Editar</button>
                  <button onClick={() => patch({ sales: state.sales.filter((x) => x.id !== s.id) })}>🗑️</button>
                </div></div>
            </div>
          ))}
        <p className="hint">⚠️ Lembrete honesto: comissão pode cair, ser cancelada ou demorar conforme a regra de cada plataforma — por isso o status fica na sua mão. Confira sempre no painel oficial da plataforma.</p>
      </section>
    </div>
  )
}
