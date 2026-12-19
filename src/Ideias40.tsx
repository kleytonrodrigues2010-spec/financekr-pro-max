import { useState, type ReactNode } from 'react'
import { brl, monthKey, parseMoney, potProgress, reserveTotal, todayISO, uid, type AppData } from './lib'
import type { Extras } from './improvements'
import type { Planning2027 } from './planning2027'
import type { MasterData } from './master'
import {
  IDEIAS40, KIT_MUDANCA, RENDA_EXTRA_IDEIAS, SEGURO_CHECK, agendaDinheiro, amortizarApe, aniversarios,
  anoRevista, assinaturaFantasma, beneficios, boletosEsquecidos, checkup, cofreEmergencia, compra48,
  custoDia, desafioSemGastar, despensa, energiaAgua, evolucaoReserva, ferias, garantias, gasolina,
  gpsSalario, horaExtra, mapaCalor, mapaLojas, metaRelampago, normalizeIdeias40, pixOuCartao, planoB,
  precoJusto, rendaExtra, resumoSemana, rotaLucrativa, semaforoDia, sonoBolso, termometroDivida,
  treinoAlimentacao, trocaBanco, trocaMoto, type Ideias40State, type Item40,
} from './ideias40'

interface Props { data: AppData; extras: Extras; setExtras: (e: Extras) => void; master: MasterData; planning: Planning2027; notify: (m: string) => void }
const fmt = (iso: string) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—')

export default function Ideias40({ data, extras, setExtras, master, planning, notify }: Props) {
  const today = todayISO(); const month = monthKey(today)
  const s = normalizeIdeias40(extras.ideias40)
  const setS = (patch: Partial<Ideias40State>) => setExtras({ ...extras, ideias40: { ...s, ...patch } })
  const v = (k: string, def = '') => s.values[k] ?? def
  const setV = (k: string, val: string) => setS({ values: { ...s.values, [k]: val } })
  const num = (k: string, def: number) => { const n = parseFloat((v(k, String(def))).replace(',', '.')); return isNaN(n) ? def : n }
  const money = (k: string, def = 0) => parseMoney(v(k, def ? (def / 100).toFixed(2).replace('.', ',') : ''))
  const items = (k: string): Item40[] => s.items[k] || []
  const [draft, setDraft] = useState<Record<string, string>>({})
  const addItem = (k: string, withDate = false, withMoney = true) => {
    const raw = (draft[k] || '').trim(); if (!raw) return
    const parts = raw.split(';').map(x => x.trim())
    const item: Item40 = { id: uid(), label: parts[0], amountCents: withMoney ? parseMoney(parts[1] || '') : 0,
      date: withDate ? (parts[2] || today) : today, extra: parts[3] || '' }
    setS({ items: { ...s.items, [k]: [item, ...items(k)] } }); setDraft({ ...draft, [k]: '' }); notify('✅ Salvo no aparelho')
  }
  const delItem = (k: string, id: string) => setS({ items: { ...s.items, [k]: items(k).filter(i => i.id !== id) } })
  const toggleCheck = (k: string, label: string) => {
    const cur = s.checks[k] || []
    setS({ checks: { ...s.checks, [k]: cur.includes(label) ? cur.filter(x => x !== label) : [...cur, label] } })
  }
  const Card = ({ n, children }: { n: number; children: ReactNode }) => (
    <div className="card"><h3>{n}. {IDEIAS40[n - 1]}</h3>{children}</div>)
  const In = ({ k, label, def = '', type = 'text' }: { k: string; label: string; def?: string; type?: string }) => (
    <label>{label}<input type={type} inputMode={type === 'text' ? 'decimal' : undefined} value={v(k, def)} onChange={e => setV(k, e.target.value)} /></label>)
  const Add = ({ k, ph, withDate = false }: { k: string; ph: string; withDate?: boolean }) => (
    <div><input placeholder={ph} value={draft[k] || ''} onChange={e => setDraft({ ...draft, [k]: e.target.value })} />
      <button onClick={() => addItem(k, withDate)}>➕ Adicionar</button>
      {items(k).slice(0, 6).map(i => <p key={i.id} className="hint">{i.label}{i.amountCents ? ` · ${brl(i.amountCents)}` : ''} · {fmt(i.date)} <button onClick={() => delItem(k, i.id)}>🗑️</button></p>)}</div>)
  const Checks = ({ k, list }: { k: string; list: string[] }) => (
    <div>{list.map(l => <label key={l} className="hint"><input type="checkbox" checked={(s.checks[k] || []).includes(l)} onChange={() => toggleCheck(k, l)} /> {l}</label>)}</div>)

  const sem = semaforoDia(data, month, today, extras.monthlyLimitCents)
  const calor = mapaCalor(data.txs, month)
  const amor = amortizarApe(master, money('amorExtra', 100000))
  // 🏠 Valor do apê exibido na simulação: o que ele digitar no card manda;
  // senão o valor do imóvel do contrato; senão a aquisição Caixa declarada
  // (R$ 350.000,00 no contrato dele). A simulação em si usa o saldo de
  // sempre — nenhum saldo novo é inventado aqui.
  const valorApe = money('amorValorApe') || master.financing.valorImovelCents || master.financing.aquisicaoContratoCents || 35000000
  const he = horaExtra(master.ultragaz.salarioContratualCents, num('heHorasMes', 220), num('hePct', 50), num('heQtd', 10))
  const fer = ferias(money('ferMeta', 300000), money('ferGuardado'), today, v('ferData', '2027-12-20'))
  const bol = boletosEsquecidos(data, planning, today)
  const aniv = aniversarios(master, items('aniv'), today)
  const rota = rotaLucrativa(master)
  const desp = despensa(items('despensa'), today)
  const pix = pixOuCartao(money('pixPreco', 100000), num('pixDesc', 10), num('pixCash', 1), num('pixParc', 10), num('pixJuros', 0))
  const cd = custoDia(data, month, num('cdDias', 26))
  const ben = beneficios(master, month)
  const gas = gasolina(items('postos'), num('gasLitros', 5))
  const des = desafioSemGastar(s.noSpend, today)
  const gar = garantias(items('garantias'), today)
  const en = energiaAgua(items('energia'))
  const rank = items('ranking').sort((a, b) => b.amountCents - a.amountCents)
  const semRes = resumoSemana(data, today)
  const gps = gpsSalario(data, month)
  const div = termometroDivida(planning)
  const cofre = cofreEmergencia(data, month, num('cofreMeses', 6))
  const c48 = compra48(items('compra48'), new Date().toISOString())
  const agenda = agendaDinheiro(data, planning, today)
  const moto = trocaMoto(money('motoPreco', 2000000), money('motoEntrada'), num('motoParc', 36), num('motoJuros', 1.5), money('motoManutAtual', 30000), money('motoManutNova', 15000))
  const meta = metaRelampago(money('metaValor', 50000), money('metaGuardado'), num('metaDias', 30))
  const chk = checkup(data, planning, month, today)
  const lojas = mapaLojas(data.txs)
  const fantasmas = assinaturaFantasma(data.txs)
  const pj = precoJusto(data.txs, v('pjTermo'), money('pjPreco'))
  const pb = planoB(data, month, num('pbCorte', 30))
  const evo = evolucaoReserva(data, money('evoAporte', 30000))
  const extra = rendaExtra(master, month)
  const sono = sonoBolso(s.sleep, data.txs)
  const treino = treinoAlimentacao(master, month, num('protMeta', 180), num('protHoje', 0))
  const ano = anoRevista(data.txs, v('anoSel', today.slice(0, 4)))

  return (
    <section>
      <div className="card hero"><small>🔥 40 Ideias Novas</small><h2>40 ideias no app 👻</h2>
        <p className="hint">Tudo calculado dos seus dados reais do aparelho. Valores que você digita ficam salvos aqui, sem inventar preço nem taxa.</p></div>

      <Card n={1}><p className="big-num">{sem.cor} {brl(Math.max(0, sem.porDiaCents))}/dia</p>
        <p className="hint">Livre no mês: {brl(sem.livreCents)} · gasto hoje: {brl(sem.gastoHojeCents)} · faltam {sem.diasRestantes} dia(s). Base: {extras.monthlyLimitCents ? 'seu limite mensal' : 'receitas do mês'}.</p></Card>

      <Card n={2}><div className="weeks">{calor.map(d => <span key={d.dia} title={`${d.dia}: ${brl(d.cents)}`}
        style={{ textAlign: 'center', borderRadius: 6, padding: 4, background: ['transparent', '#14532d', '#a16207', '#c2410c', '#dc2626'][d.nivel] }}>{d.dia}</span>)}</div>
        <p className="hint">Verde leve, vermelho pesado. Toque/segure no dia para ver o valor.</p></Card>

      <Card n={3}><small>🏠 Valor do apartamento</small>
        <p className="big-num">{brl(valorApe)}</p>
        <In k="amorValorApe" label="Valor do apartamento (R$)" def={(valorApe / 100).toFixed(2).replace('.', ',')} />
        <In k="amorExtra" label="Amortizar extra (R$)" def="1000,00" />
        <p className="hint">Saldo Caixa: {brl(amor.saldoCents)} · taxa {amor.taxaPct}%/ano. Economiza <b>{brl(amor.interestSavedCents)}</b> de juros e <b>{amor.monthsSaved} mês(es)</b>. Estimativa, confira no contrato.</p></Card>

      <Card n={4}><div className="grid2"><In k="heHorasMes" label="Horas/mês" def="220" /><In k="hePct" label="Adicional %" def="50" /><In k="heQtd" label="Horas extras" def="10" /></div>
        <p className="hint">Sua hora: {brl(he.horaCents)} · hora extra: {brl(he.horaExtraCents)} · total: <b>{brl(he.totalCents)}</b> (salário contratual {brl(master.ultragaz.salarioContratualCents)}).</p></Card>

      <Card n={5}><div className="grid2"><In k="ferMeta" label="Meta da viagem (R$)" def="3000,00" /><In k="ferGuardado" label="Já guardado (R$)" /><In k="ferData" label="Data" def="2027-12-20" type="date" /></div>
        <p className="hint">{fer.pct}% · faltam {brl(fer.faltaCents)} em {fer.meses} mês(es) = <b>{brl(fer.porMesCents)}/mês</b>.</p></Card>

      <Card n={6}><p className="hint">{bol.vencidos} vencido(s) · total próximo: <b>{brl(bol.totalCents)}</b></p>
        {bol.itens.slice(0, 8).map((i, x) => <p key={x} className="hint">{i.venc < today ? '🔴' : '🟠'} {i.nome} · {brl(i.cents)} · {fmt(i.venc)}</p>)}</Card>

      <Card n={7}>{aniv.map((a, x) => <p key={x} className="hint">🎂 {a.nome} · {fmt(a.prox)} (em {a.emDias} dia(s)){a.cents ? ` · presente ${brl(a.cents)}` : ''}</p>)}
        <Add k="aniv" ph="Nome; valor presente; 2026-12-25" withDate /></Card>

      <Card n={8}><p className="hint">{rota.totals.count} entrega(s) · líquido {brl(rota.totals.net)} · {brl(rota.perKmCents)}/km · {brl(rota.perHourCents)}/hora.</p>
        {rota.byPlatform.map(p => <p key={p.platform} className="hint">🛵 {p.platform}: {brl(p.net)} · {brl(p.perKmCents)}/km</p>)}</Card>

      <Card n={9}><p className="hint">{desp.vencendo} vencendo em até 7 dias · total registrado {brl(desp.totalCents)}.</p>
        <Add k="despensa" ph="Item; valor; validade 2026-12-20" withDate /></Card>

      <Card n={10}><div className="grid2"><In k="pixPreco" label="Preço (R$)" def="1000,00" /><In k="pixDesc" label="Desconto Pix %" def="10" /><In k="pixCash" label="Cashback cartão %" def="1" /><In k="pixParc" label="Parcelas" def="10" /><In k="pixJuros" label="Juros/mês %" def="0" /></div>
        <p className="hint">Pix {brl(pix.pixCents)} · cartão à vista {brl(pix.cartaoVistaCents)} · parcelado {brl(pix.parceladoCents)} ({brl(pix.parcelaCents)}/mês). Melhor: <b>{pix.melhor}</b>, economia {brl(pix.economiaCents)}.</p></Card>

      <Card n={11}>{data.pots.slice(0, 8).map(p => <div key={p.id} className="barrow"><span>{p.emoji} {p.name}</span><div className="bar small"><span style={{ width: `${potProgress(p)}%` }} /></div><b>{potProgress(p)}%</b></div>)}
        <p className="hint">Seus sonhos são suas caixinhas reais: {brl(reserveTotal(data.pots))} guardados.</p></Card>

      <Card n={12}><In k="cdDias" label="Dias trabalhados no mês" def="26" />
        <p className="hint">Despesas {brl(cd.despesasCents)} = {brl(cd.porDiaCents)}/dia do mês ou <b>{brl(cd.porDiaTrabalhadoCents)}/dia trabalhado</b>. Receita/dia trabalhado: {brl(cd.receitaPorDiaTrabalhadoCents)}.</p></Card>

      <Card n={13}><p className="hint">Vales a descontar: <b>{brl(ben.valesPendentesCents)}</b> · diárias do mês: {brl(ben.diariasMesCents)} · salário contratual: {brl(ben.salarioContratualCents)}.</p>
        <Add k="beneficios" ph="Benefício; valor" /></Card>

      <Card n={14}><In k="gasLitros" label="Litros do tanque" def="5" />
        {gas.ordenados.map(i => <p key={i.id} className="hint">⛽ {i.label}: {brl(i.amountCents)}/litro</p>)}
        <p className="hint">Economia no tanque entre mais caro e mais barato: <b>{brl(gas.economiaTanqueCents)}</b>. Registre os postos do seu trajeto:</p>
        <Add k="postos" ph="Posto; preço por litro" /></Card>

      <Card n={15}><p className="big-num">🔥 {des.sequencia} dia(s)</p>
        <p className="hint">Total de dias sem gasto bobo: {des.total}.</p>
        <button onClick={() => setS({ noSpend: des.hojeMarcado ? s.noSpend.filter(d => d !== today) : [...s.noSpend, today] })}>
          {des.hojeMarcado ? 'Desmarcar hoje' : '✅ Hoje não gastei à toa'}</button></Card>

      <Card n={16}>{trocaBanco(data).map(a => <p key={a.id} className="hint">🏦 {a.name} ({a.kind}): <b>{brl(a.balanceCents)}</b></p>)}
        <p className="hint">Compare rendimento no Radar CDI antes de portar salário. Nunca pague taxa para “mudar de banco”.</p></Card>

      <Card n={17}>{gar.map(i => <p key={i.id} className="hint">🧾 {i.label}: garantia até {fmt(i.fim)} ({i.restamDias} dia(s))</p>)}
        <Add k="garantias" ph="Produto; valor; compra 2026-01-10; meses garantia" withDate /></Card>

      <Card n={18}><p className="hint">💡 Luz: última {brl(en.luz.ultimo)} · média {brl(en.luz.media)} · variação {en.luz.variacaoPct}%</p>
        <p className="hint">💧 Água: última {brl(en.agua.ultimo)} · média {brl(en.agua.media)} · variação {en.agua.variacaoPct}%</p>
        <Add k="energia" ph="Luz ou Água; valor; 2026-12-01" withDate /></Card>

      <Card n={19}>{rank.map((i, x) => <p key={i.id} className="hint">{['🥇', '🥈', '🥉'][x] || '⭐'} {i.label}: economizou {brl(i.amountCents)}</p>)}
        <p className="hint">Ranking só da economia, sem mostrar saldo de ninguém.</p>
        <Add k="ranking" ph="Nome; economizou" /></Card>

      <Card n={20}><p className="hint">Semana desde {fmt(semRes.inicio)}: entrou {brl(semRes.receitasCents)}, saiu {brl(semRes.despesasCents)}, saldo <b>{brl(semRes.saldoCents)}</b> em {semRes.lancamentos} lançamento(s).</p>
        {semRes.topCategoria && <p className="hint">Maior gasto: {semRes.topCategoria.categoria} {brl(semRes.topCategoria.cents)}.</p>}
        <button onClick={() => { try { const u = new SpeechSynthesisUtterance(`Kleyton, na semana entrou ${brl(semRes.receitasCents)} e saiu ${brl(semRes.despesasCents)}. Saldo ${brl(semRes.saldoCents)}.`); u.lang = 'pt-BR'; speechSynthesis.cancel(); speechSynthesis.speak(u) } catch { notify('Áudio não suportado neste aparelho.') } }}>🔊 Ouvir resumo</button></Card>

      <Card n={21}>{gps.slice(0, 8).map(c => <div key={c.category} className="barrow"><span>{c.category}</span><div className="bar small"><span style={{ width: `${Math.min(100, c.pct)}%` }} /></div><b>{c.pct}%</b></div>)}
        <p className="hint">Para onde cada real da receita do mês foi.</p></Card>

      <Card n={22}><p className="big-num">{brl(div.totalCents)}</p>
        {div.dividas.map(d => <div key={d.itemId} className="barrow"><span>{d.name} ({d.remainingInstallments}x)</span><div className="bar small"><span style={{ width: `${d.progressPct}%` }} /></div><b>{d.progressPct}%</b></div>)}
        <p className="hint">Dívidas parceladas do Planejamento 2027 esfriando mês a mês.</p></Card>

      <Card n={23}><In k="cofreMeses" label="Meta de meses" def="6" />
        <p className="hint">Reserva {brl(cofre.reservaCents)} cobre <b>{cofre.mesesCobertos} mês(es)</b> do seu custo atual ({brl(cofre.custoMesCents)}/mês). Faltam {brl(cofre.faltaCents)} para a meta.</p></Card>

      <Card n={24}>{c48.map(i => <p key={i.id} className="hint">{i.liberado ? '✅ Liberado' : `⏳ ${i.horas}h/48h`} {i.label} · {brl(i.amountCents)}</p>)}
        <Add k="compra48" ph="Quero comprar; valor" /></Card>

      <Card n={25}>{agenda.slice(0, 10).map((i, x) => <p key={x} className="hint">🗓️ {fmt(i.venc)} · {i.nome} · {brl(i.cents)}</p>)}</Card>

      <Card n={26}><div className="grid2"><In k="motoPreco" label="Preço moto nova (R$)" def="20000,00" /><In k="motoEntrada" label="Entrada (R$)" /><In k="motoParc" label="Parcelas" def="36" /><In k="motoJuros" label="Juros/mês %" def="1,5" /><In k="motoManutAtual" label="Manutenção atual/mês" def="300,00" /><In k="motoManutNova" label="Manutenção nova/mês" def="150,00" /></div>
        <p className="hint">Parcela {brl(moto.parcelaCents)} · custo mensal novo {brl(moto.custoMensalNovoCents)} x atual {brl(moto.custoMensalAtualCents)} = diferença <b>{brl(moto.diferencaMesCents)}/mês</b>.</p></Card>

      <Card n={27}><label>Uma linha de hoje<textarea value={s.diary[today] || ''} onChange={e => setS({ diary: { ...s.diary, [today]: e.target.value } })} placeholder="Ex.: segurei o gasto e guardei R$ 20" /></label>
        {Object.entries(s.diary).sort().reverse().slice(0, 5).map(([d, t]) => <p key={d} className="hint">📔 {fmt(d)}: {t}</p>)}</Card>

      <Card n={28}><div className="grid2"><In k="metaValor" label="Meta (R$)" def="500,00" /><In k="metaGuardado" label="Guardado (R$)" /><In k="metaDias" label="Dias" def="30" /></div>
        <p className="hint">{meta.pct}% · faltam {brl(meta.faltaCents)} = <b>{brl(meta.porDiaCents)}/dia</b>.</p></Card>

      <Card n={29}><p className="big-num">{chk.nota}/100</p>
        {chk.partes.map(p => <div key={p.label} className="barrow"><span>{p.label}</span><div className="bar small"><span style={{ width: `${(p.pontos / p.max) * 100}%` }} /></div><b>{p.pontos}</b></div>)}
        <p className="hint">Dívida parcelada atual: {brl(chk.dividaCents)}.</p></Card>

      <Card n={30}>{lojas.length ? lojas.map(l => <p key={l.lugar} className="hint">📍 {l.lugar}: {brl(l.cents)} em {l.count} lançamento(s)</p>)
        : <p className="hint">Lance despesas com 📍 local ativado e o mapa aparece aqui.</p>}</Card>

      <Card n={31}>{fantasmas.length ? fantasmas.map(f => <p key={f.nome} className="hint">👻 {f.nome}: {brl(f.mediaCents)}/mês em {f.meses} mês(es), total {brl(f.totalCents)}</p>)
        : <p className="hint">Nenhuma cobrança repetida detectada ainda.</p>}</Card>

      <Card n={32}><div className="grid2"><In k="pjTermo" label="Produto/serviço" /><In k="pjPreco" label="Preço agora (R$)" /></div>
        <p className="hint">{pj.veredito} · histórico: {pj.historico} compra(s), média {brl(pj.mediaCents)}.</p></Card>

      <Card n={33}><In k="pbCorte" label="Corte %" def="30" />
        {pb.itens.slice(0, 6).map(c => <p key={c.category} className="hint">✂️ {c.category}: cortar {brl(c.corteCents)} de {brl(c.cents)}</p>)}
        <p className="hint">Economia se apertar: <b>{brl(pb.economiaCents)}/mês</b> (sem mexer em essencial).</p></Card>

      <Card n={34}><In k="evoAporte" label="Aporte/mês (R$)" def="300,00" />
        <p className="hint">Reserva {brl(evo.reservaCents)} · faltam {brl(evo.falta10MilCents)} para R$ 10 mil ({evo.meses} mês(es) nesse ritmo).</p>
        {evo.projecao.map(p => <p key={p.meses} className="hint">📈 Em {p.meses} meses: {brl(p.cents)}</p>)}</Card>

      <Card n={35}><Checks k="kitMudanca" list={KIT_MUDANCA} />
        <Add k="kitMudancaItens" ph="Item da mudança; valor" /></Card>

      <Card n={36}><p className="hint">Comissões do mês: {brl(extra.comissoesMesCents)} · entregas líquido: {brl(extra.entregasLiquidoCents)} · total extra: <b>{brl(extra.totalCents)}</b>.</p>
        <Checks k="rendaExtra" list={RENDA_EXTRA_IDEIAS} /></Card>

      <Card n={37}><In k="sonoHoje" label="Horas dormidas ontem" def="7" />
        <button onClick={() => setS({ sleep: { ...s.sleep, [today]: num('sonoHoje', 7) } })}>😴 Registrar sono</button>
        <p className="hint">Média {sono.mediaHoras}h em {sono.dias} dia(s). Gasto médio dormindo pouco: {brl(sono.gastoSonoCurtoCents)} · dormindo bem: {brl(sono.gastoSonoBomCents)}.</p></Card>

      <Card n={38}><div className="grid2"><In k="protMeta" label="Meta proteína (g)" def="180" /><In k="protHoje" label="Proteína hoje (g)" /></div>
        <p className="hint">Treinos no mês: {treino.treinosMes} · água: {treino.aguaMl} ml · proteína: {treino.proteinaPct}% da meta. Respeite o joelho direito. 🦵</p></Card>

      <Card n={39}><Checks k="seguro" list={SEGURO_CHECK} />
        <p className="hint">Seguro só depois da reserva andando. Compare 3 cotações e nunca feche por pressão no telefone.</p>
        <Add k="seguros" ph="Seguro; valor/mês" /></Card>

      <Card n={40}><In k="anoSel" label="Ano" def={today.slice(0, 4)} />
        <p className="hint">Entrou {brl(ano.receitasCents)} · saiu {brl(ano.despesasCents)} · saldo <b>{brl(ano.saldoCents)}</b>.</p>
        {ano.melhor && <p className="hint">🏆 Melhor mês: {ano.melhor.mes} ({brl(ano.melhor.saldoMes)}) · pior: {ano.pior?.mes} ({brl(ano.pior?.saldoMes || 0)}).</p>}</Card>
    </section>
  )
}
