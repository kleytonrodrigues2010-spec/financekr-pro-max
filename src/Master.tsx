import { MELHORIAS_10, YoutubeSpotify, openVideoLite } from './Media'
import { FACHADA_IMG, LOGO_IMG } from './images'
import { useEffect, useMemo, useRef, useState } from 'react'
import { applyTxToAccounts, brl, parseMoney, playMoneySound, playSound, todayISO, totalBalance, uid, type AppData, type Tx } from './lib'
import {
  CONDO_TYPES, COURSES, COURSE_CATEGORIES, EVOLUTION_ROADMAP, EVOLUTION_VERSIONS, FAMILY_RELATIONS, KM_BANDS,
  LIBRARY_LINKS, NEW_IDEAS, NOTE_COLORS, NOTE_EMOJIS, SHOPPING_EXAMPLE, assetValue, balanceSeries, deliveryProfit, dueNotes, noteStatus, shoppingExampleByCategory,
  dividendsTotal, marketByStore, marketTotal, monthlyFlow, portfolioTotal,
  ultragazByDiscountMonth, ultragazPendingCents, addValeDedup, diariasSummary, isSundayISO, diariasCalendar,
  type Asset, type FamilyMember, type MarketItem, type MasterData, type Note, type Rec, type Ultragaz,
} from './master'
import { DonutChart, FlowBars, WaveChart } from './Charts'
import { ConsorcioCard, Financiamento } from './Financiamento'
import Entregas from './Entregas'
import { ACHADINHOS_LINKS } from './achadinhos'
import { VIDEO_LITE_APP_STORE_URL } from './videolite'
import Treinos from './Treinos'
import SaudeCategorias from './Saude'
import Scanner from './Scanner'
import { CURSOS_COMPLETOS, ebookCurso, roteiroAudio, totalAulas, type CursoCompleto } from './cursos'
import AcademiaIa from './AcademiaIa'

type Section = 'hub' | 'apartamento' | 'mercado' | 'investimentos' | 'empresa' | 'saude' | 'academy' | 'fiscal' | 'agenda' | 'ideias' | 'graficos' | 'familia' | 'evolution' | 'mei' | 'exportacao' | 'enxoval' | 'ofertas' | 'educacao' | 'scanner' | 'notas'
const SECTIONS: [Section, string, string][] = [
  ['apartamento', '🏢', 'Apartamento + Condomínio'], ['mercado', '🛒', 'Mercado'],
  ['investimentos', '📈', 'Investimentos'], ['empresa', '🏍️', 'Empresa · Delivery · Achadinhos'],
  ['saude', '❤️', 'Saúde, Fitness e Academia'], ['academy', '🎓', 'KR Academy + Biblioteca'],
  ['fiscal', '🦁', 'Fiscal PRO'], ['agenda', '📅', 'Organização e Agenda'],
  ['familia', '🌳', 'Família e Árvore Genealógica'], ['evolution', '🚀', 'Evolution 2027–2030'],
  ['graficos', '🌊', 'Gráficos de Banco e Saldo'], ['ideias', '💡', '10 Ideias Novas'],
  ['mei', '🦁', 'Painel MEI + Achadinhos'], ['exportacao', '💾', 'Central Exportação e Backup'],
  ['enxoval', '🛋️', 'Vitrine Enxoval Achadinhos'], ['ofertas', '🔗', 'Gerador Ofertas e Links IA'],
  ['educacao', '🎧', 'Educação Hub e Audiolivros'], ['scanner', '👻', 'Gasparzinho Voz e Comprovante'],
  ['notas', '📌', 'Notas Coloridas e Lembretes 🔔'],
]

export default function Master({ data, setData, master, setMaster, sound, notify }: {
  data: AppData; setData: (d: AppData) => void; master: MasterData; setMaster: (m: MasterData) => void
  sound: boolean; notify: (m: string) => void
}) {
  const [section, setSection] = useState<Section>('hub')
  const set = (patch: Partial<MasterData>) => setMaster({ ...master, ...patch })
  const due = dueNotes(master.notes || [])
  const notifiedRef = useRef<Set<string>>(new Set())
  useEffect(() => {
    const check = () => {
      for (const n of dueNotes(master.notes || [])) {
        if (notifiedRef.current.has(n.id)) continue
        notifiedRef.current.add(n.id)
        if (sound) playSound('a-vencer')
        if (typeof Notification === 'undefined' || Notification.permission !== 'granted') continue
        try { new Notification(`${n.emoji} ${n.title}`, { body: 'Lembrete do FinanceKR: vai vencer ou já venceu.' }) } catch { /* sem push */ }
      }
    }
    check(); const t = setInterval(check, 60000); return () => clearInterval(t)
  }, [master.notes, sound])
  if (section !== 'hub') {
    return (
      <section>
        <button onClick={() => setSection('hub')}>← Departamentos MASTER</button>
        {section === 'apartamento' && <Apartamento data={data} setData={setData} master={master} set={set} notify={notify} />}
        {section === 'mercado' && <Mercado data={data} setData={setData} master={master} set={set} notify={notify} />}
        {section === 'investimentos' && <Investimentos master={master} set={set} notify={notify} />}
        {section === 'empresa' && <Empresa data={data} setData={setData} master={master} set={set} notify={notify} />}
        {section === 'saude' && <Saude master={master} set={set} notify={notify} />}
        {section === 'academy' && <Academy master={master} set={set} notify={notify} sound={sound} />}
        {section === 'fiscal' && <Fiscal master={master} set={set} notify={notify} />}
        {section === 'agenda' && <RecList title="📅 Organização e Agenda" hint="Contas, metas, treino, estudos, dividendos e compromissos. Valor opcional (0 = só lembrete)."
          items={master.agenda} onChange={(agenda) => set({ agenda })} notify={notify} amountLabel="Valor (R$, opcional)" />}
        {section === 'graficos' && <Graficos data={data} master={master} />}
        {section === 'familia' && <Familia master={master} set={set} notify={notify} />}
        {section === 'evolution' && <Evolution />}
        {section === 'mei' && <PainelMei master={master} set={set} notify={notify} />}
        {section === 'exportacao' && <Exportacao data={data} master={master} notify={notify} />}
        {section === 'enxoval' && <RecList title="🛋️ Vitrine Enxoval Achadinhos" hint="Itens do enxoval/reforma com preço e link de afiliado na observação. Valores das imagens são exemplos." items={master.achadinhos} onChange={(achadinhos) => set({ achadinhos })} notify={notify} />}
        {section === 'ofertas' && <GeradorOfertas notify={notify} />}
        {section === 'educacao' && <EducacaoHub />}
        {section === 'scanner' && <Scanner data={data} setData={setData} notify={notify} master={master} setMaster={setMaster} />}
        {section === 'notas' && <Notas master={master} set={set} notify={notify} sound={sound} />}
        {section === 'ideias' && <><YoutubeSpotify /><Ideias10 /><Ideias data={data} master={master} set={set} notify={notify} /></>}
      </section>
    )
  }
  return (
    <section>
      <div className="card hero"><small>💎 MASTER 2027–2030</small><h2>Departamentos</h2>
        <p>Tudo do seu documento que dá para usar aqui, com seus dados reais. O que depende de integração ou recuperação original fica marcado como pendente, nunca fingido.</p>
        <button onClick={() => setSection('notas')}>🔔 Lembretes{due.length ? ` — ${due.length} vai vencer/venceu!` : ' em dia'}</button></div>
      <AchadinhosLinks />
      <div className="card hero"><small>▶️ YouTube Video Lite — direto aqui dentro</small><h3>Pesquisar e tocar sem sair do app</h3>
        <p className="hint">Abre direto na pesquisa: digita a música, toca nela e ela toca embutida no FinanceKR. Minimizar continua tocando enquanto você usa o app (tela bloqueada pode pausar no iOS).</p>
        <button className="primary big" onClick={openVideoLite}>▶️ Abrir e pesquisar música</button>
        <p className="hint"><a href={VIDEO_LITE_APP_STORE_URL} target="_blank" rel="noreferrer">🍎 Instalar o app Video Lite na App Store (opcional)</a></p>
      </div>
      <div className="agents">
        {SECTIONS.map(([id, icon, label]) => (
          <button key={id} className="agent" onClick={() => setSection(id)}><span>{icon}</span><strong>{label}</strong></button>
        ))}
      </div>
      <div className="card"><WaveChart title="🌊 Saldo ondulado (fluxo acumulado)" points={balanceSeries(data)} /></div>
      <p className="hint">Pendentes honestos: Open Finance, GPS ao vivo, scanner OCR, WhatsApp automático, cotações ao vivo e dispositivos de saúde só com autorização e teste real. As 50 categorias e 25 cores originais ainda não foram recuperadas — não inventei.</p>
      {sound && <button onClick={() => playMoneySound()}>Testar som de moedas 🔊</button>}
    </section>
  )
}

function RecList({ title, hint, items, onChange, notify, amountLabel = 'Valor (R$)', statuses = ['pendente', 'pago', 'feito'] }: {
  title: string; hint: string; items: Rec[]; onChange: (r: Rec[]) => void; notify: (m: string) => void
  amountLabel?: string; statuses?: string[]
}) {
  const [t, setT] = useState(''); const [v, setV] = useState(''); const [date, setDate] = useState(todayISO()); const [extra, setExtra] = useState('')
  const total = items.reduce((s, i) => s + i.amountCents, 0)
  const add = () => {
    if (!t.trim()) { notify('Escreva o que é.'); return }
    onChange([{ id: uid(), title: t.trim(), amountCents: parseMoney(v), date, extra, status: statuses[0] }, ...items])
    setT(''); setV(''); setExtra(''); notify('✅ Salvo!')
  }
  return (
    <div className="card">
      <h3>{title}</h3><p className="hint">{hint}</p>
      <p>Total registrado: <b>{brl(total)}</b> · {items.length} item(ns)</p>
      {items.length === 0 && <p className="empty">Nada registrado ainda — começa vazio, sem inventar.</p>}
      {items.map((i) => (
        <div key={i.id} className="txrow recrow">
          <div className="txmain"><strong>{i.title}</strong><small>{i.date.split('-').reverse().join('/')}{i.extra ? ` · ${i.extra}` : ''} · {i.status}</small></div>
          <div className="txside"><b>{brl(i.amountCents)}</b>
            <div className="row small">
              <button onClick={() => onChange(items.map((x) => x.id === i.id ? { ...x, status: statuses[(statuses.indexOf(x.status) + 1) % statuses.length] } : x))}>Status</button>
              <button onClick={() => onChange(items.filter((x) => x.id !== i.id))}>Excluir</button>
            </div></div>
        </div>
      ))}
      <label>O que é?<input value={t} onChange={(e) => setT(e.target.value)} /></label>
      <div className="grid2">
        <label>{amountLabel}<input inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} placeholder="0,00" /></label>
        <label>Data<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      </div>
      <label>Observação<input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Opcional" /></label>
      <button className="primary big" onClick={add}>Salvar</button>
    </div>
  )
}

function Apartamento({ data, setData, master, set, notify }: { data: AppData; setData: (d: AppData) => void; master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void }) {
  const [kind, setKind] = useState(CONDO_TYPES[0]); const [desc, setDesc] = useState(''); const [value, setValue] = useState('')
  const [competence, setCompetence] = useState(todayISO().slice(0, 7)); const [dueDate, setDueDate] = useState(todayISO())
  const [bank, setBank] = useState(''); const [editingId, setEditingId] = useState<string | null>(null)
  const month = todayISO().slice(0, 7); const year = todayISO().slice(0, 4)
  const condoTotal = master.condo.reduce((s, i) => s + i.amountCents, 0)
  const monthTotal = master.condo.filter((i) => (i.competence || i.date.slice(0, 7)) === month).reduce((s, i) => s + i.amountCents, 0)
  const monthPaid = master.condo.filter((i) => (i.competence || i.date.slice(0, 7)) === month && i.status === 'pago').reduce((s, i) => s + i.amountCents, 0)
  const yearTotal = master.condo.filter((i) => (i.competence || i.date).startsWith(year)).reduce((s, i) => s + i.amountCents, 0)

  const reverseTx = (rec: Rec) => {
    if (!rec.txId) return
    const tx = data.txs.find((t) => t.id === rec.txId)
    if (tx) setData({ ...data, txs: data.txs.filter((t) => t.id !== rec.txId), accounts: applyTxToAccounts(data.accounts, tx, -1) })
  }
  const payCondo = (rec: Rec) => {
    if (rec.status === 'pago') { // desmarcar com reversão do lançamento único
      reverseTx(rec)
      set({ condo: master.condo.map((x) => x.id === rec.id ? { ...x, status: 'pendente', txId: undefined } : x) })
      notify('↩️ Pagamento desmarcado e lançamento revertido.')
      return
    }
    if (!master.condoOccupied) { notify('🏢 Ainda não ocupado: não lanço cobrança antes da ocupação, como você pediu.'); return }
    const tx: Tx = { id: uid(), type: 'despesa', description: `Condomínio: ${rec.kind || rec.title}`, category: 'Apartamento', amountCents: rec.amountCents, date: todayISO(), paid: true, createdAt: new Date().toISOString() }
    setData({ ...data, txs: [tx, ...data.txs], accounts: applyTxToAccounts(data.accounts, tx, 1) })
    set({ condo: master.condo.map((x) => x.id === rec.id ? { ...x, status: 'pago', txId: tx.id } : x) })
    playSound('conta-paga'); notify('✅ Pago e lançado uma única vez em Minhas Despesas.')
  }
  const removeCondo = (rec: Rec) => {
    reverseTx(rec)
    set({ condo: master.condo.filter((x) => x.id !== rec.id) })
    notify('🗑️ Cobrança excluída' + (rec.txId ? ' e lançamento revertido.' : '.'))
  }
  const saveCondo = () => {
    if (parseMoney(value) <= 0) { notify('Informe o valor da cobrança.'); return }
    const base: Rec = {
      id: editingId || uid(), title: desc.trim() || kind, kind, amountCents: parseMoney(value),
      date: dueDate, dueDate, competence, bank: bank.trim(), extra: desc.trim(),
      status: editingId ? (master.condo.find((x) => x.id === editingId)?.status || 'pendente') : 'pendente',
      txId: editingId ? master.condo.find((x) => x.id === editingId)?.txId : undefined,
    }
    set({ condo: editingId ? master.condo.map((x) => x.id === editingId ? base : x) : [base, ...master.condo] })
    setDesc(''); setValue(''); setBank(''); setEditingId(null)
    notify(editingId ? '✅ Cobrança atualizada.' : '🧾 Cobrança cadastrada (sem lançar no saldo até pagar).')
  }
  const editCondo = (rec: Rec) => {
    setEditingId(rec.id); setKind(rec.kind || CONDO_TYPES[0]); setDesc(rec.extra || '')
    setValue((rec.amountCents / 100).toFixed(2).replace('.', ',')); setCompetence(rec.competence || rec.date.slice(0, 7))
    setDueDate(rec.dueDate || rec.date); setBank(rec.bank || '')
  }
  return (
    <>
      <div className="card hero apto-hero">
        <img className="fachada-img" src={FACHADA_IMG} alt="Fachada do condomínio Griffe Club Sapopemba" />
        <div className="fachada-placa"><img className="logo-griffe" src={LOGO_IMG} alt="Logo Griffe Club Sapopemba" /> GRIFFE CLUB SAPOPEMBA · EPH · Torre B · Unidade 712</div>
        <small>🏠 Griffe Club Sapopemba · 38,2 m²</small><h2>Apartamento</h2>
        <p>CAIXA PRICE 420 meses e INCC são referências do MASTER a confirmar no contrato. Valores do seu backup já vêm preenchidos e editáveis abaixo.</p></div>
      <Financiamento master={master} set={set} notify={notify} />
      <ConsorcioCard master={master} set={set} notify={notify} />
      <RecList title="🧱 Obra, entrada e parcelas" hint="Entrada, parcelas, juros de obra separados dos pós-chaves, documentação, reforma por cômodo."
        items={master.apartment} onChange={(apartment) => set({ apartment })} notify={notify} />
      <div className="card">
        <h3>🏢 KR Condomínio</h3>
        <p className="hint">Taxa mensal <b>estimada</b> (não é cobrança confirmada). Edite quando tiver o boleto real. Sem duplicar serviços inclusos na taxa; não reduz saldo antes de pagar.</p>
        <label>Taxa estimada (R$/mês)<input inputMode="decimal" defaultValue={(master.condoFeeCents / 100).toFixed(2).replace('.', ',')}
          onChange={(e) => set({ condoFeeCents: parseMoney(e.target.value) })} /></label>
        <label className="check"><input type="checkbox" checked={master.condoOccupied} onChange={(e) => set({ condoOccupied: e.target.checked })} /> Já estou morando (ocupado)</label>
        <p>Estimativa anual: <b>{brl(master.condoFeeCents * 12)}</b> · total do mês: <b>{brl(monthTotal)}</b> · pago no mês: <b className="green">{brl(monthPaid)}</b> · total do ano: <b>{brl(yearTotal)}</b> · cadastrado: {brl(condoTotal)}</p>
        {master.condo.length === 0 && <p className="empty">Nenhuma cobrança cadastrada — começa vazio, sem inventar boleto.</p>}
        {master.condo.map((i) => (
          <div key={i.id} className="txrow recrow"><div className="txmain"><strong>{i.kind || i.title}</strong>
            <small>{i.extra && i.extra !== i.kind ? `${i.extra} · ` : ''}competência {i.competence || i.date.slice(0, 7)} · vence {(i.dueDate || i.date).split('-').reverse().join('/')}{i.bank ? ` · ${i.bank}` : ''} · <span className={i.status === 'pago' ? 'green' : 'orange'}>{i.status}</span></small></div>
            <div className="txside"><b>{brl(i.amountCents)}</b><div className="row small">
              <button onClick={() => payCondo(i)}>{i.status === 'pago' ? 'Desmarcar' : 'Pagar e lançar'}</button>
              <button onClick={() => editCondo(i)}>Editar</button>
              <button onClick={() => removeCondo(i)}>Excluir</button></div></div></div>
        ))}
      </div>
      <div className="card">
        <h3>🧾 {editingId ? 'Editar cobrança' : 'Nova cobrança do condomínio'}</h3>
        <p className="hint">Os 11 tipos do seu pacote, conforme o boleto. Anexos e notificações: pendentes, não fingidos.</p>
        <label>Tipo<select value={kind} onChange={(e) => setKind(e.target.value)}>{CONDO_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Descrição / observação<input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Opcional" /></label>
        <div className="grid2">
          <label>Valor (R$)<input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder="320,00" /></label>
          <label>Competência<input type="month" value={competence} onChange={(e) => setCompetence(e.target.value)} /></label>
        </div>
        <div className="grid2">
          <label>Vencimento<input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
          <label>Banco (referência)<input value={bank} onChange={(e) => setBank(e.target.value)} placeholder="Ex.: CAIXA" /></label>
        </div>
        <button className="primary big" onClick={saveCondo}>{editingId ? 'Salvar alteração' : 'Cadastrar cobrança'}</button>
        {editingId && <button className="big" onClick={() => setEditingId(null)}>Cancelar edição</button>}
      </div>
    </>
  )
}

function Mercado({ data, setData, master, set, notify }: { data: AppData; setData: (d: AppData) => void; master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void }) {
  const [name, setName] = useState(''); const [qty, setQty] = useState('1'); const [price, setPrice] = useState(''); const [store, setStore] = useState('')
  const total = marketTotal(master.market); const byStore = marketByStore(master.market)
  const add = () => {
    if (!name.trim()) { notify('Escreva o produto.'); return }
    const item: MarketItem = { id: uid(), name: name.trim(), qty: parseFloat(qty.replace(',', '.')) || 1, priceCents: parseMoney(price), store: store.trim(), bought: false }
    set({ market: [item, ...master.market] }); setName(''); setPrice(''); notify('🛒 Item na lista!')
  }
  const launch = () => {
    if (total <= 0) { notify('Lista vazia ou sem preços.'); return }
    if (!confirm('Lançar o total da lista como despesa de Mercado? A lista de exemplo é demonstração — só lance se você comprou de verdade.')) return
    const tx: Tx = { id: uid(), type: 'despesa', description: 'Mercado (lista)', category: 'Mercado', amountCents: total, date: todayISO(), paid: true, createdAt: new Date().toISOString() }
    setData({ ...data, txs: [tx, ...data.txs] }); notify(`🧾 Lançamento único de ${brl(total)} em Mercado.`)
  }
  return (
    <div className="card">
      <h3>🛒 Mercado</h3>
      <p className="hint">🧪 <b>Lista de compras de exemplo (demonstração editável)</b>, da foto que você mandou: total de referência <b>R$ 776,69</b>. Ela é <b>fictícia</b>: não é gasto real e <b>não entra nas despesas automaticamente</b>. Edite quantidades/preços, exclua o que não for comprar e só lance se comprar de verdade.</p>
      <p>Total da lista: <b>{brl(total)}</b></p>
      {shoppingExampleByCategory(master.market).map((g) => <p key={g.category} className="hint">{g.category}: <b>{brl(g.cents)}</b></p>)}
      <div className="row">
        <button onClick={() => { set({ market: SHOPPING_EXAMPLE.map((i) => ({ ...i })) }); notify('🧪 Exemplo restaurado (demonstração, sem lançar gasto).') }}>Restaurar exemplo R$ 776,69</button>
        <button onClick={() => { set({ market: master.market.filter((i) => !i.example) }); notify('🧹 Itens de exemplo removidos.') }}>Limpar exemplo</button>
      </div>
      {byStore.length > 1 && <p>Comparando: {byStore.map((s) => `${s.store} ${brl(s.cents)}`).join(' · ')} — mais barato: <b className="green">{byStore[0].store}</b></p>}
      {master.market.length === 0 && <p className="empty">Lista vazia. Adicione o primeiro item.</p>}
      {master.market.map((i) => (
        <div key={i.id} className="txrow recrow">
          <label className="check"><input type="checkbox" checked={i.bought} onChange={() => set({ market: master.market.map((x) => x.id === i.id ? { ...x, bought: !x.bought } : x) })} />
            <span style={{ textDecoration: i.bought ? 'line-through' : 'none' }}>{i.category ? `${i.category} · ` : ''}{i.name} × {i.qty}{i.example ? ' · 🧪 exemplo' : ''}{i.store ? ` · ${i.store}` : ''}</span></label>
          <div className="txside"><b>{brl(Math.round(i.qty * i.priceCents))}</b>
            <div className="row small"><button onClick={() => set({ market: master.market.filter((x) => x.id !== i.id) })}>Excluir</button></div></div>
        </div>
      ))}
      <label>Produto<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: arroz 5kg" /></label>
      <div className="grid2">
        <label>Quantidade<input inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
        <label>Preço unitário (R$)<input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0,00" /></label>
      </div>
      <label>Mercado<input value={store} onChange={(e) => setStore(e.target.value)} placeholder="Ex.: Assaí, Atacadão…" /></label>
      <div className="row"><button className="primary" onClick={add}>Adicionar</button><button onClick={launch}>Lançar total em despesas</button>
        <button onClick={() => { const text = master.market.map((i) => `• ${i.name} x${i.qty} — ${brl(Math.round(i.qty * i.priceCents))}`).join('\n'); void navigator.clipboard?.writeText(text); notify('📋 Lista copiada para colar no WhatsApp.') }}>Copiar p/ WhatsApp</button></div>
      <p className="hint">Foto da nota fiscal: use o Gasparzinho (Departamentos → Voz e Comprovante) e revise antes de salvar.</p>
    </div>
  )
}

function Investimentos({ master, set, notify }: { master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void }) {
  const [ticker, setTicker] = useState(''); const [kind, setKind] = useState('FII'); const [qty, setQty] = useState('')
  const [avg, setAvg] = useState(''); const [price, setPrice] = useState(''); const [div, setDiv] = useState('')
  const [aporte, setAporte] = useState('400'); const [months, setMonths] = useState('24'); const [cdi, setCdi] = useState('105')
  const total = portfolioTotal(master.assets)
  const sim = useMemo(() => {
    const a = parseMoney(aporte), n = parseInt(months) || 0
    // estimativa simples: CDI anual assumido editável via % do CDI sobre 10% a.a. declarado
    const monthly = Math.pow(1 + 0.10 * ((parseFloat(cdi) || 0) / 100), 1 / 12) - 1
    let bal = 0; for (let i = 0; i < n; i++) bal = bal * (1 + monthly) + a
    return { invested: a * n, final: Math.round(bal) }
  }, [aporte, months, cdi])
  const add = () => {
    if (!ticker.trim()) { notify('Escreva o ativo, ex.: MXRF11.'); return }
    const asset: Asset = { id: uid(), ticker: ticker.trim().toUpperCase(), kind, qty: parseFloat(qty.replace(',', '.')) || 0, avgCents: parseMoney(avg), priceCents: parseMoney(price), dividendCents: parseMoney(div) }
    set({ assets: [asset, ...master.assets] }); setTicker(''); notify('📈 Ativo salvo (preços informados por você).')
  }
  return (
    <>
      <div className="card hero"><small>📈 Carteira (preços que você informou)</small><h2>{brl(total)}</h2>
        <p>Dividendos registrados: {brl(dividendsTotal(master.assets))} · sem cotação inventada</p></div>
      <div className="card"><DonutChart title="🍩 Composição da carteira" items={master.assets.map((a) => ({ label: a.ticker, cents: assetValue(a) }))} /></div>
      {master.assets.map((a) => (
        <div key={a.id} className="card txrow"><div className="txmain"><strong>{a.ticker}</strong>
          <small>{a.kind} · {a.qty} cota(s) · preço médio {brl(a.avgCents)} · atual {brl(a.priceCents)} · dividendos {brl(a.dividendCents)}</small></div>
          <div className="txside"><b>{brl(assetValue(a))}</b><div className="row small">
            <button onClick={() => set({ assets: master.assets.filter((x) => x.id !== a.id) })}>Excluir</button></div></div></div>
      ))}
      <div className="card"><h3>➕ Novo ativo</h3>
        <p className="hint">Referências do MASTER: MXRF11, TGAR11, GARE11, CPTS11, TAEE3, PETR3, Sanepar, AAPL34 — só entram se você cadastrar com suas cotas.</p>
        <div className="grid2"><label>Ativo<input value={ticker} onChange={(e) => setTicker(e.target.value)} placeholder="MXRF11" /></label>
          <label>Tipo<select value={kind} onChange={(e) => setKind(e.target.value)}>{['FII','Ação','BDR','ETF','Renda fixa','Tesouro','CDB/LCI/LCA','Cripto (opcional)'].map((k) => <option key={k}>{k}</option>)}</select></label></div>
        <div className="grid2"><label>Cotas<input inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
          <label>Preço médio (R$)<input inputMode="decimal" value={avg} onChange={(e) => setAvg(e.target.value)} /></label></div>
        <div className="grid2"><label>Preço atual informado (R$)<input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
          <label>Dividendos recebidos (R$)<input inputMode="decimal" value={div} onChange={(e) => setDiv(e.target.value)} /></label></div>
        <button className="primary big" onClick={add}>Salvar ativo</button></div>
      <div className="card"><h3>🐷 Simulador Cofrinho / Caixinha</h3>
        <p className="hint">Referência histórica: meta R$ 15 mil, aporte R$ 400, 24 meses, 105% do CDI editável. Estimativa com CDI de 10% a.a. assumido — não é promessa de rendimento.</p>
        <div className="grid2"><label>Aporte mensal (R$)<input inputMode="decimal" value={aporte} onChange={(e) => setAporte(e.target.value)} /></label>
          <label>Meses<input inputMode="numeric" value={months} onChange={(e) => setMonths(e.target.value)} /></label></div>
        <label>% do CDI<input inputMode="decimal" value={cdi} onChange={(e) => setCdi(e.target.value)} /></label>
        <p>Você guardaria <b>{brl(sim.invested)}</b> · estimativa final <b>{brl(sim.final)}</b></p>
        <p className="hint">Escada de aportes: R$ 100 → 200 → … → 1.200. Meta delivery: R$ 135 em domingos e feriados oficiais (exceto facultativos).</p></div>
      <div className="card"><h3>💱 Ticker manual</h3>
        <p className="hint">Cotação ao vivo pendente de fonte autorizada. Registre manualmente com fonte e horário — nunca invento cotação.</p>
        <label>Valor anotado<input value={master.tickerManual} onChange={(e) => set({ tickerManual: e.target.value })} placeholder="Ex.: USD R$ 5,69" /></label>
        <div className="grid2"><label>Fonte<input value={master.tickerSource} onChange={(e) => set({ tickerSource: e.target.value })} placeholder="Onde você viu" /></label>
          <label>Horário<input value={master.tickerAt} onChange={(e) => set({ tickerAt: e.target.value })} placeholder="13/12 08:00" /></label></div>
      </div>
    </>
  )
}

const MONTHS_PT = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
function UltragazCard({ master, set, notify }: { master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void }) {
  const u = master.ultragaz
  const upd = (patch: Partial<Ultragaz>) => set({ ultragaz: { ...u, ...patch } })
  const [vDate, setVDate] = useState(todayISO()); const [vVal, setVVal] = useState('')
  const [vMonth, setVMonth] = useState('2027-01'); const [vNotes, setVNotes] = useState('')
  const pending = ultragazPendingCents(u); const byMonth = ultragazByDiscountMonth(u)
  const receivedTotal = u.receivedByMonthCents.reduce((a,b)=>a+b,0)
  const addVale = () => {
    if (parseMoney(vVal) <= 0) { notify('Informe o valor do vale.'); return }
    const r = addValeDedup(u, { date: vDate, amountCents: parseMoney(vVal), discountMonth: vMonth, notes: vNotes })
    if (r.duplicate) { notify('⚠️ Esse vale já está registrado nesse dia com esse valor — não dupliquei.'); return }
    upd({ vales: r.ultragaz.vales })
    setVVal(''); setVNotes('')
    notify(r.pendingConfirmation ? '🎟️ Vale registrado separado. ⚠️ Já havia outro vale nesse dia — confirma se são dois mesmo.' : '✅ Vale registrado!')
  }
  return (
    <div className="card">
      <h3>🔵 Empresa — {u.empresa}</h3>
      <p className="hint">Vales marcados aqui são descontados no pagamento do mês escolhido. Pix e diárias ficam separados dos gastos comuns.</p>
      <div className="grid2">
        <label>Razão social<input value={u.razaoSocial} onChange={e=>upd({razaoSocial:e.target.value})} /></label>
        <label>Cargo<input value={u.cargo} onChange={e=>upd({cargo:e.target.value})} /></label>
        <label>Admissão<input type="date" value={u.admissao} onChange={e=>upd({admissao:e.target.value})} /></label>
        <label>Salário contratual (R$/mês)<input inputMode="decimal" defaultValue={u.salarioContratualCents?(u.salarioContratualCents/100).toFixed(2).replace('.',','):''} onChange={e=>upd({salarioContratualCents:parseMoney(e.target.value)})} /></label>
        <label>Local<input value={u.localTrabalho} onChange={e=>upd({localTrabalho:e.target.value})} /></label>
      </div>
      <p>A descontar: <b>{brl(pending)}</b>{byMonth.length>0 && <> · {byMonth.map(x=>`${x.month.split('-').reverse().join('/')} ${brl(x.cents)}`).join(' · ')}</>}</p>
      <h4>🎟️ Vales</h4>
      {u.vales.length===0 && <p className="empty">Nenhum vale registrado.</p>}
      {u.vales.map(v=>(
        <div key={v.id} className="txrow recrow">
          <div className="txmain"><strong>Vale {brl(v.amountCents)}</strong>
            <small>{v.date.split('-').reverse().join('/')} · desconta em {v.discountMonth.split('-').reverse().join('/')} · {v.status==='a-descontar'?'🟠 a descontar':'✅ descontado'}{v.notes?` · ${v.notes}`:''}</small></div>
          <div className="txside"><div className="row small">
            <button onClick={()=>upd({vales:u.vales.map(x=>x.id===v.id?{...x,status:x.status==='a-descontar'?'descontado':'a-descontar'}:x)})}>{v.status==='a-descontar'?'Marcar descontado':'Reabrir'}</button>
            <button onClick={()=>upd({vales:u.vales.filter(x=>x.id!==v.id)})}>Excluir</button>
          </div></div>
        </div>))}
      <div className="grid2">
        <label>Data do vale<input type="date" value={vDate} onChange={e=>setVDate(e.target.value)} /></label>
        <label>Valor (R$)<input inputMode="decimal" value={vVal} onChange={e=>setVVal(e.target.value)} placeholder="30,00" /></label>
        <label>Desconta no pagamento de<input type="month" value={vMonth} onChange={e=>setVMonth(e.target.value)} /></label>
        <label>Observação<input value={vNotes} onChange={e=>setVNotes(e.target.value)} placeholder="Ex.: vale de domingo" /></label>
      </div>
      <button className="primary big" onClick={addVale}>Registrar vale</button>
      <h4>📅 Valores recebidos da empresa (jan–dez)</h4>
      <label>Ano<input inputMode="numeric" defaultValue={u.receivedYear} onChange={e=>upd({receivedYear:parseInt(e.target.value)||u.receivedYear})} /></label>
      <div className="ultra-months">
        {MONTHS_PT.map((m,i)=>(
          <div key={m} className="ultra-month">
            <strong>{m}/{u.receivedYear}</strong>
            <label>Valor (R$)<input inputMode="decimal" defaultValue={u.receivedByMonthCents[i]?(u.receivedByMonthCents[i]/100).toFixed(2).replace('.',','):''} placeholder="0,00"
              onChange={e=>{const arr=[...u.receivedByMonthCents];arr[i]=parseMoney(e.target.value);upd({receivedByMonthCents:arr})}} /></label>
            <label>Banco<input value={u.receivedDetails[i]?.bank||''} placeholder="Não anotado"
              onChange={e=>{const arr=u.receivedDetails.map(d=>({...d}));arr[i]={...arr[i],bank:e.target.value};upd({receivedDetails:arr})}} /></label>
            <label>Data<input type="date" value={u.receivedDetails[i]?.date||''}
              onChange={e=>{const arr=u.receivedDetails.map(d=>({...d}));arr[i]={...arr[i],date:e.target.value};upd({receivedDetails:arr})}} /></label>
            {u.receivedDetails[i]?.notes && <small className="hint">⚠️ {u.receivedDetails[i].notes}</small>}
          </div>))}
      </div>
      <p>Total recebido em {u.receivedYear}: <b>{brl(receivedTotal)}</b></p>
      <h4>🧾 Último comprovante Pix da empresa</h4>
      <div className="grid2">
        <label>Data<input type="date" value={u.lastPixDate} onChange={e=>upd({lastPixDate:e.target.value})} /></label>
        <label>Valor (R$)<input inputMode="decimal" defaultValue={u.lastPixCents?(u.lastPixCents/100).toFixed(2).replace('.',','):''} placeholder="0,00" onChange={e=>upd({lastPixCents:parseMoney(e.target.value)})} /></label>
        <label>Quem enviou<input value={u.lastPixFrom} onChange={e=>upd({lastPixFrom:e.target.value})} placeholder="Nome no comprovante" /></label>
        <label>Observação<input value={u.lastPixNotes} onChange={e=>upd({lastPixNotes:e.target.value})} placeholder="Opcional" /></label>
      </div>
      {(u.lastPixCents>0||u.lastPixDate) && <p>Último Pix: <b>{brl(u.lastPixCents)}</b>{u.lastPixDate?` em ${u.lastPixDate.split('-').reverse().join('/')}`:''}{u.lastPixFrom?` de ${u.lastPixFrom}`:''}</p>}
    </div>
  )
}

function DiariasCard({ data, setData, master, set, notify }: { data: AppData; setData: (d: AppData) => void; master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void }) {
  const u = master.ultragaz; const goal = u.diariaGoalCents || 13500
  const sum = diariasSummary(u.diarias, goal)
  const [date, setDate] = useState(todayISO()); const [val, setVal] = useState('135,00')
  const [kind, setKind] = useState('domingo'); const [extra, setExtra] = useState('')
  const [calYear, setCalYear] = useState(2027); const [showFacult, setShowFacult] = useState(false)
  // Cada diária gera UM lançamento de receita (txId) — editar/excluir aqui reflete lá, sem duplicar.
  const syncTx = (rec: Rec | null, removeId?: string) => {
    let txs = data.txs.filter((t) => t.id !== removeId && t.id !== rec?.txId)
    if (rec?.txId) txs = [{ id: rec.txId, type: 'receita' as const, description: rec.title, category: 'Trabalho',
      amountCents: rec.amountCents, date: rec.date, paid: rec.status === 'recebido', createdAt: new Date().toISOString() }, ...txs]
    setData({ ...data, txs })
  }
  const save = (diarias: Rec[], rec: Rec | null, removeId?: string) => { set({ ultragaz: { ...u, diarias } }); syncTx(rec, removeId) }
  const add = () => {
    if (parseMoney(val) <= 0) { notify('Informe o valor da diária.'); return }
    const id = uid()
    const rec: Rec = { id, title: `Diária de ${kind} — Ultragaz`, amountCents: parseMoney(val), date,
      extra: extra || (kind === 'domingo' ? 'Domingo' : kind === 'feriado' ? 'Feriado' : 'Extra'), status: 'recebido', kind, txId: `diaria-tx-${id}` }
    save([rec, ...u.diarias], rec); setExtra(''); notify('✅ Diária registrada e lançada como receita!')
  }
  const edit = (r: Rec, patch: Partial<Rec>) => {
    const rec = { ...r, ...patch, title: `Diária de ${patch.kind || r.kind || 'domingo'} — Ultragaz`, txId: r.txId || `diaria-tx-${r.id}` }
    save(u.diarias.map((x) => x.id === r.id ? rec : x), rec)
  }
  return (
    <div className="card">
      <h3>📆 DIÁRIAS — domingos e feriados</h3>
      <p className="hint">Diária que você recebe trabalhando domingo/feriado. Cada uma entra uma única vez como receita no Financeiro — sem duplicar.</p>
      <p>Este mês: <b>{brl(sum.monthCents)}</b> ({sum.monthCount} diária(s)) · Ano: <b>{brl(sum.yearCents)}</b> ({sum.yearCount}) · Total: <b>{brl(sum.totalCents)}</b></p>
      <p>☀️ Domingos: {sum.sundays} · 🎉 Feriados: {sum.holidays}{sum.pendingCents > 0 && <> · ⏳ A receber: <b>{brl(sum.pendingCents)}</b></>}</p>
      <label>Meta por diária (R$)<input inputMode="decimal" defaultValue={(goal/100).toFixed(2).replace('.',',')}
        onChange={(e) => set({ ultragaz: { ...u, diariaGoalCents: parseMoney(e.target.value) } })} /></label>
      {sum.monthCount > 0 && <><div className="bar"><span style={{ width: `${sum.goalPct}%` }} /></div><p className="hint">Meta do mês: {sum.goalPct}% ({brl(sum.monthCents)} de {brl(goal * sum.monthCount)})</p></>}
      <h4>Histórico de diárias</h4>
      {u.diarias.length === 0 && <p className="empty">Nenhuma diária registrada.</p>}
      {[...u.diarias].sort((a,b)=>b.date.localeCompare(a.date)).map((r) => (
        <div key={r.id} className="txrow recrow">
          <div className="txmain"><strong>{r.kind === 'feriado' ? '🎉' : '☀️'} {r.title}</strong>
            <small>{r.date.split('-').reverse().join('/')}{isSundayISO(r.date) ? ' (domingo)' : ''} · {r.status === 'recebido' ? '🟢 recebido' : '🟠 a receber'}{r.extra ? ` · ${r.extra}` : ''}</small>
            <div className="grid2">
              <label>Valor (R$)<input inputMode="decimal" defaultValue={(r.amountCents/100).toFixed(2).replace('.',',')}
                onChange={(e) => edit(r, { amountCents: parseMoney(e.target.value) })} /></label>
              <label>Data<input type="date" value={r.date} onChange={(e) => edit(r, { date: e.target.value })} /></label>
              <label>Tipo<select value={r.kind || 'domingo'} onChange={(e) => edit(r, { kind: e.target.value })}>
                <option value="domingo">☀️ Domingo</option><option value="feriado">🎉 Feriado</option><option value="extra">⭐ Extra</option></select></label>
            </div></div>
          <div className="txside"><b>{brl(r.amountCents)}</b>
            <div className="row small">
              <button onClick={() => edit(r, { status: r.status === 'recebido' ? 'pendente' : 'recebido' })}>{r.status === 'recebido' ? 'Marcar a receber' : 'Marcar recebido'}</button>
              <button onClick={() => save(u.diarias.filter((x) => x.id !== r.id), null, r.txId)}>Excluir</button>
            </div></div>
        </div>))}

      <h4>🗓️ Calendário de diárias 2027–2030</h4>
      <p className="hint">Domingos e feriados nacionais oficiais marcados. Ponto facultativo não conta como feriado pago, salvo você marcar recebido.</p>
      <div className="segmented">{[2027,2028,2029,2030].map((y) => (
        <button key={y} className={calYear === y ? 'active' : ''} onClick={() => setCalYear(y)}>{y}</button>))}</div>
      {(() => { const cal = diariasCalendar(calYear, u.diarias, goal); return (<>
        <p>{calYear}: previsto <b>{brl(cal.previstoCents)}</b> ({cal.previstas} domingos/feriados × {brl(goal)}) · recebido <b>{brl(cal.recebidoCents)}</b> ({cal.recebidas})</p>
        <div className="ultra-months">{cal.months.map((m, i) => (
          <div key={m.month} className="ultra-month"><strong>{MONTHS_PT[i]}/{calYear}</strong>
            <small>Previsto: {brl(m.previstoCents)} ({m.previstas})<br />Recebido: <b>{brl(m.recebidoCents)}</b> ({m.recebidas})</small></div>))}
        </div>
        <label className="check"><input type="checkbox" checked={showFacult} onChange={(e) => setShowFacult(e.target.checked)} /> Mostrar pontos facultativos (Carnaval, Cinzas, Corpus Christi)</label>
        {cal.days.filter((d) => showFacult || d.kind !== 'facultativo').map((d) => {
          const rec = u.diarias.find((x) => x.date === d.date)
          return (
            <div key={d.date} className="txrow recrow">
              <div className="txmain"><strong>{d.kind === 'feriado' ? '🎉' : d.kind === 'facultativo' ? '🟡' : '☀️'} {d.date.split('-').reverse().join('/')} — {d.label}</strong>
                <small>{rec ? (rec.status === 'recebido' ? '🟢 recebido' : '🟠 a receber') : '⚪ previsto'} · {brl(rec?.amountCents ?? goal)}</small></div>
              <div className="txside"><div className="row small">
                {rec
                  ? <button onClick={() => edit(rec, { status: rec.status === 'recebido' ? 'pendente' : 'recebido' })}>{rec.status === 'recebido' ? 'Desmarcar' : 'Marcar recebido'}</button>
                  : <button className="primary" onClick={() => { const id = uid(); const r: Rec = { id, title: `Diária de ${d.kind === 'domingo' ? 'domingo' : 'feriado'} — Ultragaz`, amountCents: goal, date: d.date, extra: d.label, status: 'recebido', kind: d.kind === 'domingo' ? 'domingo' : 'feriado', txId: `diaria-tx-${id}` }; save([r, ...u.diarias], r); notify('✅ Diária marcada como recebida!') }}>Marcar recebido</button>}
              </div></div>
            </div>)
        })}
      </>) })()}
      <h4>Registrar diária</h4>
      <div className="grid2">
        <label>Data<input type="date" value={date} onChange={(e) => { setDate(e.target.value); if (isSundayISO(e.target.value)) setKind('domingo') }} /></label>
        <label>Valor (R$)<input inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} placeholder="135,00" /></label>
        <label>Tipo<select value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="domingo">☀️ Domingo</option><option value="feriado">🎉 Feriado</option><option value="extra">⭐ Extra</option></select></label>
        <label>Observação<input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Opcional" /></label>
      </div>
      <button className="primary big" onClick={add}>Registrar diária</button>
    </div>
  )
}

export function AchadinhosLinks() {
  return (
    <div className="card hero"><small>🛍️ KR Achadinhos PRO — acesso direto</small><h3>Site, Instagram e afiliados</h3>
      <p className="hint">Toque para abrir direto. Nas plataformas, entre com a sua própria conta — nenhum link aqui guarda senha.</p>
      <div className="agents">
        {ACHADINHOS_LINKS.map((l) => (
          <a key={l.id} className="agent btnlink" href={l.url} target="_blank" rel="noreferrer">
            <span>{l.icon}</span><strong>{l.label}</strong><small>{l.desc}</small>
          </a>
        ))}
      </div>
    </div>
  )
}

function Empresa({ data, setData, master, set, notify }: { data: AppData; setData: (d: AppData) => void; master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void }) {
  const [km, setKm] = useState('16'); const [gross, setGross] = useState('')
  const profit = deliveryProfit(parseMoney(gross), parseFloat(km.replace(',', '.')) || 0)
  return (
    <>
      <UltragazCard master={master} set={set} notify={notify} />
      <RecList title="💸 Pix recebidos da Ultragaz" hint="Cada Pix da empresa, com data e valor do comprovante."
        items={master.ultragaz.pix} onChange={(pix) => set({ ultragaz: { ...master.ultragaz, pix } })} notify={notify} />
      <DiariasCard data={data} setData={setData} master={master} set={set} notify={notify} />
      {master.empresa.length > 0 && <RecList title="🏢 Empresa — registros antigos" hint="Registros anteriores à tela Ultragaz — mantidos, sem duplicar."
        items={master.empresa} onChange={(empresa) => set({ empresa })} notify={notify} />}
      <div className="card"><h3>🏍️ Delivery e Moto SH 150i — calculadora</h3>
        <p className="hint">Custos editáveis do MASTER: combustível R$ 0,20/km + manutenção R$ 0,20/km. Faixas: baixo R$ 1,10 · médio R$ 1,50 · cheio R$ 1,90 por km.</p>
        <div className="grid2"><label>Km total (retirada + entrega)<input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} /></label>
          <label>Valor da corrida (R$)<input inputMode="decimal" value={gross} onChange={(e) => setGross(e.target.value)} placeholder="24,00" /></label></div>
        <p>Faixas para esse km: {KM_BANDS.map((b, i) => `${['baixo','médio','cheio'][i]} ${brl(Math.round(b * (parseFloat(km.replace(',', '.')) || 0)))}`).join(' · ')}</p>
        {parseMoney(gross) > 0 && <p>Custo estimado {brl(profit.costCents)} · <b>lucro {brl(profit.netCents)}</b> ({brl(profit.perKmCents)}/km)</p>}
        <p className="hint">GPS ao vivo e jornada com mapa: pendente de autorização de localização. Moto nunca conta como passos.</p></div>
      <Entregas master={master} set={set} notify={notify} />
      {master.delivery.length > 0 && <RecList title="🛵 Corridas antigas (registro simples)" hint="Registros anteriores à tela por plataforma — mantidos, sem duplicar."
        items={master.delivery} onChange={(delivery) => set({ delivery })} notify={notify} amountLabel="Ganho bruto (R$)" />}
      <AchadinhosLinks />
      <RecList title="🛍️ KR Achadinhos PRO" hint="Comissões Shopee, Mercado Livre e TikTok Shop registradas por você. Links e catálogo ficam no site Achadinhos."
        items={master.achadinhos} onChange={(achadinhos) => set({ achadinhos })} notify={notify} amountLabel="Comissão (R$)" />
    </>
  )
}

function Saude({ master, set, notify }: { master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void }) {
  return (
    <SaudeCategorias master={master} set={set} notify={notify} treino={<>
      <Treinos notify={notify} />
      <RecList title="💪 Academia — treinos A–E" hint="Treino pertence à data em que começou, mesmo passando da meia-noite. Anote séries, cargas e repetições na observação."
        items={master.workouts} onChange={(workouts) => { set({ workouts }); if (workouts.some((w) => w.status === 'feito')) playSound('treino') }} notify={notify} amountLabel="Carga total (kg, opcional)" statuses={['feito', 'planejado']} />
      <RecList title="❤️ Registros antigos de saúde" hint="Peso, medidas, passos, sono, suplementos registrados antes — mantidos, sem duplicar. Os novos ficam nas categorias acima."
        items={master.health} onChange={(health) => set({ health })} notify={notify} amountLabel="Valor (ex.: peso kg ×100)" statuses={['registrado']} />
    </>} />
  )
}

/** Cursos completos dentro do app (Claude Master + Analista de Dados):
 *  aulas em texto simples, tarefa prática, vídeo gratuito, podcast/audiobook
 *  pela voz do aparelho e ebook baixável. Progresso por módulo salvo. */
function CursosCompletos({ master, notify, toggle }: { master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void; toggle: (courseId: string, idx: number) => void }) {
  const [openCurso, setOpenCurso] = useState<string | null>('analista-dados-completo')
  const [openMod, setOpenMod] = useState<string | null>(null)
  const [ouvindo, setOuvindo] = useState('')
  const ouvir = (curso: CursoCompleto, modId: string) => {
    const mod = curso.modulos.find((m) => m.id === modId)!
    if (ouvindo === modId) { window.speechSynthesis?.cancel(); setOuvindo(''); return }
    if (!('speechSynthesis' in window)) { notify('Este aparelho não tem voz de leitura — o roteiro está no ebook para baixar.'); return }
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(roteiroAudio(curso, mod))
    u.lang = 'pt-BR'; u.rate = 0.95
    u.onend = () => setOuvindo('')
    window.speechSynthesis.speak(u)
    setOuvindo(modId)
    notify('🎧 Podcast/audiobook tocando pela voz do aparelho.')
  }
  const baixarEbook = (curso: CursoCompleto) => {
    const blob = new Blob([ebookCurso(curso)], { type: 'text/markdown;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${curso.id}-ebook.md`
    a.click()
    URL.revokeObjectURL(a.href)
    notify('📚 Ebook baixado! Abra no celular ou compartilhe.')
  }
  return (
    <>
      {CURSOS_COMPLETOS.map((curso) => {
        const done = master.courses[curso.id]?.doneModules || []
        const pct = Math.round((done.length / curso.modulos.length) * 100)
        const aberto = openCurso === curso.id
        return (
          <div key={curso.id} className="card curso-completo">
            <button className="course-head" onClick={() => setOpenCurso(aberto ? null : curso.id)}>
              <strong>{curso.emoji} {curso.nome}</strong><span>{done.length}/{curso.modulos.length} módulos · {pct}% {aberto ? '▲' : '▼'}</span>
            </button>
            <div className="bar small"><span style={{ width: `${pct}%` }} /></div>
            <p className="hint">{curso.resumo} · {curso.semanas} · {totalAulas(curso)} aulas com tarefa prática, vídeo, podcast, audiobook e ebook — tudo grátis, dentro do app.</p>
            {aberto && <>
              <div className="row">
                <button className="primary" onClick={() => baixarEbook(curso)}>📚 Baixar ebook completo</button>
              </div>
              {curso.modulos.map((mod, mi) => (
                <div key={mod.id} className="curso-modulo">
                  <button className="course-head" onClick={() => setOpenMod(openMod === mod.id ? null : mod.id)}>
                    <strong>{mod.emoji} {mod.nome}</strong><span>{done.includes(mi) ? '✅ feito' : `${mod.aulas.length} aulas`} {openMod === mod.id ? '▲' : '▼'}</span>
                  </button>
                  <p className="hint">{mod.resumo}</p>
                  {openMod === mod.id && <>
                    <div className="row">
                      <button onClick={() => ouvir(curso, mod.id)}>{ouvindo === mod.id ? '⏹️ Parar áudio' : '🎧 Ouvir podcast/audiobook'}</button>
                      <a className="linkbtn" href={mod.oficial} target="_blank" rel="noreferrer">🌐 Material oficial grátis</a>
                    </div>
                    {mod.aulas.map((a, ai) => (
                      <div key={a.titulo} className="curso-aula">
                        <strong>▶️ Aula {ai + 1} — {a.titulo}</strong>
                        <p>{a.texto}</p>
                        <p className="hint">✍️ <b>Tarefa prática:</b> {a.tarefa}</p>
                        <a className="linkbtn" href={a.video} target="_blank" rel="noreferrer">🎬 Vídeo gratuito desta aula</a>
                      </div>
                    ))}
                    <label className="check"><input type="checkbox" checked={done.includes(mi)} onChange={() => toggle(curso.id, mi)} /> Concluí este módulo (aulas + tarefas)</label>
                  </>}
                </div>
              ))}
            </>}
          </div>
        )
      })}
    </>
  )
}

function Academy({ master, set, notify, sound }: { master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void; sound: boolean }) {
  const [open, setOpen] = useState<string | null>(null)
  const [iaOpen, setIaOpen] = useState(false)
  const [cat, setCat] = useState('Todas')
  const [q, setQ] = useState('')
  const toggle = (courseId: string, idx: number) => {
    const cur = master.courses[courseId]?.doneModules || []
    const done = cur.includes(idx) ? cur.filter((i) => i !== idx) : [...cur, idx]
    set({ courses: { ...master.courses, [courseId]: { doneModules: done } } })
    if (!cur.includes(idx)) { if (sound) playSound('licao'); notify('🎓 Módulo concluído! Progresso salvo.') }
  }
  const totalModules = COURSES.reduce((s, c) => s + c.modules.length, 0)
  const doneModules = Object.values(master.courses).reduce((s, c) => s + c.doneModules.length, 0)
  const visible = COURSES.filter((c) => (cat === 'Todas' || (c.category || '🧠 Desenvolvimento Pessoal') === cat)
    && (!q.trim() || (c.name + ' ' + (c.provider || '')).toLowerCase().includes(q.trim().toLowerCase())))
  return (
    <>
      <div className="card hero"><small>🎓 KR Academy Plus — repaginada</small><h2>{doneModules}/{totalModules} módulos · {COURSES.length} cursos</h2>
        <p>IA, agentes pessoais, criação de aplicativos, desenvolvimento e criador de conteúdo — gratuitos, com link oficial. Estrutura e progresso reais; aulas completas entram por fases, sem declarar curso pronto só com título. Preço/gratuidade: confira sempre no site oficial.</p>
        <div className="bar"><span style={{ width: `${totalModules ? (doneModules / totalModules) * 100 : 0}%` }} /></div>
        <label>Buscar curso<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ex.: Claude, agentes, conteúdo…" /></label>
        <div className="row">{COURSE_CATEGORIES.map((c) => (
          <button key={c} className={cat === c ? 'primary' : ''} onClick={() => setCat(c)}>{c}</button>))}</div>
      </div>
      <div className="card"><h3>🤖 Academia IA & Negócios</h3>
        <p className="hint">Trilha 100% gratuita: tipos de IA, plano de 30 dias com checklist salvo, prompts de vendas pro KR Achadinhos PRO, livros em áudio e cursos grátis.</p>
        <div className="row"><button className="primary" onClick={() => setIaOpen(true)}>🤖 Abrir Academia IA & Negócios</button></div>
      </div>
      {iaOpen && <AcademiaIa notify={notify} onBack={() => setIaOpen(false)} />}
      {!iaOpen && <>
      <CursosCompletos master={master} set={set} notify={notify} toggle={toggle} />
      {visible.length === 0 && <p className="empty card">Nenhum curso nessa busca/categoria.</p>}
      {visible.map((c) => {
        const done = master.courses[c.id]?.doneModules || []
        const pct = c.modules.length ? Math.round((done.length / c.modules.length) * 100) : 0
        return (
          <div key={c.id} className="card">
            <button className="course-head" onClick={() => setOpen(open === c.id ? null : c.id)}>
              <strong>{c.name}{c.hours ? ` · ${c.hours}` : ''}</strong><span>{done.length}/{c.modules.length} · {pct}% {open === c.id ? '▲' : '▼'}</span>
            </button>
            <div className="bar small"><span style={{ width: `${pct}%` }} /></div>
            {(c.category || c.provider) && <p className="hint">{c.category || '🧠 Desenvolvimento Pessoal'}{c.provider ? ` · ${c.provider}` : ''}</p>}
            {open === c.id && <>
              {c.desc && <p className="hint">{c.desc}</p>}
              {c.url && <p><a className="linkbtn" href={c.url} target="_blank" rel="noreferrer">🌐 Abrir curso oficial gratuito</a></p>}
              {c.modules.map((m, i) => (
                <label key={m} className="check"><input type="checkbox" checked={done.includes(i)} onChange={() => toggle(c.id, i)} /> {i + 1}. {m}</label>
              ))}
            </>}
          </div>
        )
      })}
      <div className="card"><h3>📚 Biblioteca gratuita oficial</h3>
        <p className="hint">Links oficiais gratuitos — confira sempre no site.</p>
        <div className="row">{LIBRARY_LINKS.map(([name, url]) => <a key={name} className="linkbtn" href={url} target="_blank" rel="noreferrer">{name}</a>)}</div></div>
      </>}
    </>
  )
}

function Notas({ master, set, notify, sound }: { master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void; sound: boolean }) {
  const notes = master.notes || []
  const [title, setTitle] = useState(''); const [body, setBody] = useState('')
  const [emoji, setEmoji] = useState('📌'); const [color, setColor] = useState(NOTE_COLORS[0])
  const [reminderAt, setReminderAt] = useState(''); const [editingId, setEditingId] = useState<string | null>(null)
  const due = dueNotes(notes)
  const sorted = [...notes].sort((a, b) => Number(a.done) - Number(b.done) || (a.reminderAt || '9999').localeCompare(b.reminderAt || '9999'))
  const save = () => {
    if (!title.trim()) { if (sound) playSound('erro'); notify('Escreva o título da nota.'); return }
    const note: Note = { id: editingId || uid(), title: title.trim(), body: body.trim(), emoji, color, reminderAt,
      done: editingId ? Boolean(notes.find((n) => n.id === editingId)?.done) : false,
      createdAt: editingId ? (notes.find((n) => n.id === editingId)?.createdAt || new Date().toISOString()) : new Date().toISOString() }
    set({ notes: editingId ? notes.map((n) => n.id === editingId ? note : n) : [note, ...notes] })
    setTitle(''); setBody(''); setReminderAt(''); setEditingId(null)
    if (sound) playSound(reminderAt ? 'a-vencer' : 'salvo')
    notify(reminderAt ? '🔔 Nota salva com lembrete!' : '📌 Nota salva!')
  }
  const edit = (n: Note) => { setEditingId(n.id); setTitle(n.title); setBody(n.body); setEmoji(n.emoji); setColor(n.color); setReminderAt(n.reminderAt) }
  const enableNotifications = async () => {
    if (typeof Notification === 'undefined') { notify('Este aparelho/navegador não suporta notificação — o sininho no app continua avisando.'); return }
    const perm = await Notification.requestPermission()
    notify(perm === 'granted' ? '🔔 Notificações ativadas neste aparelho (com o app aberto).' : '🔕 Sem permissão: o sininho dentro do app continua avisando.')
  }
  return (
    <>
      <div className="card hero"><small>📌 Notas e Lembretes</small>
        <h2>🔔 {due.length ? `${due.length} lembrete(s) vai vencer/venceu!` : 'Nenhum lembrete vencendo'}</h2>
        <p>Notas coloridas com emoji e lembrete com data/hora. O sininho sinaliza aqui no app; notificação do aparelho só com sua permissão e com o app aberto — push com app fechado não é prometido.</p>
        <button onClick={enableNotifications}>🔔 Ativar notificações neste aparelho</button></div>
      {sorted.length === 0 && <p className="empty card">Nenhuma nota ainda. Crie a primeira abaixo 👇</p>}
      <div className="notes-grid">
        {sorted.map((n) => (
          <div key={n.id} className="note-card" style={{ background: n.color, opacity: n.done ? .55 : 1 }}>
            <strong>{n.emoji} {n.title}</strong>
            {n.body && <p>{n.body}</p>}
            <small>{noteStatus(n)}{n.reminderAt ? ` · ${new Date(n.reminderAt).toLocaleString('pt-BR')}` : ''}</small>
            <div className="row small">
              <button onClick={() => { if (!n.done && sound) playSound('licao'); set({ notes: notes.map((x) => x.id === n.id ? { ...x, done: !x.done } : x) }) }}>{n.done ? 'Reabrir' : '✅ Feito'}</button>
              <button onClick={() => edit(n)}>Editar</button>
              <button onClick={() => set({ notes: notes.filter((x) => x.id !== n.id) })}>Excluir</button>
            </div>
          </div>
        ))}
      </div>
      <div className="card">
        <h3>{editingId ? '✏️ Editar nota' : '➕ Nova nota colorida'}</h3>
        <label>Título<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Pagar Yes Fibra" /></label>
        <label>Texto<textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Detalhes (opcional)" rows={3} /></label>
        <p>Emoji</p><div className="row">{NOTE_EMOJIS.map((e) => (
          <button key={e} className={emoji === e ? 'primary' : ''} onClick={() => setEmoji(e)}>{e}</button>))}</div>
        <p>Cor</p><div className="row">{NOTE_COLORS.map((c) => (
          <button key={c} aria-label={`Cor ${c}`} className="note-swatch" style={{ background: c, outline: color === c ? '3px solid currentColor' : 'none' }} onClick={() => setColor(c)} />))}</div>
        <label>🔔 Lembrete (data e hora, opcional)<input type="datetime-local" value={reminderAt} onChange={(e) => setReminderAt(e.target.value)} /></label>
        <button className="primary big" onClick={save}>{editingId ? 'Salvar alteração' : 'Salvar nota'}</button>
        {editingId && <button className="big" onClick={() => setEditingId(null)}>Cancelar edição</button>}
      </div>
    </>
  )
}

function Fiscal({ master, set, notify }: { master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void }) {
  const [salary, setSalary] = useState('')
  const s = parseMoney(salary)
  return (
    <>
      <div className="card"><h3>🦁 Fiscal PRO</h3>
        <p className="hint">⚠️ Calculadora educativa simples. Tabelas oficiais mudam por ano: confira INSS, IRRF, DAS e teto MEI na fonte oficial (Receita Federal, Meu INSS, Portal do Empreendedor) antes de decidir.</p>
        <label>Salário bruto mensal (R$)<input inputMode="decimal" value={salary} onChange={(e) => setSalary(e.target.value)} placeholder="3.200,00" /></label>
        {s > 0 && <p>Estimativa grosseira de desconto INSS (faixas progressivas, conferir tabela do ano): <b>{brl(Math.round(s * 0.09))}</b> · FGTS (8%, pago pela empresa): <b>{brl(Math.round(s * 0.08))}</b> · 13º mensal provisionado: <b>{brl(Math.round(s / 12))}</b></p>}
      </div>
      <RecList title="🧾 Registros fiscais" hint="DAS, DASN-SIMEI, IR, FGTS, férias, 13º, vales e vencimentos que você cadastrar."
        items={master.fiscal} onChange={(fiscal) => set({ fiscal })} notify={notify} />
    </>
  )
}

function Graficos({ data, master }: { data: AppData; master: MasterData }) {
  return (
    <>
      <div className="card"><WaveChart title="🌊 Saldo ondulado (fluxo acumulado 6 meses)" points={balanceSeries(data)} /></div>
      <div className="card"><FlowBars rows={monthlyFlow(data)} /></div>
      <div className="card"><DonutChart title="🍩 Saldo por banco" items={data.accounts.map((a) => ({ label: a.name, cents: a.balanceCents }))} />
        <p className="hint">Total nas contas: {brl(totalBalance(data.accounts))}</p></div>
      <div className="card"><DonutChart title="🎯 Caixinhas do Kreito" items={data.pots.map((p) => ({ label: `${p.emoji} ${p.name}`, cents: p.savedCents }))} /></div>
      <div className="card"><DonutChart title="📈 Investimentos" items={master.assets.map((a) => ({ label: a.ticker, cents: assetValue(a) }))} /></div>
    </>
  )
}

function Familia({ master, set, notify }: { master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void }) {
  const family = master.family || []
  const [name, setName] = useState(''); const [relation, setRelation] = useState(FAMILY_RELATIONS[2])
  const [birth, setBirth] = useState(''); const [notes, setNotes] = useState(''); const [linkedToId, setLinkedToId] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const save = () => {
    if (!name.trim()) { notify('Escreva o nome da pessoa.'); return }
    const member: FamilyMember = { id: editingId || uid(), name: name.trim(), relation, birth, notes: notes.trim(), linkedToId }
    set({ family: editingId ? family.map((x) => x.id === editingId ? member : x) : [...family, member] })
    setName(''); setBirth(''); setNotes(''); setLinkedToId(''); setEditingId(null)
    notify(editingId ? '🌳 Pessoa atualizada na árvore.' : '🌳 Pessoa adicionada à sua família.')
  }
  const edit = (m: FamilyMember) => { setEditingId(m.id); setName(m.name); setRelation(m.relation); setBirth(m.birth); setNotes(m.notes); setLinkedToId(m.linkedToId) }
  const remove = (m: FamilyMember) => set({ family: family.filter((x) => x.id !== m.id).map((x) => x.linkedToId === m.id ? { ...x, linkedToId: '' } : x) })
  const nameOf = (id: string) => family.find((x) => x.id === id)?.name
  return (
    <>
      <div className="card hero"><small>🌳 Família</small><h2>Árvore Genealógica</h2>
        <p>Só as pessoas que você cadastrar, neste aparelho. Nada inventado.</p></div>
      <div className="card">
        {family.length === 0 && <p className="empty">Ninguém cadastrado ainda. Comece por você ou por quem você quiser.</p>}
        {FAMILY_RELATIONS.map((rel) => {
          const members = family.filter((m) => m.relation === rel)
          if (!members.length) return null
          return (
            <div key={rel}>
              <h3>{rel}</h3>
              {members.map((m) => (
                <div key={m.id} className="txrow recrow family-row">
                  <div className="txmain"><strong>🌿 {m.name}</strong>
                    <small>{m.birth ? `nascimento ${m.birth.split('-').reverse().join('/')}` : 'sem data'}{m.linkedToId && nameOf(m.linkedToId) ? ` · ligado(a) a ${nameOf(m.linkedToId)}` : ''}{m.notes ? ` · ${m.notes}` : ''}</small></div>
                  <div className="row small"><button onClick={() => edit(m)}>Editar</button><button onClick={() => remove(m)}>Excluir</button></div>
                </div>
              ))}
            </div>
          )
        })}
      </div>
      <div className="card">
        <h3>{editingId ? '✏️ Editar pessoa' : '➕ Adicionar pessoa'}</h3>
        <label>Nome<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome completo" /></label>
        <div className="grid2">
          <label>Parentesco<select value={relation} onChange={(e) => setRelation(e.target.value)}>{FAMILY_RELATIONS.map((r) => <option key={r}>{r}</option>)}</select></label>
          <label>Nascimento (opcional)<input type="date" value={birth} onChange={(e) => setBirth(e.target.value)} /></label>
        </div>
        <label>Ligado(a) a<select value={linkedToId} onChange={(e) => setLinkedToId(e.target.value)}>
          <option value="">Ninguém por enquanto</option>
          {family.filter((m) => m.id !== editingId).map((m) => <option key={m.id} value={m.id}>{m.name} ({m.relation})</option>)}
        </select></label>
        <label>Observação<input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opcional" /></label>
        <button className="primary big" onClick={save}>{editingId ? 'Salvar alteração' : 'Adicionar à árvore'}</button>
        {editingId && <button className="big" onClick={() => setEditingId(null)}>Cancelar edição</button>}
      </div>
    </>
  )
}

function Evolution() {
  return (
    <>
      <div className="card hero"><small>🚀 Evolution</small><h2>Versões e Roadmap</h2>
        <p>O que já entrou no app e o plano 2027–2030. Roadmap é plano, não promessa de data.</p></div>
      <div className="card"><h3>🧾 Changelog — o que já entrou</h3>
        {EVOLUTION_VERSIONS.map(([version, title, desc]) => (
          <div key={version} className="txrow recrow"><div className="txmain"><strong>{version} · {title}</strong><small>{desc}</small></div><span>✅</span></div>
        ))}
      </div>
      <div className="card"><h3>🗺️ Roadmap 2027–2030</h3>
        {EVOLUTION_ROADMAP.map(([year, desc]) => (
          <div key={year} className="txrow recrow"><div className="txmain"><strong>{year}</strong><small>{desc}</small></div><span>🔜</span></div>
        ))}
        <p className="hint">Integrações externas só entram com autorização e teste real — nunca simuladas como reais.</p>
      </div>
    </>
  )
}

function Ideias10() { return (<div className="card"><h3>🚀 10 Melhorias dos arquivos 2026-12-13</h3>{MELHORIAS_10.map((m) => <p key={m}>{m}</p>)}</div>) }
function Ideias({ data, master, set, notify }: { data: AppData; master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void }) {
  const sunday = master.delivery.filter((d) => new Date(d.date + 'T12:00:00').getDay() === 0).reduce((s, d) => s + d.amountCents, 0)
  const speak = () => {
    const text = `Resumo da semana, Kleyton. Saldo nas contas ${brl(totalBalance(data.accounts))}. Entregas de domingo registradas ${brl(sunday)}. De moeda em moeda, construindo patrimônio.`
    try { const u = new SpeechSynthesisUtterance(text); u.lang = 'pt-BR'; speechSynthesis.speak(u) } catch { notify(text) }
  }
  return (
    <>
      <div className="card hero"><small>💡 Novidades</small><h2>10 Ideias Novas</h2><p>Toque para marcar as que você já usa. Tudo local, sem inventar dados.</p></div>
      {NEW_IDEAS.map(([id, name, desc]) => (
        <div key={id} className="card txrow"><div className="txmain"><strong>{name}</strong><small>{desc}</small>
          {id === 'domingo' && <small>Domingos registrados: {brl(sunday)} de R$ 135,00</small>}
          {id === 'resumo' && <button onClick={speak}>🎧 Ouvir resumo</button>}
        </div>
          <button className={master.ideasDone.includes(id) ? 'primary' : ''} onClick={() => set({ ideasDone: master.ideasDone.includes(id) ? master.ideasDone.filter((x) => x !== id) : [...master.ideasDone, id] })}>
            {master.ideasDone.includes(id) ? '✓ Usando' : 'Usar'}</button></div>
      ))}
      <RecList title="🏆 Diário de Vitórias" hint="Uma vitória por dia." items={master.diary} onChange={(diary) => set({ diary })} notify={notify} amountLabel="Valor (opcional)" statuses={['vitória']} />
      <RecList title="✈️ Modo Viagem" hint="Orçamento e gastos da viagem separados do mês." items={master.travel} onChange={(travel) => set({ travel })} notify={notify} />
    </>
  )
}

function PainelMei({ master, set, notify }: { master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void }) {
  const [limite, setLimite] = useState(() => localStorage.getItem('kr-mei-limite') || '')
  const [das, setDas] = useState(() => localStorage.getItem('kr-mei-das') || '')
  const comissoes = master.achadinhos.reduce((a, i) => a + i.amountCents, 0)
  const limiteCents = parseMoney(limite)
  const pct = limiteCents > 0 ? Math.min(100, Math.round((comissoes / limiteCents) * 100)) : 0
  return (<>
    <div className="card hero"><small>🦁 Painel MEI</small><h2>Termômetro do limite</h2>
      <p>Comissões Achadinhos registradas: <b>{brl(comissoes)}</b>. Confira o teto oficial do ano no Portal do Empreendedor — não uso valor de imagem como real.</p>
      <div className="bar"><span style={{ width: pct + '%' }} /></div><p>{pct}% do limite informado</p>
      <label>Limite MEI anual informado por você (R$)<input inputMode="decimal" value={limite} onChange={(e) => { setLimite(e.target.value); localStorage.setItem('kr-mei-limite', e.target.value) }} placeholder="Confira o teto oficial" /></label>
      <label>DAS mensal (R$)<input inputMode="decimal" value={das} onChange={(e) => { setDas(e.target.value); localStorage.setItem('kr-mei-das', e.target.value) }} placeholder="Valor do seu DAS" /></label>
      <p className="hint">DAS vence todo mês (geralmente dia 20) — confirme no PGMEI oficial. Bancos: Nubank · Itaú · Caixa · Mercado Pago.</p>
    </div>
    <AchadinhosLinks />
    <RecList title="🛍️ Achadinhos — comissões" hint="Registre cada comissão recebida/pendente (Shopee, Mercado Livre, TikTok Shop). Soma alimenta o termômetro MEI acima." items={master.achadinhos} onChange={(achadinhos) => set({ achadinhos })} notify={notify} />
  </>)
}
function Exportacao({ data, master, notify }: { data: AppData; master: MasterData; notify: (m: string) => void }) {
  const baixar = (nome: string, conteudo: string, tipo: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo })); a.download = nome; a.click(); URL.revokeObjectURL(a.href); notify('💾 Arquivo baixado!') }
  const csv = 'descricao;categoria;valor;data;pago\n' + data.txs.map((t) => [t.description, t.category, (t.amountCents / 100).toFixed(2).replace('.', ','), t.date, t.paid ? 'sim' : 'nao'].join(';')).join('\n')
  return <div className="card"><h3>💾 Central de Exportação e Backup</h3>
    <p className="hint">Backup completo também em Ajustes. Aqui: exportação rápida dos seus dados reais deste aparelho.</p>
    <div className="row">
      <button className="primary" onClick={() => baixar('financekr-backup.json', JSON.stringify({ data, master }, null, 2), 'application/json')}>Backup JSON</button>
      <button onClick={() => baixar('financekr-lancamentos.csv', csv, 'text/csv')}>Lançamentos CSV</button>
      <button onClick={() => baixar('financekr-resumo.txt', `Contas: ${data.accounts.length} · Lançamentos: ${data.txs.length} · Caixinhas: ${data.pots.length}`, 'text/plain')}>Resumo TXT</button>
    </div></div>
}
function GeradorOfertas({ notify }: { notify: (m: string) => void }) {
  const [produto, setProduto] = useState(''); const [preco, setPreco] = useState(''); const [link, setLink] = useState('')
  const texto = produto ? `🔥 ${produto}${preco ? ' por ' + preco : ''}!\n👉 ${link || 'link de afiliado aqui'}\n⚠️ Link de afiliado: posso ganhar comissão, sem custo extra pra você.` : ''
  return <><AchadinhosLinks /><div className="card"><h3>🔗 Gerador de Ofertas e Links IA</h3>
    <label>Produto<input value={produto} onChange={(e) => setProduto(e.target.value)} placeholder="Nome do achadinho" /></label>
    <label>Preço (confira na loja)<input value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="R$ 19,00" /></label>
    <label>Seu link de afiliado<input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Cole seu link Shopee/TikTok/Mercado Livre" /></label>
    {texto && <><pre className="oferta-texto">{texto}</pre><button className="primary" onClick={() => { void navigator.clipboard?.writeText(texto); notify('📋 Oferta copiada!') }}>Copiar oferta</button></>}
    <p className="hint">Preço e comissão só os reais da loja — nada inventado.</p></div></>
}
function EducacaoHub() {
  return <div className="card"><h3>🎧 Educação Hub — cursos e audiolivros</h3>
    <p className="hint">Cursos completos na seção KR Academy. Audiolivros e leitura gratuitos oficiais:</p>
    <div className="row">
      <a className="btnlink" href="https://librivox.org" target="_blank" rel="noreferrer">🎧 LibriVox</a>
      <a className="btnlink" href="https://www.gutenberg.org" target="_blank" rel="noreferrer">📚 Gutenberg</a>
      <a className="btnlink" href="https://www.dominiopublico.gov.br" target="_blank" rel="noreferrer">🇧🇷 Domínio Público</a>
      <a className="btnlink" href="https://www.ev.org.br" target="_blank" rel="noreferrer">🎓 Fundação Bradesco</a>
      <a className="btnlink" href="https://sebrae.com.br" target="_blank" rel="noreferrer">🚀 Sebrae</a>
    </div>
    <p className="hint">👻 Gasparzinho OCR/voz: scanner de comprovante e comando de voz completos dependem de integração autorizada; hoje o lançamento rápido por texto no Gasparzinho já funciona. Bancos do hub: Nubank · Itaú · Caixa · Mercado Pago.</p></div>
}
