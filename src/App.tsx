import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BANK_KINDS, CATEGORIES, applyTxToAccounts, brl, categoryTotals, hashPin, monthKey, monthTotals,
  mergeSeedData, parseMoney, parseWhatsAppMessage, cofrinho2027Totals, playMoneySound, playSound, unlockSound, potProgress, reserveTotal, todayISO, totalBalance, txStatus, uid,
  type Account, type AppData, type Pot, type Tx, type TxType,
} from './lib'
import { THEMES, ACCENT_COLORS, DEFAULT_ACCENT_ID, DEFAULT_THEME_ID, resolveAccentColor, customAccentHex } from './themes'
import { SOUND_EVENTS, SOUND_PACKS, getSoundPrefs, setSoundPrefs, type SoundPrefs } from './sounds'
import Melhorias from './Melhorias'
import Master from './Master'
import Planning2027 from './Planning2027'
import Carteira from './Carteira'
import { normalizeCarteira, loadCarteiraFromStorage, saveCarteiraToStorage, type Carteira as CarteiraData } from './carteira'
import { seedPlanning, type Planning2027 as Planning } from './planning2027'
import MediaBar, { Ticker, MELHORIAS_10, VideoLitePlayer } from './Media'
import { emptyMaster, normalizeMaster, phraseOfDay, balanceSeries, monthlyFlow, addValeDedup, nextDiscountMonth, type MasterData } from './master'
import MapaMasterGalaxyCover from './Cover'
import ThemeScene, { GENERAL_COVER, themeCoverImage } from './ThemeScene'
import { WaveChart, FlowBars, DonutChart } from './Charts'
import { emptyExtras, krScore, monthTrafficLight, purchaseGuardian, salaryMode, type Extras } from './improvements'
import { supabase, supabaseConfigured } from './supabase'
import { pullInbox, pushStateBackup, type CloudState } from './sync'
import { capturePlace, expenseDetailLines, freshTxsForPlace, placeAutoEnabled, placeLine, setPlaceAuto, type TxPlace } from './local'
import MeuDia from './MeuDia'
import Freelancer from './Freelancer'
import TaskLine from './TaskLine'
import IdeiasNovas from './IdeiasNovas'
import Ferramentas from './Ferramentas'
import Adm, { MiamiHome } from './Adm'
import Categorias20 from './Categorias20'
import TreinoSemana from './TreinoSemana'
import CursoOffice from './CursoOffice'
import Monetizacao from './Monetizacao'
import UiLab from './UiLab'
import KrClean from './KrClean'
import { LimiteFiscalResumo } from './LimiteFiscal'
import { MEU_DIA_KEY, emptyMeuDia, normalizeMeuDia, type MeuDiaState } from './meudia'
import { HERO_IMG } from './images'
import { BIOMARKERS, dayScore, fmtNum, latestBiomarker, proteinOn, waterOn, waterPct } from './saude'

const DATA_KEY = 'financekr-max-data-v1'
const SETTINGS_KEY = 'financekr-max-settings-v1'
const PIN_KEY = 'financekr-max-pin-hash'
const PASSKEY_KEY = 'financekr-max-passkey-id'
export async function passkeyRegister(): Promise<boolean> {
  try {
    if (!window.PublicKeyCredential) return false
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'FinanceKR PRO' },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'kleyton', displayName: 'Kleyton' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
      timeout: 60000,
    } }) as PublicKeyCredential | null
    if (!cred) return false
    localStorage.setItem(PASSKEY_KEY, btoa(String.fromCharCode(...new Uint8Array(cred.rawId))))
    return true
  } catch { return false }
}
export async function passkeyUnlock(): Promise<boolean> {
  try {
    const saved = localStorage.getItem(PASSKEY_KEY)
    if (!saved || !window.PublicKeyCredential) return false
    const id = Uint8Array.from(atob(saved), (c) => c.charCodeAt(0))
    const cred = await navigator.credentials.get({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials: [{ type: 'public-key', id }],
      userVerification: 'required', timeout: 60000,
    } })
    return Boolean(cred)
  } catch { return false }
}
const EXTRAS_KEY = 'financekr-max-extras-v1'
const MASTER_KEY = 'financekr-max-master-v1'
const PLANNING_KEY = 'financekr-max-planning2027-v1'
type Tab = 'adm' | 'carteira' | 'painel' | 'meudia' | 'lancar' | 'despesas' | 'freelancer' | 'taskline' | 'ideiasnovas' | 'ferramentas' | 'contas' | 'caixinhas' | 'melhorias' | 'master' | 'planejamento2027' | 'ajustes' | 'categorias20' | 'treinosemana' | 'office' | 'monetizacao' | 'uilab' | 'krclean'

export const GENERAL_THEMES: [string, string][] = [
  ['classico','👑 Clássico Galaxy Premium'],['galaxy-os2','🌌 Galaxy OS'],
  ['gt-miami-pro-max','🌴 Miami Neon PRO'],['gt-neon-miami','🌴 Neon Miami'],['gt-ouro-imperio','👑 Ouro Império'],
  ['gt-gelo-god','❄️ Gelo God of Finance'],['gt-tricolor','🇾🇪 Tricolor SPFC'],
  ['gt-verde-dinheiro','💵 Verde Dinheiro'],['gt-roxo-royal','💜 Roxo Royal'],
  ['gt-laranja-finest','🧡 Laranja Finest'],['gt-azul-oceano','🌊 Azul Oceano'],
  ['gt-vermelho-racing','🏎️ Vermelho Racing'],['gt-rosa-fantasminha','👻 Rosa Fantasminha'],
  ['gt-galaxy-premium','🌌 Galaxy Premium'],['gt-azul-neon','💙 Azul Neon'],
  ['gt-academy-roxo','🎓 Academy Roxo'],['gt-master','🏆 Master'],
  ['gt-90-vermelho','🥊 9.0 Vermelho / Street Fighter'],
  ['gt-gta-neon','🌴 GTA VI Neon — Vice City'],['gt-god-war','🪓 God of War'],['gt-street-fighter','🥊 Street Fighter'],['gt-super-mario','🍄 Super Mario'],['gt-hitman','🎯 Hitman'],['gt-tio-patinhas','💰 Tio Patinhas'],['gt-cadillac','🚗 Cadillac Luxo'],['gt-vida-fitness-academy','💚 Vida Fitness & Academy Plus'],['gt-galaxy-elite','💎 Galaxy Elite Health & Personal AI'],
]
interface Settings { themeId: string; sound: boolean; generalTheme?: string; hideValues?: boolean; cleanMode?: boolean; homeToolsHidden?: boolean; fontScale?: number; colorMode?: 'tema' | 'claro' | 'escuro'; gasparSize?: 'pequeno' | 'medio' | 'grande'; coverTheme?: string; /** 🎨 Cor principal do Tema Padrão Limpo (ACCENT_COLORS); rosa é o padrão. */ accentColor?: string; /** 🎨 id de ACCENT_COLORS ou 'custom:#rrggbb' (cor montada por ele no painel de cores). */ /** Migração única v43: novo tema padrão aplicado uma vez; depois a escolha dele manda. */ temaPadraoV43?: boolean }
const emptyData: AppData = { accounts: [], txs: [], pots: [] }

function load<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback } catch { return fallback }
}

export default function App() {
  const [data, setDataRaw] = useState<AppData>(() => mergeSeedData(load(DATA_KEY, emptyData)))
  const [settings, setSettings] = useState<Settings>(() => {
    const saved = load<Settings>(SETTINGS_KEY, { themeId: DEFAULT_THEME_ID, sound: true })
    // 🌸 v43 (17/12/2026): o visual limpo aprovado vira o tema padrão UMA vez —
    // inclusive em quem já tinha o app. Depois disso, a escolha dele nos
    // Ajustes é que manda e fica salva (a migração não roda de novo).
    if (!saved.temaPadraoV43) {
      return { ...saved, themeId: DEFAULT_THEME_ID, coverTheme: DEFAULT_THEME_ID, generalTheme: 'classico', accentColor: saved.accentColor || DEFAULT_ACCENT_ID, temaPadraoV43: true }
    }
    return saved
  })
  const [tab, setTab] = useState<Tab>('painel')
  const [history, setHistory] = useState<Tab[]>([])
  const [unlocked, setUnlocked] = useState(false)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const [extras, setExtras] = useState<Extras>(() => ({ ...emptyExtras, ...load(EXTRAS_KEY, emptyExtras) }))
  const [master, setMaster] = useState<MasterData>(() => normalizeMaster(load(MASTER_KEY, emptyMaster)))
  const [carteira, setCarteiraRaw] = useState<CarteiraData>(() => loadCarteiraFromStorage(localStorage))
  const [planning, setPlanning] = useState<Planning>(() => seedPlanning(load(PLANNING_KEY, null)))
  const [meuDia, setMeuDia] = useState<MeuDiaState>(() => normalizeMeuDia(load(MEU_DIA_KEY, emptyMeuDia)))
  const [drawer, setDrawer] = useState(false)
  const [menuSearch, setMenuSearch] = useState('')
  const [gaspar, setGaspar] = useState(false)
  // Ponte WhatsApp → app: só funciona logado no Supabase (e-mail/senha).
  // No modo PIN/local, syncUserId fica null e nada muda no app.
  const [syncUserId, setSyncUserId] = useState<string | null>(null)
  const [syncInfo, setSyncInfo] = useState('')
  const stateRef = useRef({ data, master })
  stateRef.current = { data, master }
  // 📍 Todo lançamento novo ganha local + dia/hora automáticos do celular
  // (permissão uma vez, sem rastreio contínuo; fica só no aparelho).
  const setData = (next: AppData) => {
    const fresh = freshTxsForPlace(stateRef.current.data.txs, next.txs)
    setDataRaw(next)
    if (fresh.length && placeAutoEnabled()) {
      capturePlace().then((place) => {
        if (!place) return
        const ids = new Set(fresh.map((t) => t.id))
        setDataRaw((prev) => ({ ...prev, txs: prev.txs.map((t) => (ids.has(t.id) && !t.place ? { ...t, place } : t)) }))
      }).catch(() => { /* sem local, lançamento já salvo */ })
    }
  }
  const pullingRef = useRef(false)

  const theme = THEMES.find((t) => t.id === settings.themeId) || THEMES[0]

  useEffect(() => { localStorage.setItem(DATA_KEY, JSON.stringify(data)) }, [data])
  useEffect(() => { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)) }, [settings])
  useEffect(() => { localStorage.setItem(EXTRAS_KEY, JSON.stringify(extras)) }, [extras])
  useEffect(() => { localStorage.setItem(MASTER_KEY, JSON.stringify(master)) }, [master])
  useEffect(() => { saveCarteiraToStorage(localStorage, carteira) }, [carteira])
  useEffect(() => { localStorage.setItem(MEU_DIA_KEY, JSON.stringify(meuDia)) }, [meuDia])
  useEffect(() => { localStorage.setItem(PLANNING_KEY, JSON.stringify(planning)) }, [planning])
  useEffect(() => {
    const r = document.documentElement.style
    const mode = settings.colorMode || 'tema'
    // 🎨 No Tema Padrão Limpo, a cor principal vem da escolha dele (rosa padrão);
    // 'preto-dourado' troca também fundo/superfície/texto pela paleta escura.
    const accentChoice = theme.id === DEFAULT_THEME_ID
      ? resolveAccentColor(settings.accentColor)
      : undefined
    const palette = mode === 'claro'
      ? { bg: '#f4f6fb', surface: '#ffffff', text: '#1a2333', muted: '#64748b' }
      : mode === 'escuro'
        ? { bg: '#07090f', surface: '#141a26', text: '#f1f5f9', muted: '#94a3b8' }
        // 🎨 A cor escolhida vale no app TODO: a paleta escura (preto/dourado)
        // ou a paleta clara tingida da cor; sem paleta própria, cai no tema.
        : accentChoice?.dark || accentChoice?.light || theme
    r.setProperty('--bg', palette.bg); r.setProperty('--surface', palette.surface)
    r.setProperty('--text', palette.text); r.setProperty('--muted', palette.muted)
    r.setProperty('--accent', accentChoice ? accentChoice.accent : theme.accent); r.setProperty('--accent2', accentChoice ? accentChoice.accent2 : theme.accent2)
    r.setProperty('--font-scale', String(settings.fontScale || 1))
    document.documentElement.style.colorScheme = mode === 'claro' ? 'light' : 'dark'
  }, [theme, settings.colorMode, settings.fontScale, settings.accentColor])
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data: s }) => {
      setUserEmail(s.session?.user.email ?? null)
      setSyncUserId(s.session?.user.id ?? null)
      if (s.session) setUnlocked(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSyncUserId(session?.user.id ?? null)
      if (session?.user.email) setUserEmail(session.user.email)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const unlock = () => unlockSound()
    document.addEventListener('pointerdown', unlock)
    document.addEventListener('touchstart', unlock, { passive: true })
    return () => { document.removeEventListener('pointerdown', unlock); document.removeEventListener('touchstart', unlock) }
  }, [])
  useEffect(() => {
    if (!settings.sound || !unlocked) return
    const onClick = (e: MouseEvent) => { if ((e.target as HTMLElement).closest('button')) playSound('botao') }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [settings.sound, unlocked])
  const notify = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3200) }
  // Carteira KR: grava no aparelho NA HORA de cada alteração (sem esperar
  // efeito) e confere lendo de volta — fechar/recarregar não perde saldo.
  const setCarteira = (next: CarteiraData) => {
    setCarteiraRaw(next)
    if (!saveCarteiraToStorage(localStorage, next)) {
      notify('⚠️ Não consegui gravar os saldos neste aparelho (armazenamento cheio?). Baixa o backup em Ajustes e me avisa!')
    }
  }
  const go = (t: Tab) => { setHistory((h) => [...h, tab]); setTab(t); window.scrollTo(0, 0) }
  const back = () => { const prev = history[history.length - 1]; if (prev) { setHistory(history.slice(0, -1)); setTab(prev) } }

  // Ponte WhatsApp → app: lê a caixa de entrada ao abrir, ao voltar pro app
  // e a cada 60s. Mistura sem apagar nada; falha de rede só adia pra próxima.
  useEffect(() => {
    if (!supabase || !syncUserId) return
    const client = supabase
    let alive = true
    const pull = async () => {
      if (pullingRef.current) return
      pullingRef.current = true
      try {
        const merged = await pullInbox(client, syncUserId, stateRef.current)
        if (!alive) return
        const total = merged ? merged.addedTxs + merged.addedVales : 0
        if (merged && total > 0) {
          setDataRaw(merged.data)
          setMaster(merged.master)
          notify(`📥 ${total} lançamento(s) do WhatsApp entrou no app!`)
          if (merged.valeWarnings[0]) setTimeout(() => notify(`⚠️ ${merged.valeWarnings[0]}`), 3400)
        }
        setSyncInfo(`sincronizado às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}${total ? ` · ${total} lançamento(s) novo(s) do WhatsApp` : ''}.`)
      } catch { /* sem internet agora: tenta de novo no próximo ciclo */ }
      finally { pullingRef.current = false }
    }
    void pull()
    const timer = setInterval(() => { void pull() }, 60000)
    const onVisible = () => { if (document.visibilityState === 'visible') void pull() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { alive = false; clearInterval(timer); document.removeEventListener('visibilitychange', onVisible) }
  }, [syncUserId])

  // Backup automático na nuvem (mesmo formato do backup JSON), 2s depois
  // da última mudança. Só logado; no modo local nada sai do aparelho.
  useEffect(() => {
    if (!supabase || !syncUserId) return
    const client = supabase
    const timer = setTimeout(() => {
      const state: CloudState = {
        app: 'financekr-pro-max', version: 9, exportedAt: new Date().toISOString(),
        radio: Object.fromEntries(['kr-radio-favoritos', 'kr-radio-historico', 'kr-radio-last', 'kr-radio-volume', 'kr-radio-ducking', 'kr-radio-custom'].map((k) => [k, localStorage.getItem(k)])),
        data, extras, master, planning2027: planning, carteira, settings, meuDia,
      }
      pushStateBackup(client, syncUserId, state).catch(() => { /* tenta na próxima mudança */ })
    }, 2000)
    return () => clearTimeout(timer)
  }, [syncUserId, data, extras, master, planning, carteira, settings])

  // 💾 Backup automático semanal no aparelho (snapshot rotativo, sem baixar arquivo)
  useEffect(() => {
    if (!unlocked || !master.adm.autoBackup) return
    const last = master.adm.lastAutoSnapshot ? new Date(master.adm.lastAutoSnapshot).getTime() : 0
    if (Date.now() - last < 7 * 86400000) return
    try {
      const snap = JSON.stringify({ app: 'financekr-pro-max', version: 9, exportedAt: new Date().toISOString(), data, extras, master, planning2027: planning, carteira, settings, meuDia })
      localStorage.setItem('financekr-auto-backup', snap)
      setMaster({ ...master, adm: { ...master.adm, lastAutoSnapshot: new Date().toISOString() } })
    } catch { /* armazenamento cheio: segue sem snapshot */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked])

  if (!unlocked) {
    return <LockScreen onUnlock={(email) => { setUnlocked(true); if (email) setUserEmail(email) }} themeName={theme.name} />
  }

  // 🌡️ Card do limite anual: na tela inicial ele vai DEPOIS da capa FinanceKR PRO (pedido do Kleyton em 17/12/2026)
  const limiteCard = <LimiteFiscalResumo data={data} extras={extras} master={master}
    onOpen={() => { go('melhorias'); window.setTimeout(() => document.getElementById('limite-fiscal')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80) }} />

  return (
    <div className={`app gaspar-${settings.gasparSize || 'medio'} layout-${extras.layout} theme-${theme.id}${theme.group === 'sazonal' ? ' theme-sazonal' : ''}${settings.generalTheme && settings.generalTheme !== 'classico' ? ` ${settings.generalTheme}` : ''}`}>
      <header className="topbar">
        {history.length > 0 ? <button className="iconbtn" onClick={back} aria-label="Voltar">←</button> : <button className="iconbtn" onClick={() => setDrawer(true)} aria-label="Abrir menu">☰</button>}
        <div className="topbar-title">
          <strong>👑 FinanceKR PRO</strong>
          <small>{theme.id === DEFAULT_THEME_ID ? `👑 ${theme.name}` : `${GENERAL_THEMES.find(([id]) => id === (settings.generalTheme || 'classico'))?.[1] || 'Galaxy Premium 2027–2030'} · ${theme.name}`}</small>
        </div>
        {/* 📻 ▶️ 🎨 numa fileira só, DENTRO do cabeçalho (print do Kleyton
            17/12/2026: os botões flutuantes fixed ficavam cortados e
            sobrepostos no canto). Rádio e YouTube entram via portal
            (Media.tsx) e a paleta 🎨 é o último botão — mesmo tamanho
            (.iconbtn) e espaçamento igual, nada cortado nem flutuando. */}
        <div className="top-actions">
          <span id="top-actions" className="top-actions-slot" />
          <button className="iconbtn" onClick={() => go('ajustes')} aria-label="Ajustes e temas">🎨</button>
        </div>
      </header>
      <Ticker />
      <MediaBar notify={notify} />
      <VideoLitePlayer notify={notify} />

      <main>
        {tab === 'painel' && <>
          {settings.generalTheme === 'gt-miami-pro-max'
            ? <><MiamiHome data={data} master={master} go={go} notify={notify} />{limiteCard}</>
            : settings.generalTheme === 'gt-galaxy-elite'
            ? <><GalaxyEliteHome data={data} master={master} setMaster={setMaster} go={go} notify={notify} />{limiteCard}</>
            : settings.generalTheme === 'galaxy-os2'
            ? <><GalaxyOsHome data={data} master={master} go={go} settings={settings} setSettings={setSettings} />{limiteCard}</>
            : ['gt-galaxy-premium','gt-azul-neon','gt-academy-roxo','gt-master','gt-90-vermelho'].includes(settings.generalTheme || '')
              ? <><MasterHome data={data} master={master} go={go} settings={settings} setSettings={setSettings} />{limiteCard}</>
              : <Dashboard data={data} extras={extras} setExtras={setExtras} go={go} settings={settings} setSettings={setSettings} theme={theme} limiteCard={limiteCard} />}
        </>}
        {tab === 'meudia' && <MeuDia state={meuDia} setState={setMeuDia} notify={notify} />}
        {tab === 'carteira' && <Carteira carteira={carteira} setCarteira={setCarteira} notify={notify} />}
        {tab === 'lancar' && <Launch data={data} setData={setData} sound={settings.sound} notify={notify} master={master} setMaster={setMaster} />}
        {tab === 'despesas' && <Expenses data={data} setData={setData} sound={settings.sound} notify={notify} />}
        {tab === 'freelancer' && <Freelancer data={data} setData={setData} master={master} setMaster={setMaster} notify={notify} />}
        {tab === 'ferramentas' && <Ferramentas notify={notify} />}
        {tab === 'categorias20' && <Categorias20 notify={notify} />}
        {tab === 'treinosemana' && <TreinoSemana notify={notify} />}
        {tab === 'office' && <CursoOffice notify={notify} />}
        {tab === 'monetizacao' && <Monetizacao notify={notify} />}
        {tab === 'krclean' && <KrClean data={data} setData={setData} master={master} setMaster={setMaster} notify={notify} />}
        {tab === 'uilab' && <UiLab data={data} setData={setData} meuDia={meuDia} go={go as never} notify={notify} />}
        {tab === 'ideiasnovas' && <IdeiasNovas data={data} master={master} setMaster={setMaster} notify={notify} />}
        {tab === 'taskline' && <TaskLine data={data} setData={setData} master={master} setMaster={setMaster} meuDia={meuDia} notify={notify} />}
        {tab === 'contas' && <Accounts data={data} setData={setData} notify={notify} />}
        {tab === 'caixinhas' && <Pots data={data} setData={setData} sound={settings.sound} notify={notify} />}
        {tab === 'melhorias' && <Melhorias data={data} setData={setData} extras={extras} setExtras={setExtras} themeId={settings.themeId} setTheme={(id) => setSettings({ ...settings, themeId: id, coverTheme: id })} planning={planning} setPlanning={setPlanning} carteira={carteira} setCarteira={setCarteira} master={master} setMaster={setMaster} notify={notify} />}
        {tab === 'master' && <Master data={data} setData={setData} master={master} setMaster={setMaster} sound={settings.sound} notify={notify} />}
        {tab === 'planejamento2027' && <Planning2027 data={data} setData={setData} master={master} planning={planning} setPlanning={setPlanning} sound={settings.sound} notify={notify} />}
        {tab === 'adm' && <Adm data={data} setData={setData} master={master} setMaster={setMaster} settings={settings} setSettings={setSettings} go={go} notify={notify}
          onExportBackup={() => { const blob = new Blob([JSON.stringify({ app: 'financekr-pro-max', version: 9, exportedAt: new Date().toISOString(), data, extras, master, planning2027: planning, carteira, settings, meuDia }, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `financekr-backup-${todayISO()}.json`; a.click(); URL.revokeObjectURL(a.href); notify('💾 Backup baixado. Guarde esse arquivo!') }}
          onImportBackup={async (file) => { try { const parsed = JSON.parse(await file.text()); const d = parsed.data; if (!d || !Array.isArray(d.txs)) throw new Error('formato'); if (!confirm('Importar esse backup? Ele substitui os dados atuais deste aparelho.')) return; setData(mergeSeedData(d)); if (parsed.extras) setExtras({ ...emptyExtras, ...parsed.extras }); if (parsed.master) setMaster(normalizeMaster(parsed.master)); if (parsed.planning2027) setPlanning(seedPlanning(parsed.planning2027)); if (parsed.carteira) setCarteira(normalizeCarteira(parsed.carteira)); if (parsed.settings) setSettings({ ...settings, ...parsed.settings }); if (parsed.meuDia) setMeuDia(normalizeMeuDia(parsed.meuDia)); notify('✅ Backup restaurado!') } catch { notify('Esse arquivo não é um backup válido do FinanceKR.') } }} />}
        {tab === 'ajustes' && (
          <SettingsScreen meuDia={meuDia} setMeuDia={setMeuDia} data={data} setData={setData} extras={extras} setExtras={setExtras} master={master} setMaster={setMaster} planning={planning} setPlanning={setPlanning} carteira={carteira} setCarteira={setCarteira} settings={settings} setSettings={setSettings}
            userEmail={userEmail} syncInfo={syncInfo} notify={notify}
            onLock={() => { setUnlocked(false); setHistory([]); setTab('painel') }} />
        )}
      </main>

      {toast && <div className="toast">{toast}</div>}

      {drawer && (
        <div className="drawer-wrap" onClick={() => setDrawer(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            {master.adm.adminPhoto ? <div className="drawer-head"><img className="adm-avatar" src={master.adm.adminPhoto} alt="Foto do Adm" /><div><strong>{master.adm.adminName}</strong><small>👑 Adm · FINANCEKR PRO</small></div></div> : <div className="drawer-head"><span className="kr-logo">👑 KR</span><div><strong>FINANCEKR PRO</strong><small>Galaxy OS 2027–2030</small></div></div>}
            <input aria-label="Buscar no menu" placeholder="🔎 Buscar: treino, Office, pet, monetização..." value={menuSearch} onChange={(e)=>setMenuSearch(e.target.value)} style={{width:'100%',minHeight:48,fontSize:16,margin:'10px 0'}} />
            <div className="gaspar-card"><span className="ghost-sm">👻</span><div><strong>Gasparzinho IA</strong><small>Assistente pessoal</small></div></div>
            {([['painel','🏠','Início'],['meudia','☀️','Meu Dia — tarefas e metas diárias'],['lancar','➕','Lançar'],['despesas','🧾','Minhas Despesas'],['krclean','🧹','KR Clean Express + Diárias — pedidos, agenda, orçamento e serviços de limpeza'],['freelancer','🆓','Freelancer — serviços, valores, datas e horários'],['taskline','📆','Feriados + TaskLine KR — revisar e onde foi'],['ideiasnovas','💡','10 Ideias Novas + QR Pix'],['ferramentas','🧰','Ferramentas KR — clima, xadrez, CEP e mais'],['categorias20','💡','20 Ideias Categorias + Pets'],['treinosemana','🏋️','Treinos — calendário, fotos, séries/kg, desafios'],['office','💻','Curso Office completo gratuito'],['monetizacao','💰','Monetização vendas e conteúdo'],['uilab','🎨','UI Lab KR — busca global, swipe, anel do dia'],['adm','👑','Área Adm — atualizador, gráficos e sons'],['carteira','💼','Carteira KR'],['contas','🏦','Contas e Bancos'],['caixinhas','😎','Caixinhas do Kreito'],['melhorias','✨','20 Melhorias + 10 Gestão + 20 Ideias'],['master','💎','Departamentos MASTER'],['planejamento2027','📅','Planejamento 2027'],['ajustes','⚙️','Ajustes e Temas']] as [Tab,string,string][]).filter(([, ,label])=>label.toLowerCase().includes(menuSearch.toLowerCase())).map(([t,icon,label]) => (
              <button key={t} className={tab === t ? 'drawer-item active' : 'drawer-item'} onClick={() => { go(t); setDrawer(false) }}>{icon} {label}</button>
            ))}
            <p className="hint">De moeda em moeda, construindo patrimônio. 👻💎</p>
          </aside>
        </div>
      )}

      {gaspar && <Gasparzinho data={data} setData={setData} extras={extras} setExtras={setExtras} sound={settings.sound} notify={notify} close={() => setGaspar(false)} go={go} size={settings.gasparSize || 'medio'} setSize={(gasparSize) => { setSettings({ ...settings, gasparSize }); notify(`👻 Gasparzinho ${gasparSize} — tamanho salvo`) }} />}
      <button className="gaspar-fab" onClick={() => setGaspar(!gaspar)} aria-label="Gasparzinho IA">👻</button>

      <nav className="bottomnav">
        {(settings.generalTheme === 'gt-miami-pro-max'
          ? [['painel','🏠','Início'],['lancar','➕','Lançar'],['adm','📊','Relatórios'],['painel','🌴','Miami'],['master','🎓','Academy'],['adm','☁️','Backup']] as [Tab,string,string][]
          : settings.generalTheme === 'gt-gta-neon'
          ? [['painel','🏠','Início'],['lancar','➕','Lançar'],['despesas','📊','Relatórios'],['meudia','🌴','Meu Dia'],['master','🎓','Academy'],['ajustes','☁️','Backup']] as [Tab,string,string][]
          : settings.generalTheme === 'gt-galaxy-elite'
            ? [['painel','🏠','Início'],['master','🏋️','Treino'],['master','❤️','Saúde'],['despesas','📊','Finanças'],['master','🎓','Academy']] as [Tab,string,string][]
            : settings.generalTheme === 'gt-vida-fitness-academy'
            ? [['painel','🏠','Início'],['master','💚','Fitness'],['melhorias','🎓','Academy'],['meudia','📅','Agenda'],['caixinhas','🎯','Metas'],['lancar','➕','Lançamento']] as [Tab,string,string][]
            : [['painel','🏠','Início'],['meudia','☀️','Meu Dia'],['contas','🏦','Contas'],['lancar','➕','Lançar'],['caixinhas','🎯','Metas'],['melhorias','✨','Melhorias']] as [Tab,string,string][]
        ).map(([t, icon, label]) => (
          <button key={t+label} className={tab === t ? 'active' : ''} onClick={() => go(t)}>
            <span>{icon}</span><small>{label}</small>
          </button>
        ))}
        <button className={drawer ? 'active' : ''} onClick={() => setDrawer(true)}><span>☰</span><small>{settings.generalTheme === 'gt-gta-neon' || settings.generalTheme === 'gt-miami-pro-max' ? 'Mais' : 'Menu'}</small></button>
      </nav>
    </div>
  )
}

const ACCOUNT_KEY = 'financekr-max-account-v1'
const REMEMBER_KEY = 'financekr-max-remember-v1'
async function hashSecret(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('financekr-account:' + text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
function LockScreen({ onUnlock, themeName }: { onUnlock: (email?: string) => void; themeName: string }) {
  const remembered = (() => { try { return JSON.parse(localStorage.getItem(REMEMBER_KEY) || 'null') } catch { return null } })()
  const [email, setEmail] = useState(remembered?.email || '')
  const [password, setPassword] = useState('')
  const [pin, setPin] = useState('')
  const [remember, setRemember] = useState(Boolean(remembered))
  const [error, setError] = useState('')
  const hasPin = Boolean(localStorage.getItem(PIN_KEY))
  const hasPasskey = Boolean(localStorage.getItem(PASSKEY_KEY))
  const rememberAccess = (mail: string) => {
    // Lembrar acesso codificado: guarda só e-mail + validade, nunca a senha em texto.
    if (remember) localStorage.setItem(REMEMBER_KEY, JSON.stringify({ email: mail, until: Date.now() + 30 * 86400000 }))
    else localStorage.removeItem(REMEMBER_KEY)
  }
  const directEntry = remembered && remembered.until > Date.now()
  const enterEmail = async () => {
    setError('')
    if (!email.includes('@') || password.length < 4) { setError('Confira e-mail e senha (mínimo 4 caracteres).'); return }
    if (supabaseConfigured && supabase) {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) { setError('Não consegui entrar: confira e-mail e senha.'); return }
      rememberAccess(email); onUnlock(data.user?.email ?? email); return
    }
    // Conta local codificada: só o hash da senha fica no aparelho.
    const hash = await hashSecret(email.trim().toLowerCase() + ':' + password)
    const saved = (() => { try { return JSON.parse(localStorage.getItem(ACCOUNT_KEY) || 'null') } catch { return null } })()
    if (!saved) { localStorage.setItem(ACCOUNT_KEY, JSON.stringify({ email: email.trim(), hash })); rememberAccess(email.trim()); onUnlock(email.trim()); return }
    if (saved.email.toLowerCase() === email.trim().toLowerCase() && saved.hash === hash) { rememberAccess(email.trim()); onUnlock(email.trim()) }
    else setError('E-mail ou senha incorretos neste aparelho.')
  }
  const enterLocal = async () => {
    setError('')
    if (pin.length < 4) { setError('Crie um PIN de pelo menos 4 números.'); return }
    const hash = await hashPin(pin)
    const saved = localStorage.getItem(PIN_KEY)
    if (!saved) { localStorage.setItem(PIN_KEY, hash); onUnlock(); return }
    if (hash === saved) onUnlock(); else setError('PIN incorreto. Tente de novo.')
  }
  return (
    <div className="lock">
      <div className="lockcard">
        <MapaMasterGalaxyCover />
        <div className="ghost">👻</div>
        <h1>FINANCEKR PRO</h1>
        <p>Galaxy OS · tema {themeName}</p>
        {directEntry && <button className="primary big" onClick={() => onUnlock(remembered.email)}>🚀 Entrar direto{remembered.email ? ` — ${remembered.email}` : ''}</button>}
        <form onSubmit={(e) => { e.preventDefault(); void enterEmail() }}>
          <label>E-mail<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" placeholder="seu@email.com" /></label>
          <label>Senha<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="••••••••" /></label>
          <label className="check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Lembrar meu acesso neste aparelho (codificado, sem guardar a senha)</label>
          <button className="primary big" type="submit">Entrar com e-mail e senha</button>
        </form>
        <p className="hint">A senha pode ficar salva no Chaves do iCloud (Face ID do iPhone). Aqui guardamos só código/hash, nunca a senha escrita.</p>
        {hasPasskey
          ? <button className="primary big" onClick={async () => { if (await passkeyUnlock()) onUnlock(email || undefined); else setError('Face ID não confirmado — use e-mail/senha ou PIN.') }}>🔓 Entrar com Face ID</button>
          : <button className="big" onClick={async () => setError(await passkeyRegister() ? '✅ Face ID cadastrado! Toque em Entrar com Face ID.' : '⚠️ Este aparelho/navegador não permitiu Face ID agora — use e-mail/senha ou PIN.')}>👤 Cadastrar Face ID neste aparelho</button>}
        <label>{hasPin ? 'Ou digite seu PIN' : 'Ou crie um PIN de abertura'}
          <input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} placeholder="••••" autoComplete="off" />
        </label>
        <button onClick={enterLocal}>{hasPin ? 'Abrir com PIN' : 'Criar PIN e entrar'}</button>
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  )
}


/** Tema geral alternativo Galaxy OS: dashboard completo com dados reais.
 *  Baseado nas 5 referências (mapa de departamentos, Missão do Dia do
 *  Gasparzinho, Desafio 52 Semanas + KR Professor, KR Academy trilha/áudio,
 *  Biblioteca/Mapa/Simulador/Replay). Valores das imagens são exemplos. */
/** Galaxy Elite Health & Personal AI (imagens dele, 2026-12-14): financeiro,
 *  hidratação com garrafa, anéis esforço/recuperação/sono, treino de hoje,
 *  biomarcadores e Gasparzinho — tudo com dados reais do aparelho.
 *  Valores das imagens eram exemplos; aqui nada é inventado. */
function GalaxyEliteHome({ data, master, setMaster, go, notify }: { data: AppData; master: MasterData; setMaster: (m: MasterData) => void; go: (t: Tab) => void; notify: (m: string) => void }) {
  const hoje = todayISO()
  const saude = master.saude
  const score = dayScore(saude, hoje)
  const aguaMl = waterOn(saude, hoje)
  const pct = waterPct(saude, hoje)
  const garrafa = master.bottleMl || 710
  const totals = useMemo(() => monthTotals(data.txs, monthKey(hoje)), [data.txs, hoje])
  const finalizarGarrafa = () => {
    setMaster({ ...master, saude: { ...saude, water: [...saude.water, { id: uid(), date: hoje, time: new Date().toTimeString().slice(0, 5), ml: garrafa }] } })
    notify(`💧 Garrafa de ${garrafa} ml registrada! Hidratação do dia atualizada.`)
  }
  const anel = (label: string, valor: number, cor: string) => (
    <div className="elite-ring" key={label}>
      <div className="elite-ring-circle" style={{ background: `conic-gradient(${cor} ${Math.min(100, valor) * 3.6}deg, rgba(148,163,184,.25) 0deg)` }}>
        <span>{valor ? `${valor}%` : '—'}</span>
      </div>
      <small>{label}</small>
    </div>
  )
  return (
    <section className="elite">
      <div className="elite-head">
        <small>💎 FINANCEKR PRO · GALAXY ELITE HEALTH &amp; PERSONAL AI</small>
        <h2>Olá, Kleyton! 👋</h2>
        <p>{phraseOfDay()} · Suas finanças, saúde e evolução em um só lugar.</p>
      </div>
      <div className="elite-grid">
        <div className="card elite-card">
          <h3>💰 Financeiro</h3>
          <small>Saldo das contas</small>
          <p className="elite-big">{brl(totalBalance(data.accounts))}</p>
          <p className="hint">Receitas do mês {brl(totals.receitas)} · Despesas {brl(totals.despesas)} · Falta pagar {brl(totals.aPagar)}</p>
          <div className="row">
            <button className="primary" onClick={() => go('lancar')}>⬇️ Lançar despesa</button>
            <button onClick={() => go('lancar')}>⬆️ Lançar receita</button>
            <button onClick={() => go('despesas')}>📊 Fluxo de caixa</button>
          </div>
        </div>
        <div className="card elite-card">
          <h3>💧 Hidratação <small>Meta: {fmtNum(saude.waterGoalMl / 1000)} L</small></h3>
          <p className="elite-big">{fmtNum(aguaMl / 1000)} L</p>
          <div className="bar"><span style={{ width: `${pct}%` }} /></div>
          <p className="hint">{pct}% da meta · faltam {Math.max(0, saude.waterGoalMl - aguaMl)} ml · sua garrafa: {garrafa} ml</p>
          <button className="primary big" onClick={finalizarGarrafa}>✅ Finalizei minha garrafa · {garrafa} ml</button>
        </div>
        <div className="card elite-card">
          <h3>❤️ Saúde hoje</h3>
          <div className="elite-rings">
            {anel('🔥 Esforço', score.esforco, '#f97316')}
            {anel('🔋 Recuperação', score.recuperacao, '#22c55e')}
            {anel('🌙 Sono', score.sono, '#818cf8')}
          </div>
          <p className="hint">{score.esforco || score.recuperacao || score.sono ? 'Anéis de hoje registrados por você.' : 'Sem anéis hoje ainda — registre em Master → Saúde (pode copiar % do seu relógio/app).'}</p>
          <button onClick={() => go('master')}>Abrir Saúde por categorias</button>
        </div>
        <div className="card elite-card">
          <h3>🧬 Biomarcadores</h3>
          {BIOMARKERS.slice(0, 5).map((b) => {
            const ultimo = latestBiomarker(saude, b.kind)
            return <p key={b.kind} className="elite-bio"><span>{b.label}</span><strong>{ultimo ? `${fmtNum(ultimo.value)} ${b.unit}` : 'sem registro'}</strong></p>
          })}
          <p className="hint">Só valores que você registrou — nada inventado.</p>
        </div>
        <div className="card elite-card">
          <h3>🏋️ Treino de hoje</h3>
          <p>5 dias/semana · 1h30 · foco equilibrado: emagrecer + ganhar massa, respeitando o joelho direito.</p>
          <p className="hint">🍗 Proteína de hoje: {proteinOn(saude, hoje)} g registrada</p>
          <div className="row">
            <button className="primary" onClick={() => go('master')}>▶️ Ver treino com vídeo</button>
            <button onClick={() => go('meudia')}>☀️ Meu Dia</button>
          </div>
        </div>
        <div className="card elite-card elite-gaspar">
          <h3>👻 Gasparzinho Personal AI <small>Elite</small></h3>
          <p>Análise do seu dia, ajustes de treino, nutrição e saúde — e agora os cursos completos na Academy: 🤖 Claude Master e 📈 Analista de Dados.</p>
          <button className="primary" onClick={() => go('master')}>🎓 Abrir Academy e cursos</button>
        </div>
      </div>
    </section>
  )
}

function GalaxyOsHome({ data, master, go, settings, setSettings }: { data: AppData; master: MasterData; go: (t: Tab) => void; settings: Settings; setSettings: (s: Settings) => void }) {
  const month = monthKey(todayISO())
  const totals = useMemo(() => monthTotals(data.txs, month), [data.txs, month])
  const cats = useMemo(() => categoryTotals(data.txs, month).slice(0, 6), [data.txs, month])
  const reserve = reserveTotal(data.pots)
  const week = Math.min(52, Math.max(1, Math.ceil(((Date.now() - new Date(new Date().getFullYear(), 0, 1).getTime()) / 86400000 + 1) / 7)))
  const deptos: [string, string, Tab][] = [
    ['💰','Financeiro','despesas'],['🏦','Bancos','contas'],['🏢','Apartamento','master'],['🎯','Caixinhas','caixinhas'],
    ['📈','Investimentos','master'],['🔵','Empresa Ultragaz','master'],['🏍️','Delivery','master'],['🛍️','Achadinhos','master'],
    ['💪','Saúde e Academia','master'],['🎓','KR Academy','master'],['📚','Biblioteca','master'],['🧾','Fiscal','master'],['🧹','KR Clean + Diárias','krclean'],
    ['👻','Gasparzinho IA','master'],['🗓️','Organização','master'],['🎨','Design Studio','ajustes'],['💾','Backup','ajustes'],
  ]
  return (
    <section className="gos">
      <div className="gos-hero">
        <small>🌌 GALAXY OS · FINANCEKR PRO</small>
        <h2>👻 Olá, Kleyton!</h2>
        <p>{phraseOfDay()}</p>
        <div className="gos-hero-grid">
          <div><small>Saldo nas contas</small><strong>{brl(totalBalance(data.accounts))}</strong></div>
          <div><small>Receitas do mês</small><strong className="green">{brl(totals.receitas)}</strong></div>
          <div><small>Despesas do mês</small><strong className="red">{brl(totals.despesas)}</strong></div>
          <div><small>Falta pagar</small><strong className="orange">{brl(totals.aPagar)}</strong></div>
        </div>
        <div className="row">
          <button className="primary" onClick={() => go('lancar')}>➕ Lançar</button>
          <button onClick={() => go('despesas')}>🧾 Minhas Despesas</button>
          <button onClick={() => setSettings({ ...settings, generalTheme: 'classico' })}>👑 Voltar ao clássico</button>
        </div>
      </div>
      <div className="gos-grid">
        <div className="card gos-missao"><h3>👻 Missão do Dia</h3>
          <p>Confira o que falta pagar ({brl(totals.aPagar)}) e lance qualquer gasto de hoje.</p>
          <button className="primary" onClick={() => go('despesas')}>Ver despesas</button></div>
        <div className="card gos-desafio"><h3>🏆 Desafio 52 Semanas</h3>
          <p>Semana {week} de 52 · caixinhas com {brl(reserve)} guardados.</p>
          <div className="bar"><span style={{ width: `${(week / 52) * 100}%` }} /></div>
          <button onClick={() => go('caixinhas')}>😎 Caixinhas do Kreito</button></div>
        <div className="card gos-academy"><h3>🎓 KR Academy</h3>
          <p>Trilha de estudos e audio learning no trajeto, com progresso salvo.</p>
          <button onClick={() => go('master')}>Abrir Academy</button></div>
        <div className="card gos-biblio"><h3>📚 Biblioteca · Mapa · Simulador · Replay</h3>
          <p>Livros e audiolivros gratuitos, mapa do conhecimento e simuladores nos Departamentos.</p>
          <button onClick={() => go('master')}>Explorar</button></div>
      </div>
      <div className="card"><h3>🗺️ Mapa de Departamentos</h3>
        <div className="gos-deptos">
          {deptos.map(([icon, label, t]) => <button key={label} onClick={() => go(t)}><span>{icon}</span><small>{label}</small></button>)}
        </div>
        <p className="hint">Empresa: {master.ultragaz.razaoSocial} · recebido em {master.ultragaz.receivedYear}: {brl(master.ultragaz.receivedByMonthCents.reduce((a, b) => a + b, 0))}</p>
      </div>
      <div className="card"><WaveChart title="🌊 Evolução ondulada (fluxo acumulado)" points={balanceSeries(data)} /></div>
      <div className="card"><DonutChart title="🍩 Gastos por categoria (rosca)" items={cats.map((c) => ({ label: c.category, cents: c.cents }))} /></div>
      <div className="card"><FlowBars rows={monthlyFlow(data)} /></div>
      <p className="hint center">Galaxy OS · De moeda em moeda, construindo patrimônio. 👻💎</p>
    </section>
  )
}

/** Layout MASTER Galaxy OS (imagem de referência do Kleyton): estrutura replicada
 * no app inteiro — topo centralizado, saldo com gráfico, receitas/despesas/investido,
 * gráficos, mapa de departamentos em grade e barra inferior com botão central.
 * Todos os valores são os dados reais dele; os da imagem eram só exemplo. */
function MasterHome({ data, master, go, settings, setSettings }: { data: AppData; master: MasterData; go: (t: Tab) => void; settings: Settings; setSettings: (s: Settings) => void }) {
  const [search, setSearch] = useState('')
  const hide = Boolean(settings.hideValues)
  const money = (c: number) => hide ? 'R$ ••••' : brl(c)
  const month = monthKey(todayISO())
  const totals = useMemo(() => monthTotals(data.txs, month), [data.txs, month])
  const cats = useMemo(() => categoryTotals(data.txs, month).slice(0, 6), [data.txs, month])
  const investido = reserveTotal(data.pots)
  const deptos: [string, string, Tab][] = [
    ['💰','Financeiro','despesas'],['🏦','Bancos','contas'],['🏢','Apartamento','master'],['🎯','Caixinhas','caixinhas'],
    ['📈','Investimentos','master'],['🔵','Empresa','master'],['🏍️','Delivery','master'],['🛍️','Achadinhos','master'],
    ['💪','Saúde','master'],['🎓','Academy','master'],['📚','Biblioteca','master'],['🧾','Fiscal','master'],['🧹','KR Clean + Diárias','krclean'],
    ['👻','Gasparzinho','master'],['🗓️','Organização','planejamento2027'],['🎨','Temas','ajustes'],['💾','Backup','ajustes'],
  ]
  return (
    <section className="master-home">
      <div className="master-top">
        <small>👑 FINANCEKR PRO</small>
        <h2>MASTER</h2>
        <p>Galaxy OS · 2027–2030</p>
        <span>👻 Olá, Kleyton! {phraseOfDay()}</span>
      </div>
      <div className="card master-balance">
        <small>Saldo total nas contas</small>
        <h2>{money(totalBalance(data.accounts))}</h2>
        <WaveChart title="📈 Evolução do saldo" points={balanceSeries(data)} />
        <div className="row">
          <button className="primary" onClick={() => go('lancar')}>➕ Lançar</button>
          <button onClick={() => go('contas')}>🏦 Contas</button>
          <button onClick={() => go('caixinhas')}>😎 Caixinhas</button>
          
          <button onClick={() => go('krclean')}>🧹 KR Clean Express</button>
          <button onClick={() => go('freelancer')}>🆓 Freelancer</button>
          <button onClick={() => go('taskline')}>📆 Feriados + Revisar</button>
          <button onClick={() => go('ideiasnovas')}>💡 Ideias + QR Pix</button>
          <button onClick={() => go('ferramentas')}>🧰 Ferramentas KR</button>
          <button onClick={() => go('adm')}>👑 Área Adm + Atualizador</button>
        </div>
      </div>
      <div className="master-tiles">
        <div className="card"><small>🟢 Receitas do mês</small><strong className="green">{money(totals.receitas)}</strong></div>
        <div className="card"><small>🔴 Despesas do mês</small><strong className="red">{money(totals.despesas)}</strong>
          <small>falta pagar {money(totals.aPagar)}</small></div>
        <div className="card"><small>💎 Investido / guardado</small><strong>{money(investido)}</strong>
          <small>nas Caixinhas do Kreito</small></div>
      </div>
      {settings.homeToolsHidden ? (
        <div className="card home-tools-mini"><span>🔎 Busca · 🙈 valores · 🧹 Clean · 💎 Departamentos</span>
          <button onClick={() => setSettings({ ...settings, homeToolsHidden: false })}>👁️ Mostrar</button></div>
      ) : (
        <div className="card home-tools">
          <div className="home-tools-head"><strong>🧰 Ferramentas da tela inicial</strong>
            <button onClick={() => setSettings({ ...settings, homeToolsHidden: true })} aria-label="Ocultar ferramentas da tela inicial">➖ Ocultar</button></div>
          <input placeholder="🔎 Busca universal: lançamento, conta, categoria…" value={search} onChange={(e) => setSearch(e.target.value)} />
          {search.trim() && <div>{data.txs.filter((t) => (t.description + t.category).toLowerCase().includes(search.toLowerCase())).slice(0, 5).map((t) => <p key={t.id}>{t.description} · {t.category} · <b>{money(t.amountCents)}</b></p>)}
            {data.accounts.filter((a) => a.name.toLowerCase().includes(search.toLowerCase())).map((a) => <p key={a.id}>🏦 {a.name} · <b>{money(a.balanceCents)}</b></p>)}</div>}
          <div className="row">
            <button onClick={() => setSettings({ ...settings, hideValues: !hide })}>{hide ? '👁️ Mostrar valores' : '🙈 Ocultar valores'}</button>
            <button onClick={() => setSettings({ ...settings, cleanMode: !settings.cleanMode })}>{settings.cleanMode ? '✨ Sair do modo Clean' : '🧹 Modo Clean'}</button>
            <button onClick={() => go('master')}>💎 Departamentos</button>
          </div>
        </div>
      )}
      {!settings.cleanMode && <>
        <div className="card"><DonutChart title="🍩 Gastos por categoria" items={cats.map((c) => ({ label: c.category, cents: c.cents }))} /></div>
        <div className="card"><FlowBars rows={monthlyFlow(data)} /></div>
        <div className="card"><DonutChart title="🏦 Saldo por banco" items={data.accounts.map((a) => ({ label: a.name, cents: a.balanceCents }))} /></div>
      </>}
      <div className="card"><h3>🗺️ Mapa de Departamentos</h3>
        <div className="gos-deptos master-deptos">
          {deptos.map(([icon, label, t]) => <button key={label} onClick={() => go(t)}><span>{icon}</span><small>{label}</small></button>)}
        </div>
        <p className="hint">Empresa: {master.ultragaz.razaoSocial} · recebido em {master.ultragaz.receivedYear}: {money(master.ultragaz.receivedByMonthCents.reduce((a, b) => a + b, 0))}</p>
      </div>
      <p className="hint center">MASTER Galaxy OS · valores reais dos seus lançamentos — os da imagem eram exemplo. 👻💎</p>
    </section>
  )
}

function Dashboard({ data, extras, setExtras, go, settings, setSettings, theme, limiteCard }: { data: AppData; extras: Extras; setExtras: (e: Extras) => void; go: (t: Tab) => void; settings: Settings; setSettings: (s: Settings) => void; theme: (typeof THEMES)[number]; limiteCard?: React.ReactNode }) {
  const [search, setSearch] = useState('')
  const hide = Boolean(settings.hideValues)
  const money = (c: number) => hide ? 'R$ ••••' : brl(c)
  const month = monthKey(todayISO())
  const totals = useMemo(() => monthTotals(data.txs, month), [data.txs, month])
  const cats = useMemo(() => categoryTotals(data.txs, month).slice(0, 6), [data.txs, month])
  const maxCat = cats[0]?.cents || 1
  const reserve = reserveTotal(data.pots)
  const reserveGoal = 1000000
  const donut = useMemo(() => {
    const total = cats.reduce((s, c) => s + c.cents, 0)
    if (!total) return 'conic-gradient(var(--surface) 0 100%)'
    const colors = ['#7c5cff', '#22d3ee', '#f5c518', '#ec4899', '#22c55e', '#f97316']
    let acc = 0
    const parts = cats.map((c, i) => { const from = (acc / total) * 360; acc += c.cents; return `${colors[i % colors.length]} ${from}deg ${(acc / total) * 360}deg` })
    return `conic-gradient(${parts.join(',')})`
  }, [cats])

  const salary = salaryMode(data, extras)
  const light = monthTrafficLight(data, extras, month)
  const score = krScore(data, extras, month).score
  const limitPct = extras.monthlyLimitCents > 0 ? Math.min(100, Math.round((totals.despesas / extras.monthlyLimitCents) * 100)) : 0
  const [buyCheck, setBuyCheck] = useState('')
  const guardian = purchaseGuardian(data, extras, parseMoney(buyCheck), month)
  // 🌸 Tema Padrão Limpo: a tela inicial é a versão limpa aprovada (saldo
  // grande, Pago × A pagar, por dia, banner fino, limite e últimas despesas).
  // Os demais temas seguem com a tela inicial clássica, sem perder nada.
  if (theme.id === DEFAULT_THEME_ID) {
    return <CleanHome data={data} extras={extras} setExtras={setExtras} go={go} settings={settings} setSettings={setSettings} limiteCard={limiteCard} />
  }
  return (
    <section>
      {theme.cover === 'mapa-master-galaxy' && <MapaMasterGalaxyCover />}
      <div className="cover cover-4k">
        {(() => { const coverId = settings.coverTheme || (settings.generalTheme && settings.generalTheme !== 'classico' ? settings.generalTheme : theme.id); const gc = GENERAL_COVER[coverId]; const coverTheme = gc ? { ...theme, id: coverId, name: gc.name, emoji: gc.emoji, bg: gc.bg, surface: gc.surface, accent: gc.accent, accent2: gc.accent2 } : (coverId === theme.id ? theme : theme); const classic = coverId === 'classico' || coverId === 'galaxy-os2' || coverId === 'gt-galaxy-premium'; return <>
        {classic ? <img className="cover-hero-img" src={HERO_IMG} alt="FinanceKR PRO — carro KR na cidade neon ao pôr do sol" />
          : themeCoverImage(coverId) ? <img className="cover-hero-img" src={themeCoverImage(coverId)!} alt={`FinanceKR PRO — arte do tema ${coverTheme.name} enviada por você`} />
          : <ThemeScene theme={coverTheme} />}
        </> })()}
        {['gt-galaxy-premium','gt-azul-neon','gt-academy-roxo','gt-master','gt-90-vermelho'].includes(settings.generalTheme || '')
          ? <><h2 className="cover-master">FinanceKR PRO</h2><p className="cover-master-sub">MASTER · Galaxy OS</p><small>{(GENERAL_COVER[settings.coverTheme || '']?.emoji || theme.emoji)} {(GENERAL_COVER[settings.coverTheme || '']?.name || theme.name).toUpperCase()} · 2027–2030 · seus valores reais abaixo</small></>
          : <><h2>Finance<span className="cover-kr">KR PRO</span> 👑</h2><p>Suas finanças, saúde e metas em um só lugar.</p><small>{(GENERAL_COVER[settings.coverTheme || '']?.emoji || theme.emoji)} {(GENERAL_COVER[settings.coverTheme || '']?.name || theme.name).toUpperCase()} · 2027–2030</small></>}
      </div>
      {limiteCard}
      <p className="hint center">{phraseOfDay()}</p>
      {settings.homeToolsHidden ? (
        <div className="card home-tools-mini">
          <span>🔎 Busca · 🙈 valores · 🧹 Clean · 💎 Departamentos</span>
          <button onClick={() => setSettings({ ...settings, homeToolsHidden: false })} aria-label="Mostrar ferramentas da tela inicial">👁️ Mostrar</button>
        </div>
      ) : (
      <div className="card home-tools">
        <div className="home-tools-head"><strong>🧰 Ferramentas da tela inicial</strong>
          <button onClick={() => setSettings({ ...settings, homeToolsHidden: true })} aria-label="Ocultar ferramentas da tela inicial" title="Ocultar esta parte inteira">➖ Ocultar</button></div>
        <input placeholder="🔎 Busca universal: lançamento, conta, categoria…" value={search} onChange={(e) => setSearch(e.target.value)} />
        {search.trim() && <div>{data.txs.filter((t) => (t.description + t.category).toLowerCase().includes(search.toLowerCase())).slice(0,5).map((t) => <p key={t.id}>{t.description} · {t.category} · <b>{money(t.amountCents)}</b></p>)}
        {data.accounts.filter((a) => a.name.toLowerCase().includes(search.toLowerCase())).map((a) => <p key={a.id}>🏦 {a.name} · <b>{money(a.balanceCents)}</b></p>)}
        {data.txs.length === 0 && data.accounts.length === 0 && <p className="empty">Nada cadastrado ainda para buscar.</p>}</div>}
        <div className="row">
          <button onClick={() => setSettings({ ...settings, hideValues: !hide })}>{hide ? '👁️ Mostrar valores' : '🙈 Ocultar valores'}</button>
          <button onClick={() => setSettings({ ...settings, cleanMode: !settings.cleanMode })}>{settings.cleanMode ? '✨ Sair do modo Clean' : '🧹 Modo Clean'}</button>
          <button onClick={() => go('master')}>💎 Departamentos</button>
        </div>
      </div>
      )}
      <div className="resumo">
        <div className="resumo-head"><strong>Resumo</strong><span>{month.split('-').reverse().join('/')}</span></div>
        <small>Gastos do mês</small>
        <h2>{brl(totals.despesas)}</h2>
        <div className="grid2">
          <div><small>Pago</small><strong>{brl(totals.despesasPagas)}</strong></div>
          <div><small>A pagar</small><strong>{brl(totals.aPagar)}</strong></div>
        </div>
        <div className="resumo-box">
          <p>Receitas do mês <b>{brl(totals.receitas)}</b></p>
          <p>Saldo do mês <b className={totals.saldoMes >= 0 ? 'green' : 'red'}>{totals.saldoMes >= 0 ? '+' : ''}{brl(totals.saldoMes)}</b> {totals.saldoMes >= 0 ? '· Positivo, sobrou dinheiro' : '· Negativo, atenção'}</p>
        </div>
        <label className="resumo-limit">Limite mensal (R$)
          <input inputMode="decimal" defaultValue={extras.monthlyLimitCents ? (extras.monthlyLimitCents / 100).toFixed(2).replace('.', ',') : ''} placeholder="Defina seu limite"
            onChange={(e) => setExtras({ ...extras, monthlyLimitCents: parseMoney(e.target.value) })} />
        </label>
        {extras.monthlyLimitCents > 0 && <>
          <div className="bar light"><span style={{ width: `${limitPct}%` }} /></div>
          <p>{limitPct}% do limite · faltam {brl(Math.max(0, extras.monthlyLimitCents - totals.despesas))} para atingir o limite</p>
        </>}
        <p>{totals.aPagar > 0 ? `🟠 Falta pagar ${brl(totals.aPagar)} neste mês` : '✅ Nenhuma despesa em atraso — suas contas estão em dia'}</p>
        <div className="resumo-box">
          <p>Quanto posso gastar por dia sem me endividar?</p>
          <strong className="big-num">{brl(salary.perDayCents)}<small> /dia</small></strong>
          <p><small>Faltam {salary.daysLeft} dia(s) para o próximo salário · {light.status} · KR Score {score}/1000</small></p>
        </div>
        <div className="row">
          <button onClick={() => go('melhorias')}>✨ 20 Melhorias</button>
          <input className="buy-input" inputMode="decimal" value={buyCheck} onChange={(e) => setBuyCheck(e.target.value)} placeholder="Posso comprar isso? Valor R$" />
        </div>
        {parseMoney(buyCheck) > 0 && <p>{guardian.verdict} Saldo depois: <b>{brl(guardian.after)}</b></p>}
      </div>
      <div className="hero card">
        <small>Saldo total nas contas</small>
        <h2>{brl(totalBalance(data.accounts))}</h2>
        <p>{data.accounts.length ? `${data.accounts.length} conta(s) cadastrada(s)` : 'Cadastre sua primeira conta para começar 👇'}</p>
        <div className="row">
          <button className="primary" onClick={() => go('lancar')}>➕ Lançar</button>
          <button onClick={() => go('contas')}>🏦 Contas</button>
          <button onClick={() => go('caixinhas')}>😎 Caixinhas</button>
          
          <button onClick={() => go('krclean')}>🧹 KR Clean Express</button>
          <button onClick={() => go('freelancer')}>🆓 Freelancer</button>
          <button onClick={() => go('taskline')}>📆 Feriados + Revisar</button>
          <button onClick={() => go('ideiasnovas')}>💡 Ideias + QR Pix</button>
          <button onClick={() => go('ferramentas')}>🧰 Ferramentas KR</button>
          <button onClick={() => go('adm')}>👑 Área Adm + Atualizador</button>
        </div>
      </div>

      <div className="grid2">
        <div className="card"><small>Receitas do mês</small><strong className="green">{brl(totals.receitas)}</strong></div>
        <div className="card"><small>Despesas do mês</small><strong className="red">{brl(totals.despesas)}</strong></div>
        <div className="card"><small>Falta pagar</small><strong className="orange">{brl(totals.aPagar)}</strong></div>
        <div className="card"><small>Sobrou no mês</small><strong>{brl(totals.saldoMes)}</strong></div>
      </div>

      <div className="card">
        <h3>🛡️ Reserva — meta R$ 10.000</h3>
        <div className="bar"><span style={{ width: `${Math.min(100, (reserve / reserveGoal) * 100)}%` }} /></div>
        <p>{brl(reserve)} guardados nas Caixinhas do Kreito ({Math.min(100, Math.round((reserve / reserveGoal) * 100))}%)</p>
      </div>

      <div className="card">
        <h3>📊 Gastos por categoria (este mês)</h3>
        {cats.length === 0 ? <p className="empty">Nenhum gasto lançado ainda. Toque em ➕ Lançar e registre o primeiro.</p> : (
          <div className="charts">
            <div className="donut" style={{ background: donut }} aria-label="Gráfico de rosca por categoria" />
            <div className="bars">
              {cats.map((c) => (
                <div key={c.category} className="barrow">
                  <span>{c.category}</span>
                  <div className="bar small"><span style={{ width: `${(c.cents / maxCat) * 100}%` }} /></div>
                  <b>{brl(c.cents)}</b>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
       <div className="card finest-card">
        <h3>🧡 Finest — gastos fixos x variáveis</h3>
        {(() => { const fixas = ['Aluguel','Apartamento','Contas','Assinaturas','Caixa Habitação','Cartão Caixa','Cartão Nubank','Cartão Mercado Pago','Cartão PicPay','Cartão Itaú','Cartão Santander','Cartão Inter','Cartão Koin']
          const doMes = data.txs.filter((t) => t.type === 'despesa' && monthKey(t.date) === month)
          const fixo = doMes.filter((t) => fixas.includes(t.category)).reduce((a, t) => a + t.amountCents, 0)
          const variavel = doMes.reduce((a, t) => a + t.amountCents, 0) - fixo
          return <div className="grid2"><div><small>Fixos do mês</small><strong>{money(fixo)}</strong></div><div><small>Variáveis do mês</small><strong>{money(variavel)}</strong></div></div> })()}
        <p className="hint">Evolução do saldo ondulada logo abaixo. Valores das imagens de referência são exemplos, não seus saldos.</p>
      </div>
      {!settings.cleanMode && <>
      <div className="card"><WaveChart title="🌊 Saldo ondulado (fluxo acumulado)" points={balanceSeries(data)} /></div>
      <div className="card"><FlowBars rows={monthlyFlow(data)} /></div>
      <div className="card"><DonutChart title="🍩 Saldo por banco" items={data.accounts.map((a) => ({ label: a.name, cents: a.balanceCents }))} /></div>
      </>}
      <p className="hint center">De moeda em moeda, construindo patrimônio. 👻💎</p>
    </section>
  )
}

// 🌸 Tela inicial do Tema Padrão Limpo (17/12/2026, artes aprovadas pelo
// Kleyton): no máximo 5 blocos antes da lista — saldo total grande, Pago ×
// A pagar lado a lado, "quanto posso gastar por dia" em destaque, capa como
// banner fino, barra do Limite anual — e depois as Últimas despesas em lista
// simples com ícone e selo Pago/Pendente. Abaixo da lista ficam reserva,
// gráficos premium, limite mensal, busca e atalhos: nenhuma função some.
const CLEAN_CAT_ICONS: [RegExp, string][] = [
  [/aluguel|moradia|apartamento|habita/i, '🏠'], [/cart/i, '💳'], [/aliment|mercado|feira/i, '🛒'],
  [/sa[úu]de|farm/i, '💊'], [/transporte|moto|combust|gasolina/i, '🛵'], [/lazer|assinatura|netflix|stream/i, '🎬'],
  [/conta|energia|[áa]gua|internet|fibra/i, '💡'], [/invest|cons[óo]rcio/i, '📈'], [/sal[áa]rio|empresa/i, '💼'],
  [/empr[ée]stimo|financ/i, '🏦'], [/estudo|curso/i, '📚'], [/pet|animal/i, '🐾'],
]
const cleanCatIcon = (category: string) => CLEAN_CAT_ICONS.find(([re]) => re.test(category))?.[1] || '🧾'

function CleanHome({ data, extras, setExtras, go, settings, setSettings, limiteCard }: { data: AppData; extras: Extras; setExtras: (e: Extras) => void; go: (t: Tab) => void; settings: Settings; setSettings: (s: Settings) => void; limiteCard?: React.ReactNode }) {
  const hide = Boolean(settings.hideValues)
  const money = (c: number) => hide ? 'R$ ••••' : brl(c)
  const month = monthKey(todayISO())
  const totals = useMemo(() => monthTotals(data.txs, month), [data.txs, month])
  const cats = useMemo(() => categoryTotals(data.txs, month).slice(0, 6), [data.txs, month])
  const salary = salaryMode(data, extras)
  const reserve = reserveTotal(data.pots)
  const reserveGoal = 1000000
  const limitPct = extras.monthlyLimitCents > 0 ? Math.min(100, Math.round((totals.despesas / extras.monthlyLimitCents) * 100)) : 0
  const accent = resolveAccentColor(settings.accentColor)
  const latest = useMemo(() => data.txs.filter((t) => t.type === 'despesa')
    .slice().sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt)).slice(0, 6), [data.txs])
  const monthLabel = new Date(`${month}-02T12:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return (
    <section className="clean-home">
      {/* 1 — Saldo total grande */}
      <div className="clean-balance">
        <div className="clean-balance-top">
          <small>Saldo total nas contas · {monthLabel}</small>
          <span className="clean-ghost" aria-hidden="true">👻</span>
        </div>
        <h2>{money(totalBalance(data.accounts))}</h2>
        <p>{data.accounts.length ? `${data.accounts.length} conta(s) cadastrada(s) · saldo do mês ${totals.saldoMes >= 0 ? 'positivo' : 'negativo'}` : 'Cadastre sua primeira conta para começar 👇'}</p>
        <div className="row">
          <button className="primary" onClick={() => go('lancar')}>➕ Lançar</button>
          <button onClick={() => setSettings({ ...settings, hideValues: !hide })}>{hide ? '👁️ Mostrar valores' : '🙈 Ocultar valores'}</button>
        </div>
      </div>
      {/* 2 — Pago × A pagar */}
      <div className="grid2 clean-duo">
        <div className="card clean-stat"><small>✅ Pago</small><strong className="green">{money(totals.despesasPagas)}</strong><span>despesas pagas este mês</span></div>
        <div className="card clean-stat clean-stat-accent"><small>🕐 A pagar</small><strong>{money(totals.aPagar)}</strong><span>{totals.aPagar > 0 ? 'pendente neste mês' : 'nada pendente 🎉'}</span></div>
      </div>
      {/* 3 — Quanto posso gastar por dia */}
      <div className="card clean-perday">
        <div className="clean-perday-main">
          <small className="clean-perday-q">Quanto posso gastar por dia sem me endividar?</small>
          <strong className="clean-perday-value">{money(salary.perDayCents)}<small> /dia</small></strong>
          <p className="clean-perday-note"><small>Faltam {salary.daysLeft} dia(s) para o próximo salário · receitas do mês {money(totals.receitas)}</small></p>
        </div>
        <button onClick={() => go('meudia')}>☀️ Meu Dia</button>
      </div>
      {/* 4 — Capa do tema como banner fino (não é mais um card gigante) */}
      <button className="clean-banner" onClick={() => go('ajustes')} aria-label="FinanceKR PRO — trocar tema e cor nos Ajustes">
        <span className="clean-banner-brand">👑 Finance<b>KR PRO</b></span>
        <small>Suas finanças, saúde e metas em um só lugar · Padrão Limpo {accent.emoji} {accent.name}</small>
        <span className="clean-banner-arrow">›</span>
      </button>
      {/* 5 — Barra do Limite anual (pacote 17/12: logo abaixo da capa) */}
      {limiteCard}
      <p className="hint center">{phraseOfDay()}</p>
      {/* Últimas despesas — lista simples com ícone e selo */}
      <div className="clean-list-head"><h3>Últimas despesas</h3><button className="linklike" onClick={() => go('despesas')}>Ver todas ›</button></div>
      <div className="card clean-list">
        {latest.length === 0 ? <p className="empty">Nenhuma despesa lançada ainda. Toque em ➕ Lançar e registre a primeira.</p> : latest.map((t) => (
          <div key={t.id} className="clean-tx">
            <span className="clean-tx-icon" aria-hidden="true">{cleanCatIcon(t.category)}</span>
            <div className="clean-tx-main"><strong>{t.description}</strong><small>{t.date.split('-').reverse().join('/')} · {t.category}</small></div>
            <div className="clean-tx-side"><b>{money(t.amountCents)}</b><span className={t.paid ? 'selo selo-pago' : 'selo selo-pendente'}>{t.paid ? '✓ Pago' : 'Pendente'}</span></div>
          </div>
        ))}
      </div>
      {/* Daqui para baixo: as mesmas funções da tela clássica, sem poluir o topo */}
      <div className="card">
        <h3>🛡️ Reserva — meta R$ 10.000</h3>
        <div className="bar"><span style={{ width: `${Math.min(100, (reserve / reserveGoal) * 100)}%` }} /></div>
        <p>{money(reserve)} guardados nas Caixinhas do Kreito ({Math.min(100, Math.round((reserve / reserveGoal) * 100))}%)</p>
      </div>
      {!settings.cleanMode && <>
        <div className="card"><DonutChart title="🍩 Gastos por categoria" items={cats.map((c) => ({ label: c.category, cents: c.cents }))} /></div>
        <div className="card"><FlowBars rows={monthlyFlow(data)} /></div>
      </>}
      <div className="card">
        <h3>🎯 Limite mensal</h3>
        <label>Limite mensal (R$)
          <input inputMode="decimal" defaultValue={extras.monthlyLimitCents ? (extras.monthlyLimitCents / 100).toFixed(2).replace('.', ',') : ''} placeholder="Defina seu limite"
            onChange={(e) => setExtras({ ...extras, monthlyLimitCents: parseMoney(e.target.value) })} />
        </label>
        {extras.monthlyLimitCents > 0 && <>
          <div className="bar"><span style={{ width: `${limitPct}%` }} /></div>
          <p>{limitPct}% do limite · faltam {money(Math.max(0, extras.monthlyLimitCents - totals.despesas))} para atingir o limite</p>
        </>}
        <p>{totals.aPagar > 0 ? `🟠 Falta pagar ${money(totals.aPagar)} neste mês` : '✅ Nenhuma despesa em atraso — suas contas estão em dia'}</p>
      </div>
      <div className="card">
        <h3>🚀 Atalhos</h3>
        <div className="gos-deptos">
          {([['🏦', 'Contas', 'contas'], ['😎', 'Caixinhas', 'caixinhas'], ['💼', 'Carteira KR', 'carteira'], ['🧹', 'KR Clean + Diárias', 'krclean'], ['🆓', 'Freelancer', 'freelancer'], ['🧰', 'Ferramentas KR', 'ferramentas'], ['📅', 'Planejamento 2027', 'planejamento2027'], ['💎', 'Departamentos', 'master'], ['👑', 'Área Adm', 'adm'], ['🎨', 'Temas e cor', 'ajustes']] as [string, string, Tab][]).map(([icon, label, t]) => (
            <button key={label} onClick={() => go(t)}><span>{icon}</span><small>{label}</small></button>
          ))}
        </div>
      </div>
      <p className="hint center">De moeda em moeda, construindo patrimônio. 👻💎</p>
    </section>
  )
}

function Launch({ data, setData, sound, notify, master, setMaster }: { data: AppData; setData: (d: AppData) => void; sound: boolean; notify: (m: string) => void; master: MasterData; setMaster: (m: MasterData) => void }) {
  const [type, setType] = useState<TxType>('despesa')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Mercado')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayISO())
  const [dueDate, setDueDate] = useState('')
  const [paid, setPaid] = useState(true)
  const [accountId, setAccountId] = useState('')
  const [toAccountId, setToAccountId] = useState('')
  const [whats, setWhats] = useState('')
  // 📍 Endereço em tempo real (15/12/2026): ele quer ver produto, valor,
  // data, hora da adição e endereço na hora de lançar, bem visível.
  const [place, setPlace] = useState<TxPlace | null>(null)
  const [manualPlace, setManualPlace] = useState('')
  const [placeState, setPlaceState] = useState<'buscando' | 'ok' | 'sem' | 'desligado'>(
    placeAutoEnabled() ? 'buscando' : 'desligado')
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  const grabPlace = () => {
    if (!placeAutoEnabled()) { setPlaceState('desligado'); return }
    setPlaceState('buscando')
    capturePlace().then((found) => {
      if (found) { setPlace(found); setPlaceState('ok') }
      else setPlaceState('sem')
    }).catch(() => setPlaceState('sem'))
  }
  useEffect(() => { grabPlace() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const whatsParsed = whats.trim() ? parseWhatsAppMessage(whats) : null
  const saveWhats = async () => {
    if (!whatsParsed) { if (sound) playSound('erro'); notify('Não achei o valor na mensagem. Ex.: @KR gasolina 40 ou @KR vale almoço 35'); return }
    if (whatsParsed.kind === 'vale') {
      // "@KR vale almoço 35": vale da Empresa, desconta no pagamento do mês
      // seguinte — não é despesa de alimentação nem mexe em conta.
      const r = addValeDedup(master.ultragaz, { date: todayISO(), amountCents: whatsParsed.amountCents, notes: `${whatsParsed.description} — lançado pelo @KR/WhatsApp.` })
      if (r.duplicate) { if (sound) playSound('erro'); notify(`⚠️ Esse vale de ${brl(whatsParsed.amountCents)} já está registrado hoje — não dupliquei.`); return }
      setMaster({ ...master, ultragaz: r.ultragaz })
      if (sound) playSound('conta-paga')
      setWhats('')
      notify(r.pendingConfirmation
        ? `🎟️ Vale de ${brl(whatsParsed.amountCents)} registrado separado em Empresa → Vales. ⚠️ Já havia outro vale hoje — confirma se são dois mesmo, não juntei.`
        : `🎟️ Vale de ${brl(whatsParsed.amountCents)} salvo em Empresa → Vales, desconta no pagamento de ${nextDiscountMonth(todayISO()).split('-').reverse().join('/')}.`)
      return
    }
    // 📍 Mesma captura única no ato de salvar, também no caminho do WhatsApp.
    let whatsPlace: TxPlace | undefined = place || undefined
    if (!manualPlace.trim() && !whatsPlace && placeAutoEnabled()) {
      const found = await capturePlace().catch(() => null)
      if (found) { whatsPlace = found; setPlace(found); setPlaceState('ok') }
    }
    const tx: Tx = {
      id: uid(), type: whatsParsed.type, description: whatsParsed.description, category: whatsParsed.category,
      amountCents: whatsParsed.amountCents, date: todayISO(), paid: true,
      accountId: accountId || undefined, createdAt: new Date().toISOString(),
      place: manualPlace.trim()
        ? { label: manualPlace.trim(), source: 'manual', capturedAt: new Date().toISOString() }
        : whatsPlace,
    }
    setData({ ...data, txs: [tx, ...data.txs], accounts: applyTxToAccounts(data.accounts, tx, 1) })
    if (sound) playSound(whatsParsed.type === 'receita' ? 'receita' : 'conta-paga')
    setWhats('')
    notify(`💬 Salvo pelo WhatsApp: ${whatsParsed.description} · ${brl(whatsParsed.amountCents)} · ${whatsParsed.category}`)
  }
  const shareWhatsText = async () => {
    const text = whats.trim() || '@FinanceKRPRO gastei 23,50 no Uber'
    try {
      if (navigator.share) await navigator.share({ text })
      else { await navigator.clipboard.writeText(text); notify('📋 Texto copiado — cole no WhatsApp para a Pipa ou aqui em cima.') }
    } catch { /* usuário cancelou */ }
  }

  const save = async () => {
    const cents = parseMoney(amount)
    if (!description.trim() || cents <= 0) { if (sound) playSound('erro'); notify('Preencha o que foi e o valor.'); return }
    if (type === 'transferencia' && (!accountId || !toAccountId || accountId === toAccountId)) { notify('Escolha a conta de origem e a de destino.'); return }
    // 📍 Captura ÚNICA no momento de salvar (pedido do Kleyton em 17/12/2026):
    // se o endereço ainda não veio da abertura da tela, busca agora, uma
    // vez só, sem rastreio contínuo — e grava junto do lançamento.
    let placeFinal: TxPlace | undefined = place || undefined
    if (!manualPlace.trim() && !placeFinal && placeAutoEnabled()) {
      const found = await capturePlace().catch(() => null)
      if (found) { placeFinal = found; setPlace(found); setPlaceState('ok') }
    }
    const tx: Tx = {
      id: uid(), type, description: description.trim(), category: type === 'transferencia' ? 'Transferência' : category,
      amountCents: cents, date, dueDate: dueDate || undefined, paid: type === 'despesa' ? paid : true,
      accountId: accountId || undefined, toAccountId: type === 'transferencia' ? toAccountId : undefined,
      createdAt: new Date().toISOString(),
      place: manualPlace.trim()
        ? { label: manualPlace.trim(), source: 'manual', capturedAt: new Date().toISOString() }
        : placeFinal,
    }
    setData({ ...data, txs: [tx, ...data.txs], accounts: applyTxToAccounts(data.accounts, tx, 1) })
    if (sound) { const d = (description + ' ' + category).toLowerCase()
      playSound(type === 'transferencia' ? 'pix-enviado'
        : /pix/.test(d) && type === 'receita' ? 'pix-recebido'
        : /pix/.test(d) ? 'pix-enviado'
        : /dividendo|provento/.test(d) ? 'dividendo'
        : /renda extra|bico|extra/.test(d) ? 'renda-extra'
        : /dinheiro|espécie|especie/.test(d) ? 'dinheiro'
        : /crédito|credito|fatura/.test(d) ? 'credito'
        : /débito|debito/.test(d) ? 'debito'
        : type === 'receita' ? 'receita' : !paid ? 'despesa' : 'conta-paga') }
    setDescription(''); setAmount(''); setManualPlace('')
    notify(type === 'receita' ? `💰 Recebeu ${brl(cents)} — salvo!` : type === 'transferencia' ? '🔁 Transferência salva!'
      : `🧾 ${tx.description} · ${brl(cents)} salvo${tx.place ? ` · 📍 ${tx.place.label}` : ''}! Veja em Minhas Despesas.`)
    grabPlace()
  }

  return (
    <section className="card">
      <h3>➕ Lançar</h3>
      <div className="segmented">
        {([['despesa', '🧾 Gastei'], ['receita', '💰 Recebi'], ['transferencia', '🔁 Transferir']] as [TxType, string][]).map(([t, label]) => (
          <button key={t} className={type === t ? 'active' : ''} onClick={() => setType(t)}>{label}</button>
        ))}
      </div>
      <label>O que foi?<input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex.: Uber, mercado, salário" /></label>
      <label>Valor (R$)<input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="23,50" /></label>
      {type !== 'transferencia' && (
        <label>Categoria
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      )}
      <div className="grid2 lancar-when">
        <label>Data<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        {type === 'despesa' && <label>Vencimento<input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>}
      </div>
      <label>{type === 'transferencia' ? 'Saiu de qual conta?' : 'Conta'}
        <select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
          <option value="">Sem conta</option>
          {data.accounts.map((a) => <option key={a.id} value={a.id}>{a.name} — {brl(a.balanceCents)}</option>)}
        </select>
      </label>
      {type === 'transferencia' && (
        <label>Entrou em qual conta?
          <select value={toAccountId} onChange={(e) => setToAccountId(e.target.value)}>
            <option value="">Escolha</option>
            {data.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </label>
      )}
      {type === 'despesa' && (
        <label className="check"><input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} /> Já paguei</label>
      )}
      <div className="card" aria-live="polite">
        <h3>🧾 Como vai ficar a despesa</h3>
        <p>🛒 <b>Produto:</b> {description.trim() || 'escreve o que foi aqui em cima'}</p>
        <p>💰 <b>Valor:</b> {parseMoney(amount) > 0 ? brl(parseMoney(amount)) : 'coloca o valor aqui em cima'}</p>
        <p>📅 <b>Data:</b> {date.split('-').reverse().join('/')} · 🕐 <b>Hora da adição:</b> {now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} (agora, em tempo real)</p>
        <p>📍 <b>Endereço:</b> {manualPlace.trim() || (placeState === 'ok' && place ? place.label
          : placeState === 'buscando' ? 'buscando seu endereço atual…'
          : placeState === 'desligado' ? 'automático desligado — escreve o endereço abaixo'
          : 'não consegui pegar (sem permissão ou sem internet) — escreve o endereço abaixo')}</p>
        <div className="row">
          <button onClick={grabPlace}>📍 Pegar meu endereço agora</button>
        </div>
        <label>📍 Endereço na mão (se quiser corrigir ou se o automático falhar)
          <input value={manualPlace} onChange={(e) => setManualPlace(e.target.value)} placeholder="Ex.: Posto da Sapopemba, São Paulo" /></label>
        <label className="check"><input type="checkbox" defaultChecked={placeAutoEnabled()}
          onChange={(e) => { setPlaceAuto(e.target.checked); if (e.target.checked) { notify('📍 Endereço automático ligado — o iPhone pede permissão uma vez só.'); grabPlace() } else { setPlaceState('desligado'); notify('📍 Endereço automático desligado — você escreve o endereço na mão.') } }} />
          📍 Pegar endereço, dia e hora automáticos do celular ao lançar (só nesse momento, sem rastreio contínuo; fica só no aparelho)</label>
      </div>
      <button className="primary big" onClick={save}>Salvar lançamento 🔊</button>
      <div className="whats-card">
        <h3>💬 Lançar pelo WhatsApp</h3>
        <p className="hint">Cole aqui a mensagem do WhatsApp — o app entende valor e categoria, você confere e confirma:</p>
        <label>Mensagem<textarea value={whats} onChange={(e) => setWhats(e.target.value)} rows={2}
          placeholder="@KR gasolina 40  ·  @KR vale almoço 35  ·  @FinanceKRPRO gastei 23,50 no Uber" aria-label="Colar mensagem do WhatsApp" /></label>
        {whats.trim() && (whatsParsed
          ? <p className="whats-preview">✅ Entendi: {whatsParsed.kind === 'vale'
              ? <><b>🎟️ Vale da Empresa de {brl(whatsParsed.amountCents)}</b> · {whatsParsed.description} · entra em <b>Empresa → Vales</b> e desconta no pagamento de <b>{nextDiscountMonth(todayISO()).split('-').reverse().join('/')}</b></>
              : <><b>{whatsParsed.type === 'receita' ? 'Recebi' : 'Gastei'} {brl(whatsParsed.amountCents)}</b> · {whatsParsed.description} · categoria <b>{whatsParsed.category}</b> · hoje{accountId ? '' : ' · sem conta (escolha acima se quiser)'}</>}</p>
          : <p className="whats-preview">⚠️ Não achei o valor. Escreve assim: <b>@FinanceKRPRO gastei 23,50 no Uber</b></p>)}
        <div className="row">
          <button className="primary" onClick={saveWhats} disabled={!whatsParsed}>✅ Confirmar e salvar</button>
          <button onClick={() => void shareWhatsText()}>↗️ Compartilhar texto</button>
        </div>
        <p className="hint">Como funciona de verdade: mandando a mensagem <b>para a Pipa no WhatsApp</b>, ela registra aqui para você. Envio direto e automático do seu WhatsApp para o app, sem a Pipa no meio, só com a <b>API oficial do WhatsApp</b> (conta comercial aprovada) — por isso não tem botão com número inventado aqui dentro.</p>
      </div>
      <p className="hint">Salvamento automático: tudo fica guardado na hora, mesmo sem internet.</p>
    </section>
  )
}

function Expenses({ data, setData, sound, notify }: { data: AppData; setData: (d: AppData) => void; sound: boolean; notify: (m: string) => void }) {
  const [filter, setFilter] = useState<'todas' | 'despesa' | 'receita' | 'a_pagar'>('todas')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Tx | null>(null)
  const month = monthKey(todayISO())
  const totals = monthTotals(data.txs, month)

  const list = data.txs.filter((t) => {
    if (filter === 'despesa' && t.type !== 'despesa') return false
    if (filter === 'receita' && t.type !== 'receita') return false
    if (filter === 'a_pagar' && !(t.type === 'despesa' && !t.paid)) return false
    return (t.description + t.category).toLowerCase().includes(search.toLowerCase())
  })

  const remove = (tx: Tx) => {
    if (!confirm(`Excluir "${tx.description}"?`)) return
    setData({ ...data, txs: data.txs.filter((t) => t.id !== tx.id), accounts: applyTxToAccounts(data.accounts, tx, -1) })
    notify('Lançamento excluído e saldo corrigido.')
  }
  const togglePaid = (tx: Tx) => {
    const updated = { ...tx, paid: !tx.paid }
    let accounts = applyTxToAccounts(data.accounts, tx, -1)
    accounts = applyTxToAccounts(accounts, updated, 1)
    setData({ ...data, txs: data.txs.map((t) => (t.id === tx.id ? updated : t)), accounts })
    if (sound) playSound(updated.paid ? 'conta-paga' : 'a-vencer')
    if (updated.paid) notify('✅ Pagamento concluído!')
  }
  // ✏️ Ao tocar em Editar, o formulário abre no TOPO da lista e a tela
  // rola até ele — antes ele abria no fim da lista, fora da vista, e
  // parecia que o botão não funcionava (relato do Kleyton em 17/12/2026).
  useEffect(() => {
    if (!editing) return
    const t = window.setTimeout(() => document.getElementById('editar-lancamento')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
    return () => window.clearTimeout(t)
  }, [editing?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const saveEdit = () => {
    if (!editing) return
    if (!editing.description.trim()) { notify('Escreva o que foi antes de salvar.'); return }
    if (!(editing.amountCents > 0)) { notify('Coloque um valor maior que zero antes de salvar.'); return }
    const old = data.txs.find((t) => t.id === editing.id)
    let accounts = data.accounts
    if (old) { accounts = applyTxToAccounts(accounts, old, -1); accounts = applyTxToAccounts(accounts, editing, 1) }
    const nextData = { ...data, txs: data.txs.map((t) => (t.id === editing.id ? editing : t)), accounts }
    setData(nextData)
    // Grava na hora no aparelho (além do salvamento automático), para a
    // edição ficar mesmo se ele fechar o app em seguida.
    try { localStorage.setItem(DATA_KEY, JSON.stringify(nextData)) } catch { /* sem storage: segue o salvamento automático */ }
    setEditing(null); notify('✅ Lançamento atualizado e salvo.')
  }

  const statusLabel = { pago: ['🟢 Pago', 'green'], a_vencer: ['🟠 A vencer', 'orange'], vencido: ['🔴 Vencido', 'red'] } as const

  return (
    <section>
      <div className="card">
        <h3>🧾 Minhas Despesas</h3>
        <p>Total do mês <b>{brl(totals.despesas)}</b> · já pago <b className="green">{brl(totals.despesasPagas)}</b> · falta pagar <b className="orange">{brl(totals.aPagar)}</b></p>
        <input placeholder="🔎 Buscar lançamento ou categoria" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="segmented">
          {([['todas', 'Todas'], ['despesa', 'Despesas'], ['receita', 'Receitas'], ['a_pagar', 'A pagar']] as const).map(([f, label]) => (
            <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>{label}</button>
          ))}
        </div>
      </div>
      {editing && (
        <div className="card editor" id="editar-lancamento">
          <h3>✏️ Editar lançamento</h3>
          <label>Descrição<input value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></label>
          <label>Valor (R$)<input key={editing.id} inputMode="decimal" defaultValue={(editing.amountCents / 100).toFixed(2).replace('.', ',')}
            onChange={(e) => setEditing({ ...editing, amountCents: parseMoney(e.target.value) })} /></label>
          <label>Categoria<select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label>Data<input type="date" value={editing.date} onChange={(e) => setEditing({ ...editing, date: e.target.value })} /></label>
          <label>📍 Endereço onde foi (automático do celular em tempo real, pode corrigir na mão)
            <input value={editing.place?.label || ''} placeholder="Ex.: Rua Exemplo, 123 · Sapopemba · São Paulo"
              onChange={(e) => setEditing({ ...editing, place: e.target.value.trim()
                ? { label: e.target.value, source: 'manual', capturedAt: editing.place?.capturedAt || new Date().toISOString() }
                : undefined })} /></label>
          <small>{placeLine(editing.place, editing.createdAt)}</small>
          <div className="row"><button className="primary" onClick={saveEdit}>Salvar</button><button onClick={() => setEditing(null)}>Cancelar</button></div>
        </div>
      )}
      {list.length === 0 && <p className="empty card">Nada por aqui ainda. Lance seu primeiro gasto ou receita na aba ➕ Lançar.</p>}
      {list.map((tx) => {
        const st = txStatus(tx)
        return (
          <div key={tx.id} className="card txrow">
            <div className="txmain">
              <strong>{tx.description}</strong>
              {(() => { const d = expenseDetailLines({ description: tx.description, amountLabel: brl(tx.amountCents), date: tx.date, createdAt: tx.createdAt, place: tx.place })
                return <>
                  <small>{d.product} · {tx.category}</small>
                  <small>{d.amount} · {d.date}{tx.dueDate ? ` · vence ${(tx.dueDate || tx.date).split('-').reverse().join('/')}` : ''}</small>
                  <small>{d.time}</small>
                  <small>{d.address}</small>
                </> })()}
              {tx.type === 'despesa' && <small className={statusLabel[st][1]}>{statusLabel[st][0]}</small>}
              {tx.type === 'transferencia' && <small>🔁 Transferência interna</small>}
            </div>
            <div className="txside">
              <b className={tx.type === 'receita' ? 'green' : tx.type === 'despesa' ? 'red' : ''}>
                {tx.type === 'receita' ? '+' : tx.type === 'despesa' ? '−' : ''}{brl(tx.amountCents)}
              </b>
              <div className="row small">
                {tx.type === 'despesa' && <button onClick={() => togglePaid(tx)}>{tx.paid ? 'Desmarcar' : 'Paguei ✓'}</button>}
                <button onClick={() => setEditing({ ...tx })}>Editar</button>
                <button onClick={() => remove(tx)}>Excluir</button>
              </div>
            </div>
          </div>
        )
      })}
    </section>
  )
}

function Accounts({ data, setData, notify }: { data: AppData; setData: (d: AppData) => void; notify: (m: string) => void }) {
  const [name, setName] = useState('')
  const [kind, setKind] = useState(BANK_KINDS[0])
  const [balance, setBalance] = useState('')
  const add = () => {
    if (!name.trim()) { notify('Dê um nome para a conta.'); return }
    const acc: Account = { id: uid(), name: name.trim(), kind, balanceCents: parseMoney(balance), color: '#7c5cff' }
    setData({ ...data, accounts: [...data.accounts, acc] }); setName(''); setBalance(''); notify('🏦 Conta cadastrada!')
  }
  const editBalance = (acc: Account) => {
    const v = prompt(`Saldo atual de ${acc.name} (R$):`, (acc.balanceCents / 100).toFixed(2).replace('.', ','))
    if (v === null) return
    setData({ ...data, accounts: data.accounts.map((a) => (a.id === acc.id ? { ...a, balanceCents: parseMoney(v) } : a)) })
    notify('Saldo atualizado.')
  }
  const remove = (acc: Account) => {
    if (!confirm(`Excluir a conta ${acc.name}? Os lançamentos continuam.`)) return
    setData({ ...data, accounts: data.accounts.filter((a) => a.id !== acc.id) })
  }
  return (
    <section>
      <div className="card hero"><small>Saldo total</small><h2>{brl(totalBalance(data.accounts))}</h2></div>
      {data.accounts.length === 0 && <p className="empty card">Nenhuma conta ainda. Cadastre Caixa, Nubank, Mercado Pago, carteira… com o saldo de hoje.</p>}
      {data.accounts.map((a) => (
        <div key={a.id} className="card txrow">
          <div className="txmain"><strong>🏦 {a.name}</strong><small>{a.kind}</small></div>
          <div className="txside"><b>{brl(a.balanceCents)}</b>
            <div className="row small"><button onClick={() => editBalance(a)}>Editar saldo</button><button onClick={() => remove(a)}>Excluir</button></div>
          </div>
        </div>
      ))}
      <div className="card">
        <h3>➕ Nova conta</h3>
        <label>Nome<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Caixa Poupança" /></label>
        <label>Banco / tipo<select value={kind} onChange={(e) => setKind(e.target.value)}>{BANK_KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
        <label>Saldo de hoje (R$)<input inputMode="decimal" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="0,00" /></label>
        <button className="primary big" onClick={add}>Cadastrar conta</button>
        <p className="hint">Transferências entre suas contas são feitas na aba Lançar e não viram receita nem despesa.</p>
      </div>
    </section>
  )
}

function Pots({ data, setData, sound, notify }: { data: AppData; setData: (d: AppData) => void; sound: boolean; notify: (m: string) => void }) {
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🎯')
  const [goal, setGoal] = useState('')
  const add = () => {
    if (!name.trim() || parseMoney(goal) <= 0) { if (sound) playSound('erro'); notify('Dê um nome e uma meta para a caixinha.'); return }
    const pot: Pot = { id: uid(), name: name.trim(), emoji: emoji || '🎯', goalCents: parseMoney(goal), savedCents: 0 }
    setData({ ...data, pots: [...data.pots, pot] }); setName(''); setGoal(''); notify('😎 Caixinha criada!')
  }
  const move = (pot: Pot, dir: 1 | -1) => {
    const v = prompt(dir === 1 ? `Guardar quanto em ${pot.name}? (R$)` : `Retirar quanto de ${pot.name}? (R$)`, '100,00')
    if (v === null) return
    const cents = parseMoney(v)
    if (cents <= 0) return
    const saved = Math.max(0, pot.savedCents + dir * cents)
    setData({ ...data, pots: data.pots.map((p) => (p.id === pot.id ? { ...p, savedCents: saved } : p)) })
    if (sound) playSound(dir === 1 ? (pot.goalCents > 0 && saved >= pot.goalCents && pot.savedCents < pot.goalCents ? 'meta' : 'aporte') : 'retirada')
    notify(dir === 1 ? `💰 Guardou ${brl(cents)} em ${pot.name}!` : `Retirou ${brl(cents)} de ${pot.name}.`)
  }
  const remove = (pot: Pot) => { if (confirm(`Excluir a caixinha ${pot.name}?`)) setData({ ...data, pots: data.pots.filter((p) => p.id !== pot.id) }) }
  const cofrinho = data.pots.filter((p) => p.id.startsWith('cofrinho-2027-')).sort((a, b) => a.id.localeCompare(b.id))
  const outras = data.pots.filter((p) => !p.id.startsWith('cofrinho-2027-'))
  const tot = cofrinho2027Totals(data.pots)
  const cores = ['verde', 'amarelo', 'vermelho', 'azul']
  const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']
  return (
    <section>
      <div className="cofrinho-panel">
        <div className="cofrinho-panel-head">
          <small>🐷 Cofrinho 2027 · Caixinhas do Kreito 😎⚡️🏎️💶</small>
          <h2>Em janeiro <span>R$ 100</span> → em dezembro <span>R$ 7.800</span></h2>
          <p>12 caixinhas coloridas, uma por mês · destino: <b>Mercado Pago</b> · guardado: <b>{brl(tot.savedCents)}</b> de {brl(tot.goalCents)} ({tot.goalCents ? Math.round(tot.savedCents / tot.goalCents * 100) : 0}%)</p>
          <div className="bar neon-bar"><span style={{ width: `${tot.goalCents ? Math.min(100, Math.round(tot.savedCents / tot.goalCents * 100)) : 0}%` }} /></div>
          <p className="hint">Toque em <b>💰 Guardar</b> na caixinha do mês quando fizer o aporte — toca o som de moedas 🪙. Meta e destino editáveis em cada caixinha.</p>
        </div>
        <div className="cofrinho-grid" role="list" aria-label="Cofrinho 2027 — 12 caixinhas em grade de 3 colunas">
          {cofrinho.map((p, i) => (
            <article key={p.id} role="listitem" className={`cofrinho-cell cor-${cores[i % 4]}${potProgress(p) >= 100 ? ' completa' : ''}`}>
              <span className="cofrinho-mes">{meses[i] || p.name}</span>
              <strong className="cofrinho-valor">{brl(p.goalCents)}</strong>
              <small>{brl(p.savedCents)} guardado · {potProgress(p)}%</small>
              <div className="bar"><span style={{ width: `${potProgress(p)}%` }} /></div>
              <div className="cofrinho-actions">
                <button className="primary" onClick={() => move(p, 1)} aria-label={`Guardar aporte em ${meses[i]}`}>💰 Guardar</button>
                <button onClick={() => move(p, -1)} aria-label={`Retirar de ${meses[i]}`}>Retirar</button>
              </div>
              <details>
                <summary>Editar</summary>
                <label>Meta (R$)<input inputMode="decimal" defaultValue={(p.goalCents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  onChange={(e) => setData({ ...data, pots: data.pots.map((x) => x.id === p.id ? { ...x, goalCents: parseMoney(e.target.value) } : x) })} /></label>
                <label>Destino<input value={p.destination || ''} placeholder="Mercado Pago"
                  onChange={(e) => setData({ ...data, pots: data.pots.map((x) => x.id === p.id ? { ...x, destination: e.target.value } : x) })} /></label>
              </details>
            </article>
          ))}
        </div>
        {cofrinho.length === 0 && <p className="empty">As 12 caixinhas do Cofrinho 2027 aparecem aqui ao abrir o app atualizado.</p>}
      </div>
      <div className="card hero"><small>🎯 Todos os sonhos</small><h2>{brl(reserveTotal(data.pots))}</h2><p>guardados em todas as caixinhas</p></div>
      {outras.map((p) => (
        <div key={p.id} className="card pot-card">
          <div className="txrow">
            <div className="txmain"><strong>{p.emoji} {p.name}</strong><small>{brl(p.savedCents)} de {brl(p.goalCents)} · faltam {brl(Math.max(0, p.goalCents - p.savedCents))}</small></div>
            <b>{potProgress(p)}%</b>
          </div>
          <div className="bar"><span style={{ width: `${potProgress(p)}%` }} /></div>
          <div className="grid2">
            <label>Meta (R$) — editável<input inputMode="decimal" defaultValue={(p.goalCents/100).toLocaleString('pt-BR',{minimumFractionDigits:2})}
              onChange={(e) => setData({ ...data, pots: data.pots.map((x) => x.id === p.id ? { ...x, goalCents: parseMoney(e.target.value) } : x) })} /></label>
            <label>Destino<input value={p.destination || ''} placeholder="Mercado Pago"
              onChange={(e) => setData({ ...data, pots: data.pots.map((x) => x.id === p.id ? { ...x, destination: e.target.value } : x) })} /></label>
          </div>
          <div className="row"><button className="primary" onClick={() => move(p, 1)}>💰 Guardar (aporte)</button><button onClick={() => move(p, -1)}>Retirar</button><button onClick={() => remove(p)}>Excluir</button></div>
        </div>
      ))}
      <div className="card">
        <h3>➕ Nova caixinha</h3>
        <div className="grid2">
          <label>Emoji<input value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={4} /></label>
          <label>Meta (R$)<input inputMode="decimal" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="10.000,00" />
            {goal && <small className="hint">Meta entendida: <b>{brl(parseMoney(goal))}</b></small>}</label>
        </div>
        <label>Nome do sonho<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Reserva de emergência" /></label>
        <button className="primary big" onClick={add}>Criar caixinha</button>
      </div>
    </section>
  )
}


function SoundSettings({ settings, setSettings }: { settings: Settings; setSettings: (s: Settings) => void }) {
  const [prefs, setPrefs] = useState<SoundPrefs>(() => getSoundPrefs())
  const update = (p: Partial<SoundPrefs>) => setPrefs({ ...setSoundPrefs(p) })
  return (
    <div className="card">
      <h3>🍄 Sons — Super Mario Sound Engine 2027</h3>
      <p className="hint">Um toque diferente para cada situação financeira, sintetizado no aparelho (funciona offline). Se não ouvir, confira o volume do iPhone e a chavinha de silencioso. Preferências salvas automaticamente.</p>
      <label className="check"><input type="checkbox" checked={settings.sound && prefs.enabled}
        onChange={(e) => { setSettings({ ...settings, sound: e.target.checked }); update({ enabled: e.target.checked }) }} /> Sons ligados</label>
      <label className="check"><input type="checkbox" checked={prefs.silent} onChange={(e) => update({ silent: e.target.checked })} /> 🔇 Modo silencioso</label>
      <label className="check"><input type="checkbox" checked={prefs.buttonTap} onChange={(e) => update({ buttonTap: e.target.checked })} /> Toque nos botões (tipo teclado do celular)</label>
      <label>Volume {Math.round(prefs.volume * 100)}%<input type="range" min={0} max={100} value={Math.round(prefs.volume * 100)}
        onChange={(e) => { update({ volume: Number(e.target.value) / 100 }); playSound('salvo', { force: true }) }} /></label>
      <h4>Pacote sonoro (independente do tema visual)</h4>
      <div className="row">{SOUND_PACKS.map((pk) => (
        <button key={pk.id} className={prefs.pack === pk.id ? 'primary' : ''} title={pk.desc}
          onClick={() => { update({ pack: pk.id }); unlockSound(); setTimeout(() => playSound('pix-recebido', { force: true }), 30) }}>{pk.label}</button>))}</div>
      <h4>Testar e ligar/desligar cada efeito</h4>
      {SOUND_EVENTS.map((ev) => (
        <div key={ev.id} className="txrow">
          <span>{ev.label}<br /><small>{ev.desc}</small></span>
          <span className="row">
            <button onClick={() => { unlockSound(); playSound(ev.id, { force: true }) }}>▶️ Testar</button>
            <label className="check"><input type="checkbox" checked={!prefs.disabled[ev.id]}
              onChange={(e) => update({ disabled: { ...prefs.disabled, [ev.id]: !e.target.checked } })} /> Ligado</label>
          </span>
        </div>))}
    </div>
  )
}

function SettingsScreen({ meuDia, setMeuDia, data, setData, extras, setExtras, master, setMaster, planning, setPlanning, carteira, setCarteira, settings, setSettings, userEmail, syncInfo, notify, onLock }: {
  meuDia: MeuDiaState; setMeuDia: (m: MeuDiaState) => void; data: AppData; setData: (d: AppData) => void; extras: Extras; setExtras: (e: Extras) => void; master: MasterData; setMaster: (m: MasterData) => void; planning: Planning; setPlanning: (p: Planning) => void; carteira: CarteiraData; setCarteira: (c: CarteiraData) => void; settings: Settings; setSettings: (s: Settings) => void
  userEmail: string | null; syncInfo?: string; notify: (m: string) => void; onLock: () => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ app: 'financekr-pro-max', version: 9, radio: Object.fromEntries(['kr-radio-favoritos','kr-radio-historico','kr-radio-last','kr-radio-volume','kr-radio-ducking','kr-radio-custom'].map((k) => [k, localStorage.getItem(k)])), exportedAt: new Date().toISOString(), data, extras, master, planning2027: planning, carteira, settings, meuDia }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = `financekr-backup-${todayISO()}.json`; a.click()
    URL.revokeObjectURL(a.href); notify('💾 Backup baixado. Guarde esse arquivo!')
  }
  const importBackup = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as { data?: AppData; extras?: Extras; master?: MasterData; planning2027?: Planning; carteira?: CarteiraData; settings?: Settings; meuDia?: MeuDiaState; radio?: Record<string, string | null> }
      const d = parsed.data
      if (!d || !Array.isArray(d.accounts) || !Array.isArray(d.txs) || !Array.isArray(d.pots)) throw new Error('formato')
      if (!confirm('Importar esse backup? Ele substitui os dados atuais deste aparelho.')) return
      setData(mergeSeedData(d)); if (parsed.extras) setExtras({ ...emptyExtras, ...parsed.extras }); if (parsed.master) setMaster(normalizeMaster(parsed.master)); if (parsed.planning2027) setPlanning(seedPlanning(parsed.planning2027)); if (parsed.carteira) setCarteira(normalizeCarteira(parsed.carteira)); if (parsed.settings) setSettings({ ...settings, ...parsed.settings }); if (parsed.meuDia) setMeuDia(normalizeMeuDia(parsed.meuDia)); if (parsed.radio) for (const [k, v] of Object.entries(parsed.radio)) { if (v) localStorage.setItem(k, v) } notify('✅ Backup restaurado! (rádio: feche e abra o app para aplicar)')
    } catch { notify('Esse arquivo não é um backup válido do FinanceKR.') }
  }
  const changePin = async () => {
    const pin = prompt('Novo PIN (mínimo 4 números):')
    if (!pin || pin.replace(/\D/g, '').length < 4) { if (pin !== null) notify('PIN precisa de pelo menos 4 números.'); return }
    localStorage.setItem(PIN_KEY, await hashPin(pin.replace(/\D/g, ''))); notify('🔐 PIN atualizado.')
  }
  const signOut = async () => { if (supabase) await supabase.auth.signOut(); onLock() }

  return (
    <section>
      <div className="card">
        <h3>🖼️ Imagem do app — Mapa Master Galaxy</h3>
        <MapaMasterGalaxyCover />
        <p className="hint">Capa desenhada em SVG dentro do código (galáxia, Gasparzinho, departamentos e gráficos) — aparece no painel com o tema Mapa Master Galaxy e na tela de abertura, sem depender de arquivo de imagem. Ícone do app: <code>icon.svg</code>.</p>
        <button className="primary" onClick={() => setSettings({ ...settings, themeId: 'mapa-master-galaxy' })}>Usar tema Mapa Master Galaxy 💙👻</button>
      </div>
      <div className="card">
        <h3>🌸 Tema Padrão Limpo — o visual principal do app</h3>
        <p className="hint">É o tema padrão desde 17/12/2026: tela inicial limpa (saldo grande, Pago × A pagar, quanto posso gastar por dia, banner fino, Limite anual e últimas despesas). A cor principal é o <strong>rosa</strong> — se não quiser rosa, toque numa cor abaixo: fica salvo neste aparelho e continua valendo ao fechar e abrir o app. Os outros temas continuam todos disponíveis nas listas abaixo.</p>
        <h3>🎨 Painel de cores — a cor do app inteiro</h3>
        <p className="hint">A cor escolhida aqui vale em <strong>tudo</strong> no Tema Padrão Limpo: fundo, cartões, botões, gráficos e barra inferior, em todas as telas. Toque numa cor pronta ou monte a sua no seletor 🌈 — fica salva neste aparelho.</p>
        <div className="accent-swatches">
          {ACCENT_COLORS.map((c) => (
            <button key={c.id} className={(settings.accentColor || DEFAULT_ACCENT_ID) === c.id && settings.themeId === DEFAULT_THEME_ID ? 'swatch active' : 'swatch'}
              onClick={() => setSettings({ ...settings, themeId: DEFAULT_THEME_ID, coverTheme: DEFAULT_THEME_ID, accentColor: c.id })}>
              <span className="swatch-dot" style={{ background: `linear-gradient(135deg, ${c.accent}, ${c.accent2})` }} />
              <small>{c.emoji} {c.name}</small>
            </button>
          ))}
          <label className={customAccentHex(settings.accentColor) && settings.themeId === DEFAULT_THEME_ID ? 'swatch swatch-custom active' : 'swatch swatch-custom'}>
            <span className="swatch-color-input">
              <input type="color" aria-label="Escolher minha própria cor" value={customAccentHex(settings.accentColor) || resolveAccentColor(settings.accentColor).accent}
                onChange={(e) => setSettings({ ...settings, themeId: DEFAULT_THEME_ID, coverTheme: DEFAULT_THEME_ID, accentColor: `custom:${e.target.value}` })} />
            </span>
            <small>🌈 Minha cor{customAccentHex(settings.accentColor) ? ` · ${customAccentHex(settings.accentColor)}` : ''}</small>
          </label>
        </div>
        <button className="primary" onClick={() => setSettings({ ...settings, themeId: DEFAULT_THEME_ID, coverTheme: DEFAULT_THEME_ID, accentColor: settings.accentColor || DEFAULT_ACCENT_ID })}>Usar o Tema Padrão Limpo 👻</button>
      </div>
      <div className="card">
        <h3>🌌 Tema geral — muda tudo</h3>
        <p className="hint">25 temas gerais que mudam o sistema inteiro — inclusive a imagem da página inicial (GTA VI, God of War, Street Fighter, Super Mario, Hitman, Tio Patinhas, Cadillac…): fundo, cards, botões, menu e barra inferior — com seus dados reais.</p>
        <div className="themes">
          {GENERAL_THEMES.map(([id, label]) => (
            <button key={id} className={(settings.generalTheme || 'classico') === id ? 'theme active' : 'theme'}
              onClick={() => setSettings({ ...settings, generalTheme: id, coverTheme: id })}><small>{label}</small></button>
          ))}
        </div>
      </div>
      <div className="card">
        <h3>🎨 Temas</h3>
        <p className="hint">Inclui 🚀 Galaxy Edition (azul-marinho, preto, dourado e rosa, estrelas e nebulosa) e os temas sazonais do pacote.</p>
        <div className="themes">
          {THEMES.filter((t) => t.group !== 'sazonal' && t.group !== 'referencias').map((t) => (
            <button key={t.id} className={settings.themeId === t.id ? 'theme active' : 'theme'}
              style={{ background: t.surface, color: t.text, borderColor: t.accent }}
              onClick={() => setSettings({ ...settings, themeId: t.id, coverTheme: t.id })}>
              <span>{t.emoji}</span><small>{t.name}</small>
            </button>
          ))}
        </div>
        <h3 style={{ marginTop: 18 }}>🖼️ Interfaces das suas referências (10)</h3>
        <div className="themes">
          {THEMES.filter((t) => t.group === 'referencias').map((t) => (
            <button key={t.id} className={settings.themeId === t.id ? 'theme active' : 'theme'}
              style={{ background: t.surface, color: t.text, borderColor: t.accent }}
              onClick={() => setSettings({ ...settings, themeId: t.id, coverTheme: t.id })}>
              <span>{t.emoji}</span><small>{t.name}</small>
            </button>
          ))}
        </div>
        <h3 style={{ marginTop: 18 }}>🎉 Temas sazonais</h3>
        <div className="themes">
          {THEMES.filter((t) => t.group === 'sazonal').map((t) => (
            <button key={t.id} className={settings.themeId === t.id ? 'theme active' : 'theme'}
              style={{ background: t.surface, color: t.text, borderColor: t.accent }}
              onClick={() => setSettings({ ...settings, themeId: t.id, coverTheme: t.id })}>
              <span>{t.emoji}</span><small>{t.name}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="card">
        <h3>🔤 Aparência</h3>
        <p className="hint">Modo claro/escuro mantém as cores de destaque do tema escolhido. Tamanho da fonte fica salvo neste aparelho.</p>
        <div className="segmented">
          {([['tema', '🎨 Do tema'], ['claro', '☀️ Claro'], ['escuro', '🌙 Escuro']] as const).map(([mode, label]) => (
            <button key={mode} className={(settings.colorMode || 'tema') === mode ? 'active' : ''}
              onClick={() => setSettings({ ...settings, colorMode: mode })}>{label}</button>
          ))}
        </div>
        <div className="segmented">
          {([[0.9, 'A Pequena'], [1, 'A Normal'], [1.15, 'A Grande'], [1.3, 'A Extra']] as const).map(([scale, label]) => (
            <button key={scale} className={(settings.fontScale || 1) === scale ? 'active' : ''}
              onClick={() => setSettings({ ...settings, fontScale: scale })}>{label}</button>
          ))}
        </div>
      </div>
      <SoundSettings settings={settings} setSettings={setSettings} />
      <div className="card">
        <h3>💾 Backup</h3>
        <p className="hint">Salvamento automático neste aparelho. O backup JSON (versão 4) inclui financiamento do apartamento, consórcio e entregas por plataforma. Baixe de vez em quando e guarde no seu e-mail ou nuvem.</p>
        <div className="row">
          <button className="primary" onClick={exportBackup}>Exportar backup</button>
          <button onClick={() => fileRef.current?.click()}>Importar backup</button>
          <input ref={fileRef} type="file" accept="application/json" hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void importBackup(f); e.target.value = '' }} />
        </div>
      </div>
      <div className="card">
        <h3>🔐 Segurança</h3>
        <p className="hint">{supabaseConfigured
          ? (userEmail
            ? `Conectado como ${userEmail} (Supabase). Os lançamentos que você manda pra Pipa no WhatsApp caem aqui sozinhos.`
            : 'Supabase ligado. Entre com e-mail e senha para os lançamentos do WhatsApp caírem aqui sozinhos.')
          : 'Modo local com PIN. Conecte o Supabase gratuito para e-mail/senha e sincronização (README).'}</p>
        {syncInfo && <p className="hint">📥 WhatsApp → app: {syncInfo}</p>}
        <div className="row">
          {!supabaseConfigured && <button onClick={changePin}>Trocar PIN</button>}
          <button onClick={async () => notify(await passkeyRegister() ? '🔐 Face ID/passkey cadastrado neste aparelho!' : '⚠️ Este aparelho/navegador não permitiu passkey agora.')}>Cadastrar Face ID / passkey</button>
          <button onClick={signOut}>Bloquear o app</button>
        </div>
        <p className="hint">No iPhone instalado na Tela de Início, o Face ID do aparelho protege a abertura. Face ID dentro do app só existe em app de loja.</p>
      </div>
      <div className="card">
        <h3>🔄 Atualização do app</h3>
        <p className="hint">Versão instalada: <strong>13/12/2026 — ícones 📻 ▶️ no topo + calculadora no Gasparzinho + minimizar do YouTube sensível + 🏋️ treinos com vídeo + 🏆 KR PERSONAL PRO (equilíbrio, joelho direito, Academy 20 trilhas) + 🐷 Projeção do Porquinho por anos + 💱 letreiro contínuo sem faixa preta + ▶️ vídeos dos treinos tocando dentro do app + 🌡️ barra do limite anual do autônomo (🥶 frio · 🥵 perto · 🔥 99%, regras da reforma e notícias online) + 📍 local, dia e hora automáticos em cada lançamento + 👻 Gasparzinho arrumado (tamanho centralizado, calculadora menor e 🎙️ falar despesa por áudio) + 📅 campos da empresa cabendo na tela + ☀️ Meu Dia (tarefas, meditar, foco, semente de luz e água) + barra inferior com mais opções + capa FinanceKR PRO premium + 🌴 tema GTA Neon + 💚 tema Vida Fitness &amp; Academy Plus + 🌡️ barra do limite anual em destaque na tela inicial (regras e notícias online em 1 toque) + 🖼️ imagem da página inicial muda conforme o tema (GTA VI, God of War, Cadillac, Street Fighter, Super Mario, Tio Patinhas, Hitman e demais) + ❤️ Saúde organizada por categorias (esforço/recuperação/sono em anéis, 💧 hidratação com copo e meta, 🥗 alimentação, 🧬 biomarcadores) + 🖼️ capas com as artes reais que você enviou (GTA VI, God of War, Street Fighter, Vida Fitness, Miami, Tio Patinhas, Patrimônio, Galaxy) + 🎓 cursos completos no app (🤖 Claude Master 4 semanas e 📈 Analista de Dados: Word, Excel, Sheets, SQL, Tableau, Power BI e Python, com aulas, tarefas, vídeo, podcast, audiobook e ebook) + 💎 tema Galaxy Elite Health &amp; Personal AI (financeiro, hidratação com garrafa, anéis de saúde, treino e biomarcadores) + 💼 Carteira KR corrigida (carteira física e cada banco digital com subtotais, resumo total no topo e 📥 importação privada de saldos só neste aparelho, sem valores no código público) + 🧹 Carteira KR com botão Zerar minha carteira (confirmação, baixa backup antes se quiser e já abre a edição em R$ 0,00) e saldos salvando de verdade neste aparelho (automático ao sair de cada campo, gravação imediata conferida, continua lá ao fechar e abrir o app) + 🏢 Apartamento com valor do imóvel, 🌐 INCC (FGV) e TR online do Banco Central ao abrir a tela e 📊 fluxo da construtora com cenários de INCC 5,5% / 6,77% / 8% ao ano (dados do contrato por importação privada, só neste aparelho) + 📉 amortização do apartamento mostrando quantas parcelas caem dos 420 meses, novo prazo e economia de juros, usando a taxa do contrato sem precisar preencher + 🎯 simulação Quitar em quantos anos no Apartamento (padrão 15 anos: prestação necessária, total pago com juros, total do apartamento com a entrada declarada e economia comparando com os 420 meses, anos editável) + 🎯 Simulação Caixa em card próprio no Apartamento (valor real do financiamento Caixa editável, quitar em X anos ou X meses sincronizados com botões 5–35 anos, prestação, quanto paga no total, juros, tarifa+seguros e tabela de cenários)</strong>. Se algo parecer antigo, toca aqui: limpa o cache e busca a versão mais nova (seus dados ficam salvos).</p>
        <button className="primary" onClick={async () => {
          try {
            if ('caches' in window) { const keys = await caches.keys(); await Promise.all(keys.map((k) => caches.delete(k))) }
            const reg = await navigator.serviceWorker?.getRegistration()
            await reg?.update()
          } catch { /* segue para recarregar */ }
          window.location.reload()
        }}>🔄 Atualizar agora</button>
      </div>
      <p className="hint center">FINANCEKR PRO · Galaxy OS 2027–2030 · Fase 1 + 20 Melhorias 👻</p>
    </section>
  )
}


/** Calculadora bonita dentro do Gasparzinho: histórico salvo automático ao
 *  tocar no = e lembrete de conta a partir do resultado. */
function GasparCalculator({ data, setData, extras, setExtras, sound, notify }: {
  data: AppData; setData: (d: AppData) => void; extras: Extras; setExtras: (e: Extras) => void
  sound: boolean; notify: (m: string) => void
}) {
  const [expr, setExpr] = useState('')
  const [remindName, setRemindName] = useState('')
  const [remindDate, setRemindDate] = useState(todayISO())
  const history = extras.calcHistory || []
  const evaluate = (e: string): number | null => {
    try {
      const clean = e.replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/[^0-9+\-*/.() ]/g, '')
      if (!clean.trim() || /[+\-*/.(]$/.test(clean.trim())) return null
      const v = Function('"use strict"; return (' + clean + ')')() as number
      return Number.isFinite(v) ? Math.round(v * 100) / 100 : null
    } catch { return null }
  }
  const result = evaluate(expr)
  const equals = () => {
    if (result === null) { notify('🧮 Monta a conta primeiro, ex.: 320 + 450'); return }
    const entry = { id: uid(), expr: expr.trim(), result, at: new Date().toISOString() }
    // Salva automático no histórico (sem duplicar a mesma conta seguida)
    if (history[0]?.expr !== entry.expr || history[0]?.result !== entry.result) {
      setExtras({ ...extras, calcHistory: [entry, ...history].slice(0, 30) })
    }
    setExpr(String(result).replace('.', ','))
    if (sound) playSound('moedas')
    notify(`🧮 ${entry.expr} = ${brl(Math.round(result * 100))} · salvo no histórico`)
  }
  const remind = () => {
    if (result === null || result <= 0) { notify('🧮 Faz a conta primeiro para criar o lembrete'); return }
    const cents = Math.round(result * 100)
    const tx: Tx = {
      id: uid(), type: 'despesa', description: remindName.trim() || 'Conta da calculadora',
      category: 'Contas', amountCents: cents, date: remindDate || todayISO(),
      dueDate: remindDate || todayISO(), paid: false, createdAt: new Date().toISOString(),
    }
    setData({ ...data, txs: [tx, ...data.txs] })
    if (sound) playSound('sininho')
    notify(`🔔 Lembrete criado: ${tx.description} · ${brl(cents)} · vence ${(tx.dueDate || tx.date).split('-').reverse().join('/')}`)
    setRemindName('')
  }
  const keys = ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', ',', '⌫', '=']
  const press = (k: string) => {
    if (k === 'C') setExpr('')
    else if (k === '⌫') setExpr(expr.slice(0, -1))
    else if (k === '=') equals()
    else setExpr(expr + k)
  }
  return (
    <div className="gaspar-calc">
      <strong>🧮 Calculadora do Gasparzinho</strong>
      <div className="calc-display" aria-live="polite">
        <span>{expr || '0'}</span>
        <b>{result !== null ? brl(Math.round(result * 100)) : '—'}</b>
      </div>
      <div className="calc-keys">
        {keys.map((k) => (
          <button key={k} className={k === '=' ? 'calc-eq' : '÷×-+'.includes(k) ? 'calc-op' : ''} onClick={() => press(k)} aria-label={`Tecla ${k}`}>{k}</button>
        ))}
      </div>
      <div className="calc-remind">
        <input value={remindName} onChange={(e) => setRemindName(e.target.value)} placeholder="Nome da conta (ex.: Enel)" aria-label="Nome da conta do lembrete" />
        <input type="date" value={remindDate} onChange={(e) => setRemindDate(e.target.value)} aria-label="Data de vencimento do lembrete" />
        <button className="primary" onClick={remind}>🔔 Criar lembrete de conta</button>
      </div>
      {history.length > 0 && (
        <div className="calc-history">
          <div className="txrow"><small>🕘 Histórico salvo automático</small>
            <button onClick={() => setExtras({ ...extras, calcHistory: [] })}>Limpar</button></div>
          {history.slice(0, 8).map((h) => (
            <button key={h.id} className="calc-hist-item" onClick={() => setExpr(String(h.result).replace('.', ','))}>
              <span>{h.expr}</span><b>{brl(Math.round(h.result * 100))}</b>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Gasparzinho({ data, setData, extras, setExtras, sound, notify, close, go, size, setSize }: {
  data: AppData; setData: (d: AppData) => void; extras: Extras; setExtras: (e: Extras) => void; sound: boolean
  notify: (m: string) => void; close: () => void; go: (t: Tab) => void
  size: 'pequeno' | 'medio' | 'grande'; setSize: (s: 'pequeno' | 'medio' | 'grande') => void
}) {
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false)
  const month = monthKey(todayISO())
  const score = krScore(data, extras, month).score
  const salary = salaryMode(data, extras)
  const launch = () => {
    const m = text.replace(',', '.').match(/(\d+(?:\.\d{1,2})?)/)
    if (!m) { notify('👻 Me fala assim: "gastei 23,50 no Uber"'); return }
    const cents = Math.round(parseFloat(m[1]) * 100)
    const isIncome = /recebi|ganhei|sal[aá]rio|pix recebido/i.test(text)
    const desc = text.replace(/@?financekrpro/i, '').replace(/gastei|recebi|ganhei/i, '').replace(m[0], '').replace(/^\s*(no|na|em|de|do|da)\s+/i, '').trim() || (isIncome ? 'Receita' : 'Gasto')
    const category = /uber|99|ônibus|onibus|transporte/i.test(text) ? 'Transporte' : /gasolina|moto/i.test(text) ? 'Moto' : /mercado/i.test(text) ? 'Mercado' : isIncome ? 'Salário' : 'Outros'
    const tx: Tx = { id: uid(), type: isIncome ? 'receita' : 'despesa', description: desc, category, amountCents: cents, date: todayISO(), paid: true, createdAt: new Date().toISOString() }
    setData({ ...data, txs: [tx, ...data.txs] })
    if (sound) playMoneySound()
    setText(''); notify(`👻 ${isIncome ? 'Receita' : 'Gasto'} de ${brl(cents)} (${category}) salvo!`)
  }
  // Áudio/voz no Gasparzinho: fala a despesa, o texto cai no lançamento
  // rápido para conferir e tocar em Salvar (nada salva sem ele ver).
  const falarDespesa = () => {
    type Rec = { lang: string; interimResults: boolean; onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void; onerror: () => void; onend: () => void; start: () => void }
    const Ctor = ((window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition
      || (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition) as (new () => Rec) | undefined
    if (!Ctor) { notify('🎙️ Voz direta não liberada neste aparelho — toca no campo e usa o microfone do teclado do iPhone.'); return }
    try {
      const rec = new Ctor(); rec.lang = 'pt-BR'; rec.interimResults = false
      rec.onresult = (e) => {
        const t = e.results[0][0].transcript.trim()
        setText(t); setListening(false)
        notify(`🎙️ Ouvi: “${t}” — confere e toca em Salvar 👻`)
      }
      rec.onerror = () => { setListening(false); notify('🎙️ Não ouvi direito — tenta de novo ou usa o microfone do teclado.') }
      rec.onend = () => setListening(false)
      setListening(true); rec.start()
      notify('🎙️ Ouvindo… fala assim: gastei 50 com gasolina')
    } catch { setListening(false); notify('🎙️ Não consegui abrir o microfone — usa o microfone do teclado do iPhone.') }
  }
  return (
    <div className="gaspar-panel card">
      <div className="txrow"><strong>👻 Gasparzinho IA</strong><button onClick={close}>Fechar</button></div>
      <div className="gaspar-size" role="group" aria-label="Tamanho do Gasparzinho flutuante">
        <small>👻 Tamanho flutuante:</small>
        {([['pequeno','Pequeno'],['medio','Médio'],['grande','Grande']] as const).map(([v,label]) => (
          <button key={v} className={size === v ? 'primary' : ''} aria-pressed={size === v} onClick={() => setSize(v)}>{label}</button>
        ))}
      </div>
      <p className="hint">KR Score <b>{score}/1000</b> · pode gastar <b>{brl(salary.perDayCents)}/dia</b> até o salário.</p>
      <label>Lançamento rápido<input value={text} onChange={(e) => setText(e.target.value)} placeholder="@KR gasolina 40  ·  @KR vale almoço 35  ·  @FinanceKRPRO gastei 23,50 no Uber" /></label>
      <div className="row gaspar-actions">
        <button className={listening ? 'primary gaspar-voice listening' : 'gaspar-voice'} onClick={falarDespesa} aria-pressed={listening} aria-label="Registrar despesa por áudio, falando">
          {listening ? '🔴 Ouvindo… fala a despesa' : '🎙️ Falar despesa (áudio)'}
        </button>
        <button className="primary" onClick={launch}>Salvar 🔊</button>
        <button onClick={() => { go('melhorias'); close() }}>✨ 20 Melhorias</button></div>
      <GasparCalculator data={data} setData={setData} extras={extras} setExtras={setExtras} sound={sound} notify={notify} />
    </div>
  )
}
