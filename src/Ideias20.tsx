import { useMemo, useState } from 'react'
import { brl, monthKey, parseMoney, parseWhatsAppMessage, playSound, reserveTotal, todayISO, uid, type AppData } from './lib'
import type { Extras } from './improvements'
import type { Planning2027 } from './planning2027'
import { consorcioProjection, emptyConsorcio, pricePayment, type MasterData } from './master'
import { normalizeGestao, resumoGasparzinho } from './gestao'
import Treinos from './Treinos'
import {
  COMMISSION_PLATFORMS, IDEIAS20, MISSIONS, SHIELD_CHECKLIST, bankCompare, budget503020, cardRadar,
  commissionsSummary, compoundInterest, decimoTerceiro, diariasForecast, discountCalc, healthSummary,
  marketSummary, missionXp, monthIncomeCents, motoSummary, normalizeIdeias20, obraMap, promoStatus,
  roundUpTroco, scamCheck, subscriptionHunt, timelineMilestones, trilha10Mil, type Ideias20State,
} from './ideias20'

interface Props {
  data: AppData; setData: (d: AppData) => void
  extras: Extras; setExtras: (e: Extras) => void
  master: MasterData; setMaster: (m: MasterData) => void
  planning: Planning2027; notify: (m: string) => void
}
const fmtDate = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '—')
const moneyInput = (cents: number) => (cents ? (cents / 100).toFixed(2).replace('.', ',') : '')

export default function Ideias20({ data, setData, extras, setExtras, master, setMaster, planning, notify }: Props) {
  const today = todayISO()
  const month = monthKey(today)
  const s = normalizeIdeias20(extras.ideias20)
  const setS = (patch: Partial<Ideias20State>) => setExtras({ ...extras, ideias20: { ...s, ...patch } })
  const gestao = normalizeGestao(extras.gestao)

  // 1 Cofrinho Inteligente
  const troco = useMemo(() => roundUpTroco(data.txs, month, s.roundStepCents), [data.txs, month, s.roundStepCents])
  const trocoAvailable = Math.max(0, troco.trocoCents - (s.roundApplied[month] || 0))
  const [trocoPot, setTrocoPot] = useState('')
  const guardarTroco = () => {
    const pot = data.pots.find((p) => p.id === trocoPot) || data.pots[0]
    if (!pot || trocoAvailable <= 0) { notify('Sem troco para guardar ou sem caixinha.'); return }
    setData({ ...data, pots: data.pots.map((p) => p.id === pot.id ? { ...p, savedCents: p.savedCents + trocoAvailable } : p) })
    setS({ roundApplied: { ...s.roundApplied, [month]: (s.roundApplied[month] || 0) + trocoAvailable } })
    playSound('aporte'); notify(`🐷 Troco de ${brl(trocoAvailable)} guardado em ${pot.name}! Faça o aporte real no banco.`)
  }

  // 2 Mapa da Obra
  const obra = obraMap(master)
  // 3 Simulador de Consórcio
  const [carta, setCarta] = useState(moneyInput(master.consorcio.cartaCents || 10000000))
  const [prazo, setPrazo] = useState(String(master.consorcio.prazoMeses || 180))
  const [taxaAdm, setTaxaAdm] = useState(String(master.consorcio.taxaAdmPct || ''))
  const [lancePct, setLancePct] = useState('30')
  const consorcioSim = consorcioProjection({ ...emptyConsorcio, ...master.consorcio,
    cartaCents: parseMoney(carta), prazoMeses: parseInt(prazo) || 0,
    taxaAdmPct: parseFloat(taxaAdm.replace(',', '.')) || 0,
    lanceProprioCents: Math.round(parseMoney(carta) * ((parseFloat(lancePct) || 0) / 100)) })

  // 4 Radar de Promoções
  const [promoProduct, setPromoProduct] = useState(''); const [promoTarget, setPromoTarget] = useState(''); const [promoStore, setPromoStore] = useState('')
  // 5 Comissões
  const commissions = useMemo(() => commissionsSummary(master.achadinhos, month), [master.achadinhos, month])
  const [comPlatform, setComPlatform] = useState<string>('Shopee'); const [comValue, setComValue] = useState(''); const [comStatus, setComStatus] = useState('pendente')
  // 6 Diárias / 7 Moto / 8 Mercado / 9 Saúde
  const diarias = useMemo(() => diariasForecast(master, today), [master, today])
  const moto = useMemo(() => motoSummary(data.txs, month), [data.txs, month])
  const market = marketSummary(master)
  const [marketName, setMarketName] = useState(''); const [marketPrice, setMarketPrice] = useState('')
  const health = healthSummary(master, today)
  // 10 Missões
  const xp = missionXp(s, today)
  const toggleMission = (id: string) => {
    const done = s.missionDone[today] || []
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id]
    setS({ missionDone: { ...s.missionDone, [today]: next } })
    if (!done.includes(id)) playSound('meta')
  }
  // 11 Calculadora
  const [calcInitial, setCalcInitial] = useState('1000,00'); const [calcMonthly, setCalcMonthly] = useState('200,00')
  const [calcRate, setCalcRate] = useState('0,8'); const [calcMonths, setCalcMonths] = useState('24')
  const compound = compoundInterest(parseMoney(calcInitial), parseMoney(calcMonthly), parseFloat(calcRate.replace(',', '.')) || 0, parseInt(calcMonths) || 0)
  const [discPrice, setDiscPrice] = useState(''); const [discPct, setDiscPct] = useState('10')
  const discount = discountCalc(parseMoney(discPrice), parseFloat(discPct) || 0)
  const income = monthIncomeCents(data, month)
  const budget = budget503020(income)
  // 12 Assinaturas / 13 Trilha / 14 Cartões / 15 Bancos
  const hunt = useMemo(() => subscriptionHunt(data.txs, s.subsCancel), [data.txs, s.subsCancel])
  const [trilhaMonthly, setTrilhaMonthly] = useState('300,00')
  const trilha = trilha10Mil(data, parseMoney(trilhaMonthly))
  const cards = useMemo(() => cardRadar(data, planning, s.cardLimits, today), [data, planning, s.cardLimits, today])
  const banks = bankCompare(data)
  const cdiBanks = gestao.cdiBanks.filter((b) => b.pctCdi > 0)
  // 16 Décimo terceiro
  const [decimoSalary, setDecimoSalary] = useState(moneyInput(master.ultragaz.salarioContratualCents))
  const [decimoMonths, setDecimoMonths] = useState('12')
  const decimo = decimoTerceiro(parseMoney(decimoSalary), parseInt(decimoMonths) || 0, s.decimoSplit)
  // 17 Gasparzinho por Voz
  const [voiceText, setVoiceText] = useState('')
  const voiceParsed = voiceText.trim() ? parseWhatsAppMessage(voiceText) : null
  const [listening, setListening] = useState(false)
  const startVoice = () => {
    const w = window as unknown as { SpeechRecognition?: new () => { lang: string; onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void; onend: () => void; onerror: () => void; start: () => void }; webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void; onend: () => void; onerror: () => void; start: () => void } }
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Rec) { notify('🎙️ Voz não suportada neste aparelho — digite o comando abaixo.'); return }
    try {
      const rec = new Rec(); rec.lang = 'pt-BR'; setListening(true)
      rec.onresult = (e) => setVoiceText(e.results[0][0].transcript)
      rec.onend = () => setListening(false); rec.onerror = () => { setListening(false); notify('Não consegui ouvir. Digite o comando.') }
      rec.start()
    } catch { setListening(false); notify('Não consegui abrir o microfone. Digite o comando.') }
  }
  const saveVoice = () => {
    if (!voiceParsed) return
    setData({ ...data, txs: [{ id: uid(), type: voiceParsed.type, description: voiceParsed.description,
      category: voiceParsed.category, amountCents: voiceParsed.amountCents, date: today, paid: true,
      createdAt: new Date().toISOString() }, ...data.txs] })
    playSound(voiceParsed.type === 'receita' ? 'receita' : 'despesa')
    notify(`👻 Lançado: ${voiceParsed.description} · ${brl(voiceParsed.amountCents)} · ${voiceParsed.category}`)
    setVoiceText('')
  }
  const speakResumo = () => {
    try {
      const u = new SpeechSynthesisUtterance(resumoGasparzinho(data, planning, today)); u.lang = 'pt-BR'
      speechSynthesis.cancel(); speechSynthesis.speak(u); notify('👻 Gasparzinho falando…')
    } catch { notify('Voz não disponível neste aparelho.') }
  }
  // 18 Família
  const [famName, setFamName] = useState(''); const [famRelation, setFamRelation] = useState('Outro')
  const familyGoalPct = s.familyGoalCents > 0 ? Math.min(100, Math.round((reserveTotal(data.pots) / s.familyGoalCents) * 100)) : 0
  // 19 Linha do tempo
  const timeline = useMemo(() => timelineMilestones(data, master, planning, s.timeline), [data, master, planning, s.timeline])
  const [tlYear, setTlYear] = useState('2028'); const [tlTitle, setTlTitle] = useState('')
  // 20 Escudo
  const [scamText, setScamText] = useState('')
  const scam = scamCheck(scamText)

  return (
    <>
      <div className="card hero"><small>🚀 20 Ideias Novas</small>
        <h2>KR Evolution 👻</h2>
        <div className="agents">{IDEIAS20.map(([emoji, name]) => (
          <span key={name} className="agent"><span>{emoji}</span><small>{name}</small></span>
        ))}</div>
        <p className="hint">Funcionando com os seus dados reais do aparelho. O que depende de loja/banco é registrado por você — nada inventado.</p>
      </div>

      <div className="card"><h3>🐷 1. Cofrinho Inteligente</h3>
        <p>Arredondando cada despesa de {month.split('-').reverse().join('/')} ({troco.count} lançamentos), o troco soma <b className="green">{brl(troco.trocoCents)}</b>.
          {trocoAvailable > 0 ? <> Disponível para guardar: <b>{brl(trocoAvailable)}</b>.</> : ' Troco do mês já guardado. 🎉'}</p>
        <div className="segmented">{[100, 500, 1000].map((step) => (
          <button key={step} className={s.roundStepCents === step ? 'active' : ''} onClick={() => setS({ roundStepCents: step })}>Arredondar p/ {brl(step)}</button>
        ))}</div>
        <div className="grid2">
          <label>Guardar troco em<select value={trocoPot} onChange={(e) => setTrocoPot(e.target.value)}>
            <option value="">Primeira caixinha</option>
            {data.pots.map((p) => <option key={p.id} value={p.id}>{p.emoji} {p.name}</option>)}
          </select></label>
        </div>
        <button className="primary" onClick={guardarTroco} disabled={trocoAvailable <= 0}>💰 Guardar troco {trocoAvailable > 0 ? brl(trocoAvailable) : ''}</button>
        <p className="hint">Registra na caixinha aqui; faça o aporte de verdade no Mercado Pago/banco.</p>
      </div>

      <div className="card"><h3>🏗️ 2. Mapa da Obra do Apê</h3>
        <p><b>{obra.empreendimento}</b> · {obra.unidade}</p>
        <div className="bar"><span style={{ width: `${Math.min(100, obra.progressoPct)}%` }} /></div>
        <p>Obra: <b>{obra.progressoPct}%</b> · pago à incorporadora <b>{brl(obra.pagoCents)}</b> · restante <b>{brl(obra.restanteCents)}</b>
          <br />Entrada: <b>{obra.entradaPagas}/{obra.entradaTotal} parcelas ({obra.entradaPct}%)</b>
          <br />Evolução de obra atual: <b>{brl(obra.jurosAtualCents)}</b>/mês</p>
        <label>Atualizar % da obra<input type="number" step="0.01" value={master.financing.obraProgressoPct}
          onChange={(e) => setMaster({ ...master, financing: { ...master.financing, obraProgressoPct: parseFloat(e.target.value) || 0 } })} /></label>
        <p className="hint">Confira o % no app da Caixa/incorporadora e atualize aqui. Detalhes completos em Departamentos MASTER → Apartamento.</p>
      </div>

      <div className="card"><h3>🎡 3. Simulador de Consórcio</h3>
        <div className="grid2">
          <label>Carta de crédito (R$)<input inputMode="decimal" value={carta} onChange={(e) => setCarta(e.target.value)} /></label>
          <label>Prazo (meses)<input type="number" value={prazo} onChange={(e) => setPrazo(e.target.value)} /></label>
          <label>Taxa adm. total (%)<input inputMode="decimal" value={taxaAdm} onChange={(e) => setTaxaAdm(e.target.value)} placeholder="Do seu contrato" /></label>
          <label>Lance próprio (%)<input type="number" value={lancePct} onChange={(e) => setLancePct(e.target.value)} /></label>
        </div>
        {parseMoney(carta) > 0 && <p>Parcela estimada: <b>{brl(consorcioSim.monthlyCents)}/mês</b> · total no prazo <b>{brl(consorcioSim.totalPaidCents)}</b>
          <br />Lance de {lancePct}% = <b>{brl(consorcioSim.totalBidCents)}</b> · crédito líquido <b>{brl(consorcioSim.netCreditCents)}</b></p>}
        <div className="segmented">{[0, 20, 30, 50].map((pct) => (
          <button key={pct} className={lancePct === String(pct) ? 'active' : ''} onClick={() => setLancePct(String(pct))}>Lance {pct}%</button>
        ))}</div>
        <p className="hint">Estimativa com os números que você digitar — administradora, grupo, cota e taxas só do seu contrato (Ademicon), sem inventar.</p>
      </div>

      <div className="card"><h3>📡 4. Radar de Promoções</h3>
        {s.promos.length === 0 && <p className="empty">Cadastre um produto e o preço-alvo. Quando um preço guardado no Scanner de Preços atingir o alvo, o radar avisa aqui.</p>}
        {s.promos.map((w) => {
          const st = promoStatus(w, gestao.prices)
          return <p key={w.id}>{st.hit ? '🎯' : '📡'} <b>{w.product}</b> · alvo {brl(w.targetCents)}
            {st.best ? <> · melhor preço guardado: <b className={st.hit ? 'green' : ''}>{brl(st.best.priceCents)} ({st.best.store})</b>{st.hit ? ' — ATINGIU O ALVO!' : ` · faltam cair ${brl(st.missingCents)}`}</> : ' · nenhum preço guardado ainda (use o Scanner de Preços)'}
            {' '}<button onClick={() => setS({ promos: s.promos.filter((x) => x.id !== w.id) })}>Excluir</button></p>
        })}
        {extras.coupons.length > 0 && <p className="hint">🎟️ Cupons guardados: {extras.coupons.map((c) => `${c.name} (${c.code})`).join(' · ')}</p>}
        <div className="grid2">
          <label>Produto<input value={promoProduct} onChange={(e) => setPromoProduct(e.target.value)} placeholder="Air Fryer 4L" /></label>
          <label>Preço-alvo (R$)<input inputMode="decimal" value={promoTarget} onChange={(e) => setPromoTarget(e.target.value)} placeholder="299,00" /></label>
          <label>Loja (opcional)<input value={promoStore} onChange={(e) => setPromoStore(e.target.value)} placeholder="Shopee" /></label>
        </div>
        <button className="primary" onClick={() => {
          if (!promoProduct.trim() || parseMoney(promoTarget) <= 0) { notify('Informe produto e preço-alvo.'); return }
          setS({ promos: [...s.promos, { id: uid(), product: promoProduct.trim(), targetCents: parseMoney(promoTarget), store: promoStore.trim() }] })
          setPromoProduct(''); setPromoTarget(''); setPromoStore(''); notify('📡 Radar ligado nesse produto!')
        }}>Vigiar promoção</button>
      </div>

      <div className="card"><h3>💸 5. Comissões ao Vivo</h3>
        <p>Recebido: <b className="green">{brl(commissions.receivedCents)}</b> · pendente: <b className="orange">{brl(commissions.pendingCents)}</b>
          <br />Neste mês: <b>{brl(commissions.monthCents)}</b> · {commissions.count} registro(s)</p>
        {commissions.byPlatform.map((p) => <p key={p.platform}>• <b>{p.platform}</b>: {brl(p.cents)}</p>)}
        {master.achadinhos.slice(0, 5).map((i) => <p key={i.id}><small>{fmtDate(i.date)} · {i.title} · {brl(i.amountCents)} · {i.status}</small></p>)}
        <div className="grid2">
          <label>Plataforma<select value={comPlatform} onChange={(e) => setComPlatform(e.target.value)}>
            {COMMISSION_PLATFORMS.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label>Comissão (R$)<input inputMode="decimal" value={comValue} onChange={(e) => setComValue(e.target.value)} placeholder="8,90" /></label>
          <label>Status<select value={comStatus} onChange={(e) => setComStatus(e.target.value)}>
            <option value="pendente">Pendente</option><option value="recebido">Recebido</option></select></label>
        </div>
        <button className="primary" onClick={() => {
          if (parseMoney(comValue) <= 0) { notify('Informe o valor da comissão.'); return }
          setMaster({ ...master, achadinhos: [{ id: uid(), title: `Comissão ${comPlatform}`, amountCents: parseMoney(comValue),
            date: today, extra: comPlatform, status: comStatus }, ...master.achadinhos] })
          setComValue(''); playSound('receita'); notify('💸 Comissão registrada!')
        }}>Registrar comissão</button>
        <p className="hint">Shopee, Mercado Livre e TikTok não mandam comissão automática para cá — registre ao conferir no painel de afiliado.</p>
      </div>

      <div className="card"><h3>📆 6. Previsão de Diárias</h3>
        <p>Valor da diária: <b>{brl(diarias.goalCents)}</b> (editável em Empresa → Diárias)
          <br />Próximos 90 dias: <b>{diarias.upcoming.length} dia(s) pagáveis</b> = previsão de <b className="green">{brl(diarias.upcomingCents)}</b>
          {diarias.next && <><br />Próxima: <b>{fmtDate(diarias.next.date)}</b> ({diarias.next.label})</>}
          <br />Ano atual: {diarias.yearRecebidas}/{diarias.yearPrevistas} recebidas · {brl(diarias.yearRecebidoCents)} de {brl(diarias.yearPrevistoCents)} previstos</p>
        <div className="bar"><span style={{ width: `${diarias.yearPrevistoCents ? Math.min(100, Math.round((diarias.yearRecebidoCents / diarias.yearPrevistoCents) * 100)) : 0}%` }} /></div>
        <p className="hint">Domingos + feriados nacionais oficiais. Ponto facultativo só conta se a empresa pagar e você registrar.</p>
      </div>

      <div className="card"><h3>🏍️ 7. Controle da Moto</h3>
        <p>Neste mês: <b>{brl(moto.monthCents)}</b> · total registrado: <b>{brl(moto.totalCents)}</b> em {moto.count} lançamento(s)
          {moto.fuelCount > 0 && <><br />⛽ {moto.fuelCount} abastecimento(s), média de <b>{brl(moto.fuelAvgCents)}</b></>}
          {moto.last && <><br />Último: {moto.last.description} · {brl(moto.last.amountCents)} · {fmtDate(moto.last.date)}</>}</p>
        <div className="grid2">
          <label>KM atual<input type="number" value={extras.motoKm || ''} placeholder="12500"
            onChange={(e) => setExtras({ ...extras, motoKm: parseInt(e.target.value) || 0 })} /></label>
          <label>Próxima revisão (KM)<input type="number" value={extras.motoNextReviewKm || ''} placeholder="15000"
            onChange={(e) => setExtras({ ...extras, motoNextReviewKm: parseInt(e.target.value) || 0 })} /></label>
        </div>
        {extras.motoNextReviewKm > 0 && <p>{extras.motoKm >= extras.motoNextReviewKm ? '🔴 Revisão vencida!' : `🟢 Faltam ${extras.motoNextReviewKm - extras.motoKm} km para a revisão.`}</p>}
        <p className="hint">Gasolina entra aqui: mande <b>@KR gasolina 40</b> que cai em Moto.</p>
      </div>

      <div className="card"><h3>🛒 8. Lista de Mercado Esperta</h3>
        <p>Faltam comprar: <b>{market.openCount} item(ns)</b> ≈ <b>{brl(market.openCents)}</b> · já comprados: {market.boughtCount}
          {market.exampleCount > 0 && <><br /><small>⚠️ {market.exampleCount} item(ns) são da lista de EXEMPLO (demonstração) — edite ou exclua, não são gasto real.</small></>}</p>
        {master.market.slice(0, 10).map((i) => (
          <p key={i.id}><button className={i.bought ? 'week done' : 'week'} onClick={() =>
            setMaster({ ...master, market: master.market.map((x) => x.id === i.id ? { ...x, bought: !x.bought } : x) })}>{i.bought ? '✓' : '○'}</button>{' '}
            <b>{i.name}</b> · {i.qty} × {brl(i.priceCents)}{i.example ? ' · exemplo' : ''}
            {' '}<button onClick={() => setMaster({ ...master, market: master.market.filter((x) => x.id !== i.id) })}>Excluir</button></p>
        ))}
        {master.market.length > 10 && <p className="hint">…e mais {master.market.length - 10} item(ns) em Departamentos MASTER → Mercado.</p>}
        <div className="grid2">
          <label>Item<input value={marketName} onChange={(e) => setMarketName(e.target.value)} placeholder="Arroz 5kg" /></label>
          <label>Preço estimado (R$)<input inputMode="decimal" value={marketPrice} onChange={(e) => setMarketPrice(e.target.value)} placeholder="24,90" /></label>
        </div>
        <div className="row">
          <button className="primary" onClick={() => {
            if (!marketName.trim()) { notify('Informe o item.'); return }
            setMaster({ ...master, market: [{ id: uid(), name: marketName.trim(), qty: 1, priceCents: parseMoney(marketPrice), store: '', bought: false }, ...master.market] })
            setMarketName(''); setMarketPrice('')
          }}>Adicionar à lista</button>
          <button onClick={() => setMaster({ ...master, market: master.market.filter((i) => !i.bought) })}>Limpar comprados</button>
        </div>
      </div>

      <div className="card"><h3>💪 9. Saúde e Treino KR</h3>
        <p>Treinos nesta semana: <b>{health.workoutsWeek}/{s.healthGoalWorkouts}</b> · água hoje: <b>{health.waterMl} ml</b> ({health.waterPct}% da meta)</p>
        <div className="bar"><span style={{ width: `${health.waterPct}%` }} /></div>
        <div className="row">
          <button className="primary" onClick={() => setMaster({ ...master, waterMl: master.waterMl + master.bottleMl })}>💧 +1 garrafa ({master.bottleMl} ml)</button>
          <button onClick={() => {
            setMaster({ ...master, workouts: [{ id: uid(), title: 'Treino', amountCents: 0, date: today, extra: '', status: 'feito' }, ...master.workouts] })
            playSound('treino'); notify('💪 Treino de hoje registrado!')
          }}>🏋️ Registrar treino de hoje</button>
          <button onClick={() => setMaster({ ...master, waterMl: 0 })}>Zerar água</button>
        </div>
        <label>Meta de treinos por semana<input type="number" min={1} max={7} value={s.healthGoalWorkouts}
          onChange={(e) => setS({ healthGoalWorkouts: Math.max(1, Math.min(7, parseInt(e.target.value) || 3)) })} /></label>
        <p className="hint">Rotina pesada (trabalho até 22h): meta realista vale mais que meta perfeita.</p>
      </div>

      <Treinos notify={notify} />

      <div className="card"><h3>⭐ 10. Missão do Dia XP</h3>
        <p>Nível <b>{xp.level}</b> · {xp.totalXp} XP no total · hoje: <b>{xp.todayXp} XP</b></p>
        <div className="bar"><span style={{ width: `${xp.levelPct}%` }} /></div>
        {MISSIONS.map(([id, label, points]) => {
          const done = (s.missionDone[today] || []).includes(id)
          return <p key={id}><button className={done ? 'week done' : 'week'} onClick={() => toggleMission(id)}>{done ? '✓' : '○'}</button>{' '}
            <b>{label}</b> <small>+{points} XP</small></p>
        })}
      </div>

      <div className="card"><h3>🧮 11. Calculadora Financeira</h3>
        <p><b>Juros compostos</b> (investimento)</p>
        <div className="grid2">
          <label>Inicial (R$)<input inputMode="decimal" value={calcInitial} onChange={(e) => setCalcInitial(e.target.value)} /></label>
          <label>Aporte/mês (R$)<input inputMode="decimal" value={calcMonthly} onChange={(e) => setCalcMonthly(e.target.value)} /></label>
          <label>Taxa (% ao mês)<input inputMode="decimal" value={calcRate} onChange={(e) => setCalcRate(e.target.value)} /></label>
          <label>Meses<input type="number" value={calcMonths} onChange={(e) => setCalcMonths(e.target.value)} /></label>
        </div>
        <p>Investido: <b>{brl(compound.investedCents)}</b> · juros: <b className="green">{brl(compound.interestCents)}</b> · final: <b>{brl(compound.finalCents)}</b></p>
        <p><b>Desconto</b></p>
        <div className="grid2">
          <label>Preço (R$)<input inputMode="decimal" value={discPrice} onChange={(e) => setDiscPrice(e.target.value)} placeholder="199,90" /></label>
          <label>Desconto (%)<input type="number" value={discPct} onChange={(e) => setDiscPct(e.target.value)} /></label>
        </div>
        {parseMoney(discPrice) > 0 && <p>Economiza <b className="green">{brl(discount.offCents)}</b> · paga <b>{brl(discount.finalCents)}</b></p>}
        <p><b>Regra 50/30/20</b> sobre as receitas do mês ({brl(income)}): necessidades <b>{brl(budget.necessidades)}</b> · desejos <b>{brl(budget.desejos)}</b> · futuro/reserva <b>{brl(budget.futuro)}</b></p>
        <p className="hint">Prestação PRICE do apê: simulador completo em Departamentos MASTER → Financiamento (hoje: {brl(pricePayment(master.financing.financiadoCents, master.financing.jurosEfetivoPct || 0, master.financing.prazoMeses))}/mês estimado).</p>
      </div>

      <div className="card"><h3>🔎 12. Caçador de Assinaturas</h3>
        {hunt.subs.length === 0 ? <p className="empty">Nenhuma assinatura detectada ainda. Lance Netflix, Claro, fibra… que o caçador acha.</p> : <>
          <p>Total: <b>{brl(hunt.monthlyCents)}/mês</b> = <b>{brl(hunt.yearlyCents)}/ano</b></p>
          {hunt.subs.map((sub) => {
            const marked = s.subsCancel.includes(sub.name)
            return <p key={sub.name}><button className={marked ? 'week done' : 'week'} onClick={() =>
              setS({ subsCancel: marked ? s.subsCancel.filter((x) => x !== sub.name) : [...s.subsCancel, sub.name] })}>{marked ? '✂️' : '○'}</button>{' '}
              <b>{sub.name}</b> — {brl(sub.cents)}/mês ({sub.months} mês/meses){marked ? ' · marcada para cancelar' : ''}</p>
          })}
          {hunt.savingMonthCents > 0 && <p>✂️ Cancelando as marcadas: economiza <b className="green">{brl(hunt.savingMonthCents)}/mês · {brl(hunt.savingYearCents)}/ano</b> — joga na Trilha dos R$ 10 Mil!</p>}
        </>}
      </div>

      <div className="card"><h3>🏔️ 13. Trilha dos R$ 10 Mil</h3>
        <p>Reserva nas caixinhas: <b>{brl(trilha.savedCents)}</b> de <b>R$ 10.000,00</b> ({trilha.pct}%) · faltam <b>{brl(trilha.missingCents)}</b></p>
        <div className="bar"><span style={{ width: `${trilha.pct}%` }} /></div>
        <p>{trilha.milestones.map((m) => `${m.done ? '🏁' : '🚩'} ${brl(m.goal)}`).join(' · ')}</p>
        <label>Guardar por mês (R$)<input inputMode="decimal" value={trilhaMonthly} onChange={(e) => setTrilhaMonthly(e.target.value)} /></label>
        {trilha.monthsToGoal !== null && trilha.missingCents > 0 && <p>Guardando <b>{brl(parseMoney(trilhaMonthly))}/mês</b>: chega em <b>{trilha.monthsToGoal} mês(es)</b> (sem contar rendimento).</p>}
        {trilha.missingCents === 0 && <p>🏆 Meta batida! Próxima montanha: R$ 20 mil?</p>}
      </div>

      <div className="card"><h3>💳 14. Radar de Cartões</h3>
        {cards.length === 0 ? <p className="empty">Nenhuma fatura aberta no planejamento nem despesa de cartão a pagar.</p> :
          cards.map((c) => (
            <div key={c.name}>
              <div className="txrow"><span><b>{c.name}</b><br /><small>Aberto: {brl(c.openCents)}{c.nextDue ? ` · próximo vencimento ${fmtDate(c.nextDue)}` : ''}</small></span>
                {c.limitCents > 0 && <b className={c.usePct > 80 ? 'red' : c.usePct > 50 ? 'orange' : 'green'}>{c.usePct}% do limite</b>}</div>
              {c.limitCents > 0 && <div className="bar"><span style={{ width: `${Math.min(100, c.usePct)}%` }} /></div>}
              <label>Limite do cartão (R$, confira no app do banco)<input inputMode="decimal" defaultValue={moneyInput(c.limitCents)}
                onChange={(e) => setS({ cardLimits: { ...s.cardLimits, [c.name]: parseMoney(e.target.value) } })} placeholder="Ex.: 2.000,00" /></label>
            </div>
          ))}
        <p className="hint">Faturas vêm do Planejamento 2027 e das despesas de cartão — sem duplicar lançamento aqui.</p>
      </div>

      <div className="card"><h3>🏦 15. Comparador de Bancos</h3>
        <p>Total nas contas: <b>{brl(banks.totalCents)}</b>{banks.best && <> · maior saldo: <b>{banks.best.name} ({brl(banks.best.balanceCents)})</b></>}</p>
        {banks.banks.map((a) => (
          <div key={a.id} className="barrow"><span>{a.name}</span>
            <div className="bar small"><span style={{ width: `${banks.totalCents > 0 ? Math.max(0, Math.round((a.balanceCents / banks.totalCents) * 100)) : 0}%` }} /></div>
            <b>{brl(a.balanceCents)}</b></div>
        ))}
        {cdiBanks.length > 0
          ? <p>📈 Melhor % do CDI que você cadastrou: <b>{[...cdiBanks].sort((a, b) => b.pctCdi - a.pctCdi)[0].name} · {[...cdiBanks].sort((a, b) => b.pctCdi - a.pctCdi)[0].pctCdi}% do CDI</b> (detalhes no Radar CDI acima).</p>
          : <p className="hint">Cadastre o % do CDI de cada banco no Radar CDI (acima) para comparar rendimento aqui também.</p>}
      </div>

      <div className="card"><h3>🎁 16. Planejador do 13º</h3>
        <div className="grid2">
          <label>Salário base (R$)<input inputMode="decimal" value={decimoSalary} onChange={(e) => setDecimoSalary(e.target.value)} /></label>
          <label>Meses trabalhados no ano<input type="number" min={0} max={12} value={decimoMonths} onChange={(e) => setDecimoMonths(e.target.value)} /></label>
        </div>
        <p>13º proporcional estimado: <b className="green">{brl(decimo.totalCents)}</b> ({decimo.months}/12 do salário, antes de descontos)</p>
        <div className="grid2">
          {([['reserva', 'Reserva %'], ['divida', 'Quitar dívida %'], ['ape', 'Apartamento %'], ['lazer', 'Lazer %']] as const).map(([key, label]) => (
            <label key={key}>{label}<input type="number" min={0} max={100} value={s.decimoSplit[key]}
              onChange={(e) => setS({ decimoSplit: { ...s.decimoSplit, [key]: Math.max(0, parseInt(e.target.value) || 0) } })} /></label>
          ))}
        </div>
        <p>Plano: reserva <b>{brl(decimo.parts.reserva)}</b> · dívida <b>{brl(decimo.parts.divida)}</b> · apê <b>{brl(decimo.parts.ape)}</b> · lazer <b>{brl(decimo.parts.lazer)}</b>
          {decimo.pctSum !== 100 && <> <small>(soma {decimo.pctSum}% — ajusto proporcional)</small></>}</p>
        <p className="hint">Salário contratual editável; o valor real vem no holerite, com INSS/IR se houver.</p>
      </div>

      <div className="card"><h3>🎙️ 17. Gasparzinho por Voz</h3>
        <p className="hint">Fale ou digite: <b>“gasolina 40”</b>, <b>“gastei 23,50 no Uber”</b>, <b>“recebi 135 de diária”</b>. Confira antes de salvar.</p>
        <div className="row">
          <button className="primary" onClick={startVoice}>{listening ? '🎙️ Ouvindo…' : '🎙️ Falar comando'}</button>
          <button onClick={speakResumo}>👻 Ouvir resumo</button>
        </div>
        <label>Comando<input value={voiceText} onChange={(e) => setVoiceText(e.target.value)} placeholder="@KR gasolina 40" /></label>
        {voiceText.trim() && (voiceParsed
          ? <p>Entendi: <b>{voiceParsed.description}</b> · {brl(voiceParsed.amountCents)} · {voiceParsed.category} · {voiceParsed.type}</p>
          : <p className="orange">Não achei valor no comando. Ex.: “gasolina 40”.</p>)}
        <button className="primary" onClick={saveVoice} disabled={!voiceParsed}>Confirmar e lançar</button>
        <p className="hint">Se o microfone não abrir no iPhone, digite — funciona igual. Pelo WhatsApp: mande para a Pipa no formato @KR.</p>
      </div>

      <div className="card"><h3>🏠 18. Modo Família</h3>
        {master.family.length === 0 ? <p className="empty">Ninguém cadastrado ainda. Adicione quem faz parte do plano.</p> :
          master.family.map((m) => <p key={m.id}>👤 <b>{m.name}</b> <small>({m.relation})</small>{' '}
            <button onClick={() => setMaster({ ...master, family: master.family.filter((x) => x.id !== m.id) })}>Excluir</button></p>)}
        <div className="grid2">
          <label>Nome<input value={famName} onChange={(e) => setFamName(e.target.value)} placeholder="Nome" /></label>
          <label>Relação<select value={famRelation} onChange={(e) => setFamRelation(e.target.value)}>
            {['Pai', 'Mãe', 'Filho(a)', 'Irmão/Irmã', 'Avô/Avó', 'Neto(a)', 'Cônjuge', 'Outro'].map((r) => <option key={r}>{r}</option>)}</select></label>
        </div>
        <button className="primary" onClick={() => {
          if (!famName.trim()) { notify('Informe o nome.'); return }
          setMaster({ ...master, family: [...master.family, { id: uid(), name: famName.trim(), relation: famRelation, birth: '', notes: '', linkedToId: '' }] })
          setFamName(''); notify('🏠 Pessoa adicionada à família KR!')
        }}>Adicionar pessoa</button>
        <label>Meta da família (R$)<input inputMode="decimal" defaultValue={moneyInput(s.familyGoalCents)}
          onChange={(e) => setS({ familyGoalCents: parseMoney(e.target.value) })} placeholder="Ex.: 10.000,00" /></label>
        {s.familyGoalCents > 0 && <><div className="bar"><span style={{ width: `${familyGoalPct}%` }} /></div>
          <p>Reserva atual cobre <b>{familyGoalPct}%</b> da meta da família ({brl(reserveTotal(data.pots))} de {brl(s.familyGoalCents)}).</p></>}
      </div>

      <div className="card"><h3>🛤️ 19. Linha do Tempo 2027–2030</h3>
        {[2027, 2028, 2029, 2030].map((year) => (
          <div key={year}><p><b>{year}</b></p>
            {timeline.filter((m) => m.year === year).length === 0 && <p className="empty"><small>Nenhum marco ainda — adicione o seu abaixo.</small></p>}
            {timeline.filter((m) => m.year === year).map((m, i) => (
              <p key={`${m.title}-${i}`}>• {m.title}{m.custom && <> <button onClick={() => setS({ timeline: s.timeline.filter((x) => x.id !== m.custom) })}>Excluir</button></>}</p>
            ))}</div>
        ))}
        <div className="grid2">
          <label>Ano<select value={tlYear} onChange={(e) => setTlYear(e.target.value)}>
            {[2027, 2028, 2029, 2030].map((y) => <option key={y} value={y}>{y}</option>)}</select></label>
          <label>Seu marco<input value={tlTitle} onChange={(e) => setTlTitle(e.target.value)} placeholder="Ex.: trocar a moto" /></label>
        </div>
        <button className="primary" onClick={() => {
          if (!tlTitle.trim()) { notify('Escreva o marco.'); return }
          setS({ timeline: [...s.timeline, { id: uid(), year: parseInt(tlYear), title: `🎯 ${tlTitle.trim()}` }] })
          setTlTitle(''); notify('🛤️ Marco adicionado à linha do tempo!')
        }}>Adicionar marco</button>
        <p className="hint">Marcos automáticos vêm das suas dívidas, cofrinho, obra e consórcio reais.</p>
      </div>

      <div className="card"><h3>🛡️ 20. Escudo Anti-Golpe</h3>
        <label>Cole a mensagem suspeita (SMS, e-mail, WhatsApp)<textarea rows={3} value={scamText}
          onChange={(e) => setScamText(e.target.value)} placeholder="Cole aqui sem clicar em nenhum link…" /></label>
        <p><b>{scam.verdict}</b>{scamText.trim() && <> · risco {scam.score}/100</>}</p>
        {scam.signs.map((sign) => <p key={sign}>⚠️ {sign}</p>)}
        <p><b>Checklist do escudo</b> ({s.shieldDone.length}/{SHIELD_CHECKLIST.length})</p>
        <div className="bar"><span style={{ width: `${Math.round((s.shieldDone.length / SHIELD_CHECKLIST.length) * 100)}%` }} /></div>
        {SHIELD_CHECKLIST.map(([id, label]) => {
          const done = s.shieldDone.includes(id)
          return <p key={id}><button className={done ? 'week done' : 'week'} onClick={() =>
            setS({ shieldDone: done ? s.shieldDone.filter((x) => x !== id) : [...s.shieldDone, id] })}>{done ? '✓' : '○'}</button> {label}</p>
        })}
        <p className="hint">Na dúvida: não clique, não pague, não passe código. Abra o app oficial do banco ou ligue no número do cartão.</p>
      </div>
    </>
  )
}
