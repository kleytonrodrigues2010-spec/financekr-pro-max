import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { RADIO_CATALOG, RADIO_CATEGORIES, filterStations, parseRadioCommand, playableStations, type RadioStation } from './radio'
import { MUSIC_GENRES, OPEN_VIDEOLITE_EVENT, VIDEO_LITE_APP_STORE_URL, fetchSuggestions, formatDuration, searchCacheKey, searchYoutube, similarQueries, youtubeEmbedUrl, youtubeId, youtubeSearchUrl, type YoutubeResult } from './videolite'

/** Compatibilidade: estações que realmente tocam (stream validado), Kiss primeiro. */
export const STATIONS = playableStations(RADIO_CATALOG)
  .sort((a, b) => Number(b.name.includes('Kiss')) - Number(a.name.includes('Kiss')))
  .map((s) => ({ name: `${s.name} ${s.freq !== '—' ? s.freq : ''} ${s.city}`.trim(), url: s.url as string }))
export const RADIO_TIMEOUT_MS = 6000
/** Próxima estação na busca (circular), pulando as que já falharam. */
export function nextStationIndex(current: number, failed: Set<number>, dir: 1 | -1 = 1, total = STATIONS.length) {
  for (let step = 1; step <= total; step++) {
    const idx = ((current + dir * step) % total + total) % total
    if (!failed.has(idx)) return idx
  }
  return -1
}
const loadJSON = <T,>(key: string, fallback: T): T => {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback } catch { return fallback }
}
const saveJSON = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* sem storage */ } }
const SLEEP_OPTIONS = [0, 5, 10, 15, 20, 30, 45, 60, 90, 120]

/** 📻 ▶️ Os botões mini (rádio/YouTube) moram na fileira do cabeçalho
 * (#top-actions, ao lado da paleta 🎨) via portal — antes eram fixed no
 * canto e ficavam cortados/sobrepostos (print do Kleyton, 17/12/2026).
 * Sem o slot (ex.: primeiro frame), cada um cai no botão flutuante antigo. */
export function useTopActionsSlot() {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useEffect(() => { setSlot(document.getElementById('top-actions')) }, [])
  return slot
}

export default function MediaBar({ notify }: { notify: (m: string) => void }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [custom, setCustom] = useState<RadioStation[]>(() => loadJSON('kr-radio-custom', []))
  const catalog = [...RADIO_CATALOG, ...custom]
  const playable = playableStations(catalog)
  const kiss = catalog.find((s) => s.name === 'Kiss FM') || playable[0]
  const [currentId, setCurrentId] = useState(() => localStorage.getItem('kr-radio-last') || kiss.id)
  const current = catalog.find((s) => s.id === currentId && s.validated) || kiss
  const [playing, setPlaying] = useState(false)
  const [searching, setSearching] = useState(false)
  const [progress, setProgress] = useState('')
  const [view, setView] = useState<'mini' | 'bar' | 'full'>(() => localStorage.getItem('kr-radio-minimizada-v2') === '0' ? 'bar' : 'mini')
  const topSlot = useTopActionsSlot()
  const setViewSave = (v: 'mini' | 'bar' | 'full') => {
    setView(v); localStorage.setItem('kr-radio-minimizada-v2', v === 'mini' ? '1' : '0')
    if (v === 'mini') notify('📻 Rádio minimizada — continua tocando')
  }
  const [favorites, setFavorites] = useState<string[]>(() => loadJSON('kr-radio-favoritos', []))
  const [history, setHistory] = useState<string[]>(() => loadJSON('kr-radio-historico', []))
  const [volume, setVolume] = useState(() => loadJSON('kr-radio-volume', 0.85))
  const [muted, setMuted] = useState(false)
  const [ducking, setDucking] = useState(() => loadJSON('kr-radio-ducking', true))
  const [query, setQuery] = useState(''); const [category, setCategory] = useState('')
  const [band, setBand] = useState(''); const [onlyFav, setOnlyFav] = useState(false)
  const [grid, setGrid] = useState(true)
  const [sleepMin, setSleepMin] = useState(0); const [sleepLeft, setSleepLeft] = useState(0)
  const [command, setCommand] = useState('')
  const [newName, setNewName] = useState(''); const [newFreq, setNewFreq] = useState('')
  const [newUrl, setNewUrl] = useState(''); const [newCat, setNewCat] = useState<string>(RADIO_CATEGORIES[12])
  const started = useRef(false); const generation = useRef(0)
  const searchingRef = useRef(false); const lastTime = useRef(0); const stallCount = useRef(0)
  const volumeRef = useRef(volume); volumeRef.current = volume
  const duckTimer = useRef<number>(0)

  useEffect(() => { saveJSON('kr-radio-favoritos', favorites) }, [favorites])
  useEffect(() => { saveJSON('kr-radio-historico', history) }, [history])
  useEffect(() => { saveJSON('kr-radio-volume', volume); if (audio.current) audio.current.volume = muted ? 0 : volume }, [volume, muted])
  useEffect(() => { saveJSON('kr-radio-ducking', ducking) }, [ducking])
  useEffect(() => { saveJSON('kr-radio-custom', custom) }, [custom])

  // Ducking: som financeiro baixa a rádio por ~1s e restaura (sem parar a transmissão).
  useEffect(() => {
    const onSound = () => {
      const a = audio.current
      if (!ducking || !a || a.paused) return
      a.volume = Math.max(0.02, volumeRef.current * 0.18)
      window.clearTimeout(duckTimer.current)
      duckTimer.current = window.setTimeout(() => { if (audio.current) audio.current.volume = muted ? 0 : volumeRef.current }, 1000)
    }
    window.addEventListener('kr-financial-sound', onSound)
    const onVideo = () => { if (audio.current && !audio.current.paused) { audio.current.pause(); setPlaying(false) } }
    window.addEventListener('kr-video-play', onVideo)
    return () => { window.removeEventListener('kr-financial-sound', onSound); window.removeEventListener('kr-video-play', onVideo) }
  }, [ducking, muted])

  // Sleep timer
  useEffect(() => {
    if (!sleepLeft) return
    const id = window.setInterval(() => setSleepLeft((s) => {
      if (s <= 1) { stop(); notify('😴 Sleep timer: rádio desligada. Boa noite!'); return 0 }
      return s - 1
    }), 1000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleepLeft > 0])

  const tryPlay = (st: RadioStation, bust = false) => new Promise<boolean>((resolve) => {
    const a = audio.current; if (!a || !st.url) return resolve(false)
    const gen = ++generation.current
    let done = false
    const finish = (ok: boolean) => { if (done) return; done = true; cleanup(); resolve(ok && gen === generation.current) }
    const onPlaying = () => finish(true); const onError = () => finish(false)
    const timer = window.setTimeout(() => finish(false), RADIO_TIMEOUT_MS)
    const cleanup = () => { window.clearTimeout(timer); a.removeEventListener('playing', onPlaying); a.removeEventListener('error', onError) }
    a.addEventListener('playing', onPlaying); a.addEventListener('error', onError)
    a.preload = 'auto'; a.volume = muted ? 0 : volumeRef.current
    a.src = bust ? st.url + (st.url.includes('?') ? '&' : '?') + 'kr=' + Date.now() : st.url
    a.load(); a.play().catch(() => { /* evento playing ou timeout decide */ })
  })

  const playStation = async (st: RadioStation, bust = false): Promise<boolean> => {
    if (!st.validated || !st.url) {
      notify(`⏳ ${st.name} ${st.freq} está no catálogo, mas o stream ainda não foi validado — não vou inventar link.`)
      return false
    }
    setCurrentId(st.id); localStorage.setItem('kr-radio-last', st.id)
    setProgress(`Conectando ${st.name} ${st.freq}…`)
    const ok = await tryPlay(st, bust)
    if (ok) {
      started.current = true; setPlaying(true); setProgress(''); stallCount.current = 0
      setHistory((h) => [st.id, ...h.filter((id) => id !== st.id)].slice(0, 20))
      if ('mediaSession' in navigator) {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({ title: `${st.name} ${st.freq}`, artist: 'KR Rádio FM PRO MAX', album: st.categories[0] })
          navigator.mediaSession.setActionHandler('play', () => void toggle())
          navigator.mediaSession.setActionHandler('pause', () => { audio.current?.pause(); setPlaying(false) })
          navigator.mediaSession.setActionHandler('nexttrack', () => void go(1))
          navigator.mediaSession.setActionHandler('previoustrack', () => void go(-1))
        } catch { /* ignore */ }
      }
    } else setPlaying(false)
    return ok
  }

  const autoSearch = async (fromId = current.id) => {
    if (searchingRef.current) return false
    searchingRef.current = true; setSearching(true)
    const failed = new Set<string>()
    let idx = Math.max(0, playable.findIndex((s) => s.id === fromId))
    for (let tries = 1; tries <= playable.length; tries++) {
      idx = (idx + 1) % playable.length
      const st = playable[idx]
      if (failed.has(st.id)) continue
      setProgress(`🔍 Buscando ${tries}/${playable.length}: ${st.name} ${st.freq}`)
      notify(`🔍 ${tries}/${playable.length} ${st.name} ${st.freq}`)
      if (await playStation(st, true)) {
        notify(`📻 Achou: ${st.name} ${st.freq}`)
        searchingRef.current = false; setSearching(false); return true
      }
      failed.add(st.id)
    }
    searchingRef.current = false; setSearching(false); setProgress('')
    notify('⚠️ Nenhuma estação validada tocou agora — confere a internet e tenta de novo.')
    return false
  }

  useEffect(() => {
    let cancelled = false
    const firstTouch = () => { if (!started.current && !cancelled) void playStation(current).then((ok) => { if (!ok) void autoSearch(current.id) }) }
    void playStation(current).then((ok) => {
      if (!ok && !cancelled) {
        window.addEventListener('pointerdown', firstTouch, { once: true })
        window.addEventListener('keydown', firstTouch, { once: true })
      }
    })
    return () => { cancelled = true; window.removeEventListener('pointerdown', firstTouch); window.removeEventListener('keydown', firstTouch) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      const a = audio.current
      if (!a || !started.current || a.paused || searchingRef.current) return
      if (a.currentTime > lastTime.current + 0.5) { lastTime.current = a.currentTime; stallCount.current = 0; return }
      stallCount.current += 1
      if (stallCount.current === 2) { setProgress('Reconectando estação…'); void playStation(current, true).then((ok) => { if (!ok) void autoSearch(current.id) }) }
      else if (stallCount.current >= 4) { stallCount.current = 0; void autoSearch(current.id) }
    }, 4000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId])

  const go = async (dir: 1 | -1) => {
    const idx = playable.findIndex((s) => s.id === current.id)
    const st = playable[((idx + dir) % playable.length + playable.length) % playable.length]
    if (await playStation(st, true)) notify(`📻 ${st.name} ${st.freq}`)
    else { notify('⚠️ Essa travou — buscando outra automaticamente 🔍'); void autoSearch(st.id) }
  }
  const stop = () => {
    generation.current++; const a = audio.current
    if (a) { a.pause(); a.removeAttribute('src'); a.load() }
    started.current = false; setPlaying(false); setProgress('')
  }
  const toggle = async () => {
    const a = audio.current; if (!a) return
    if (playing) { a.pause(); setPlaying(false); notify('⏸️ Rádio pausada') }
    else if (!await playStation(current, true)) void autoSearch(current.id)
  }
  const seek = (delta: number) => {
    const a = audio.current; if (!a) return
    try { if (Number.isFinite(a.duration) && a.duration > 0) a.currentTime = Math.max(0, Math.min(a.duration, a.currentTime + delta)) } catch { /* ao vivo */ }
    notify(delta < 0 ? '◀️ Voltou 10s (se a estação permitir)' : '▶️ Avançou 10s (se a estação permitir)')
  }
  const toggleFav = (id: string) => setFavorites((f) => f.includes(id) ? f.filter((x) => x !== id) : [id, ...f])
  const runCommand = () => {
    const cmd = parseRadioCommand(command, catalog)
    setCommand('')
    if (cmd.type === 'play') void playStation(cmd.station, true).then((ok) => { if (!ok && cmd.station.validated) void autoSearch(cmd.station.id) })
    else if (cmd.type === 'category') {
      setCategory(cmd.category); setOnlyFav(false); setViewSave('full')
      const first = playable.find((s) => s.categories.includes(cmd.category))
      if (first) void playStation(first, true); else notify(`👻 Nenhuma rádio validada em ${cmd.category} ainda — catálogo aberto para você ver.`)
    } else if (cmd.type === 'volume') setVolume((v) => Math.min(1, Math.max(0, v + cmd.delta)))
    else if (cmd.type === 'stop') { stop(); notify('⏹️ Rádio parada') }
    else if (cmd.type === 'sleep') { setSleepMin(cmd.minutes); setSleepLeft(cmd.minutes * 60); notify(`😴 Rádio desliga em ${cmd.minutes} min`) }
    else if (cmd.type === 'favorites') { setOnlyFav(true); setViewSave('full') }
    else if (cmd.type === 'next') void go(1)
    else notify('👻 Não entendi. Tenta: "toque a Energia 97", "quero louvores", "pare em 30 minutos".')
  }
  const addCustom = () => {
    if (!newName.trim() || !/^https:\/\//.test(newUrl.trim())) { notify('Preencha nome e URL de streaming https:// da emissora.'); return }
    const st: RadioStation = {
      id: `custom-${Date.now()}`, name: newName.trim(), freq: newFreq.trim() || '—', city: 'Personalizada',
      band: 'Online', categories: [newCat], url: newUrl.trim(), validated: true, custom: true,
    }
    setCustom((c) => [st, ...c]); setNewName(''); setNewFreq(''); setNewUrl('')
    notify(`➕ ${st.name} adicionada — testando…`); void playStation(st, true)
  }
  const filtered = filterStations(catalog, query, category, band, favorites, onlyFav)
  const validatedCount = playable.length
  const controls = (
    <div className="radio-btns">
      <button onClick={() => void go(-1)} aria-label="Estação anterior" title="Estação anterior">⏮️</button>
      <button onClick={() => seek(-10)} aria-label="Voltar 10 segundos" title="Voltar 10s">◀️</button>
      <button onClick={() => { stop(); notify('⏹️ Rádio parada') }} aria-label="Parar rádio" title="Parar">⏹️</button>
      <button onClick={() => void toggle()} aria-label="Tocar ou pausar" title="Tocar/pausar">⏯️</button>
      <button onClick={() => seek(10)} aria-label="Avançar 10 segundos" title="Avançar 10s">▶️</button>
      <button onClick={() => void go(1)} aria-label="Próxima estação" title="Próxima estação">⏭️</button>
      <button onClick={() => void autoSearch(current.id)} aria-label="Busca automática de rádio" title="Busca automática nas estações validadas">🔍</button>
    </div>
  )
  return (
    <>
      <audio ref={audio} preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => { if (started.current && !searchingRef.current) setTimeout(() => { void autoSearch(current.id) }, 800) }}
        onStalled={() => { const a = audio.current; if (a && started.current && a.paused) void a.play().catch(() => {}) }}
        onWaiting={() => { if (started.current) setProgress('Carregando buffer…') }}
        onPlaying={() => setProgress('')} />
      {view === 'mini' && (topSlot
        ? createPortal(
          <button className="iconbtn top-action-btn" onClick={() => setViewSave('bar')} aria-label={`Abrir rádio — atual: ${current.name} ${current.freq}`} title="Abrir rádio para trocar de estação">
            📻{playing ? <span className="radio-mini-dot" aria-hidden="true" /> : null}
          </button>, topSlot)
        : (
          <button className="radio-mini" onClick={() => setViewSave('bar')} aria-label={`Abrir rádio — atual: ${current.name} ${current.freq}`} title="Abrir rádio para trocar de estação">
            📻{playing ? <span className="radio-mini-dot" aria-hidden="true" /> : null}
          </button>
        ))}
      {view === 'bar' && (
        <div className="radio-controls" aria-label={`KR Rádio FM — atual: ${current.name} ${current.freq}`}>
          <div className="radio-head">
            <span className="radio-name" title={`${current.name} ${current.freq}`}>
              📻 {progress || `${current.name} ${current.freq}`}{searching ? ' 🔍…' : playing ? ' 🔴 AO VIVO' : ' ⏸️'}
              {sleepLeft > 0 ? ` · 😴 ${Math.ceil(sleepLeft / 60)}min` : ''}
            </span>
            <button className="radio-minimize" onClick={() => setViewSave('full')} aria-label="Expandir catálogo de rádios" title="Catálogo completo">📻 Catálogo</button>
            <button className="radio-minimize" onClick={() => setViewSave('mini')} aria-label="Minimizar rádio e continuar tocando" title="Minimizar — continua tocando">➖</button>
          </div>
          <label className="radio-pick"><span>Estação validada</span>
            <select value={current.id} aria-label="Escolher estação de rádio validada"
              onChange={(e) => { const st = playable.find((s) => s.id === e.target.value); if (st) void playStation(st, true).then((ok) => { if (ok) notify(`📻 ${st.name} ${st.freq}`); else void autoSearch(st.id) }) }}>
              {playable.map((s) => <option key={s.id} value={s.id}>{s.name} {s.freq} · {s.city}</option>)}
            </select>
          </label>
          {controls}
        </div>
      )}
      {view === 'full' && (
        <div className="radio-full" role="dialog" aria-label="KR Rádio FM PRO MAX — Central de Entretenimento">
          <div className="radio-full-head">
            <div><strong>📻 KR Rádio FM PRO MAX</strong><small>Sua música, sua frequência, seu mundo · {catalog.length} emissoras no catálogo · {validatedCount} com stream validado</small></div>
            <button onClick={() => setViewSave('bar')} aria-label="Voltar ao player">←</button>
            <button onClick={() => setViewSave('mini')} aria-label="Minimizar e continuar tocando">➖ Minimizar</button>
            <button onClick={() => { stop(); setViewSave('mini'); notify('⏹️ Player fechado') }} aria-label="Fechar player">✖</button>
          </div>
          <div className="radio-now">
            <span className={playing ? 'radio-live on' : 'radio-live'}>{playing ? '🔴 AO VIVO' : '⏸️ Pausada'}</span>
            <strong>{current.name} {current.freq}</strong><small>{current.city} · {current.categories.join(' · ')}</small>
            <span className="radio-eq" aria-hidden="true">{playing ? '▂▅▇▅▂' : '▂▂▂▂▂'}</span>
            <button onClick={() => toggleFav(current.id)} aria-label="Favoritar estação atual">{favorites.includes(current.id) ? '⭐' : '☆'}</button>
          </div>
          {controls}
          <div className="radio-tools">
            <label>🔊 Volume {Math.round(volume * 100)}%
              <input type="range" min={0} max={100} value={Math.round(volume * 100)} onChange={(e) => { setVolume(Number(e.target.value) / 100); setMuted(false) }} /></label>
            <button onClick={() => setMuted(!muted)}>{muted ? '🔇 Mudo' : '🔊 Som'}</button>
            <label>😴 Sleep timer
              <select value={sleepMin} onChange={(e) => { const m = Number(e.target.value); setSleepMin(m); setSleepLeft(m * 60); notify(m ? `😴 Rádio desliga em ${m} min` : '▶️ Reprodução contínua') }}>
                {SLEEP_OPTIONS.map((m) => <option key={m} value={m}>{m === 0 ? 'Contínua' : `${m} min`}</option>)}
              </select></label>
            {sleepLeft > 0 && <span>⏳ {Math.floor(sleepLeft / 60)}:{String(sleepLeft % 60).padStart(2, '0')}</span>}
            <label className="check"><input type="checkbox" checked={ducking} onChange={(e) => setDucking(e.target.checked)} /> Baixar rádio no som financeiro</label>
          </div>
          <div className="radio-gaspar">
            <span>👻 Gasparzinho</span>
            <input value={command} onChange={(e) => setCommand(e.target.value)} placeholder='Ex.: "toque a Kiss", "quero louvores", "pare em 30 minutos"'
              onKeyDown={(e) => { if (e.key === 'Enter') runCommand() }} aria-label="Comando de rádio para o Gasparzinho" />
            <button className="primary" onClick={runCommand}>Pedir</button>
          </div>
          <div className="radio-filters">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="🔎 Buscar nome, frequência ou cidade" aria-label="Buscar rádio" />
            <select value={band} onChange={(e) => setBand(e.target.value)} aria-label="Filtrar por faixa">
              <option value="">Todas as faixas</option><option>FM estendido</option><option>FM tradicional</option><option>Comunitária</option><option>Online</option>
            </select>
            <button className={onlyFav ? 'primary' : ''} onClick={() => setOnlyFav(!onlyFav)}>⭐ Favoritas ({favorites.length})</button>
            <button onClick={() => setGrid(!grid)}>{grid ? '☰ Lista' : '▦ Grade'}</button>
          </div>
          <div className="radio-chips">
            <button className={!category ? 'primary' : ''} onClick={() => setCategory('')}>Todas</button>
            {RADIO_CATEGORIES.map((c) => <button key={c} className={category === c ? 'primary' : ''} onClick={() => setCategory(category === c ? '' : c)}>{c}</button>)}
          </div>
          {history.length > 0 && <p className="hint">🕘 Ouvidas: {history.slice(0, 6).map((id) => catalog.find((s) => s.id === id)).filter(Boolean).map((s) => `${s!.name} ${s!.freq}`).join(' · ')}</p>}
          <p className="hint">{filtered.length} emissora(s) · ✅ stream validado toca · ⏳ validação pendente fica no catálogo sem link inventado.</p>
          <div className={grid ? 'radio-grid' : 'radio-list'}>
            {filtered.map((s) => (
              <article key={s.id} className={`radio-card${s.id === current.id ? ' current' : ''}${s.validated ? '' : ' pending'}`}>
                <div className="radio-card-head"><strong>{s.name}</strong>
                  <button onClick={() => toggleFav(s.id)} aria-label={`Favoritar ${s.name}`}>{favorites.includes(s.id) ? '⭐' : '☆'}</button></div>
                <span className="radio-freq">{s.freq !== '—' ? `${s.freq} MHz` : 'Online'} · {s.city}</span>
                <small>{s.band} · {s.categories.join(' · ')}</small>
                <small className={s.validated ? 'green' : 'orange'}>{s.id === current.id && playing ? '🔴 Tocando agora' : s.validated ? '✅ Stream validado' : '⏳ Validação pendente'}</small>
                <button className={s.validated ? 'primary' : ''} disabled={!s.validated}
                  onClick={() => void playStation(s, true).then((ok) => { if (ok) notify(`📻 ${s.name} ${s.freq}`); else void autoSearch(s.id) })}>
                  {s.validated ? '▶️ Ouvir' : '⏳ Sem stream validado'}
                </button>
                {s.custom && <button onClick={() => setCustom((c) => c.filter((x) => x.id !== s.id))}>Excluir</button>}
              </article>
            ))}
          </div>
          {filtered.length === 0 && <p className="empty">Nenhuma emissora nesse filtro. Limpa a busca ou escolhe outra categoria.</p>}
          <details className="radio-add">
            <summary>➕ Adicionar Rádio</summary>
            <label>Nome<input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nome da emissora" /></label>
            <label>Frequência<input value={newFreq} onChange={(e) => setNewFreq(e.target.value)} placeholder="Ex.: 98,5" /></label>
            <label>URL oficial de streaming (https)<input value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="https://…" /></label>
            <label>Categoria<select value={newCat} onChange={(e) => setNewCat(e.target.value)}>{RADIO_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <button className="primary big" onClick={addCustom}>Adicionar e testar</button>
          </details>
        </div>
      )}
    </>
  )
}

export function ytId(url: string) { return youtubeId(url) }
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
  // Rolagem contínua sem buraco/faixa preta: dois grupos IDÊNTICOS lado a
  // lado e a trilha anda exatamente -50% (largura de um grupo), então o
  // segundo grupo entra onde o primeiro estava — loop perfeito, sem salto.
  // Cada grupo repete a sequência 2x para ser sempre mais largo que a tela
  // do iPhone (430px) e do app no desktop, nunca deixando área vazia.
  // Chaves únicas por cópia: antes a mesma lista era renderizada 2x com as
  // mesmas keys, o React se confundia a cada segundo (relógio) e o letreiro
  // falhava/piscava com faixa preta.
  const seq = (prefix: string) => [
    <span key={`${prefix}-usd`} className="tick tick-usd">💵 DÓLAR {brlFx(fx.usd)}</span>,
    <span key={`${prefix}-eur`} className="tick tick-eur">💶 EURO {brlFx(fx.eur)}</span>,
    <span key={`${prefix}-btc`} className="tick tick-btc">₿ BITCOIN {brlFx(fx.btc)}</span>,
    <span key={`${prefix}-real`} className="tick tick-real">🇧🇷 REAL R$ 1,00</span>,
    <span key={`${prefix}-hora`} className="tick tick-hora">🕐 BRASÍLIA {now}</span>,
    <span key={`${prefix}-fonte`} className="tick tick-fonte">{fx.error ? `⚠️ ${fx.error}` : `fonte: AwesomeAPI${fx.at ? ' · ' + fx.at : ''}`}</span>,
    <span key={`${prefix}-sep`} className="tick tick-sep" aria-hidden="true">👻✨</span>,
  ]
  const grupo = (id: string, hidden = false) => (
    <div className="ticker-group" aria-hidden={hidden || undefined}>{seq(`${id}a`)}{seq(`${id}b`)}</div>
  )
  return (
    <div className="ticker" aria-label="Letreiro de câmbio e hora de Brasília">
      <div className="ticker-track">{grupo('g1')}{grupo('g2', true)}</div>
    </div>
  )
}

export function openVideoLite() { window.dispatchEvent(new Event(OPEN_VIDEOLITE_EVENT)) }

/**
 * Player global do YouTube Video Lite: abre direto na busca, tocar na música
 * toca embutido aqui dentro e minimizar mantém o MESMO player montado, mas
 * escondidinho em segundo plano (sem miniatura na tela): continua tocando
 * enquanto ele usa o app e sobra só o botão play discreto para reabrir.
 * Montado uma vez no App — navegar entre abas não desmonta nem reinicia.
 */
export function VideoLitePlayer({ notify }: { notify: (m: string) => void }) {
  const [view, setView] = useState<'closed' | 'open' | 'mini'>('closed')
  const topSlot = useTopActionsSlot()
  const [busca, setBusca] = useState(() => localStorage.getItem('kr-yt-busca') || '')
  const [results, setResults] = useState<YoutubeResult[]>([])
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [genre, setGenre] = useState('')
  const [reserva, setReserva] = useState(false)
  const [current, setCurrent] = useState<YoutubeResult | null>(() => {
    const saved = localStorage.getItem('kr-yt')
    const id = saved ? youtubeId(saved) : ''
    return id ? { videoId: id, title: 'Último vídeo', author: '', lengthSeconds: 0, thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg` } : null
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragY, setDragY] = useState(0)
  const dragRef = useRef<{ y: number; t: number; id: number } | null>(null)
  const generation = useRef(0)
  const lastSearched = useRef('')

  useEffect(() => {
    const open = () => { setView('open'); setTimeout(() => inputRef.current?.focus(), 60) }
    window.addEventListener(OPEN_VIDEOLITE_EVENT, open)
    return () => window.removeEventListener(OPEN_VIDEOLITE_EVENT, open)
  }, [])

  const buscar = async (term?: string) => {
    const q = (term ?? busca).trim()
    if (!q) return
    const gen = ++generation.current
    lastSearched.current = q
    localStorage.setItem('kr-yt-busca', q)
    setLoading(true); setError(''); setReserva(false)
    try {
      const found = await searchYoutube(q)
      if (gen !== generation.current) return
      setResults(found); setSuggestions([])
      if (found.length) saveJSON(searchCacheKey(q), found)
      else setError('Nada encontrado para essa busca. Tenta outro nome ou um gênero abaixo.')
    } catch {
      if (gen !== generation.current) return
      // Reserva tocável: última lista boa desta busca, guardada no aparelho.
      const cached = loadJSON<YoutubeResult[]>(searchCacheKey(q), [])
      if (cached.length) {
        setResults(cached); setReserva(true)
        setError('Servidor de busca demorou — mostrando a última lista desta busca, dá para tocar nela. Toca em buscar de novo para atualizar.')
      } else {
        setResults([])
        setError('A busca demorou demais agora. Toca em buscar de novo (na 2ª vez costuma responder), escolhe um gênero, cola o link do vídeo ou usa a reserva abaixo.')
      }
    } finally { if (gen === generation.current) setLoading(false) }
  }

  // Busca automática ao digitar (debounce) + sugestões semelhantes.
  useEffect(() => {
    if (view !== 'open') return
    const q = busca.trim()
    if (q.length < 3 || q === lastSearched.current) { setSuggestions([]); return }
    const gen = generation.current
    const suggestTimer = setTimeout(() => {
      void fetchSuggestions(q).then((s) => { if (gen === generation.current) setSuggestions(s) })
    }, 300)
    const searchTimer = setTimeout(() => { void buscar(q) }, 750)
    return () => { clearTimeout(suggestTimer); clearTimeout(searchTimer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca, view])

  const escolher = (term: string, genreId = '') => {
    setGenre(genreId); setBusca(term); setSuggestions([])
    void buscar(term)
  }

  const tocar = (r: YoutubeResult) => {
    setCurrent(r)
    localStorage.setItem('kr-yt', `https://youtu.be/${r.videoId}`)
    window.dispatchEvent(new Event('kr-video-play')) // pausa a rádio p/ não misturar
    notify(`▶️ Tocando aqui dentro: ${r.title}`)
  }

  const semelhantes = similarQueries(busca, results, current)

  // Minimizar sensível: responde já no encostar do dedo (pointerdown), sem
  // esperar o clique soltar; o player some escondido e segue tocando.
  const minimizar = () => {
    dragRef.current = null; setDragY(0); setView('mini')
    notify('▶️ Minimizado e escondido — continua tocando em segundo plano. Toca no play lá no topo para reabrir')
  }
  // Gesto fácil: arrastar a barrinha/cabeçalho para baixo minimiza.
  // Limiar curto (36px) ou puxada rápida — sensível, sem precisar arrastar muito.
  const dragStart = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    dragRef.current = { y: e.clientY, t: performance.now(), id: e.pointerId }
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  const dragMove = (e: React.PointerEvent) => {
    const d = dragRef.current
    if (!d || d.id !== e.pointerId) return
    const dy = Math.max(0, e.clientY - d.y)
    setDragY(dy)
    const velocidade = dy / Math.max(1, performance.now() - d.t)
    if (dy > 36 || (dy > 18 && velocidade > 0.45)) minimizar()
  }
  const dragEnd = () => { dragRef.current = null; setDragY(0) }

  if (view === 'closed') {
    const fabBtn = (cls: string) => (
      <button className={cls} onClick={() => { setView('open'); setTimeout(() => inputRef.current?.focus(), 60) }} aria-label="Abrir YouTube Video Lite: buscar música">▶️</button>
    )
    return topSlot ? createPortal(fabBtn('iconbtn top-action-btn'), topSlot) : fabBtn('video-fab')
  }
  return (
    <>
    {/* Minimizado: este bloco some da tela (CSS .video-lite.mini) mas o iframe
        continua montado e tocando em segundo plano — não desmontar nem trocar
        a key, senão a música reinicia/para. */}
    <div className={view === 'mini' ? 'video-lite mini' : 'video-lite open'} role="dialog" aria-label="YouTube Video Lite" aria-hidden={view === 'mini'}
      style={view === 'open' && dragY > 0 ? { transform: `translateY(${dragY}px)`, opacity: Math.max(.45, 1 - dragY / 260), transition: 'none' } : undefined}>
      <div className="video-lite-grab" role="button" aria-label="Arrastar para baixo para minimizar e continuar tocando escondido"
        onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd}>
        <span className="video-lite-grab-bar" />
        <small>⌄ arrasta para baixo para minimizar</small>
      </div>
      <div className="video-lite-head" onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd}>
        <strong>▶️ YouTube Video Lite</strong>
        <button className="video-minimize" aria-label="Minimizar agora e continuar tocando escondido"
          onPointerDown={(e) => { e.preventDefault(); minimizar() }}
          onClick={(e) => { if (e.detail === 0) minimizar() }}>➖ Minimizar</button>
        <button className="video-lite-close" aria-label="Fechar player" onClick={() => { setView('closed'); setCurrent(null) }}>✕</button>
      </div>
      {current
        ? <iframe key={current.videoId} title={current.title} src={youtubeEmbedUrl(current.videoId, true)} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        : <p className="hint video-lite-empty">Digita o nome de quem você quer ouvir — a busca é automática — ou toca num gênero. A música toca aqui dentro, sem sair do FinanceKR.</p>}
      {view === 'open' && (
        <div className="video-lite-body">
          <label>🔍 Pesquisar música, artista ou gênero
            <input ref={inputRef} value={busca} onChange={(e) => { setBusca(e.target.value); setGenre('') }}
              onKeyDown={(e) => { if (e.key === 'Enter') void buscar() }}
              placeholder="Ex.: Funk 2027, MC Tuto, sertanejo…" aria-label="Pesquisar música no YouTube" />
          </label>
          <div className="music-chips" aria-label="Gêneros musicais">
            {MUSIC_GENRES.map((g) => (
              <button key={g.id} className={genre === g.id ? 'music-chip active' : 'music-chip'} onClick={() => escolher(g.query, g.id)}>
                {g.emoji} {g.label}
              </button>
            ))}
          </div>
          {suggestions.length > 0 && (
            <div className="music-suggestions" aria-label="Sugestões semelhantes">
              <small>✨ Parecido com o que você procura:</small>
              <div className="music-chips">
                {suggestions.map((s) => <button key={s} className="music-chip suggest" onClick={() => escolher(s)}>🔎 {s}</button>)}
              </div>
            </div>
          )}
          <button className="primary big" disabled={!busca.trim() || loading} onClick={() => void buscar()}>
            {loading ? '🔍 Buscando… (1ª vez pode demorar um pouco)' : '🔍 Buscar aqui dentro'}
          </button>
          {error && <p className="error">{error}</p>}
          {reserva && <p className="hint">📦 Lista de reserva guardada no aparelho — toca na música para ouvir.</p>}
          <div className="video-results">
            {results.map((r) => (
              <button key={r.videoId} className={current?.videoId === r.videoId ? 'video-result active' : 'video-result'} onClick={() => tocar(r)}>
                <img src={r.thumbnail} alt="" loading="lazy" />
                <span><strong>{r.title}</strong><small>{r.author}{r.lengthSeconds ? ` · ${formatDuration(r.lengthSeconds)}` : ''}</small></span>
                <b>▶️</b>
              </button>
            ))}
          </div>
          {results.length > 0 && semelhantes.length > 0 && (
            <div className="music-suggestions" aria-label="Músicas semelhantes">
              <small>🎵 Semelhantes — mais de quem você quer ouvir:</small>
              <div className="music-chips">
                {semelhantes.map((s) => <button key={s} className="music-chip suggest" onClick={() => escolher(s)}>{s}</button>)}
              </div>
            </div>
          )}
          <p className="hint">➖ Minimizar (botão grande, responde no encostar) ou arrastar a barrinha para baixo some com o player da tela e a música continua tocando escondida em segundo plano — sobra só o ▶️ bem pequeno lá no topo, junto dos temas, para reabrir. Com a tela bloqueada o iOS/YouTube pode pausar — isso é limite do iPhone, não do FinanceKR.</p>
          <div className="row small">
            {busca.trim() && <a className="btnlink" href={youtubeSearchUrl(busca)} target="_blank" rel="noreferrer">Reserva: buscar no site do YouTube</a>}
            <a className="btnlink" href={VIDEO_LITE_APP_STORE_URL} target="_blank" rel="noreferrer">🍎 Instalar Video Lite (opcional)</a>
          </div>
        </div>
      )}
    </div>
    {view === 'mini' && (topSlot
      ? createPortal(
        <button className="iconbtn top-action-btn" onClick={() => setView('open')}
          aria-label={current ? `Reabrir YouTube — tocando escondido: ${current.title}` : 'Reabrir YouTube Video Lite'}
          title={current ? `Tocando escondido: ${current.title} — toca para reabrir` : 'Reabrir YouTube'}>▶️</button>, topSlot)
      : (
        <button className="video-fab playing" onClick={() => setView('open')}
          aria-label={current ? `Reabrir YouTube — tocando escondido: ${current.title}` : 'Reabrir YouTube Video Lite'}
          title={current ? `Tocando escondido: ${current.title} — toca para reabrir` : 'Reabrir YouTube'}>▶️</button>
      ))}
    </>
  )
}

export function YoutubeSpotify() {
  const [sp, setSp] = useState(() => localStorage.getItem('kr-sp') || '')
  return (
    <div className="card">
      <h3>▶️ YouTube Video Lite e 🎧 Spotify</h3>
      <div className="media-body">
        <p className="hint">Abre direto na pesquisa, aqui dentro do FinanceKR: digita a música, toca nela e ela toca embutida. Minimizar continua tocando enquanto você usa o app (tela bloqueada pode pausar no iOS).</p>
        <button className="primary big" onClick={openVideoLite}>▶️ Abrir e pesquisar música</button>
        <a className="btnlink" href={VIDEO_LITE_APP_STORE_URL} target="_blank" rel="noreferrer">🍎 Instalar o app Video Lite (opcional, App Store)</a>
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
