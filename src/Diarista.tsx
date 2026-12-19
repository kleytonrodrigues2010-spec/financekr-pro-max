import { useMemo, useState } from 'react'
import { applyTxToAccounts, brl, monthKey, parseMoney, todayISO, uid, type AppData, type Tx } from './lib'
import type { MasterData } from './master'
import {
  DIARISTA_REFERENCIA, DIARISTA_SERVICOS, DIARISTA_STATUS, diaristaPendingCents,
  diaristaProfitCents, diaristaRef, diaristaStatusLabel, diaristaTotals, sortDiarista,
  type DiaristaJob, type DiaristaStatus,
} from './diarista'

const fmtDate = (iso: string) => (iso ? iso.split('-').reverse().join('/') : 'sem dia marcado')
const moneyInput = (cents: number) => (cents ? (cents / 100).toFixed(2).replace('.', ',') : '')

/** 🧹 Trabalho autônomo — Diarista KR (KR Limpeza & Organização).
 *  Se um dia chamarem o Kleyton para uma diária de limpeza: nome da
 *  pessoa, valor mais ou menos, dia marcado, conclusão e recebido.
 *  Separado do salário/diária da empresa; recebido vira receita 1 vez. */
export default function Diarista({ data, setData, master, setMaster, notify, embedded }: {
  data: AppData; setData: (d: AppData) => void
  master: MasterData; setMaster: (m: MasterData) => void
  notify: (m: string) => void
  /** Dentro do KR Clean (unificado em 17/12/2026): sem o hero próprio. */
  embedded?: boolean
}) {
  const jobs = master.diarista
  const month = monthKey(todayISO())
  const year = new Date().getFullYear()
  const totals = useMemo(() => diaristaTotals(jobs, month, year), [jobs, month, year])
  const [editing, setEditing] = useState<DiaristaJob | null>(null)
  const [client, setClient] = useState('')
  const [service, setService] = useState('Faxina completa')
  const [date, setDate] = useState(todayISO())
  const [time, setTime] = useState('')
  const [place, setPlace] = useState('')
  const [agreed, setAgreed] = useState('')
  const [status, setStatus] = useState<DiaristaStatus>('agendado')
  const ref = diaristaRef(service)

  const setJobs = (next: DiaristaJob[]) => setMaster({ ...master, diarista: next })

  /** Marca recebido: cria a receita no Financeiro uma única vez. */
  const receive = (job: DiaristaJob, receivedCents: number, receivedDate: string, payMethod: string) => {
    let nextData = data
    let txId = job.txId
    if (receivedCents > 0 && !txId) {
      const tx: Tx = {
        id: uid(), type: 'receita',
        description: `🧹 Diarista KR — ${job.service} (${job.client || 'cliente'})`,
        category: 'Trabalho Autônomo', amountCents: receivedCents,
        date: receivedDate || todayISO(), paid: true, createdAt: new Date().toISOString(),
      }
      txId = tx.id
      nextData = { ...data, txs: [tx, ...data.txs], accounts: applyTxToAccounts(data.accounts, tx, 1) }
      setData(nextData)
    }
    return { ...job, status: 'recebido' as DiaristaStatus, receivedCents, receivedDate: receivedDate || todayISO(), payMethod: payMethod || job.payMethod, txId, completedAt: job.completedAt || new Date().toISOString() }
  }

  const add = () => {
    if (!client.trim()) { notify('Coloca o nome da pessoa que você vai fazer a limpeza.'); return }
    const job: DiaristaJob = {
      id: uid(), client: client.trim(), service, date, time: time || undefined,
      place: place.trim() || undefined, agreedCents: parseMoney(agreed), status,
      receivedCents: 0, costsCents: 0, createdAt: new Date().toISOString(),
      completedAt: status === 'concluido' || status === 'recebido' ? new Date().toISOString() : undefined,
    }
    setJobs([job, ...jobs])
    setClient(''); setPlace(''); setAgreed(''); setTime('')
    notify(`🧹 Serviço salvo: ${job.service} para ${job.client} · ${fmtDate(job.date)}${job.agreedCents ? ` · ${brl(job.agreedCents)} (mais ou menos)` : ' · valor a combinar'}`)
  }

  const update = (job: DiaristaJob) => setJobs(jobs.map((j) => (j.id === job.id ? job : j)))

  const markDone = (job: DiaristaJob) => {
    update({ ...job, status: 'concluido', completedAt: new Date().toISOString() })
    notify(`✅ Serviço concluído para ${job.client}! Agora é só marcar o valor recebido.`)
  }

  const markReceived = (job: DiaristaJob) => {
    const suggested = job.agreedCents ? moneyInput(job.agreedCents) : ''
    const v = prompt(`Quanto você recebeu de ${job.client}? (R$)`, suggested)
    if (v === null) return
    const cents = parseMoney(v)
    if (cents <= 0) { notify('Coloca o valor recebido para salvar.'); return }
    const method = prompt('Como recebeu? Pix, dinheiro ou cartão', job.payMethod || 'Pix') || 'Pix'
    update(receive(job, cents, todayISO(), method))
    notify(`💰 Recebeu ${brl(cents)} de ${job.client} — entrou como receita de Trabalho Autônomo, separado do salário.`)
  }

  const saveEdit = () => {
    if (!editing) return
    if (editing.status === 'recebido' && editing.receivedCents > 0 && !editing.txId) {
      update(receive(editing, editing.receivedCents, editing.receivedDate || todayISO(), editing.payMethod || 'Pix'))
    } else update(editing)
    setEditing(null)
    notify('🧹 Serviço atualizado.')
  }

  const remove = (job: DiaristaJob) => {
    if (!confirm(`Excluir o serviço de ${job.client} (${job.service})?${job.txId ? ' A receita dele também sai do Financeiro.' : ''}`)) return
    if (job.txId) {
      const tx = data.txs.find((t) => t.id === job.txId)
      setData({ ...data, txs: data.txs.filter((t) => t.id !== job.txId), accounts: tx ? applyTxToAccounts(data.accounts, tx, -1) : data.accounts })
    }
    setJobs(jobs.filter((j) => j.id !== job.id))
    notify('Serviço excluído.')
  }

  const shareCard = async () => {
    const text = '🧹 KR Limpeza & Organização — Trabalho de DIARISTA\n'
      + 'Sua casa brilhando, seu tempo livre e sua tranquilidade garantida!\n'
      + 'Limpeza residencial e comercial · Faxina completa e pesada · Pós-obra · Organização de ambientes\n'
      + 'Valor a combinar — solicite seu orçamento!\n'
      + 'WhatsApp (11) 94017-7709 · https://wa.me/5511940177709\n'
      + 'Instagram @kleytonroodrigs'
    try {
      if (navigator.share) await navigator.share({ text })
      else { await navigator.clipboard.writeText(text); notify('📋 Texto do cartão copiado — cola no WhatsApp para divulgar.') }
    } catch { /* cancelou */ }
  }

  return (
    <section>
      {!embedded && (
      <div className="card hero">
        <small>🧹 TRABALHO AUTÔNOMO</small>
        <h2>KR Limpeza &amp; Organização</h2>
        <p>Diarista autônomo — sua casa brilhando, seu tempo livre e sua tranquilidade garantida!</p>
        <p className="hint">Se um dia te chamarem para uma diária de limpeza, registra aqui: nome da pessoa, valor mais ou menos, dia marcado, conclusão e valor recebido. Fica separado do salário e da diária da empresa.</p>
        <div className="row">
          <button className="primary" onClick={() => void shareCard()}>📣 Compartilhar meu cartão</button>
        </div>
      </div>
      )}
      {embedded && (
        <div className="card">
          <h3>🧹 Diárias de limpeza — KR Limpeza &amp; Organização</h3>
          <p className="hint">Tudo das diárias mora aqui no KR Clean: cliente, serviço, dia marcado, conclusão e recebido. Recebido vira receita de Trabalho Autônomo uma única vez e soma na barra do limite anual.</p>
          <div className="row">
            <button className="primary" onClick={() => void shareCard()}>📣 Compartilhar meu cartão</button>
          </div>
        </div>
      )}

      <div className="grid2">
        <div className="card"><small>💰 Recebido neste mês</small><strong className="green">{brl(totals.receivedMonthCents)}</strong>
          <small>{totals.jobsReceivedMonth} diária(s) · lucro {brl(totals.profitMonthCents)} (já tirando custos de {brl(totals.costsMonthCents)})</small></div>
        <div className="card"><small>⏳ A receber</small><strong className="orange">{brl(totals.pendingCents)}</strong>
          <small>{totals.agendados} agendado(s)/orçamento · {totals.concluidosAReceber} concluído(s) esperando pagamento</small></div>
        <div className="card"><small>📆 Recebido no ano ({year})</small><strong>{brl(totals.receivedYearCents)}</strong>
          <small>Soma na barra do limite anual do autônomo, sem misturar com salário.</small></div>
        <div className="card"><small>🧾 Serviços registrados</small><strong>{jobs.length}</strong>
          <small>{jobs.length === 0 ? 'Nenhum ainda — quando chamarem, cadastra abaixo.' : 'Toque em Editar para corrigir qualquer valor.'}</small></div>
      </div>

      <div className="card">
        <h3>➕ Novo serviço de limpeza</h3>
        <label>Nome da pessoa (cliente)<input value={client} onChange={(e) => setClient(e.target.value)} placeholder="Ex.: Dona Maria" /></label>
        <label>Tipo de serviço
          <select value={service} onChange={(e) => setService(e.target.value)}>
            {DIARISTA_SERVICOS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        {ref && <p className="hint">💡 Referência mais ou menos: <b>{ref.note}</b> — na negociação é <b>valor a combinar</b>, você tem liberdade de negociar.</p>}
        <div className="grid2">
          <label>📅 Dia marcado<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <label>🕐 Hora combinada<input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
        </div>
        <label>Valor combinado, mais ou menos (R$)<input inputMode="decimal" value={agreed} onChange={(e) => setAgreed(e.target.value)} placeholder="Ex.: 220,00 — ou deixa vazio: a combinar" /></label>
        <label>📍 Bairro / endereço da limpeza<input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Ex.: Sapopemba, São Paulo" /></label>
        <label>Situação
          <select value={status} onChange={(e) => setStatus(e.target.value as DiaristaStatus)}>
            {DIARISTA_STATUS.filter(([id]) => id !== 'recebido').map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <button className="primary big" onClick={add}>Salvar serviço 🧹</button>
      </div>

      <div className="card">
        <h3>💰 Quanto cobrar por uma diária? (referência)</h3>
        <p className="hint">Referência inicial estimada para São Paulo, sem pesquisa de preços atualizada. Na arte e na conversa: <b>“Valor a combinar — solicite seu orçamento!”</b></p>
        {DIARISTA_REFERENCIA.map((r) => (
          <div key={r.service} className="txrow">
            <div className="txmain"><strong>{r.service}</strong></div>
            <div className="txside"><b>{r.note}</b></div>
          </div>
        ))}
      </div>

      {jobs.length === 0 && <p className="empty card">Nenhum serviço ainda. Quando alguém chamar, cadastra o nome da pessoa e o dia marcado aqui em cima. 👆</p>}
      {sortDiarista(jobs).map((job) => (
        <div key={job.id} className="card txrow">
          <div className="txmain">
            <strong>🧹 {job.client} — {job.service}</strong>
            <small>📅 Dia marcado: {fmtDate(job.date)}{job.time ? ` às ${job.time}` : ''}{job.place ? ` · 📍 ${job.place}` : ''}</small>
            <small>{diaristaStatusLabel(job.status)}
              {job.agreedCents ? ` · combinado ${brl(job.agreedCents)}` : ' · valor a combinar'}
              {diaristaPendingCents(job) > 0 ? ` · falta receber ${brl(diaristaPendingCents(job))}` : ''}</small>
            {job.status === 'recebido' && <small className="green">💰 Recebeu {brl(job.receivedCents)} em {fmtDate(job.receivedDate || job.date)}{job.payMethod ? ` · ${job.payMethod}` : ''}
              {job.costsCents ? ` · custos ${brl(job.costsCents)} · lucro ${brl(diaristaProfitCents(job))}` : ''}</small>}
            {job.notes && <small>📝 {job.notes}</small>}
          </div>
          <div className="txside">
            <b className={job.status === 'recebido' ? 'green' : ''}>{brl(job.status === 'recebido' ? job.receivedCents : job.agreedCents)}</b>
            <div className="row small">
              {(job.status === 'agendado' || job.status === 'orcamento') && <button onClick={() => markDone(job)}>✅ Concluí</button>}
              {job.status !== 'recebido' && job.status !== 'cancelado' && <button onClick={() => markReceived(job)}>💰 Recebi</button>}
              <button onClick={() => setEditing({ ...job })}>Editar</button>
              <button onClick={() => remove(job)}>Excluir</button>
            </div>
          </div>
        </div>
      ))}

      {editing && (
        <div className="card editor">
          <h3>✏️ Editar serviço</h3>
          <label>Nome da pessoa<input value={editing.client} onChange={(e) => setEditing({ ...editing, client: e.target.value })} /></label>
          <label>Tipo de serviço<select value={editing.service} onChange={(e) => setEditing({ ...editing, service: e.target.value })}>
            {DIARISTA_SERVICOS.map((s) => <option key={s}>{s}</option>)}</select></label>
          <div className="grid2">
            <label>📅 Dia marcado<input type="date" value={editing.date} onChange={(e) => setEditing({ ...editing, date: e.target.value })} /></label>
            <label>🕐 Hora<input type="time" value={editing.time || ''} onChange={(e) => setEditing({ ...editing, time: e.target.value || undefined })} /></label>
          </div>
          <label>📍 Bairro / endereço<input value={editing.place || ''} onChange={(e) => setEditing({ ...editing, place: e.target.value || undefined })} /></label>
          <label>Valor combinado (R$)<input inputMode="decimal" defaultValue={moneyInput(editing.agreedCents)}
            onChange={(e) => setEditing({ ...editing, agreedCents: parseMoney(e.target.value) })} /></label>
          <label>Situação<select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as DiaristaStatus })}>
            {DIARISTA_STATUS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
          <div className="grid2">
            <label>💰 Valor recebido (R$)<input inputMode="decimal" defaultValue={moneyInput(editing.receivedCents)}
              onChange={(e) => setEditing({ ...editing, receivedCents: parseMoney(e.target.value) })} /></label>
            <label>Dia do recebimento<input type="date" value={editing.receivedDate || ''} onChange={(e) => setEditing({ ...editing, receivedDate: e.target.value || undefined })} /></label>
          </div>
          <div className="grid2">
            <label>Como recebeu<select value={editing.payMethod || 'Pix'} onChange={(e) => setEditing({ ...editing, payMethod: e.target.value })}>
              {['Pix', 'Dinheiro', 'Cartão', 'Transferência'].map((m) => <option key={m}>{m}</option>)}</select></label>
            <label>Custos: transporte/produtos (R$)<input inputMode="decimal" defaultValue={moneyInput(editing.costsCents)}
              onChange={(e) => setEditing({ ...editing, costsCents: parseMoney(e.target.value) })} /></label>
          </div>
          <label>📝 Observações<input value={editing.notes || ''} onChange={(e) => setEditing({ ...editing, notes: e.target.value || undefined })} placeholder="Ex.: casa grande, 2 banheiros, levar produtos" /></label>
          <div className="row"><button className="primary" onClick={saveEdit}>Salvar</button><button onClick={() => setEditing(null)}>Cancelar</button></div>
        </div>
      )}
    </section>
  )
}
