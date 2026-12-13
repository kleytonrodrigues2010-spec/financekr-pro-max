import { useRef, useState } from 'react'
import { brl, parseMoney, playSound, todayISO, uid, type AppData, type Tx } from './lib'

declare global { interface Window { webkitSpeechRecognition?: unknown; SpeechRecognition?: unknown; Tesseract?: { recognize: (img: string, lang: string) => Promise<{ data: { text: string } }> } } }

export function parseSpoken(text: string) {
  const m = text.replace(',', '.').match(/(\d+(?:\.\d{1,2})?)/)
  const cents = m ? Math.round(parseFloat(m[1]) * 100) : 0
  const isIncome = /recebi|ganhei|sal[aá]rio/i.test(text)
  return { cents, isIncome, description: text }
}

export default function Scanner({ data, setData, notify }: { data: AppData; setData: (d: AppData) => void; notify: (m: string) => void }) {
  const [text, setText] = useState('')
  const [img, setImg] = useState('')
  const [ocr, setOcr] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const parsed = parseSpoken(text)

  const falar = () => {
    const Ctor = (window.SpeechRecognition || window.webkitSpeechRecognition) as (new () => { lang: string; onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void; onerror: () => void; start: () => void }) | undefined
    if (!Ctor) { notify('🎙️ Voz não suportada neste navegador — digite ou use o teclado de voz do iPhone.'); return }
    const rec = new Ctor(); rec.lang = 'pt-BR'
    rec.onresult = (e) => setText(e.results[0][0].transcript)
    rec.onerror = () => notify('🎙️ Não ouvi direito, tenta de novo.')
    rec.start(); notify('🎙️ Ouvindo… fala assim: gastei 23,50 no Uber')
  }
  const lerFoto = async () => {
    if (!img) return
    setBusy(true)
    try {
      if (!window.Tesseract) {
        await new Promise<void>((resolve, reject) => {
          const sc = document.createElement('script')
          sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'
          sc.onload = () => resolve(); sc.onerror = () => reject(new Error('cdn'))
          document.head.appendChild(sc)
        })
      }
      const r = await window.Tesseract!.recognize(img, 'por')
      setOcr(r.data.text)
      const m = r.data.text.replace(/\./g, '').replace(',', '.').match(/(\d+\.\d{2})/)
      if (m) setText(`gastei ${m[1].replace('.', ',')} comprovante`)
      notify('🔎 Texto lido! Confira e corrija antes de salvar.')
    } catch { notify('⚠️ OCR não carregou (internet/biblioteca). Use a fila de revisão manual abaixo — nada é fingido.') }
    setBusy(false)
  }
  const salvar = () => {
    if (parsed.cents <= 0) { notify('Confira o valor antes de salvar.'); return }
    const tx: Tx = { id: uid(), type: parsed.isIncome ? 'receita' : 'despesa', description: text.trim() || 'Comprovante', category: 'Outros', amountCents: parsed.cents, date: todayISO(), paid: true, createdAt: new Date().toISOString() }
    setData({ ...data, txs: [tx, ...data.txs] })
    playSound(parsed.isIncome ? 'depositar' : 'pagamento')
    setText(''); setOcr(''); setImg('')
    notify(`✅ Salvo após revisão: ${brl(parsed.cents)}`)
  }
  return (
    <div className="card">
      <h3>👻 Gasparzinho — voz e comprovante</h3>
      <p className="hint">Fale a despesa ou envie foto/print/comprovante Pix. Tudo passa por <b>revisão sua</b> antes de salvar. OCR roda no navegador quando a biblioteca carrega; se não carregar, revisão manual honesta.</p>
      <div className="row">
        <button className="primary" onClick={falar}>🎙️ Falar despesa</button>
        <button onClick={() => fileRef.current?.click()}>📷 Foto / print / Pix</button>
        <input ref={fileRef} type="file" accept="image/*,.pdf" hidden onChange={(e) => {
          const f = e.target.files?.[0]; if (!f) return
          if (f.type === 'application/pdf') { notify('📄 PDF recebido para revisão manual: digite valor e descrição abaixo.'); setText('gastei 0,00 comprovante PDF'); return }
          const r = new FileReader(); r.onload = () => setImg(String(r.result)); r.readAsDataURL(f)
        }} />
      </div>
      {img && <><img className="fachada-img" src={img} alt="Comprovante enviado para revisão" />
        <button onClick={lerFoto} disabled={busy}>{busy ? '🔎 Lendo…' : '🔎 Ler texto da foto (OCR)'}</button></>}
      {ocr && <pre className="oferta-texto">{ocr.slice(0, 800)}</pre>}
      <label>Revisão — confira e corrija<input value={text} onChange={(e) => setText(e.target.value)} placeholder="gastei 23,50 no Uber" /></label>
      {parsed.cents > 0 && <p>Vai salvar: <b>{parsed.isIncome ? 'Receita' : 'Despesa'} de {brl(parsed.cents)}</b></p>}
      <button className="primary big" onClick={salvar}>Salvar após revisão ✅</button>
    </div>
  )
}
