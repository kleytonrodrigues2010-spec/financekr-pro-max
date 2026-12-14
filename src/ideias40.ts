// FINANCEKR PRO MAX — 40 Ideias novas (aprovadas 14/12/2026)
// Motor puro/testável sobre dados reais do aparelho. Nada inventado:
// preços, taxas e metas são os que ele registra; sem API externa nova.
import { categoryTotals, monthKey, monthTotals, reserveTotal, totalBalance, type AppData, type Tx } from './lib'
import { debtsOf, type Planning2027 } from './planning2027'
import { deliverySummary, simulateAmortization, ultragazPendingCents, type MasterData } from './master'

export interface Item40 { id: string; label: string; amountCents: number; date: string; extra: string; done?: boolean }
export interface Ideias40State {
  values: Record<string, string>
  items: Record<string, Item40[]>
  checks: Record<string, string[]>
  diary: Record<string, string>
  sleep: Record<string, number> // data -> horas
  noSpend: string[] // datas sem gasto bobo marcadas
}
export const emptyIdeias40: Ideias40State = { values: {}, items: {}, checks: {}, diary: {}, sleep: {}, noSpend: [] }
export const normalizeIdeias40 = (s?: Partial<Ideias40State> | null): Ideias40State => ({
  values: s?.values || {}, items: s?.items || {}, checks: s?.checks || {},
  diary: s?.diary || {}, sleep: s?.sleep || {}, noSpend: Array.isArray(s?.noSpend) ? s.noSpend : [],
})

export const IDEIAS40 = [
  '🚦 Semáforo do Dia','🌡️ Mapa de Calor do Mês','🏠 Amortizar o Apê','⏰ Hora Extra Vale a Pena?',
  '🏖️ Planejador de Férias KR','🔎 Radar de Boletos Esquecidos','🎂 Aniversários e Presentes','🛵 Rota Lucrativa',
  '🥫 Despensa Inteligente','💳 Pix ou Cartão?','🌟 Quadro dos Sonhos','📅 Custo por Dia Trabalhado',
  '🎁 Benefícios da Empresa','⛽ Gasolina no Trajeto','🔥 Desafio Sem Gastar','🏦 Troca de Banco Esperta',
  '🧾 Garantias e Notas','💡 Energia e Água Esperta','🏆 Ranking da Economia','👻 Resumo de Domingo',
  '🧭 GPS do Salário','🌡️ Termômetro da Dívida','🛟 Cofre de Emergência 2.0','⏳ Compra Inteligente 48h',
  '🗓️ Agenda do Dinheiro','🏍️ Simulador Troca de Moto','📔 Diário do Gasparzinho','⚡ Meta Relâmpago',
  '🩺 Check-up Financeiro','🗺️ Mapa das Lojas','👻 Assinatura Fantasma','⚖️ Preço Justo KR',
  '🅱️ Plano B do Mês','📈 Evolução da Reserva','📦 Kit Mudança do Apê','💰 Renda Extra no Bolso',
  '😴 Sono e Bolso','💪 Treino x Alimentação','🛡️ Seguro sem Medo','🎬 Ano em Revista KR',
] as const

const daysInMonth = (month: string) => new Date(Number(month.slice(0,4)), Number(month.slice(5,7)), 0).getDate()
const addDays = (iso: string, n: number) => { const d = new Date(iso+'T12:00:00'); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10) }
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b)-Date.parse(a))/86400000)

// 1 Semáforo do Dia: quanto pode gastar hoje sem furar o mês.
export function semaforoDia(data: AppData, month: string, today: string, limitCents: number) {
  const t = monthTotals(data.txs, month)
  const base = limitCents > 0 ? limitCents : t.receitas
  const restam = Math.max(0, daysInMonth(month) - Number(today.slice(8,10)) + 1)
  const livre = base - t.despesas
  const porDia = restam > 0 ? Math.floor(livre / restam) : livre
  const gastoHoje = data.txs.filter(x=>x.type==='despesa'&&x.date===today).reduce((s,x)=>s+x.amountCents,0)
  const cor = livre <= 0 || gastoHoje > porDia*1.5 ? '🔴' : gastoHoje > porDia ? '🟡' : '🟢'
  return { baseCents: base, livreCents: livre, porDiaCents: porDia, gastoHojeCents: gastoHoje, diasRestantes: restam, cor }
}
// 2 Mapa de calor: gasto por dia do mês.
export function mapaCalor(txs: Tx[], month: string) {
  const dias = Array.from({length: daysInMonth(month)}, (_,i)=>({ dia: i+1, cents: 0 }))
  for (const t of txs) if (t.type==='despesa' && monthKey(t.date)===month) dias[Number(t.date.slice(8,10))-1].cents += t.amountCents
  const max = Math.max(1, ...dias.map(d=>d.cents))
  return dias.map(d=>({ ...d, nivel: d.cents===0?0:Math.ceil((d.cents/max)*4) }))
}
// 3 Amortizar o apê com extra (usa simulador existente do financiamento).
export function amortizarApe(master: MasterData, extraCents: number) {
  const f = master.financing
  const saldo = f.saldoDevedorCaixaCents || f.saldoDevedorCents || f.financiadoCents
  const taxa = f.jurosEfetivoPct || f.taxaJurosAnualPct || 0
  const r = simulateAmortization(saldo, taxa, f.prazoMeses || 420, extraCents, 'prazo')
  return { saldoCents: saldo, taxaPct: taxa, ...r }
}
// 4 Hora extra: valor real da hora dele.
export function horaExtra(salarioCents: number, horasMes: number, pctExtra: number, horasExtras: number) {
  const hora = horasMes>0 ? salarioCents/horasMes : 0
  const horaExtraCents = Math.round(hora*(1+pctExtra/100))
  return { horaCents: Math.round(hora), horaExtraCents, totalCents: horaExtraCents*horasExtras }
}
// 5 Férias: guardar por mês até a data.
export function ferias(metaCents: number, guardadoCents: number, today: string, dataViagem: string) {
  const meses = Math.max(1, Math.ceil(daysBetween(today, dataViagem)/30))
  const falta = Math.max(0, metaCents-guardadoCents)
  return { faltaCents: falta, meses, porMesCents: Math.ceil(falta/meses), pct: metaCents>0?Math.min(100,Math.round(guardadoCents/metaCents*100)):0 }
}
// 6 Boletos esquecidos: não pagos vencidos/vencendo + planejamento.
export function boletosEsquecidos(data: AppData, planning: Planning2027, today: string) {
  const txs = data.txs.filter(t=>t.type==='despesa'&&!t.paid).map(t=>({ nome:t.description, cents:t.amountCents, venc:t.dueDate||t.date }))
  const plan = planning.entries.filter(e=>!e.paid&&!e.deleted&&e.dueDate<=addDays(today,30)).map(e=>({ nome:e.name, cents:e.amountCents, venc:e.dueDate }))
  const todos = [...txs, ...plan].sort((a,b)=>a.venc.localeCompare(b.venc))
  return { itens: todos.slice(0,12), totalCents: todos.reduce((s,i)=>s+i.cents,0),
    vencidos: todos.filter(i=>i.venc<today).length }
}
// 7 Aniversários: família (master) + itens dele, próximos 90 dias.
export function aniversarios(master: MasterData, items: Item40[], today: string) {
  const fontes = [...master.family.filter(f=>f.birth).map(f=>({nome:f.name, data:f.birth, cents:0})),
    ...items.map(i=>({nome:i.label, data:i.date, cents:i.amountCents}))]
  const ano = Number(today.slice(0,4))
  return fontes.map(f=>{ const md=f.data.slice(5,10); let prox=`${ano}-${md}`; if(prox<today) prox=`${ano+1}-${md}`
    return { ...f, prox, emDias: daysBetween(today, prox) } }).sort((a,b)=>a.emDias-b.emDias).slice(0,10)
}
// 8 Rota lucrativa: entregas reais por km/hora.
export const rotaLucrativa = (master: MasterData) => deliverySummary(master.deliveryRuns, master.deliveryCostPerKmCents || 40)
// 9 Despensa: itens com validade, vencendo em 7 dias.
export function despensa(items: Item40[], today: string) {
  const ordenados=[...items].sort((a,b)=>a.date.localeCompare(b.date))
  return { itens: ordenados, vencendo: ordenados.filter(i=>i.date&&daysBetween(today,i.date)<=7).length,
    totalCents: items.reduce((s,i)=>s+i.amountCents,0) }
}
// 10 Pix x cartão: desconto Pix vs cashback/pontos e custo de parcelar.
export function pixOuCartao(precoCents: number, descontoPixPct: number, cashbackPct: number, parcelas: number, jurosMesPct: number) {
  const pix = Math.round(precoCents*(1-descontoPixPct/100))
  const cartaoVista = Math.round(precoCents*(1-cashbackPct/100))
  const i = jurosMesPct/100
  const parcela = parcelas>1&&i>0 ? Math.round(precoCents*i/(1-Math.pow(1+i,-parcelas))) : Math.round(precoCents/Math.max(1,parcelas))
  const parcelado = parcela*Math.max(1,parcelas)
  const melhor = pix<=cartaoVista&&pix<=parcelado?'Pix':cartaoVista<=parcelado?'Cartão à vista':'Parcelado'
  return { pixCents:pix, cartaoVistaCents:cartaoVista, parcelaCents:parcela, parceladoCents:parcelado, melhor,
    economiaCents: Math.max(pix,cartaoVista,parcelado)-Math.min(pix,cartaoVista,parcelado) }
}
// 12 Custo por dia.
export function custoDia(data: AppData, month: string, diasTrabalhados: number) {
  const t=monthTotals(data.txs,month); const dias=daysInMonth(month)
  return { despesasCents:t.despesas, porDiaCents:Math.round(t.despesas/dias),
    porDiaTrabalhadoCents: diasTrabalhados>0?Math.round(t.despesas/diasTrabalhados):0,
    receitaPorDiaTrabalhadoCents: diasTrabalhados>0?Math.round(t.receitas/diasTrabalhados):0 }
}
// 13 Benefícios: vales a descontar + diárias do mês + itens dele.
export function beneficios(master: MasterData, month: string) {
  const diarias=master.ultragaz.diarias.filter(d=>monthKey(d.date)===month).reduce((s,d)=>s+d.amountCents,0)
  return { valesPendentesCents: ultragazPendingCents(master.ultragaz), diariasMesCents: diarias,
    salarioContratualCents: master.ultragaz.salarioContratualCents }
}
// 14 Gasolina: postos registrados por ele, mais barato e economia no tanque.
export function gasolina(items: Item40[], litros: number) {
  const ordenados=[...items].filter(i=>i.amountCents>0).sort((a,b)=>a.amountCents-b.amountCents)
  const barato=ordenados[0], caro=ordenados[ordenados.length-1]
  return { ordenados, barato, economiaTanqueCents: barato&&caro?Math.round((caro.amountCents-barato.amountCents)*litros):0 }
}
// 15 Desafio sem gastar: sequência atual e recorde a partir das datas marcadas.
export function desafioSemGastar(datas: string[], today: string) {
  const set=new Set(datas); let seq=0; let cursor=set.has(today)?today:addDays(today,-1)
  while(set.has(cursor)){seq++;cursor=addDays(cursor,-1)}
  return { sequencia: seq, total: set.size, hojeMarcado: set.has(today) }
}
// 16 Troca de banco: saldos reais por conta.
export const trocaBanco=(data:AppData)=>[...data.accounts].sort((a,b)=>b.balanceCents-a.balanceCents)
// 17 Garantias: vencimento a partir da compra + meses.
export function garantias(items: Item40[], today: string) {
  return items.map(i=>{const meses=parseInt(i.extra)||12;const d=new Date(i.date+'T12:00:00');d.setMonth(d.getMonth()+meses)
    const fim=d.toISOString().slice(0,10);return{...i,fim,restamDias:daysBetween(today,fim)}}).sort((a,b)=>a.restamDias-b.restamDias)
}
// 18 Energia/água: histórico dele (label conta, amount, date mês).
export function energiaAgua(items: Item40[]) {
  const porConta=(nome:string)=>items.filter(i=>i.label.toLowerCase().includes(nome)).sort((a,b)=>a.date.localeCompare(b.date))
  const resumo=(l:Item40[])=>({itens:l,ultimo:l[l.length-1]?.amountCents||0,
    media:l.length?Math.round(l.reduce((s,i)=>s+i.amountCents,0)/l.length):0,
    variacaoPct:l.length>1&&l[l.length-2].amountCents?Math.round((l[l.length-1].amountCents/l[l.length-2].amountCents-1)*100):0})
  return { luz: resumo(porConta('luz')), agua: resumo(porConta('água').concat(porConta('agua'))) }
}
// 20 Resumo de domingo: semana real.
export function resumoSemana(data: AppData, today: string) {
  const inicio=addDays(today,-6); const semana=data.txs.filter(t=>t.date>=inicio&&t.date<=today)
  const receitas=semana.filter(t=>t.type==='receita').reduce((s,t)=>s+t.amountCents,0)
  const despesas=semana.filter(t=>t.type==='despesa').reduce((s,t)=>s+t.amountCents,0)
  const cats=new Map<string,number>(); for(const t of semana) if(t.type==='despesa') cats.set(t.category,(cats.get(t.category)||0)+t.amountCents)
  const top=[...cats.entries()].sort((a,b)=>b[1]-a[1])[0]
  return { inicio, receitasCents:receitas, despesasCents:despesas, saldoCents:receitas-despesas,
    topCategoria: top?{categoria:top[0],cents:top[1]}:null, lancamentos:semana.length }
}
// 21 GPS do salário: categorias do mês sobre a receita.
export function gpsSalario(data: AppData, month: string) {
  const t=monthTotals(data.txs,month)
  return categoryTotals(data.txs,month).map(c=>({...c,pct:t.receitas>0?Math.round(c.cents/t.receitas*100):0}))
}
// 22 Termômetro da dívida: parcelas restantes do planejamento.
export function termometroDivida(planning: Planning2027) {
  const dividas=debtsOf(planning)
  return { dividas, totalCents: dividas.reduce((s,d)=>s+(d.remainingCents||0),0) }
}
// 23 Cofre de emergência: meses de custo cobertos pela reserva.
export function cofreEmergencia(data: AppData, month: string, metaMeses: number) {
  const custo=monthTotals(data.txs,month).despesas; const reserva=reserveTotal(data.pots)
  return { reservaCents:reserva, custoMesCents:custo, mesesCobertos:custo>0?Math.round(reserva/custo*10)/10:0,
    metaCents:custo*metaMeses, faltaCents:Math.max(0,custo*metaMeses-reserva) }
}
// 24 Compra 48h: itens aguardando, liberados após 48h.
export function compra48(items: Item40[], nowISO: string) {
  return items.map(i=>{const horas=(Date.parse(nowISO)-Date.parse(i.date))/3600000
    return{...i,horas:Math.floor(horas),liberado:horas>=48}}).sort((a,b)=>b.horas-a.horas)
}
// 25 Agenda do dinheiro: próximos vencimentos planejamento + txs.
export const agendaDinheiro=(data:AppData,planning:Planning2027,today:string)=>boletosEsquecidos(data,planning,today).itens
// 26 Troca de moto: custo mensal ficar x financiar.
export function trocaMoto(precoCents:number, entradaCents:number, parcelas:number, jurosMesPct:number, manutencaoAtualCents:number, manutencaoNovaCents:number) {
  const financiar=Math.max(0,precoCents-entradaCents); const i=jurosMesPct/100
  const parcela=parcelas>0?(i>0?Math.round(financiar*i/(1-Math.pow(1+i,-parcelas))):Math.round(financiar/parcelas)):0
  return { parcelaCents:parcela, totalFinanciadoCents:parcela*parcelas+entradaCents,
    custoMensalNovoCents:parcela+manutencaoNovaCents, custoMensalAtualCents:manutencaoAtualCents,
    diferencaMesCents:parcela+manutencaoNovaCents-manutencaoAtualCents }
}
// 28 Meta relâmpago.
export const metaRelampago=(metaCents:number,guardadoCents:number,dias:number)=>({
  faltaCents:Math.max(0,metaCents-guardadoCents), porDiaCents:dias>0?Math.ceil(Math.max(0,metaCents-guardadoCents)/dias):0,
  pct:metaCents>0?Math.min(100,Math.round(guardadoCents/metaCents*100)):0 })
// 29 Check-up: nota 0-100 dos dados reais.
export function checkup(data: AppData, planning: Planning2027, month: string, today: string) {
  const t=monthTotals(data.txs,month); const reserva=reserveTotal(data.pots)
  const vencidos=data.txs.filter(x=>x.type==='despesa'&&!x.paid&&(x.dueDate||x.date)<today).length
  const partes=[
    {label:'Reserva (meta R$ 10 mil)',pontos:Math.round(Math.min(1,reserva/1000000)*30),max:30},
    {label:'Sobrou no mês',pontos:t.receitas>0?Math.round(Math.max(0,Math.min(1,t.saldoMes/t.receitas))*30):0,max:30},
    {label:'Sem conta vencida',pontos:Math.max(0,20-vencidos*5),max:20},
    {label:'Saldo positivo nas contas',pontos:totalBalance(data.accounts)>0?20:0,max:20},
  ]
  return { nota:partes.reduce((s,p)=>s+p.pontos,0), partes, dividaCents:termometroDivida(planning).totalCents }
}
// 30 Mapa das lojas: gasto por lugar lançado (📍).
export function mapaLojas(txs: Tx[]) {
  const m=new Map<string,{cents:number,count:number}>()
  for(const t of txs){ if(t.type!=='despesa'||!t.place?.label) continue
    const cur=m.get(t.place.label)||{cents:0,count:0}; cur.cents+=t.amountCents; cur.count++; m.set(t.place.label,cur) }
  return [...m.entries()].map(([lugar,...v])=>({lugar,...v[0]})).sort((a,b)=>b.cents-a.cents).slice(0,10)
}
// 31 Assinatura fantasma: mesma descrição/categoria repetida em meses.
export function assinaturaFantasma(txs: Tx[]) {
  const m=new Map<string,{cents:number,meses:Set<string>,count:number}>()
  for(const t of txs){ if(t.type!=='despesa') continue; const k=t.description.trim().toLowerCase()
    const cur=m.get(k)||{cents:0,meses:new Set<string>(),count:0}; cur.cents+=t.amountCents; cur.meses.add(monthKey(t.date)); cur.count++; m.set(k,cur) }
  return [...m.entries()].filter(([,v])=>v.meses.size>=2)
    .map(([nome,v])=>({nome,totalCents:v.cents,meses:v.meses.size,mediaCents:Math.round(v.cents/v.count)}))
    .sort((a,b)=>b.totalCents-a.totalCents).slice(0,10)
}
// 32 Preço justo: preço novo x média histórica da descrição.
export function precoJusto(txs: Tx[], termo: string, precoCents: number) {
  const hist=txs.filter(t=>t.type==='despesa'&&termo&&t.description.toLowerCase().includes(termo.toLowerCase()))
  const media=hist.length?Math.round(hist.reduce((s,t)=>s+t.amountCents,0)/hist.length):0
  return { historico:hist.length, mediaCents:media,
    veredito:!media?'Sem histórico ainda':precoCents<=media*0.95?'🟢 Barato pelo seu histórico':precoCents<=media*1.05?'🟡 Preço normal':'🔴 Caro pelo seu histórico' }
}
// 33 Plano B: categorias cortáveis (não essenciais) do mês.
export function planoB(data: AppData, month: string, cortePct: number) {
  const essenciais=['apartamento','contas','saúde','saude','transporte','moto','alimentação','alimentacao']
  const cats=categoryTotals(data.txs,month).filter(c=>!essenciais.some(e=>c.category.toLowerCase().includes(e)))
  return { itens:cats.map(c=>({...c,corteCents:Math.round(c.cents*cortePct/100)})),
    economiaCents:cats.reduce((s,c)=>s+Math.round(c.cents*cortePct/100),0) }
}
// 34 Evolução da reserva: caixinhas + projeção.
export function evolucaoReserva(data: AppData, aporteMesCents: number) {
  const reserva=reserveTotal(data.pots); const falta=Math.max(0,1000000-reserva)
  return { reservaCents:reserva, falta10MilCents:falta,
    meses:aporteMesCents>0?Math.ceil(falta/aporteMesCents):0,
    projecao:[3,6,12].map(m=>({meses:m,cents:reserva+aporteMesCents*m})) }
}
// 36 Renda extra: comissões/entregas registradas.
export function rendaExtra(master: MasterData, month: string) {
  const comissoes=master.achadinhos.filter(r=>monthKey(r.date)===month).reduce((s,r)=>s+r.amountCents,0)
  const entregas=rotaLucrativa(master).totals.net
  return { comissoesMesCents:comissoes, entregasLiquidoCents:entregas, totalCents:comissoes+entregas }
}
// 37 Sono e bolso: média de sono x gasto nos dias registrados.
export function sonoBolso(sleep: Record<string,number>, txs: Tx[]) {
  const dias=Object.entries(sleep); if(!dias.length) return {mediaHoras:0,gastoSonoCurtoCents:0,gastoSonoBomCents:0,dias:0}
  const gasto=(data:string)=>txs.filter(t=>t.type==='despesa'&&t.date===data).reduce((s,t)=>s+t.amountCents,0)
  const curtos=dias.filter(([,h])=>h<6), bons=dias.filter(([,h])=>h>=7)
  const media=(l:[string,number][])=>l.length?Math.round(l.reduce((s,[d])=>s+gasto(d),0)/l.length):0
  return { mediaHoras:Math.round(dias.reduce((s,[,h])=>s+h,0)/dias.length*10)/10,
    gastoSonoCurtoCents:media(curtos), gastoSonoBomCents:media(bons), dias:dias.length }
}
// 38 Treino x alimentação: treinos e água registrados.
export function treinoAlimentacao(master: MasterData, month: string, proteinaMetaG: number, proteinaHojeG: number) {
  const treinos=master.workouts.filter(w=>monthKey(w.date)===month).length
  return { treinosMes:treinos, aguaMl:master.waterMl, garrafaMl:master.bottleMl,
    proteinaPct:proteinaMetaG>0?Math.min(100,Math.round(proteinaHojeG/proteinaMetaG*100)):0 }
}
// 40 Ano em revista: totais do ano e melhor/pior mês.
export function anoRevista(txs: Tx[], ano: string) {
  const meses=Array.from({length:12},(_,i)=>`${ano}-${String(i+1).padStart(2,'0')}`)
    .map(m=>({mes:m,...monthTotals(txs,m)})).filter(m=>m.receitas||m.despesas)
  const receitas=meses.reduce((s,m)=>s+m.receitas,0), despesas=meses.reduce((s,m)=>s+m.despesas,0)
  const ordenados=[...meses].sort((a,b)=>b.saldoMes-a.saldoMes)
  return { meses, receitasCents:receitas, despesasCents:despesas, saldoCents:receitas-despesas,
    melhor:ordenados[0]||null, pior:ordenados[ordenados.length-1]||null }
}
export const KIT_MUDANCA = ['Sala: sofá/TV','Cozinha: fogão/geladeira','Quarto: cama/guarda-roupa','Banheiro: chuveiro/espelho','Lavanderia: máquina','Iluminação e cortinas','Ferramentas básicas','Mudança/transporte','ITBI e cartório','Reserva pós-chaves']
export const SEGURO_CHECK = ['Seguro da moto','Seguro residencial (pós-chaves)','Seguro de vida','Plano de saúde','Reserva de emergência antes de seguro caro']
export const RENDA_EXTRA_IDEIAS = ['Achadinhos: 1 Reel por dia','Entregas domingo/feriado (diária)','Vender item parado em casa','Indicar produto que já usa']
