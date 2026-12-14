import { useCallback, useEffect, useMemo, useState } from 'react'
import { brl, parseMoney, uid } from './lib'
import type { Extras } from './improvements'
import { normalizeGestao } from './gestao'
import { BCB_CDI_URL, normalizeCdiBanks, parseBcbCdi, piggyProjection, rankCdiBanks, type CdiBank } from './cdi'

interface Props { extras: Extras; setExtras: (e: Extras) => void; notify: (m: string) => void }

const CACHE_KEY = 'financekr-cdi-cache-v1'
const pct = (v: number) => `${v.toFixed(2).replace('.', ',')}%`

export default function RadarCdi({ extras, setExtras, notify }: Props) {
  const g = normalizeGestao(extras.gestao)
  const banks = useMemo(() => normalizeCdiBanks(g.cdiBanks), [g.cdiBanks])
  const setBanks = (cdiBanks: CdiBank[]) => setExtras({ ...extras, gestao: { ...g, cdiBanks } })
  const patchBank = (id: string, patch: Partial<CdiBank>) =>
    setBanks(banks.map((b) => (b.id === id ? { ...b, ...patch } : b)))

  const [cdi, setCdi] = useState<{ annualPct: number; dateBR: string } | null>(() => {
    try { const raw = localStorage.getItem(CACHE_KEY); return raw ? JSON.parse(raw) : null } catch { return null }
  })
  const [loading, setLoading] = useState(false)
  const [manualCdi, setManualCdi] = useState('')
  const [amount, setAmount] = useState('1.000,00')
  const [monthly, setMonthly] = useState('')
  const [months, setMonths] = useState('12')
  const [newName, setNewName] = useState(''); const [newPct, setNewPct] = useState('')

  const fetchCdi = useCallback(async (quiet = false) => {
    setLoading(true)
    try {
      const res = await fetch(BCB_CDI_URL)
      if (!res.ok) throw new Error(String(res.status))
      const parsed = parseBcbCdi(await res.json())
      if (!parsed) throw new Error('resposta vazia')
      setCdi(parsed)
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(parsed)) } catch { /* sem espaço: segue em memória */ }
      if (!quiet) notify(`📈 CDI atualizado: ${pct(parsed.annualPct)} ao ano (Banco Central, ${parsed.dateBR}).`)
    } catch {
      if (!quiet) notify('Não consegui buscar o CDI agora. Confira a internet ou digite a taxa manualmente abaixo.')
    } finally { setLoading(false) }
  }, [notify])

  useEffect(() => { void fetchCdi(true) }, [fetchCdi])

  const manualPct = parseFloat(manualCdi.replace(',', '.')) || 0
  const cdiAnnualPct = manualPct > 0 ? manualPct : (cdi?.annualPct || 0)
  const initialCents = parseMoney(amount)
  const monthlyCents = parseMoney(monthly)
  const monthsNum = Math.max(1, Math.min(360, parseInt(months) || 12))
  const ranked = useMemo(
    () => rankCdiBanks(banks, cdiAnnualPct, initialCents, monthlyCents, monthsNum),
    [banks, cdiAnnualPct, initialCents, monthlyCents, monthsNum],
  )
  const piggy = g.piggy
  const setPiggy = (patch: Partial<typeof piggy>) => setExtras({ ...extras, gestao: { ...g, piggy: { ...piggy, ...patch } } })
  const piggyYears = piggyProjection(piggy.initialCents, piggy.monthlyCents, cdiAnnualPct, piggy.pctCdi, 10)
  const piggyChosen = piggyYears[Math.max(1, Math.min(10, piggy.years)) - 1]
  const piggyMax = Math.max(1, ...piggyYears.map((y) => y.netCents))
  const best = ranked[0]
  const worst = ranked[ranked.length - 1]

  return (
    <div className="card"><h3>📈 Radar CDI — bancos online</h3>
      <p>CDI de hoje: <b className="green">{cdiAnnualPct > 0 ? `${pct(cdiAnnualPct)} ao ano` : 'buscando…'}</b>
        {manualPct > 0
          ? <> <small>(taxa digitada por você)</small></>
          : cdi && <> <small>· Banco Central (SGS 4389), dado de {cdi.dateBR} · online</small></>}
        {' '}<button onClick={() => void fetchCdi()} disabled={loading}>{loading ? 'Buscando…' : '🔄 Atualizar CDI'}</button></p>
      <p className="hint">O CDI é a taxa oficial. Quanto cada banco paga (% do CDI do CDB ou da caixinha) você confere no app do banco e digita aqui — o app não inventa taxa de banco. Quem rende mais aparece primeiro. 👻</p>

      <div className="grid2">
        <label>Valor inicial (R$)<input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1.000,00" /></label>
        <label>Aporte por mês (R$, opcional)<input inputMode="decimal" value={monthly} onChange={(e) => setMonthly(e.target.value)} placeholder="100,00" /></label>
        <label>Prazo (meses)<input inputMode="numeric" value={months} onChange={(e) => setMonths(e.target.value)} placeholder="12" /></label>
        <label>CDI manual (% ao ano, se quiser)<input inputMode="decimal" value={manualCdi} onChange={(e) => setManualCdi(e.target.value)} placeholder="13,65" /></label>
      </div>
      <div className="row">
        {[3, 6, 12, 24, 60].map((m) => (
          <button key={m} className={monthsNum === m ? 'week done' : 'week'} onClick={() => setMonths(String(m))}>{m}m</button>
        ))}
      </div>

      {best && (
        <p>🏆 <b>{best.bank.name}</b> rende mais agora: <b className="green">{brl(best.netCents)}</b> líquido em {monthsNum} mês(es)
          {' '}(lucro de {brl(best.profitNetCents)}, cerca de {brl(best.netMonthlyAvgCents)}/mês, já descontado o IR de {pct(best.irPct)}).
          {worst && worst.bank.id !== best.bank.id && <> Diferença para o último do ranking: <b>{brl(best.netCents - worst.netCents)}</b>.</>}</p>
      )}
      {ranked.length === 0 && (
        <p className="empty">Digite o % do CDI de pelo menos um banco abaixo (ex.: 100, 110) para ver o ranking de quem rende mais.</p>
      )}
      {ranked.map((r, i) => (
        <div key={r.bank.id}>
          <div className="txrow"><span>{i === 0 ? '🏆' : `${i + 1}º`} <b>{r.bank.name}</b> <small>{r.bank.product} · {pct(r.bank.pctCdi)} do CDI = {pct(r.effectiveAnnualPct)} a.a.</small><br />
            <small>Investido {brl(r.investedCents)} · bruto {brl(r.grossCents)} · IR {pct(r.irPct)} (−{brl(r.irCents)})</small></span>
            <b className="green">{brl(r.netCents)}</b></div>
          <div className="bar"><span style={{ width: `${best && best.netCents > 0 ? Math.round((r.netCents / best.netCents) * 100) : 0}%` }} /></div>
        </div>
      ))}

      <div style={{ border: '2px solid rgba(255,105,180,.55)', borderRadius: 16, padding: 12, margin: '16px 0' }}>
        <h3>🐷 Projeção do Porquinho — quanto vou juntar em anos?</h3>
        <p className="hint">Igual à imagem: aporte inicial + aporte todo mês + rendimento do CDI, ano a ano. Os valores iniciais são o <b>exemplo da imagem</b> — troque pelos seus. Fica salvo neste aparelho e no seu backup.</p>
        <div className="grid2">
          <label>Aporte inicial (R$)<input inputMode="decimal" defaultValue={(piggy.initialCents/100).toFixed(2).replace('.',',')} key={`pi-${piggy.initialCents}`} onBlur={(e)=>setPiggy({initialCents:parseMoney(e.target.value)})} /></label>
          <label>Aporte mensal (R$)<input inputMode="decimal" defaultValue={(piggy.monthlyCents/100).toFixed(2).replace('.',',')} key={`pm-${piggy.monthlyCents}`} onBlur={(e)=>setPiggy({monthlyCents:parseMoney(e.target.value)})} /></label>
          <label>Rende quantos % do CDI?<input inputMode="decimal" value={piggy.pctCdi || ''} placeholder="100" onChange={(e)=>setPiggy({pctCdi:parseFloat(e.target.value.replace(',','.'))||0})} /></label>
          <label>Meta em quantos anos?
            <select value={piggy.years} onChange={(e)=>setPiggy({years:parseInt(e.target.value)||6})}>
              {[1,2,3,4,5,6,7,8,9,10].map((y)=><option key={y} value={y}>{y} ano{y>1?'s':''}</option>)}
            </select></label>
        </div>
        {cdiAnnualPct > 0 && piggyChosen ? <>
          <p style={{fontSize:18}}>🐷 Em <b>{piggyChosen.year} ano{piggyChosen.year>1?'s':''}</b> você juntaria cerca de <b className="green">{brl(piggyChosen.netCents)}</b><br />
          <small>Você colocou {brl(piggyChosen.investedCents)} do bolso · rendimento líquido estimado {brl(piggyChosen.profitNetCents)} (IR de {pct(piggyChosen.irPct)} já descontado se resgatar nesse ano) · CDI usado: {pct(cdiAnnualPct)} a.a. × {pct(piggy.pctCdi)} do CDI</small></p>
          <div className="piggy-chart" aria-label="Gráfico da projeção do porquinho por ano">
            {piggyYears.map((y)=>(
              <button key={y.year} type="button" className={y.year===piggy.years?'piggy-col active':'piggy-col'} onClick={()=>setPiggy({years:y.year})} title={`${y.year} ano(s): ${brl(y.netCents)}`}>
                <span className="piggy-value">{y.netCents>=10000000?`R$ ${Math.round(y.netCents/100000)} mil`:brl(y.netCents)}</span>
                <span className="piggy-bar" style={{height:`${Math.max(4,Math.round((y.netCents/piggyMax)*100))}%`}} />
                <span>{y.year}a</span>
              </button>
            ))}
          </div>
          {piggyYears.map((y)=>(
            <div key={y.year} className="txrow" style={y.year===piggy.years?{fontWeight:800}:undefined}>
              <span>{y.year===piggy.years?'🐷':'·'} Em {y.year} ano{y.year>1?'s':''}<br /><small>do bolso {brl(y.investedCents)} · rendimento líquido {brl(y.profitNetCents)}</small></span>
              <b className="green">{brl(y.netCents)}</b>
            </div>
          ))}
        </> : <p className="empty">Buscando o CDI… se não carregar, digite o CDI manual aqui em cima para ver a projeção.</p>}
        <p className="hint">Estimativa com o CDI de hoje constante por todos os anos — na vida real o CDI sobe e desce, então o valor final muda. Não é promessa de rendimento.</p>
      </div>

      <h3 style={{ marginTop: 16 }}>🏦 Meus bancos (% do CDI editável)</h3>
      {banks.map((b) => (
        <div key={b.id} className="grid2">
          <label>Banco<input value={b.name} onChange={(e) => patchBank(b.id, { name: e.target.value })} /></label>
          <label>% do CDI<input inputMode="decimal" value={b.pctCdi ? String(b.pctCdi).replace('.', ',') : ''}
            placeholder="ex.: 100" onChange={(e) => patchBank(b.id, { pctCdi: parseFloat(e.target.value.replace(',', '.')) || 0 })} /></label>
          <label>Produto<select value={b.product} onChange={(e) => patchBank(b.id, { product: e.target.value })}>
            <option>CDB / Caixinha</option><option>CDB</option><option>Caixinha</option>
            <option>Conta remunerada</option><option>LCI/LCA</option><option>Outro</option></select></label>
          <label>Observação (liquidez, mínimo…)
            <span className="row"><input value={b.note} placeholder="resgate diário…" onChange={(e) => patchBank(b.id, { note: e.target.value })} />
            <button onClick={() => setBanks(banks.filter((x) => x.id !== b.id))}>Excluir</button></span></label>
        </div>
      ))}
      <div className="grid2">
        <label>Novo banco<input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nome do banco" /></label>
        <label>% do CDI dele<input inputMode="decimal" value={newPct} onChange={(e) => setNewPct(e.target.value)} placeholder="110" /></label>
      </div>
      <button className="primary" onClick={() => {
        if (!newName.trim()) { notify('Informe o nome do banco.'); return }
        setBanks([...banks, { id: uid(), name: newName.trim(), product: 'CDB / Caixinha', pctCdi: parseFloat(newPct.replace(',', '.')) || 0, note: '' }])
        setNewName(''); setNewPct(''); notify('🏦 Banco adicionado ao Radar CDI.')
      }}>Adicionar banco</button>
      <p className="hint">Simulação com o CDI de hoje constante no período (ele pode mudar). IR regressivo sobre o lucro: 22,5% até 6 meses, 20% até 1 ano, 17,5% até 2 anos, 15% depois. LCI/LCA são isentas de IR — se for o caso, considere o bruto. Confira sempre a taxa e a liquidez no app oficial do banco antes de investir.</p>
    </div>
  )
}
