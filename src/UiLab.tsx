import { useEffect, useMemo, useRef, useState } from 'react'
import { applyTxToAccounts, brl, monthKey, monthTotals, categoryTotals, todayISO, totalBalance, reserveTotal, uid, type AppData } from './lib'
import type { MeuDiaState } from './meudia'
import {
  ROTULO_BOTAO, adiarData, alturasBarras, anelDoDia, buscarGlobal, checklistProgresso,
  countUpValue, fatiasDonut, iniciais, loadUiLab, saveUiLab, simularParcela, swipeAcao,
  type BuscaItem, type EstadoBotao, type UiLabState,
} from './uilab'

/** 🎨 UI Lab KR — as 10 ideias do modelo, funcionando com os dados reais:
 *  1 Lab de componentes · 2 Swipe de contas · 3 Saldo animado ·
 *  4 Slider de simulação · 5 Botões que avisam · 6 Busca global ·
 *  7 Anel do dia · 8 Checklist animada · 9 Quem participa · 10 Gráficos vivos.
 *  Participantes/checklist ficam só neste aparelho. */
export default function UiLab({ data, setData, meuDia, go, notify }: {
  data: AppData; setData: (d: AppData) => void; meuDia: MeuDiaState
  go: (tab: never) => void; notify: (m: string) => void
}) {
  const [state, setState] = useState<UiLabState>(() => loadUiLab())
  const [estadoBotao, setEstadoBotao] = useState<EstadoBotao>('pronto')
  const hoje = todayISO()
  const mes = monthKey(hoje)

  const salvar = (next: UiLabState, aviso?: string) => {
    setState(next)
    setEstadoBotao('salvando')
    window.setTimeout(() => {
      const ok = saveUiLab(next)
      setEstadoBotao(ok ? 'salvo' : 'erro')
      if (ok && aviso) notify(aviso)
      window.setTimeout(() => setEstadoBotao('pronto'), 1800)
    }, 350)
  }

  // ---- 3. Saldo animado ----
  const saldoTotal = totalBalance(data.accounts) + reserveTotal(data.pots)
  const [animado, setAnimado] = useState(0)
  useEffect(() => {
    let raf = 0; const inicio = performance.now()
    const passo = (t: number) => {
      const p = Math.min(1, (t - inicio) / 1100)
      setAnimado(countUpValue(saldoTotal, p))
      if (p < 1) raf = requestAnimationFrame(passo)
    }
    raf = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(raf)
  }, [saldoTotal])

  // ---- 6. Busca global ----
  const [termo, setTermo] = useState('')
  const itensBusca = useMemo<BuscaItem[]>(() => [
    ...([['painel', 'Início'], ['meudia', 'Meu Dia'], ['lancar', 'Lançar despesa/receita'], ['despesas', 'Minhas Despesas'],
      ['carteira', 'Carteira KR'], ['contas', 'Contas e Bancos'], ['caixinhas', 'Caixinhas / Metas'], ['melhorias', 'Melhorias'],
      ['master', 'Departamentos MASTER'], ['planejamento2027', 'Planejamento 2027'], ['ferramentas', 'Ferramentas KR — clima'],
      ['categorias20', '20 Ideias Categorias + Pets'], ['treinosemana', 'Treino Seg–Sex'], ['office', 'Curso Office'],
      ['monetizacao', 'Monetização'], ['krclean', 'KR Clean + Diárias'], ['freelancer', 'Freelancer'], ['taskline', 'Feriados + TaskLine'],
      ['ideiasnovas', '10 Ideias Novas + QR Pix'], ['adm', 'Área Adm'], ['ajustes', 'Ajustes e Temas'], ['uilab', 'UI Lab KR']]
      .map(([tab, titulo]) => ({ id: `f-${tab}`, titulo, detalhe: 'função do app', tipo: 'funcao' as const, tab }))),
    ...data.accounts.map((a) => ({ id: `c-${a.id}`, titulo: a.name, detalhe: `conta · ${brl(a.balanceCents)}`, tipo: 'conta' as const, tab: 'contas' })),
    ...data.pots.map((p) => ({ id: `m-${p.id}`, titulo: p.name, detalhe: `meta · ${brl(p.savedCents)} de ${brl(p.goalCents)}`, tipo: 'meta' as const, tab: 'caixinhas' })),
    ...data.txs.slice(-80).map((t) => ({ id: `l-${t.id}`, titulo: t.description, detalhe: `${t.category} · ${brl(t.amountCents)} · ${t.date.split('-').reverse().join('/')}`, tipo: 'lancamento' as const, tab: 'despesas' })),
  ], [data])
  const resultados = buscarGlobal(itensBusca, termo)

  // ---- 2. Swipe de contas (despesas a vencer, mais perto primeiro) ----
  const pendentes = useMemo(() => data.txs
    .filter((t) => t.type === 'despesa' && !t.paid)
    .sort((a, b) => (a.dueDate || a.date).localeCompare(b.dueDate || b.date))
    .slice(0, 8), [data.txs])
  const [arrasto, setArrasto] = useState<{ id: string; dx: number } | null>(null)
  const inicioX = useRef(0)
  const soltarSwipe = (id: string) => {
    const dx = arrasto?.id === id ? arrasto.dx : 0
    setArrasto(null)
    const acao = swipeAcao(dx)
    if (acao === 'nenhuma') return
    const tx = data.txs.find((t) => t.id === id)
    if (!tx) return
    if (acao === 'paguei') {
      const paga = { ...tx, paid: true }
      setData({ ...data, txs: data.txs.map((t) => (t.id === id ? paga : t)), accounts: applyTxToAccounts(applyTxToAccounts(data.accounts, tx, -1), paga, 1) })
      notify(`✅ ${tx.description} marcada como paga (${brl(tx.amountCents)}).`)
    } else {
      const nova = adiarData(tx.dueDate || tx.date)
      setData({ ...data, txs: data.txs.map((t) => (t.id === id ? { ...t, dueDate: nova } : t)) })
      notify(`⏰ ${tx.description} adiada pra ${nova.split('-').reverse().join('/')}.`)
    }
  }

  // ---- 4. Slider de simulação ----
  const [simValor, setSimValor] = useState(5000)
  const [simTaxa, setSimTaxa] = useState(2)
  const [simMeses, setSimMeses] = useState(12)
  const sim = simularParcela(simValor * 100, simTaxa, simMeses)

  // ---- 7. Anel do dia ----
  const aguaHoje = meuDia.water[hoje] || 0
  const treinoHoje = (meuDia.habits[hoje] || []).includes('exercicio')
  const gastoHoje = data.txs.filter((t) => t.type === 'despesa' && t.date === hoje).reduce((s, t) => s + t.amountCents, 0)
  const [limiteDia, setLimiteDia] = useState(100)
  const anel = anelDoDia(aguaHoje, 2000, treinoHoje, gastoHoje, limiteDia * 100)
  const R = 52; const CIRC = 2 * Math.PI * R

  // ---- 8. Checklist ----
  const [novoItem, setNovoItem] = useState('')
  const progresso = checklistProgresso(state.checklist)
  const [confete, setConfete] = useState(0)

  // ---- 9. Quem participa ----
  const [nomePart, setNomePart] = useState('')
  const [papelPart, setPapelPart] = useState('')
  const fotoRef = useRef<HTMLInputElement>(null)
  const [fotoPart, setFotoPart] = useState('')
  const lerFoto = (file: File) => {
    const img = new Image()
    img.onload = () => {
      const lado = 160; const c = document.createElement('canvas'); c.width = lado; c.height = lado
      const ctx = c.getContext('2d'); if (!ctx) return
      const escala = Math.max(lado / img.width, lado / img.height)
      ctx.drawImage(img, (lado - img.width * escala) / 2, (lado - img.height * escala) / 2, img.width * escala, img.height * escala)
      setFotoPart(c.toDataURL('image/jpeg', 0.8)); URL.revokeObjectURL(img.src)
    }
    img.src = URL.createObjectURL(file)
  }

  // ---- 10. Gráficos vivos ----
  const mesesGrafico = useMemo(() => {
    const base = new Date(`${hoje}T12:00:00`)
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(base.getFullYear(), base.getMonth() - (5 - i), 1)
      const chave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const tot = monthTotals(data.txs, chave)
      return { rotulo: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), despesas: tot.despesas, receitas: tot.receitas }
    })
  }, [data.txs, hoje])
  const alturas = alturasBarras(mesesGrafico.map((m) => m.despesas))
  const donut = fatiasDonut(categoryTotals(data.txs, mes).map((c) => ({ nome: c.category, valorCents: c.cents }))).slice(0, 5)
  const cores = ['#f5c518', '#38bdf8', '#f472b6', '#4ade80', '#a78bfa']
  let acumulado = 0
  const donutFundo = donut.length
    ? `conic-gradient(${donut.map((f, i) => { const ini = acumulado; acumulado += f.pct; return `${cores[i % cores.length]} ${ini}% ${acumulado}%` }).join(', ')})`
    : 'conic-gradient(#334155 0% 100%)'

  const [temaLab, setTemaLab] = useState(0)
  const temasLab = [
    { nome: '👑 Ouro KR', fundo: 'linear-gradient(135deg,#3a2c00,#141000)', cor: '#f5c518' },
    { nome: '🌴 Miami Neon', fundo: 'linear-gradient(135deg,#2b0057,#001a33)', cor: '#ff2e9a' },
    { nome: '💚 Verde Dinheiro', fundo: 'linear-gradient(135deg,#00331a,#001a0d)', cor: '#4ade80' },
    { nome: '💜 Roxo Royal', fundo: 'linear-gradient(135deg,#2a0057,#12002b)', cor: '#a78bfa' },
  ]

  return (
    <section>
      <style>{`
        @keyframes kr-sobe { from { transform: translateY(14px); opacity: 0 } to { transform: none; opacity: 1 } }
        @keyframes kr-gira { from { transform: rotate(-90deg) scale(.85); opacity: 0 } to { transform: rotate(0) scale(1); opacity: 1 } }
        @keyframes kr-barra { from { height: 0 } }
        @keyframes kr-confete { 0% { transform: translateY(0) rotate(0); opacity: 1 } 100% { transform: translateY(-70px) rotate(300deg); opacity: 0 } }
        .uilab-card { animation: kr-sobe .45s ease both }
        .uilab-swipe { touch-action: pan-y; user-select: none; cursor: grab }
        .uilab-check { transition: all .3s ease }
        .uilab-confete { position: absolute; font-size: 20px; animation: kr-confete .9s ease-out both; pointer-events: none }
      `}</style>
      <h2>🎨 UI Lab KR — 10 ideias funcionando</h2>
      <p className="hint">Tudo com seus dados reais. Participantes e checklist ficam só neste aparelho.</p>

      {/* 6. Busca global */}
      <div className="card uilab-card">
        <h3>🔎 Busca global</h3>
        <input aria-label="Buscar função, conta ou lançamento" placeholder="Ex.: treino, Nubank, meta, Netflix…"
          value={termo} onChange={(e) => setTermo(e.target.value)} style={{ width: '100%', minHeight: 52, fontSize: 17 }} />
        {termo.trim().length >= 2 && (resultados.length
          ? resultados.map((r) => (
            <button key={r.id} style={{ display: 'block', width: '100%', textAlign: 'left', minHeight: 52, marginTop: 8 }}
              onClick={() => go(r.tab as never)}>
              <strong>{r.titulo}</strong><br /><small>{r.detalhe}</small>
            </button>))
          : <p className="hint">Nada achei com “{termo}”. Tenta outra palavra.</p>)}
      </div>

      {/* 3. Saldo animado + 5. Botões que avisam */}
      <div className="card uilab-card" style={{ textAlign: 'center' }}>
        <h3>💰 Saldo animado</h3>
        <p className="hint">Contas + caixinhas, contando ao abrir</p>
        <strong style={{ fontSize: 38 }}>{brl(animado)}</strong>
        <div style={{ marginTop: 12 }}>
          <button className="primary" style={{ minHeight: 52, padding: '0 22px', fontSize: 16 }}
            onClick={() => salvar(state, '✅ UI Lab salvo neste aparelho.')}>{ROTULO_BOTAO[estadoBotao]}</button>
          <p className="hint">Botão que avisa: salvando → salvo ✓ (ou erro, sem dúvida).</p>
        </div>
      </div>

      {/* 7. Anel do dia */}
      <div className="card uilab-card" style={{ textAlign: 'center' }}>
        <h3>⭕ Anel do dia</h3>
        <svg width="150" height="150" viewBox="0 0 130 130" role="img" aria-label={`Dia ${anel.pct}% completo`}>
          <circle cx="65" cy="65" r={R} fill="none" stroke="#334155" strokeWidth="13" />
          <circle cx="65" cy="65" r={R} fill="none" stroke="#4ade80" strokeWidth="13" strokeLinecap="round"
            strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - anel.pct / 100)}
            transform="rotate(-90 65 65)" style={{ transition: 'stroke-dashoffset .8s ease' }} />
          <text x="65" y="72" textAnchor="middle" fontSize="30" fontWeight="800" fill="currentColor">{anel.pct}%</text>
        </svg>
        <p>💧 Água {aguaHoje}ml de 2000ml ({anel.aguaPct}%) · 🏋️ Treino {treinoHoje ? 'feito ✅' : 'ainda não'} · 🛒 Gasto hoje {brl(gastoHoje)}</p>
        <label>Limite de gasto do dia: <strong>{brl(limiteDia * 100)}</strong>
          <input type="range" min={20} max={500} step={10} value={limiteDia} aria-label="Limite de gasto do dia"
            onChange={(e) => setLimiteDia(Number(e.target.value))} style={{ width: '100%', minHeight: 44 }} /></label>
        <p className="hint">Água e treino vêm do ☀️ Meu Dia. Marca lá que o anel enche aqui.</p>
      </div>

      {/* 2. Swipe de contas */}
      <div className="card uilab-card">
        <h3>👉 Swipe de contas</h3>
        <p className="hint">Arraste a conta: <strong>direita = paguei ✅</strong> · <strong>esquerda = adiar 7 dias ⏰</strong></p>
        {pendentes.length === 0 && <p>🎉 Nenhuma conta pendente. Tudo pago!</p>}
        {pendentes.map((t) => {
          const dx = arrasto?.id === t.id ? arrasto.dx : 0
          return (
            <div key={t.id} className="uilab-swipe" role="button" tabIndex={0}
              aria-label={`${t.description}, ${brl(t.amountCents)}. Arraste pra direita se pagou, esquerda pra adiar.`}
              style={{
                transform: `translateX(${dx}px) rotate(${dx / 40}deg)`,
                background: dx > 30 ? 'rgba(74,222,128,.25)' : dx < -30 ? 'rgba(245,197,24,.25)' : 'rgba(148,163,184,.12)',
                borderRadius: 14, padding: 14, marginTop: 10, transition: arrasto ? 'none' : 'transform .25s ease',
              }}
              onPointerDown={(e) => { inicioX.current = e.clientX; setArrasto({ id: t.id, dx: 0 }) }}
              onPointerMove={(e) => { if (arrasto?.id === t.id) setArrasto({ id: t.id, dx: e.clientX - inicioX.current }) }}
              onPointerUp={() => soltarSwipe(t.id)} onPointerCancel={() => setArrasto(null)}>
              <strong>{dx > 30 ? '✅ Paguei' : dx < -30 ? '⏰ Adiar' : t.description}</strong>
              <div>{brl(t.amountCents)} · vence {(t.dueDate || t.date).split('-').reverse().join('/')} · {t.category}</div>
            </div>
          )
        })}
      </div>

      {/* 4. Slider de simulação */}
      <div className="card uilab-card">
        <h3>🎚️ Slider de simulação</h3>
        <label>Valor: <strong>{brl(simValor * 100)}</strong>
          <input type="range" min={500} max={50000} step={500} value={simValor} aria-label="Valor da simulação"
            onChange={(e) => setSimValor(Number(e.target.value))} style={{ width: '100%', minHeight: 44 }} /></label>
        <label>Taxa ao mês: <strong>{simTaxa.toFixed(1).replace('.', ',')}%</strong>
          <input type="range" min={0} max={10} step={0.1} value={simTaxa} aria-label="Taxa mensal"
            onChange={(e) => setSimTaxa(Number(e.target.value))} style={{ width: '100%', minHeight: 44 }} /></label>
        <label>Prazo: <strong>{simMeses} meses</strong>
          <input type="range" min={2} max={60} step={1} value={simMeses} aria-label="Prazo em meses"
            onChange={(e) => setSimMeses(Number(e.target.value))} style={{ width: '100%', minHeight: 44 }} /></label>
        <p style={{ fontSize: 19 }}>Parcela: <strong>{brl(sim.parcelaCents)}</strong> · Total: <strong>{brl(sim.totalCents)}</strong> · Juros: <strong>{brl(sim.jurosCents)}</strong></p>
        <p className="hint">Estimativa PRICE pra comparar antes de fechar. O banco confirma o valor exato.</p>
      </div>

      {/* 10. Gráficos vivos */}
      <div className="card uilab-card">
        <h3>📊 Gráficos vivos</h3>
        <p className="hint">Despesas dos últimos 6 meses (barras crescendo)</p>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 130 }}>
          {mesesGrafico.map((m, i) => (
            <div key={m.rotulo + i} style={{ flex: 1, textAlign: 'center' }}>
              <div title={`${m.rotulo}: ${brl(m.despesas)}`} style={{
                height: `${alturas[i]}%`, minHeight: m.despesas ? 6 : 2, borderRadius: '8px 8px 0 0',
                background: 'linear-gradient(180deg,#38bdf8,#2563eb)', animation: `kr-barra .7s ${i * 0.08}s ease both`,
              }} />
              <small>{m.rotulo}</small>
            </div>
          ))}
        </div>
        <p className="hint" style={{ marginTop: 14 }}>Pra onde foi o dinheiro neste mês (donut girando ao abrir)</p>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div role="img" aria-label="Gráfico de categorias do mês" style={{
            width: 130, height: 130, borderRadius: '50%', background: donutFundo,
            WebkitMask: 'radial-gradient(circle, transparent 56%, #000 57%)', mask: 'radial-gradient(circle, transparent 56%, #000 57%)',
            animation: 'kr-gira .8s ease both',
          }} />
          <div>
            {donut.length === 0 && <p className="hint">Sem despesas neste mês ainda.</p>}
            {donut.map((f, i) => (
              <p key={f.nome} style={{ margin: '4px 0' }}><span style={{ color: cores[i % cores.length] }}>●</span> {f.nome}: <strong>{brl(f.valorCents)}</strong> ({f.pct}%)</p>
            ))}
          </div>
        </div>
      </div>

      {/* 8. Checklist animada */}
      <div className="card uilab-card" style={{ position: 'relative', overflow: 'hidden' }}>
        <h3>✅ Checklist animada</h3>
        <p className="hint">{progresso.feitos} de {progresso.total} feitos ({progresso.pct}%)</p>
        <div style={{ height: 12, borderRadius: 8, background: 'rgba(148,163,184,.25)' }}>
          <div style={{ height: '100%', width: `${progresso.pct}%`, borderRadius: 8, background: '#4ade80', transition: 'width .5s ease' }} />
        </div>
        {confete > 0 && ['🎉', '⭐', '👻', '💎', '🔥'].map((e, i) => (
          <span key={`${confete}-${i}`} className="uilab-confete" style={{ left: `${12 + i * 18}%`, bottom: 30, animationDelay: `${i * 0.07}s` }}>{e}</span>
        ))}
        {state.checklist.map((item) => (
          <div key={item.id} style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 10 }}>
            <button className="uilab-check" aria-label={`${item.feito ? 'Desmarcar' : 'Marcar'} ${item.texto}`}
              style={{ minWidth: 52, minHeight: 52, fontSize: 22, borderRadius: 14, background: item.feito ? '#4ade80' : 'rgba(148,163,184,.2)' }}
              onClick={() => {
                const next = { ...state, checklist: state.checklist.map((c) => (c.id === item.id ? { ...c, feito: !c.feito } : c)) }
                if (!item.feito) setConfete(Date.now())
                salvar(next)
              }}>{item.feito ? '✓' : ''}</button>
            <span style={{ flex: 1, fontSize: 17, textDecoration: item.feito ? 'line-through' : 'none', opacity: item.feito ? 0.6 : 1 }}>{item.texto}</span>
            <button aria-label={`Apagar ${item.texto}`} style={{ minWidth: 48, minHeight: 48 }}
              onClick={() => salvar({ ...state, checklist: state.checklist.filter((c) => c.id !== item.id) })}>🗑️</button>
          </div>
        ))}
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <input aria-label="Novo item da checklist" placeholder="Novo item… ex.: pagar a luz" value={novoItem}
            onChange={(e) => setNovoItem(e.target.value)} style={{ flex: 1, minHeight: 52, fontSize: 16 }} />
          <button className="primary" style={{ minHeight: 52, padding: '0 18px' }} onClick={() => {
            if (!novoItem.trim()) { notify('Escreve o item primeiro.'); return }
            salvar({ ...state, checklist: [...state.checklist, { id: uid(), texto: novoItem.trim(), feito: false }] }, '✅ Item adicionado.')
            setNovoItem('')
          }}>Adicionar</button>
        </div>
      </div>

      {/* 9. Quem participa */}
      <div className="card uilab-card">
        <h3>👨‍👩‍👧 Quem participa</h3>
        {state.participantes.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', margin: '10px 0' }}>
            {state.participantes.slice(0, 6).map((p, i) => (
              p.foto
                ? <img key={p.id} src={p.foto} alt={p.nome} style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', marginLeft: i ? -14 : 0, border: '2px solid #0f172a' }} />
                : <span key={p.id} aria-label={p.nome} style={{ width: 52, height: 52, borderRadius: '50%', marginLeft: i ? -14 : 0, border: '2px solid #0f172a', background: cores[i % cores.length], color: '#111', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{iniciais(p.nome)}</span>
            ))}
            {state.participantes.length > 6 && <strong style={{ marginLeft: 8 }}>+{state.participantes.length - 6}</strong>}
          </div>
        )}
        {state.participantes.map((p) => (
          <div key={p.id} style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8 }}>
            {p.foto
              ? <img src={p.foto} alt="" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }} />
              : <span style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(148,163,184,.3)', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{iniciais(p.nome)}</span>}
            <span style={{ flex: 1 }}><strong>{p.nome}</strong>{p.papel ? <><br /><small>{p.papel}</small></> : null}</span>
            <button aria-label={`Remover ${p.nome}`} style={{ minWidth: 48, minHeight: 48 }}
              onClick={() => salvar({ ...state, participantes: state.participantes.filter((x) => x.id !== p.id) })}>🗑️</button>
          </div>
        ))}
        <input aria-label="Nome de quem participa" placeholder="Nome — ex.: família, cliente diarista…" value={nomePart}
          onChange={(e) => setNomePart(e.target.value)} style={{ width: '100%', minHeight: 52, fontSize: 16, marginTop: 12 }} />
        <input aria-label="Papel da pessoa" placeholder="Quem é — ex.: esposa, cliente, sócio (opcional)" value={papelPart}
          onChange={(e) => setPapelPart(e.target.value)} style={{ width: '100%', minHeight: 52, fontSize: 16, marginTop: 8 }} />
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <button style={{ minHeight: 52, padding: '0 16px' }} onClick={() => fotoRef.current?.click()}>
            {fotoPart ? '📷 Foto escolhida ✓' : '📷 Escolher foto (opcional)'}</button>
          <input ref={fotoRef} type="file" accept="image/*" hidden aria-label="Foto da pessoa"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) lerFoto(f) }} />
          <button className="primary" style={{ minHeight: 52, padding: '0 18px' }} onClick={() => {
            if (!nomePart.trim()) { notify('Coloca o nome da pessoa.'); return }
            salvar({ ...state, participantes: [...state.participantes, { id: uid(), nome: nomePart.trim(), papel: papelPart.trim(), foto: fotoPart }] }, `✅ ${nomePart.trim()} entrou na lista.`)
            setNomePart(''); setPapelPart(''); setFotoPart('')
          }}>Adicionar pessoa</button>
        </div>
        <p className="hint">Foto reduzida e guardada só neste aparelho.</p>
      </div>

      {/* 1. Lab de componentes */}
      <div className="card uilab-card">
        <h3>🧪 Lab de componentes KR</h3>
        <p className="hint">Veja o card e o botão funcionando em cada estilo antes de trocar o tema em 🎨 Ajustes.</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {temasLab.map((t, i) => (
            <button key={t.nome} aria-pressed={temaLab === i} style={{ minHeight: 48, padding: '0 14px', outline: temaLab === i ? `2px solid ${t.cor}` : 'none' }}
              onClick={() => setTemaLab(i)}>{t.nome}</button>
          ))}
        </div>
        <div style={{ background: temasLab[temaLab].fundo, border: `1px solid ${temasLab[temaLab].cor}`, borderRadius: 18, padding: 18, marginTop: 12, color: '#fff' }}>
          <small style={{ color: temasLab[temaLab].cor }}>FINANCEKR PRO 👻</small>
          <div style={{ fontSize: 30, fontWeight: 800 }}>{brl(saldoTotal)}</div>
          <p style={{ margin: '6px 0 14px' }}>Saldo de exemplo com seu valor real</p>
          <button style={{ minHeight: 52, padding: '0 20px', borderRadius: 14, border: 'none', fontWeight: 800, background: temasLab[temaLab].cor, color: '#111' }}
            onClick={() => go('ajustes' as never)}>Usar tema de verdade 🎨</button>
        </div>
      </div>
    </section>
  )
}
