import { useMemo, useState } from 'react'
import { applyTxToAccounts, brl, monthKey, parseMoney, todayISO, uid, type AppData, type Tx } from './lib'
import type { MasterData } from './master'
import {
  FREELANCER_STATUS, freelancerHoursLabel, freelancerPendingCents, freelancerProfitCents,
  freelancerStatusLabel, freelancerTotals, sortFreelancer,
  type FreelancerJob, type FreelancerStatus,
} from './freelancer'

const fmtDate = (iso: string) => (iso ? iso.split('-').reverse().join('/') : 'sem data marcada')
const moneyInput = (cents: number) => (cents ? (cents / 100).toFixed(2).replace('.', ',') : '')
const hoursLabel = (mins: number) => (mins ? `${Math.floor(mins / 60)}h${mins % 60 ? String(mins % 60).padStart(2, '0') : ''}` : '—')

/** 🆓 Freelancer — aba geral de serviços por diária/projeto.
 *  Pedido do Kleyton em 15/12/2026: sem destacar nenhum nome específico,
 *  só registrar nome do serviço prestado, valores, datas e horários.
 *  Separado do salário/diária da empresa; recebido vira receita 1 vez. */
export default function Freelancer({ data, setData, master, setMaster, notify }: {
  data: AppData; setData: (d: AppData) => void
  master: MasterData; setMaster: (m: MasterData) => void
  notify: (m: string) => void
}) {
  const jobs = master.freelancer
  const month = monthKey(todayISO())
  const year = new Date().getFullYear()
  const totals = useMemo(() => freelancerTotals(jobs, month, year), [jobs, month, year])
  const [editing, setEditing] = useState<FreelancerJob | null>(null)
  const [service, setService] = useState('')
  const [client, setClient] = useState('')
  const [date, setDate] = useState(todayISO())
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [place, setPlace] = useState('')
  const [agreed, setAgreed] = useState('')
  const [status, setStatus] = useState<FreelancerStatus>('agendado')

  const setJobs = (next: FreelancerJob[]) => setMaster({ ...master, freelancer: next })

  /** Marca recebido: cria a receita no Financeiro uma única vez. */
  const receive = (job: FreelancerJob, receivedCents: number, receivedDate: string, payMethod: string) => {
    let txId = job.txId
    if (receivedCents > 0 && !txId) {
      const tx: Tx = {
        id: uid(), type: 'receita',
        description: `🆓 Freelancer — ${job.service}${job.client ? ` (${job.client})` : ''}`,
        category: 'Trabalho Autônomo', amountCents: receivedCents,
        date: receivedDate || todayISO(), paid: true, createdAt: new Date().toISOString(),
      }
      txId = tx.id
      setData({ ...data, txs: [tx, ...data.txs], accounts: applyTxToAccounts(data.accounts, tx, 1) })
    }
    return { ...job, status: 'recebido' as FreelancerStatus, receivedCents, receivedDate: receivedDate || todayISO(), payMethod: payMethod || job.payMethod, txId, completedAt: job.completedAt || new Date().toISOString() }
  }

  const add = () => {
    if (!service.trim()) { notify('Coloca o nome do serviço prestado.'); return }
    const job: FreelancerJob = {
      id: uid(), service: service.trim(), client: client.trim() || undefined,
      date, startTime: startTime || undefined, endTime: endTime || undefined,
      place: place.trim() || undefined, agreedCents: parseMoney(agreed), status,
      receivedCents: 0, costsCents: 0, createdAt: new Date().toISOString(),
      completedAt: status === 'concluido' || status === 'recebido' ? new Date().toISOString() : undefined,
    }
    setJobs([job, ...jobs])
    setService(''); setClient(''); setPlace(''); setAgreed(''); setStartTime(''); setEndTime('')
    notify(`🆓 Serviço salvo: ${job.service} · ${fmtDate(job.date)}${job.startTime ? ` às ${job.startTime}` : ''}${job.agreedCents ? ` · ${brl(job.agreedCents)}` : ' · valor a combinar'}`)
  }

  const update = (job: FreelancerJob) => setJobs(jobs.map((j) => (j.id === job.id ? job : j)))

  const markDone = (job: FreelancerJob) => {
    update({ ...job, status: 'concluido', completedAt: new Date().toISOString() })
    notify(`✅ Serviço concluído: ${job.service}! Agora é só marcar o valor recebido.`)
  }

  const markReceived = (job: FreelancerJob) => {
    const suggested = job.agreedCents ? moneyInput(job.agreedCents) : ''
    const v = prompt(`Quanto você recebeu pelo serviço "${job.service}"? (R$)`, suggested)
    if (v === null) return
    const cents = parseMoney(v)
    if (cents <= 0) { notify('Coloca o valor recebido para salvar.'); return }
    const method = prompt('Como recebeu? Pix, dinheiro ou cartão', job.payMethod || 'Pix') || 'Pix'
    update(receive(job, cents, todayISO(), method))
    notify(`💰 Recebeu ${brl(cents)} — entrou como receita de Trabalho Autônomo, separado do salário.`)
  }

  const saveEdit = () => {
    if (!editing) return
    if (!editing.service.trim()) { notify('Coloca o nome do serviço prestado.'); return }
    if (editing.status === 'recebido' && editing.receivedCents > 0 && !editing.txId) {
      update(receive(editing, editing.receivedCents, editing.receivedDate || todayISO(), editing.payMethod || 'Pix'))
    } else update(editing)
    setEditing(null)
    notify('🆓 Serviço atualizado.')
  }

  const remove = (job: FreelancerJob) => {
    if (!confirm(`Excluir o serviço "${job.service}"?${job.txId ? ' A receita dele também sai do Financeiro.' : ''}`)) return
    if (job.txId) {
      const tx = data.txs.find((t) => t.id === job.txId)
      setData({ ...data, txs: data.txs.filter((t) => t.id !== job.txId), accounts: tx ? applyTxToAccounts(data.accounts, tx, -1) : data.accounts })
    }
    setJobs(jobs.filter((j) => j.id !== job.id))
    notify('Serviço excluído.')
  }

  return (
    <section>
      <div className="card hero">
        <small>🆓 TRABALHO AUTÔNOMO</small>
        <h2>Freelancer</h2>
        <p>Serviço por diária ou projeto, sem patrão fixo: chamou, fez, recebeu.</p>
        <p className="hint">Registra aqui qualquer serviço: nome do serviço prestado, valor, data e horário. Fica separado do salário e da diária da empresa.</p>
      </div>

      <div className="grid2">
        <div className="card"><small>💰 Recebido neste mês</small><strong className="green">{brl(totals.receivedMonthCents)}</strong>
          <small>{totals.jobsReceivedMonth} serviço(s) · {hoursLabel(totals.minutesMonth)} trabalhadas · lucro {brl(totals.profitMonthCents)} (já tirando custos de {brl(totals.costsMonthCents)})</small></div>
        <div className="card"><small>⏳ A receber</small><strong className="orange">{brl(totals.pendingCents)}</strong>
          <small>{totals.agendados} agendado(s)/orçamento · {totals.concluidosAReceber} concluído(s) esperando pagamento</small></div>
        <div className="card"><small>📆 Recebido no ano ({year})</small><strong>{brl(totals.receivedYearCents)}</strong>
          <small>Soma na barra do limite anual do autônomo, sem misturar com salário.</small></div>
        <div className="card"><small>🧾 Serviços registrados</small><strong>{jobs.length}</strong>
          <small>{jobs.length === 0 ? 'Nenhum ainda — quando chamarem, cadastra abaixo.' : 'Toque em Editar para corrigir qualquer valor.'}</small></div>
      </div>

      <div className="card">
        <h3>➕ Novo serviço freelancer</h3>
        <label>Nome do serviço prestado<input value={service} onChange={(e) => setService(e.target.value)} placeholder="Ex.: garçom em buffet, ajudante, entrega, estoque…" /></label>
        <label>Quem chamou / contratou (opcional)<input value={client} onChange={(e) => setClient(e.target.value)} placeholder="Ex.: Buffet Silva, Dona Maria…" /></label>
        <div className="grid2">
          <label>📅 Data do serviço<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <label>💰 Valor combinado (R$)<input inputMode="decimal" value={agreed} onChange={(e) => setAgreed(e.target.value)} placeholder="Ex.: 150,00 — ou vazio: a combinar" /></label>
        </div>
        <div className="grid2">
          <label>🕐 Horário de início<input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} /></label>
          <label>🕐 Horário de término<input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} /></label>
        </div>
        {startTime && endTime && <p className="hint">⏱️ Duração: <b>{freelancerHoursLabel({ startTime, endTime })}</b></p>}
        <label>📍 Local do serviço (opcional)<input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Ex.: Sapopemba, São Paulo" /></label>
        <label>Situação
          <select value={status} onChange={(e) => setStatus(e.target.value as FreelancerStatus)}>
            {FREELANCER_STATUS.filter(([id]) => id !== 'recebido').map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <button className="primary big" onClick={add}>Salvar serviço 🆓</button>
      </div>

      {jobs.length === 0 && <p className="empty card">Nenhum serviço ainda. Quando alguém chamar, cadastra o nome do serviço, a data e o horário aqui em cima. 👆</p>}
      {sortFreelancer(jobs).map((job) => (
        <div key={job.id} className="card txrow">
          <div className="txmain">
            <strong>🆓 {job.service}{job.client ? ` — ${job.client}` : ''}</strong>
            <small>📅 {fmtDate(job.date)}{job.startTime ? ` · 🕐 ${job.startTime}${job.endTime ? ` às ${job.endTime}` : ''}` : ''}{freelancerHoursLabel(job) ? ` (${freelancerHoursLabel(job)})` : ''}{job.place ? ` · 📍 ${job.place}` : ''}</small>
            <small>{freelancerStatusLabel(job.status)}
              {job.agreedCents ? ` · combinado ${brl(job.agreedCents)}` : ' · valor a combinar'}
              {freelancerPendingCents(job) > 0 ? ` · falta receber ${brl(freelancerPendingCents(job))}` : ''}</small>
            {job.status === 'recebido' && <small className="green">💰 Recebeu {brl(job.receivedCents)} em {fmtDate(job.receivedDate || job.date)}{job.payMethod ? ` · ${job.payMethod}` : ''}
              {job.costsCents ? ` · custos ${brl(job.costsCents)} · lucro ${brl(freelancerProfitCents(job))}` : ''}</small>}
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
          <label>Nome do serviço prestado<input value={editing.service} onChange={(e) => setEditing({ ...editing, service: e.target.value })} /></label>
          <label>Quem chamou / contratou<input value={editing.client || ''} onChange={(e) => setEditing({ ...editing, client: e.target.value || undefined })} /></label>
          <div className="grid2">
            <label>📅 Data do serviço<input type="date" value={editing.date} onChange={(e) => setEditing({ ...editing, date: e.target.value })} /></label>
            <label>💰 Valor combinado (R$)<input inputMode="decimal" defaultValue={moneyInput(editing.agreedCents)}
              onChange={(e) => setEditing({ ...editing, agreedCents: parseMoney(e.target.value) })} /></label>
          </div>
          <div className="grid2">
            <label>🕐 Horário de início<input type="time" value={editing.startTime || ''} onChange={(e) => setEditing({ ...editing, startTime: e.target.value || undefined })} /></label>
            <label>🕐 Horário de término<input type="time" value={editing.endTime || ''} onChange={(e) => setEditing({ ...editing, endTime: e.target.value || undefined })} /></label>
          </div>
          <label>📍 Local do serviço<input value={editing.place || ''} onChange={(e) => setEditing({ ...editing, place: e.target.value || undefined })} /></label>
          <label>Situação<select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as FreelancerStatus })}>
            {FREELANCER_STATUS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
          <div className="grid2">
            <label>💰 Valor recebido (R$)<input inputMode="decimal" defaultValue={moneyInput(editing.receivedCents)}
              onChange={(e) => setEditing({ ...editing, receivedCents: parseMoney(e.target.value) })} /></label>
            <label>Dia do recebimento<input type="date" value={editing.receivedDate || ''} onChange={(e) => setEditing({ ...editing, receivedDate: e.target.value || undefined })} /></label>
          </div>
          <div className="grid2">
            <label>Como recebeu<select value={editing.payMethod || 'Pix'} onChange={(e) => setEditing({ ...editing, payMethod: e.target.value })}>
              {['Pix', 'Dinheiro', 'Cartão', 'Transferência'].map((m) => <option key={m}>{m}</option>)}</select></label>
            <label>Custos: transporte/material (R$)<input inputMode="decimal" defaultValue={moneyInput(editing.costsCents)}
              onChange={(e) => setEditing({ ...editing, costsCents: parseMoney(e.target.value) })} /></label>
          </div>
          <label>📝 Observações<input value={editing.notes || ''} onChange={(e) => setEditing({ ...editing, notes: e.target.value || undefined })} placeholder="Ex.: levar roupa preta, chegar 30 min antes" /></label>
          <div className="row"><button className="primary" onClick={saveEdit}>Salvar</button><button onClick={() => setEditing(null)}>Cancelar</button></div>
        </div>
      )}
    </section>
  )
}
