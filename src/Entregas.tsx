import { playSound } from './sounds'
import { useState } from 'react'
import { brl, parseMoney, todayISO, uid } from './lib'
import {
  DELIVERY_PLATFORMS, deliveryRunTotals, deliverySummary,
  type DeliveryRun, type MasterData,
} from './master'

const kmFmt = (n: number) => String(n).replace('.', ',')

// Entregas por plataforma (2026-12-13): 99, iFood, Uber Envios/Motoboy, Rappi,
// Lalamove, Mercado Envios, Shopee, Loggi, Keeta, farmácia, documentos e
// particulares — km retirada+entrega, ganhos, gorjetas, bônus, repasses,
// lucro por km e por hora (custo/km editável, padrão R$0,40 do MASTER).
export default function Entregas({ master, set, notify }: {
  master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void
}) {
  const [platform, setPlatform] = useState<string>(DELIVERY_PLATFORMS[0])
  const [date, setDate] = useState(todayISO())
  const [kmPickup, setKmPickup] = useState(''); const [kmDelivery, setKmDelivery] = useState('')
  const [gross, setGross] = useState(''); const [tip, setTip] = useState(''); const [bonus, setBonus] = useState('')
  const [repasse, setRepasse] = useState(''); const [minutes, setMinutes] = useState(''); const [notes, setNotes] = useState('')
  const costPerKm = master.deliveryCostPerKmCents
  const summary = deliverySummary(master.deliveryRuns, costPerKm)
  const month = todayISO().slice(0, 7)
  const monthSummary = deliverySummary(master.deliveryRuns.filter((r) => r.date.startsWith(month)), costPerKm)
  const sunday = master.deliveryRuns.filter((r) => new Date(r.date + 'T12:00:00').getDay() === 0)
  const sundayNet = deliverySummary(sunday, costPerKm).totals.net

  const add = () => {
    const run: DeliveryRun = {
      id: uid(), platform, date,
      kmPickup: parseFloat(kmPickup.replace(',', '.')) || 0,
      kmDelivery: parseFloat(kmDelivery.replace(',', '.')) || 0,
      grossCents: parseMoney(gross), tipCents: parseMoney(tip), bonusCents: parseMoney(bonus),
      repasseCents: parseMoney(repasse), minutes: parseInt(minutes) || 0, notes: notes.trim(),
    }
    if (run.grossCents + run.tipCents + run.bonusCents <= 0 && run.kmPickup + run.kmDelivery <= 0) {
      notify('Informe pelo menos o ganho ou os km da corrida.'); return
    }
    set({ deliveryRuns: [run, ...master.deliveryRuns] })
    setGross(''); setTip(''); setBonus(''); setRepasse(''); setMinutes(''); setNotes('')
    playSound('entrega'); notify(`🛵 Corrida ${platform} salva! Lucro ${brl(deliveryRunTotals(run, costPerKm).netCents)}.`)
  }

  return (
    <>
      <div className="card">
        <h3>🛵 Entregas por plataforma</h3>
        <p className="hint">Todas as plataformas: {DELIVERY_PLATFORMS.join(', ')}. Repasse é o que caiu na conta — não duplica receita: lance a receita uma vez em Lançar. GPS ao vivo continua pendente de autorização.</p>
        <label>Custo da moto por km (R$ — combustível + manutenção)
          <input inputMode="decimal" defaultValue={(costPerKm / 100).toFixed(2).replace('.', ',')}
            onChange={(e) => set({ deliveryCostPerKmCents: parseMoney(e.target.value) })} /></label>
        <p>Este mês: <b>{monthSummary.totals.count} corrida(s)</b> · ganhos {brl(monthSummary.totals.earned)} ·
          lucro <b className="green">{brl(monthSummary.totals.net)}</b> · {kmFmt(Math.round(monthSummary.totals.km * 10) / 10)} km ·
          {brl(monthSummary.perKmCents)}/km · {brl(monthSummary.perHourCents)}/hora ·
          repasses {brl(monthSummary.totals.repasse)}</p>
        <p>Domingos (meta R$ 135): lucro registrado <b>{brl(sundayNet)}</b></p>
        {summary.byPlatform.length > 0 && (
          <div>
            <p><b>Por plataforma (tudo que você registrou)</b></p>
            {summary.byPlatform.map((p) => (
              <div key={p.platform} className="txrow recrow">
                <div className="txmain"><strong>{p.platform}</strong>
                  <small>{p.count} corrida(s) · {kmFmt(Math.round(p.km * 10) / 10)} km · ganhos {brl(p.earned)} · repasses {brl(p.repasse)}</small></div>
                <div className="txside"><b className="green">{brl(p.net)}</b>
                  <small>{brl(p.perKmCents)}/km · {brl(p.perHourCents)}/h</small></div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h3>➕ Nova corrida / entrega</h3>
        <div className="grid2">
          <label>Plataforma<select value={platform} onChange={(e) => setPlatform(e.target.value)}>
            {DELIVERY_PLATFORMS.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label>Data<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        </div>
        <div className="grid2">
          <label>Km até a retirada<input inputMode="decimal" value={kmPickup} onChange={(e) => setKmPickup(e.target.value)} placeholder="3,5" /></label>
          <label>Km da entrega<input inputMode="decimal" value={kmDelivery} onChange={(e) => setKmDelivery(e.target.value)} placeholder="8,2" /></label>
        </div>
        <div className="grid2">
          <label>Ganho da corrida (R$)<input inputMode="decimal" value={gross} onChange={(e) => setGross(e.target.value)} placeholder="18,90" /></label>
          <label>Gorjeta (R$)<input inputMode="decimal" value={tip} onChange={(e) => setTip(e.target.value)} placeholder="0,00" /></label>
        </div>
        <div className="grid2">
          <label>Bônus / promoção (R$)<input inputMode="decimal" value={bonus} onChange={(e) => setBonus(e.target.value)} placeholder="0,00" /></label>
          <label>Repasse recebido (R$)<input inputMode="decimal" value={repasse} onChange={(e) => setRepasse(e.target.value)} placeholder="O que caiu na conta" /></label>
        </div>
        <div className="grid2">
          <label>Tempo total (minutos)<input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="45" /></label>
          <label>Observação<input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opcional" /></label>
        </div>
        <button className="primary big" onClick={add}>Salvar corrida</button>
      </div>

      <div className="card">
        <h3>🧾 Corridas registradas</h3>
        {master.deliveryRuns.length === 0 && <p className="empty">Nenhuma corrida ainda — começa vazio, sem inventar ganho.</p>}
        {master.deliveryRuns.slice(0, 30).map((r) => {
          const t = deliveryRunTotals(r, costPerKm)
          return (
            <div key={r.id} className="txrow recrow">
              <div className="txmain"><strong>{r.platform}</strong>
                <small>{r.date.split('-').reverse().join('/')} · {kmFmt(r.kmPickup)}+{kmFmt(r.kmDelivery)} km
                  {r.minutes ? ` · ${r.minutes} min` : ''} · ganho {brl(r.grossCents)}
                  {r.tipCents ? ` + gorjeta ${brl(r.tipCents)}` : ''}{r.bonusCents ? ` + bônus ${brl(r.bonusCents)}` : ''}
                  {r.repasseCents ? ` · repasse ${brl(r.repasseCents)}` : ''}{r.notes ? ` · ${r.notes}` : ''}</small></div>
              <div className="txside"><b className={t.netCents >= 0 ? 'green' : 'red'}>{brl(t.netCents)}</b>
                <small>{brl(t.perKmCents)}/km{t.perHourCents ? ` · ${brl(t.perHourCents)}/h` : ''}</small>
                <div className="row small"><button onClick={() => set({ deliveryRuns: master.deliveryRuns.filter((x) => x.id !== r.id) })}>Excluir</button></div>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
