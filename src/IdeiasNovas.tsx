import { useEffect, useMemo, useRef, useState } from 'react'
import { brl, parseMoney, todayISO, uid, type AppData } from './lib'
import type { MasterData } from './master'
import {
  PIX_ACCOUNTS, maskPixKey, parsePixKeysImport, pixKeyType, pixPayload, qrMatrix,
  type PixAccountId,
} from './pixqr'
import {
  VISTORIA_ROOMS, bairroRanking, decisionReviewDue, findDuplicates, gasRanking,
  negotiationScript, overtimeAdvice, perHourCents, timerElapsedSec, weekChances,
  type IdeiasNovasState,
} from './ideiasNovas'

const fmtDate = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '')
const clock = (sec: number) => `${String(Math.floor(sec / 3600)).padStart(2, '0')}:${String(Math.floor((sec % 3600) / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`

/** 💡 10 Ideias Novas + 📱 QR Pix — aprovadas pelo Kleyton em 15/12/2026.
 *  Chaves Pix ficam só no aparelho; QR gerado no celular, sem internet. */
export default function IdeiasNovas({ data, master, setMaster, notify }: {
  data: AppData; master: MasterData; setMaster: (m: MasterData) => void; notify: (m: string) => void
}) {
  const st = master.ideiasNovas
  const set = (patch: Partial<IdeiasNovasState>) => setMaster({ ...master, ideiasNovas: { ...st, ...patch } })
  const today = todayISO()

  // ── QR Pix ──
  // Um toque no banco abre o QR: já abre na primeira conta com chave salva.
  const [pixAccount, setPixAccount] = useState<PixAccountId>(() =>
    PIX_ACCOUNTS.find((a) => st.pixKeys[a.id])?.id || 'mercado-pago')
  const [pixAmount, setPixAmount] = useState('')
  const [pixDesc, setPixDesc] = useState('')
  const [pixImportText, setPixImportText] = useState('')
  const pixFileRef = useRef<HTMLInputElement>(null)
  const qrBoxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const savedPixCount = PIX_ACCOUNTS.filter((a) => st.pixKeys[a.id]).length
  const openPixAccount = (id: PixAccountId) => {
    setPixAccount(id)
    if (st.pixKeys[id]) requestAnimationFrame(() =>
      qrBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }
  const importPixKeys = (text: string) => {
    const parsed = parsePixKeysImport(text)
    if (!parsed) {
      notify('⚠️ Não reconheci as chaves. Cola o código privado que a Pipa te mandou, ou linhas tipo “Nubank: sua-chave”.')
      return
    }
    set({
      pixKeys: { ...st.pixKeys, ...parsed.keys },
      ...(parsed.name ? { pixName: parsed.name } : {}),
      ...(parsed.city ? { pixCity: parsed.city } : {}),
    })
    const first = PIX_ACCOUNTS.find((a) => parsed.keys[a.id])
    if (first) setPixAccount(first.id)
    setPixImportText('')
    notify(`🔑 ${Object.keys(parsed.keys).length} chave(s) Pix salvas neste aparelho! Agora é só tocar no banco que o QR abre.`)
  }
  const exportPixKeys = () => {
    const blob = new Blob([JSON.stringify({
      app: 'financekr-pix-import', nome: st.pixName, cidade: st.pixCity, chaves: st.pixKeys,
    }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = 'chaves-pix-privado.json'; a.click()
    URL.revokeObjectURL(a.href)
    notify('⬇️ Arquivo privado das chaves baixado. Guarde só com você!')
  }
  const account = PIX_ACCOUNTS.find((a) => a.id === pixAccount)!
  const key = st.pixKeys[pixAccount] || ''
  const amountCents = parseMoney(pixAmount)
  const payload = useMemo(() => key
    ? pixPayload({ key, name: st.pixName, city: st.pixCity, amountCents, description: pixDesc })
    : '', [key, st.pixName, st.pixCity, amountCents, pixDesc])
  const matrix = useMemo(() => (payload ? qrMatrix(payload) : null), [payload])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !matrix) return
    const quiet = 4; const scale = 10
    const size = (matrix.length + quiet * 2) * scale
    canvas.width = size; canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, size, size)
    ctx.fillStyle = '#000000'
    matrix.forEach((row, y) => row.forEach((v, x) => {
      if (v) ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale)
    }))
  }, [matrix])

  const downloadQR = () => {
    if (!matrix) { notify('Coloca sua chave Pix dessa conta primeiro.'); return }
    const quiet = 4; const scale = 16
    const qrSize = (matrix.length + quiet * 2) * scale
    const canvas = document.createElement('canvas')
    canvas.width = qrSize; canvas.height = qrSize + 190
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#111111'; ctx.textAlign = 'center'
    ctx.font = 'bold 54px Arial'
    ctx.fillText(`Pix ${account.label} — KR`, qrSize / 2, 72)
    ctx.font = '40px Arial'
    ctx.fillText(amountCents > 0 ? brl(amountCents) : 'Valor: quem paga digita', qrSize / 2, 132)
    ctx.fillStyle = '#000000'
    matrix.forEach((row, y) => row.forEach((v, x) => {
      if (v) ctx.fillRect((x + quiet) * scale, 160 + (y + quiet) * scale, scale, scale)
    }))
    ctx.font = '34px Arial'; ctx.fillStyle = '#111111'
    ctx.fillText(st.pixName, qrSize / 2, qrSize + 180)
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = `qr-pix-${pixAccount}${amountCents ? '-' + (amountCents / 100).toFixed(2) : ''}.png`
    a.click()
    notify('📱 QR Pix baixado! Manda a imagem: a pessoa escaneia, coloca o valor e envia.')
  }
  const copyPayload = async () => {
    if (!payload) return
    try { await navigator.clipboard.writeText(payload); notify('📋 Pix copia e cola copiado!') }
    catch { notify('Não consegui copiar — usa o botão de baixar o QR.') }
  }
  const shareReceipt = async () => {
    const text = `🧾 KR — Recibo Pix ${account.label}\n${st.pixName}${amountCents ? `\nValor: ${brl(amountCents)}` : '\nValor a combinar'}\nPix copia e cola:\n${payload}`
    if (navigator.share) { try { await navigator.share({ text }); return } catch { /* cancelou */ } }
    copyPayload()
  }

  // ── 1 Gasolina / 2 Duplicada / 3 Negociador / 4 Bairros ──
  const [gasStation, setGasStation] = useState(''); const [gasPlace, setGasPlace] = useState(''); const [gasPrice, setGasPrice] = useState('')
  const gas = useMemo(() => gasRanking(st.gas, st.tankLiters), [st.gas, st.tankLiters])
  const duplicates = useMemo(() => findDuplicates(data.txs), [data.txs])
  const [negBill, setNegBill] = useState(''); const [negCurrent, setNegCurrent] = useState(''); const [negTarget, setNegTarget] = useState('')
  const [bjBairro, setBjBairro] = useState(''); const [bjReceived, setBjReceived] = useState(''); const [bjHours, setBjHours] = useState(''); const [bjTravel, setBjTravel] = useState('')
  const bairros = useMemo(() => bairroRanking(st.bairroJobs), [st.bairroJobs])

  // ── 5 Cronômetro ──
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!st.timer.running) return
    const t = setInterval(() => setTick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [st.timer.running])
  const elapsed = timerElapsedSec(st.timer)
  const [timerValue, setTimerValue] = useState('')

  // ── 8 Decisões / 9 Semana / 10 Hora extra ──
  const [decTitle, setDecTitle] = useState(''); const [decAmount, setDecAmount] = useState(''); const [decReason, setDecReason] = useState('')
  const week = useMemo(() => weekChances(today), [today])
  const [otGain, setOtGain] = useState(''); const [otHours, setOtHours] = useState(''); const [otSleep, setOtSleep] = useState('')
  const ot = overtimeAdvice(parseMoney(otGain), Number(otHours.replace(',', '.')) || 0, Number(otSleep.replace(',', '.')) || 0)
  const vistoriaDone = VISTORIA_ROOMS.filter((r) => st.vistoria[r]).length

  return (
    <section>
      <div className="card hero">
        <small>💡 IDEIAS NOVAS KR</small>
        <h2>10 Ideias + QR Pix</h2>
        <p>As ideias novas que você aprovou, funcionando com seus dados de verdade.</p>
      </div>

      <div className="card">
        <h3>📱 QR Code Pix — um toque no banco, QR aberto</h3>
        <p className="hint">{savedPixCount
          ? <>✅ <b>{savedPixCount} de {PIX_ACCOUNTS.length} contas prontas.</b> Toca no banco e o QR abre na hora — sem digitar nada. Sem valor, quem recebe o QR digita o valor no banco dele e manda.</>
          : <>Manda suas chaves para a Pipa (qual e-mail/celular é de qual banco) que ela te devolve um <b>código privado</b>: você importa <b>uma vez</b> aqui e depois é só tocar no banco que o QR abre. As chaves ficam <b>só neste aparelho</b>, nunca no código público.</>}</p>
        <div className="grid2">
          {PIX_ACCOUNTS.map((a) => (
            <button key={a.id} className={pixAccount === a.id ? 'primary' : ''} onClick={() => openPixAccount(a.id)}>
              {a.icon} {a.label}{st.pixKeys[a.id] ? ' ✅' : ' — sem chave'}
            </button>
          ))}
        </div>
        {key
          ? <p className="hint">🔑 Chave do {account.label} salva ({pixKeyType(key)}): <b>{maskPixKey(key)}</b></p>
          : <p className="hint">⚠️ {account.label} ainda sem chave salva — importa abaixo ou digita em “Trocar chave na mão”.</p>}
        <details>
          <summary style={{ cursor: 'pointer' }}>📥 Importar minhas chaves Pix (uma vez só)</summary>
          <label>Código privado das chaves
            <textarea rows={4} value={pixImportText} onChange={(e) => setPixImportText(e.target.value)}
              placeholder="Cole aqui o código que a Pipa te enviou…" /></label>
          <div className="row">
            <button className="primary" onClick={() => importPixKeys(pixImportText)}>📥 Importar chaves Pix</button>
            <input ref={pixFileRef} type="file" accept=".json,.txt" hidden
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void f.text().then(importPixKeys)
                e.target.value = ''
              }} />
            <button onClick={() => pixFileRef.current?.click()}>Escolher arquivo</button>
          </div>
          {savedPixCount > 0 && (
            <div className="row">
              <button onClick={exportPixKeys}>⬇️ Baixar arquivo privado das chaves</button>
              <button onClick={() => {
                if (confirm('Apagar todas as chaves Pix salvas deste aparelho?')) {
                  set({ pixKeys: {} }); notify('Chaves Pix apagadas deste aparelho.')
                }
              }}>Apagar chaves</button>
            </div>
          )}
        </details>
        <details>
          <summary style={{ cursor: 'pointer' }}>✏️ Trocar chave na mão ({account.label})</summary>
          <label>🔑 Sua chave Pix do {account.label}
            <input value={key} placeholder="CPF, celular, e-mail ou chave aleatória"
              onChange={(e) => set({ pixKeys: { ...st.pixKeys, [pixAccount]: e.target.value } })} /></label>
        </details>
        <div className="grid2">
          <label>Nome (como no banco)<input value={st.pixName} onChange={(e) => set({ pixName: e.target.value })} /></label>
          <label>Cidade<input value={st.pixCity} onChange={(e) => set({ pixCity: e.target.value })} /></label>
        </div>
        <div className="grid2">
          <label>💰 Valor (opcional)<input inputMode="decimal" value={pixAmount} onChange={(e) => setPixAmount(e.target.value)} placeholder="Vazio = pessoa digita" /></label>
          <label>Descrição (opcional)<input value={pixDesc} onChange={(e) => setPixDesc(e.target.value)} placeholder="Ex.: diária de limpeza" /></label>
        </div>
        {key && matrix ? (
          <>
            <div ref={qrBoxRef} style={{ textAlign: 'center' }}>
              <canvas ref={canvasRef} style={{ width: 260, height: 260, maxWidth: '100%', borderRadius: 12, background: '#fff' }} />
              <p className="hint">{account.icon} {account.label} · {amountCents > 0 ? brl(amountCents) : 'valor livre — quem paga digita'}</p>
            </div>
            <button className="primary" onClick={downloadQR}>⬇️ Baixar QR Pix ({account.label})</button>
            <div className="grid2">
              <button onClick={copyPayload}>📋 Copiar copia e cola</button>
              <button onClick={shareReceipt}>🧾 Recibo + Pix no WhatsApp</button>
            </div>
          </>
        ) : <p className="hint">👆 Importa suas chaves uma vez (acima) e depois cada banco abre o QR com um toque.</p>}
        <p className="hint">🔒 Segurança: confira nome e banco na tela de quem paga antes de confirmar. Nunca mande senha ou código.</p>
      </div>

      <div className="card">
        <h3>⛽ 1. Radar de Gasolina no Trajeto</h3>
        <div className="grid2">
          <label>Posto<input value={gasStation} onChange={(e) => setGasStation(e.target.value)} placeholder="Ex.: Shell da avenida" /></label>
          <label>Bairro / caminho<input value={gasPlace} onChange={(e) => setGasPlace(e.target.value)} placeholder="Ex.: Sapopemba" /></label>
        </div>
        <div className="grid2">
          <label>Preço do litro (R$)<input inputMode="decimal" value={gasPrice} onChange={(e) => setGasPrice(e.target.value)} placeholder="Ex.: 5,89" /></label>
          <label>Tanque (litros)<input inputMode="numeric" value={st.tankLiters} onChange={(e) => set({ tankLiters: Number(e.target.value) || 40 })} /></label>
        </div>
        <button className="primary" onClick={() => {
          if (!gasStation.trim() || !parseMoney(gasPrice)) { notify('Coloca o posto e o preço do litro.'); return }
          set({ gas: [{ id: uid(), station: gasStation.trim(), place: gasPlace.trim(), priceCents: parseMoney(gasPrice), date: today }, ...st.gas] })
          setGasStation(''); setGasPlace(''); setGasPrice('')
        }}>➕ Registrar preço</button>
        {gas.best && <p>🏆 Mais barato: <b>{gas.best.station}</b> {gas.best.place && `(${gas.best.place})`} — {brl(gas.best.priceCents)}/L
          {gas.savingPerTankCents > 0 && <> · economia de <b className="green">{brl(gas.savingPerTankCents)}</b> por tanque vs. o mais caro</>}</p>}
        {gas.sorted.map((g) => (
          <p key={g.id} className="hint">⛽ {g.station} {g.place && `· ${g.place}`} — <b>{brl(g.priceCents)}/L</b> · {fmtDate(g.date)}{' '}
            <button onClick={() => set({ gas: st.gas.filter((x) => x.id !== g.id) })}>🗑️</button></p>
        ))}
      </div>

      <div className="card">
        <h3>🔎 2. Detector de Cobrança Duplicada</h3>
        {duplicates.length === 0
          ? <p className="hint">✅ Nenhuma cobrança repetida encontrada nos seus lançamentos (mesmo valor em até 3 dias).</p>
          : duplicates.map((d, i) => (
            <p key={i}>⚠️ <b>{brl(d.a.amountCents)}</b> — “{d.a.description}” ({fmtDate(d.a.date)}) e “{d.b.description}” ({fmtDate(d.b.date)})
              {d.daysApart === 0 ? ' no mesmo dia' : ` com ${d.daysApart} dia(s) de diferença`}. Confere no banco se cobrou 2x!</p>
          ))}
      </div>

      <div className="card">
        <h3>🤝 3. Negociador de Contas</h3>
        <label>Conta<input value={negBill} onChange={(e) => setNegBill(e.target.value)} placeholder="Ex.: internet, celular, plano…" /></label>
        <div className="grid2">
          <label>Hoje pago (R$)<input inputMode="decimal" value={negCurrent} onChange={(e) => setNegCurrent(e.target.value)} /></label>
          <label>Quero pagar (R$)<input inputMode="decimal" value={negTarget} onChange={(e) => setNegTarget(e.target.value)} /></label>
        </div>
        {negBill && parseMoney(negCurrent) > 0 && (
          <>
            <p className="hint">📋 Roteiro pronto: {negotiationScript(negBill, brl(parseMoney(negCurrent)), brl(parseMoney(negTarget)))}</p>
            <div className="grid2">
              <button onClick={async () => { try { await navigator.clipboard.writeText(negotiationScript(negBill, brl(parseMoney(negCurrent)), brl(parseMoney(negTarget)))); notify('📋 Roteiro copiado!') } catch { notify('Não consegui copiar.') } }}>📋 Copiar roteiro</button>
              <button className="primary" onClick={() => {
                set({ negotiations: [{ id: uid(), bill: negBill.trim(), currentCents: parseMoney(negCurrent), targetCents: parseMoney(negTarget), savedCents: 0, date: today, done: false }, ...st.negotiations] })
                setNegBill(''); setNegCurrent(''); setNegTarget('')
              }}>💾 Salvar negociação</button>
            </div>
          </>
        )}
        {st.negotiations.map((n) => (
          <p key={n.id} className="hint">🤝 {n.bill}: {brl(n.currentCents)} → meta {brl(n.targetCents)}
            {n.done ? <> · ✅ economizou <b className="green">{brl(n.savedCents)}/mês</b></> : <> <button onClick={() => {
              const v = prompt(`Conseguiu! Quanto ficou a conta ${n.bill} por mês? (R$)`, '')
              if (v === null) return
              const novo = parseMoney(v)
              set({ negotiations: st.negotiations.map((x) => x.id === n.id ? { ...x, done: true, savedCents: Math.max(0, n.currentCents - novo) } : x) })
            }}>✅ Consegui</button></>}
            {' '}<button onClick={() => set({ negotiations: st.negotiations.filter((x) => x.id !== n.id) })}>🗑️</button></p>
        ))}
      </div>

      <div className="card">
        <h3>🗺️ 4. Mapa dos Bairros que Pagam</h3>
        <p className="hint">Lucro por hora de cada bairro, já tirando o deslocamento. Assim você escolhe onde vale a pena pegar serviço.</p>
        <label>Bairro<input value={bjBairro} onChange={(e) => setBjBairro(e.target.value)} placeholder="Ex.: Sapopemba, Mooca…" /></label>
        <div className="grid2">
          <label>Recebeu (R$)<input inputMode="decimal" value={bjReceived} onChange={(e) => setBjReceived(e.target.value)} /></label>
          <label>Horas de serviço<input inputMode="decimal" value={bjHours} onChange={(e) => setBjHours(e.target.value)} placeholder="Ex.: 5" /></label>
        </div>
        <label>Custo de deslocamento (R$)<input inputMode="decimal" value={bjTravel} onChange={(e) => setBjTravel(e.target.value)} placeholder="Gasolina, ônibus…" /></label>
        <button className="primary" onClick={() => {
          const minutes = Math.round((Number(bjHours.replace(',', '.')) || 0) * 60)
          if (!bjBairro.trim() || !parseMoney(bjReceived) || !minutes) { notify('Coloca bairro, valor recebido e horas.'); return }
          set({ bairroJobs: [{ id: uid(), bairro: bjBairro.trim(), receivedCents: parseMoney(bjReceived), minutes, travelCents: parseMoney(bjTravel), date: today }, ...st.bairroJobs] })
          setBjBairro(''); setBjReceived(''); setBjHours(''); setBjTravel('')
        }}>➕ Registrar serviço</button>
        {bairros.map((b, i) => (
          <p key={b.bairro}>{i === 0 ? '🏆' : '📍'} <b>{b.bairro}</b> — {brl(b.perHourCents)}/hora · lucro {brl(b.profitCents)} em {b.count} serviço(s)</p>
        ))}
      </div>

      <div className="card">
        <h3>⏱️ 5. Cronômetro Freelancer</h3>
        <label>Serviço<input value={st.timer.label} onChange={(e) => set({ timer: { ...st.timer, label: e.target.value } })} placeholder="Ex.: diária de limpeza" /></label>
        <p style={{ fontSize: 34, fontWeight: 800, textAlign: 'center' }}>{clock(elapsed)}</p>
        <div className="grid2">
          {!st.timer.running
            ? <button className="primary" onClick={() => set({ timer: { ...st.timer, running: true, startedAt: new Date().toISOString() } })}>▶️ {elapsed ? 'Continuar' : 'Começar'}</button>
            : <button onClick={() => set({ timer: { ...st.timer, running: false, accumulatedSec: elapsed, startedAt: '' } })}>⏸️ Pausar</button>}
          <button onClick={() => set({ timer: { label: '', startedAt: '', accumulatedSec: 0, running: false } })}>🔄 Zerar</button>
        </div>
        <label>💰 Quanto recebeu (R$)<input inputMode="decimal" value={timerValue} onChange={(e) => setTimerValue(e.target.value)} /></label>
        <button className="primary" onClick={() => {
          const minutes = Math.round(elapsed / 60)
          if (!minutes) { notify('Liga o cronômetro primeiro.'); return }
          const received = parseMoney(timerValue)
          set({
            timerRecords: [{ id: uid(), label: st.timer.label || 'Serviço', minutes, receivedCents: received, date: today }, ...st.timerRecords],
            timer: { label: '', startedAt: '', accumulatedSec: 0, running: false },
          })
          setTimerValue('')
          notify(`⏱️ ${minutes} min${received ? ` · ${brl(perHourCents(received, minutes))}/hora` : ''} — salvo!`)
        }}>✅ Terminar e salvar</button>
        {st.timerRecords.slice(0, 5).map((r) => (
          <p key={r.id} className="hint">⏱️ {r.label} — {r.minutes} min · {brl(r.receivedCents)} · <b>{brl(perHourCents(r.receivedCents, r.minutes))}/hora</b> · {fmtDate(r.date)}</p>
        ))}
      </div>

      <div className="card">
        <h3>🔑 7. Vistoria das Chaves do Apê</h3>
        <p className="hint">Quando pegar as chaves do Griffe Club: confere cômodo por cômodo, tira foto datada dos defeitos e cobra a construtora. Progresso: <b>{vistoriaDone}/{VISTORIA_ROOMS.length}</b></p>
        {VISTORIA_ROOMS.map((room) => (
          <label key={room} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" style={{ width: 'auto' }} checked={!!st.vistoria[room]}
              onChange={(e) => set({ vistoria: { ...st.vistoria, [room]: e.target.checked } })} /> {room}
          </label>
        ))}
        <label>📝 Defeitos encontrados<textarea value={st.vistoriaNotes} onChange={(e) => set({ vistoriaNotes: e.target.value })} placeholder="Ex.: trinca na parede da sala, foto tirada…" /></label>
      </div>

      <div className="card">
        <h3>📓 8. Diário de Decisões</h3>
        <p className="hint">Compra grande? Anota o motivo. Em 7 dias o app pergunta: valeu ou arrependeu?</p>
        <label>O que comprou / decidiu<input value={decTitle} onChange={(e) => setDecTitle(e.target.value)} /></label>
        <div className="grid2">
          <label>Valor (R$)<input inputMode="decimal" value={decAmount} onChange={(e) => setDecAmount(e.target.value)} /></label>
          <label>Motivo<input value={decReason} onChange={(e) => setDecReason(e.target.value)} placeholder="Por quê?" /></label>
        </div>
        <button className="primary" onClick={() => {
          if (!decTitle.trim()) { notify('Coloca o que você decidiu.'); return }
          set({ decisions: [{ id: uid(), title: decTitle.trim(), amountCents: parseMoney(decAmount), reason: decReason.trim(), date: today, review: '' }, ...st.decisions] })
          setDecTitle(''); setDecAmount(''); setDecReason('')
        }}>➕ Anotar decisão</button>
        {st.decisions.map((d) => (
          <div key={d.id}>
            <p>📓 <b>{d.title}</b> {d.amountCents ? brl(d.amountCents) : ''} · {fmtDate(d.date)}{d.reason && <> — “{d.reason}”</>}
              {d.review === 'valeu' && ' · ✅ valeu'} {d.review === 'arrependeu' && ' · 😬 arrependeu'}
              {' '}<button onClick={() => set({ decisions: st.decisions.filter((x) => x.id !== d.id) })}>🗑️</button></p>
            {decisionReviewDue(d, today) && (
              <div className="grid2">
                <button onClick={() => set({ decisions: st.decisions.map((x) => x.id === d.id ? { ...x, review: 'valeu' } : x) })}>✅ Valeu a pena</button>
                <button onClick={() => set({ decisions: st.decisions.map((x) => x.id === d.id ? { ...x, review: 'arrependeu' } : x) })}>😬 Arrependi</button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="card">
        <h3>📅 9. Radar de Renda da Semana</h3>
        {week.map((d) => (
          <p key={d.date} className="hint">{d.chance ? '💰' : '🏢'} <b>{d.weekday} {fmtDate(d.date)}</b> — {d.label}</p>
        ))}
        <p className="hint">Domingo/feriado trabalhando rende a diária da empresa (R$ 135) ou um bico de diarista/freelancer. Agenda antes pelo WhatsApp com seu cartão KR Limpeza.</p>
      </div>

      <div className="card">
        <h3>😴 10. Hora Extra x Descanso</h3>
        <div className="grid2">
          <label>Ganho extra (R$)<input inputMode="decimal" value={otGain} onChange={(e) => setOtGain(e.target.value)} /></label>
          <label>Horas a mais<input inputMode="decimal" value={otHours} onChange={(e) => setOtHours(e.target.value)} /></label>
        </div>
        <label>Horas de sono na noite passada<input inputMode="decimal" value={otSleep} onChange={(e) => setOtSleep(e.target.value)} placeholder="Ex.: 7" /></label>
        {parseMoney(otGain) > 0 && Number(otHours.replace(',', '.')) > 0 && (
          <p>💰 Vale <b>{brl(ot.perHourCents)}/hora</b>. {ot.message}</p>
        )}
      </div>
    </section>
  )
}
