import { useCallback, useEffect, useMemo, useState } from 'react'
import { brl, parseMoney } from './lib'
import type { Financing, MasterData } from './master'
import {
  BCB_SERIES, cenariosIncc, normalizeApartamentoFluxo, parcelasDoFluxo, parseApartamentoImport,
  parseSelic, parseSerieMensal, parseTrPeriodo,
  type ApartamentoFluxo, type IndicesOnline,
} from './apartamento'

type Set = (p: Partial<MasterData>) => void
const CACHE_KEY = 'financekr-indices-apto-cache-v1'
const pct = (v: number, casas = 2) => `${v.toFixed(casas).replace('.', ',')}%`
const fmt = (cents: number) => (cents ? (cents / 100).toFixed(2).replace('.', ',') : '')
const dataBR = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '—')
const mesBR = (br: string) => { // 01/11/2026 → nov/2026
  const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  const m = /^\d{2}\/(\d{2})\/(\d{4})$/.exec(br || '')
  return m ? `${meses[Number(m[1]) - 1]}/${m[2]}` : br
}

function Money({ label, value, onChange, hint }: { label: string; value: number; onChange: (c: number) => void; hint?: string }) {
  return <label>{label}<input inputMode="decimal" defaultValue={fmt(value)} key={`${label}-${value}`} placeholder="0,00"
    onBlur={(e) => onChange(parseMoney(e.target.value))} />{hint && <small className="hint">{hint}</small>}</label>
}
function Num({ label, value, onChange, decimal }: { label: string; value: number; onChange: (n: number) => void; decimal?: boolean }) {
  return <label>{label}<input inputMode="decimal" defaultValue={value ? String(value).replace('.', ',') : ''} key={`${label}-${value}`} placeholder="0"
    onBlur={(e) => onChange(decimal ? parseFloat(e.target.value.replace(',', '.')) || 0 : parseInt(e.target.value.replace(/\D/g, '')) || 0)} /></label>
}
function Text({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (s: string) => void; placeholder?: string }) {
  return <label>{label}<input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>
}
function DateF({ label, value, onChange }: { label: string; value: string; onChange: (s: string) => void }) {
  return <label>{label}<input type="date" value={value} onChange={(e) => onChange(e.target.value)} /></label>
}

export default function ApartamentoIndices({ master, set, notify }: { master: MasterData; set: Set; notify: (m: string) => void }) {
  const f = master.financing
  const fluxo = useMemo(() => normalizeApartamentoFluxo(f.fluxoIncc), [f.fluxoIncc])
  const upF = (patch: Partial<Financing>) => set({ financing: { ...f, ...patch } })
  const up = (patch: Partial<ApartamentoFluxo>) => upF({ fluxoIncc: { ...fluxo, ...patch } })
  const [importText, setImportText] = useState('')
  const [editando, setEditando] = useState(false)
  const [loading, setLoading] = useState(false)
  const [indices, setIndices] = useState<IndicesOnline | null>(() => {
    try { const raw = localStorage.getItem(CACHE_KEY); return raw ? JSON.parse(raw) as IndicesOnline : null } catch { return null }
  })

  const buscar = useCallback(async (quiet = false) => {
    setLoading(true)
    try {
      const get = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); return r.json() }
      const [inccM, inccDi, tr, trPeriodo, selic] = await Promise.all([
        get(BCB_SERIES.inccM).then(parseSerieMensal).catch(() => null),
        get(BCB_SERIES.inccDi).then(parseSerieMensal).catch(() => null),
        get(BCB_SERIES.trMensal).then(parseSerieMensal).catch(() => null),
        get(BCB_SERIES.trDiaria).then(parseTrPeriodo).catch(() => null),
        get(BCB_SERIES.selic).then(parseSelic).catch(() => null),
      ])
      if (!inccM && !inccDi && !tr) throw new Error('sem dados')
      const next: IndicesOnline = { inccM, inccDi, tr, trPeriodo, selicPct: selic, buscadoEm: new Date().toISOString() }
      setIndices(next)
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(next)) } catch { /* segue em memória */ }
      if (!quiet) notify('🌐 INCC e TR atualizados pelo Banco Central (FGV/BCB).')
    } catch {
      if (!quiet) notify('Não consegui buscar INCC/TR agora. Confira a internet — os últimos valores salvos continuam na tela.')
    } finally { setLoading(false) }
  }, [notify])

  useEffect(() => { void buscar(true) }, [buscar])

  const importar = (text: string) => {
    const parsed = parseApartamentoImport(text)
    if (!parsed) { notify('⚠️ Código não reconhecido. Cole o código privado do apartamento ou confira o arquivo.'); return }
    upF({ ...(parsed.financiamento as Partial<Financing>), fluxoIncc: parsed.fluxo })
    setImportText('')
    notify('✅ Dados do apartamento importados e salvos só neste aparelho.')
  }

  const parcelas = parcelasDoFluxo(fluxo)
  const cenarios = cenariosIncc(fluxo)
  const temFluxo = parcelas.length > 0
  const valorImovel = f.aquisicaoContratoCents || f.valorImovelCents || 0
  const nomesCenario = ['🌤️ Desaceleração', '📍 Base atual', '🔥 Pressionado']

  return (
    <>
      <div className="card">
        <h3>🏢 Valor do apartamento, INCC e TR</h3>
        <p className="hint">Resumo simples: <b>INCC</b> corrige as parcelas da <b>construtora durante a obra</b>.
          <b> TR</b> corrige o <b>saldo financiado na Caixa</b> (juros de obra e prestação pós-chaves, junto com os juros do contrato).
          São dois reajustes diferentes, em dois contratos diferentes.</p>
        <div className="plan-stats">
          <div className="plan-stat destaque"><span>🏠 Valor de aquisição (contrato Caixa)</span><b>{valorImovel ? brl(valorImovel) : 'a importar'}</b>
            <small>financiamento {brl(f.financiadoCents)} + recursos próprios declarados {brl(f.recursosPropriosDeclaradosCents || 0)} (declarado ≠ pago)</small></div>
          <div className="plan-stat"><span>💲 Preço comercial aprox.</span><b>{f.comercialCents ? brl(f.comercialCents) : 'a conferir'}</b>
            <small>valor de venda — conferir no contrato comercial; garantia {brl(f.garantiaCents || 0)}</small></div>
          <div className="plan-stat"><span>🧱 Construtora — total nominal</span><b>{fluxo.totalNominalCents ? brl(fluxo.totalNominalCents) : 'a importar'}</b>
            <small>já pago (recebido) {brl(fluxo.pagoRecebidoCents)} · nominal pago {brl(fluxo.pagoNominalCents)}</small></div>
          <div className="plan-stat"><span>📌 Saldo com a construtora</span><b>{fluxo.saldoBaseCents ? brl(fluxo.saldoBaseCents) : 'a importar'}</b>
            <small>posição {dataBR(fluxo.basePosicao)}, já corrigido até lá · nominal {brl(fluxo.saldoNominalCents)}</small></div>
        </div>
        {(fluxo.empreendimentoNome || fluxo.construtora) && (
          <p className="hint">{fluxo.empreendimentoNome}{fluxo.construtora ? ` · ${fluxo.construtora}` : ''}
            {fluxo.dataBaseContrato ? ` · data-base ${dataBR(fluxo.dataBaseContrato)}` : ''} · reajuste {fluxo.reajuste}
            {fluxo.contratoConstrutoraMascarado ? ` · contrato construtora ${fluxo.contratoConstrutoraMascarado}` : ''}
            {fluxo.contratoCaixaMascarado ? ` · contrato Caixa ${fluxo.contratoCaixaMascarado}` : ''}
            {fluxo.caixaAssinatura ? ` (assinado em ${dataBR(fluxo.caixaAssinatura)})` : ''}.
            {fluxo.caixaLiberadoTerrenoCents > 0 && <> Liberado para terreno: {brl(fluxo.caixaLiberadoTerrenoCents)}.</>}
            {fluxo.obraProgressoPct > 0 && <> Evolução de obra: {pct(fluxo.obraProgressoPct, fluxo.obraProgressoPct % 1 ? 2 : 0)} em {dataBR(fluxo.obraProgressoData)}.</>}
            {' '}Números completos de contrato ficam fora do app/código público.</p>
        )}
      </div>

      <div className="card">
        <h3>🌐 INCC e TR online — fonte oficial</h3>
        <p className="hint">Busca automática ao abrir esta tela (e no botão). INCC é calculado pela <b>FGV</b> e republicado pelo
          <b> Banco Central (SGS)</b>; TR e Selic são do <b>Banco Central</b>. Índice mensal não muda a cada segundo:
          vale o último mês divulgado, com a data na tela. Sem internet, mostra o último valor salvo.</p>
        <button className="primary" onClick={() => void buscar()} disabled={loading}>{loading ? 'Buscando…' : '🔄 Atualizar INCC e TR agora'}</button>
        {indices ? (
          <>
            <div className="plan-stats">
              <div className="plan-stat destaque"><span>🧱 INCC-M (FGV) — 12 meses</span>
                <b>{indices.inccM ? pct(indices.inccM.acumulado12Pct) : '—'}</b>
                <small>{indices.inccM ? `${mesBR(indices.inccM.ultimoMesBR)}: ${pct(indices.inccM.ultimoPct)} no mês · BCB SGS 7456` : 'sem dado'}</small></div>
              <div className="plan-stat"><span>🧱 INCC-DI (FGV) — 12 meses</span>
                <b>{indices.inccDi ? pct(indices.inccDi.acumulado12Pct) : '—'}</b>
                <small>{indices.inccDi ? `${mesBR(indices.inccDi.ultimoMesBR)}: ${pct(indices.inccDi.ultimoPct)} no mês · BCB SGS 192` : 'sem dado'}</small></div>
              <div className="plan-stat destaque"><span>🏦 TR — 12 meses</span>
                <b>{indices.tr ? pct(indices.tr.acumulado12Pct) : '—'}</b>
                <small>{indices.tr ? `${mesBR(indices.tr.ultimoMesBR)}: ${pct(indices.tr.ultimoPct, 4)} no mês · BCB SGS 7811` : 'sem dado'}</small></div>
              <div className="plan-stat"><span>🏦 TR do período atual</span>
                <b>{indices.trPeriodo ? pct(indices.trPeriodo.pct, 4) : '—'}</b>
                <small>{indices.trPeriodo ? `${indices.trPeriodo.inicioBR} a ${indices.trPeriodo.fimBR} · BCB SGS 226` : 'sem dado'}
                  {indices.selicPct ? ` · Selic ${pct(indices.selicPct)} a.a.` : ''}</small></div>
            </div>
            <p className="hint">Última busca: {new Date(indices.buscadoEm).toLocaleString('pt-BR')}.
              Confira no seu contrato qual INCC vale (M ou DI) e a defasagem — é a cláusula que manda no boleto.</p>
          </>
        ) : <p className="empty">Buscando INCC e TR no Banco Central… se não carregar, confira a internet e toque em atualizar.</p>}
        <p><b>Onde cada um mexe no seu bolso:</b></p>
        <p className="hint">🧱 <b>INCC</b> → parcelas mensais, anuais e (se o contrato disser) pós-chave da construtora, durante a obra.
          Se o INCC sobe, essas parcelas sobem.<br />
          🏦 <b>TR</b> → saldo devedor da Caixa: entra nos juros de obra de cada mês e, depois das chaves, corrige o saldo
          antes dos juros da prestação {f.sistema}. TR baixa = saldo cresce devagar; TR alta = saldo cresce mais rápido.</p>
      </div>

      <div className="card">
        <h3>📊 Fluxo da construtora e cenários de INCC</h3>
        {!temFluxo && (
          <>
            <p className="hint">🔒 Por privacidade, o fluxo detalhado do seu contrato <b>não vem no código público</b>.
              Cole o código privado que a Pipa te mandar (ou escolha o arquivo) — fica salvo <b>só neste aparelho</b> e no seu backup.
              Também dá para digitar manualmente em “Editar fluxo”.</p>
            <label>Código privado do apartamento
              <textarea value={importText} onChange={(e) => setImportText(e.target.value)} rows={3}
                placeholder='Cole aqui o código que começa com {"app":"financekr-apartamento-import"…}' /></label>
            <div className="row">
              <button className="primary" onClick={() => importar(importText)}>📥 Importar dados do apartamento</button>
              <label className="hint">ou arquivo
                <input type="file" accept=".json,application/json" onChange={async (e) => {
                  const file = e.target.files?.[0]; if (file) importar(await file.text())
                }} /></label>
            </div>
          </>
        )}
        {temFluxo && (
          <>
            <p>Restam <b>{parcelas.length} parcelas</b> na posição de {dataBR(fluxo.basePosicao)}:
              {' '}{fluxo.mensalQtd} mensais de {brl(fluxo.mensalBaseCents)} ({dataBR(fluxo.mensalInicio)} a {dataBR(fluxo.mensalFim)}),
              {' '}{fluxo.anualQtd} anuais de {brl(fluxo.anualBaseCents)} ({fluxo.anualDatas.map(dataBR).join(', ')}) e
              {' '}{fluxo.posQtd} pós-chave de {brl(fluxo.posBaseCents)} ({dataBR(fluxo.posInicio)} a {dataBR(fluxo.posFim)}).
              Valores nominais (sem correção): mensal {brl(fluxo.mensalNominalCents)} · anual {brl(fluxo.anualNominalCents)} · pós-chave {brl(fluxo.posNominalCents)}.</p>
            <p className="hint">Conta de cada cenário: taxa mensal equivalente = (1 + INCC anual)<sup>1/12</sup> − 1;
              cada parcela = valor da posição-base × (1 + taxa mensal)<sup>meses até o vencimento</sup>. É estimativa para planejar — o boleto real segue o índice e a defasagem do contrato.</p>
            {cenarios.map((c, i) => (
              <div key={c.taxaAnualPct} className="plan-stat" style={{ marginBottom: 10 }}>
                <span>{nomesCenario[i] || 'Cenário'} — INCC {pct(c.taxaAnualPct)} ao ano ({pct(c.mensalEquivalentePct, 4)} ao mês)</span>
                <b>{brl(c.totalObraCents)} <small>durante a obra</small></b>
                <small>com as {fluxo.posQtd} pós-chave: <b>{brl(c.totalComPosCents)}</b> ·
                  correção extra vs. posição-base: <b>{brl(c.extraObraCents)}</b> na obra · <b>{brl(c.extraTotalCents)}</b> no total</small>
                <small>Anuais: {c.anuais.map((a) => `${dataBR(a.data)} → ${brl(a.cents)}`).join(' · ') || '—'}</small>
                <small>Última mensal da obra{c.ultimaMensal ? ` (${dataBR(c.ultimaMensal.data)})` : ''}: <b>{c.ultimaMensal ? brl(c.ultimaMensal.cents) : '—'}</b>
                  {c.primeiraPos && <> · pós-chave de {brl(c.primeiraPos.cents)} a {c.ultimaPos ? brl(c.ultimaPos.cents) : '—'}</>}</small>
              </div>
            ))}
            <p className="hint">⚠️ <b>Atenção pós-chave:</b> depois do Habite-se, muitos contratos trocam o indexador
              (ex.: IPCA ou IGP-M + juros contratuais). Se o seu trocar, as {fluxo.posQtd} parcelas de {fluxo.posInicio.slice(0, 4)} mudam —
              confira essa cláusula antes de contar com os valores acima.</p>
            <label>Código privado (reimportar/atualizar)
              <textarea value={importText} onChange={(e) => setImportText(e.target.value)} rows={2}
                placeholder="Cole um código novo só se quiser substituir os dados" /></label>
            <button onClick={() => importar(importText)}>📥 Reimportar dados</button>
          </>
        )}
        <button className="big" onClick={() => setEditando(!editando)}>{editando ? 'Fechar edição do fluxo' : '✍️ Editar fluxo e cenários manualmente'}</button>
        {editando && (
          <>
            <div className="grid2">
              <Text label="Empreendimento" value={fluxo.empreendimentoNome} onChange={(v) => up({ empreendimentoNome: v })} />
              <Text label="Construtora / incorporadora" value={fluxo.construtora} onChange={(v) => up({ construtora: v })} />
            </div>
            <div className="grid2">
              <Text label="Contrato construtora (mascarado)" value={fluxo.contratoConstrutoraMascarado} onChange={(v) => up({ contratoConstrutoraMascarado: v })} placeholder="Ex.: ••••1234" />
              <Text label="Contrato Caixa (mascarado)" value={fluxo.contratoCaixaMascarado} onChange={(v) => up({ contratoCaixaMascarado: v })} placeholder="Ex.: ••••950-5" />
            </div>
            <div className="grid2">
              <DateF label="Data-base do contrato" value={fluxo.dataBaseContrato} onChange={(v) => up({ dataBaseContrato: v })} />
              <Text label="Reajuste" value={fluxo.reajuste} onChange={(v) => up({ reajuste: v })} />
            </div>
            <div className="grid2">
              <Money label="Total nominal construtora (R$)" value={fluxo.totalNominalCents} onChange={(v) => up({ totalNominalCents: v })} />
              <Money label="Já pago — recebido (R$)" value={fluxo.pagoRecebidoCents} onChange={(v) => up({ pagoRecebidoCents: v })} />
            </div>
            <div className="grid2">
              <Money label="Já pago — nominal (R$)" value={fluxo.pagoNominalCents} onChange={(v) => up({ pagoNominalCents: v })} />
              <DateF label="Posição-base (já corrigida até)" value={fluxo.basePosicao} onChange={(v) => up({ basePosicao: v })} />
            </div>
            <div className="grid2">
              <Money label="Saldo na posição-base (R$)" value={fluxo.saldoBaseCents} onChange={(v) => up({ saldoBaseCents: v })} />
              <Money label="Saldo nominal (R$)" value={fluxo.saldoNominalCents} onChange={(v) => up({ saldoNominalCents: v })} />
            </div>
            <div className="grid2">
              <Num label="Mensais restantes (qtd.)" value={fluxo.mensalQtd} onChange={(v) => up({ mensalQtd: v })} />
              <Money label="Mensal na posição-base (R$)" value={fluxo.mensalBaseCents} onChange={(v) => up({ mensalBaseCents: v })} />
            </div>
            <div className="grid2">
              <Money label="Mensal nominal (R$)" value={fluxo.mensalNominalCents} onChange={(v) => up({ mensalNominalCents: v })} />
              <DateF label="Primeira mensal restante" value={fluxo.mensalInicio} onChange={(v) => up({ mensalInicio: v })} />
            </div>
            <div className="grid2">
              <Num label="Anuais restantes (qtd.)" value={fluxo.anualQtd} onChange={(v) => up({ anualQtd: v })} />
              <Money label="Anual na posição-base (R$)" value={fluxo.anualBaseCents} onChange={(v) => up({ anualBaseCents: v })} />
            </div>
            <div className="grid2">
              <Money label="Anual nominal (R$)" value={fluxo.anualNominalCents} onChange={(v) => up({ anualNominalCents: v })} />
              <Text label="Datas das anuais (AAAA-MM-DD, vírgula)" value={fluxo.anualDatas.join(', ')}
                onChange={(v) => up({ anualDatas: v.split(',').map((s) => s.trim()).filter(Boolean) })} />
            </div>
            <div className="grid2">
              <Num label="Pós-chave (qtd.)" value={fluxo.posQtd} onChange={(v) => up({ posQtd: v })} />
              <Money label="Pós-chave na posição-base (R$)" value={fluxo.posBaseCents} onChange={(v) => up({ posBaseCents: v })} />
            </div>
            <div className="grid2">
              <Money label="Pós-chave nominal (R$)" value={fluxo.posNominalCents} onChange={(v) => up({ posNominalCents: v })} />
              <DateF label="Primeira pós-chave" value={fluxo.posInicio} onChange={(v) => up({ posInicio: v })} />
            </div>
            <div className="grid2">
              <Money label="Caixa liberado p/ terreno (R$)" value={fluxo.caixaLiberadoTerrenoCents} onChange={(v) => up({ caixaLiberadoTerrenoCents: v })} />
              <DateF label="Assinatura Caixa" value={fluxo.caixaAssinatura} onChange={(v) => up({ caixaAssinatura: v })} />
            </div>
            <div className="grid2">
              <Num decimal label="Evolução de obra (%)" value={fluxo.obraProgressoPct} onChange={(v) => up({ obraProgressoPct: v })} />
              <DateF label="Data da evolução" value={fluxo.obraProgressoData} onChange={(v) => up({ obraProgressoData: v })} />
            </div>
            <div className="grid2">
              {[0, 1, 2].map((i) => (
                <Num key={i} decimal label={`Cenário ${i + 1} — INCC (% ao ano)`} value={fluxo.cenariosPct[i] || 0}
                  onChange={(v) => { const next = [...fluxo.cenariosPct]; next[i] = v; up({ cenariosPct: next }) }} />
              ))}
            </div>
            <p className="hint">Salva sozinho ao sair de cada campo, neste aparelho e no backup JSON.</p>
          </>
        )}
      </div>
    </>
  )
}
