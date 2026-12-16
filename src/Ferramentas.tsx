import { useEffect, useRef, useState } from 'react'
import { brl, parseMoney, uid } from './lib'
import { qrMatrix } from './pixqr'
import { captureCurrentPlace } from './local'
import {
  CAPITALS, ENEM, INVENTIONS, LIBRAS, PHRASES, QUIZ, QUOTES, SCIENTISTS, TOOLS, UNITS,
  analyzeIngredients, convertUnit, daysBetween, fakeNewsScore, fixText, haversineKm,
  moonPhase, splitBill, strongPassword, weatherCodeLabel, wordStats, type ToolDef,
} from './ferramentas'

const KEY = 'financekr-ferramentas-v1'
interface Saved { favs: string[]; cards: { id: string; front: string; back: string }[]; plants: { id: string; name: string; every: number; last: string }[]; quotes: string[] }
const emptySaved: Saved = { favs: [], cards: [], plants: [], quotes: [] }
function loadSaved(): Saved {
  try { return { ...emptySaved, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return emptySaved }
}
async function fetchJson(url: string, ms = 9000): Promise<any> {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms)
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(String(r.status)); return await r.json() }
  finally { clearTimeout(t) }
}
const enc = encodeURIComponent
function QrSvg({ text, size = 220 }: { text: string; size?: number }) {
  const m = text ? qrMatrix(text) : null
  if (!m) return <p className="hint">Texto grande demais pro QR.</p>
  const n = m.length; const cell = size / (n + 8)
  return (
    <svg width={size} height={size} style={{ background: '#fff', borderRadius: 12 }} role="img" aria-label="QR Code">
      {m.map((row, y) => row.map((v, x) => v
        ? <rect key={`${x}-${y}`} x={(x + 4) * cell} y={(y + 4) * cell} width={cell + 0.5} height={cell + 0.5} fill="#111" /> : null))}
    </svg>
  )
}

export default function Ferramentas({ notify }: { notify: (m: string) => void }) {
  const [saved, setSaved] = useState<Saved>(loadSaved)
  const [query, setQuery] = useState('')
  const [onlyFav, setOnlyFav] = useState(false)
  const [active, setActive] = useState<ToolDef | null>(null)
  const save = (s: Saved) => { setSaved(s); try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* aparelho cheio */ } }
  const toggleFav = (id: string) => save({ ...saved, favs: saved.favs.includes(id) ? saved.favs.filter((f) => f !== id) : [...saved.favs, id] })
  const list = TOOLS.filter((t) => (!onlyFav || saved.favs.includes(t.id))
    && (t.name + t.cat + t.desc).toLowerCase().includes(query.toLowerCase()))

  if (active) return (
    <section>
      <button onClick={() => setActive(null)}>⬅️ Voltar pras ferramentas</button>
      <div className="card" style={{ marginTop: 10 }}>
        <h2>{active.icon} {active.name}{active.nova ? ' ✨ nova' : ''}</h2>
        <p className="hint">{active.desc}</p>
        <ToolPanel id={active.id} saved={saved} save={save} notify={notify} />
      </div>
    </section>
  )

  return (
    <section>
      <div className="card">
        <h2>🧰 Ferramentas KR</h2>
        <p className="hint">{TOOLS.length} ferramentas gratuitas num só lugar — as das imagens que faltavam + 10 novas ✨. Toque na estrela pra favoritar.</p>
        <label>🔎 Buscar ferramenta<input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ex.: clima, xadrez, CEP…" /></label>
        <div className="row">
          <button className={onlyFav ? 'primary' : ''} onClick={() => setOnlyFav(!onlyFav)}>⭐ Favoritas ({saved.favs.length})</button>
          <button onClick={() => { setQuery(''); setOnlyFav(false) }}>Mostrar todas ({TOOLS.length})</button>
        </div>
      </div>
      <div className="tools-grid">
        {list.map((t) => (
          <div key={t.id} className="tool-card">
            <button className="tool-main" onClick={() => setActive(t)}>
              <span className="tool-icon">{t.icon}</span>
              <strong>{t.name}{t.nova ? ' ✨' : ''}</strong>
              <small>● {t.cat}</small>
            </button>
            <button className="tool-star" aria-label={`Favoritar ${t.name}`} onClick={() => toggleFav(t.id)}>
              {saved.favs.includes(t.id) ? '⭐' : '☆'}
            </button>
          </div>
        ))}
      </div>
      {list.length === 0 && <p className="empty card">Nenhuma ferramenta com esse nome. Limpa a busca pra ver todas.</p>}
    </section>
  )
}

function ToolPanel({ id, saved, save, notify }: { id: string; saved: Saved; save: (s: Saved) => void; notify: (m: string) => void }) {
  const [a, setA] = useState(''); const [b, setB] = useState(''); const [out, setOut] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<string>) => {
    setBusy(true); setOut('⏳ Buscando…')
    try { setOut(await fn()) } catch { setOut('⚠️ Não consegui buscar agora (internet ou serviço fora). Tenta de novo daqui a pouco.') }
    setBusy(false)
  }
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); notify('📋 Copiado!') } catch { notify('Não consegui copiar neste aparelho.') } }
  const link = (label: string, url: string) => <p><a href={url} target="_blank" rel="noreferrer">🔗 {label}</a></p>

  switch (id) {
    case 'cep': return (<div>
      <label>CEP<input inputMode="numeric" value={a} onChange={(e) => setA(e.target.value)} placeholder="Ex.: 03977000" /></label>
      <button className="primary big" disabled={busy} onClick={() => run(async () => {
        const cep = a.replace(/\D/g, ''); if (cep.length !== 8) return 'Digite o CEP com 8 números.'
        const d = await fetchJson(`https://viacep.com.br/ws/${cep}/json/`)
        return d.erro ? 'CEP não encontrado.' : `📍 ${d.logradouro || '—'}, ${d.bairro || '—'} · ${d.localidade}/${d.uf}`
      })}>Buscar endereço</button>{out && <p>{out}</p>}
    </div>)
    case 'clima': case 'sollua': return <Weather sunMoon={id === 'sollua'} />
    case 'moedas': return (<div>
      <label>Valor em R$<input inputMode="decimal" value={a} onChange={(e) => setA(e.target.value)} placeholder="100" /></label>
      <label>Moeda<select value={b || 'USD'} onChange={(e) => setB(e.target.value)}>
        {['USD', 'EUR', 'GBP', 'ARS', 'BTC'].map((m) => <option key={m}>{m}</option>)}</select></label>
      <button className="primary big" disabled={busy} onClick={() => run(async () => {
        const cur = b || 'USD'; const d = await fetchJson(`https://economia.awesomeapi.com.br/json/last/${cur}-BRL`)
        const rate = parseFloat(d[`${cur}BRL`].bid); const v = parseFloat(a.replace(',', '.')) || 0
        return `💱 1 ${cur} = ${brl(Math.round(rate * 100))} · R$ ${a || 0} = ${(v / rate).toFixed(cur === 'BTC' ? 6 : 2)} ${cur}`
      })}>Converter com cotação de agora</button>{out && <p>{out}</p>}
    </div>)
    case 'medidas': return <Measures />
    case 'tradutor': return (<div>
      <label>Texto<textarea value={a} onChange={(e) => setA(e.target.value)} placeholder="Escreva em português…" /></label>
      <label>Para<select value={b || 'en'} onChange={(e) => setB(e.target.value)}>
        <option value="en">Inglês</option><option value="es">Espanhol</option><option value="fr">Francês</option><option value="it">Italiano</option><option value="de">Alemão</option><option value="ja">Japonês</option></select></label>
      <button className="primary big" disabled={busy || !a.trim()} onClick={() => run(async () => {
        const d = await fetchJson(`https://api.mymemory.translated.net/get?q=${enc(a)}&langpair=pt|${b || 'en'}`)
        return '🌐 ' + (d.responseData?.translatedText || 'sem tradução')
      })}>Traduzir</button>{out && <><p>{out}</p><button onClick={() => copy(out.replace('🌐 ', ''))}>📋 Copiar tradução</button></>}
    </div>)
    case 'dicionario': return (<div>
      <label>Palavra<input value={a} onChange={(e) => setA(e.target.value)} placeholder="Ex.: saudade" /></label>
      <button className="primary big" disabled={busy || !a.trim()} onClick={() => run(async () => {
        const d = await fetchJson(`https://api.dicionario-aberto.net/word/${enc(a.trim().toLowerCase())}`)
        const xml: string = d?.[0]?.xml || ''
        const def = xml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
        return def ? `📖 ${def.slice(0, 600)}` : 'Palavra não encontrada nesse dicionário.'
      })}>Buscar significado</button>{out && <p>{out}</p>}
    </div>)
    case 'corrigir': return (<div>
      <label>Seu texto<textarea value={a} onChange={(e) => setA(e.target.value)} placeholder="cola aqui o texto bagunçado" /></label>
      <button className="primary big" onClick={() => setOut(fixText(a))}>✏️ Corrigir</button>
      {out && <><p className="card">{out}</p><button onClick={() => copy(out)}>📋 Copiar corrigido</button></>}
      <p className="hint">Arruma maiúsculas, espaços, pontuação e abreviações comuns (vc, tbm, pq).</p>
    </div>)
    case 'wikipedia': return (<div>
      <label>Assunto<input value={a} onChange={(e) => setA(e.target.value)} placeholder="Ex.: Santos Dumont" /></label>
      <button className="primary big" disabled={busy || !a.trim()} onClick={() => run(async () => {
        const d = await fetchJson(`https://pt.wikipedia.org/api/rest_v1/page/summary/${enc(a.trim().replace(/ /g, '_'))}`)
        return `📚 ${d.title}\n${d.extract || ''}`
      })}>Buscar na Wikipédia</button>{out && <p style={{ whiteSpace: 'pre-line' }}>{out}</p>}
    </div>)
    case 'noticias': return (<div>
      <button className="primary big" disabled={busy} onClick={() => run(async () => {
        const d = await fetchJson('https://api.gdeltproject.org/api/v2/doc/doc?query=Brasil&mode=artlist&maxrecords=8&format=json&sort=datedesc&sourcelang=portuguese')
        const arts = (d.articles || []).slice(0, 8)
        return arts.length ? arts.map((x: any) => `📰 ${x.title}`).join('\n') : 'Sem manchetes agora.'
      })}>📰 Ver manchetes de agora</button>
      {out && <p style={{ whiteSpace: 'pre-line' }}>{out}</p>}
      {link('Google Notícias', 'https://news.google.com/?hl=pt-BR')}
    </div>)
    case 'fuso': {
      const zones: [string, string][] = [['São Paulo', 'America/Sao_Paulo'], ['Nova York', 'America/New_York'], ['Londres', 'Europe/London'], ['Paris', 'Europe/Paris'], ['Tóquio', 'Asia/Tokyo'], ['Sydney', 'Australia/Sydney'], ['Los Angeles', 'America/Los_Angeles'], ['Lisboa', 'Europe/Lisbon']]
      return <div>{zones.map(([city, tz]) => (
        <p key={tz} className="barrow"><span>{city}</span><b>{new Date().toLocaleTimeString('pt-BR', { timeZone: tz, hour: '2-digit', minute: '2-digit' })}</b></p>))}
        <p className="hint">Horário de agora em cada cidade.</p></div>
    }
    case 'cronometro': return <Stopwatch />
    case 'pomodoro': return <Pomodoro notify={notify} />
    case 'senha': return (<div>
      <label>Tamanho<select value={a || '16'} onChange={(e) => setA(e.target.value)}>{[12, 16, 20, 24].map((n) => <option key={n}>{n}</option>)}</select></label>
      <button className="primary big" onClick={() => setOut(strongPassword(parseInt(a || '16', 10)))}>🔐 Gerar senha forte</button>
      {out && <><p className="card" style={{ wordBreak: 'break-all' }}><b>{out}</b></p><button onClick={() => copy(out)}>📋 Copiar</button></>}
      <p className="hint">Gerada só no seu celular. Não compartilhe senha com ninguém.</p>
    </div>)
    case 'wifiqr': return (<div>
      <label>Nome da rede Wi-Fi<input value={a} onChange={(e) => setA(e.target.value)} /></label>
      <label>Senha do Wi-Fi<input value={b} onChange={(e) => setB(e.target.value)} /></label>
      {a && <div style={{ textAlign: 'center' }}><QrSvg text={`WIFI:T:WPA;S:${a};P:${b};;`} /><p className="hint">A visita escaneia com a câmera e conecta sem digitar a senha.</p></div>}
    </div>)
    case 'dividir': return (<div>
      <label>Valor total da conta (R$)<input inputMode="decimal" value={a} onChange={(e) => setA(e.target.value)} /></label>
      <label>Quantas pessoas<input inputMode="numeric" value={b} onChange={(e) => setB(e.target.value)} placeholder="4" /></label>
      <div className="row">{[0, 10, 13].map((tip) => (
        <button key={tip} onClick={() => { const r = splitBill(parseMoney(a), parseInt(b) || 1, tip); setOut(`Com ${tip}% de gorjeta: total ${brl(r.withTip)} · cada um paga ${brl(r.each)}`) }}>
          Gorjeta {tip}%</button>))}</div>
      {out && <p><b>{out}</b></p>}
    </div>)
    case 'datas': return (<div>
      <label>Data inicial<input type="date" value={a} onChange={(e) => setA(e.target.value)} /></label>
      <label>Data final<input type="date" value={b} onChange={(e) => setB(e.target.value)} /></label>
      {a && b && <p><b>{Math.abs(daysBetween(a, b))} dias</b> {daysBetween(a, b) >= 0 ? 'entre as datas' : '(a final é antes da inicial)'} · {Math.floor(Math.abs(daysBetween(a, b)) / 7)} semanas e {Math.abs(daysBetween(a, b)) % 7} dias</p>}
    </div>)
    case 'sorteador': return (<div>
      <label>Nomes (um por linha) ou deixe vazio pra sortear número<textarea value={a} onChange={(e) => setA(e.target.value)} placeholder={'Maria\nJoão\nAna'} /></label>
      <label>Número máximo (se for número)<input inputMode="numeric" value={b} onChange={(e) => setB(e.target.value)} placeholder="100" /></label>
      <button className="primary big" onClick={() => {
        const names = a.split('\n').map((s) => s.trim()).filter(Boolean)
        setOut(names.length ? `🎉 Sorteado: ${names[Math.floor(Math.random() * names.length)]}`
          : `🎲 Número sorteado: ${1 + Math.floor(Math.random() * (parseInt(b) || 100))}`)
      }}>🎰 Sortear</button>{out && <p><b>{out}</b></p>}
    </div>)
    case 'contador': {
      const s = wordStats(a)
      return (<div><label>Texto<textarea value={a} onChange={(e) => setA(e.target.value)} /></label>
        <p>🔢 <b>{s.words}</b> palavras · <b>{s.chars}</b> letras/caracteres · <b>{s.sentences}</b> frases · leitura de ~<b>{s.readMin} min</b></p></div>)
    }
    case 'lanterna': return <Flashlight />
    case 'nivel': return <Level />
    case 'decibel': return <Decibel />
    case 'qr': case 'barras': return <ScannerTool barcode={id === 'barras'} notify={notify} />
    case 'arquivos': return <FilesTool notify={notify} />
    case 'removerfundo': return <RemoveBg notify={notify} />
    case 'transcrever': return <Transcribe notify={notify} />
    case 'sons': return <RelaxSounds />
    case 'velocidade': return (<div>
      <button className="primary big" disabled={busy} onClick={() => run(async () => {
        const t0 = performance.now()
        const r = await fetch('https://speed.cloudflare.com/__down?bytes=2000000', { cache: 'no-store' })
        const buf = await r.arrayBuffer(); const sec = (performance.now() - t0) / 1000
        return `🚀 Download: ${((buf.byteLength * 8) / sec / 1e6).toFixed(1)} Mbps (teste de 2 MB)`
      })}>🚀 Testar velocidade</button>{out && <p><b>{out}</b></p>}
    </div>)
    case 'loterias': return (<div>
      <label>Seus números (separados por espaço)<input value={a} onChange={(e) => setA(e.target.value)} placeholder="05 12 23 34 41 56" /></label>
      <label>Números sorteados<input value={b} onChange={(e) => setB(e.target.value)} placeholder="cole do resultado" /></label>
      <button className="primary big" onClick={() => {
        const mine = new Set(a.split(/\D+/).filter(Boolean).map(Number))
        const drawn = b.split(/\D+/).filter(Boolean).map(Number)
        const hits = drawn.filter((n) => mine.has(n))
        setOut(`🍀 Você acertou ${hits.length} número(s)${hits.length ? ': ' + hits.join(', ') : ''}.`)
      }}>Conferir acertos</button>{out && <p><b>{out}</b></p>}
      {link('Resultado oficial Caixa Loterias', 'https://loterias.caixa.gov.br/')}
    </div>)
    case 'ondeassistir': return (<div>
      <label>Filme ou série<input value={a} onChange={(e) => setA(e.target.value)} /></label>
      {a && <>{link('Buscar no JustWatch', `https://www.justwatch.com/br/busca?q=${enc(a)}`)}{link('Buscar no Google', `https://www.google.com/search?q=${enc(a + ' onde assistir streaming')}`)}</>}
    </div>)
    case 'letras': return (<div>
      <label>Música ou artista<input value={a} onChange={(e) => setA(e.target.value)} /></label>
      {a && <>{link('Letras.mus.br', `https://www.letras.mus.br/?q=${enc(a)}`)}{link('Vagalume', `https://www.vagalume.com.br/search.php?q=${enc(a)}`)}</>}
    </div>)
    case 'esportes': return (<div>
      <label>Time ou campeonato<input value={a} onChange={(e) => setA(e.target.value)} placeholder="Ex.: Corinthians hoje" /></label>
      {link('Jogos de hoje (Google)', `https://www.google.com/search?q=${enc(a || 'futebol hoje placar ao vivo')}`)}
      {link('ge.globo — futebol', 'https://ge.globo.com/futebol/')}
    </div>)
    case 'encomenda': return (<div>
      <label>Código de rastreio<input value={a} onChange={(e) => setA(e.target.value)} /></label>
      {a && <>{link('Correios', `https://rastreamento.correios.com.br/app/index.php?objeto=${enc(a)}`)}
        {link('Buscar o código no Google', `https://www.google.com/search?q=${enc('rastrear ' + a)}`)}
        <button onClick={() => copy(a)}>📋 Copiar código</button></>}
      <p className="hint">Shopee/Mercado Livre: o rastreio fica dentro do app da compra, em Meus pedidos.</p>
    </div>)
    case 'farmacia': return (<div>
      <button className="primary big" onClick={() => {
        navigator.geolocation?.getCurrentPosition(
          (p) => window.open(`https://www.google.com/maps/search/farmácia/@${p.coords.latitude},${p.coords.longitude},15z`, '_blank'),
          () => window.open('https://www.google.com/maps/search/farmácia+perto+de+mim', '_blank'))
      }}>💊 Abrir farmácias perto de mim no mapa</button>
      <p className="hint">Usa sua localização só agora, pra abrir o mapa. Nada fica gravado.</p>
    </div>)
    case 'onibus': return (<div>
      <label>De onde pra onde?<input value={a} onChange={(e) => setA(e.target.value)} placeholder="Ex.: Sapopemba para Sé" /></label>
      {link('Rota de ônibus/metrô no mapa', `https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=${enc(a || 'São Paulo')}`)}
      {link('Metrô SP — linhas e horários', 'https://www.metro.sp.gov.br/')}
      {link('SPTrans — ônibus', 'https://www.sptrans.com.br/')}
    </div>)
    case 'guia': return (<div>
      <label>Cidade<input value={a} onChange={(e) => setA(e.target.value)} placeholder="Ex.: Ubatuba" /></label>
      {a && <>{link('O que fazer lá', `https://www.google.com/search?q=${enc('o que fazer em ' + a)}`)}
        {link('Ver no mapa', `https://www.google.com/maps/search/${enc(a)}`)}</>}
    </div>)
    case 'mares': return (<div>
      <label>Praia/cidade<input value={a} onChange={(e) => setA(e.target.value)} placeholder="Ex.: Santos" /></label>
      {link('Tábua de marés oficial (Marinha)', 'https://www.marinha.mil.br/chm/tabuas-de-mare')}
      {a && link(`Maré em ${a} hoje`, `https://www.google.com/search?q=${enc('tábua de marés ' + a + ' hoje')}`)}
      <p>🌙 Lua de hoje: {moonPhase().emoji} {moonPhase().name} ({moonPhase().illum}% iluminada) — maré mais forte perto da lua cheia e nova.</p>
    </div>)
    case 'astronomia': {
      const m = moonPhase()
      return (<div><p>{m.emoji} <b>{m.name}</b> · {m.illum}% iluminada · {m.age} dias de idade</p>
        <button className="primary big" disabled={busy} onClick={() => run(async () => {
          const d = await fetchJson('https://api.wheretheiss.at/v1/satellites/25544')
          return `🛰️ Estação Espacial agora: latitude ${Number(d.latitude).toFixed(1)}°, longitude ${Number(d.longitude).toFixed(1)}°, altitude ${Math.round(d.altitude)} km`
        })}>🛰️ Onde está a Estação Espacial?</button>{out && <p>{out}</p>}</div>)
    }
    case 'receitas': return (<div>
      <label>O que você tem em casa?<input value={a} onChange={(e) => setA(e.target.value)} placeholder="Ex.: frango e batata" /></label>
      {a && link('Buscar receitas', `https://www.google.com/search?q=${enc('receita fácil com ' + a)}`)}
      <label>Receita pra quantas pessoas? (original)<input inputMode="numeric" value={b} onChange={(e) => setB(e.target.value)} placeholder="4" /></label>
      <p className="hint">Pra dobrar a receita, dobre cada ingrediente. Pra metade, divida por 2. Ex.: receita pra {b || 4} → pra {(parseInt(b) || 4) * 2} pessoas, multiplique tudo por 2.</p>
    </div>)
    case 'plantas': return <Plants saved={saved} save={save} />
    case 'flashcards': return <Flashcards saved={saved} save={save} />
    case 'capitais': return (<div>
      <label>Buscar país ou capital<input value={a} onChange={(e) => setA(e.target.value)} /></label>
      {CAPITALS.filter(([c, cap]) => (c + cap).toLowerCase().includes(a.toLowerCase()))
        .map(([c, cap]) => <p key={c} className="barrow"><span>{c}</span><b>{cap}</b></p>)}
    </div>)
    case 'distancia': return (<div>
      <label>Cidade 1<input value={a} onChange={(e) => setA(e.target.value)} placeholder="São Paulo" /></label>
      <label>Cidade 2<input value={b} onChange={(e) => setB(e.target.value)} placeholder="Rio de Janeiro" /></label>
      <button className="primary big" disabled={busy || !a || !b} onClick={() => run(async () => {
        const geo = async (city: string) => {
          const d = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?name=${enc(city)}&count=1&language=pt`)
          if (!d.results?.length) throw new Error(city)
          return d.results[0]
        }
        const [c1, c2] = await Promise.all([geo(a), geo(b)])
        const km = haversineKm(c1.latitude, c1.longitude, c2.latitude, c2.longitude)
        return `🧭 ${c1.name} → ${c2.name}: ${km} km em linha reta (de carro é mais).`
      })}>Calcular distância</button>{out && <p><b>{out}</b></p>}
    </div>)
    case 'libras': return (<div>
      <label>Digite uma palavra<input value={a} onChange={(e) => setA(e.target.value.toUpperCase())} placeholder="OLA" /></label>
      {a && <p>{a.split('').map((ch, i) => <span key={i} className="card" style={{ display: 'inline-block', margin: 3, padding: '6px 10px' }}><b>{ch}</b><br /><small>{LIBRAS[ch] || '—'}</small></span>)}</p>}
      {link('Tradutor VLibras (gov.br)', 'https://www.gov.br/governodigital/pt-br/vlibras')}
      <p className="hint">Descrição simples do alfabeto manual. Pra conversar, o VLibras traduz texto pra Libras.</p>
    </div>)
    case 'xadrez': return <Chess />
    case 'quiz': return <QuizGame items={QUIZ} title="Quiz" />
    case 'enem': return <QuizGame items={ENEM.map((e) => ({ q: `[${e.area}] ${e.q}`, opts: e.opts, ok: e.ok }))} title="Simulado" />
    case 'palavras': return <WordGame />
    case 'jogos': return <TicTacToe />
    case 'atlas': return (<div>
      <label>Idioma<select value={a || 'Inglês'} onChange={(e) => setA(e.target.value)}>{Object.keys(PHRASES).map((l) => <option key={l}>{l}</option>)}</select></label>
      {(PHRASES[a || 'Inglês']).map(([pt, tr]) => <p key={pt} className="barrow"><span>{pt}</span><b>{tr}</b></p>)}
    </div>)
    case 'invencoes': return <div>{INVENTIONS.map(([y, n]) => <p key={y} className="barrow"><span>{n}</span><b>{y}</b></p>)}</div>
    case 'cientistas': return (<div>
      <label>Buscar<input value={a} onChange={(e) => setA(e.target.value)} /></label>
      {SCIENTISTS.filter(([n, d]) => (n + d).toLowerCase().includes(a.toLowerCase()))
        .map(([n, d]) => <p key={n} className="barrow"><span><b>{n}</b></span><span>{d}</span></p>)}
    </div>)
    case 'citacoes': {
      const all = [...QUOTES, ...saved.quotes]
      return (<div>
        <button className="primary big" onClick={() => setOut(all[Math.floor(Math.random() * all.length)])}>💬 Frase pra agora</button>
        {out && <><p className="card">{out}</p><button onClick={() => copy(out)}>📋 Copiar pra compartilhar</button></>}
        <label>Guardar sua frase<input value={a} onChange={(e) => setA(e.target.value)} /></label>
        <button onClick={() => { if (a.trim()) { save({ ...saved, quotes: [...saved.quotes, a.trim()] }); setA(''); notify('💬 Frase guardada!') } }}>Guardar frase</button>
      </div>)
    }
    case 'arte': return <ArtTool notify={notify} />
    case 'etiquetas': return (<div>
      <label>Produto<input value={a} onChange={(e) => setA(e.target.value)} placeholder="Ex.: Camiseta" /></label>
      <label>Preço (R$)<input inputMode="decimal" value={b} onChange={(e) => setB(e.target.value)} placeholder="49,90" /></label>
      <div className="card" style={{ textAlign: 'center', border: '2px dashed currentColor' }}>
        <strong style={{ fontSize: 20 }}>{a || 'Produto'}</strong>
        <div style={{ fontSize: 34, fontWeight: 800 }}>{brl(parseMoney(b))}</div>
        <small>KR Achadinhos PRO</small>
      </div>
      <button className="primary big" onClick={() => window.print()}>🖨️ Imprimir / salvar PDF</button>
    </div>)
    case 'ingredientes': {
      const r = analyzeIngredients(a)
      return (<div>
        <label>Cole a lista de ingredientes do rótulo<textarea value={a} onChange={(e) => setA(e.target.value)} placeholder="farinha de trigo, açúcar, óleo vegetal, sal…" /></label>
        {a.trim() && <><p>{r.count} ingrediente(s) na lista:</p>{r.alerts.map((m) => <p key={m}>{m}</p>)}</>}
        <p className="hint">Alerta simples por palavras do rótulo — não substitui orientação médica.</p>
      </div>)
    }
    case 'fakenews': return <FakeNews a={a} setA={setA} />
    case 'socorros': return (<div>
      <p><b>Emergência:</b> SAMU <a href="tel:192">192</a> · Bombeiros <a href="tel:193">193</a> · Polícia <a href="tel:190">190</a></p>
      <ul>
        <li><b>Engasgo:</b> peça pra tossir; se não respirar, abrace por trás e aperte acima do umbigo (manobra de Heimlich) e ligue 192.</li>
        <li><b>Corte sangrando:</b> aperte com pano limpo por 10 min sem soltar; se não parar, 192.</li>
        <li><b>Queimadura:</b> água corrente fria por 10 min; não passe pasta, óleo nem gelo direto.</li>
        <li><b>Desmaio:</b> deite a pessoa, levante as pernas, afrouxe a roupa; se não acordar em 1 min, 192.</li>
        <li><b>Dor no peito:</b> pare tudo e ligue 192 na hora.</li>
      </ul>
      <p className="hint">Orientação básica. Em emergência de verdade, ligue 192 primeiro.</p>
    </div>)
    default: return <p className="hint">Ferramenta em preparação.</p>
  }
}

function Weather({ sunMoon }: { sunMoon: boolean }) {
  const moon = moonPhase()
  const [city, setCity] = useState('São Paulo')
  const [busy, setBusy] = useState(false)
  const [place, setPlace] = useState('')
  const [result, setResult] = useState('')
  const [error, setError] = useState('')

  const loadWeather = async (lat: number, lng: number, label: string) => {
    const d = await fetchJson(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,rain,weather_code&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max&timezone=auto&forecast_days=4`)
    const days = d.daily.time.map((t: string, i: number) =>
      `${t.split('-').reverse().slice(0, 2).join('/')}: ${Math.round(d.daily.temperature_2m_min[i])}° a ${Math.round(d.daily.temperature_2m_max[i])}° · chuva ${d.daily.precipitation_probability_max[i] ?? 0}%`).join('\n')
    const rainNow = Number(d.current.precipitation || 0)
    const updated = typeof d.current.time === 'string' ? d.current.time.slice(11, 16) : ''
    setPlace(label)
    setResult(`${weatherCodeLabel(Number(d.current.weather_code))}\n🌡️ Agora: ${Math.round(d.current.temperature_2m)}°C\n🥵 Sensação térmica: ${Math.round(d.current.apparent_temperature)}°C\n💧 Umidade: ${Math.round(d.current.relative_humidity_2m)}%\n🌧️ Chuva agora: ${rainNow > 0 ? `${rainNow.toLocaleString('pt-BR')} mm` : 'sem chuva neste momento'} · chance hoje ${d.daily.precipitation_probability_max[0] ?? 0}%${updated ? `\n🕐 Atualizado às ${updated}` : ''}\n🌅 Nascer do sol ${d.daily.sunrise[0].slice(11, 16)} · 🌇 pôr do sol ${d.daily.sunset[0].slice(11, 16)}\n${days}`)
  }

  const updateLocation = async () => {
    setBusy(true); setError('')
    try {
      const here = await captureCurrentPlace()
      if (!here?.lat || !here.lng) {
        setError('📍 Não consegui pegar sua localização. Permita a localização do FINANCEKR PRO no iPhone ou busque pela cidade abaixo.')
        return
      }
      await loadWeather(here.lat, here.lng, here.label)
    } catch {
      setError('⚠️ Não consegui atualizar o clima agora. Confira a internet e toque em atualizar de novo.')
    } finally { setBusy(false) }
  }

  useEffect(() => {
    if (!sunMoon) void updateLocation()
    // Só ao abrir a tela do Clima; sem rastreamento contínuo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sunMoon])

  const searchCity = async () => {
    setBusy(true); setError('')
    try {
      const g = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?name=${enc(city || 'São Paulo')}&count=1&language=pt`)
      if (!g.results?.length) { setError('Cidade não encontrada.'); return }
      const c = g.results[0]
      await loadWeather(c.latitude, c.longitude, [c.name, c.admin1].filter(Boolean).join(' · '))
    } catch {
      setError('⚠️ Não consegui buscar essa cidade agora.')
    } finally { setBusy(false) }
  }

  return (<div>
    {sunMoon && <p>{moon.emoji} <b>{moon.name}</b> · {moon.illum}% iluminada · {moon.age} dias</p>}
    {!sunMoon && <>
      <p className="hint">📍 Ao abrir, ele pega sua localização uma vez e mostra o bairro/cidade onde você está. Sem rastreamento contínuo.</p>
      <button className="primary big" disabled={busy} onClick={() => void updateLocation()}>
        {busy ? '📍 Atualizando localização e clima…' : '🔄 Atualizar minha localização e clima'}
      </button>
    </>}
    {place && <p style={{ fontSize: 20 }}><b>📍 {place}</b></p>}
    {error && <p>{error}</p>}
    {result && <p style={{ whiteSpace: 'pre-line', fontSize: 18, lineHeight: 1.55 }}>{result}</p>}
    <label>{sunMoon ? 'Cidade' : 'Ou buscar outra cidade'}<input value={city} onChange={(e) => setCity(e.target.value)} placeholder="São Paulo" /></label>
    <button className="primary big" disabled={busy} onClick={() => void searchCity()}>{sunMoon ? '🌅 Ver sol de hoje' : '🌦️ Ver clima dessa cidade'}</button>
  </div>)
}

function Measures() {
  const [kind, setKind] = useState('comprimento'); const [v, setV] = useState('1')
  const [from, setFrom] = useState('km'); const [to, setTo] = useState('m')
  const units = UNITS[kind].map((u) => u.label)
  const result = convertUnit(kind, parseFloat(v.replace(',', '.')) || 0, from, to)
  return (<div>
    <label>Tipo<select value={kind} onChange={(e) => { setKind(e.target.value); setFrom(UNITS[e.target.value][0].label); setTo(UNITS[e.target.value][1].label) }}>
      {Object.keys(UNITS).map((k) => <option key={k}>{k}</option>)}</select></label>
    <label>Valor<input inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} /></label>
    <div className="row">
      <label>De<select value={from} onChange={(e) => setFrom(e.target.value)}>{units.map((u) => <option key={u}>{u}</option>)}</select></label>
      <label>Para<select value={to} onChange={(e) => setTo(e.target.value)}>{units.map((u) => <option key={u}>{u}</option>)}</select></label>
    </div>
    <p><b>{v} {from} = {result.toLocaleString('pt-BR', { maximumFractionDigits: 4 })} {to}</b></p>
  </div>)
}

function Stopwatch() {
  const [ms, setMs] = useState(0); const [on, setOn] = useState(false); const [laps, setLaps] = useState<number[]>([])
  useEffect(() => { if (!on) return; const t = setInterval(() => setMs((m) => m + 100), 100); return () => clearInterval(t) }, [on])
  const fmt = (x: number) => `${String(Math.floor(x / 60000)).padStart(2, '0')}:${String(Math.floor(x / 1000) % 60).padStart(2, '0')}.${Math.floor(x / 100) % 10}`
  return (<div style={{ textAlign: 'center' }}>
    <div style={{ fontSize: 48, fontWeight: 800 }}>{fmt(ms)}</div>
    <div className="row">
      <button className="primary" onClick={() => setOn(!on)}>{on ? '⏸️ Pausar' : '▶️ Começar'}</button>
      <button onClick={() => setLaps([...laps, ms])}>🏁 Volta</button>
      <button onClick={() => { setOn(false); setMs(0); setLaps([]) }}>Zerar</button>
    </div>
    {laps.map((l, i) => <p key={i}>Volta {i + 1}: {fmt(l)}</p>)}
  </div>)
}

function Pomodoro({ notify }: { notify: (m: string) => void }) {
  const [min, setMin] = useState(25); const [left, setLeft] = useState(25 * 60); const [on, setOn] = useState(false)
  useEffect(() => {
    if (!on) return
    const t = setInterval(() => setLeft((s) => {
      if (s <= 1) { setOn(false); notify('🍅 Tempo acabou! Pausa de 5 minutos.'); try { navigator.vibrate?.(300) } catch { /* sem vibração */ } return 0 }
      return s - 1
    }), 1000)
    return () => clearInterval(t)
  }, [on, notify])
  return (<div style={{ textAlign: 'center' }}>
    <div className="row">{[15, 25, 45, 60].map((m) => (
      <button key={m} className={min === m ? 'primary' : ''} onClick={() => { setMin(m); setLeft(m * 60); setOn(false) }}>{m} min</button>))}</div>
    <div style={{ fontSize: 56, fontWeight: 800 }}>{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</div>
    <button className="primary big" onClick={() => setOn(!on)}>{on ? '⏸️ Pausar foco' : '▶️ Começar foco'}</button>
    <p className="hint">Foco total até zerar, depois 5 min de pausa. Deixe o app aberto.</p>
  </div>)
}

function Flashlight() {
  const [on, setOn] = useState(false)
  return (<div>
    <button className="primary big" onClick={() => setOn(!on)}>{on ? 'Desligar lanterna' : '🔦 Ligar lanterna de tela'}</button>
    {on && <div onClick={() => setOn(false)} style={{ position: 'fixed', inset: 0, background: '#fff', zIndex: 9999, display: 'grid', placeItems: 'center', color: '#999' }}>toque pra desligar</div>}
  </div>)
}

function Level() {
  const [tilt, setTilt] = useState<{ g: number; b: number } | null>(null)
  const start = async () => {
    const DOE = window.DeviceOrientationEvent as any
    if (DOE?.requestPermission) { try { await DOE.requestPermission() } catch { /* negado */ } }
    window.addEventListener('deviceorientation', (e) => setTilt({ g: e.gamma || 0, b: e.beta || 0 }))
  }
  const ok = tilt && Math.abs(tilt.g) < 1.5
  return (<div style={{ textAlign: 'center' }}>
    <button className="primary big" onClick={start}>📏 Ligar nível</button>
    {tilt && <><div style={{ fontSize: 40 }}>{ok ? '✅' : '⚠️'}</div>
      <p>Inclinação lateral: <b>{tilt.g.toFixed(1)}°</b> {ok ? '— está reto!' : '— ajuste até chegar perto de 0°'}</p></>}
    <p className="hint">Encoste o celular na parede/prateleira. Precisa de permissão de movimento.</p>
  </div>)
}

function Decibel() {
  const [db, setDb] = useState<number | null>(null); const streamRef = useRef<MediaStream | null>(null)
  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); streamRef.current = stream
      const ctx = new AudioContext(); const src = ctx.createMediaStreamSource(stream)
      const an = ctx.createAnalyser(); an.fftSize = 512; src.connect(an)
      const data = new Uint8Array(an.frequencyBinCount)
      const tick = () => {
        if (!streamRef.current) return
        an.getByteTimeDomainData(data)
        let sum = 0; for (const v of data) sum += (v - 128) ** 2
        const rms = Math.sqrt(sum / data.length)
        setDb(Math.round(20 * Math.log10(rms / 128 + 0.0001) + 90))
        requestAnimationFrame(tick)
      }; tick()
    } catch { setDb(-1) }
  }
  const stop = () => { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; setDb(null) }
  return (<div style={{ textAlign: 'center' }}>
    {db === null
      ? <button className="primary big" onClick={start}>🔊 Medir barulho agora</button>
      : db < 0 ? <p>⚠️ Microfone não liberado neste aparelho.</p>
      : <><div style={{ fontSize: 56, fontWeight: 800 }}>{db} dB</div>
          <p>{db < 50 ? '🤫 Silêncio/conversa baixa' : db < 70 ? '🗣️ Conversa normal' : db < 85 ? '🚗 Barulho de rua' : '⚠️ Muito alto — proteja os ouvidos'}</p>
          <button onClick={stop}>Parar</button></>}
    <p className="hint">Estimativa pelo microfone do celular, não é aparelho profissional.</p>
  </div>)
}

function ScannerTool({ barcode, notify }: { barcode: boolean; notify: (m: string) => void }) {
  const [result, setResult] = useState(''); const [gen, setGen] = useState('')
  const scanFile = async (file: File) => {
    const BD = (window as any).BarcodeDetector
    if (!BD) { setResult('⚠️ Este navegador não lê código por foto. No iPhone, aponte a Câmera do aparelho pro código.'); return }
    try {
      const bmp = await createImageBitmap(file)
      const codes = await new BD().detect(bmp)
      setResult(codes.length ? `✅ Lido: ${codes[0].rawValue}` : 'Nenhum código achado nessa foto. Tenta mais perto e com luz.')
    } catch { setResult('⚠️ Não consegui ler essa foto.') }
  }
  return (<div>
    <label>{barcode ? 'Foto do código de barras' : 'Foto do QR Code'}
      <input type="file" accept="image/*" capture="environment" onChange={(e) => { const f = e.target.files?.[0]; if (f) void scanFile(f) }} /></label>
    {result && <p><b>{result}</b></p>}
    {barcode && <><label>Gerar código de barras (texto/números)<input value={gen} onChange={(e) => setGen(e.target.value)} placeholder="123456789" /></label>
      {gen && <div style={{ background: '#fff', padding: 12, textAlign: 'center', borderRadius: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'center', height: 70 }}>
          {gen.split('').flatMap((ch, i) => {
            const n = ch.charCodeAt(0)
            return [0, 1, 2, 3].map((k) => <span key={`${i}-${k}`} style={{ width: ((n >> k) & 3) + 1, background: k % 2 ? '#fff' : '#111', display: 'inline-block' }} />)
          })}
        </div><span style={{ color: '#111', letterSpacing: 3 }}>{gen}</span></div>}
      <p className="hint">Código gerado é visual (pra etiqueta interna), não é EAN oficial de loja.</p></>}
    <button onClick={() => notify('📷 Dica: a Câmera do iPhone lê QR direto, sem abrir app.')}>Dica de leitura rápida</button>
  </div>)
}

function FilesTool({ notify }: { notify: (m: string) => void }) {
  const [msg, setMsg] = useState('')
  const convert = async (file: File, mode: string) => {
    const img = new Image(); const url = URL.createObjectURL(file)
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url })
    const scale = mode === 'comprimir' ? Math.min(1, 1000 / img.width) : 1
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    if (mode === 'pdf') {
      const w = window.open('', '_blank')
      if (w) { w.document.write(`<img src="${canvas.toDataURL('image/jpeg', 0.9)}" style="width:100%">`); w.document.close(); setTimeout(() => w.print(), 400) }
      setMsg('🖨️ Abri a foto pra salvar como PDF (Imprimir → Salvar em Arquivos).')
    } else {
      const a = document.createElement('a')
      a.href = canvas.toDataURL(mode === 'png' ? 'image/png' : 'image/jpeg', 0.75)
      a.download = `financekr-foto.${mode === 'png' ? 'png' : 'jpg'}`; a.click()
      setMsg(mode === 'comprimir' ? '✅ Foto comprimida e baixada (menor pra enviar).' : '✅ Foto convertida e baixada.')
    }
    notify('🗂️ Arquivo pronto!')
  }
  return (<div>
    <label>Escolher foto<input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) (window as any).__krFile = f }} /></label>
    <div className="row">
      <button onClick={() => { const f = (window as any).__krFile; if (f) void convert(f, 'pdf'); else setMsg('Escolha a foto primeiro.') }}>Foto → PDF</button>
      <button onClick={() => { const f = (window as any).__krFile; if (f) void convert(f, 'comprimir'); else setMsg('Escolha a foto primeiro.') }}>Comprimir foto</button>
      <button onClick={() => { const f = (window as any).__krFile; if (f) void convert(f, 'png'); else setMsg('Escolha a foto primeiro.') }}>Converter pra PNG</button>
    </div>
    {msg && <p>{msg}</p>}
  </div>)
}

function RemoveBg({ notify }: { notify: (m: string) => void }) {
  const [preview, setPreview] = useState(''); const [tol, setTol] = useState(40)
  const process = async (file: File) => {
    const img = new Image(); const url = URL.createObjectURL(file)
    await new Promise((res) => { img.onload = res; img.src = url })
    const scale = Math.min(1, 900 / img.width)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale)
    const ctx = canvas.getContext('2d')!; ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const [r0, g0, b0] = [data.data[0], data.data[1], data.data[2]]
    for (let i = 0; i < data.data.length; i += 4) {
      const dist = Math.abs(data.data[i] - r0) + Math.abs(data.data[i + 1] - g0) + Math.abs(data.data[i + 2] - b0)
      if (dist < tol * 3) data.data[i + 3] = 0
    }
    ctx.putImageData(data, 0, 0)
    setPreview(canvas.toDataURL('image/png')); notify('🖼️ Fundo removido (simples) — baixe o PNG.')
  }
  return (<div>
    <label>Foto com fundo de uma cor só<input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) void process(f) }} /></label>
    <label>Força da remoção: {tol}<input type="range" min={10} max={90} value={tol} onChange={(e) => setTol(parseInt(e.target.value))} /></label>
    {preview && <><img src={preview} alt="Sem fundo" style={{ maxWidth: '100%', background: 'repeating-conic-gradient(#ddd 0 25%, #fff 0 50%) 0 0/20px 20px', borderRadius: 12 }} />
      <p><a href={preview} download="sem-fundo.png">⬇️ Baixar PNG sem fundo</a></p></>}
    <p className="hint">Funciona bem com fundo liso (parede branca). Fundo bagunçado precisa de app de IA.</p>
  </div>)
}

function Transcribe({ notify }: { notify: (m: string) => void }) {
  const [text, setText] = useState(''); const [on, setOn] = useState(false); const recRef = useRef<any>(null)
  const toggle = () => {
    if (on) { recRef.current?.stop(); setOn(false); return }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) { notify('🎙️ Este aparelho não transcreve direto. Use o microfone do teclado.'); return }
    const rec = new SR(); rec.lang = 'pt-BR'; rec.continuous = true; rec.interimResults = true
    rec.onresult = (e: any) => {
      let t = ''; for (const r of e.results) t += r[0].transcript
      setText(t)
    }
    rec.onend = () => setOn(false)
    recRef.current = rec; rec.start(); setOn(true)
  }
  return (<div>
    <button className="primary big" onClick={toggle}>{on ? '⏹️ Parar de ouvir' : '🎙️ Falar e transcrever'}</button>
    <label>Texto<textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Sua fala aparece aqui…" /></label>
    {text && <button onClick={async () => { await navigator.clipboard.writeText(text); notify('📋 Texto copiado!') }}>📋 Copiar texto</button>}
  </div>)
}

function RelaxSounds() {
  const [playing, setPlaying] = useState(''); const ctxRef = useRef<AudioContext | null>(null); const srcRef = useRef<any>(null)
  const stop = () => { try { srcRef.current?.stop() } catch { /* já parou */ } srcRef.current = null; setPlaying('') }
  const play = (kind: string) => {
    stop()
    const ctx = ctxRef.current || new AudioContext(); ctxRef.current = ctx
    const len = ctx.sampleRate * 3; const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const ch = buf.getChannelData(0); let last = 0
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1
      if (kind === 'chuva') { last = (last + 0.02 * white) / 1.02; ch[i] = last * 3 }
      else if (kind === 'mar') { last = (last + 0.01 * white) / 1.01; ch[i] = last * 3 * (0.6 + 0.4 * Math.sin(i / ctx.sampleRate * 0.8)) }
      else ch[i] = white * 0.25
    }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true
    const gain = ctx.createGain(); gain.gain.value = 0.5
    src.connect(gain); gain.connect(ctx.destination); src.start()
    srcRef.current = src; setPlaying(kind)
  }
  return (<div>
    <div className="row">
      {[['chuva', '🌧️ Chuva'], ['mar', '🌊 Mar'], ['ruido', '🤍 Ruído branco']].map(([k, label]) => (
        <button key={k} className={playing === k ? 'primary' : ''} onClick={() => playing === k ? stop() : play(k)}>{label}</button>))}
    </div>
    <p className="hint">{playing ? 'Tocando… toque de novo pra parar. Deixe o app aberto.' : 'Som gerado no celular, sem internet. Bom pra dormir.'}</p>
  </div>)
}

function Plants({ saved, save }: { saved: Saved; save: (s: Saved) => void }) {
  const [name, setName] = useState(''); const [every, setEvery] = useState('3')
  const today = new Date().toISOString().slice(0, 10)
  return (<div>
    <label>Nome da planta<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Samambaia" /></label>
    <label>Regar a cada quantos dias?<input inputMode="numeric" value={every} onChange={(e) => setEvery(e.target.value)} /></label>
    <button className="primary" onClick={() => { if (name.trim()) { save({ ...saved, plants: [...saved.plants, { id: uid(), name: name.trim(), every: parseInt(every) || 3, last: today }] }); setName('') } }}>🌱 Adicionar planta</button>
    {saved.plants.map((p) => {
      const due = daysBetween(p.last, today) >= p.every
      return <p key={p.id} className="barrow"><span>{due ? '💧' : '🌿'} <b>{p.name}</b> · rega a cada {p.every} dias · última {p.last.split('-').reverse().join('/')}{due ? ' · REGAR HOJE' : ''}</span>
        <span><button onClick={() => save({ ...saved, plants: saved.plants.map((x) => x.id === p.id ? { ...x, last: today } : x) })}>Reguei</button>
        <button onClick={() => save({ ...saved, plants: saved.plants.filter((x) => x.id !== p.id) })}>🗑️</button></span></p>
    })}
  </div>)
}

function Flashcards({ saved, save }: { saved: Saved; save: (s: Saved) => void }) {
  const [front, setFront] = useState(''); const [back, setBack] = useState(''); const [idx, setIdx] = useState(0); const [show, setShow] = useState(false)
  const card = saved.cards[idx % Math.max(1, saved.cards.length)]
  return (<div>
    <label>Frente (pergunta)<input value={front} onChange={(e) => setFront(e.target.value)} /></label>
    <label>Verso (resposta)<input value={back} onChange={(e) => setBack(e.target.value)} /></label>
    <button className="primary" onClick={() => { if (front.trim() && back.trim()) { save({ ...saved, cards: [...saved.cards, { id: uid(), front, back }] }); setFront(''); setBack('') } }}>🃏 Criar cartão</button>
    {card && <div className="card" style={{ textAlign: 'center', marginTop: 10 }}>
      <p><small>Cartão {(idx % saved.cards.length) + 1} de {saved.cards.length}</small></p>
      <h3>{show ? card.back : card.front}</h3>
      <div className="row">
        <button onClick={() => setShow(!show)}>{show ? 'Ver pergunta' : '👀 Ver resposta'}</button>
        <button onClick={() => { setIdx(idx + 1); setShow(false) }}>Próximo ➡️</button>
        <button onClick={() => save({ ...saved, cards: saved.cards.filter((c) => c.id !== card.id) })}>🗑️</button>
      </div></div>}
  </div>)
}

function QuizGame({ items, title }: { items: { q: string; opts: string[]; ok: number }[]; title: string }) {
  const [idx, setIdx] = useState(0); const [score, setScore] = useState(0); const [picked, setPicked] = useState<number | null>(null)
  const item = items[idx]
  if (!item) return (<div style={{ textAlign: 'center' }}>
    <h3>🏁 {title} acabou: {score} de {items.length} acertos!</h3>
    <button className="primary big" onClick={() => { setIdx(0); setScore(0); setPicked(null) }}>Jogar de novo</button></div>)
  return (<div>
    <p><small>Pergunta {idx + 1} de {items.length} · acertos: {score}</small></p>
    <h3>{item.q}</h3>
    {item.opts.map((opt, i) => (
      <button key={i} className="big" style={{ display: 'block', width: '100%', margin: '6px 0', textAlign: 'left',
        ...(picked !== null && i === item.ok ? { outline: '3px solid #22c55e' } : {}),
        ...(picked === i && i !== item.ok ? { outline: '3px solid #ef4444' } : {}) }}
        onClick={() => { if (picked === null) { setPicked(i); if (i === item.ok) setScore(score + 1) } }}>
        {String.fromCharCode(65 + i)}) {opt}</button>))}
    {picked !== null && <button className="primary big" onClick={() => { setIdx(idx + 1); setPicked(null) }}>Próxima ➡️</button>}
  </div>)
}

function WordGame() {
  const words = ['DINHEIRO', 'RESERVA', 'FUTEBOL', 'CELULAR', 'MERCADO', 'VIAGEM', 'FAMILIA', 'TRABALHO', 'ACADEMIA', 'CHURRASCO']
  const [word, setWord] = useState(words[0]); const [guess, setGuess] = useState(''); const [msg, setMsg] = useState(''); const [score, setScore] = useState(0)
  const scrambled = word.split('').sort(() => 0.5 - ((word.charCodeAt(0) * 7) % 10) / 10).join('')
  const next = () => { setWord(words[Math.floor(Math.random() * words.length)]); setGuess(''); setMsg('') }
  return (<div style={{ textAlign: 'center' }}>
    <p>Desembaralhe: <b style={{ fontSize: 28, letterSpacing: 4 }}>{scrambled}</b></p>
    <label>Sua resposta<input value={guess} onChange={(e) => setGuess(e.target.value.toUpperCase())} /></label>
    <div className="row">
      <button className="primary" onClick={() => {
        if (guess.trim() === word) { setScore(score + 1); setMsg('🎉 Acertou!'); setTimeout(next, 900) }
        else setMsg('❌ Ainda não. Tenta de novo!')
      }}>Conferir</button>
      <button onClick={next}>Outra palavra</button>
    </div>
    {msg && <p><b>{msg}</b> · acertos: {score}</p>}
  </div>)
}

function TicTacToe() {
  const [board, setBoard] = useState<string[]>(Array(9).fill('')); const [msg, setMsg] = useState('Você é o ❌. Toque numa casa.')
  const winner = (bd: string[]) => {
    for (const [x, y, z] of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]])
      if (bd[x] && bd[x] === bd[y] && bd[x] === bd[z]) return bd[x]
    return bd.every(Boolean) ? 'empate' : ''
  }
  const play = (i: number) => {
    if (board[i] || winner(board)) return
    const bd = [...board]; bd[i] = '❌'
    if (!winner(bd)) {
      const empty = bd.map((v, j) => v ? -1 : j).filter((j) => j >= 0)
      const winMove = empty.find((j) => { const t = [...bd]; t[j] = '⭕'; return winner(t) === '⭕' })
      const block = empty.find((j) => { const t = [...bd]; t[j] = '❌'; return winner(t) === '❌' })
      bd[winMove ?? block ?? empty[Math.floor(Math.random() * empty.length)]] = '⭕'
    }
    setBoard(bd)
    const w = winner(bd)
    setMsg(w === '❌' ? '🎉 Você ganhou!' : w === '⭕' ? '🤖 O celular ganhou.' : w === 'empate' ? '🤝 Empate!' : 'Sua vez ❌')
  }
  return (<div style={{ textAlign: 'center' }}>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 72px)', gap: 6, justifyContent: 'center' }}>
      {board.map((v, i) => <button key={i} style={{ height: 72, fontSize: 32 }} onClick={() => play(i)}>{v}</button>)}
    </div>
    <p><b>{msg}</b></p>
    <button className="primary" onClick={() => { setBoard(Array(9).fill('')); setMsg('Você é o ❌. Toque numa casa.') }}>Jogar de novo</button>
  </div>)
}

const PIECES: Record<string, string> = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
function Chess() {
  const start = () => ['rnbqkbnr', 'pppppppp', '........', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'].map((r) => r.split(''))
  const [board, setBoard] = useState<string[][]>(start); const [sel, setSel] = useState<[number, number] | null>(null)
  const [turn, setTurn] = useState('Brancas'); const [captured, setCaptured] = useState<string[]>([])
  const tap = (y: number, x: number) => {
    if (sel) {
      const [sy, sx] = sel
      if (sy === y && sx === x) { setSel(null); return }
      const bd = board.map((r) => [...r]); const piece = bd[sy][sx]
      if (bd[y][x] !== '.') setCaptured([...captured, bd[y][x]])
      bd[y][x] = piece === 'P' && y === 0 ? 'Q' : piece === 'p' && y === 7 ? 'q' : piece
      bd[sy][sx] = '.'; setBoard(bd); setSel(null); setTurn(turn === 'Brancas' ? 'Pretas' : 'Brancas')
    } else if (board[y][x] !== '.') setSel([y, x])
  }
  return (<div style={{ textAlign: 'center' }}>
    <p>Vez das <b>{turn}</b> · toque na peça e depois na casa de destino</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 40px)', justifyContent: 'center' }}>
      {board.map((row, y) => row.map((p, x) => (
        <button key={`${y}-${x}`} onClick={() => tap(y, x)} style={{
          height: 40, fontSize: 26, padding: 0, borderRadius: 0,
          background: sel && sel[0] === y && sel[1] === x ? '#f59e0b' : (x + y) % 2 ? '#b58863' : '#f0d9b5',
          color: p === p.toUpperCase() ? '#fff' : '#111', textShadow: '0 1px 2px #0008',
        }}>{p !== '.' ? PIECES[p] : ''}</button>)))}
    </div>
    {captured.length > 0 && <p>Capturadas: {captured.map((c) => PIECES[c]).join(' ')}</p>}
    <button className="primary" onClick={() => { setBoard(start()); setSel(null); setTurn('Brancas'); setCaptured([]) }}>Novo jogo</button>
    <p className="hint">Tabuleiro livre pra jogar a dois no mesmo celular (sem travar movimento ilegal).</p>
  </div>)
}

function ArtTool({ notify }: { notify: (m: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null); const drawing = useRef(false)
  const [color, setColor] = useState('#111111')
  const palette = ['#111111', '#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#ffffff']
  const pos = (e: any) => {
    const rect = canvasRef.current!.getBoundingClientRect()
    const t = e.touches?.[0] || e
    return { x: (t.clientX - rect.left) * (canvasRef.current!.width / rect.width), y: (t.clientY - rect.top) * (canvasRef.current!.height / rect.height) }
  }
  return (<div>
    <div className="row">{palette.map((c) => (
      <button key={c} aria-label={c} onClick={() => setColor(c)} style={{ background: c, width: 36, height: 36, borderRadius: '50%', outline: color === c ? '3px solid #f59e0b' : '1px solid #999' }} />))}</div>
    <canvas ref={canvasRef} width={640} height={440} style={{ width: '100%', background: '#fff', borderRadius: 12, touchAction: 'none', marginTop: 8 }}
      onMouseDown={(e) => { drawing.current = true; const ctx = canvasRef.current!.getContext('2d')!; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y) }}
      onMouseMove={(e) => { if (!drawing.current) return; const ctx = canvasRef.current!.getContext('2d')!; const p = pos(e); ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineTo(p.x, p.y); ctx.stroke() }}
      onMouseUp={() => { drawing.current = false }}
      onTouchStart={(e) => { drawing.current = true; const ctx = canvasRef.current!.getContext('2d')!; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y) }}
      onTouchMove={(e) => { if (!drawing.current) return; const ctx = canvasRef.current!.getContext('2d')!; const p = pos(e); ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineTo(p.x, p.y); ctx.stroke() }}
      onTouchEnd={() => { drawing.current = false }} />
    <div className="row">
      <button onClick={() => { const c = canvasRef.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height) }}>Limpar</button>
      <button className="primary" onClick={() => {
        const a = document.createElement('a'); a.href = canvasRef.current!.toDataURL('image/png'); a.download = 'desenho-kr.png'; a.click(); notify('🎨 Desenho baixado!')
      }}>⬇️ Baixar desenho</button>
    </div>
  </div>)
}

function FakeNews({ a, setA }: { a: string; setA: (v: string) => void }) {
  const questions = [
    'Você conhece o site/jornal que publicou?',
    'Tem data e nome de quem escreveu?',
    'Outro site conhecido fala a mesma coisa?',
    'O texto não pede pra compartilhar com urgência?',
    'Não promete dinheiro fácil nem milagre?',
  ]
  const [answers, setAnswers] = useState<boolean[]>(Array(5).fill(false))
  const r = fakeNewsScore(answers)
  return (<div>
    <label>Manchete ou link suspeito<input value={a} onChange={(e) => setA(e.target.value)} placeholder="Cole aqui" /></label>
    {questions.map((q, i) => (
      <label key={q} className="check"><input type="checkbox" checked={answers[i]}
        onChange={(e) => setAnswers(answers.map((v, j) => j === i ? e.target.checked : v))} /> {q}</label>))}
    <p><b>{r.verdict}</b> ({r.score}/5 sinais bons)</p>
    {a && <p><a href={`https://www.google.com/search?q=${enc(a + ' é verdade checagem')}`} target="_blank" rel="noreferrer">🔗 Checar no Google</a></p>}
  </div>)
}
