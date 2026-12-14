import { useRef, useState } from 'react'
import { CATEGORIES, brl, parseMoney, playSound, todayISO, uid, type AppData, type Tx } from './lib'
import { scanImage, type ScannedItem } from './ocr'
import { addValeDedup, nextDiscountMonth, type MasterData } from './master'

declare global { interface Window { webkitSpeechRecognition?: unknown; SpeechRecognition?: unknown } }

export function parseSpoken(text: string) {
  const m = text.replace(',', '.').match(/(\d+(?:\.\d{1,2})?)/)
  const cents = m ? Math.round(parseFloat(m[1]) * 100) : 0
  const isIncome = /recebi|ganhei|sal[aá]rio/i.test(text)
  return { cents, isIncome, description: text }
}

interface Draft { name: string; value: string; date: string; category: string; isIncome: boolean; kind?: 'vale' }

/**
 * Gasparzinho — voz e foto/print/Pix.
 * Nunca mostra texto bruto do OCR: só itens estruturados para revisão,
 * ou formulário manual pré-preenchido com mensagem simples se falhar.
 */
export default function Scanner({ data, setData, notify, master, setMaster }: { data: AppData; setData: (d: AppData) => void; notify: (m: string) => void; master?: MasterData; setMaster?: (m: MasterData) => void }) {
  const [draft, setDraft] = useState<Draft>({ name: '', value: '', date: todayISO(), category: 'Outros', isIncome: false })
  const [items, setItems] = useState<ScannedItem[]>([])
  const [img, setImg] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const cents = parseMoney(draft.value)

  const falar = () => {
    const Ctor = (window.SpeechRecognition || window.webkitSpeechRecognition) as (new () => { lang: string; onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void; onerror: () => void; start: () => void }) | undefined
    if (!Ctor) { notify('🎙️ Voz não suportada neste navegador — digite ou use o teclado de voz do iPhone.'); return }
    const rec = new Ctor(); rec.lang = 'pt-BR'
    rec.onresult = (e) => {
      const t = e.results[0][0].transcript
      const p = parseSpoken(t)
      setDraft((d) => ({ ...d, name: t, value: p.cents ? (p.cents / 100).toFixed(2).replace('.', ',') : d.value, isIncome: p.isIncome }))
      setMessage('Ouvi você! Confira nome e valor antes de salvar. 👻')
    }
    rec.onerror = () => notify('🎙️ Não ouvi direito, tenta de novo.')
    rec.start(); notify('🎙️ Ouvindo… fala assim: gastei 23,50 no Uber')
  }

  const lerFoto = async (dataUrl: string) => {
    setBusy(true); setItems([]); setMessage('🔎 Lendo sua foto, um instante…')
    const r = await scanImage(dataUrl)
    setBusy(false)
    setMessage(r.message)
    if (r.ok && r.items.length) {
      setItems(r.items)
      const first = r.items[0]
      setDraft((d) => ({
        ...d, name: first.name, value: (first.amountCents / 100).toFixed(2).replace('.', ','),
        date: first.dateISO || d.date, category: first.category, kind: first.kind,
        isIncome: first.kind === 'vale' ? false : d.isIncome,
      }))
      if (first.kind === 'vale') setMessage(`🎟️ Reconheci um vale da Empresa de ${brl(first.amountCents)}. Confira e salve: ele entra em Empresa → Vales e desconta no pagamento do mês seguinte. 👻`)
    }
    // se falhar: formulário manual continua visível e editável, sem código na tela
  }

  const onFile = (f: File) => {
    if (f.type === 'application/pdf') {
      setImg(''); setItems([])
      setMessage('📄 PDF recebido. Por enquanto eu não leio PDF direto — preencha nome e valor no formulário abaixo que eu salvo. 👻')
      return
    }
    const r = new FileReader()
    r.onload = () => { const url = String(r.result); setImg(url); void lerFoto(url) }
    r.onerror = () => setMessage('Não consegui abrir essa imagem. Tente outra foto ou preencha abaixo. 👻')
    r.readAsDataURL(f)
  }

  const usarItem = (it: ScannedItem) => setDraft((d) => ({
    ...d, name: it.name, value: (it.amountCents / 100).toFixed(2).replace('.', ','),
    date: it.dateISO || d.date, category: it.category, kind: it.kind,
  }))

  const isVale = draft.kind === 'vale' || /\bvale\b/i.test(draft.name)
  const salvar = () => {
    if (!draft.name.trim() || cents <= 0) { notify('Preencha nome e valor antes de salvar.'); return }
    if (isVale && master && setMaster) {
      // Vale não é despesa comum: entra em Empresa → Vales, a descontar no
      // pagamento do mês seguinte, sem duplicar (mesmo dia+valor).
      const r = addValeDedup(master.ultragaz, { date: draft.date || todayISO(), amountCents: cents, notes: `${draft.name.trim()} — lido da foto pelo scanner.` })
      if (r.duplicate) { notify(`⚠️ Esse vale de ${brl(cents)} já está registrado nesse dia — não dupliquei.`); return }
      setMaster({ ...master, ultragaz: r.ultragaz })
      playSound('conta-paga')
      setDraft({ name: '', value: '', date: todayISO(), category: 'Outros', isIncome: false })
      setItems([]); setImg(''); setMessage('')
      notify(r.pendingConfirmation
        ? `🎟️ Vale de ${brl(cents)} registrado separado em Empresa → Vales. ⚠️ Já havia outro vale nesse dia — confirma se são dois mesmo, não juntei.`
        : `🎟️ Vale de ${brl(cents)} salvo em Empresa → Vales, desconta no pagamento de ${nextDiscountMonth(draft.date || todayISO()).split('-').reverse().join('/')}.`)
      return
    }
    const tx: Tx = {
      id: uid(), type: draft.isIncome ? 'receita' : 'despesa', description: draft.name.trim(),
      category: draft.category, amountCents: cents, date: draft.date || todayISO(), paid: true,
      createdAt: new Date().toISOString(),
    }
    setData({ ...data, txs: [tx, ...data.txs] })
    playSound(draft.isIncome ? 'pix-recebido' : 'conta-paga')
    setDraft({ name: '', value: '', date: todayISO(), category: 'Outros', isIncome: false })
    setItems([]); setImg(''); setMessage('')
    notify(`✅ Salvo após revisão: ${tx.description} · ${brl(cents)}`)
  }

  return (
    <div className="card">
      <h3>👻 Gasparzinho — voz e foto</h3>
      <p className="hint">Fale a despesa ou tire foto do caderno, print ou comprovante Pix. Eu leio nome, valor e data e mostro para você <b>conferir antes de salvar</b>. Se a foto não der para ler, o formulário abaixo salva do mesmo jeito.</p>
      <div className="row">
        <button className="primary" onClick={falar}>🎙️ Falar despesa</button>
        <button onClick={() => fileRef.current?.click()} disabled={busy}>{busy ? '🔎 Lendo foto…' : '📷 Tirar foto / print / Pix'}</button>
        <input ref={fileRef} type="file" accept="image/*,.pdf" capture="environment" hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = '' }} />
      </div>
      {img && <img className="fachada-img" src={img} alt="Foto enviada para leitura" />}
      {message && <p className="hint" role="status">{message}</p>}
      {items.length > 1 && (
        <div>
          <strong>Itens lidos da foto — toque para usar:</strong>
          {items.map((it, i) => (
            <button key={i} className="drawer-item" onClick={() => usarItem(it)}>
              {it.name} · {brl(it.amountCents)}{it.dueDay ? ` · vence dia ${it.dueDay}` : ''}{it.confidence === 'baixa' ? ' · confira ⚠️' : ''}
            </button>
          ))}
        </div>
      )}
      <div className="grid2">
        <label>Nome<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Ex.: Yes Fibra ou Vale almoço" /></label>
        <label>Valor (R$)<input inputMode="decimal" value={draft.value} onChange={(e) => setDraft({ ...draft, value: e.target.value })} placeholder="84,00" /></label>
        <label>Data<input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></label>
        <label>Categoria<select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select></label>
      </div>
      <label className="check"><input type="checkbox" checked={draft.isIncome} onChange={(e) => setDraft({ ...draft, isIncome: e.target.checked })} /> É dinheiro que recebi (receita)</label>
      {cents > 0 && draft.name.trim() && <p>Vai salvar: <b>{isVale ? `🎟️ Vale da Empresa · ${brl(cents)} · desconta no pagamento de ${nextDiscountMonth(draft.date || todayISO()).split('-').reverse().join('/')}` : `${draft.isIncome ? 'Receita' : 'Despesa'} · ${draft.name.trim()} · ${brl(cents)}`}</b></p>}
      <button className="primary big" onClick={salvar}>Salvar após revisão ✅</button>
    </div>
  )
}
