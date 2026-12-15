import { useMemo, useRef, useState } from 'react'
import { brl, parseMoney } from './lib'
import {
  groupInvoiceForecast, invoiceForecastByMonth, monthLabelKR,
  parseInvoiceForecastImport, type InvoiceCardLimit, type InvoiceForecastEntry,
} from './faturas'

const STATUS_LABEL = { paga: '✅ paga', aberta: '🟠 aberta', previsao: '🔮 previsão' } as const

/** 💳 Previsão de faturas por importação privada.
 *  Os valores reais NÃO ficam no código público: o Kleyton importa o arquivo
 *  privado uma vez e fica salvo só neste aparelho (e no backup dele). */
export default function FaturasPrevisao({ entries, limits, onChange, notify }: {
  entries: InvoiceForecastEntry[]
  limits: InvoiceCardLimit[]
  onChange: (entries: InvoiceForecastEntry[], limits: InvoiceCardLimit[]) => void
  notify: (m: string) => void
}) {
  const [importText, setImportText] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const groups = useMemo(() => groupInvoiceForecast(entries), [entries])
  const byMonth = useMemo(() => invoiceForecastByMonth(entries), [entries])
  const total = entries.reduce((a, e) => a + e.cents, 0)

  const importar = (text: string) => {
    const parsed = parseInvoiceForecastImport(text)
    if (!parsed) {
      notify('⚠️ Código não reconhecido. Cole o código privado de faturas que a Pipa te mandou.')
      return
    }
    onChange(parsed.entries, parsed.limits.length ? parsed.limits : limits)
    setImportText('')
    notify(`💳 Previsão importada: ${parsed.entries.length} fatura(s) e limites, só neste aparelho!`)
  }
  const exportar = () => {
    const blob = new Blob([JSON.stringify({ app: 'financekr-faturas-import', faturas: entries, limites: limits }, null, 2)],
      { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = 'faturas-previsao-privado.json'; a.click()
    URL.revokeObjectURL(a.href)
    notify('⬇️ Arquivo privado da previsão baixado. Guarde só com você!')
  }

  return (
    <div>
      <h4>🔮 Previsão de faturas (dez/2026 a dez/2027)</h4>
      {entries.length === 0 ? (
        <p className="hint">⚠️ Ainda não há previsão neste aparelho. Cole abaixo o <b>código privado</b> que a
          Pipa te mandou (ou escolha o arquivo) e toque em importar: Caixa e Santander aparecem mês a mês,
          com vencimento e o que compõe cada fatura. Os valores ficam <b>só neste aparelho</b> — nunca no código público.</p>
      ) : (
        <>
          {groups.map((g) => (
            <div key={g.card}>
              <p className="txrow"><span><b>💳 {g.card}</b></span><b>{brl(g.totalCents)}</b></p>
              {(() => {
                const lim = limits.find((l) => l.card === g.card)
                const peak = Math.max(0, ...g.entries.map((e) => e.cents))
                const setLim = (patch: Partial<InvoiceCardLimit>) =>
                  onChange(entries, [...limits.filter((l) => l.card !== g.card),
                    { card: g.card, ...lim, ...patch }])
                return (
                  <div>
                    <p className="txrow"><span>🎚️ Limite total</span>
                      <b>{lim?.limitCents !== undefined ? brl(lim.limitCents) : 'não informado'}</b></p>
                    <p className="txrow"><span>🟢 Limite disponível (imagem)</span>
                      <b>{lim?.availableCents !== undefined ? brl(lim.availableCents) : 'não informado'}</b></p>
                    {lim?.limitCents !== undefined && lim.limitCents > 0 && (
                      <>
                        <div className="bar"><span style={{ width: `${Math.min(100, Math.round((peak / lim.limitCents) * 100))}%`,
                          background: peak / lim.limitCents >= 0.8 ? '#ef4444' : undefined }} /></div>
                        <p className="hint">Maior fatura prevista {brl(peak)} = {Math.round((peak / lim.limitCents) * 100)}% do limite.</p>
                      </>
                    )}
                    {lim?.note && <p className="hint">{lim.note}</p>}
                    <div className="grid2">
                      <label>Limite total (R$) — digite se souber
                        <input inputMode="decimal" key={`lim-${lim?.limitCents ?? ''}`}
                          defaultValue={lim?.limitCents !== undefined ? (lim.limitCents / 100).toFixed(2).replace('.', ',') : ''}
                          onBlur={(e) => setLim({ limitCents: e.target.value.trim() ? parseMoney(e.target.value) : undefined })}
                          placeholder="Ex.: 5.000,00" /></label>
                      <label>Disponível hoje (R$)
                        <input inputMode="decimal" key={`disp-${lim?.availableCents ?? ''}`}
                          defaultValue={lim?.availableCents !== undefined ? (lim.availableCents / 100).toFixed(2).replace('.', ',') : ''}
                          onBlur={(e) => setLim({ availableCents: e.target.value.trim() ? parseMoney(e.target.value) : undefined })}
                          placeholder="Ex.: 1.000,00" /></label>
                    </div>
                  </div>
                )
              })()}
              {g.entries.map((e) => (
                <details key={`${e.card}-${e.month}`}>
                  <summary className="txrow" style={{ display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }}>
                    <span>{monthLabelKR(e.month)} · vence {e.dueDate.split('-').reverse().join('/')} · {STATUS_LABEL[e.status]}</span>
                    <b>{brl(e.cents)}</b>
                  </summary>
                  {e.note && <p className="hint">{e.note}</p>}
                  {(e.items || []).map((item, i) => <p key={i} className="hint">• {item}</p>)}
                </details>
              ))}
            </div>
          ))}
          <h4>🧮 Os dois cartões somados, mês a mês</h4>
          {byMonth.map((m) => (
            <p key={m.month} className="txrow"><span>{monthLabelKR(m.month)}</span><b>{brl(m.cents)}</b></p>
          ))}
          <p><b>Total do período: {brl(total)}</b></p>
          <p className="hint">Previsão = parcelas já conhecidas (sem compras novas). Fatura aberta pode
            aumentar até o fechamento. Toque num mês para ver o que compõe o valor.</p>
          <div className="row">
            <button onClick={exportar}>⬇️ Baixar arquivo privado</button>
            <button onClick={() => { onChange([], []); notify('Previsão apagada deste aparelho.') }}>Apagar previsão</button>
          </div>
        </>
      )}
      <label>{entries.length ? 'Código privado (reimportar/atualizar)' : 'Código privado de faturas'}
        <textarea rows={4} value={importText} onChange={(e) => setImportText(e.target.value)}
          placeholder="Cole aqui o código que a Pipa te enviou…" /></label>
      <div className="row">
        <button className="primary" onClick={() => importar(importText)}>📥 Importar previsão de faturas</button>
        <input ref={fileRef} type="file" accept=".json,.txt" hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void f.text().then(importar)
            e.target.value = ''
          }} />
        <button onClick={() => fileRef.current?.click()}>Escolher arquivo</button>
      </div>
    </div>
  )
}
