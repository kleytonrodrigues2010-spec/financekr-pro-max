import { useEffect, useMemo, useRef, useState } from 'react'
import { brl, monthKey, parseMoney, playSound, todayISO, uid, type AppData } from './lib'
import type { Extras } from './improvements'
import type { Planning2027 } from './planning2027'
import {
  CHALLENGE7, GESTAO_IDEAS, bestPrice, challenge7Progress, envelopesDoMes, monthlyReportHtml,
  normalizeGestao, previsaoSaldo, quitarDivida, radarVencimentos, resumoGasparzinho,
  shouldAutoBackup, unitPriceCents, vaultAlerts, type GestaoState,
} from './gestao'
import { scanImage } from './ocr'

interface Props {
  data: AppData; extras: Extras; setExtras: (e: Extras) => void
  planning: Planning2027; notify: (m: string) => void
}

const fmtDate = (iso: string) => iso.split('-').reverse().join('/')

export default function Gestao({ data, extras, setExtras, planning, notify }: Props) {
  const today = todayISO()
  const month = monthKey(today)
  const g = normalizeGestao(extras.gestao)
  const setG = (patch: Partial<GestaoState>) => setExtras({ ...extras, gestao: { ...g, ...patch } })

  const radar = useMemo(() => radarVencimentos(data, planning, today, 30), [data, planning, today])
  const prev = useMemo(() => previsaoSaldo(data, planning, today), [data, planning, today])
  const debt = useMemo(() => quitarDivida(planning, g.debtExtraCents), [planning, g.debtExtraCents])
  const envelopes = useMemo(() => envelopesDoMes(data, g.envelopes, month), [data, g.envelopes, month])
  const alerts = vaultAlerts(g.vault, today)
  const resumo = useMemo(() => resumoGasparzinho(data, planning, today), [data, planning, today])
  const ch7 = challenge7Progress(g)

  const [extraInput, setExtraInput] = useState('')
  const [envCat, setEnvCat] = useState('Mercado'); const [envValue, setEnvValue] = useState('')
  const [prod, setProd] = useState(''); const [store, setStore] = useState('')
  const [price, setPrice] = useState(''); const [qty, setQty] = useState('1'); const [unit, setUnit] = useState('un')
  const [docName, setDocName] = useState(''); const [docKind, setDocKind] = useState('Documento')
  const [docExp, setDocExp] = useState(''); const [docNote, setDocNote] = useState('')
  const pricePhotoRef = useRef<HTMLInputElement>(null)
  const backupDone = useRef(false)

  const downloadBackup = (auto = false) => {
    const payload = { app: 'financekr-pro-max', version: 9, exportedAt: new Date().toISOString(), data, extras, planning2027: planning }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = `financekr-backup-${today}.json`; a.click()
    URL.revokeObjectURL(a.href)
    setG({ lastBackupAt: new Date().toISOString() })
    notify(auto ? '💾 Backup automático gerado (arquivo baixado).' : '💾 Backup baixado! Guarde no e-mail ou nuvem.')
  }

  // Backup automático: snapshot local semanal + download quando abrir esta tela.
  useEffect(() => {
    if (backupDone.current || !shouldAutoBackup(g, new Date().toISOString())) return
    backupDone.current = true
    try {
      localStorage.setItem('financekr-auto-backup', JSON.stringify({ at: new Date().toISOString(), data, extras, planning2027: planning }))
    } catch { /* aparelho sem espaço: segue só com o download manual */ }
    setG({ lastBackupAt: new Date().toISOString() })
    notify('💾 Backup automático salvo neste aparelho (snapshot semanal).')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openReport = () => {
    const html = monthlyReportHtml(data, planning, month, today)
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
    const w = window.open(url, '_blank')
    if (!w) { // iPhone pode bloquear janela nova: baixa o arquivo do relatório
      const a = document.createElement('a'); a.href = url; a.download = `financekr-relatorio-${month}.html`; a.click()
      notify('📄 Relatório baixado — abra e use Compartilhar → Salvar em PDF.')
    } else notify('📄 Relatório aberto — toque em imprimir/compartilhar para salvar em PDF.')
  }

  const speakResumo = () => {
    try {
      const u = new SpeechSynthesisUtterance(resumo); u.lang = 'pt-BR'
      speechSynthesis.cancel(); speechSynthesis.speak(u); notify('👻 Gasparzinho falando…')
    } catch { notify('Voz não disponível neste aparelho — leia o resumo na tela.') }
  }

  const onPricePhoto = async (file: File) => {
    const dataUrl = await new Promise<string>((res, rej) => {
      const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(file)
    })
    notify('🏷️ Lendo a etiqueta de preço…')
    const result = await scanImage(dataUrl)
    const first = result.items[0]
    if (first) {
      setProd(first.name); setPrice((first.amountCents / 100).toFixed(2).replace('.', ','))
      notify(`🏷️ Achei: ${first.name} — ${brl(first.amountCents)}. Confira e salve.`)
    } else notify('Não consegui ler o preço na foto. Digite manualmente abaixo.')
  }

  const products = [...new Set(g.prices.map((p) => p.product))]

  return (
    <>
      <div className="card hero"><small>💰 Gestão Financeira</small>
        <h2>10 Ideias Novas 👻</h2>
        <div className="agents">{GESTAO_IDEAS.map(([emoji, name]) => (
          <span key={name} className="agent"><span>{emoji}</span><small>{name}</small></span>
        ))}</div>
        <p className="hint">Tudo calculado dos seus dados reais: lançamentos, contas, caixinhas e Planejamento 2027.</p>
      </div>

      <div className="card"><h3>📡 1. Radar de Vencimentos</h3>
        {radar.length === 0 ? <p className="empty">🟢 Nenhum vencimento nos próximos 30 dias.</p> :
          radar.slice(0, 12).map((r, i) => (
            <p key={`${r.name}-${r.dueDate}-${i}`}>
              {r.status === 'vencido' ? '🔴' : r.status === 'hoje' ? '🟠' : r.status === 'urgente' ? '🟡' : '🔵'}{' '}
              <b>{r.name}</b> — {brl(r.amountCents)} · {r.daysLeft < 0 ? `venceu há ${-r.daysLeft} dia(s)` : r.daysLeft === 0 ? 'vence HOJE' : `em ${r.daysLeft} dia(s)`} ({fmtDate(r.dueDate)})
              <br /><small>{r.source}</small>
            </p>
          ))}
        <p className="hint">Total no radar (30 dias): <b>{brl(radar.reduce((s, r) => s + r.amountCents, 0))}</b></p>
      </div>

      <div className="card"><h3>🔮 2. Previsão de Saldo</h3>
        <p>Saldo nas contas: <b>{brl(prev.balance)}</b><br />
          A pagar até o fim do mês: <b className="red">−{brl(prev.aPagar)}</b>
          {prev.aReceber > 0 && <><br />A receber: <b className="green">+{brl(prev.aReceber)}</b></>}
          <br />Previsão no fim do mês: <b className={prev.projected < 0 ? 'red' : 'green'}>{brl(prev.projected)}</b>
          <br />Dá cerca de <b>{brl(prev.perDayCents)} por dia</b> nos próximos {prev.daysLeft} dia(s).</p>
        <p>{prev.status}</p>
      </div>

      <div className="card"><h3>🧠 3. Quitar Dívida Inteligente</h3>
        {debt.debts.length === 0 ? <p className="empty">🎉 Nenhuma dívida parcelada aberta no Planejamento 2027.</p> : <>
          <p>Total restante: <b>{brl(debt.totalRemaining)}</b> · parcelas somam <b>{brl(debt.monthlyNow)}/mês</b> · quita em até <b>{debt.monthsNow} mês(es)</b>.</p>
          {debt.debts.map((d, i) => (
            <p key={d.itemId}>{i === 0 ? '🎯' : '•'} <b>{d.name}</b> — faltam {d.remainingInstallments}× de {brl(d.amountCents)} = {brl(d.remainingCents)} ({d.progressPct}% pago){i === 0 ? ' ← quite esta primeiro (menor saldo)' : ''}</p>
          ))}
          <label>Guardar extra por mês para quitar (R$)
            <input inputMode="decimal" value={extraInput} placeholder="100,00"
              onChange={(e) => { setExtraInput(e.target.value); setG({ debtExtraCents: parseMoney(e.target.value) }) }} /></label>
          {g.debtExtraCents > 0 && <p>Com <b>{brl(g.debtExtraCents)}/mês</b> a mais: quita em <b>{debt.monthsWithExtra} mês(es)</b>
            {debt.monthsSaved > 0 ? <> — <b className="green">{debt.monthsSaved} mês(es) antes!</b></> : ' (mesmo prazo, mas com folga no fim).'}</p>}
          <p className="hint">Método bola de neve: quite a menor primeiro e jogue a parcela dela na próxima.</p>
        </>}
      </div>

      <div className="card"><h3>✉️ 4. Envelopes do Mês</h3>
        {envelopes.length === 0 && <p className="empty">Defina um orçamento por categoria e acompanhe o gasto real do mês.</p>}
        {envelopes.map((e) => (
          <div key={e.category}>
            <div className="txrow"><span><b>{e.category}</b><br />
              <small>{brl(e.spentCents)}{e.budgetCents > 0 ? ` de ${brl(e.budgetCents)} · ${e.leftCents >= 0 ? `sobram ${brl(e.leftCents)}` : `passou ${brl(-e.leftCents)}`}` : ' · sem envelope definido'}</small></span>
              {e.budgetCents > 0 && <b className={e.pct > 100 ? 'red' : e.pct > 80 ? 'orange' : 'green'}>{e.pct}%</b>}</div>
            {e.budgetCents > 0 && <div className="bar"><span style={{ width: `${Math.min(100, e.pct)}%` }} /></div>}
          </div>
        ))}
        <div className="grid2">
          <label>Categoria<input value={envCat} onChange={(e) => setEnvCat(e.target.value)} placeholder="Mercado" /></label>
          <label>Envelope do mês (R$)<input inputMode="decimal" value={envValue} onChange={(e) => setEnvValue(e.target.value)} placeholder="600,00" /></label>
        </div>
        <button className="primary" onClick={() => {
          if (!envCat.trim() || parseMoney(envValue) <= 0) { notify('Informe categoria e valor do envelope.'); return }
          setG({ envelopes: { ...g.envelopes, [envCat.trim()]: parseMoney(envValue) } }); setEnvValue('')
          notify(`✉️ Envelope de ${envCat.trim()} definido.`)
        }}>Definir envelope</button>
      </div>

      <div className="card"><h3>🏷️ 5. Scanner de Preços</h3>
        <p className="hint">Fotografe a etiqueta ou digite: o app compara o preço por unidade e mostra a loja mais barata.</p>
        <button onClick={() => pricePhotoRef.current?.click()}>📷 Fotografar etiqueta</button>
        <input ref={pricePhotoRef} type="file" accept="image/*" capture="environment" hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void onPricePhoto(f); e.target.value = '' }} />
        <div className="grid2">
          <label>Produto<input value={prod} onChange={(e) => setProd(e.target.value)} placeholder="Arroz 5kg" /></label>
          <label>Loja<input value={store} onChange={(e) => setStore(e.target.value)} placeholder="Mercado X" /></label>
          <label>Preço (R$)<input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="24,90" /></label>
          <label>Quantidade<input inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
          <label>Unidade<select value={unit} onChange={(e) => setUnit(e.target.value)}>
            <option value="un">unidade</option><option value="kg">kg</option><option value="g">g</option>
            <option value="L">litro</option><option value="ml">ml</option></select></label>
        </div>
        <button className="primary" onClick={() => {
          if (!prod.trim() || parseMoney(price) <= 0) { notify('Informe produto e preço.'); return }
          setG({ prices: [{ id: uid(), product: prod.trim(), store: store.trim() || 'Loja', priceCents: parseMoney(price), qty: parseFloat(qty.replace(',', '.')) || 1, unit, date: today }, ...g.prices] })
          setPrice(''); notify('🏷️ Preço guardado para comparar.')
        }}>Guardar preço</button>
        {products.map((p) => {
          const best = bestPrice(g.prices, p)
          return <div key={p}><p><b>{p}</b>{best && <> — mais barato: <b className="green">{best.store} · {brl(best.priceCents)}</b> ({brl(unitPriceCents(best))}/{best.unit})</>}</p>
            {g.prices.filter((x) => x.product === p).map((x) => (
              <p key={x.id}><small>{x.store} · {brl(x.priceCents)} · {x.qty}{x.unit} · {brl(unitPriceCents(x))}/{x.unit} · {fmtDate(x.date)}</small>{' '}
                <button onClick={() => setG({ prices: g.prices.filter((y) => y.id !== x.id) })}>Excluir</button></p>
            ))}</div>
        })}
      </div>

      <div className="card"><h3>🔐 6. Cofre de Documentos</h3>
        {alerts.length > 0 && <p className="orange">⚠️ {alerts.length} documento(s) vencendo em até 30 dias: {alerts.map((d) => d.name).join(', ')}.</p>}
        {g.vault.length === 0 && <p className="empty">Guarde aqui CNH, RG, contrato do apartamento, seguro da moto… com validade e lembrete.</p>}
        {g.vault.map((d) => (
          <p key={d.id}>📄 <b>{d.name}</b> <small>({d.kind})</small>{d.expires ? ` · vence ${fmtDate(d.expires)}` : ''}{d.note ? ` · ${d.note}` : ''}{' '}
            <button onClick={() => setG({ vault: g.vault.filter((x) => x.id !== d.id) })}>Excluir</button></p>
        ))}
        <div className="grid2">
          <label>Documento<input value={docName} onChange={(e) => setDocName(e.target.value)} placeholder="CNH" /></label>
          <label>Tipo<select value={docKind} onChange={(e) => setDocKind(e.target.value)}>
            <option>Documento</option><option>Contrato</option><option>Seguro</option><option>Garantia</option><option>Outro</option></select></label>
          <label>Validade<input type="date" value={docExp} onChange={(e) => setDocExp(e.target.value)} /></label>
          <label>Onde está / observação<input value={docNote} onChange={(e) => setDocNote(e.target.value)} placeholder="Pasta azul, gaveta…" /></label>
        </div>
        <button className="primary" onClick={() => {
          if (!docName.trim()) { notify('Informe o nome do documento.'); return }
          setG({ vault: [...g.vault, { id: uid(), name: docName.trim(), kind: docKind, expires: docExp, note: docNote.trim() }] })
          setDocName(''); setDocExp(''); setDocNote(''); notify('🔐 Documento guardado no cofre.')
        }}>Guardar no cofre</button>
        <p className="hint">O cofre guarda nome, validade e onde está — não envie foto de documento para lugares públicos.</p>
      </div>

      <div className="grid2">
        <div className="card"><h3>📄 7. Relatório Mensal em PDF</h3>
          <p className="hint">Receitas, despesas, categorias, vencimentos e lançamentos de {month.split('-').reverse().join('/')}.</p>
          <button className="primary big" onClick={openReport}>Gerar relatório do mês</button></div>
        <div className="card"><h3>💾 8. Backup Automático</h3>
          <label className="row"><input type="checkbox" checked={g.autoBackup}
            onChange={(e) => setG({ autoBackup: e.target.checked })} /> Snapshot automático semanal neste aparelho</label>
          <p className="hint">{g.lastBackupAt ? `Último backup: ${fmtDate(g.lastBackupAt.slice(0, 10))}.` : 'Nenhum backup ainda.'} Baixe o arquivo de vez em quando e guarde no e-mail/nuvem.</p>
          <button className="primary" onClick={() => downloadBackup()}>Baixar backup agora</button></div>
      </div>

      <div className="card"><h3>🔥 9. Desafio 7 Dias</h3>
        <p>Progresso: <b>{ch7.done}/7 dias · {ch7.pct}%</b>{ch7.complete ? ' 🏆 Desafio completo!' : ''}</p>
        <div className="bar"><span style={{ width: `${ch7.pct}%` }} /></div>
        {CHALLENGE7.map((task, i) => {
          const day = i + 1
          const done = g.challenge7Days.includes(day)
          return <p key={day}><button className={done ? 'week done' : 'week'} onClick={() => {
            const days = done ? g.challenge7Days.filter((d) => d !== day) : [...g.challenge7Days, day].sort((a, b) => a - b)
            setG({ challenge7Days: days, challenge7Start: g.challenge7Start || today })
            if (!done) playSound('meta')
          }}>{done ? '✓' : day}</button> <b>Dia {day}:</b> {task}</p>
        })}
        {g.challenge7Days.length > 0 && <button onClick={() => setG({ challenge7Days: [], challenge7Start: '' })}>Reiniciar desafio</button>}
      </div>

      <div className="card"><h3>👻 10. Resumo do Gasparzinho</h3>
        <p>{resumo}</p>
        <div className="row">
          <button className="primary" onClick={speakResumo}>🎧 Ouvir resumo</button>
          <button onClick={() => { void navigator.clipboard?.writeText(resumo); notify('📋 Resumo copiado.') }}>Copiar resumo</button>
        </div>
      </div>
    </>
  )
}
