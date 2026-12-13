import { useEffect, useRef, useState } from 'react'

export const STATIONS = [
  { name: '🎸 Kiss FM 92.5 São Paulo', url: 'https://26593.live.streamtheworld.com/RADIO_KISSFM_ADP.aac' },
  { name: '🌌 SomaFM Groove Salad', url: 'https://ice1.somafm.com/groovesalad-128-mp3' },
  { name: '🚀 SomaFM Mission Control', url: 'https://ice1.somafm.com/missioncontrol-128-mp3' },
  { name: '🎷 SomaFM Sonic Universe', url: 'https://ice1.somafm.com/sonicuniverse-128-mp3' },
  { name: '🌊 SomaFM Fluid', url: 'https://ice1.somafm.com/fluid-128-mp3' },
  { name: '🌙 SomaFM Lush', url: 'https://ice1.somafm.com/lush-128-mp3' },
  { name: '🕵️ SomaFM Secret Agent', url: 'https://ice1.somafm.com/secretagent-128-mp3' },
  { name: '🎺 SomaFM Illinois Street Lounge', url: 'https://ice1.somafm.com/illstreet-128-mp3' },
  { name: '💿 SomaFM Seven Inch Soul', url: 'https://ice1.somafm.com/7soul-128-mp3' },
]
/** Próxima estação na busca (circular), pulando as que já falharam. */
export function nextStationIndex(current: number, failed: Set<number>, dir: 1 | -1 = 1) {
  for (let step = 1; step <= STATIONS.length; step++) {
    const idx = ((current + dir * step) % STATIONS.length + STATIONS.length) % STATIONS.length
    if (!failed.has(idx)) return idx
  }
  return -1
}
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
  const [fx, setFx] = useState<Fx>({}); const [now, setNow] = useState(brasiliaNow())
  useEffect(() => { fetchFx().then(setFx); const a = setInterval(() => fetchFx().then(setFx), 5 * 60 * 1000); const b = setInterval(() => setNow(brasiliaNow()), 1000); return () => { clearInterval(a); clearInterval(b) } }, [])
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
    </div>
  )
}

export default function MediaBar({ notify }: { notify: (m: string) => void }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [station, setStation] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [searching, setSearching] = useState(false)
  const started = useRef(false)
  const playStation = async (idx: number) => {
    const a = audio.current; if (!a) return false
    if (!a.src.includes(STATIONS[idx].url.split('/').pop() || '___')) a.src = STATIONS[idx].url
    try { await a.play(); started.current = true; setPlaying(true); setStation(idx)
      if ('mediaSession' in navigator) { navigator.mediaSession.metadata = new MediaMetadata({ title: STATIONS[idx].name, artist: 'FinanceKR PRO MAX' }) }
      return true } catch { setPlaying(false); return false }
  }
  useEffect(() => {
    // Rádio em segundo plano ao entrar: tenta autoplay; se o navegador bloquear, começa no primeiro toque em qualquer lugar.
    let cancelled = false
    const firstTouch = () => { if (!started.current && !cancelled) void playStation(0) }
    void playStation(0).then((ok) => {
      if (!ok && !cancelled) {
        window.addEventListener('pointerdown', firstTouch, { once: true })
        window.addEventListener('keydown', firstTouch, { once: true })
      }
    })
    return () => { cancelled = true; window.removeEventListener('pointerdown', firstTouch); window.removeEventListener('keydown', firstTouch) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const go = async (dir: 1 | -1) => {
    const idx = nextStationIndex(station, new Set(), dir)
    const ok = await playStation(idx)
    notify(ok ? `📻 ${STATIONS[idx].name}` : '⚠️ Essa estação não tocou agora — usa a busca automática 🔍.')
  }
  // Busca automática: testa estação por estação e para na primeira que tocar.
  const autoSearch = async () => {
    if (searching) return
    setSearching(true); notify('🔍 Buscando estação automaticamente…')
    const failed = new Set<number>()
    let idx = station
    for (let tries = 0; tries < STATIONS.length; tries++) {
      idx = nextStationIndex(idx, failed, 1)
      if (idx < 0) break
      if (await playStation(idx)) { notify(`📻 Achou: ${STATIONS[idx].name}`); setSearching(false); return }
      failed.add(idx)
    }
    setSearching(false); notify('⚠️ Nenhuma estação tocou agora — confere a internet e tenta de novo.')
  }
  const stop = () => { const a = audio.current; if (a) { a.pause(); a.removeAttribute('src'); a.load() } started.current = false; setPlaying(false); notify('⏹️ Rádio parada') }
  const toggle = async () => {
    const a = audio.current; if (!a) return
    if (playing) { a.pause(); setPlaying(false); notify('⏸️ Rádio pausada') }
    else if (a.src) { try { await a.play(); setPlaying(true) } catch { void playStation(station) } }
    else void playStation(station)
  }
  const seek = (delta: number) => {
    const a = audio.current; if (!a) return
    try { if (Number.isFinite(a.duration) && a.duration > 0) a.currentTime = Math.max(0, Math.min(a.duration, a.currentTime + delta)) } catch { /* ao vivo */ }
    notify(delta < 0 ? '◀️ Voltou 10s (se a estação permitir)' : '▶️ Avançou 10s (se a estação permitir)')
  }
  return (
    <>
      <audio ref={audio} preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => { if (started.current) setTimeout(() => { void autoSearch() }, 1200) }}
        onStalled={() => { const a = audio.current; if (a && started.current && a.paused) void a.play().catch(() => {}) }} />
      <div className="radio-controls" aria-label={`Controles da rádio — atual: ${STATIONS[station].name}`}>
        <span className="radio-name" title={STATIONS[station].name}>📻 {STATIONS[station].name.replace(/^\S+\s/, '')}{searching ? ' 🔍…' : playing ? ' ▶️' : ' ⏸️'}</span>
        <div className="radio-btns">
          <button onClick={() => void go(-1)} aria-label="Estação anterior" title="Estação anterior">⏮️</button>
          <button onClick={() => seek(-10)} aria-label="Voltar 10 segundos" title="Voltar 10s">◀️</button>
          <button onClick={stop} aria-label="Parar rádio" title="Parar">⏹️</button>
          <button onClick={() => void toggle()} aria-label="Tocar ou pausar" title="Tocar/pausar">⏯️</button>
          <button onClick={() => seek(10)} aria-label="Avançar 10 segundos" title="Avançar 10s">▶️</button>
          <button onClick={() => void go(1)} aria-label="Próxima estação" title="Próxima estação">⏭️</button>
          <button onClick={() => void autoSearch()} aria-label="Busca automática de rádio" title="Busca automática de estações">🔍</button>
        </div>
      </div>
    </>
  )
}

export function YoutubeSpotify() {
  const [yt, setYt] = useState(() => localStorage.getItem('kr-yt') || 'https://youtu.be/pyq80Q6uziQ')
  const [sp, setSp] = useState(() => localStorage.getItem('kr-sp') || '')
  return (
    <div className="card">
      <h3>▶️ YouTube e 🎧 Spotify</h3>
      <div className="media-body">
        {ytId(yt) ? <iframe title="YouTube" src={`https://www.youtube-nocookie.com/embed/${ytId(yt)}`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /> : <p className="hint">Cole o link de um vídeo do YouTube.</p>}
        <input value={yt} onChange={(e) => { setYt(e.target.value); localStorage.setItem('kr-yt', e.target.value) }} placeholder="Link do YouTube" aria-label="Link do YouTube" />
        {spotifyEmbed(sp) ? <iframe title="Spotify" src={spotifyEmbed(sp)} allow="autoplay; encrypted-media" /> : <p className="hint">Cole o link de uma música, playlist ou podcast do Spotify.</p>}
        <input value={sp} onChange={(e) => { setSp(e.target.value); localStorage.setItem('kr-sp', e.target.value) }} placeholder="Link do Spotify" aria-label="Link do Spotify" />
      </div>
    </div>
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
