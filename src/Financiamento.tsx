import { useState } from 'react'
import { brl, parseMoney, todayISO } from './lib'
import ApartamentoIndices from './ApartamentoIndices'
import {
  consorcioProjection, financingBalanceCents, financingRatePct, payoffScenarios, payoffSimulation, pricePayment, simulateAmortization,
  type Consorcio, type Financing, type MasterData,
} from './master'

type Set = (p: Partial<MasterData>) => void
const fmt = (cents: number) => (cents ? (cents / 100).toFixed(2).replace('.', ',') : '')
const pct = (v: number) => (v ? String(v).replace('.', ',') : '')
const parsePct = (s: string) => parseFloat(s.replace(',', '.')) || 0
const parseIntSafe = (s: string) => parseInt(s.replace(/\D/g, '')) || 0

function Money({ label, value, onChange, hint }: { label: string; value: number; onChange: (c: number) => void; hint?: string }) {
  return <label>{label}<input inputMode="decimal" defaultValue={fmt(value)} placeholder="0,00"
    onChange={(e) => onChange(parseMoney(e.target.value))} />{hint && <small className="hint">{hint}</small>}</label>
}
function Num({ label, value, onChange, decimal }: { label: string; value: number; onChange: (n: number) => void; decimal?: boolean }) {
  return <label>{label}<input inputMode="decimal" defaultValue={decimal ? pct(value) : (value || '')} placeholder="0"
    onChange={(e) => onChange(decimal ? parsePct(e.target.value) : parseIntSafe(e.target.value))} /></label>
}
function Text({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (s: string) => void; placeholder?: string }) {
  return <label>{label}<input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>
}

export function Financiamento({ master, set, notify }: { master: MasterData; set: Set; notify: (m: string) => void }) {
  const f = master.financing
  const up = (patch: Partial<Financing>) => set({ financing: { ...f, ...patch } })
  const saldo = financingBalanceCents(f)
  const taxa = financingRatePct(f)
  const mesesRestantes = Math.max(0, f.prazoMeses - f.parcelasPagasPosChaves)
  const prestacaoPrice = pricePayment(saldo, taxa, mesesRestantes || f.prazoMeses)
  const amortPrazo = simulateAmortization(saldo, taxa, mesesRestantes || f.prazoMeses, f.amortizacaoExtraCents, 'prazo')
  const amortPrestacao = simulateAmortization(saldo, taxa, mesesRestantes || f.prazoMeses, f.amortizacaoExtraCents, 'prestacao')
  const anosMeses = (m: number) => `${Math.floor(m / 12)} anos e ${m % 12} ${m % 12 === 1 ? 'mês' : 'meses'}`
  const entradaRestante = Math.max(0, f.entradaParcelasTotal - f.entradaParcelasPagas) * f.entradaParcelaCents
  const inccSobreRestante = Math.round(entradaRestante * (f.inccPct / 100))
  const trSobreSaldo = Math.round(saldo * (f.trPct / 100))
  const itbiEstimado = f.itbiCents || Math.round(f.valorImovelCents * (f.itbiPct / 100))
  const historicoPago = f.jurosObraHistorico.reduce((s, r) => s + r.paidCents, 0)
  // Simulação Caixa: prazo em anos E meses, sincronizados e editáveis.
  const mesesQuitarInicial = f.metaMesesQuitar && f.metaMesesQuitar > 0
    ? f.metaMesesQuitar
    : Math.round((f.metaAnosQuitar && f.metaAnosQuitar > 0 ? f.metaAnosQuitar : 15) * 12)
  const [anosStr, setAnosStr] = useState(String(mesesQuitarInicial / 12))
  const [mesesStr, setMesesStr] = useState(String(mesesQuitarInicial))
  const mesesQuitar = Math.max(1, parseInt(mesesStr.replace(/\D/g, '')) || mesesQuitarInicial)
  const anosQuitar = mesesQuitar / 12
  const aplicarMeses = (meses: number) => {
    const m = Math.max(1, Math.round(meses))
    setMesesStr(String(m)); setAnosStr(String(m / 12))
    up({ metaMesesQuitar: m, metaAnosQuitar: m / 12 })
  }
  const tarifaSegurosMes = (f.posChavesTarifaCents || 0) + (f.posChavesSegurosCents || 0)
  const quitar = payoffSimulation(saldo, taxa, anosQuitar, mesesRestantes || f.prazoMeses, tarifaSegurosMes)
  const cenariosQuitar = payoffScenarios(saldo, taxa, [5, 10, 15, 20, 25, 30, 35], mesesRestantes || f.prazoMeses, tarifaSegurosMes)
  const entradaDeclarada = f.entradaTotalCents || f.recursosPropriosDeclaradosCents || 0

  return (
    <>
      <ApartamentoIndices master={master} set={set} notify={notify} />
      <div className="card">
        <h3>🏠 Imóvel e entrada</h3>
        <p className="hint">Fonte: {f.fonte} Tudo editável e salvo neste aparelho + no backup JSON.</p>
        <div className="grid2">
          <Text label="Empreendimento" value={f.empreendimento} onChange={(v) => up({ empreendimento: v })} />
          <Text label="Torre / unidade" value={f.torreUnidade} onChange={(v) => up({ torreUnidade: v })} />
        </div>
        <div className="grid2">
          <Text label="Área (m²)" value={f.areaM2} onChange={(v) => up({ areaM2: v })} />
          <Money label="Valor total do imóvel (R$)" value={f.valorImovelCents} onChange={(v) => up({ valorImovelCents: v })} hint="Aquisição declarada no contrato Caixa; preço comercial fica no card acima." />
        </div>
        <div className="grid2">
          <Money label="Entrada total (R$)" value={f.entradaTotalCents} onChange={(v) => up({ entradaTotalCents: v })} />
          <Money label="Parcela mensal da entrada (R$)" value={f.entradaParcelaCents} onChange={(v) => up({ entradaParcelaCents: v })} />
        </div>
        <div className="grid2">
          <Num label="Parcelas da entrada (total)" value={f.entradaParcelasTotal} onChange={(v) => up({ entradaParcelasTotal: v })} />
          <Num label="Parcelas da entrada pagas" value={f.entradaParcelasPagas} onChange={(v) => up({ entradaParcelasPagas: v })} />
        </div>
        <div className="grid2">
          <Num label="Dia do vencimento da entrada" value={f.entradaDiaVencimento} onChange={(v) => up({ entradaDiaVencimento: v })} />
          <Money label="Entrada anual / balão (R$)" value={f.entradaAnualCents} onChange={(v) => up({ entradaAnualCents: v })} />
        </div>
        <label>Data da próxima entrada anual<input type="date" value={f.entradaAnualData}
          onChange={(e) => up({ entradaAnualData: e.target.value })} /></label>
        <div className="grid2">
          <Money label="Parcela intermediária (R$)" value={f.intermediariaCents} onChange={(v) => up({ intermediariaCents: v })} />
          <Num label="Qtd. de intermediárias" value={f.intermediariasQtd} onChange={(v) => up({ intermediariasQtd: v })} />
        </div>
        <Text label="Observação das intermediárias" value={f.intermediariaObs} onChange={(v) => up({ intermediariaObs: v })} placeholder="Ex.: semestral, na entrega das chaves…" />
        <p>Entrada mensal restante estimada: <b>{brl(entradaRestante)}</b>
          ({Math.max(0, f.entradaParcelasTotal - f.entradaParcelasPagas)} × {brl(f.entradaParcelaCents)})
          {f.intermediariasQtd > 0 && <> · intermediárias: <b>{brl(f.intermediariaCents * f.intermediariasQtd)}</b></>}</p>
      </div>

      <div className="card">
        <h3>🏦 Financiamento {f.banco} {f.sistema} — pós-chaves</h3>
        <p className="hint">PRICE {f.prazoMeses} meses é referência do MASTER a confirmar no contrato. Juros de obra (fase construção) ficam separados da prestação pós-chaves — nunca somados como simultâneos.</p>
        <div className="grid2">
          <Text label="Banco" value={f.banco} onChange={(v) => up({ banco: v })} />
          <Text label="Sistema (PRICE/SAC)" value={f.sistema} onChange={(v) => up({ sistema: v })} />
        </div>
        <div className="grid2">
          <Money label="Valor financiado (R$)" value={f.financiadoCents} onChange={(v) => up({ financiadoCents: v })} />
          <Num label="Prazo (meses)" value={f.prazoMeses} onChange={(v) => up({ prazoMeses: v })} />
        </div>
        <div className="grid2">
          <Num decimal label="Taxa de juros (% ao ano)" value={taxa} onChange={(v) => up({ taxaJurosAnualPct: v })} />
          <Money label="Prestação de referência do backup (R$/mês)" value={f.prestacaoReferenciaCents} onChange={(v) => up({ prestacaoReferenciaCents: v })} hint="Campo “monthly” do backup — confirmar se é a prestação pós-chaves." />
        </div>
        <div className="grid2">
          <Money label="Saldo devedor atual (R$)" value={f.saldoDevedorCents} onChange={(v) => up({ saldoDevedorCents: v })} hint="Vazio = usa o valor financiado nos cálculos." />
          <Num label="Parcelas pós-chaves pagas" value={f.parcelasPagasPosChaves} onChange={(v) => up({ parcelasPagasPosChaves: v })} />
        </div>
        <label>Início previsto do pós-chaves<input type="date" value={f.posChavesInicio}
          onChange={(e) => up({ posChavesInicio: e.target.value })} /></label>
        {taxa > 0
          ? <p>Prestação PRICE calculada: <b>{brl(prestacaoPrice)}/mês</b> sobre saldo de {brl(saldo)} em {mesesRestantes} meses, taxa {String(taxa).replace('.', ',')}% ao ano do contrato
              {f.prestacaoReferenciaCents > 0 && <> · referência do backup: {brl(f.prestacaoReferenciaCents)}</>}</p>
          : <p className="hint">Informe a taxa de juros do contrato para calcular a prestação PRICE e a amortização. Sem taxa, não invento prestação.</p>}
      </div>


      <div className="card">
        <h3>📜 Contrato CAIXA — Financial Intelligence</h3>
        <p className="hint">Valores do contrato, editáveis. Preço comercial, aquisição declarada e garantia são coisas diferentes. Recursos próprios declarados não são valores pagos. Documentos ficam privados, fora do código.</p>
        <div className="grid2">
          <Money label="Aquisição declarada no contrato (R$)" value={f.aquisicaoContratoCents||0} onChange={(v)=>up({aquisicaoContratoCents:v})} />
          <Money label="Garantia fiduciária (R$)" value={f.garantiaCents||0} onChange={(v)=>up({garantiaCents:v})} />
        </div>
        <div className="grid2">
          <Money label="Recursos próprios declarados (R$)" value={f.recursosPropriosDeclaradosCents||0} onChange={(v)=>up({recursosPropriosDeclaradosCents:v})} hint="Declarado no contrato — não significa pago." />
          <Money label="Preço comercial aprox. (R$)" value={f.comercialCents||0} onChange={(v)=>up({comercialCents:v})} hint="Conferir no contrato comercial." />
        </div>
        <div className="grid2">
          <Num label="Prazo construção (meses)" value={f.prazoConstrucaoMeses||0} onChange={(v)=>up({prazoConstrucaoMeses:v})} />
          <Num label="Prazo amortização (meses)" value={f.prazoMeses} onChange={(v)=>up({prazoMeses:v})} />
        </div>
        <div className="grid2">
          <Num decimal label="Juros nominais (% a.a.)" value={f.jurosNominalPct||0} onChange={(v)=>up({jurosNominalPct:v})} />
          <Num decimal label="Juros efetivos (% a.a.)" value={f.jurosEfetivoPct||0} onChange={(v)=>up({jurosEfetivoPct:v})} />
        </div>
        <div className="grid2">
          <Num decimal label="Taxa mensal do contrato (%)" value={f.taxaMensalPct||0} onChange={(v)=>up({taxaMensalPct:v})} />
          <Num label="Dia do vencimento" value={f.diaVencimento||13} onChange={(v)=>up({diaVencimento:v})} />
        </div>
        <label>Primeiro vencimento<input type="date" value={f.primeiroVencimento||''} onChange={(e)=>up({primeiroVencimento:e.target.value})} /></label>
        <p>Subsídio {brl(f.subsidioCents||0)} · FGTS no contrato {brl(f.fgtsContratoCents||0)} · sistema {f.sistema} · indexador TR conforme planilha.</p>
        <h4>Histórico (a confirmar)</h4>
        <div className="grid2">
          <Money label="Pago à incorporadora (R$)" value={f.pagoIncorporadoraCents||0} onChange={(v)=>up({pagoIncorporadoraCents:v})} />
          <Money label="Saldo com incorporadora (R$)" value={f.saldoIncorporadoraCents||0} onChange={(v)=>up({saldoIncorporadoraCents:v})} />
        </div>
        <div className="grid2">
          <Money label="Total pago à Caixa (R$)" value={f.totalPagoCaixaCents||0} onChange={(v)=>up({totalPagoCaixaCents:v})} />
          <Money label="Saldo devedor Caixa (R$)" value={f.saldoDevedorCaixaCents||0} onChange={(v)=>up({saldoDevedorCaixaCents:v})} hint="Histórico 02/12/2026 — não substitui o financiado contratado." />
        </div>
        <p>Total histórico pago incorporadora + Caixa: <b>{brl((f.pagoIncorporadoraCents||0)+(f.totalPagoCaixaCents||0))}</b></p>
        <h4>🔑 Pós-chaves (referência, sem cobrança na obra)</h4>
        <div className="grid2">
          <Money label="Amortização + juros (R$)" value={f.posChavesAmortJurosCents||0} onChange={(v)=>up({posChavesAmortJurosCents:v})} />
          <Money label="Tarifa administrativa (R$)" value={f.posChavesTarifaCents||0} onChange={(v)=>up({posChavesTarifaCents:v})} />
        </div>
        <div className="grid2">
          <Money label="Seguros MIP/DFI (R$)" value={f.posChavesSegurosCents||0} onChange={(v)=>up({posChavesSegurosCents:v})} />
          <Money label="Condomínio estimado (R$)" value={f.condominioEstimadoCents||0} onChange={(v)=>up({condominioEstimadoCents:v})} />
        </div>
        <p>Prestação inicial: <b>{brl((f.posChavesAmortJurosCents||0)+(f.posChavesTarifaCents||0)+(f.posChavesSegurosCents||0))}</b> · com condomínio: <b>{brl((f.posChavesAmortJurosCents||0)+(f.posChavesTarifaCents||0)+(f.posChavesSegurosCents||0)+(f.condominioEstimadoCents||0))}</b></p>
        <h4>🗂️ Documentos do apartamento</h4>
        {(f.documentos||[]).map((d,i)=><p key={i}>📄 {d} <small className="hint">privado — anexe no seu backup, não no código público</small></p>)}
      </div>
      <div className="card">
        <h3>🧱 Juros de obra × pós-chaves</h3>
        <div className="grid2">
          <Num decimal label="Progresso da obra (%)" value={f.obraProgressoPct} onChange={(v) => up({ obraProgressoPct: v })} />
          <Money label="Evolução/juros de obra atual (R$)" value={f.jurosObraAtualCents} onChange={(v) => up({ jurosObraAtualCents: v })} />
        </div>
        <div className="bar"><span style={{ width: `${Math.min(100, f.obraProgressoPct)}%` }} /></div>
        <div className="grid2">
          <Money label="Pago registrado no backup — home.paid (R$)" value={f.obraPagoCents} onChange={(v) => up({ obraPagoCents: v })} />
          <Money label="Restante no backup — home.remaining (R$)" value={f.obraRestanteCents} onChange={(v) => up({ obraRestanteCents: v })} />
        </div>
        <Money label="Campo “caixa” do backup (R$)" value={f.caixaBackupCents} onChange={(v) => up({ caixaBackupCents: v })} hint="Significado a confirmar no seu controle original." />
        <label>Data da evolução atual<input type="date" value={f.jurosObraData}
          onChange={(e) => up({ jurosObraData: e.target.value })} /></label>
        <p><b>Histórico CAIXA (backup, jul–nov/2026)</b> · pago no período: {brl(historicoPago)}</p>
        {f.jurosObraHistorico.map((r, i) => (
          <div key={i} className="txrow recrow">
            <div className="txmain"><strong>{r.date.split('-').reverse().join('/')}</strong>
              <small>devido {brl(r.dueCents)} · pago {brl(r.paidCents)}</small></div>
            <button onClick={() => up({ jurosObraHistorico: f.jurosObraHistorico.filter((_, x) => x !== i) })}>Excluir</button>
          </div>
        ))}
        <button onClick={() => up({ jurosObraHistorico: [...f.jurosObraHistorico, { date: todayISO(), dueCents: f.jurosObraAtualCents, paidCents: 0 }] })}>
          ➕ Adicionar mês ao histórico</button>
        <p className="hint">Fase obra: entrada + evolução/juros de obra. Fase pós-chaves: prestação {f.sistema} + condomínio. As fases não se somam.</p>
      </div>

      <div className="card">
        <h3>🎯 Simulação Caixa: quitar em X anos / X meses</h3>
        <p className="hint">Com o valor real do seu financiamento Caixa. Mude os anos ou os meses e veja a prestação, o total pago e os juros. Tudo editável e salvo neste aparelho.</p>
        <div className="grid2">
          <Money label="Valor real do financiamento Caixa (R$)" value={f.financiadoCents} onChange={(v) => up({ financiadoCents: v })} hint="Valor financiado no contrato Caixa." />
          <Money label="Saldo usado na simulação (R$)" value={f.saldoDevedorCents} onChange={(v) => up({ saldoDevedorCents: v })} hint="Vazio = usa o valor real do financiamento acima." />
        </div>
        <div className="grid2">
          <Num decimal label="Taxa de juros do contrato (% ao ano)" value={taxa} onChange={(v) => up({ taxaJurosAnualPct: v })} />
          <Num label="Prazo do contrato (meses)" value={f.prazoMeses} onChange={(v) => up({ prazoMeses: v })} />
        </div>
        <div className="grid2">
          <label>Quero quitar em (anos)<input inputMode="decimal" value={anosStr.replace('.', ',')}
            onChange={(e) => { const v = e.target.value; setAnosStr(v.replace(',', '.')); const a = parseFloat(v.replace(',', '.')); if (a > 0) aplicarMeses(a * 12) }} /></label>
          <label>Quero quitar em (meses)<input inputMode="numeric" value={mesesStr}
            onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); setMesesStr(v); const m = parseInt(v); if (m > 0) aplicarMeses(m) }} /></label>
        </div>
        <div className="chips">
          {[5, 10, 15, 20, 25, 30, 35].map((a) => (
            <button key={a} className={mesesQuitar === a * 12 ? 'chip on' : 'chip'} onClick={() => aplicarMeses(a * 12)}>{a} anos</button>
          ))}
        </div>
        {taxa > 0 && saldo > 0
          ? <>
              <p>Financiamento Caixa de <b>{brl(f.financiadoCents)}</b>
                {saldo !== f.financiadoCents && <> · saldo simulado <b>{brl(saldo)}</b></>}
                {' '}· taxa {String(taxa).replace('.', ',')}% ao ano · quitando em <b>{anosQuitar % 1 === 0 ? anosQuitar : anosQuitar.toFixed(1).replace('.', ',')} anos ({quitar.months} meses)</b>:</p>
              <div className="plan-stats">
                <div className="plan-stat destaque"><span>🏁 Quanto você paga em {quitar.months} meses</span>
                  <b>{brl(quitar.totalCents)}</b>
                  <small>Prestação (amortização + juros): <b>{brl(quitar.paymentCents)}/mês</b> × {quitar.months} meses
                    · juros no total: <b>{brl(quitar.interestCents)}</b>
                    {tarifaSegurosMes > 0 && <> · com tarifa + seguros de hoje ({brl(tarifaSegurosMes)}/mês): prestação cheia <b>{brl(quitar.paymentWithFeesCents)}/mês</b>, total <b>{brl(quitar.totalWithFeesCents)}</b></>}
                    {entradaDeclarada > 0 && <> · somando a entrada declarada de {brl(entradaDeclarada)}, o apartamento sai por <b>{brl(quitar.totalCents + entradaDeclarada)}</b> no total</>}</small></div>
                <div className="plan-stat"><span>🐢 No prazo do contrato ({quitar.contractMonths} meses = {quitar.contractMonths / 12} anos)</span>
                  <b>{brl(quitar.contractTotalCents)}</b>
                  <small>Prestação {brl(quitar.contractPaymentCents)}/mês · juros no total: {brl(quitar.contractInterestCents)}
                    {tarifaSegurosMes > 0 && <> · com tarifa + seguros: {brl(quitar.contractPaymentWithFeesCents)}/mês, total {brl(quitar.contractTotalWithFeesCents)}</>}
                    {entradaDeclarada > 0 && <> · com a entrada declarada: {brl(quitar.contractTotalCents + entradaDeclarada)}</>}</small></div>
              </div>
              <p>💚 Quitando em {quitar.months} meses você economiza <b className="green">{brl(quitar.savedCents)}</b> de juros
                e termina {quitar.monthsSaved} meses antes — pagando <b>{brl(quitar.extraMonthlyCents)}/mês a mais</b> que a prestação do contrato
                (amortizações extras ao longo do caminho chegam no mesmo resultado).</p>
              <h4>📊 Quanto paga em cada prazo (toque para simular)</h4>
              {cenariosQuitar.map((c) => (
                <button key={c.months} className={c.months === quitar.months ? 'txrow recrow simrow on' : 'txrow recrow simrow'} onClick={() => aplicarMeses(c.months)}>
                  <span className="txmain"><strong>{c.years} anos · {c.months} meses</strong>
                    <small>prestação {brl(c.paymentCents)}/mês · juros {brl(c.interestCents)}</small></span>
                  <strong>{brl(c.totalCents)}</strong>
                </button>
              ))}
              <p className="hint">Estimativa PRICE sobre o valor/saldo acima, sem TR futura (ela muda todo mês) e sem a correção INCC da entrada. Tarifa + seguros são os valores atuais do pós-chaves e podem mudar. A Caixa confirma o valor exato. Entrada declarada não significa já paga.</p>
            </>
          : <p className="hint">Informe o valor do financiamento e a taxa do contrato para simular.</p>}
      </div>

      <div className="card">
        <h3>📐 INCC / TR e amortização</h3>
        <div className="grid2">
          <Num decimal label="INCC acumulado no período (%)" value={f.inccPct} onChange={(v) => up({ inccPct: v })} />
          <Num decimal label="TR acumulada no período (%)" value={f.trPct} onChange={(v) => up({ trPct: v })} />
        </div>
        <p>Correção estimada: INCC sobre a entrada restante <b>{brl(inccSobreRestante)}</b> · TR sobre o saldo <b>{brl(trSobreSaldo)}</b>.
          <span className="hint"> Estimativa simples com os índices que você informar — o contrato manda.</span></p>
        <div className="grid2">
          <Money label="Amortização extra simulada (R$)" value={f.amortizacaoExtraCents} onChange={(v) => up({ amortizacaoExtraCents: v })} />
          <label>Reduzir<select value={f.amortizacaoModo} onChange={(e) => up({ amortizacaoModo: e.target.value as Financing['amortizacaoModo'] })}>
            <option value="prazo">Prazo (mantém prestação)</option>
            <option value="prestacao">Prestação (mantém prazo)</option>
          </select></label>
        </div>
        {taxa > 0 && f.amortizacaoExtraCents > 0
          ? <>
              <p>Amortizando <b>{brl(f.amortizacaoExtraCents)}</b> no saldo de {brl(saldo)} (taxa {String(taxa).replace('.', ',')}% ao ano do contrato): novo saldo <b>{brl(amortPrazo.newBalanceCents)}</b>.</p>
              <div className="plan-stats">
                <div className="plan-stat destaque"><span>📉 Reduzir prazo: parcelas que caem</span>
                  <b>{amortPrazo.monthsSaved} de {amortPrazo.monthsBefore} parcelas</b>
                  <small>Novo prazo: {amortPrazo.monthsAfter} meses ({anosMeses(amortPrazo.monthsAfter)}) · prestação mantida {brl(amortPrazo.paymentCents)}/mês · <b className="green">economia de juros {brl(amortPrazo.interestSavedCents)}</b></small></div>
                <div className="plan-stat"><span>💸 Reduzir prestação</span>
                  <b>{brl(amortPrestacao.newPaymentCents)}/mês</b>
                  <small>Prazo mantido: {amortPrestacao.monthsBefore} meses ({anosMeses(amortPrestacao.monthsBefore)}) · <b className="green">economia de juros {brl(amortPrestacao.interestSavedCents)}</b></small></div>
              </div>
              <p className="hint">Estimativa PRICE sem TR, seguros e tarifas futuras — a Caixa confirma o valor exato na amortização.</p>
            </>
          : <p className="hint">Digite só o valor extra acima: a taxa do contrato ({String(taxa).replace('.', ',')}% ao ano) e o saldo já entram sozinhos.</p>}
      </div>

      <div className="card">
        <h3>🧾 FGTS, ITBI e cartório</h3>
        <p className="hint">Não constam nos arquivos — preencha do seu extrato/contrato.</p>
        <div className="grid2">
          <Money label="Saldo FGTS (R$)" value={f.fgtsSaldoCents} onChange={(v) => up({ fgtsSaldoCents: v })} />
          <Money label="FGTS que pretende usar (R$)" value={f.fgtsUsoCents} onChange={(v) => up({ fgtsUsoCents: v })} />
        </div>
        <Text label="Observação do FGTS" value={f.fgtsObs} onChange={(v) => up({ fgtsObs: v })} placeholder="Ex.: usar na entrada / amortizar a cada 2 anos" />
        <div className="grid2">
          <Num decimal label="ITBI (%)" value={f.itbiPct} onChange={(v) => up({ itbiPct: v })} />
          <Money label="ITBI valor fechado (R$)" value={f.itbiCents} onChange={(v) => up({ itbiCents: v })} />
        </div>
        <Money label="Cartório / registro / escritura (R$)" value={f.cartorioCents} onChange={(v) => up({ cartorioCents: v })} />
        <p>ITBI estimado: <b>{brl(itbiEstimado)}</b> · cartório: <b>{brl(f.cartorioCents)}</b> · total documentação: <b>{brl(itbiEstimado + f.cartorioCents)}</b></p>
        <Text label="Observações do financiamento" value={f.obs} onChange={(v) => up({ obs: v })} placeholder="Opcional" />
        <button className="primary big" onClick={() => notify('✅ Financiamento salvo neste aparelho e no backup JSON.')}>Salvar financiamento</button>
      </div>
    </>
  )
}

export function ConsorcioCard({ master, set, notify }: { master: MasterData; set: Set; notify: (m: string) => void }) {
  const c = master.consorcio
  const up = (patch: Partial<Consorcio>) => set({ consorcio: { ...c, ...patch } })
  const p = consorcioProjection(c)
  return (
    <div className="card">
      <h3>🤝 Consórcio — {c.prazoMeses} meses</h3>
      <p className="hint">Fonte: {c.fonte}</p>
      <div className="grid2">
        <Text label="Administradora" value={c.administradora} onChange={(v) => up({ administradora: v })} placeholder="Do seu contrato" />
        <Text label="Bem / objetivo" value={c.bem} onChange={(v) => up({ bem: v })} placeholder="Ex.: imóvel, moto…" />
      </div>
      <div className="grid2">
        <Text label="Grupo" value={c.grupo} onChange={(v) => up({ grupo: v })} />
        <Text label="Cota" value={c.cota} onChange={(v) => up({ cota: v })} />
      </div>
      <div className="grid2">
        <Money label="Carta de crédito (R$)" value={c.cartaCents} onChange={(v) => up({ cartaCents: v })} />
        <Num label="Prazo (meses)" value={c.prazoMeses} onChange={(v) => up({ prazoMeses: v })} />
      </div>
      <div className="grid2">
        <Num label="Parcelas pagas" value={c.parcelasPagas} onChange={(v) => up({ parcelasPagas: v })} />
        <Money label="Parcela atual do boleto (R$)" value={c.parcelaAtualCents} onChange={(v) => up({ parcelaAtualCents: v })} />
      </div>
      <div className="grid2">
        <Num decimal label="Taxa de administração total (%)" value={c.taxaAdmPct} onChange={(v) => up({ taxaAdmPct: v })} />
        <Num decimal label="Fundo de reserva (%)" value={c.fundoReservaPct} onChange={(v) => up({ fundoReservaPct: v })} />
      </div>
      <Money label="Seguro mensal (R$)" value={c.seguroCents} onChange={(v) => up({ seguroCents: v })} />
      {c.cartaCents > 0
        ? <p>Projeção {c.prazoMeses} meses: parcela estimada <b>{brl(p.monthlyCents)}/mês</b> ·
            total {brl(p.totalPaidCents)} (taxas+fundo {brl(p.feesCents)}) ·
            já pago ≈ {brl(p.paidSoFarCents)} · faltam {p.remainingMonths} meses
            {c.parcelaAtualCents > 0 && <> · boleto atual {brl(c.parcelaAtualCents)}</>}</p>
        : <p className="hint">Informe a carta de crédito para projetar os {c.prazoMeses} meses. Estimativa simples — o contrato da administradora manda.</p>}
      <div className="grid2">
        <Money label="Lance com recursos próprios (R$)" value={c.lanceProprioCents} onChange={(v) => up({ lanceProprioCents: v })} />
        <Num decimal label="Lance embutido (% da carta)" value={c.lanceEmbutidoPct} onChange={(v) => up({ lanceEmbutidoPct: v })} />
      </div>
      {c.cartaCents > 0 && (c.lanceProprioCents > 0 || c.lanceEmbutidoPct > 0) &&
        <p>Lance total <b>{brl(p.totalBidCents)}</b> ({p.bidPct.toFixed(1).replace('.', ',')}% da carta;
          embutido {brl(p.lanceEmbutidoCents)}) · crédito líquido após embutido: <b>{brl(p.netCreditCents)}</b></p>}
      <div className="grid2">
        <Text label="Dia da assembleia" value={c.assembleiaDia} onChange={(v) => up({ assembleiaDia: v })} placeholder="Ex.: dia 15 de cada mês" />
        <Text label="Observação das assembleias" value={c.assembleiaObs} onChange={(v) => up({ assembleiaObs: v })} placeholder="Sorteio, lance fixo/livre…" />
      </div>
      <label className="check"><input type="checkbox" checked={c.contemplado}
        onChange={(e) => up({ contemplado: e.target.checked })} /> Já fui contemplado</label>
      {c.contemplado && <>
        <label>Data da contemplação<input type="date" value={c.contemplacaoData}
          onChange={(e) => up({ contemplacaoData: e.target.value })} /></label>
        <Text label="Como foi contemplado" value={c.contemplacaoObs} onChange={(v) => up({ contemplacaoObs: v })} placeholder="Sorteio ou lance de quanto" />
      </>}
      <Text label="Reajuste da carta/parcela" value={c.reajusteObs} onChange={(v) => up({ reajusteObs: v })} placeholder="Ex.: INCC anual, conforme contrato" />
      <Text label="Observações do consórcio" value={c.obs} onChange={(v) => up({ obs: v })} placeholder="Opcional" />
      <button className="primary big" onClick={() => notify('✅ Consórcio salvo neste aparelho e no backup JSON.')}>Salvar consórcio</button>
    </div>
  )
}
