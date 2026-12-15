/** 👑 Área Adm + 🔄 Atualizador automático + 🌴 Miami Neon PRO MAX.
 * Interface inspirada na imagem enviada, com arte ORIGINAL desenhada em SVG
 * (nada de print): céu neon, sol, palmeiras, skyline e mar. Valores reais. */
import { useMemo, useRef, useState } from 'react'
import { brl, categoryTotals, monthKey, monthTotals, parseMoney, reserveTotal, todayISO, totalBalance, uid, type AppData } from './lib'
import { balanceSeries, monthlyFlow, portfolioTotal, type MasterData } from './master'
import { WaveChart, FlowBars, DonutChart } from './Charts'
import { SOUND_PACKS, getSoundPrefs, playSound, setSoundPrefs, type SoundPack } from './sounds'
import {
  APP_TREE, APP_VERSION, APP_VERSION_LABEL, CHANGELOG, appStats, daysSince,
  forecastBalance, improvementSuggestions, parseNfce, recurringTxs, txsToCsv, type AdmCard,
} from './atualizador'

type Go = (t: never) => void
interface Props {
  data: AppData; setData: (d: AppData) => void
  master: MasterData; setMaster: (m: MasterData) => void
  settings: { generalTheme?: string; hideValues?: boolean }
  setSettings: (s: never) => void
  go: Go; notify: (m: string) => void
  onExportBackup: () => void; onImportBackup: (f: File) => void
}

/** Arte original Miami neon (SVG desenhado, não é print). */
export function MiamiScene({ compact = false }: { compact?: boolean }) {
  return (
    <svg viewBox="0 0 800 300" className={compact ? 'miami-scene compact' : 'miami-scene'} role="img" aria-label="Miami neon ao pôr do sol, arte original">
      <defs>
        <linearGradient id="msky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b0533" /><stop offset="45%" stopColor="#6d0a5e" />
          <stop offset="75%" stopColor="#ff2e9a" /><stop offset="100%" stopColor="#ff7a18" />
        </linearGradient>
        <linearGradient id="msea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#00e5ff" stopOpacity=".8" /><stop offset="100%" stopColor="#12042e" />
        </linearGradient>
      </defs>
      <rect width="800" height="210" fill="url(#msky)" />
      <circle cx="400" cy="185" r="62" fill="#ffd166" opacity=".95" />
      <circle cx="400" cy="185" r="78" fill="none" stroke="#ff2e9a" strokeWidth="3" opacity=".7" />
      {[40, 110, 180, 560, 630, 705].map((x, i) => (
        <g key={x} fill="#12042e">
          <rect x={x} y={120 - (i % 3) * 28} width="46" height={95 + (i % 3) * 28} rx="4" />
          {[0, 1, 2, 3].map((r) => [0, 1].map((c) => (
            <rect key={`${r}-${c}`} x={x + 8 + c * 20} y={132 - (i % 3) * 28 + r * 20} width="9" height="11" fill={r % 2 ? '#00e5ff' : '#ffd166'} opacity=".9" />
          )))}
        </g>
      ))}
      {[90, 250, 520, 690].map((x, i) => (
        <g key={x} stroke="#0a0218" strokeWidth="7" fill="none" strokeLinecap="round">
          <path d={`M ${x} 215 Q ${x + (i % 2 ? 14 : -14)} 150 ${x + (i % 2 ? 26 : -26)} 105`} />
          {[-46, -24, 0, 24, 46].map((dx) => (
            <path key={dx} d={`M ${x + (i % 2 ? 26 : -26)} 105 Q ${x + (i % 2 ? 26 : -26) + dx} ${78 - Math.abs(dx) / 3} ${x + (i % 2 ? 26 : -26) + dx * 1.7} 112`} strokeWidth="5" />
          ))}
        </g>
      ))}
      <rect y="212" width="800" height="88" fill="url(#msea)" />
      {[230, 248, 268].map((y, i) => <line key={y} x1={60 + i * 90} x2={740 - i * 90} y1={y} y2={y} stroke="#ff2e9a" strokeWidth="2" opacity=".55" />)}
      <text x="400" y="52" textAnchor="middle" fontSize="30" fontWeight="800" fill="#fff" style={{ letterSpacing: 4 }}>MIAMI NEON</text>
    </svg>
  )
}

const greeting = () => { const h = new Date().getHours(); return h < 6 ? 'Boa madrugada' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite' }

/** 🌴 Tela inicial Miami Neon completa, estilo a imagem, valores reais. */
export function MiamiHome({ data, master, go, notify }: { data: AppData; master: MasterData; go: Go; notify: (m: string) => void }) {
  const month = monthKey(todayISO())
  const totals = useMemo(() => monthTotals(data.txs, month), [data.txs, month])
  const saldo = totalBalance(data.accounts)
  const gastaPct = totals.receitas > 0 ? Math.min(100, Math.round((totals.despesas / totals.receitas) * 100)) : 0
  const proximas = data.txs.filter((t) => !t.paid && t.type === 'despesa').sort((a, b) => (a.dueDate || a.date).localeCompare(b.dueDate || b.date)).slice(0, 3)
  const obra = master.financing.obraProgressoPct || 0
  const peso = [...(master.saude.biomarkers || [])].filter((b) => b.kind === 'peso').sort((a, b) => b.date.localeCompare(a.date))[0]
  const meta = reserveTotal(data.pots)
  const adm = master.adm
  const tiles: [string, string, string, string][] = [
    ['🏍️', 'Delivery', 'entregas e moto', 'master'], ['📈', 'Investimentos', brl(portfolioTotal(master.assets)), 'master'],
    ['🎯', 'Metas', `${brl(meta)} / R$ 10 mil`, 'caixinhas'], ['🏋️', 'Academia', 'treinos e saúde', 'master'],
    ['📍', 'GPS Online', 'trajeto e KM', 'master'], ['👻', 'Gasparzinho IA', 'assistente inteligente', 'master'],
    ['🧹', 'Diarista KR', 'limpeza e organização', 'diarista'], ['🆓', 'Freelancer', 'serviços e valores', 'freelancer'],
    ['🧰', 'Ferramentas KR', '59 ferramentas', 'ferramentas'], ['👑', 'Área Adm', 'atualizador e gráficos', 'adm'],
  ]
  return (
    <section className="miami-home">
      <div className="miami-hero">
        <MiamiScene />
        <div className="miami-hero-top">
          {adm.adminPhoto ? <img className="adm-avatar" src={adm.adminPhoto} alt={`Foto de ${adm.adminName}`} /> : <span className="adm-avatar fallback">👑</span>}
          <div><h2>{greeting()}, {adm.adminName}! 👑</h2><p>De moeda em moeda, construindo patrimônio.</p></div>
          <span className="miami-chip">São Paulo<br /><small>{new Date().toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })}</small></span>
        </div>
      </div>
      <div className="miami-grid">
        <div className="card miami-saldo"><small>Saldo Geral 👁️</small><h2>{brl(saldo)}</h2>
          <p className={totals.saldoMes >= 0 ? 'green' : 'red'}>{totals.saldoMes >= 0 ? '▲' : '▼'} {brl(totals.saldoMes)} no mês</p>
          <div className="row"><button className="primary" onClick={() => go('lancar' as never)}>➕ Lançar</button>
            <button onClick={() => go('adm' as never)}>🔄 Atualizador</button></div></div>
        <div className="card"><small>🟢 Receitas</small><strong className="green big-num">{brl(totals.receitas)}</strong></div>
        <div className="card"><small>🔴 Despesas</small><strong className="red big-num">{brl(totals.despesas)}</strong>
          <small>falta pagar {brl(totals.aPagar)}</small></div>
        <div className="card miami-ring-card"><small>Receita Gasta</small>
          <div className="miami-ring" style={{ background: `conic-gradient(#ff2e9a ${gastaPct * 3.6}deg, #00e5ff 0deg)` }}><span>{gastaPct}%</span></div></div>
      </div>
      <div className="miami-tiles">
        {tiles.map(([icon, label, sub, t]) => (
          <button key={label} className="miami-tile" onClick={() => go(t as never)}><span>{icon}</span><strong>{label}</strong><small>{sub}</small></button>
        ))}
      </div>
      <div className="card"><FlowBars rows={monthlyFlow(data)} /></div>
      <div className="miami-grid">
        <div className="card"><h3>🗓️ Próximas Contas</h3>
          {proximas.length === 0 ? <p className="empty">Nenhuma conta pendente. 🎉</p>
            : proximas.map((t) => <p key={t.id} className="txrow"><span>{t.description}<br /><small>vence {(t.dueDate || t.date).split('-').reverse().join('/')}</small></span><b>{brl(t.amountCents)}</b></p>)}
          <button onClick={() => go('despesas' as never)}>Ver todas</button></div>
        <div className="card"><h3>🏢 Meu Apartamento</h3><p>{master.financing.empreendimento}</p>
          <div className="bar"><span style={{ width: `${Math.min(100, obra)}%` }} /></div>
          <p>Obra: <b>{obra.toLocaleString('pt-BR')}%</b></p>
          <button onClick={() => go('master' as never)}>Abrir apartamento</button></div>
        <div className="card"><h3>❤️ Saúde &amp; Fitness</h3>
          <p>{peso ? `Peso atual: ${peso.value} kg` : 'Registre seu peso em Saúde para aparecer aqui.'}</p>
          <button onClick={() => go('master' as never)}>Abrir saúde</button></div>
        <div className="card"><h3>🎯 Meta Principal 2027</h3>
          <div className="bar"><span style={{ width: `${Math.min(100, meta / 10000)}%` }} /></div>
          <p>{brl(meta)} de R$ 10.000 ({Math.min(100, Math.round(meta / 10000))}%)</p>
          <button onClick={() => go('caixinhas' as never)}>Caixinhas</button></div>
      </div>
      <p className="hint center">🌴 Miami Neon PRO MAX · arte original do app, valores reais dos seus lançamentos.</p>
      <button className="ghost-btn" onClick={() => notify('🌴 Você já está na interface Miami Neon!')}>🌴 Miami Neon ativa</button>
    </section>
  )
}

export default function Adm({ data, setData, master, setMaster, settings, setSettings, go, notify, onExportBackup, onImportBackup }: Props) {
  const adm = master.adm
  const setAdm = (patch: Partial<typeof adm>) => setMaster({ ...master, adm: { ...adm, ...patch } })
  const [checking, setChecking] = useState(false)
  const [status, setStatus] = useState('')
  const [pack, setPack] = useState<SoundPack>(getSoundPrefs().pack)
  const [card, setCard] = useState({ name: '', brand: '', limit: '', closing: '1', due: '10', used: '' })
  const [nfce, setNfce] = useState('')
  const [tagText, setTagText] = useState('')
  const photoRef = useRef<HTMLInputElement>(null)
  const stats = useMemo(() => {
    let bytes = 0
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k) bytes += (localStorage.getItem(k) || '').length * 2 } } catch { /* sem storage */ }
    return appStats(data, bytes)
  }, [data])
  const suggestions = improvementSuggestions(stats, adm, settings.generalTheme)
  const cats = useMemo(() => categoryTotals(data.txs, monthKey(todayISO())).slice(0, 6), [data.txs])
  const patrimonio = stats.saldoCents + stats.guardadoCents + portfolioTotal(master.assets)

  const checkUpdate = async (apply = false) => {
    setChecking(true); setStatus('🔎 Verificando versão nova…')
    try {
      const reg = await navigator.serviceWorker?.getRegistration()
      if (reg) await reg.update()
      const waiting = reg?.waiting
      setAdm({ lastCheck: new Date().toISOString() })
      if (waiting) {
        setStatus('✨ Tem versão nova pronta!')
        if (apply) { waiting.postMessage('SKIP_WAITING'); setStatus('🔄 Aplicando… o app vai reabrir atualizado. Seus dados ficam salvos.') }
      } else {
        setStatus(apply ? '✅ Você já está na versão mais nova. Recarregando pra garantir…' : '✅ Você já está na versão mais nova.')
        if (apply) setTimeout(() => window.location.reload(), 600)
      }
    } catch { setStatus('⚠️ Sem internet agora. A verificação automática tenta de novo quando voltar.') }
    setChecking(false)
  }
  const forceUpdate = async () => {
    setStatus('💾 Baixando backup antes de atualizar…')
    onExportBackup(); setAdm({ lastBackup: new Date().toISOString() })
    try {
      if ('caches' in window) { const keys = await caches.keys(); await Promise.all(keys.map((k) => caches.delete(k))) }
      const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update()
    } catch { /* segue pro reload */ }
    setStatus('🔄 Atualizando… seus dados ficam salvos no aparelho.')
    setTimeout(() => window.location.reload(), 800)
  }
  const onPhoto = (file: File) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas'); const s = 256
      c.width = s; c.height = s
      const ctx = c.getContext('2d'); if (!ctx) return
      const side = Math.min(img.width, img.height)
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, s, s)
      setAdm({ adminPhoto: c.toDataURL('image/jpeg', 0.85) })
      notify('👑 Foto do Adm salva! Ela aparece na tela Miami e no menu.')
      URL.revokeObjectURL(img.src)
    }
    img.src = URL.createObjectURL(file)
  }
  const applySuggestion = (action: string, id: string) => {
    setAdm({ applied: [...adm.applied, id] })
    if (action === 'miami') { setSettings({ ...settings, generalTheme: 'gt-miami-pro-max' } as never); go('painel' as never); notify('🌴 Interface Miami Neon ativada!') }
    else if (action === 'backup') { onExportBackup(); setAdm({ lastBackup: new Date().toISOString(), applied: [...adm.applied, id] }) }
    else if (action === 'foto') photoRef.current?.click()
    else if (action === 'sons') document.getElementById('adm-sons')?.scrollIntoView({ behavior: 'smooth' })
    else if (action === 'graficos') document.getElementById('adm-graficos')?.scrollIntoView({ behavior: 'smooth' })
    else go(action as never)
  }
  const addCard = () => {
    if (!card.name.trim()) { notify('Escreve o nome do cartão.'); return }
    const novo: AdmCard = { id: uid(), name: card.name.trim(), brand: card.brand.trim() || '—', limitCents: parseMoney(card.limit), closingDay: Number(card.closing) || 1, dueDay: Number(card.due) || 10, usedCents: parseMoney(card.used) }
    setAdm({ cards: [...adm.cards, novo] }); setCard({ name: '', brand: '', limit: '', closing: '1', due: '10', used: '' })
    notify('💳 Cartão cadastrado na Adm.')
  }
  const downloadCsv = () => {
    const blob = new Blob(['\ufeff' + txsToCsv(data.txs)], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
    a.download = `financekr-lancamentos-${todayISO()}.csv`; a.click(); URL.revokeObjectURL(a.href)
    notify('📄 Planilha CSV baixada (abre no Excel/Sheets).')
  }
  const launchNfce = () => {
    const parsed = parseNfce(nfce)
    if (!parsed) { notify('⚠️ Não achei a chave de 44 dígitos nesse QR. Cola o conteúdo completo.'); return }
    setData({ ...data, txs: [{ id: uid(), type: 'despesa', description: `Nota fiscal NFC-e …${parsed.chave.slice(-6)}`, category: 'Alimentação', amountCents: parsed.valorCents, date: todayISO(), paid: true, createdAt: new Date().toISOString(), tags: ['nfce'] }, ...data.txs] })
    setNfce(''); notify(parsed.valorCents ? `🧾 Nota lançada: ${brl(parsed.valorCents)}` : '🧾 Nota lançada sem valor — edita em Minhas Despesas.')
  }
  const applyTag = () => {
    const tag = tagText.trim().toLowerCase().replace(/\s+/g, '-')
    if (!tag || !data.txs.length) { notify('Escreve a tag primeiro.'); return }
    const last = data.txs[0]
    setData({ ...data, txs: data.txs.map((t) => t.id === last.id ? { ...t, tags: [...new Set([...(t.tags || []), tag])] } : t) })
    setTagText(''); notify(`🏷️ Tag "${tag}" no lançamento "${last.description}".`)
  }
  const makeRecurring = () => {
    const base = data.txs.find((t) => t.type === 'despesa' && !t.paid) || data.txs[0]
    if (!base) { notify('Lança uma despesa primeiro.'); return }
    const novos = recurringTxs(base, 11, data.txs)
    if (!novos.length) { notify('Essa recorrência já existe pros próximos meses.'); return }
    setData({ ...data, txs: [...novos, ...data.txs] })
    notify(`🔁 ${novos.length} meses de "${base.description}" criados sem duplicar.`)
  }

  return (
    <section className="adm">
      <div className="card adm-head">
        <MiamiScene compact />
        <div className="adm-profile">
          <button className="adm-avatar-btn" onClick={() => photoRef.current?.click()} aria-label="Colocar foto do Adm">
            {adm.adminPhoto ? <img className="adm-avatar big" src={adm.adminPhoto} alt={`Foto de ${adm.adminName}`} /> : <span className="adm-avatar big fallback">👑</span>}
            <small>📷 trocar foto</small>
          </button>
          <div>
            <h2>👑 Área Adm</h2>
            <label>Nome do Adm<input value={adm.adminName} onChange={(e) => setAdm({ adminName: e.target.value })} /></label>
            <p className="hint">Versão {APP_VERSION_LABEL} · {APP_VERSION}</p>
          </div>
        </div>
        <input ref={photoRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onPhoto(f); e.target.value = '' }} />
        <div className="row">
          <button className="primary" onClick={() => { setSettings({ ...settings, generalTheme: 'gt-miami-pro-max' } as never); go('painel' as never) }}>🌴 Abrir interface Miami Neon</button>
          <button onClick={() => go('ajustes' as never)}>🎨 Temas</button>
        </div>
      </div>

      <div className="card">
        <h3>🔄 Atualizador automático</h3>
        <p>Verifica versão nova ao abrir, ao voltar pro app e a cada 30 min. Antes de aplicar, baixa backup. Seus dados nunca são apagados na atualização.</p>
        <label className="check"><input type="checkbox" checked={adm.autoUpdate} onChange={(e) => setAdm({ autoUpdate: e.target.checked })} /> Atualização automática ligada</label>
        <label className="check"><input type="checkbox" checked={adm.autoBackup} onChange={(e) => setAdm({ autoBackup: e.target.checked })} /> Backup automático semanal no aparelho</label>
        <p className="hint">Última verificação: {adm.lastCheck ? new Date(adm.lastCheck).toLocaleString('pt-BR') : 'ainda não'} · Último backup baixado: {adm.lastBackup ? new Date(adm.lastBackup).toLocaleString('pt-BR') : 'ainda não'}</p>
        <div className="row">
          <button className="primary" disabled={checking} onClick={() => void checkUpdate(false)}>🔎 Verificar agora</button>
          <button disabled={checking} onClick={() => void checkUpdate(true)}>✨ Aplicar atualização</button>
          <button onClick={() => void forceUpdate()}>💾 Backup + atualizar</button>
        </div>
        {status && <p className="adm-status">{status}</p>}
        <details><summary>📜 O que mudou nas versões</summary>
          {CHANGELOG.map((c) => <div key={c.version}><strong>{c.version}</strong><ul>{c.items.map((i) => <li key={i}>{i}</li>)}</ul></div>)}
        </details>
      </div>

      <div className="card">
        <h3>💡 Melhorias sugeridas com base no seu app</h3>
        {suggestions.length === 0 ? <p className="empty">Tudo em dia por aqui. 👑</p>
          : suggestions.map((s) => (
            <div key={s.id} className="txrow"><span>{s.icon} <strong>{s.title}</strong><br /><small>{s.desc}</small></span>
              <button className="primary" onClick={() => applySuggestion(s.action, s.id)}>Aplicar</button></div>
          ))}
      </div>

      <div className="card" id="adm-graficos">
        <h3>📊 Gráficos</h3>
        <FlowBars rows={monthlyFlow(data)} />
        <DonutChart title="🍩 Gastos por categoria (mês)" items={cats.map((c) => ({ label: c.category, cents: c.cents }))} />
        <WaveChart title="🌊 Evolução do fluxo (6 meses)" points={balanceSeries(data)} />
        <WaveChart title="🔮 Previsão de saldo (média dos últimos 3 meses)" points={forecastBalance(data)} />
        <p>💎 Patrimônio estimado: <b>{brl(patrimonio)}</b> <small>(contas + caixinhas + investimentos cadastrados)</small></p>
      </div>

      <div className="card" id="adm-sons">
        <h3>🔊 Sons — escolha o pacote</h3>
        <p className="hint">Toque num pacote para ouvir e já deixar escolhido. Vale pra receita, Pix, meta e botões.</p>
        <div className="sound-packs">
          {SOUND_PACKS.map((p) => (
            <button key={p.id} className={pack === p.id ? 'sound-pack active' : 'sound-pack'}
              onClick={() => { setPack(p.id); setSoundPrefs({ pack: p.id, enabled: true }); playSound('pix-recebido', { force: true }); notify(`🔊 Pacote ${p.label} escolhido!`) }}>
              <strong>{p.label}</strong><small>{p.desc}</small>{pack === p.id && <span>✅ escolhido</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>🌳 Árvore estrutural do aplicativo</h3>
        {APP_TREE.map((n) => (
          <details key={n.title} className="tree-node">
            <summary>{n.icon} {n.title} <span className={n.status === 'pronto' ? 'badge ok' : 'badge warn'}>{n.status === 'pronto' ? '✅ pronto' : '🟠 parcial'}</span><br /><small>{n.where}</small></summary>
            <ul>{n.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </details>
        ))}
      </div>

      <div className="card">
        <h3>💳 Meus cartões (limite, fechamento, vencimento)</h3>
        {adm.cards.length === 0 ? <p className="empty">Nenhum cartão cadastrado aqui ainda.</p>
          : adm.cards.map((c) => (
            <div key={c.id} className="txrow"><span><strong>{c.name}</strong> · {c.brand}<br />
              <small>fecha dia {c.closingDay} · vence dia {c.dueDay} · usado {brl(c.usedCents)} de {brl(c.limitCents)} · disponível {brl(Math.max(0, c.limitCents - c.usedCents))}</small>
              <span className="bar small"><span style={{ width: `${c.limitCents ? Math.min(100, (c.usedCents / c.limitCents) * 100) : 0}%` }} /></span></span>
              <button onClick={() => setAdm({ cards: adm.cards.filter((x) => x.id !== c.id) })}>Excluir</button></div>
          ))}
        <div className="grid2">
          <label>Nome<input value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} placeholder="Ex.: Caixa Visa" /></label>
          <label>Bandeira<input value={card.brand} onChange={(e) => setCard({ ...card, brand: e.target.value })} placeholder="Visa, Master…" /></label>
          <label>Limite total (R$)<input inputMode="decimal" value={card.limit} onChange={(e) => setCard({ ...card, limit: e.target.value })} /></label>
          <label>Usado (R$)<input inputMode="decimal" value={card.used} onChange={(e) => setCard({ ...card, used: e.target.value })} /></label>
          <label>Dia do fechamento<input inputMode="numeric" value={card.closing} onChange={(e) => setCard({ ...card, closing: e.target.value })} /></label>
          <label>Dia do vencimento<input inputMode="numeric" value={card.due} onChange={(e) => setCard({ ...card, due: e.target.value })} /></label>
        </div>
        <button className="primary" onClick={addCard}>➕ Cadastrar cartão</button>
      </div>

      <div className="card">
        <h3>🧾 Nota fiscal (QR NFC-e) · 🔁 Recorrência · 🏷️ Tags</h3>
        <label>Cola o conteúdo do QR Code da nota<textarea value={nfce} onChange={(e) => setNfce(e.target.value)} placeholder="https://…?p=3526… (chave de 44 dígitos)" rows={2} /></label>
        <div className="row"><button className="primary" onClick={launchNfce}>🧾 Lançar nota</button>
          <button onClick={makeRecurring}>🔁 Repetir última despesa por 11 meses</button></div>
        <div className="row"><input value={tagText} onChange={(e) => setTagText(e.target.value)} placeholder="Tag pro último lançamento (ex.: trabalho)" />
          <button onClick={applyTag}>🏷️ Aplicar tag</button></div>
      </div>

      <div className="card">
        <h3>🗄️ Dados &amp; Backup</h3>
        <div className="grid2">
          <div><small>Lançamentos</small><strong>{stats.txs}</strong></div>
          <div><small>Contas / caixinhas</small><strong>{stats.accounts} / {stats.pots}</strong></div>
          <div><small>Pendentes / vencidas</small><strong>{stats.pending} / {stats.overdue}</strong></div>
          <div><small>Espaço no aparelho</small><strong>{(stats.storageBytes / 1024).toFixed(0)} KB</strong></div>
        </div>
        <p className="hint">{daysSince(adm.lastBackup) === Infinity ? 'Você ainda não baixou backup por aqui.' : `Último backup há ${daysSince(adm.lastBackup)} dia(s).`}</p>
        <div className="row">
          <button className="primary" onClick={() => { onExportBackup(); setAdm({ lastBackup: new Date().toISOString() }) }}>💾 Baixar backup JSON</button>
          <button onClick={downloadCsv}>📄 Exportar planilha CSV</button>
          <label className="file-btn">📥 Restaurar backup<input type="file" accept="application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onImportBackup(f); e.target.value = '' }} /></label>
        </div>
      </div>
    </section>
  )
}
