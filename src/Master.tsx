import { useMemo, useState } from 'react'
import { applyTxToAccounts, brl, parseMoney, playMoneySound, todayISO, totalBalance, uid, type AppData, type Tx } from './lib'
import {
  COURSES, KM_BANDS, LIBRARY_LINKS, NEW_IDEAS, assetValue, balanceSeries, deliveryProfit,
  dividendsTotal, marketByStore, marketTotal, monthlyFlow, portfolioTotal,
  type Asset, type MarketItem, type MasterData, type Rec,
} from './master'
import { DonutChart, FlowBars, WaveChart } from './Charts'

type Section = 'hub' | 'apartamento' | 'mercado' | 'investimentos' | 'empresa' | 'saude' | 'academy' | 'fiscal' | 'agenda' | 'ideias' | 'graficos'
const SECTIONS: [Section, string, string][] = [
  ['apartamento', '🏢', 'Apartamento + Condomínio'], ['mercado', '🛒', 'Mercado'],
  ['investimentos', '📈', 'Investimentos'], ['empresa', '🏍️', 'Empresa · Delivery · Achadinhos'],
  ['saude', '❤️', 'Saúde, Fitness e Academia'], ['academy', '🎓', 'KR Academy + Biblioteca'],
  ['fiscal', '🦁', 'Fiscal PRO'], ['agenda', '📅', 'Organização e Agenda'],
  ['graficos', '🌊', 'Gráficos de Banco e Saldo'], ['ideias', '💡', '10 Ideias Novas'],
]

export default function Master({ data, setData, master, setMaster, sound, notify }: {
  data: AppData; setData: (d: AppData) => void; master: MasterData; setMaster: (m: MasterData) => void
  sound: boolean; notify: (m: string) => void
}) {
  const [section, setSection] = useState<Section>('hub')
  const set = (patch: Partial<MasterData>) => setMaster({ ...master, ...patch })
  if (section !== 'hub') {
    return (
      <section>
        <button onClick={() => setSection('hub')}>← Departamentos MASTER</button>
        {section === 'apartamento' && <Apartamento data={data} setData={setData} master={master} set={set} notify={notify} />}
        {section === 'mercado' && <Mercado data={data} setData={setData} master={master} set={set} notify={notify} />}
        {section === 'investimentos' && <Investimentos master={master} set={set} notify={notify} />}
        {section === 'empresa' && <Empresa master={master} set={set} notify={notify} />}
        {section === 'saude' && <Saude master={master} set={set} notify={notify} />}
        {section === 'academy' && <Academy master={master} set={set} notify={notify} />}
        {section === 'fiscal' && <Fiscal master={master} set={set} notify={notify} />}
        {section === 'agenda' && <RecList title="📅 Organização e Agenda" hint="Contas, metas, treino, estudos, dividendos e compromissos. Valor opcional (0 = só lembrete)."
          items={master.agenda} onChange={(agenda) => set({ agenda })} notify={notify} amountLabel="Valor (R$, opcional)" />}
        {section === 'graficos' && <Graficos data={data} master={master} />}
        {section === 'ideias' && <Ideias data={data} master={master} set={set} notify={notify} />}
      </section>
    )
  }
  return (
    <section>
      <div className="card hero"><small>💎 MASTER 2027–2030</small><h2>Departamentos</h2>
        <p>Tudo do seu documento que dá para usar aqui, com seus dados reais. O que depende de integração ou recuperação original fica marcado como pendente, nunca fingido.</p></div>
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
  const condoTotal = master.condo.reduce((s, i) => s + i.amountCents, 0)
  const payCondo = (rec: Rec) => {
    if (!master.condoOccupied) { notify('🏢 Ainda não ocupado: não lanço cobrança antes da ocupação, como você pediu.'); return }
    if (rec.status === 'pago') { notify('Essa cobrança já foi paga e lançada uma única vez.'); return }
    const tx: Tx = { id: uid(), type: 'despesa', description: `Condomínio: ${rec.title}`, category: 'Apartamento', amountCents: rec.amountCents, date: todayISO(), paid: true, createdAt: new Date().toISOString() }
    setData({ ...data, txs: [tx, ...data.txs], accounts: applyTxToAccounts(data.accounts, tx, 1) })
    set({ condo: master.condo.map((x) => x.id === rec.id ? { ...x, status: 'pago' } : x) })
    notify('✅ Pago e lançado uma única vez em Minhas Despesas.')
  }
  return (
    <>
      <div className="card hero"><small>🏠 Griffe Club Sapopemba · 38,2 m²</small><h2>Apartamento</h2>
        <p>CAIXA PRICE 420 meses e INCC são referências do MASTER a confirmar no contrato. Valores privados só entram se você cadastrar.</p></div>
      <RecList title="🧱 Obra, entrada e parcelas" hint="Entrada, parcelas, juros de obra separados dos pós-chaves, documentação, reforma por cômodo."
        items={master.apartment} onChange={(apartment) => set({ apartment })} notify={notify} />
      <div className="card">
        <h3>🏢 KR Condomínio</h3>
        <p className="hint">Taxa mensal <b>estimada</b> (não é cobrança confirmada). Edite quando tiver o boleto real. Sem duplicar serviços inclusos na taxa.</p>
        <label>Taxa estimada (R$/mês)<input inputMode="decimal" defaultValue={(master.condoFeeCents / 100).toFixed(2).replace('.', ',')}
          onChange={(e) => set({ condoFeeCents: parseMoney(e.target.value) })} /></label>
        <label className="check"><input type="checkbox" checked={master.condoOccupied} onChange={(e) => set({ condoOccupied: e.target.checked })} /> Já estou morando (ocupado)</label>
        <p>Estimativa anual: <b>{brl(master.condoFeeCents * 12)}</b> · cobranças cadastradas: <b>{brl(condoTotal)}</b></p>
        {master.condo.map((i) => (
          <div key={i.id} className="txrow recrow"><div className="txmain"><strong>{i.title}</strong><small>{i.date.split('-').reverse().join('/')} · {i.status}</small></div>
            <div className="txside"><b>{brl(i.amountCents)}</b><div className="row small"><button onClick={() => payCondo(i)}>Pagar e lançar</button>
              <button onClick={() => set({ condo: master.condo.filter((x) => x.id !== i.id) })}>Excluir</button></div></div></div>
        ))}
      </div>
      <RecList title="🧾 Cobranças do condomínio" hint="Taxa, água, gás, energia comum, fundo de reserva, manutenção, portaria, limpeza, extraordinárias — conforme boleto."
        items={[]} onChange={(r) => set({ condo: [...r, ...master.condo] })} notify={notify} />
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
    const tx: Tx = { id: uid(), type: 'despesa', description: 'Mercado (lista)', category: 'Mercado', amountCents: total, date: todayISO(), paid: true, createdAt: new Date().toISOString() }
    setData({ ...data, txs: [tx, ...data.txs] }); notify(`🧾 Lançamento único de ${brl(total)} em Mercado.`)
  }
  return (
    <div className="card">
      <h3>🛒 Mercado</h3>
      <p className="hint">Lista semanal/mensal com preço e mercado para comparar. Orçamento histórico de R$ 776,69 do MASTER é referência a conferir, não meta imposta.</p>
      <p>Total da lista: <b>{brl(total)}</b></p>
      {byStore.length > 1 && <p>Comparando: {byStore.map((s) => `${s.store} ${brl(s.cents)}`).join(' · ')} — mais barato: <b className="green">{byStore[0].store}</b></p>}
      {master.market.length === 0 && <p className="empty">Lista vazia. Adicione o primeiro item.</p>}
      {master.market.map((i) => (
        <div key={i.id} className="txrow recrow">
          <label className="check"><input type="checkbox" checked={i.bought} onChange={() => set({ market: master.market.map((x) => x.id === i.id ? { ...x, bought: !x.bought } : x) })} />
            <span style={{ textDecoration: i.bought ? 'line-through' : 'none' }}>{i.name} × {i.qty}{i.store ? ` · ${i.store}` : ''}</span></label>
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
      <p className="hint">Scanner de nota fiscal: pendente de OCR autorizado com revisão — não simulo leitura.</p>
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

function Empresa({ master, set, notify }: { master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void }) {
  const [km, setKm] = useState('16'); const [gross, setGross] = useState('')
  const profit = deliveryProfit(parseMoney(gross), parseFloat(km.replace(',', '.')) || 0)
  return (
    <>
      <RecList title="🏢 Empresa — vales e Pix" hint="Vales separados dos gastos comuns, Pix da empresa, diárias. Desconto em folha só se aplicável; não presumo CLT."
        items={master.empresa} onChange={(empresa) => set({ empresa })} notify={notify} />
      <div className="card"><h3>🏍️ Delivery e Moto SH 150i — calculadora</h3>
        <p className="hint">Custos editáveis do MASTER: combustível R$ 0,20/km + manutenção R$ 0,20/km. Faixas: baixo R$ 1,10 · médio R$ 1,50 · cheio R$ 1,90 por km.</p>
        <div className="grid2"><label>Km total (retirada + entrega)<input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} /></label>
          <label>Valor da corrida (R$)<input inputMode="decimal" value={gross} onChange={(e) => setGross(e.target.value)} placeholder="24,00" /></label></div>
        <p>Faixas para esse km: {KM_BANDS.map((b, i) => `${['baixo','médio','cheio'][i]} ${brl(Math.round(b * (parseFloat(km.replace(',', '.')) || 0)))}`).join(' · ')}</p>
        {parseMoney(gross) > 0 && <p>Custo estimado {brl(profit.costCents)} · <b>lucro {brl(profit.netCents)}</b> ({brl(profit.perKmCents)}/km)</p>}
        <p className="hint">GPS ao vivo e jornada com mapa: pendente de autorização de localização. Moto nunca conta como passos.</p></div>
      <RecList title="🛵 Corridas e bicos" hint="iFood, 99, Lalamove, Uber Envios, Rappi, Mercado Envios, Shopee, Loggi, Keeta e particulares. Repasse não duplica receita: lance a receita uma vez em Lançar."
        items={master.delivery} onChange={(delivery) => set({ delivery })} notify={notify} amountLabel="Ganho bruto (R$)" />
      <RecList title="🛍️ KR Achadinhos PRO" hint="Comissões Shopee, Mercado Livre e TikTok Shop registradas por você. Links e catálogo ficam no site Achadinhos."
        items={master.achadinhos} onChange={(achadinhos) => set({ achadinhos })} notify={notify} amountLabel="Comissão (R$)" />
    </>
  )
}

function Saude({ master, set, notify }: { master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void }) {
  const pct = Math.min(100, Math.round((master.waterMl / Math.max(1, master.bottleMl * 4)) * 100))
  return (
    <>
      <div className="card"><h3>💧 Hidratação</h3>
        <p>Garrafa de {master.bottleMl} ml (editável) · hoje: <b>{master.waterMl} ml</b> ({pct}% de 4 garrafas)</p>
        <div className="bar"><span style={{ width: `${pct}%` }} /></div>
        <div className="row"><button className="primary" onClick={() => set({ waterMl: master.waterMl + master.bottleMl })}>+ 1 garrafa</button>
          <button onClick={() => set({ waterMl: 0 })}>Zerar dia</button></div>
        <label>Tamanho da garrafa (ml)<input inputMode="numeric" defaultValue={master.bottleMl}
          onChange={(e) => set({ bottleMl: parseInt(e.target.value) || 710 })} /></label></div>
      <RecList title="❤️ Saúde e Fitness 24H" hint="Peso, medidas, passos, sono, suplementos — registro manual. Sem diagnóstico. Relógio/balança/Apple Saúde: pendente de autorização e teste real."
        items={master.health} onChange={(health) => set({ health })} notify={notify} amountLabel="Valor (ex.: peso kg ×100)" statuses={['registrado']} />
      <RecList title="💪 Academia — treinos A–E" hint="Treino pertence à data em que começou, mesmo passando da meia-noite. Anote séries, cargas e repetições na observação."
        items={master.workouts} onChange={(workouts) => set({ workouts })} notify={notify} amountLabel="Carga total (kg, opcional)" statuses={['feito', 'planejado']} />
    </>
  )
}

function Academy({ master, set, notify }: { master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void }) {
  const [open, setOpen] = useState<string | null>(null)
  const toggle = (courseId: string, idx: number) => {
    const cur = master.courses[courseId]?.doneModules || []
    const done = cur.includes(idx) ? cur.filter((i) => i !== idx) : [...cur, idx]
    set({ courses: { ...master.courses, [courseId]: { doneModules: done } } })
    if (!cur.includes(idx)) notify('🎓 Módulo concluído! Progresso salvo.')
  }
  const totalModules = COURSES.reduce((s, c) => s + c.modules.length, 0)
  const doneModules = Object.values(master.courses).reduce((s, c) => s + c.doneModules.length, 0)
  return (
    <>
      <div className="card hero"><small>🎓 KR Academy Plus</small><h2>{doneModules}/{totalModules} módulos</h2>
        <p>7 cursos originais (77 módulos) + 5 adicionais. Estrutura e progresso reais; aulas completas entram por fases, sem declarar curso pronto só com título.</p>
        <div className="bar"><span style={{ width: `${totalModules ? (doneModules / totalModules) * 100 : 0}%` }} /></div></div>
      {COURSES.map((c) => {
        const done = master.courses[c.id]?.doneModules || []
        return (
          <div key={c.id} className="card">
            <button className="course-head" onClick={() => setOpen(open === c.id ? null : c.id)}>
              <strong>{c.name}{c.hours ? ` · ${c.hours}` : ''}</strong><span>{done.length}/{c.modules.length} {open === c.id ? '▲' : '▼'}</span>
            </button>
            <div className="bar small"><span style={{ width: `${(done.length / c.modules.length) * 100}%` }} /></div>
            {open === c.id && c.modules.map((m, i) => (
              <label key={m} className="check"><input type="checkbox" checked={done.includes(i)} onChange={() => toggle(c.id, i)} /> {i + 1}. {m}</label>
            ))}
          </div>
        )
      })}
      <div className="card"><h3>📚 Biblioteca gratuita oficial</h3>
        <p className="hint">Links oficiais gratuitos — confira sempre no site. Player minimizável e rádio: fase seguinte.</p>
        <div className="row">{LIBRARY_LINKS.map(([name, url]) => <a key={name} className="linkbtn" href={url} target="_blank" rel="noreferrer">{name}</a>)}</div></div>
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
