import { useEffect, useRef, useState } from 'react'

export const STATIONS = [
  { name: '🎸 Kiss FM 92.5 São Paulo', url: 'https://26593.live.streamtheworld.com/RADIO_KISSFM_ADP.aac' },
  { name: '🌌 SomaFM Groove Salad', url: 'https://ice1.somafm.com/groovesalad-128-mp3' },
  { name: '🚀 SomaFM Mission Control', url: 'https://ice1.somafm.com/missioncontrol-128-mp3' },
  { name: '🎷 SomaFM Sonic Universe', url: 'https://ice1.somafm.com/sonicuniverse-128-mp3' },
]
export function ytId(url: string) { const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{6,})/); return m ? m[1] : '' }
export function spotifyEmbed(url: string) { const m = url.match(/spotify\.com\/(track|playlist|album|episode|show)\/(\w+)/); return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : '' }
export interface Fx { usd?: number; eur?: number; btc?: number; at?: string; error?: string }
export async function fetchFx(): Promise<Fx> {
  try {
    const r = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,BTC-BRL')
    if (!r.ok) throw new Error('sem resposta')
    const j = await r.json()
    return { usd: parseFloat(j.USDBRL.bid), eur: parseFloat(j.EURBRL.bid), btc: parseFloat(j.BTCBRL.bid), at: j.USDBRL.create_date }
  } catch { return { error: 'offline/sem cotação agora' } }
}
export const brlFx = (v?: number) => v ? v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—'
export function brasiliaNow(d = new Date()) {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }).format(d)
}

export function Ticker() {
  const [fx, setFx] = useState<Fx>({}); const [now, setNow] = useState(brasiliaNow()); const [show, setShow] = useState(true)
  useEffect(() => { fetchFx().then(setFx); const a = setInterval(() => fetchFx().then(setFx), 5 * 60 * 1000); const b = setInterval(() => setNow(brasiliaNow()), 1000); return () => { clearInterval(a); clearInterval(b) } }, [])
  if (!show) return <button className="ticker-show" onClick={() => setShow(true)}>💱 mostrar letreiro</button>
  const items = [
    <span key="usd" className="tick tick-usd">💵 DÓLAR {brlFx(fx.usd)}</span>,
    <span key="eur" className="tick tick-eur">💶 EURO {brlFx(fx.eur)}</span>,
    <span key="btc" className="tick tick-btc">₿ BITCOIN {brlFx(fx.btc)}</span>,
    <span key="real" className="tick tick-real">🇧🇷 REAL R$ 1,00</span>,
    <span key="hora" className="tick tick-hora">🕐 BRASÍLIA {now}</span>,
    <span key="fonte" className="tick tick-fonte">{fx.error ? `⚠️ ${fx.error}` : `fonte: AwesomeAPI${fx.at ? ' · ' + fx.at : ''}`}</span>,
  ]
  return (
    <div className="ticker" aria-label="Letreiro de câmbio e hora de Brasília">
      <div className="ticker-track">{items}{items}</div>
      <button className="ticker-x" onClick={() => setShow(false)} aria-label="Ocultar letreiro">✕</button>
    </div>
  )
}

export default function MediaBar({ notify }: { notify: (m: string) => void }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [station, setStation] = useState(0); const [playing, setPlaying] = useState(false); const [open, setOpen] = useState(false); const [mini, setMini] = useState(false)
  const [yt, setYt] = useState(() => localStorage.getItem('kr-yt') || 'https://youtu.be/pyq80Q6uziQ')
  const [sp, setSp] = useState(() => localStorage.getItem('kr-sp') || '')
  const [tab, setTab] = useState<'radio' | 'youtube' | 'spotify'>('radio')
  const toggle = async () => {
    const a = audio.current; if (!a) return
    if (playing) { a.pause(); setPlaying(false); return }
    a.src = STATIONS[station].url
    try { await a.play(); setPlaying(true); notify('📻 Rádio tocando!') } catch { notify('⚠️ Não consegui tocar essa estação agora. Tente outra.') }
    if ('mediaSession' in navigator) { navigator.mediaSession.metadata = new MediaMetadata({ title: STATIONS[station].name, artist: 'FinanceKR PRO MAX' }) }
  }
  return (
    <>
      <audio ref={audio} preload="none" onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} />
      {!open && <button className="media-fab" onClick={() => setOpen(true)} aria-label="Rádio, YouTube e Spotify">{playing ? '📻▶️' : '📻'}</button>}
      {open && (
        <section className={mini ? 'media-bar mini' : 'media-bar'} aria-label="Player de mídia">
          <div className="media-head">
            <strong>{tab === 'radio' ? STATIONS[station].name : tab === 'youtube' ? '▶️ YouTube' : '🎧 Spotify'}</strong>
            <span>
              <button onClick={() => setMini(!mini)} aria-label="Minimizar player">{mini ? '⬆️' : '⬇️'}</button>
              <button onClick={() => setOpen(false)} aria-label="Fechar player (rádio continua)">✕</button>
            </span>
          </div>
          {!mini && <>
            <div className="media-tabs">
              {(['radio', 'youtube', 'spotify'] as const).map((t) => <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t === 'radio' ? '📻 Rádio' : t === 'youtube' ? '▶️ YouTube' : '🎧 Spotify'}</button>)}
            </div>
            {tab === 'radio' && <div className="media-body">
              <select value={station} onChange={(e) => { setStation(+e.target.value); setPlaying(false); audio.current?.pause() }} aria-label="Estação de rádio">
                {STATIONS.map((s, i) => <option key={s.url} value={i}>{s.name}</option>)}
              </select>
              <button className="primary" onClick={toggle}>{playing ? '⏸️ Pausar' : '▶️ Tocar rádio'}</button>
              <p className="hint">Fecha a janelinha que a rádio continua tocando enquanto o app estiver aberto. No iPhone, com a tela bloqueada o navegador pode pausar — limitação do iOS, não do app.</p>
            </div>}
            {tab === 'youtube' && <div className="media-body">
              {ytId(yt) ? <iframe title="YouTube" src={`https://www.youtube-nocookie.com/embed/${ytId(yt)}`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /> : <p className="hint">Cole o link de um vídeo do YouTube.</p>}
              <input value={yt} onChange={(e) => { setYt(e.target.value); localStorage.setItem('kr-yt', e.target.value) }} placeholder="Link do YouTube" aria-label="Link do YouTube" />
            </div>}
            {tab === 'spotify' && <div className="media-body">
              {spotifyEmbed(sp) ? <iframe title="Spotify" src={spotifyEmbed(sp)} allow="autoplay; encrypted-media" /> : <p className="hint">Cole o link de uma música, playlist ou podcast do Spotify.</p>}
              <input value={sp} onChange={(e) => { setSp(e.target.value); localStorage.setItem('kr-sp', e.target.value) }} placeholder="Link do Spotify" aria-label="Link do Spotify" />
            </div>}
          </>}
          {mini && tab === 'radio' && <button className="primary" onClick={toggle}>{playing ? '⏸️' : '▶️'}</button>}
        </section>
      )}
    </>
  )
}

export const MELHORIAS_10 = [
  '📻 Rádio com sua Kiss FM 92.5 recuperada do backup + estações SomaFM',
  '▶️ YouTube na janelinha do topo, já com seu último vídeo do backup',
  '🎧 Spotify na janelinha do topo colando o link',
  '💱 Letreiro fluorescente dólar/euro/bitcoin/real com hora de Brasília ao vivo',
  '🎓 Academy completa com 28 cursos dos arquivos 7.1',
  '🎨 9 temas imersivos + 10 Signature do 6.0.21',
  '🏷️ Categorias reais recuperadas do seu backup nas sugestões',
  '🏦 Suas 11 contas do backup como modelo de cadastro rápido',
  '🛡️ Radar de duplicidades e assinaturas (Super Master 6.2.0)',
  '⏰ Time Money: preço em horas e jornadas de trabalho',
]
