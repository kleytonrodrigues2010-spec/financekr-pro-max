import { useMemo, useRef, useState } from 'react'
import {
  CATEGORIES, brl, monthKey, parseMoney, parseWhatsAppMessage, reserveTotal,
  todayISO, totalBalance, uid, type AppData, type Tx,
} from './lib'
import { portfolioTotal, type MasterData } from './master'
import { subscriptions, txsToCsv } from './improvements'
import { HABITS, type MeuDiaState } from './meudia'
import {
  AREAS, areaTotals, buildDiariaRecebida, cardAlerts, categoryBars, categoryCompare,
  centralReminders, compromissosPatrimonio, fmtDate, heatmapMonth, holidaysKR,
  importedToTxs, inQuietHours, learnRule, monthGoal, monthReportText, nextBridge,
  nextHolidays, openInvoices, parseCSVExtrato, parseOFX, pendingDiarias, reviewQueue,
  suggestCategory, weekdayName, weekendCompare, type AreaKR, type TaskLineState,
} from './taskline'
import FaturasPrevisao from './FaturasPrevisao'

const moneyInput = (cents: number) => (cents ? (cents / 100).toFixed(2).replace('.', ',') : '')
const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

/** 📆 TaskLine KR + Feriados — as 20 ideias aprovadas em 15/12/2026.
 *  Base: imagens do TaskLine (revisar transações, onde foi seu dinheiro,
 *  mapa de calor, mais opções…) + feriados 2027 com lembrete.
 *  Tudo com dados reais do aparelho; nada entra sem ele confirmar. */
export default function TaskLine({ data, setData, master, setMaster, meuDia, notify }: {
  data: AppData; setData: (d: AppData) => void
  master: MasterData; setMaster: (m: MasterData) => void
  meuDia: MeuDiaState
  notify: (m: string) => void
}) {
  const today = todayISO()
  const month = monthKey(today)
  const tl = master.taskline
  const setTl = (patch: Partial<TaskLineState>) => setMaster({ ...master, taskline: { ...tl, ...patch } })
  const goal = master.ultragaz.diariaGoalCents || 13500

  const [area, setArea] = useState<'Todas' | AreaKR>('Todas')
  const [heatMonth, setHeatMonth] = useState(month)
  const [heatDay, setHeatDay] = useState<string | null>(null)
  const [quickText, setQuickText] = useState('')
  const [importQueue, setImportQueue] = useState<Tx[]>([])
  const [cardName, setCardName] = useState(''); const [cardClose, setCardClose] = useState('')
  const [cardDue, setCardDue] = useState(''); const [cardLimit, setCardLimit] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const queue = useMemo(() => reviewQueue(data.txs, tl.reviewedIds), [data.txs, tl.reviewedIds])
  const bars = useMemo(() => categoryBars(data.txs, month, tl.categoryLimits), [data.txs, month, tl.categoryLimits])
  const heat = useMemo(() => heatmapMonth(data.txs, heatMonth), [data.txs, heatMonth])
  const weekend = useMemo(() => weekendCompare(data.txs, month), [data.txs, month])
  const goalInfo = useMemo(() => monthGoal(data.txs, month, tl.monthGoalCents), [data.txs, month, tl.monthGoalCents])
  const compare = useMemo(() => categoryCompare(data.txs, month), [data.txs, month])
  const areas = useMemo(() => areaTotals(data.txs, month), [data.txs, month])
  const pendentes = useMemo(() => pendingDiarias(today, master.ultragaz.diarias, tl.holidayAnswers),
    [today, master.ultragaz.diarias, tl.holidayAnswers])
  const reminders = useMemo(() => centralReminders({
    today, txs: data.txs, diarias: master.ultragaz.diarias, answers: tl.holidayAnswers,
    cards: tl.cards, monthGoalCents: tl.monthGoalCents,
  }), [today, data.txs, master.ultragaz.diarias, tl.holidayAnswers, tl.cards, tl.monthGoalCents])
  const subs = useMemo(() => subscriptions(data.txs), [data.txs])
  const invoices = useMemo(() => openInvoices(data.txs, today), [data.txs, today])
  const bridge = useMemo(() => nextBridge(today), [today])
  const quiet = inQuietHours(new Date(), tl.quietStart, tl.quietEnd)
  const isFriday = new Date().getDay() === 5

  // 2. Diária de feriado: trabalhei → diária + receita 1 vez; folguei → só registra.
  const answerDiaria = (date: string, label: string, kind: string, worked: boolean) => {
    const answers = { ...tl.holidayAnswers, [date]: worked ? 'trabalhei' as const : 'folguei' as const }
    if (!worked) { setTl({ holidayAnswers: answers }); notify(`🌴 Folga registrada em ${fmtDate(date)}. Sem diária, sem culpa.`); return }
    const { rec, tx } = buildDiariaRecebida(date, label, kind, goal)
    if (master.ultragaz.diarias.some((r) => r.id === rec.id) || data.txs.some((t) => t.id === tx.id)) {
      setTl({ holidayAnswers: answers }); notify('Essa diária já estava registrada — não dupliquei.'); return
    }
    setMaster({ ...master, taskline: { ...tl, holidayAnswers: answers },
      ultragaz: { ...master.ultragaz, diarias: [rec, ...master.ultragaz.diarias] } })
    setData({ ...data, txs: [tx, ...data.txs] })
    notify(`💰 Diária de ${brl(goal)} registrada e lançada como receita (Trabalho)!`)
  }

  // 3+4. Revisar: confirmar, corrigir categoria (aprende a regra).
  const confirmReview = (ids: string[]) => {
    setTl({ reviewedIds: [...new Set([...tl.reviewedIds, ...ids])] })
    notify(`✅ ${ids.length} lançamento(s) confirmado(s).`)
  }
  const fixCategory = (t: Tx, category: string) => {
    setData({ ...data, txs: data.txs.map((x) => x.id === t.id ? { ...x, category } : x) })
    setMaster({ ...master, taskline: { ...tl,
      learnedRules: learnRule(tl.learnedRules, t.description, category),
      reviewedIds: [...new Set([...tl.reviewedIds, t.id])] } })
    notify(`👻 Gasparzinho aprendeu: “${t.description}” → ${category}.`)
  }

  const download = (name: string, content: string, type = 'text/csv;charset=utf-8') => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + content], { type })); a.download = name; a.click()
    URL.revokeObjectURL(a.href)
  }
  const shareReport = async () => {
    const text = monthReportText(data.txs, month, tl.reportHideBalance)
    try {
      if (navigator.share) { await navigator.share({ title: 'Resumo FINANCEKR PRO MAX', text }); return }
      await navigator.clipboard.writeText(text); notify('📋 Resumo copiado! Cole onde quiser.')
    } catch { notify('Não consegui compartilhar agora; use o botão baixar CSV.') }
  }

  // 14. Importar extrato sem senha: OFX/CSV → fila de revisão → confirma.
  const onImportFile = async (file: File) => {
    try {
      const text = await file.text()
      const items = /\.ofx$/i.test(file.name) || text.includes('<STMTTRN>') ? parseOFX(text) : parseCSVExtrato(text)
      if (!items.length) { notify('Não achei lançamentos nesse arquivo. Use OFX ou CSV do seu banco (sem senha!).'); return }
      const { txs, skipped } = importedToTxs(items, data.txs, tl.learnedRules)
      setImportQueue(txs)
      notify(`📥 ${txs.length} lançamento(s) para revisar${skipped ? ` · ${skipped} duplicado(s) ignorado(s)` : ''}. Nada salvo ainda.`)
    } catch { notify('Não consegui ler esse arquivo. Use OFX ou CSV exportado do banco.') }
  }
  const confirmImport = () => {
    setData({ ...data, txs: [...importQueue, ...data.txs] })
    setImportQueue([])
    notify('✅ Extrato importado! O que ficou sem categoria aparece em Revisar Transações.')
  }

  // 15. Lançar por áudio, foto ou @KR — monta e ele confirma.
  const quickParsed = quickText.trim() ? parseWhatsAppMessage(quickText) : null
  const quickCategory = quickParsed
    ? suggestCategory(quickParsed.description, tl.learnedRules) || quickParsed.category : null
  const saveQuick = () => {
    if (!quickParsed || !quickCategory) return
    const tx: Tx = { id: uid(), type: quickParsed.type, description: quickParsed.description,
      category: quickCategory, amountCents: quickParsed.amountCents, date: today, paid: true,
      createdAt: new Date().toISOString() }
    setData({ ...data, txs: [tx, ...data.txs] })
    setQuickText('')
    notify(`✅ Lançado: ${tx.description} · ${brl(tx.amountCents)} · ${tx.category}`)
  }
  const speakQuick = () => {
    const SR = (window as unknown as { webkitSpeechRecognition?: new () => {
      lang: string; onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void; start: () => void
    } }).webkitSpeechRecognition
    if (!SR) { notify('🎙️ Neste aparelho, toque no microfone do teclado e fale “gastei 50 com gasolina”.'); return }
    const rec = new SR(); rec.lang = 'pt-BR'
    rec.onresult = (e) => setQuickText(e.results[0][0].transcript)
    rec.start(); notify('🎙️ Ouvindo… fale o gasto.')
  }

  const enableNotify = async () => {
    try {
      if (!('Notification' in window)) { notify('Este aparelho não libera notificação do app; o lembrete aparece ao abrir o app.'); return }
      const perm = await Notification.requestPermission()
      notify(perm === 'granted' ? '🔔 Notificações ligadas!' : 'Sem permissão, o lembrete aparece ao abrir o app.')
    } catch { notify('Não consegui ligar a notificação; o lembrete aparece ao abrir o app.') }
  }

  // 16. Esforço diário: hábitos + gasto do dia dentro da meta.
  const habitsDone = (meuDia.habits[today] || []).length
  const spentToday = data.txs.filter((t) => t.type === 'despesa' && t.date === today)
    .reduce((a, t) => a + t.amountCents, 0)
  const dailyGoal = tl.monthGoalCents > 0 ? Math.round(tl.monthGoalCents / 30) : 0
  const moneyOk = dailyGoal === 0 || spentToday <= dailyGoal
  const effortPct = Math.round(((habitsDone + (moneyOk ? 1 : 0)) / (HABITS.length + 1)) * 100)

  // 17. Compromissos x Patrimônio (valores reais cadastrados; sem inventar).
  const consorcioRestante = master.consorcio.parcelaAtualCents > 0
    ? master.consorcio.parcelaAtualCents * Math.max(0, master.consorcio.prazoMeses - master.consorcio.parcelasPagas) : 0
  const patrimonio = compromissosPatrimonio(data.txs, totalBalance(data.accounts), reserveTotal(data.pots),
    portfolioTotal(master.assets),
    master.financing.saldoDevedorCaixaCents || master.financing.saldoDevedorCents || 0, consorcioRestante)

  const ringR = 44, ringC = 2 * Math.PI * ringR
  const ringPct = Math.min(100, goalInfo.pct)

  return (
    <section>
      <div className="card hero">
        <small>📆 TASKLINE KR + FERIADOS · 20 IDEIAS</small>
        <h2>Revisar, feriados e onde foi seu dinheiro</h2>
        <p>Das imagens que você mandou, do seu jeito: nada entra sem você confirmar,
          comissão não mistura com salário e feriado avisa antes. 👻</p>
        {/* 11. Mais Opções Inteligente */}
        <div className="chips">
          <button className="chip" onClick={() => scrollTo('tl-revisar')}>📥 Revisar{queue.length ? ` (${queue.length})` : ''}</button>
          <button className="chip" onClick={() => scrollTo('tl-assinaturas')}>🔁 Assinaturas</button>
          <button className="chip" onClick={() => scrollTo('tl-faturas')}>💳 Faturas</button>
          <button className="chip" onClick={() => scrollTo('tl-relatorio')}>📊 Relatórios</button>
          <button className="chip" onClick={() => scrollTo('tl-feriados')}>🗓️ Feriados</button>
          <button className="chip" onClick={() => scrollTo('tl-lembretes')}>🔔 Lembretes{reminders.length ? ` (${reminders.length})` : ''}</button>
        </div>
      </div>

      {/* 20. Central de Lembretes do Gasparzinho */}
      <div className="card" id="tl-lembretes">
        <h3>🔔 Central de Lembretes do Gasparzinho</h3>
        {reminders.length === 0
          ? <p className="empty">🟢 Nenhum lembrete agora. Feriado, boleto, diária e meta aparecem aqui.</p>
          : reminders.map((r) => (
            <p key={r.id}>{r.icon} <b>{r.title}</b><br /><small>{r.detail}</small></p>
          ))}
        <div className="grid2">
          <label>Silêncio no trabalho — de<input type="time" value={tl.quietStart}
            onChange={(e) => setTl({ quietStart: e.target.value })} /></label>
          <label>até<input type="time" value={tl.quietEnd}
            onChange={(e) => setTl({ quietEnd: e.target.value })} /></label>
        </div>
        <p className="hint">{quiet
          ? `🤫 Agora está no horário de silêncio (${tl.quietStart}–${tl.quietEnd}): lembrete só dentro do app.`
          : 'Fora do horário de silêncio.'} Aviso ao abrir o app sempre funciona; notificação com o
          app fechado depende da permissão do iPhone — não é garantido.</p>
        <button onClick={enableNotify}>🔔 Ligar notificações</button>
      </div>

      {/* 1. Feriados no app (também aparece no Meu Dia) */}
      <div className="card" id="tl-feriados">
        <h3>🗓️ Feriados {today.slice(0, 4)} — lembrete 📝📣</h3>
        {nextHolidays(today, 4).map((h) => (
          <p key={h.date} className="txrow">
            <span><b>{h.name}</b>{h.official ? '' : ' *'}<br />
              <small>{weekdayName(h.date)} · {fmtDate(h.date)}</small></span>
            <b>{h.inDays === 0 ? 'HOJE 🎉' : h.inDays === 1 ? 'amanhã' : `em ${h.inDays} dias`}</b>
          </p>
        ))}
        <details>
          <summary>Ver todos os feriados de {today.slice(0, 4)} e {Number(today.slice(0, 4)) + 1}</summary>
          {[Number(today.slice(0, 4)), Number(today.slice(0, 4)) + 1].map((year) => (
            <div key={year}><h4>{year}</h4>
              {holidaysKR(year).map((h) => (
                <p key={h.date} className="txrow"><span>{fmtDate(h.date)} ({weekdayName(h.date)})</span>
                  <span>{h.name}{h.official ? '' : ' *'}</span></p>
              ))}
            </div>
          ))}
        </details>
        <p className="hint">* Carnaval e Corpus Christi são ponto facultativo: confirmar na empresa.
          Lembrete 7 dias antes, 1 dia antes e na manhã do feriado, aqui e no ☀️ Meu Dia.</p>
      </div>

      {/* 2. Diária de Feriado Inteligente */}
      <div className="card">
        <h3>💰 Diária de Feriado Inteligente</h3>
        {pendentes.length === 0
          ? <p className="empty">Nenhum domingo/feriado esperando resposta. Quando chegar, eu pergunto: você trabalhou?</p>
          : pendentes.map((p) => (
            <div key={p.date} className="txrow">
              <span><b>{fmtDate(p.date)}</b> ({weekdayName(p.date)})<br /><small>{p.label}</small></span>
              <span className="row">
                <button className="primary" onClick={() => answerDiaria(p.date, p.label, p.kind, true)}>
                  ✅ Trabalhei (+{brl(goal)})</button>
                <button onClick={() => answerDiaria(p.date, p.label, p.kind, false)}>🌴 Folguei</button>
              </span>
            </div>
          ))}
        <p className="hint">A diária ({brl(goal)}, editável em Departamentos MASTER → Empresa) só soma
          com a sua confirmação — e entra uma única vez, sem duplicar.</p>
      </div>

      {/* 18. Ponte de Feriado Planejada */}
      <div className="card">
        <h3>🌉 Ponte de Feriado Planejada</h3>
        {bridge ? <>
          <p>Próxima emenda: <b>{bridge.holiday.name}</b> ({weekdayName(bridge.holiday.date)} {fmtDate(bridge.holiday.date)})
            {bridge.holiday.official ? '' : ' — ponto facultativo, confirmar na empresa'} ·
            folgar <b>{weekdayName(bridge.bridgeDay)} {fmtDate(bridge.bridgeDay)}</b> vira ponte.</p>
          <label>Orçamento da ponte (R$) — sem furar a reserva
            <input inputMode="decimal" defaultValue={moneyInput(tl.bridgeBudgetCents)} key={tl.bridgeBudgetCents}
              onBlur={(e) => setTl({ bridgeBudgetCents: parseMoney(e.target.value) })} placeholder="Ex.: 300,00" /></label>
          {tl.bridgeBudgetCents > 0 && <p>Guardando <b>{brl(Math.ceil(tl.bridgeBudgetCents / bridge.weeksLeft))}/semana</b>
            {' '}por {bridge.weeksLeft} semana(s), você chega lá sem mexer na reserva. 🐷</p>}
        </> : <p className="empty">Nenhuma ponte de feriado nos próximos meses.</p>}
      </div>

      {/* 3+4. Revisar Transações + Gasparzinho aprende */}
      <div className="card" id="tl-revisar">
        <h3>📥 Revisar Transações {queue.length ? `· ${queue.length} pendente(s)` : ''}</h3>
        {queue.length === 0
          ? <p className="empty">🎉 Nada sem categoria. O que entrar sem categoria aparece aqui para você confirmar ou corrigir.</p>
          : <>
            <button className="primary" onClick={() => confirmReview(queue.map((t) => t.id))}>✓ Confirmar todas</button>
            {queue.slice(0, 20).map((t) => {
              const suggested = suggestCategory(t.description, tl.learnedRules)
              return (
                <div key={t.id} className="txrow">
                  <span><b>{t.description}</b><br />
                    <small>{fmtDate(t.date)} · {t.type === 'receita' ? '+' : '−'}{brl(t.amountCents)} · sem categoria
                      {suggested ? ` · 👻 acho que é ${suggested}` : ''}</small></span>
                  <span className="row">
                    {suggested && <button className="primary" onClick={() => fixCategory(t, suggested)}>Usar {suggested}</button>}
                    <select defaultValue="" aria-label="Corrigir categoria"
                      onChange={(e) => { if (e.target.value) fixCategory(t, e.target.value) }}>
                      <option value="">Corrigir…</option>
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <button onClick={() => confirmReview([t.id])}>✓</button>
                  </span>
                </div>
              )
            })}
          </>}
        {tl.learnedRules.length > 0 && <>
          <h4>👻 Regras que o Gasparzinho aprendeu</h4>
          {tl.learnedRules.map((r) => (
            <p key={r.keyword} className="txrow"><span>“{r.keyword}” → <b>{r.category}</b></span>
              <button onClick={() => setTl({ learnedRules: tl.learnedRules.filter((x) => x.keyword !== r.keyword) })}>Apagar</button></p>
          ))}
        </>}
      </div>

      {/* 10. Áreas KR */}
      <div className="card">
        <h3>🗂️ Áreas KR — sem misturar</h3>
        <div className="chips">
          {(['Todas', ...AREAS] as const).map((a) => (
            <button key={a} className={area === a ? 'chip active' : 'chip'} onClick={() => setArea(a)}>{a}</button>
          ))}
        </div>
        {areas.filter((a) => area === 'Todas' || a.area === area).map((a) => (
          <p key={a.area} className="txrow"><span><b>{a.area}</b></span>
            <span><b className="green">+{brl(a.receitas)}</b> · <b className="red">−{brl(a.despesas)}</b> · {brl(a.saldo)}</span></p>
        ))}
        <p className="hint">Trabalho = salário/diárias · Achadinhos = comissões · Família = casa/apê/mercado · Pessoal = o resto.</p>
      </div>

      {/* 5. Onde Foi Seu Dinheiro */}
      <div className="card">
        <h3>🧭 Onde Foi Seu Dinheiro — {month.split('-').reverse().join('/')}</h3>
        {bars.length === 0 && <p className="empty">Nenhuma despesa neste mês ainda.</p>}
        {bars.map((b) => (
          <div key={b.category}>
            <p className="txrow"><span><b>{b.category}</b>
              {b.status === 'passou' && <small className="red"> · +{brl(b.overCents)} do limite</small>}
              {b.status === 'sem-meta' && <small> · sem meta definida</small>}</span>
              <b>{brl(b.cents)}{b.limitCents > 0 ? ` de ${brl(b.limitCents)}` : ''}</b></p>
            <div className="bar"><span style={{ width: `${Math.min(100, b.pct)}%`,
              background: b.status === 'passou' ? '#ef4444' : b.status === 'perto' ? '#f59e0b' : undefined }} /></div>
            <label><small>Limite de {b.category} (R$)</small>
              <input inputMode="decimal" defaultValue={moneyInput(b.limitCents)} key={`${b.category}-${b.limitCents}`}
                onBlur={(e) => setTl({ categoryLimits: { ...tl.categoryLimits, [b.category]: parseMoney(e.target.value) } })}
                placeholder="Sem meta" /></label>
          </div>
        ))}
      </div>

      {/* 8. Meta do Mês em Anel */}
      <div className="card">
        <h3>🎯 Meta do Mês em Anel</h3>
        <div className="row">
          <svg width="110" height="110" viewBox="0 0 110 110" aria-label={`Meta do mês ${goalInfo.pct}%`}>
            <circle cx="55" cy="55" r={ringR} fill="none" stroke="rgba(127,127,127,.25)" strokeWidth="10" />
            <circle cx="55" cy="55" r={ringR} fill="none" strokeWidth="10" strokeLinecap="round"
              stroke={goalInfo.pct >= 100 ? '#ef4444' : goalInfo.pct >= 80 ? '#f59e0b' : '#22c55e'}
              strokeDasharray={ringC} strokeDashoffset={ringC * (1 - ringPct / 100)}
              transform="rotate(-90 55 55)" />
            <text x="55" y="60" textAnchor="middle" fontSize="20" fontWeight="800" fill="currentColor">
              {tl.monthGoalCents > 0 ? `${goalInfo.pct}%` : '—'}</text>
          </svg>
          <div>
            <p>Gasto do mês: <b>{brl(goalInfo.spentCents)}</b></p>
            {tl.monthGoalCents > 0
              ? goalInfo.overCents > 0
                ? <p className="red">Ultrapassou em <b>{brl(goalInfo.overCents)}</b></p>
                : <p className="green">Ainda cabem <b>{brl(goalInfo.leftCents)}</b> na meta</p>
              : <p className="hint">Defina a meta para o anel funcionar.</p>}
            <label>Meta do mês (R$)<input inputMode="decimal" defaultValue={moneyInput(tl.monthGoalCents)}
              key={tl.monthGoalCents} onBlur={(e) => setTl({ monthGoalCents: parseMoney(e.target.value) })}
              placeholder="Ex.: 2.000,00" /></label>
          </div>
        </div>
      </div>

      {/* 6. Mapa de Calor KR 2.0 */}
      <div className="card">
        <h3>🔥 Mapa de Calor — gasto por dia</h3>
        <label>Mês<input type="month" value={heatMonth} onChange={(e) => { setHeatMonth(e.target.value || month); setHeatDay(null) }} /></label>
        <div className="heatmap-grid" role="grid" aria-label="Calendário do mapa de calor">
          {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <small key={i} className="heatmap-weekday"><b>{d}</b></small>)}
          {Array.from({ length: heat.firstWeekday }).map((_, i) => <span key={`v${i}`} className="heatmap-blank" />)}
          {heat.days.map((d) => (
            <button key={d.date} type="button" className="heatmap-day" onClick={() => setHeatDay(d.date)}
              aria-label={`Dia ${d.day}: ${brl(d.cents)}`}
              style={{ border: heatDay === d.date ? '2px solid #fff' : '2px solid transparent',
                color: d.level >= 3 ? '#111' : 'inherit',
                background: ['rgba(127,127,127,.15)', '#92400e', '#d97706', '#f97316', '#ec4899'][d.level] }}>
              <b>{d.day}</b>{d.cents > 0 && <small>{Math.round(d.cents / 100).toLocaleString('pt-BR')}</small>}
            </button>
          ))}
        </div>
        <p><small>menos 🟤🟠🟧🩷 mais</small></p>
        {heatDay && <p>📅 {fmtDate(heatDay)}: <b>{brl(heat.days.find((d) => d.date === heatDay)?.cents || 0)}</b> em despesas</p>}
        <p>Total do mês <b>{brl(heat.totalCents)}</b>
          {heat.maxDay && <> · maior dia <b>{heat.maxDay.day}</b> ({brl(heat.maxDay.cents)})</>}
          {' '}· média <b>{brl(heat.avgCents)}</b> por dia com gasto</p>
      </div>

      {/* 7. Fim de Semana Mais Caro? */}
      <div className="card">
        <h3>🍻 Fim de Semana Mais Caro?</h3>
        <p className="txrow"><span>Dia de semana (média)</span><b>{brl(weekend.weekdayAvg)}</b></p>
        <p className="txrow"><span>Sábado/domingo (média)</span><b>{brl(weekend.weekendAvg)}</b></p>
        {weekend.ratio > 0 && <p>{weekend.ratio > 1
          ? <>⚠️ Seu fim de semana sai <b>{String(weekend.ratio).replace('.', ',')}x</b> mais caro por dia.</>
          : <>✅ Fim de semana controlado: {String(weekend.ratio).replace('.', ',')}x o dia de semana.</>}</p>}
        {isFriday && weekend.ratio > 1 && <p className="orange">📣 Hoje é sexta: olho no gasto do fim de semana!</p>}
      </div>

      {/* 9. Mês Anterior x Agora */}
      <div className="card">
        <h3>↕️ Mês Anterior x Agora</h3>
        {compare.length === 0 && <p className="empty">Sem despesas para comparar ainda.</p>}
        {compare.slice(0, 10).map((c) => (
          <p key={c.category} className="txrow"><span><b>{c.category}</b><br />
            <small>mês passado {brl(c.prevCents)}</small></span>
            <span>{brl(c.cents)}{' '}
              {c.deltaPct !== null && <b className={c.deltaCents > 0 ? 'red' : 'green'}>
                {c.deltaCents > 0 ? '▲' : '▼'} {Math.abs(c.deltaPct)}%</b>}</span></p>
        ))}
      </div>

      {/* 16. Esforço Diário: Hábitos + Dinheiro */}
      <div className="card">
        <h3>🔥 Esforço Diário — Hábitos + Dinheiro</h3>
        <strong className="big-num">{effortPct}%</strong>
        <div className="bar"><span style={{ width: `${effortPct}%` }} /></div>
        <p>Hábitos de hoje: <b>{habitsDone}/{HABITS.length}</b> (☀️ Meu Dia) ·
          gasto de hoje <b>{brl(spentToday)}</b>
          {dailyGoal > 0 ? <> de {brl(dailyGoal)}/dia da meta {moneyOk ? '✅' : '⚠️ passou'}</> : ' (defina a meta do mês)'}</p>
        <p className="hint">Descanso também conta: dia de folga não zera seu esforço. 💪</p>
      </div>

      {/* 15. Lançar por Áudio, Foto ou @KR */}
      <div className="card">
        <h3>🎙️ Lançar por Áudio, Foto ou @KR</h3>
        <div className="row">
          <input value={quickText} onChange={(e) => setQuickText(e.target.value)}
            placeholder="@KR gasolina 40 · gastei 23,50 no Uber" />
          <button onClick={speakQuick}>🎙️ Falar</button>
        </div>
        {quickParsed && quickCategory && (
          <p>👻 Montei: <b>{quickParsed.description}</b> · {brl(quickParsed.amountCents)} · {quickCategory}
            {' '}<button className="primary" onClick={saveQuick}>Confirmar e salvar</button></p>
        )}
        <p className="hint">Foto de comprovante: Departamentos MASTER → 📷 Scanner (lê e você revisa antes).
          Nada salva sem você confirmar valor e categoria.</p>
      </div>

      {/* 14. Importar Extrato sem Senha */}
      <div className="card">
        <h3>🏦 Importar Extrato sem Senha</h3>
        <p>Exporte o extrato no app do seu banco em <b>OFX</b> ou <b>CSV</b> e traga aqui.
          Eu <b>nunca</b> peço senha do banco. Open Finance só pelo canal oficial do banco.</p>
        <input ref={fileRef} type="file" accept=".ofx,.csv,.txt" hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void onImportFile(f); e.target.value = '' }} />
        <button className="primary" onClick={() => fileRef.current?.click()}>📥 Escolher arquivo OFX/CSV</button>
        {importQueue.length > 0 && <>
          <h4>Revisar antes de salvar ({importQueue.length})</h4>
          {importQueue.slice(0, 15).map((t) => (
            <p key={t.id} className="txrow"><span>{t.description}<br /><small>{fmtDate(t.date)} · {t.category}</small></span>
              <b>{t.type === 'receita' ? '+' : '−'}{brl(t.amountCents)}</b></p>
          ))}
          <div className="row">
            <button className="primary" onClick={confirmImport}>✅ Confirmar importação</button>
            <button onClick={() => setImportQueue([])}>Cancelar</button>
          </div>
        </>}
      </div>

      {/* 12. Faturas num Lugar Só */}
      <div className="card" id="tl-faturas">
        <h3>💳 Faturas num Lugar Só</h3>
        {invoices.map((i) => (
          <p key={i.category} className="txrow"><span><b>{i.category}</b><br />
            <small>{i.count} lançamento(s) a pagar · vence {fmtDate(i.due)}</small></span>
            <b className={i.inDays <= 3 ? 'red' : ''}>{brl(i.cents)}{i.inDays <= 3 ? ' ⚠️' : ''}</b></p>
        ))}
        {cardAlerts(tl.cards, today).map(({ card, due, closing, inDays }) => (
          <p key={card.id} className="txrow"><span><b>{card.name}</b><br />
            <small>fecha {fmtDate(closing)} · vence {fmtDate(due)}{card.limitCents > 0 ? ` · limite ${brl(card.limitCents)}` : ''}</small></span>
            <span>{inDays <= 3 ? <b className="red">vence em {inDays} dia(s) ⚠️</b> : `em ${inDays} dias`}{' '}
              <button onClick={() => setTl({ cards: tl.cards.filter((c) => c.id !== card.id) })}>Apagar</button></span></p>
        ))}
        {invoices.length === 0 && tl.cards.length === 0 &&
          <p className="empty">Nenhuma fatura aberta. Cadastre seus cartões abaixo para alerta 3 dias antes.</p>}
        <FaturasPrevisao entries={tl.invoiceForecast} limits={tl.invoiceLimits} notify={notify}
          onChange={(invoiceForecast, invoiceLimits) => setTl({ invoiceForecast, invoiceLimits })} />
        <div className="grid2">
          <label>Cartão<input value={cardName} onChange={(e) => setCardName(e.target.value)} placeholder="Caixa Visa" /></label>
          <label>Limite (R$)<input inputMode="decimal" value={cardLimit} onChange={(e) => setCardLimit(e.target.value)} placeholder="Opcional" /></label>
          <label>Fecha dia<input inputMode="numeric" value={cardClose} onChange={(e) => setCardClose(e.target.value)} placeholder="10" /></label>
          <label>Vence dia<input inputMode="numeric" value={cardDue} onChange={(e) => setCardDue(e.target.value)} placeholder="17" /></label>
        </div>
        <button className="primary" onClick={() => {
          const closingDay = parseInt(cardClose) || 0, dueDay = parseInt(cardDue) || 0
          if (!cardName.trim() || closingDay < 1 || closingDay > 31 || dueDay < 1 || dueDay > 31) {
            notify('Preencha nome, dia de fechamento e dia de vencimento (1 a 31).'); return
          }
          setTl({ cards: [...tl.cards, { id: uid(), name: cardName.trim(), closingDay, dueDay, limitCents: parseMoney(cardLimit) }] })
          setCardName(''); setCardClose(''); setCardDue(''); setCardLimit('')
          notify('💳 Cartão cadastrado! Alerta 3 dias antes do vencimento.')
        }}>Adicionar cartão</button>
      </div>

      {/* 11b. Assinaturas */}
      <div className="card" id="tl-assinaturas">
        <h3>🔁 Assinaturas</h3>
        {subs.length === 0
          ? <p className="empty">Nenhuma assinatura detectada ainda (Netflix, Claro, fibra… aparecem aqui).</p>
          : subs.map((s) => (
            <p key={s.name} className="txrow"><span><b>{s.name}</b><br /><small>{s.months} mês(es) cobrado</small></span>
              <b>{brl(s.cents)}/mês</b></p>
          ))}
        {subs.length > 0 && <p>Total em assinaturas: <b>{brl(subs.reduce((a, s) => a + s.cents, 0))}/mês</b></p>}
      </div>

      {/* 13. Relatório em 1 Toque */}
      <div className="card" id="tl-relatorio">
        <h3>📊 Relatório em 1 Toque</h3>
        <pre style={{ whiteSpace: 'pre-wrap' }}>{monthReportText(data.txs, month, tl.reportHideBalance)}</pre>
        <label className="row"><input type="checkbox" checked={tl.reportHideBalance}
          onChange={(e) => setTl({ reportHideBalance: e.target.checked })} /> Não mostrar saldo no relatório</label>
        <div className="row">
          <button className="primary" onClick={shareReport}>📤 Compartilhar resumo</button>
          <button onClick={() => download(`financekr-${month}.csv`,
            txsToCsv(data.txs.filter((t) => monthKey(t.date) === month)))}>⬇️ Baixar CSV do mês</button>
        </div>
        <p className="hint">CSV abre no Excel/Google Planilhas. PDF: compartilhe o resumo e salve como PDF no aparelho.</p>
      </div>

      {/* 17. Compromissos x Patrimônio */}
      <div className="card">
        <h3>⚖️ Compromissos x Patrimônio</h3>
        <div className="grid2">
          <div>
            <h4>📉 O que devo</h4>
            <p className="txrow"><span>Contas a pagar</span><b>{brl(patrimonio.aPagar)}</b></p>
            <p className="txrow"><span>Financiamento apê</span><b>{brl(patrimonio.financingCents)}</b></p>
            <p className="txrow"><span>Consórcio (estimativa)</span><b>{brl(patrimonio.consorcioCents)}</b></p>
            <p><b>Total: {brl(patrimonio.compromissos)}</b></p>
          </div>
          <div>
            <h4>📈 O que já tenho</h4>
            <p className="txrow"><span>Contas/bancos</span><b>{brl(patrimonio.accountsCents)}</b></p>
            <p className="txrow"><span>Caixinhas/reserva</span><b>{brl(patrimonio.potsCents)}</b></p>
            <p className="txrow"><span>Investimentos</span><b>{brl(patrimonio.assetsCents)}</b></p>
            <p><b>Total: {brl(patrimonio.patrimonio)}</b></p>
          </div>
        </div>
        <p className="hint">Valores dos seus cadastros reais (Carteira, Caixinhas, Apartamento, Consórcio).
          Consórcio é estimativa parcela × meses restantes; confira no contrato.</p>
      </div>
    </section>
  )
}
