import { useEffect, useRef, useState } from 'react'

export const STATIONS = [
  { name: '🎸 Kiss FM 92.5 São Paulo', url: 'https://26593.live.streamtheworld.com/RADIO_KISSFM_ADP.aac' },
  { name: '🎙️ Jovem Pan FM 100.9 São Paulo', url: 'https://stream.zeno.fm/c45wbq2us3buv' },
  { name: '📻 Band FM 96.1 São Paulo', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/BANDFM_SPAAC' },
  { name: '🎤 Metropolitana FM 98.5 São Paulo', url: 'https://ice.fabricahost.com.br/metropolitana985sp' },
  { name: '🎸 89 FM A Rádio Rock São Paulo', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO_89FM_ADP.aac' },
  { name: '✨ Alpha FM 101.7 São Paulo', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO_ALPHAFM_ADP.aac' },
  { name: '🏟️ Transamérica FM 100.1 São Paulo', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/RT_SPAAC.aac' },
  { name: '🎧 Mix FM Porto Alegre', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/MIXFM_POAAAC.aac' },
  { name: '🌿 NovaBrasil FM Maceió', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/NOVABRASIL_MACAAC.aac' },
  { name: '📰 BandNews FM 96.9 São Paulo', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/BANDNEWSFM_SPAAC.m3u8' },
  { name: '📰 CBN FM São Paulo', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/CBN_SPAAC.aac' },
  { name: '🎵 Massa FM São Paulo', url: 'https://stm01.virtualcast.com.br:8000/massasaopaulo' },
  { name: '🏰 Rádio Disney Brasil FM 91.3', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/DISNEY_BRA_SP_ADP.aac' },
  { name: '🎼 Eldorado FM São Paulo', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO_ELDORADOAAC.aac' },
  { name: '🎶 JB FM 99.9 Rio de Janeiro', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/JBFMAAC1.aac' },
  { name: '⚽ Super Rádio Tupi 96.5 Rio', url: 'https://8923.brasilstream.com.br/stream' },
  { name: '🗞️ Rádio Bandeirantes São Paulo', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/RadioBandeirantesAAC.m3u8' },
  { name: '🌌 SomaFM Groove Salad', url: 'https://ice1.somafm.com/groovesalad-128-mp3' },
  { name: '🚀 SomaFM Mission Control', url: 'https://ice1.somafm.com/missioncontrol-128-mp3' },
  { name: '🎷 SomaFM Sonic Universe', url: 'https://ice1.somafm.com/sonicuniverse-128-mp3' },
  { name: '🌊 SomaFM Fluid', url: 'https://ice1.somafm.com/fluid-128-mp3' },
  { name: '🌙 SomaFM Lush', url: 'https://ice1.somafm.com/lush-128-mp3' },
  { name: '🕵️ SomaFM Secret Agent', url: 'https://ice1.somafm.com/secretagent-128-mp3' },
]
export const RADIO_TIMEOUT_MS = 6000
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
  const [progress, setProgress] = useState('')
  const [minimized, setMinimized] = useState(() => localStorage.getItem('kr-radio-minimizada') === '1')
  const setMin = (v: boolean) => { setMinimized(v); localStorage.setItem('kr-radio-minimizada', v ? '1' : '0'); notify(v ? '📻 Rádio minimizada — continua tocando' : '📻 Rádio aberta — escolha a estação') }
  const started = useRef(false)
  const generation = useRef(0)
  const searchingRef = useRef(false)
  const lastTime = useRef(0)
  const stallCount = useRef(0)

  const tryPlay = (idx: number, bust = false) => new Promise<boolean>((resolve) => {
    const a = audio.current; if (!a) return resolve(false)
    const gen = ++generation.current
    let done = false
    const finish = (ok: boolean) => { if (done) return; done = true; cleanup(); resolve(ok && gen === generation.current) }
    const onPlaying = () => finish(true)
    const onError = () => finish(false)
    const timer = window.setTimeout(() => finish(false), RADIO_TIMEOUT_MS)
    const cleanup = () => { window.clearTimeout(timer); a.removeEventListener('playing', onPlaying); a.removeEventListener('error', onError) }
    a.addEventListener('playing', onPlaying); a.addEventListener('error', onError)
    a.preload = 'auto'
    const base = STATIONS[idx].url
    a.src = bust ? base + (base.includes('?') ? '&' : '?') + 'kr=' + Date.now() : base
    a.load()
    a.play().catch(() => { /* evento playing ou timeout decide */ })
  })

  const playStation = async (idx: number, bust = false) => {
    setStation(idx); setProgress(`Conectando ${STATIONS[idx].name}…`)
    const ok = await tryPlay(idx, bust)
    if (ok) {
      started.current = true; setPlaying(true); setProgress(''); stallCount.current = 0
      if ('mediaSession' in navigator) { try { navigator.mediaSession.metadata = new MediaMetadata({ title: STATIONS[idx].name, artist: 'FinanceKR PRO MAX' }) } catch { /* ignore */ } }
    } else setPlaying(false)
    return ok
  }

  const autoSearch = async (from = station) => {
    if (searchingRef.current) return false
    searchingRef.current = true; setSearching(true)
    const failed = new Set<number>()
    let idx = from
    for (let tries = 1; tries <= STATIONS.length; tries++) {
      idx = nextStationIndex(idx, failed, 1)
      if (idx < 0) break
      setStation(idx)
      setProgress(`🔍 Buscando ${tries}/${STATIONS.length}: ${STATIONS[idx].name}`)
      notify(`🔍 ${tries}/${STATIONS.length} ${STATIONS[idx].name}`)
      if (await playStation(idx, true)) {
        notify(`📻 Achou: ${STATIONS[idx].name}`)
        searchingRef.current = false; setSearching(false); return true
      }
      failed.add(idx)
    }
    searchingRef.current = false; setSearching(false); setProgress('')
    notify('⚠️ Nenhuma estação tocou agora — confere a internet e tenta de novo.')
    return false
  }

  useEffect(() => {
    let cancelled = false
    const firstTouch = () => { if (!started.current && !cancelled) void playStation(0).then(ok => { if (!ok) void autoSearch(0) }) }
    void playStation(0).then((ok) => {
      if (!ok && !cancelled) {
        window.addEventListener('pointerdown', firstTouch, { once: true })
        window.addEventListener('keydown', firstTouch, { once: true })
      }
    })
    return () => { cancelled = true; window.removeEventListener('pointerdown', firstTouch); window.removeEventListener('keydown', firstTouch) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Watchdog anti-travamento: se o tempo parar de avançar tocando, reconecta; se repetir, busca outra.
  useEffect(() => {
    const id = window.setInterval(() => {
      const a = audio.current
      if (!a || !started.current || a.paused || searchingRef.current) return
      if (a.currentTime > lastTime.current + 0.5) { lastTime.current = a.currentTime; stallCount.current = 0; return }
      stallCount.current += 1
      if (stallCount.current === 2) { setProgress('Reconectando estação…'); void playStation(station, true).then(ok => { if (!ok) void autoSearch(station) }) }
      else if (stallCount.current >= 4) { stallCount.current = 0; void autoSearch(station) }
    }, 4000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station])

  const go = async (dir: 1 | -1) => {
    const idx = nextStationIndex(station, new Set(), dir)
    const ok = await playStation(idx, true)
    if (ok) notify(`📻 ${STATIONS[idx].name}`)
    else { notify('⚠️ Essa travou — buscando outra automaticamente 🔍'); void autoSearch(idx) }
  }
  const stop = () => { generation.current++; const a = audio.current; if (a) { a.pause(); a.removeAttribute('src'); a.load() } started.current = false; setPlaying(false); setProgress(''); notify('⏹️ Rádio parada') }
  const toggle = async () => {
    const a = audio.current; if (!a) return
    if (playing) { a.pause(); setPlaying(false); notify('⏸️ Rádio pausada') }
    else if (!await playStation(station, true)) void autoSearch(station)
  }
  const seek = (delta: number) => {
    const a = audio.current; if (!a) return
    try { if (Number.isFinite(a.duration) && a.duration > 0) a.currentTime = Math.max(0, Math.min(a.duration, a.currentTime + delta)) } catch { /* ao vivo */ }
    notify(delta < 0 ? '◀️ Voltou 10s (se a estação permitir)' : '▶️ Avançou 10s (se a estação permitir)')
  }
  return (
    <>
      <audio ref={audio} preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => { if (started.current && !searchingRef.current) setTimeout(() => { void autoSearch(station) }, 800) }}
        onStalled={() => { const a = audio.current; if (a && started.current && a.paused) void a.play().catch(() => {}) }}
        onWaiting={() => { if (started.current) setProgress('Carregando buffer…') }}
        onPlaying={() => setProgress('')} />
      {minimized ? (
        <button className="radio-mini" onClick={() => setMin(false)} aria-label={`Abrir rádio — atual: ${STATIONS[station].name}`} title="Abrir rádio para trocar de estação">
          📻{playing ? <span className="radio-mini-dot" aria-hidden="true" /> : null}
        </button>
      ) : (
      <div className="radio-controls" aria-label={`Controles da rádio — atual: ${STATIONS[station].name}`}>
        <div className="radio-head">
          <span className="radio-name" title={STATIONS[station].name}>📻 {progress || STATIONS[station].name.replace(/^\S+\s/, '')}{searching ? ' 🔍…' : playing ? ' ▶️' : ' ⏸️'}</span>
          <button className="radio-minimize" onClick={() => setMin(true)} aria-label="Minimizar rádio e continuar tocando" title="Minimizar — continua tocando">➖ Minimizar</button>
        </div>
        <label className="radio-pick">
          <span>Escolher estação</span>
          <select value={station} aria-label="Escolher estação de rádio" onChange={(e) => { const idx = Number(e.target.value); void playStation(idx, true).then(ok => { if (ok) notify(`📻 ${STATIONS[idx].name}`); else { notify('⚠️ Essa travou — buscando outra automaticamente 🔍'); void autoSearch(idx) } }) }}>
            {STATIONS.map((s, i) => <option key={s.url} value={i}>{s.name}</option>)}
          </select>
        </label>
        <div className="radio-btns">
          <button onClick={() => void go(-1)} aria-label="Estação anterior" title="Estação anterior">⏮️</button>
          <button onClick={() => seek(-10)} aria-label="Voltar 10 segundos" title="Voltar 10s">◀️</button>
          <button onClick={stop} aria-label="Parar rádio" title="Parar">⏹️</button>
          <button onClick={() => void toggle()} aria-label="Tocar ou pausar" title="Tocar/pausar">⏯️</button>
          <button onClick={() => seek(10)} aria-label="Avançar 10 segundos" title="Avançar 10s">▶️</button>
          <button onClick={() => void go(1)} aria-label="Próxima estação" title="Próxima estação">⏭️</button>
          <button onClick={() => void autoSearch(station)} aria-label="Busca automática de rádio" title="Busca automática em todas as estações">🔍</button>
        </div>
      </div>
      )}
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
