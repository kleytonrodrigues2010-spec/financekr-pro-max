import { useMemo, useRef, useState } from 'react'
import { brl, monthKey, parseMoney, todayISO, uid, type AppData, type Tx } from './lib'
import {
  AGENTS, LAYOUTS, challengeGoal, challengeTotal, consorcioBid, dueSoon, expiring, financialRadar,
  krScore, monthTrafficLight, purchaseGuardian, replay, salaryMode, subscriptions, timeMoneyHours,
  txsToCsv, type Extras,
} from './improvements'
import { THEMES } from './themes'
import Gestao from './Gestao'
import RadarCdi from './RadarCdi'
import LimiteFiscal from './LimiteFiscal'
import Ideias20 from './Ideias20'
import Ideias40 from './Ideias40'
import type { MasterData } from './master'
import type { Planning2027 } from './planning2027'
import type { Carteira } from './carteira'
import { applyImportacaoUnica, parseImportacaoUnica } from './importacaoUnica'

interface Props {
  data: AppData; setData: (d: AppData) => void
  extras: Extras; setExtras: (e: Extras) => void
  themeId: string; setTheme: (id: string) => void
  planning: Planning2027; setPlanning: (p: Planning2027) => void
  carteira: Carteira; setCarteira: (c: Carteira) => void
  master: MasterData; setMaster: (m: MasterData) => void
  notify: (m: string) => void
}

export default function Melhorias({ data, setData, extras, setExtras, themeId, setTheme, planning, setPlanning, carteira, setCarteira, master, setMaster, notify }: Props) {
  const month = monthKey(todayISO())
  const score = useMemo(() => krScore(data, extras, month), [data, extras, month])
  const light = monthTrafficLight(data, extras, month)
  const salary = salaryMode(data, extras)
  const radar = financialRadar(data.txs)
  const subs = subscriptions(data.txs)
  const soon = dueSoon(data.txs, todayISO())
  const months = replay(data.txs)
  const [buyAmount, setBuyAmount] = useState('')
  const buyCents = parseMoney(buyAmount)
  const guardian = purchaseGuardian(data, extras, buyCents, month)
  const [credit, setCredit] = useState(''); const [bidPct, setBidPct] = useState('30'); const [bidMonths, setBidMonths] = useState('180')
  const bid = consorcioBid(parseMoney(credit), parseFloat(bidPct) || 0, parseInt(bidMonths) || 0)
  const [docName, setDocName] = useState(''); const [docExp, setDocExp] = useState('')
  const [couponName, setCouponName] = useState(''); const [couponCode, setCouponCode] = useState(''); const [couponExp, setCouponExp] = useState('')
  const [roomName, setRoomName] = useState(''); const [roomBudget, setRoomBudget] = useState('')
  const [importQueue, setImportQueue] = useState<Tx[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  const unicaRef = useRef<HTMLInputElement>(null)
  const [unicaResumo, setUnicaResumo] = useState('')

  // 📥 Importação privada ÚNICA: carteira + Pix + faturas + seguro + dívidas
  const onImportacaoUnica = async (file: File) => {
    try {
      const imp = parseImportacaoUnica(await file.text())
      if (!imp) { notify('Esse arquivo não é a importação única privada. Nada foi alterado.'); return }
      const r = applyImportacaoUnica({ data, carteira, master, planning }, imp, todayISO(), uid)
      setData(r.data); setCarteira(r.carteira); setMaster(r.master); setPlanning(r.planning)
      const msg = `✅ Importação única salva neste aparelho: ${r.resumo.saldos} saldo(s) da carteira, ${r.resumo.pix} chave(s) Pix, ${r.resumo.faturas} fatura(s), ${r.resumo.lancamentosNovos} lançamento(s) novo(s)${r.resumo.lancamentosIgnorados ? ` (${r.resumo.lancamentosIgnorados} já existia(m), sem duplicar)` : ''}${r.resumo.consignadoAtualizado ? ', consignado CLT atualizado' : ''}${r.resumo.dividas ? `, ${r.resumo.dividas} dívida(s) parcelada(s) no Planejamento 2027` : ''}${r.resumo.apartamentoAtualizado ? ', obra/evolução atualizadas' : ''}.`
      setUnicaResumo(msg); notify(msg)
    } catch { notify('Não consegui ler esse arquivo. Nada foi alterado.') }
  }

  const speakSummary = () => {
    const text = `Resumo do mês. Seu KR Score é ${score.score} de 1000. ${light.status} Faltam ${salary.daysLeft} dias para o próximo salário e você pode gastar cerca de ${brl(salary.perDayCents)} por dia. ${soon.length ? `Atenção: ${soon.length} conta(s) vencendo em até 3 dias.` : 'Nenhuma conta vencendo nos próximos 3 dias.'}`
    try {
      const u = new SpeechSynthesisUtterance(text); u.lang = 'pt-BR'
      speechSynthesis.cancel(); speechSynthesis.speak(u); notify('🎧 Tocando resumo falado…')
    } catch { notify('Voz não disponível neste aparelho.') }
  }

  const download = (name: string, content: string, type: string) => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name; a.click()
    URL.revokeObjectURL(a.href)
  }

  const onImportFile = async (file: File) => {
    try {
      const text = await file.text()
      let txs: Tx[] = []
      if (file.name.endsWith('.json')) {
        const parsed = JSON.parse(text) as { data?: AppData; txs?: Tx[] }
        txs = parsed.data?.txs || parsed.txs || []
      } else {
        txs = text.split('\n').slice(1).filter(Boolean).map((line) => {
          const [date, type, description, category, value] = line.split(';')
          return { id: uid(), type: (type === 'receita' ? 'receita' : 'despesa') as Tx['type'], description: (description || 'Importado').replace(/"/g, ''), category: (category || 'Outros').replace(/"/g, ''), amountCents: parseMoney(value || '0'), date: date || todayISO(), paid: true, createdAt: new Date().toISOString() }
        }).filter((t) => t.amountCents > 0)
      }
      if (!txs.length) { notify('Não achei lançamentos nesse arquivo.'); return }
      setImportQueue(txs.map((t) => ({ ...t, id: uid() })))
      notify(`📥 ${txs.length} lançamento(s) na fila de revisão. Confira antes de salvar.`)
    } catch { notify('Não consegui ler esse arquivo. Use CSV ou JSON do FinanceKR.') }
  }

  const confirmImport = () => {
    const existing = new Set(data.txs.map((t) => `${t.description}|${t.amountCents}|${t.date}`))
    const fresh = importQueue.filter((t) => !existing.has(`${t.description}|${t.amountCents}|${t.date}`))
    setData({ ...data, txs: [...fresh, ...data.txs] }); setImportQueue([])
    notify(`✅ ${fresh.length} lançamento(s) importado(s)${importQueue.length - fresh.length ? `, ${importQueue.length - fresh.length} duplicado(s) ignorado(s)` : ''}.`)
  }

  const toggleWeek = (w: number) => setExtras({ ...extras, challengeWeeks: extras.challengeWeeks.includes(w) ? extras.challengeWeeks.filter((x) => x !== w) : [...extras.challengeWeeks, w].sort((a, b) => a - b) })

  return (
    <section>
      <div className="card hero">
        <small>📥 Importação única privada</small>
        <h2>Carteira + Pix + faturas + seguro + dívidas</h2>
        <p className="hint">Um arquivo só, uma vez: saldos da Carteira KR, chaves Pix, previsão de faturas, seguro-desemprego, consignado CLT e dívidas parceladas entram salvos neste aparelho, sem duplicar. Depois é só alterar na tela de cada um — salva automaticamente.</p>
        <button className="primary big" onClick={() => unicaRef.current?.click()}>📥 Importar tudo de uma vez</button>
        <input ref={unicaRef} type="file" accept=".json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void onImportacaoUnica(f); e.target.value = '' }} />
        {unicaResumo && <p>{unicaResumo}</p>}
      </div>

      <LimiteFiscal data={data} extras={extras} setExtras={setExtras} master={master} notify={notify} />

      <div className="card hero"><small>✨ 20 Melhorias</small><h2>KR Score {score.score}<span className="score-max">/1000</span></h2>
        {score.parts.map((p) => <div key={p.label} className="barrow"><span>{p.label}</span><div className="bar small"><span style={{ width: `${(p.points / p.max) * 100}%` }} /></div><b>{p.points}</b></div>)}
        <p className="hint">Calculado dos seus dados reais: reserva, mês, contas em dia e limite.</p>
      </div>

      <Gestao data={data} extras={extras} setExtras={setExtras} planning={planning} notify={notify} />

      <RadarCdi extras={extras} setExtras={setExtras} notify={notify} />

      <Ideias40 data={data} extras={extras} setExtras={setExtras} master={master} planning={planning} notify={notify} />

      <Ideias20 data={data} setData={setData} extras={extras} setExtras={setExtras} master={master} setMaster={setMaster} planning={planning} notify={notify} />

      <div className="grid2">
        <div className="card"><h3>🚦 Semáforo do Mês</h3><strong className="big-num">{light.pct}%</strong><p>{light.status}</p></div>
        <div className="card"><h3>💼 Modo Salário</h3><p>Próximo salário em <b>{salary.daysLeft} dia(s)</b></p><p>Quanto posso gastar por dia: <b className="green">{brl(salary.perDayCents)}</b></p>
          <label>Dia do salário<input type="number" min={1} max={28} value={extras.salaryDay} onChange={(e) => setExtras({ ...extras, salaryDay: parseInt(e.target.value) || 5 })} /></label></div>
      </div>

      <div className="card"><h3>🛡️ Posso comprar isso? (Purchase Guardian + Time Money)</h3>
        <div className="grid2">
          <label>Valor da compra (R$)<input inputMode="decimal" value={buyAmount} onChange={(e) => setBuyAmount(e.target.value)} placeholder="199,90" /></label>
          <label>Você ganha por hora (R$)<input inputMode="decimal" defaultValue={extras.hourlyCents ? (extras.hourlyCents / 100).toFixed(2).replace('.', ',') : ''} onChange={(e) => setExtras({ ...extras, hourlyCents: parseMoney(e.target.value) })} placeholder="15,00" /></label>
        </div>
        {buyCents > 0 && <p>{guardian.verdict}<br />Saldo depois: <b>{brl(guardian.after)}</b>{extras.monthlyLimitCents > 0 && <> · limite mensal ficaria em <b>{guardian.limitUse}%</b></>}{extras.hourlyCents > 0 && <><br />⏰ Isso custa <b>{timeMoneyHours(buyCents, extras.hourlyCents).toFixed(1)} horas</b> do seu trabalho.</>}</p>}
      </div>

      <div className="card"><h3>📡 Financial Radar + assinaturas</h3>
        {radar.length === 0 && subs.length === 0 && <p className="empty">Nenhum alerta. Duplicatas e assinaturas aparecem aqui conforme você lança.</p>}
        {radar.map((a) => <p key={a}>⚠️ {a}</p>)}
        {subs.map((s) => <p key={s.name}>🔁 <b>{s.name}</b> — {brl(s.cents)}/mês ({s.months} mês/meses detectado(s))</p>)}
      </div>

      <div className="card"><h3>⏰ Alerta de fatura — vence em até 3 dias</h3>
        {soon.length === 0 ? <p className="empty">🟢 Nenhuma despesa vencendo nos próximos 3 dias.</p> : soon.map((t) => <p key={t.id}>🟠 <b>{t.description}</b> — {brl(t.amountCents)} · vence {(t.dueDate || t.date).split('-').reverse().join('/')}</p>)}
      </div>

      <div className="card"><h3>🎬 KR Replay — últimos 6 meses</h3>
        {months.map((m) => <div key={m.month} className="barrow"><span>{m.month.split('-').reverse().join('/')}</span><b className="green">+{brl(m.receitas)}</b><b className="red">−{brl(m.despesas)}</b><b>{brl(m.saldo)}</b></div>)}
      </div>

      <div className="card"><h3>🤝 Simulador de lance do consórcio</h3>
        <div className="grid2">
          <label>Carta de crédito (R$)<input inputMode="decimal" value={credit} onChange={(e) => setCredit(e.target.value)} placeholder="100.000,00" /></label>
          <label>Lance (%)<input type="number" value={bidPct} onChange={(e) => setBidPct(e.target.value)} /></label>
          <label>Prazo (meses)<input type="number" value={bidMonths} onChange={(e) => setBidMonths(e.target.value)} /></label>
        </div>
        {parseMoney(credit) > 0 && <p>Lance: <b>{brl(bid.bidCents)}</b> · saldo devedor estimado: <b>{brl(bid.remainingCents)}</b> · parcela média estimada: <b>{brl(bid.monthlyCents)}</b>. <span className="hint">Estimativa simples, sem taxas — confira no contrato.</span></p>}
      </div>

      <div className="card"><h3>🏠 Reforma por cômodo</h3>
        {extras.rooms.length === 0 && <p className="empty">Nenhum cômodo ainda. Adicione cozinha, banheiro, sala… com orçamento.</p>}
        {extras.rooms.map((r) => <div key={r.id}><div className="txrow"><span><b>{r.name}</b><br /><small>{brl(r.spentCents)} de {brl(r.budgetCents)}</small></span>
          <span className="row small"><button onClick={() => { const v = prompt(`Gastei quanto em ${r.name}? (R$)`); if (v) setExtras({ ...extras, rooms: extras.rooms.map((x) => x.id === r.id ? { ...x, spentCents: x.spentCents + parseMoney(v) } : x) }) }}>+ Gasto</button>
          <button onClick={() => setExtras({ ...extras, rooms: extras.rooms.filter((x) => x.id !== r.id) })}>Excluir</button></span></div>
          <div className="bar"><span style={{ width: `${r.budgetCents ? Math.min(100, (r.spentCents / r.budgetCents) * 100) : 0}%` }} /></div></div>)}
        <div className="grid2"><label>Cômodo<input value={roomName} onChange={(e) => setRoomName(e.target.value)} placeholder="Cozinha" /></label>
          <label>Orçamento (R$)<input inputMode="decimal" value={roomBudget} onChange={(e) => setRoomBudget(e.target.value)} placeholder="5.000,00" /></label></div>
        <button className="primary" onClick={() => { if (roomName.trim()) { setExtras({ ...extras, rooms: [...extras.rooms, { id: uid(), name: roomName.trim(), budgetCents: parseMoney(roomBudget), spentCents: 0 }] }); setRoomName(''); setRoomBudget('') } }}>Adicionar cômodo</button>
      </div>

      <div className="card"><h3>🔐 Safe Box — documentos e validades</h3>
        {extras.docs.length === 0 && <p className="empty">Nenhum documento. Cadastre CNH, RG, seguro da moto… com a validade.</p>}
        {extras.docs.map((d) => <p key={d.id}>📄 <b>{d.name}</b> — vence {d.expires ? d.expires.split('-').reverse().join('/') : '—'} <button onClick={() => setExtras({ ...extras, docs: extras.docs.filter((x) => x.id !== d.id) })}>Excluir</button></p>)}
        {expiring(extras.docs, todayISO()).length > 0 && <p className="orange">⚠️ Documento vencendo em até 30 dias!</p>}
        <div className="grid2"><label>Documento<input value={docName} onChange={(e) => setDocName(e.target.value)} placeholder="CNH" /></label>
          <label>Validade<input type="date" value={docExp} onChange={(e) => setDocExp(e.target.value)} /></label></div>
        <button className="primary" onClick={() => { if (docName.trim()) { setExtras({ ...extras, docs: [...extras.docs, { id: uid(), name: docName.trim(), expires: docExp }] }); setDocName(''); setDocExp('') } }}>Guardar no Safe Box</button>
      </div>

      <div className="grid2">
        <div className="card"><h3>🏍️ Revisão da moto</h3>
          <label>KM atual<input type="number" value={extras.motoKm || ''} onChange={(e) => setExtras({ ...extras, motoKm: parseInt(e.target.value) || 0 })} placeholder="12500" /></label>
          <label>Próxima revisão (KM)<input type="number" value={extras.motoNextReviewKm || ''} onChange={(e) => setExtras({ ...extras, motoNextReviewKm: parseInt(e.target.value) || 0 })} placeholder="15000" /></label>
          {extras.motoNextReviewKm > 0 && <p>{extras.motoKm >= extras.motoNextReviewKm ? '🔴 Revisão vencida!' : `🟢 Faltam ${extras.motoNextReviewKm - extras.motoKm} km para a revisão.`}</p>}
        </div>
        <div className="card"><h3>🎧 Resumo falado</h3><p className="hint">Ouça o resumo do mês em português, igual audiobook.</p>
          <button className="primary big" onClick={speakSummary}>▶️ Ouvir resumo da semana</button></div>
      </div>

      <div className="card"><h3>📅 Desafio 52 semanas</h3>
        <p>Guardado: <b className="green">{brl(challengeTotal(extras.challengeWeeks))}</b> de {brl(challengeGoal())} · {extras.challengeWeeks.length}/52 semanas</p>
        <div className="weeks">{Array.from({ length: 52 }, (_, i) => i + 1).map((w) => (
          <button key={w} className={extras.challengeWeeks.includes(w) ? 'week done' : 'week'} onClick={() => toggleWeek(w)} title={`Semana ${w}: guardar ${brl(w * 100)}`}>{w}</button>
        ))}</div>
        <p className="hint">Semana 1 guarda R$ 1, semana 2 guarda R$ 2… toque para marcar.</p>
      </div>

      <div className="card"><h3>🎟️ Cupons e cashback</h3>
        {extras.coupons.length === 0 && <p className="empty">Nenhum cupom guardado ainda.</p>}
        {extras.coupons.map((c) => <p key={c.id}>🎟️ <b>{c.name}</b> — código <b>{c.code}</b>{c.expires ? ` · até ${c.expires.split('-').reverse().join('/')}` : ''} <button onClick={() => setExtras({ ...extras, coupons: extras.coupons.filter((x) => x.id !== c.id) })}>Excluir</button></p>)}
        <div className="grid2"><label>Loja / cupom<input value={couponName} onChange={(e) => setCouponName(e.target.value)} placeholder="Shopee 10%" /></label>
          <label>Código<input value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="KR10" /></label>
          <label>Validade<input type="date" value={couponExp} onChange={(e) => setCouponExp(e.target.value)} /></label></div>
        <button className="primary" onClick={() => { if (couponName.trim()) { setExtras({ ...extras, coupons: [...extras.coupons, { id: uid(), name: couponName.trim(), code: couponCode.trim(), expires: couponExp }] }); setCouponName(''); setCouponCode(''); setCouponExp('') } }}>Guardar cupom</button>
      </div>

      <div className="card"><h3>🤖 Central de agentes</h3>
        <div className="agents">{AGENTS.map(([emoji, name, desc]) => (
          <button key={name} className="agent" onClick={() => notify(`${emoji} ${name}: ${desc}. Peça para a Pipa no chat!`)}><span>{emoji}</span><b>{name}</b><small>{desc}</small></button>
        ))}</div>
      </div>

      <div className="card"><h3>📥 Importar / exportar</h3>
        <div className="row">
          <button onClick={() => fileRef.current?.click()}>Importar CSV/JSON</button>
          <button onClick={() => download(`financekr-lancamentos-${todayISO()}.csv`, txsToCsv(data.txs), 'text/csv')}>Exportar CSV</button>
          <button onClick={() => download(`financekr-backup-${todayISO()}.json`, JSON.stringify({ app: 'financekr-pro-max', version: 1, data, extras }, null, 2), 'application/json')}>Exportar JSON</button>
          <input ref={fileRef} type="file" accept=".csv,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void onImportFile(f); e.target.value = '' }} />
        </div>
        {importQueue.length > 0 && <div><p>🔎 Fila de revisão: <b>{importQueue.length}</b> lançamento(s). Nada foi salvo ainda.</p>
          {importQueue.slice(0, 5).map((t) => <p key={t.id}><small>{t.date} · {t.description} · {brl(t.amountCents)}</small></p>)}
          <div className="row"><button className="primary" onClick={confirmImport}>Salvar importados</button><button onClick={() => setImportQueue([])}>Cancelar</button></div></div>}
        <p className="hint">PDF, Excel, OFX e fotos de comprovante entram nas próximas fases com revisão antes de salvar.</p>
      </div>

      <div className="card"><h3>🎨 Temas e layouts</h3>
        <p className="hint">{THEMES.length} temas, incluindo os das suas referências e os recuperados.</p>
        <div className="themes">{THEMES.map((t) => (
          <button key={t.id} className={themeId === t.id ? 'theme active' : 'theme'} style={{ background: t.surface, color: t.text, borderColor: t.accent }} onClick={() => setTheme(t.id)}>
            <span>{t.emoji}</span><small>{t.name}</small></button>
        ))}</div>
        <h3 style={{ marginTop: 16 }}>🧩 Layout</h3>
        <div className="segmented">{LAYOUTS.map((l) => (
          <button key={l.id} className={extras.layout === l.id ? 'active' : ''} onClick={() => setExtras({ ...extras, layout: l.id })}>{l.name}</button>
        ))}</div>
      </div>
    </section>
  )
}
