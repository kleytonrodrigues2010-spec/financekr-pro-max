import { useMemo, useState } from 'react'
import { applyTxToAccounts, brl, monthKey, parseMoney, todayISO, uid, type AppData, type Tx } from './lib'
import type { MasterData } from './master'
import Diarista from './Diarista'
import {
  KR_CATALOG, KR_CLEAN_SITE, KR_CLEAN_TUTORIAL, KR_STATUS, krMinutes, krOrdersFromAdminState,
  krQuoteLines, krQuoteText, krQuoteTotalCents, krStatusLabel, krToken, krTotals,
  krTravelCents, krWhatsAppPicker, mergeKrOrders, type KrCleanState, type KrOrder, type KrStatus,
} from './krclean'

const fmtDate = (iso: string) => (iso ? iso.split('-').reverse().join('/') : 'sem dia')
const plusDays = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }

/** PDF simples (texto) em base64, para o link de aprovação do Express. */
export function krQuotePdfBase64(title: string, lines: string[]): string {
  const esc = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
  const content = ['BT /F1 16 Tf 50 790 Td (' + esc(title) + ') Tj ET',
    ...lines.slice(0, 42).map((l, i) => `BT /F1 11 Tf 50 ${755 - i * 17} Td (${esc(l)}) Tj ET`)].join('\n')
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']
  let pdf = '%PDF-1.4\n'; const offsets: number[] = []
  objs.forEach((o, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n` })
  const xref = pdf.length
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => String(o).padStart(10, '0') + ' 00000 n ').join('\n')
  pdf += `\ntrailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return btoa(pdf)
}

export default function KrClean({ data, setData, master, setMaster, notify }: {
  data: AppData; setData: (d: AppData) => void
  master: MasterData; setMaster: (m: MasterData) => void
  notify: (m: string) => void
}) {
  const state: KrCleanState = master.krclean
  const [tab, setTab] = useState<'pedidos' | 'diarias' | 'agenda' | 'orcamento' | 'avaliacoes' | 'tutorial' | 'conexao'>('pedidos')
  const [tutorialVideo, setTutorialVideo] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ client: '', phone: '', address: '', date: todayISO(), start: '08:00', type: 'completa', notes: '' })
  const [newDate, setNewDate] = useState(todayISO())
  const [km, setKm] = useState('')
  const totals = useMemo(() => krTotals(state.orders, monthKey(todayISO())), [state.orders])
  const selected = state.orders.find((o) => o.id === selectedId) || state.orders[0]

  const setState = (next: KrCleanState) => setMaster({ ...master, krclean: next })
  const updateOrder = (order: KrOrder) => setState({ ...state, orders: state.orders.map((o) => (o.id === order.id ? order : o)) })

  /** Chama o proxy privado. O segredo admin fica só no servidor do proxy. */
  const proxy = async (path: string, body?: unknown) => {
    if (!state.proxyUrl.trim()) throw new Error('sem proxy')
    const res = await fetch(state.proxyUrl.replace(/\/$/, '') + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${state.proxyCode}` },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(json?.error || `Erro ${res.status}`)
    return json
  }

  const sync = async () => {
    setBusy(true)
    try {
      const remote = await proxy('/state')
      const orders = mergeKrOrders(state.orders, krOrdersFromAdminState(remote))
      const dates = Array.isArray(remote.dates) ? remote.dates.map((d: any) => ({ day: d.day, active: Boolean(d.active), booked: d.booked || null })) : state.dates
      setState({ ...state, orders, dates, lastSync: new Date().toISOString() })
      notify(`🔄 Sincronizado: ${orders.length} pedido(s) do KR Clean Express.`)
    } catch (e: any) {
      notify(state.proxyUrl ? `Não consegui sincronizar: ${e.message}. Confira o proxy/código.` : 'Configure o proxy privado em 🔐 Conexão segura para puxar os pedidos do site. Pedido manual já funciona.')
    } finally { setBusy(false) }
  }

  const addManual = () => {
    if (!form.client.trim()) { notify('Coloca o nome do cliente.'); return }
    const order: KrOrder = {
      id: uid(), source: 'manual', client: form.client.trim(), phone: form.phone.trim(), address: form.address.trim(),
      property: 'Apartamento', size: 'normal', type: form.type, date: form.date, start: form.start,
      supply: 'Materiais combinados à parte', items: {}, notes: form.notes.trim(), status: 'novo',
      createdAt: new Date().toISOString(), travelCents: 0, discountCents: 0, receivedCents: 0,
    }
    setState({ ...state, orders: [order, ...state.orders] })
    setSelectedId(order.id); setTab('orcamento')
    setForm({ ...form, client: '', phone: '', address: '', notes: '' })
    notify('🆕 Pedido criado. Agora monta o orçamento.')
  }

  const toggleDate = async (day: string, active: boolean) => {
    const dates = [...state.dates.filter((d) => d.day !== day), { day, active, booked: null }].sort((a, b) => a.day.localeCompare(b.day))
    setState({ ...state, dates })
    try { await proxy('/date', { day, active }); notify(active ? `📅 Folga liberada: ${fmtDate(day)} (site atualizado).` : `📅 ${fmtDate(day)} fechado no site.`) }
    catch { notify(active ? `📅 Folga ${fmtDate(day)} salva no aparelho. No site, só depois de conectar o proxy.` : `📅 ${fmtDate(day)} fechado no aparelho.`) }
  }

  /** Orçamento: gera link de aprovação (proxy) ou fica local; WhatsApp escolhe a pessoa. */
  const sendQuote = async (order: KrOrder) => {
    if (!Object.keys(order.items).length) { notify('Escolhe pelo menos um ambiente ou extra.'); return }
    const total = krQuoteTotalCents(order)
    const expires = plusDays(todayISO(), 7)
    let next: KrOrder = { ...order, status: 'orcamento', quoteTotalCents: total, quoteExpires: expires }
    setBusy(true)
    try {
      const token = krToken()
      const text = krQuoteText(next, state.professional)
      const pdf = krQuotePdfBase64('KR Clean Express - Orcamento', text.split('\n'))
      await proxy('/quote', {
        recordId: order.id, requestId: order.source === 'express' ? order.id : null,
        token, day: order.date, expires, pdf,
        payload: {
          client: order.client, professional: state.professional, total: total / 100,
          travel: order.travelCents / 100, minutes: krMinutes(order), start: order.start, type: order.type,
          lines: krQuoteLines(order).map((l) => ({ name: l.name, qty: l.qty, total: l.totalCents / 100 })),
          terms: 'Reserva confirmada após aprovação neste link.', cancellationPolicy: '2026-12-cancel-v2',
        },
      })
      next = { ...next, quoteToken: token, quoteUrl: `${new URL(KR_CLEAN_SITE).origin}/aprovar/${token}` }
      notify('✅ Link de aprovação criado no Express.')
    } catch {
      notify('Orçamento pronto no aparelho. Link de aprovação do site só com o proxy conectado — o WhatsApp vai com o texto completo.')
    } finally { setBusy(false) }
    updateOrder(next)
    // WhatsApp SEM número fixo: abre para escolher a pessoa e enviar.
    window.open(krWhatsAppPicker(krQuoteText(next, state.professional)), '_blank', 'noopener,noreferrer')
  }

  const downloadPdf = (order: KrOrder) => {
    const b64 = krQuotePdfBase64('KR Clean Express - Orcamento', krQuoteText(order, state.professional).split('\n'))
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
    a.download = `KR-Clean-Orcamento-${order.client || 'cliente'}.pdf`; a.click(); URL.revokeObjectURL(a.href)
  }

  /** Recebi: receita Trabalho Autônomo uma vez + registro na lista de Diárias do próprio KR Clean. */
  const receive = (order: KrOrder) => {
    const suggested = ((order.quoteTotalCents || krQuoteTotalCents(order)) / 100).toFixed(2).replace('.', ',')
    const v = prompt(`Quanto você recebeu de ${order.client}? (R$)`, suggested)
    if (v === null) return
    const cents = parseMoney(v)
    if (cents <= 0) { notify('Coloca o valor recebido.'); return }
    const method = prompt('Como recebeu? Pix, dinheiro ou cartão', 'Pix') || 'Pix'
    let txId = order.txId
    if (!txId) {
      const tx: Tx = { id: uid(), type: 'receita', description: `🧹 KR Clean Express — ${order.type} (${order.client})`,
        category: 'Trabalho Autônomo', amountCents: cents, date: todayISO(), paid: true, createdAt: new Date().toISOString() }
      txId = tx.id
      setData({ ...data, txs: [tx, ...data.txs], accounts: applyTxToAccounts(data.accounts, tx, 1) })
    }
    const diaristaId = order.diaristaId || uid()
    const diarista = master.diarista.some((j) => j.id === diaristaId) ? master.diarista : [{
      id: diaristaId, client: order.client, service: 'Faxina completa', date: order.date, time: order.start,
      place: order.address || undefined, agreedCents: order.quoteTotalCents || krQuoteTotalCents(order),
      status: 'recebido' as const, receivedCents: cents, receivedDate: todayISO(), payMethod: method,
      costsCents: 0, notes: 'Veio do KR Clean Express', txId, createdAt: new Date().toISOString(), completedAt: new Date().toISOString(),
    }, ...master.diarista]
    setMaster({ ...master, diarista, krclean: { ...state, orders: state.orders.map((o) => o.id === order.id
      ? { ...o, status: 'recebido' as KrStatus, receivedCents: cents, receivedDate: todayISO(), payMethod: method, txId, diaristaId } : o) } })
    notify(`💰 Recebeu ${brl(cents)} — entrou como Trabalho Autônomo, uma vez só.`)
  }

  const reviewLink = async (order: KrOrder) => {
    let next = order
    try {
      const r = await proxy('/review', { recordId: order.id, client: order.client, day: order.date })
      next = { ...order, reviewToken: r.token, reviewUrl: `${new URL(KR_CLEAN_SITE).origin}/avaliar/${r.token}` }
      updateOrder(next); notify('⭐ Link de avaliação criado.')
    } catch { notify('Link de avaliação do site só com o proxy conectado. Você pode registrar as estrelas aqui embaixo.') }
    if (next.reviewUrl) window.open(krWhatsAppPicker(`Obrigado pela confiança! ⭐ Avalie a limpeza aqui: ${next.reviewUrl}`), '_blank', 'noopener,noreferrer')
  }

  return (
    <section>
      <div className="card hero">
        <small>🧹 KR CLEAN EXPRESS</small>
        <h2>Pedidos, agenda e orçamento</h2>
        <p>Painel privado do site de limpeza, dentro do FINANCEKR — agora com as diárias de limpeza unificadas na aba 🧹 Diárias. O segredo do site nunca fica aqui — a conexão passa por proxy privado.</p>
        <div className="row">
          <button className="primary" disabled={busy} onClick={() => void sync()}>{busy ? 'Sincronizando…' : '🔄 Puxar pedidos do site'}</button>
          <a href={KR_CLEAN_SITE} target="_blank" rel="noreferrer"><button>🌐 Site do cliente</button></a>
          <button onClick={() => setTab('tutorial')}>🎬 Tutorial</button>
        </div>
        {state.lastSync && <p className="hint">Última sincronização: {new Date(state.lastSync).toLocaleString('pt-BR')}</p>}
      </div>

      <div className="grid2">
        <div className="card"><small>🆕 Pedidos novos</small><strong>{totals.novos}</strong><small>{totals.aguardando} aguardando aprovação · {totals.aprovados} aprovado(s)</small></div>
        <div className="card"><small>💰 Recebido no mês</small><strong className="green">{brl(totals.receivedMonthCents)}</strong><small>A receber: {brl(totals.aReceberCents)}</small></div>
        <div className="card"><small>⭐ Avaliação média</small><strong>{totals.reviews ? totals.avgStars.toFixed(1) : '—'}</strong><small>{totals.reviews} avaliação(ões)</small></div>
        <div className="card"><small>📅 Folgas liberadas</small><strong>{state.dates.filter((d) => d.active && !d.booked).length}</strong><small>Reserva só quando o cliente aprova o orçamento.</small></div>
      </div>

      <div className="row" style={{ flexWrap: 'wrap' }}>
        {([['pedidos', '🆕 Pedidos'], ['diarias', '🧹 Diárias'], ['agenda', '📅 Agenda'], ['orcamento', '💬 Orçamento'], ['avaliacoes', '⭐ Avaliações'], ['tutorial', '🎬 Tutorial'], ['conexao', '🔐 Conexão segura']] as const).map(([id, label]) => (
          <button key={id} className={tab === id ? 'primary' : ''} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === 'pedidos' && (<>
        <div className="card">
          <h3>➕ Pedido manual (WhatsApp/telefone)</h3>
          <label>Nome do cliente<input value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} /></label>
          <div className="grid2">
            <label>WhatsApp do cliente<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="11 9...." /></label>
            <label>Tipo<select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {['simples', 'completa', 'pesada', 'comercial', 'posobra', 'lavagem', 'organizacao'].map((t) => <option key={t}>{t}</option>)}</select></label>
          </div>
          <label>📍 Endereço<input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
          <div className="grid2">
            <label>📅 Dia<input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
            <label>🕐 Início<input type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></label>
          </div>
          <label>📝 Observações<input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
          <button className="primary big" onClick={addManual}>Criar pedido e montar orçamento</button>
        </div>
        {state.orders.length === 0 && <p className="empty card">Nenhum pedido ainda. Puxa do site no botão 🔄 ou cria um manual aqui em cima.</p>}
        {state.orders.map((o) => (
          <div key={o.id} className="card txrow">
            <div className="txmain">
              <strong>{o.client || 'Cliente'} — {o.type}</strong>
              <small>{krStatusLabel(o.status)} · 📅 {fmtDate(o.date)} às {o.start} · {o.source === 'express' ? '🌐 veio do site' : '✍️ manual'}</small>
              {o.address && <small>📍 {o.address}</small>}
              {o.notes && <small>📝 {o.notes}</small>}
              {o.stars ? <small>{'⭐'.repeat(o.stars)}{o.reviewComment ? ` “${o.reviewComment}”` : ''}</small> : null}
            </div>
            <div className="txside">
              <b>{brl(o.status === 'recebido' ? o.receivedCents : (o.quoteTotalCents || krQuoteTotalCents(o)))}</b>
              <div className="row small">
                <button onClick={() => { setSelectedId(o.id); setTab('orcamento') }}>💬 Orçamento</button>
                {(o.status === 'aprovado' || o.status === 'agendado') && <button onClick={() => updateOrder({ ...o, status: 'concluido' })}>🏁 Concluí</button>}
                {o.status !== 'recebido' && o.status !== 'cancelado' && <button onClick={() => receive(o)}>💰 Recebi</button>}
                <select aria-label="Situação" value={o.status} onChange={(e) => updateOrder({ ...o, status: e.target.value as KrStatus })}>
                  {KR_STATUS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </div>
            </div>
          </div>
        ))}
      </>)}

      {tab === 'diarias' && <Diarista embedded data={data} setData={setData} master={master} setMaster={setMaster} notify={notify} />}

      {tab === 'agenda' && (
        <div className="card">
          <h3>📅 Agenda de folgas</h3>
          <p className="hint">Libera os dias que você pode fazer limpeza. O cliente escolhe no site; a data só reserva quando ele aprova o orçamento.</p>
          <div className="row">
            <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} style={{ minHeight: 48, fontSize: 16 }} />
            <button className="primary" onClick={() => void toggleDate(newDate, true)}>Liberar folga</button>
          </div>
          {state.dates.filter((d) => d.day >= todayISO()).map((d) => (
            <div key={d.day} className="txrow">
              <div className="txmain"><strong>{fmtDate(d.day)}</strong><small>{d.booked ? '🔒 Reservada por cliente' : d.active ? '🟢 Livre no site' : '⚪ Fechada'}</small></div>
              {!d.booked && <button onClick={() => void toggleDate(d.day, !d.active)}>{d.active ? 'Fechar' : 'Liberar'}</button>}
            </div>
          ))}
          <h3>🚌 Deslocamento</h3>
          <label>Referência pública<input value={state.travel.label} onChange={(e) => setState({ ...state, travel: { ...state.travel, label: e.target.value } })} /></label>
          <div className="grid2">
            <label>Km grátis<input inputMode="decimal" defaultValue={state.travel.freeKm} onChange={(e) => setState({ ...state, travel: { ...state.travel, freeKm: Number(e.target.value.replace(',', '.')) || 0 } })} /></label>
            <label>Condução ida (R$)<input inputMode="decimal" defaultValue={(state.travel.outboundCents / 100).toFixed(2).replace('.', ',')} onChange={(e) => setState({ ...state, travel: { ...state.travel, outboundCents: parseMoney(e.target.value) } })} /></label>
          </div>
          <label>Condução volta (R$)<input inputMode="decimal" defaultValue={(state.travel.returnCents / 100).toFixed(2).replace('.', ',')} onChange={(e) => setState({ ...state, travel: { ...state.travel, returnCents: parseMoney(e.target.value) } })} /></label>
        </div>
      )}

      {tab === 'orcamento' && (!selected
        ? <p className="empty card">Cria ou puxa um pedido primeiro, em 🆕 Pedidos.</p>
        : (
        <div className="card">
          <h3>💬 Orçamento — {selected.client}</h3>
          <label>Pedido<select value={selected.id} onChange={(e) => setSelectedId(e.target.value)}>
            {state.orders.map((o) => <option key={o.id} value={o.id}>{o.client} · {fmtDate(o.date)} · {krStatusLabel(o.status)}</option>)}</select></label>
          <p className="hint">Toque em + nos ambientes/extras. Preços de referência do Express, você ajusta desconto/deslocamento.</p>
          {(['Ambientes', 'Extras'] as const).map((group) => (
            <div key={group}>
              <h4>{group}</h4>
              {KR_CATALOG.filter((i) => i.extra === (group === 'Extras')).map((item) => {
                const qty = selected.items[item.id] || 0
                const setQty = (n: number) => {
                  const items = { ...selected.items }
                  if (n <= 0) delete items[item.id]; else items[item.id] = Math.min(20, n)
                  updateOrder({ ...selected, items })
                }
                return (
                  <div key={item.id} className="txrow">
                    <div className="txmain"><strong>{item.name}</strong><small>{brl(item.priceCents)} · ~{item.minutes} min</small></div>
                    <div className="row small">
                      <button aria-label={`Tirar ${item.name}`} onClick={() => setQty(qty - 1)}>−</button>
                      <b>{qty}</b>
                      <button aria-label={`Adicionar ${item.name}`} onClick={() => setQty(qty + 1)}>+</button>
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
          <div className="grid2">
            <label>Distância do cliente (km)<input inputMode="decimal" value={km} onChange={(e) => {
              setKm(e.target.value)
              updateOrder({ ...selected, travelCents: krTravelCents(Number(e.target.value.replace(',', '.')) || 0, state.travel) })
            }} placeholder={`Até ${state.travel.freeKm} km grátis`} /></label>
            <label>Desconto (R$)<input inputMode="decimal" defaultValue={selected.discountCents ? (selected.discountCents / 100).toFixed(2).replace('.', ',') : ''}
              onChange={(e) => updateOrder({ ...selected, discountCents: parseMoney(e.target.value) })} /></label>
          </div>
          <p><strong>Total: {brl(krQuoteTotalCents(selected))}</strong> · tempo estimado ~{Math.floor(krMinutes(selected) / 60)}h{String(krMinutes(selected) % 60).padStart(2, '0')}
            {selected.travelCents ? ` · deslocamento ${brl(selected.travelCents)}` : ' · sem deslocamento'}</p>
          {selected.quoteUrl && <p className="hint">✅ Link de aprovação: <a href={selected.quoteUrl} target="_blank" rel="noreferrer">{selected.quoteUrl}</a></p>}
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="primary big" disabled={busy} onClick={() => void sendQuote(selected)}>📲 Enviar orçamento no WhatsApp (escolher pessoa)</button>
            <button onClick={() => downloadPdf(selected)}>⬇️ Baixar PDF</button>
          </div>
          <p className="hint">O WhatsApp abre para você escolher a pessoa — nenhum número fica fixo no app.</p>
        </div>
      ))}

      {tab === 'avaliacoes' && (
        <div className="card">
          <h3>⭐ Avaliações</h3>
          <p className="hint">Depois do serviço, gera o link e manda no WhatsApp escolhendo a pessoa. As estrelas do site chegam na sincronização.</p>
          {state.orders.filter((o) => ['concluido', 'recebido', 'aprovado', 'agendado'].includes(o.status)).map((o) => (
            <div key={o.id} className="txrow">
              <div className="txmain"><strong>{o.client} · {fmtDate(o.date)}</strong>
                <small>{o.stars ? `${'⭐'.repeat(o.stars)}${o.reviewComment ? ` “${o.reviewComment}”` : ''}` : 'Ainda sem avaliação'}</small></div>
              <div className="row small">
                <button onClick={() => void reviewLink(o)}>📲 Pedir avaliação</button>
                <select aria-label="Estrelas" value={o.stars || ''} onChange={(e) => updateOrder({ ...o, stars: Number(e.target.value) || undefined })}>
                  <option value="">⭐ registrar</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'⭐'.repeat(n)}</option>)}
                </select>
              </div>
            </div>
          ))}
          {state.orders.length === 0 && <p className="empty">Nenhum atendimento ainda.</p>}
        </div>
      )}


      {tab === 'tutorial' && (
        <div className="card">
          <h3>🎬 Tutorial — como o cliente pede a limpeza</h3>
          <p className="hint">Vídeo curto com voz natural, explicando do jeitinho que a pessoa faz no site.</p>
          {tutorialVideo
            ? <video src={tutorialVideo} controls playsInline preload="metadata" style={{ width: '100%', maxWidth: 420, display: 'block', margin: '0 auto', borderRadius: 16 }} />
            : <button className="primary big" onClick={() => void import('./tutorialVideo').then((m) => setTutorialVideo(m.KR_CLEAN_TUTORIAL_VIDEO))}>▶️ Assistir ao tutorial</button>}
          <h4>Passo a passo</h4>
          <ol>
            <li>Escolher um dia livre no calendário.</li>
            <li>Preencher nome, WhatsApp e endereço da limpeza.</li>
            <li>Contar o tipo de imóvel, o tipo de limpeza e o tamanho dos ambientes.</li>
            <li>Marcar os cômodos e extras com os botões + e −.</li>
            <li>Conferir os detalhes, aceitar as regras e enviar o pedido de orçamento.</li>
            <li>Aguardar o orçamento no WhatsApp e aprovar ou recusar, sem compromisso.</li>
          </ol>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="primary" onClick={() => window.open(krWhatsAppPicker(`Oi! Pra pedir sua limpeza é bem rapidinho 😊\n1) Escolhe um dia livre\n2) Coloca nome, WhatsApp e endereço\n3) Marca os cômodos e extras\n4) Envia o pedido\nAí eu te mando o orçamento aqui no WhatsApp, sem compromisso: ${KR_CLEAN_SITE}`), '_blank', 'noopener,noreferrer')}>📲 Enviar tutorial no WhatsApp (escolher pessoa)</button>
            <a href={KR_CLEAN_TUTORIAL} target="_blank" rel="noreferrer"><button>🌐 Tutorial no site</button></a>
          </div>
        </div>
      )}

      {tab === 'conexao' && (
        <div className="card">
          <h3>🔐 Conexão segura (proxy privado)</h3>
          <p className="hint">⚠️ Nunca cole aqui o segredo admin do Express. Este app é público: o segredo fica só no servidor do proxy, que chama o site por você. Aqui vai só a URL do proxy e o código de acesso dele, salvos só neste aparelho.</p>
          <label>URL do proxy privado<input value={state.proxyUrl} onChange={(e) => setState({ ...state, proxyUrl: e.target.value })} placeholder="https://seu-proxy.exemplo/kr-clean" /></label>
          <label>Código de acesso do proxy<input type="password" value={state.proxyCode} onChange={(e) => setState({ ...state, proxyCode: e.target.value })} placeholder="Só no seu aparelho" /></label>
          <label>Seu nome no orçamento<input value={state.professional} onChange={(e) => setState({ ...state, professional: e.target.value })} /></label>
          <button className="primary big" disabled={busy} onClick={() => void sync()}>🔄 Testar e sincronizar pedidos</button>
          <p className="hint">Sem proxy, tudo funciona no aparelho: pedido manual, agenda, orçamento, PDF, WhatsApp escolhendo a pessoa, recebido e avaliação registrada. Com proxy, puxa pedidos do site e cria links de aprovação/avaliação.</p>
        </div>
      )}
    </section>
  )
}
