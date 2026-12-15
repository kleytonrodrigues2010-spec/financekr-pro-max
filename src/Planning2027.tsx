import { useMemo, useRef, useState } from 'react'
import {
  applyTxToAccounts, brl, parseMoney, playSound, todayISO, totalBalance, uid,
  type AppData, type Tx,
} from './lib'
import {
  KIND_LABEL, MONTHS_2027, STATUS_LABEL, dailyGoal, debtsOf, dueDateFor, entryStatus,
  expectedIncomeCents, findDuplicate, generateEntries, incomeOutlook, monthLabel, monthSummary, planningCsv,
  type PlanEntry, type PlanItem, type PlanKind, type Planning2027 as Planning,
} from './planning2027'
import { WaveChart, DonutChart, FlowBars } from './Charts'
import { deliverySummary, type MasterData } from './master'
import { scanImage, shrinkImage, type ScannedItem } from './ocr'

interface Props {
  data: AppData; setData: (d: AppData) => void
  master: MasterData
  planning: Planning; setPlanning: (p: Planning) => void
  sound: boolean; notify: (m: string) => void
}

const download = (name: string, content: string, type: string) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type }))
  a.download = name; a.click(); URL.revokeObjectURL(a.href)
}

export default function Planning2027({ data, setData, master, planning, setPlanning, sound, notify }: Props) {
  const today = todayISO()
  const [month, setMonth] = useState(today.startsWith('2027') ? today.slice(0, 7) : '2027-01')
  const [section, setSection] = useState<'painel' | 'contas' | 'calendario' | 'meta' | 'scanner'>('painel')
  const [compact, setCompact] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [editing, setEditing] = useState<PlanEntry | null>(null)
  const [editValue, setEditValue] = useState('')
  const [editScope, setEditScope] = useState<'mes' | 'futuros'>('mes')
  const [newName, setNewName] = useState(''); const [newValue, setNewValue] = useState('')
  const [newDay, setNewDay] = useState('10'); const [newKind, setNewKind] = useState<PlanKind>('avulsa')
  const [scanItems, setScanItems] = useState<ScannedItem[]>([])
  const [scanMsg, setScanMsg] = useState(''); const [scanBusy, setScanBusy] = useState(false)
  const [scanImg, setScanImg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const importRef = useRef<HTMLInputElement>(null)

  const entries = planning.entries
  const monthEntries = useMemo(() => entries.filter((e) => e.month === month && !e.deleted), [entries, month])
  const summary = useMemo(() => monthSummary(entries, month, today), [entries, month, today])
  const debts = useMemo(() => debtsOf(planning), [planning])
  const quitadas = new Set(debts.filter((d) => d.quitada).map((d) => d.itemId))

  const recebidoMes = data.txs.filter((t) => t.type === 'receita' && t.date.startsWith(month)).reduce((s, t) => s + t.amountCents, 0)
  const previstoMes = expectedIncomeCents(planning, month)
  const outlook = incomeOutlook(previstoMes, recebidoMes, summary.total)
  const receitasMes = Math.max(previstoMes, recebidoMes)
  const incomeDetail = planning.incomeDetailByMonth?.[month] || { salarioCents: planning.incomeByMonth[month] || 0, diariasCents: 0, extrasCents: 0 }
  const setIncomeDetail = (patch: Partial<typeof incomeDetail>) => {
    const next = { ...incomeDetail, ...patch }
    save({ ...planning, incomeDetailByMonth: { ...(planning.incomeDetailByMonth || {}), [month]: next },
      incomeByMonth: { ...planning.incomeByMonth, [month]: next.salarioCents + next.diariasCents + next.extrasCents } })
  }
  const moneyInput = (cents: number) => cents ? (cents / 100).toFixed(2).replace('.', ',') : ''
  const saldoContas = totalBalance(data.accounts)
  const reservasPots = data.pots.reduce((s, p) => s + p.savedCents, 0)
  const reservasAno = entries.filter((e) => e.kind === 'reserva' && e.paid && !e.deleted).reduce((s, e) => s + e.amountCents, 0)
  const dividasSaldo = debts.reduce((s, d) => s + d.remainingCents, 0)
  const pctRenda = outlook.committedPct
  const pctPago = summary.total > 0 ? Math.round((summary.paid / summary.total) * 100) : 0
  const deliveryNet = deliverySummary(master.deliveryRuns.filter((r) => r.date.startsWith(month)), master.deliveryCostPerKmCents).totals.net
  const sim = planning.sim
  const goal = dailyGoal(summary.total, sim.fixedIncomeCents, sim.extraIncomeCents, sim.collectedCents + Math.max(0, deliveryNet), sim.workDays)
  const prevMonth = MONTHS_2027[MONTHS_2027.indexOf(month) - 1]
  const prevSummary = prevMonth ? monthSummary(entries, prevMonth, today) : null
  const proximos = entries.filter((e) => !e.deleted && !e.paid && e.dueDate >= today).slice(0, 5)

  const log = (p: Planning, msg: string): Planning => ({ ...p, history: [`${today} · ${msg}`, ...p.history].slice(0, 80) })
  const save = (p: Planning, msg?: string) => setPlanning(msg ? log(p, msg) : p)
  const beep = (kind: Parameters<typeof playSound>[0]) => { if (sound && planning.soundOn) playSound(kind) }

  /** Pagar: gera 1 lançamento vinculado (fatura não duplica consumo; reserva vai p/ caixinha). */
  const pay = (e: PlanEntry) => {
    if (e.paid) return
    const accountId = e.accountId || data.accounts[0]?.id
    let tx: Tx
    if (e.kind === 'reserva') {
      tx = { id: uid(), type: 'transferencia', description: `Reserva Caixinha do Kreito — ${e.name}`, category: 'Investimentos', amountCents: e.amountCents, date: today, paid: true, accountId, createdAt: new Date().toISOString() }
      const pots = [...data.pots]
      const idx = pots.findIndex((p) => p.name.toLowerCase().includes(e.name.split(' ')[0].toLowerCase()))
      if (idx >= 0) pots[idx] = { ...pots[idx], savedCents: pots[idx].savedCents + e.amountCents }
      else pots.push({ id: uid(), name: e.name, emoji: '😎', goalCents: 0, savedCents: e.amountCents })
      setData({ ...data, pots, accounts: applyTxToAccounts(data.accounts, tx, 1), txs: [tx, ...data.txs] })
    } else {
      tx = { id: uid(), type: 'despesa', description: e.kind === 'fatura' ? `Pagamento da fatura — ${e.name} (sem duplicar compras)` : `${e.name} · Planejamento 2027`, category: e.category, amountCents: e.amountCents, date: today, dueDate: e.dueDate, paid: true, accountId, createdAt: new Date().toISOString() }
      setData({ ...data, accounts: applyTxToAccounts(data.accounts, tx, 1), txs: [tx, ...data.txs] })
    }
    save({ ...planning, entries: entries.map((x) => x.id === e.id ? { ...x, paid: true, paidDate: today, needsConfirm: false, txId: tx.id } : x) },
      `Pago: ${e.name} ${brl(e.amountCents)} (${monthLabel(e.month)})`)
    beep(e.kind === 'reserva' ? 'aporte' : e.kind === 'fatura' ? 'credito' : 'conta-paga'); notify(`🟢 Pago: ${e.name} · ${brl(e.amountCents)}`)
  }

  /** Desfazer pagamento: remove o lançamento vinculado e reverte conta/caixinha. */
  const unpay = (e: PlanEntry) => {
    const tx = data.txs.find((t) => t.id === e.txId)
    let next = data
    if (tx) {
      next = { ...data, accounts: applyTxToAccounts(data.accounts, tx, -1), txs: data.txs.filter((t) => t.id !== tx.id) }
      if (e.kind === 'reserva') {
        next = { ...next, pots: next.pots.map((p) => p.name.toLowerCase().includes(e.name.split(' ')[0].toLowerCase())
          ? { ...p, savedCents: Math.max(0, p.savedCents - e.amountCents) } : p) }
      }
      setData(next)
    }
    save({ ...planning, entries: entries.map((x) => x.id === e.id ? { ...x, paid: false, paidDate: undefined, txId: undefined } : x) },
      `Pagamento desfeito: ${e.name}`)
    notify(`↩️ Pagamento desfeito: ${e.name}`)
  }

  const applyEdit = () => {
    if (!editing) return
    const cents = parseMoney(editValue)
    if (cents <= 0) { notify('Confira o valor.'); return }
    let items = planning.items
    let nextEntries = entries.map((x) => x.id === editing.id ? { ...x, amountCents: cents, needsConfirm: false } : x)
    if (editScope === 'futuros') {
      items = items.map((i) => i.id === editing.itemId ? { ...i, amountCents: cents } : i)
      nextEntries = nextEntries.map((x) => x.itemId === editing.itemId && x.month > editing.month && !x.paid
        ? { ...x, amountCents: cents } : x)
    }
    save({ ...planning, items, entries: nextEntries },
      `Valor editado: ${editing.name} → ${brl(cents)} (${editScope === 'mes' ? 'só este mês' : 'este e próximos meses'})`)
    setEditing(null); notify(`✏️ ${editing.name} agora é ${brl(cents)}`)
  }

  const removeEntry = (e: PlanEntry) => {
    if (!window.confirm(`Excluir "${e.name}" de ${monthLabel(e.month)}? Dá para restaurar pelo backup.`)) return
    save({ ...planning, entries: entries.map((x) => x.id === e.id ? { ...x, deleted: true } : x) }, `Excluído: ${e.name} (${monthLabel(e.month)})`)
  }

  const addManual = () => {
    const cents = parseMoney(newValue)
    if (!newName.trim() || cents <= 0) { notify('Preencha nome e valor.'); return }
    const dup = findDuplicate(entries, newName, cents, month)
    if (dup && !window.confirm(`⚠️ Já existe "${dup.name}" de ${brl(dup.amountCents)} em ${monthLabel(month)}. Adicionar mesmo assim?`)) return
    const day = Math.min(31, Math.max(1, Number(newDay) || 10))
    const itemId = `p27-manual-${uid()}`
    const newItem: PlanItem = { id: itemId, name: newName.trim(), category: 'Outros', kind: newKind, amountCents: cents, dueDay: day, startMonth: month, endMonth: newKind === 'avulsa' ? month : undefined }
    const items = [...planning.items, newItem]
    save({ ...planning, items, entries: generateEntries(items, entries) }, `Adicionado: ${newItem.name} ${brl(cents)}`)
    setNewName(''); setNewValue(''); beep('despesa'); notify(`✅ ${newItem.name} adicionado em ${monthLabel(month)}`)
  }

  const onScanFile = (f: File) => {
    if (f.type === 'application/pdf') { setScanMsg('📄 PDF recebido. Por enquanto eu não leio PDF direto — use o formulário manual abaixo. 👻'); return }
    const r = new FileReader()
    r.onload = async () => {
      const url = String(r.result); setScanImg(url); setScanBusy(true); setScanItems([])
      setScanMsg('🔎 Lendo sua foto, um instante…')
      const res = await scanImage(url)
      setScanBusy(false); setScanMsg(res.message); setScanItems(res.items)
    }
    r.readAsDataURL(f)
  }

  const saveScanned = async () => {
    const attachment = scanImg ? await shrinkImage(scanImg) : ''
    let items = planning.items; let next = entries; let added = 0; let skipped = 0
    for (const it of scanItems) {
      const m = it.dateISO ? it.dateISO.slice(0, 7) : month
      const targetMonth = MONTHS_2027.includes(m) ? m : month
      if (findDuplicate(next, it.name, it.amountCents, targetMonth)) { skipped++; continue }
      const itemId = `p27-scan-${uid()}`
      const newItem: PlanItem = { id: itemId, name: it.name, category: it.category, kind: 'avulsa', amountCents: it.amountCents, dueDay: it.dueDay || 10, startMonth: targetMonth, endMonth: targetMonth }
      items = [...items, newItem]
      next = generateEntries(items, next).map((e) => e.itemId === itemId && attachment ? { ...e, attachment } : e)
      added++
    }
    save({ ...planning, items, entries: next }, `Scanner: ${added} item(ns) do caderno/foto salvos, ${skipped} duplicidade(s) ignoradas`)
    setScanItems([]); setScanImg('')
    notify(added ? `✅ ${added} item(ns) salvos após revisão${skipped ? ` · ${skipped} duplicado(s) ignorado(s)` : ''}` : 'Nada novo para salvar — itens já existiam.')
  }

  const exportPdf = () => {
    const rows = monthEntries.map((e) => `<tr><td>${e.dueDate.split('-').reverse().join('/')}</td><td>${e.name}</td><td>${e.category}</td><td>${KIND_LABEL[e.kind]}</td><td style="text-align:right">${brl(e.amountCents)}</td><td>${STATUS_LABEL[entryStatus(e, today, quitadas.has(e.itemId))]}</td></tr>`).join('')
    const w = window.open('', '_blank')
    if (!w) { notify('Permita pop-up para gerar o PDF.'); return }
    w.document.write(`<html><head><title>FinanceKR PRO — Planejamento ${monthLabel(month)}</title><style>body{font-family:sans-serif;padding:24px}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ccc;padding:6px;text-align:left}</style></head><body>
      <h1>👑 FinanceKR PRO — Financial Planning 2027</h1><h2>Gestão de Despesas · ${monthLabel(month)}</h2>
      <p>Total: <b>${brl(summary.total)}</b> · Pago: ${brl(summary.paid)} · Pendente: ${brl(summary.pending)} · Reservas: ${brl(summary.reserves)}</p>
      <table><tr><th>Vencimento</th><th>Descrição</th><th>Categoria</th><th>Tipo</th><th>Valor</th><th>Status</th></tr>${rows}</table>
      <p>Proprietário: Kleyton Rodrigues · Assistente: Gasparzinho 👻 · De moeda em moeda, construindo patrimônio.</p>
      <script>window.print()</script></body></html>`)
    w.document.close()
  }

  const importJson = async (f: File) => {
    try {
      const parsed = JSON.parse(await f.text()) as { planning2027?: Planning } & Partial<Planning>
      const p = parsed.planning2027 || (parsed.items ? parsed as Planning : null)
      if (!p) { notify('Arquivo sem dados do Planejamento 2027.'); return }
      save({ ...planning, ...p, entries: generateEntries(p.items || [], p.entries || []) }, 'Backup do Planejamento 2027 restaurado')
      notify('✅ Planejamento 2027 restaurado do backup!')
    } catch { notify('Não consegui ler esse arquivo de backup.') }
  }

  const filtered = monthEntries.filter((e) => {
    const q = search.toLowerCase()
    const matchQ = !q || e.name.toLowerCase().includes(q) || e.category.toLowerCase().includes(q) || (e.bank || '').toLowerCase().includes(q) || e.dueDate.includes(q)
    const matchS = !statusFilter || entryStatus(e, today, quitadas.has(e.itemId)) === statusFilter
    return matchQ && matchS
  })

  const catItems = Object.entries(monthEntries.reduce<Record<string, number>>((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amountCents; return acc
  }, {})).map(([label, cents]) => ({ label, cents })).sort((a, b) => b.cents - a.cents).slice(0, 8)
  const annual = MONTHS_2027.map((m) => ({ label: monthLabel(m).slice(0, 3), cents: monthSummary(entries, m, today).total }))
  const flow = MONTHS_2027.slice(0, 6).map((m) => ({
    label: monthLabel(m).slice(0, 3),
    receitas: data.txs.filter((t) => t.type === 'receita' && t.date.startsWith(m)).reduce((s, t) => s + t.amountCents, 0) + expectedIncomeCents(planning, m),
    despesas: monthSummary(entries, m, today).total,
  }))

  const alerts: string[] = []
  const soon = entries.filter((e) => !e.deleted && !e.paid && e.dueDate >= today &&
    e.dueDate <= new Date(Date.now() + planning.reminders.daysBefore * 86400000).toISOString().slice(0, 10))
  if (soon.length) alerts.push(`⏰ ${soon.length} conta(s) vencendo em até ${planning.reminders.daysBefore} dias: ${soon.map((e) => `${e.name} (${brl(e.amountCents)})`).join(', ')}.`)
  if (summary.pending > 0) alerts.push(`🎯 Para fechar ${monthLabel(month)} faltam ${brl(summary.pending)} — meta diária de ${brl(goal.perDayCents)} em ${sim.workDays} dias.`)
  debts.filter((d) => !d.quitada && d.remainingInstallments <= 3).forEach((d) =>
    alerts.push(`🏁 ${d.name} quita em ${monthLabel(d.lastMonth)} — faltam ${d.remainingInstallments} parcela(s), ${brl(d.remainingCents)}.`))
  if (prevSummary && summary.total !== prevSummary.total)
    alerts.push(`📊 ${monthLabel(month)} está ${brl(Math.abs(summary.total - prevSummary.total))} ${summary.total > prevSummary.total ? 'acima' : 'abaixo'} de ${monthLabel(prevMonth!)} (parcelas que acabam aliviam o mês).`)
  if (reservasAno > 0) alerts.push(`😎 Caixinhas do Kreito: ${brl(reservasAno)} já guardados em 2027 (Dim-Dim + Desafio 52 semanas).`)
  if (summary.awaiting > 0) alerts.push(`🟣 ${brl(summary.awaiting)} aguardando confirmação de valor (variáveis/editáveis) — toque em ✏️ para confirmar.`)

  const entryRow = (e: PlanEntry) => {
    const st = entryStatus(e, today, quitadas.has(e.itemId))
    return (
      <div key={e.id} className="txrow" style={{ padding: compact ? '4px 0' : '8px 0', borderBottom: '1px solid color-mix(in srgb, var(--accent) 18%, transparent)' }}>
        <div>
          <strong>{e.name}</strong>{e.installmentIndex ? <small> · parcela {e.installmentIndex}/{e.installmentsTotal}</small> : null}
          <br /><small>{e.dueDate.split('-').reverse().join('/')} · {e.category} · {KIND_LABEL[e.kind]}{e.bank ? ` · 🏦 ${e.bank}` : ''} · {STATUS_LABEL[st]}</small>
          {e.attachment && <><br /><img src={e.attachment} alt={`Foto anexada: ${e.name}`} style={{ maxWidth: 140, borderRadius: 10, marginTop: 6 }} /></>}
        </div>
        <div style={{ textAlign: 'right' }}>
          <b>{brl(e.amountCents)}</b>
          <div className="row" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
            {!e.paid
              ? <button className="primary" onClick={() => pay(e)}>Pagar ✅</button>
              : <button onClick={() => unpay(e)}>↩️ Desfazer</button>}
            <button aria-label={`Editar ${e.name}`} onClick={() => { setEditing(e); setEditValue((e.amountCents / 100).toFixed(2).replace('.', ',')); setEditScope('mes') }}>✏️</button>
            {!e.paid && <button aria-label={`Agendar ${e.name}`} onClick={() => save({ ...planning, entries: entries.map((x) => x.id === e.id ? { ...x, scheduled: !x.scheduled } : x) })}>🔵</button>}
            <button aria-label={`Excluir ${e.name}`} onClick={() => removeEntry(e)}>🗑️</button>
          </div>
          <select aria-label={`Conta para pagar ${e.name}`} value={e.accountId || ''} style={{ marginTop: 6 }}
            onChange={(ev) => save({ ...planning, entries: entries.map((x) => x.id === e.id ? { ...x, accountId: ev.target.value || undefined } : x) })}>
            <option value="">Conta: padrão</option>
            {data.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
      </div>
    )
  }

  return (
    <div className="planning2027">
      <div className="card plan-head">
        <h2>📅 Planejamento 2027</h2>
        <p className="hint">Suas contas mês a mês, sem complicação 👻. Tudo salva automático neste aparelho e entra no backup.</p>
        <div className="row">
          <button aria-label="Mês anterior" disabled={month === '2027-01'} onClick={() => setMonth(MONTHS_2027[MONTHS_2027.indexOf(month) - 1])}>◀</button>
          <strong style={{ textTransform: 'capitalize' }}>{monthLabel(month)}</strong>
          <button aria-label="Próximo mês" disabled={month === '2027-12'} onClick={() => setMonth(MONTHS_2027[MONTHS_2027.indexOf(month) + 1])}>▶</button>
          <select aria-label="Ir para o mês" value={month} onChange={(e) => setMonth(e.target.value)} style={{ width: 'auto' }}>
            {MONTHS_2027.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
          </select>
          <button onClick={() => setCompact(!compact)}>{compact ? 'Expandir' : 'Compacto'}</button>
        </div>
        <div className="segmented">
          {([['painel', '📊 Painel'], ['contas', '🧾 Contas'], ['calendario', '🗓️ Calendário'], ['meta', '🎯 Meta diária'], ['scanner', '📷 Scanner']] as const).map(([s, label]) => (
            <button key={s} className={section === s ? 'primary' : ''} onClick={() => setSection(s)}>{label}</button>
          ))}
        </div>
      </div>

      {section === 'painel' && (<>
        <div className="card plan-income">
          <h3>💰 Quanto você acha que vai entrar em {monthLabel(month)}?</h3>
          <p className="hint">É só uma previsão para planejar — você pode mudar quando quiser. Não precisa ser exato.</p>
          <div className="plan-income-grid" key={month}>
            <label>🏢 Salário / empresa (R$)<input inputMode="decimal" placeholder="Ex.: 3.200,00"
              defaultValue={moneyInput(incomeDetail.salarioCents)}
              onBlur={(e) => setIncomeDetail({ salarioCents: parseMoney(e.target.value) })} /></label>
            <label>📆 Diárias domingo/feriado (R$)<input inputMode="decimal" placeholder="Ex.: 540,00"
              defaultValue={moneyInput(incomeDetail.diariasCents)}
              onBlur={(e) => setIncomeDetail({ diariasCents: parseMoney(e.target.value) })} /></label>
            <label>✨ Extras / comissões (R$)<input inputMode="decimal" placeholder="Ex.: 200,00"
              defaultValue={moneyInput(incomeDetail.extrasCents)}
              onBlur={(e) => setIncomeDetail({ extrasCents: parseMoney(e.target.value) })} /></label>
          </div>
          {outlook.hasForecast ? (
            <p className="plan-income-total">Previsão do mês: <b>{brl(previstoMes)}</b>
              {recebidoMes > 0 && <> · já entrou {brl(recebidoMes)}{outlook.stillToReceiveCents > 0 && <> · faltam entrar {brl(outlook.stillToReceiveCents)}</>}</>}
              <br /><small>{outlook.leftoverCents >= 0
                ? `✅ Pagando tudo, ainda sobram ${brl(outlook.leftoverCents)}.`
                : `⚠️ Faltam ${brl(-outlook.leftoverCents)} para fechar o mês — a meta diária abaixo ajuda.`}</small></p>
          ) : (
            <p className="plan-income-total">👆 Preencha a previsão acima para ver se o mês fecha. Sem preencher, o app não inventa valor.</p>
          )}
        </div>

        <div className="card">
          <h3>Resumo de {monthLabel(month)}</h3>
          <div className="bar plan-progress"><span style={{ width: `${pctPago}%` }} /></div>
          <p className="hint">{pctPago}% das contas do mês já pagas · {summary.count} contas no total</p>
          <div className="plan-stats">
            <div className="plan-stat destaque"><span>🧾 Contas do mês</span><b>{brl(summary.total)}</b><small>{summary.count} lançamentos</small></div>
            <div className="plan-stat"><span>💰 Vai entrar (previsão)</span><b>{outlook.hasForecast ? brl(previstoMes) : 'preencher acima'}</b><small>{pctRenda ? `${pctRenda}% vai para as contas` : 'sem previsão ainda'}</small></div>
            <div className="plan-stat ok"><span>🟢 Já pago</span><b>{brl(summary.paid)}</b><small>{pctPago}% do mês</small></div>
            <div className="plan-stat alerta"><span>🟠 Falta pagar</span><b>{brl(summary.pending)}</b><small>{summary.overdue > 0 ? `🔴 vencido: ${brl(summary.overdue)}` : 'nada vencido 🎉'}</small></div>
            <div className="plan-stat"><span>🏦 Nas contas cadastradas</span><b>{brl(saldoContas)}</b><small>saldo que o app conhece</small></div>
            <div className="plan-stat"><span>{outlook.hasForecast && outlook.leftoverCents >= 0 ? '✅ Sobra no mês' : '🎯 Como fecha o mês'}</span><b>{outlook.hasForecast ? brl(outlook.leftoverCents) : '—'}</b><small>{outlook.hasForecast ? 'previsão menos contas' : 'preencha a previsão'}</small></div>
            <div className="plan-stat"><span>😎 Guardado nas caixinhas</span><b>{brl(reservasPots + reservasAno)}</b><small>este mês: {brl(summary.reserves)}</small></div>
            <div className="plan-stat"><span>💳 Dívidas parceladas</span><b>{brl(dividasSaldo)}</b><small>{debts.filter((d) => !d.quitada).map((d) => d.name.replace('Empréstimo consignado CLT','CLT')).join(' + ') || 'nenhuma'}</small></div>
            <div className="plan-stat"><span>🏢 Apartamento</span><b>{brl(summary.apartment)}</b><small>obra + entrada</small></div>
            <div className="plan-stat"><span>💳 Faturas · Consórcio</span><b>{brl(summary.invoices)} · {brl(summary.consorcio)}</b><small>cartões e Ademicon</small></div>
            <div className="plan-stat"><span>1ª quinzena</span><b>{brl(summary.firstHalf)}</b><small>contas até dia 15</small></div>
            <div className="plan-stat"><span>2ª quinzena</span><b>{brl(summary.secondHalf)}</b><small>contas depois do dia 15</small></div>
            <div className="plan-stat destaque"><span>🎯 Guardar por dia</span><b>{brl(goal.perDayCents)}/dia</b><small>faltam {brl(goal.remainingCents)} em {sim.workDays} dias</small></div>
            <div className="plan-stat"><span>📊 Comparando</span><b>{prevSummary ? `${summary.total >= prevSummary.total ? '+' : '−'}${brl(Math.abs(summary.total - prevSummary.total))}` : '—'}</b><small>{prevMonth ? `vs ${monthLabel(prevMonth)}` : 'primeiro mês'}</small></div>
          </div>
        </div>

        <div className="card"><h3>👻 Gasparzinho Financeiro</h3>
          {alerts.length ? alerts.map((a, i) => <p key={i}>{a}</p>) : <p className="empty">Tudo tranquilo por aqui. 👻</p>}
          {proximos.length > 0 && <><strong>Próximos vencimentos:</strong>
            {proximos.map((e) => <p key={e.id}>• {e.dueDate.split('-').reverse().join('/')} — {e.name} · {brl(e.amountCents)}</p>)}</>}
        </div>

        <div className="card"><h3>🏁 Dívidas parceladas</h3>
          {debts.map((d) => (
            <div key={d.itemId}>
              <div className="txrow"><strong>{d.name}</strong><b>{d.quitada ? '⚪ Quitada 🎉' : `${brl(d.remainingCents)} restantes`}</b></div>
              <div className="bar"><div style={{ width: `${d.progressPct}%`, height: '100%', background: 'var(--accent2)', borderRadius: 99 }} /></div>
              <p className="hint">{d.paidInstallments}/{d.totalInstallments} parcelas pagas · faltam {d.remainingInstallments} · última prevista: {monthLabel(d.lastMonth)} · {brl(d.amountCents)}/mês</p>
            </div>
          ))}
          <p className="hint">Total das dívidas parceladas acima: {brl(dividasSaldo)}. Cada parcela cai no mês do vencimento, sem duplicar com as faturas dos cartões.</p>
        </div>

        <div className="card">
          <WaveChart points={annual} title="🌊 Evolução dos compromissos em 2027" />
          <DonutChart items={catItems} title="🍩 Despesas por categoria" />
          <FlowBars rows={flow} />
          <p className="hint">Quinzenas de {monthLabel(month)}: 1ª {brl(summary.firstHalf)} · 2ª {brl(summary.secondHalf)}</p>
        </div>
      </>)}

      {section === 'contas' && (<>
        <div className="card">
          <h3>🧾 Contas de {monthLabel(month)}</h3>
          <div className="grid2">
            <label>Buscar (nome, categoria, banco, data)<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Ex.: Caixa" /></label>
            <label>Status<select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">Todos</option>
              {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></label>
          </div>
          {filtered.length ? filtered.map(entryRow) : <p className="empty">Nenhuma conta neste filtro.</p>}
          <p><b>Total {brl(summary.total)}</b> · pago {brl(summary.paid)} · pendente {brl(summary.pending)}</p>
        </div>

        {editing && (
          <div className="card">
            <h3>✏️ Editar {editing.name}</h3>
            <label>Novo valor (R$)<input inputMode="decimal" value={editValue} onChange={(e) => setEditValue(e.target.value)} /></label>
            <label className="check"><input type="radio" name="scope" checked={editScope === 'mes'} onChange={() => setEditScope('mes')} /> Só este mês ({monthLabel(editing.month)})</label>
            <label className="check"><input type="radio" name="scope" checked={editScope === 'futuros'} onChange={() => setEditScope('futuros')} /> Este e os próximos meses</label>
            <div className="row"><button className="primary" onClick={applyEdit}>Salvar valor ✅</button>
              <button onClick={() => setEditing(null)}>Cancelar</button></div>
          </div>
        )}

        <div className="card">
          <h3>➕ Nova despesa</h3>
          <div className="grid2">
            <label>Nome<input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Ex.: Água" /></label>
            <label>Valor (R$)<input inputMode="decimal" value={newValue} onChange={(e) => setNewValue(e.target.value)} placeholder="70,00" /></label>
            <label>Vence dia<input inputMode="numeric" value={newDay} onChange={(e) => setNewDay(e.target.value)} /></label>
            <label>Tipo<select value={newKind} onChange={(e) => setNewKind(e.target.value as PlanKind)}>
              {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></label>
          </div>
          <button className="primary big" onClick={addManual}>Adicionar em {monthLabel(month)}</button>
          <p className="hint">Recorrentes geram os meses seguintes sem duplicar. Variáveis entram como referência aguardando confirmação. Dia inexistente no mês cai no último dia.</p>
        </div>
      </>)}

      {section === 'calendario' && (
        <div className="card">
          <h3>🗓️ Calendário de {monthLabel(month)}</h3>
          {Array.from({ length: new Date(2027, Number(month.slice(5, 7)), 0).getDate() }, (_, i) => i + 1).map((day) => {
            const dayEntries = monthEntries.filter((e) => Number(e.dueDate.slice(8, 10)) === day)
            if (!dayEntries.length) return null
            return (
              <div key={day} style={{ borderBottom: '1px solid color-mix(in srgb, var(--accent) 18%, transparent)', padding: '6px 0' }}>
                <div className="txrow"><strong>Dia {day}</strong><b>{brl(dayEntries.reduce((s, e) => s + e.amountCents, 0))}</b></div>
                {dayEntries.map((e) => <p key={e.id} className="hint">{STATUS_LABEL[entryStatus(e, today, quitadas.has(e.itemId))]} {e.name} · {e.category}{e.bank ? ` · ${e.bank}` : ''}{e.installmentIndex ? ` · parcela ${e.installmentIndex}/${e.installmentsTotal}` : ''} · {brl(e.amountCents)}</p>)}
              </div>
            )
          })}
          <p><b>1ª quinzena {brl(summary.firstHalf)} · 2ª quinzena {brl(summary.secondHalf)} · Mês {brl(summary.total)}</b></p>
          <h4>Ano de 2027</h4>
          {MONTHS_2027.map((m) => { const s = monthSummary(entries, m, today); return (
            <div key={m} className="txrow"><button className="linkbtn" onClick={() => setMonth(m)}>{monthLabel(m)}</button>
              <span>{brl(s.total)} <small>(pago {brl(s.paid)})</small></span></div>) })}
          <div className="grid2">
            <label>Lembrar dias antes<input inputMode="numeric" value={planning.reminders.daysBefore}
              onChange={(e) => save({ ...planning, reminders: { ...planning.reminders, daysBefore: Math.max(0, Number(e.target.value) || 0) } })} /></label>
            <label className="check"><input type="checkbox" checked={planning.reminders.onDay}
              onChange={(e) => save({ ...planning, reminders: { ...planning.reminders, onDay: e.target.checked } })} /> Lembrar no dia do vencimento</label>
          </div>
          <p className="hint">Os lembretes aparecem nos alertas do Gasparzinho neste painel (o app não envia push com a tela fechada).</p>
        </div>
      )}

      {section === 'meta' && (
        <div className="card">
          <h3>🎯 Simulador de meta diária</h3>
          <p className="hint">Meta diária = valor restante ÷ dias disponíveis. Entregas entram pelo <b>lucro líquido</b> (depois de combustível/manutenção), nunca pelo faturamento bruto. Líquido de entregas em {monthLabel(month)}: <b>{brl(Math.max(0, deliveryNet))}</b>.</p>
          <div className="grid2">
            <label>Compromissos do mês (R$)<input value={(summary.total / 100).toFixed(2).replace('.', ',')} readOnly /></label>
            <label>Dias trabalhados<input inputMode="numeric" value={sim.workDays}
              onChange={(e) => save({ ...planning, sim: { ...sim, workDays: Math.max(1, Number(e.target.value) || 1) } })} /></label>
            <label>Receitas fixas (R$)<input inputMode="decimal" defaultValue={sim.fixedIncomeCents ? (sim.fixedIncomeCents / 100).toFixed(2).replace('.', ',') : ''}
              onBlur={(e) => save({ ...planning, sim: { ...sim, fixedIncomeCents: parseMoney(e.target.value) } })} /></label>
            <label>Receitas extras/bicos (R$)<input inputMode="decimal" defaultValue={sim.extraIncomeCents ? (sim.extraIncomeCents / 100).toFixed(2).replace('.', ',') : ''}
              onBlur={(e) => save({ ...planning, sim: { ...sim, extraIncomeCents: parseMoney(e.target.value) } })} /></label>
            <label>Já arrecadado (R$)<input inputMode="decimal" defaultValue={sim.collectedCents ? (sim.collectedCents / 100).toFixed(2).replace('.', ',') : ''}
              onBlur={(e) => save({ ...planning, sim: { ...sim, collectedCents: parseMoney(e.target.value) } })} /></label>
            <label>Dias de descanso<input inputMode="numeric" value={sim.restDays}
              onChange={(e) => { const rest = Math.max(0, Number(e.target.value) || 0); save({ ...planning, sim: { ...sim, restDays: rest, workDays: Math.max(1, 30 - rest) } }) }} /></label>
          </div>
          <label className="check"><input type="checkbox" checked={sim.sundays}
            onChange={(e) => save({ ...planning, sim: { ...sim, sundays: e.target.checked, workDays: Math.max(1, sim.workDays + (e.target.checked ? 4 : -4)) } })} /> Trabalho aos domingos (+4 dias)</label>
          <label className="check"><input type="checkbox" checked={sim.holidays}
            onChange={(e) => save({ ...planning, sim: { ...sim, holidays: e.target.checked, workDays: Math.max(1, sim.workDays + (e.target.checked ? 1 : -1)) } })} /> Trabalho em feriado (+1 dia)</label>
          <p>Falta arrecadar: <b className="big-num">{brl(goal.remainingCents)}</b></p>
          <p>Meta diária líquida: <b className="big-num">{brl(goal.perDayCents)}/dia</b> em {sim.workDays} dias</p>
        </div>
      )}

      {section === 'scanner' && (
        <div className="card">
          <h3>📷 Scanner Gasparzinho — caderno e comprovantes</h3>
          <p className="hint">Fotografe as anotações do caderno de 2027, print, Pix ou fatura. Eu leio nome, valor e vencimento, sugiro categoria e mostro para <b>você revisar</b>. Se não der para ler, uso o formulário manual — nunca invento valor.</p>
          <button className="primary" disabled={scanBusy} onClick={() => fileRef.current?.click()}>
            {scanBusy ? '🔎 Lendo foto…' : '📷 Fotografar / importar imagem'}
          </button>
          <input ref={fileRef} type="file" accept="image/*,.pdf" capture="environment" hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) onScanFile(f); e.target.value = '' }} />
          {scanImg && <img className="fachada-img" src={scanImg} alt="Foto do caderno ou comprovante" />}
          {scanMsg && <p className="hint" role="status">{scanMsg}</p>}
          {scanItems.map((it, i) => {
            const dup = findDuplicate(entries, it.name, it.amountCents, it.dateISO ? it.dateISO.slice(0, 7) : month)
            return (
              <div key={i} className="grid2" style={{ alignItems: 'end' }}>
                <label>Nome<input value={it.name} onChange={(e) => setScanItems(scanItems.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} /></label>
                <label>Valor (R$)<input inputMode="decimal" defaultValue={(it.amountCents / 100).toFixed(2).replace('.', ',')}
                  onBlur={(e) => setScanItems(scanItems.map((x, j) => j === i ? { ...x, amountCents: parseMoney(e.target.value) } : x))} /></label>
                <label>Vence dia<input inputMode="numeric" value={it.dueDay || ''}
                  onChange={(e) => setScanItems(scanItems.map((x, j) => j === i ? { ...x, dueDay: Number(e.target.value) || undefined } : x))} /></label>
                <p className="hint">{it.category}{it.confidence === 'baixa' ? ' · confira ⚠️' : ''}{dup ? ` · ⚠️ possível duplicidade de "${dup.name}"` : ''}
                  <br /><button onClick={() => setScanItems(scanItems.filter((_, j) => j !== i))}>Remover</button></p>
              </div>
            )
          })}
          {scanItems.length > 0 && <button className="primary big" onClick={() => void saveScanned()}>Salvar itens revisados ✅</button>}
          <p className="hint">Sem foto legível? Use “➕ Nova despesa” na aba Contas — salva do mesmo jeito.</p>
        </div>
      )}

      <div className="card">
        <h3>💾 Backup, exportação e sons</h3>
        <div className="row">
          <button onClick={() => download('financekr-planejamento-2027.json', JSON.stringify({ planning2027: planning }, null, 2), 'application/json')}>⬇️ JSON</button>
          <button onClick={() => download('financekr-planejamento-2027.csv', '\uFEFF' + planningCsv(entries, today), 'text/csv')}>⬇️ CSV</button>
          <button onClick={exportPdf}>🖨️ PDF (imprimir)</button>
          <button onClick={() => importRef.current?.click()}>⬆️ Restaurar JSON</button>
          <input ref={importRef} type="file" accept=".json,application/json" hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void importJson(f); e.target.value = '' }} />
        </div>
        <label className="check"><input type="checkbox" checked={planning.soundOn}
          onChange={(e) => save({ ...planning, soundOn: e.target.checked })} /> Sons financeiros (caixa registradora ao receber, confirmação ao pagar)</label>
        <label>Volume<input type="range" min={0} max={100} value={Math.round(planning.soundVolume * 100)}
          onChange={(e) => save({ ...planning, soundVolume: Number(e.target.value) / 100 })} /></label>
        <button onClick={() => beep('pix-recebido')}>🔊 Testar som de caixa registradora</button>
        {planning.history.length > 0 && <><h4>Histórico de alterações</h4>
          {planning.history.slice(0, 8).map((h, i) => <p key={i} className="hint">• {h}</p>)}</>}
      </div>
    </div>
  )
}
