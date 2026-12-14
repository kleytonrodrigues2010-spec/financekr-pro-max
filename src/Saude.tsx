import { useState, type ReactNode } from 'react'
import { todayISO, uid } from './lib'
import type { MasterData } from './master'
import {
  BIOMARKERS, biomarkerTrend, clampPct, dayScore, fmtNum, latestBiomarker,
  mealsOn, normalizeSaude, proteinOn, upsertDay, waterOn, waterPct, type SaudeData,
} from './saude'

// Saúde organizada por categorias (2026-12-14), no estilo limpo das referências
// que ele enviou: anéis de esforço/recuperação/sono, copo de hidratação,
// alimentação, biomarcadores. Registro manual, só no aparelho, sem diagnóstico.

type Cat = 'resumo' | 'hidratacao' | 'alimentacao' | 'biomarcadores' | 'sono' | 'treino'
const CATS: [Cat, string][] = [
  ['resumo', '🏠 Resumo'], ['hidratacao', '💧 Hidratação'], ['alimentacao', '🥗 Alimentação'],
  ['biomarcadores', '🧬 Biomarcadores'], ['sono', '🌙 Sono & Recuperação'], ['treino', '🏋️ Treino'],
]
const nowTime = () => new Date().toTimeString().slice(0, 5)
const fnum = (v: string) => parseFloat(v.replace(',', '.')) || 0

function Ring({ pct, label, color }: { pct: number; label: string; color: string }) {
  const r = 34, c = 2 * Math.PI * r
  return (
    <div className="saude-ring">
      <svg viewBox="0 0 84 84" role="img" aria-label={`${label}: ${pct}%`}>
        <circle cx="42" cy="42" r={r} fill="none" stroke="rgba(148,163,184,.25)" strokeWidth="9" />
        <circle cx="42" cy="42" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round"
          strokeDasharray={`${(clampPct(pct) / 100) * c} ${c}`} transform="rotate(-90 42 42)" />
        <text x="42" y="48" textAnchor="middle" fontSize="19" fontWeight="800" fill="currentColor">{clampPct(pct)}%</text>
      </svg>
      <small>{label}</small>
    </div>
  )
}

export default function SaudeCategorias({ master, set, notify, treino }: {
  master: MasterData; set: (p: Partial<MasterData>) => void; notify: (m: string) => void; treino: ReactNode
}) {
  const [cat, setCat] = useState<Cat>('resumo')
  const [customMl, setCustomMl] = useState('')
  const [meal, setMeal] = useState({ name: '', proteinG: '', kcal: '' })
  const [bio, setBio] = useState({ kind: 'peso', value: '', date: todayISO() })
  const s: SaudeData = normalizeSaude(master.saude)
  const today = todayISO()
  const day = dayScore(s, today)
  const save = (next: SaudeData) => set({ saude: next, waterMl: waterOn(next, today) })
  const setDay = (patch: Partial<typeof day>) => save(upsertDay(s, { ...day, ...patch, date: today }))
  const addWater = (ml: number) => {
    if (ml <= 0) return
    save({ ...s, water: [{ id: uid(), date: today, time: nowTime(), ml }, ...s.water] })
    notify(`💧 +${ml} ml registrados. Hoje: ${waterOn(s, today) + ml} ml.`)
  }
  const pct = waterPct(s, today)

  return (
    <>
      <div className="card hero">
        <small>❤️ Saúde e Fitness 24H</small>
        <h3>Organizado por categorias</h3>
        <p className="hint">Esforço, recuperação, sono, hidratação, alimentação e biomarcadores — cada um no seu lugar. Registro manual, só neste aparelho, sem diagnóstico. Relógio/balança/Apple Saúde: pendente de autorização e teste real.</p>
        <div className="music-chips" aria-label="Categorias de saúde">
          {CATS.map(([id, label]) => (
            <button key={id} className={cat === id ? 'music-chip active' : 'music-chip'} onClick={() => setCat(id)}>{label}</button>
          ))}
        </div>
      </div>

      {cat === 'resumo' && (
        <div className="card">
          <h3>📊 Hoje — esforço · recuperação · sono</h3>
          <div className="saude-rings">
            <Ring pct={day.esforco} label="🔥 Esforço" color="#f97316" />
            <Ring pct={day.recuperacao} label="🔋 Recuperação" color="#84cc16" />
            <Ring pct={day.sono} label="🌙 Sono" color="#818cf8" />
          </div>
          <p className="hint">Ajuste com os controles abaixo ou na aba Sono &amp; Recuperação. Se você usa relógio/app, copie os % de lá — o app não inventa número.</p>
          <div className="grid2">
            <label>🔥 Esforço hoje (%)<input inputMode="numeric" value={day.esforco || ''} placeholder="0–100"
              onChange={(e) => setDay({ esforco: clampPct(fnum(e.target.value)) })} /></label>
            <label>🔋 Recuperação (%)<input inputMode="numeric" value={day.recuperacao || ''} placeholder="0–100"
              onChange={(e) => setDay({ recuperacao: clampPct(fnum(e.target.value)) })} /></label>
            <label>🌙 Sono (%)<input inputMode="numeric" value={day.sono || ''} placeholder="0–100"
              onChange={(e) => setDay({ sono: clampPct(fnum(e.target.value)) })} /></label>
            <label>⏰ Horas dormidas<input inputMode="decimal" value={day.sonoHoras || ''} placeholder="Ex.: 6,5"
              onChange={(e) => setDay({ sonoHoras: fnum(e.target.value) })} /></label>
          </div>
          <label>Status de atividade
            <select value={s.statusAtividade} onChange={(e) => save({ ...s, statusAtividade: e.target.value as SaudeData['statusAtividade'] })}>
              <option value="ativo">🏃 Ativo — engajado e saudável</option>
              <option value="doente">🛏️ Doente — repouso para recuperar</option>
              <option value="lesionado">🩹 Lesionado — recuperando de lesão (joelho!)</option>
              <option value="pausa">🏖️ Em pausa — afastado dos treinos</option>
            </select></label>
          <div className="status-grid">
            <div>💧 Água hoje<br /><b>{waterOn(s, today)} ml</b><br /><small>{pct}% da meta de {s.waterGoalMl} ml</small></div>
            <div>🍗 Proteína hoje<br /><b>{fmtNum(proteinOn(s, today))} g</b><br /><small>{mealsOn(s, today).length} refeição(ões) registrada(s)</small></div>
            <div>⚖️ Peso (último)<br /><b>{latestBiomarker(s, 'peso') ? `${fmtNum(latestBiomarker(s, 'peso')!.value)} kg` : 'registre'}</b>
              <br /><small>{biomarkerTrend(s, 'peso') || 'em Biomarcadores'}</small></div>
          </div>
          <div className="row">
            <button className="primary" onClick={() => setCat('hidratacao')}>💧 Registrar água</button>
            <button onClick={() => setCat('alimentacao')}>🥗 Registrar refeição</button>
            <button onClick={() => setCat('treino')}>🏋️ Treino de hoje</button>
          </div>
        </div>
      )}

      {cat === 'hidratacao' && (
        <div className="card">
          <h3>💧 Hidratação</h3>
          <div className="saude-glass-wrap">
            <div className="saude-glass" role="img" aria-label={`Copo ${pct}% cheio`}>
              <span style={{ height: `${pct}%` }} />
            </div>
            <div>
              <p className="saude-big">{waterOn(s, today)} ml</p>
              <p className="hint">{pct}% da meta diária de {s.waterGoalMl} ml · garrafa de {master.bottleMl} ml</p>
              <div className="bar"><span style={{ width: `${pct}%` }} /></div>
            </div>
          </div>
          <div className="row">
            <button className="primary" onClick={() => addWater(200)}>+ 200 ml 🥤</button>
            <button className="primary" onClick={() => addWater(350)}>+ 350 ml</button>
            <button className="primary" onClick={() => addWater(master.bottleMl)}>+ 1 garrafa ({master.bottleMl} ml)</button>
          </div>
          <div className="row">
            <input inputMode="numeric" value={customMl} placeholder="Outro valor (ml)" onChange={(e) => setCustomMl(e.target.value)} />
            <button onClick={() => { addWater(Math.round(fnum(customMl))); setCustomMl('') }}>Adicionar ao diário</button>
          </div>
          <div className="grid2">
            <label>🎯 Meta diária (ml)<input inputMode="numeric" value={s.waterGoalMl}
              onChange={(e) => save({ ...s, waterGoalMl: Math.max(1, Math.round(fnum(e.target.value)) || 2840) })} /></label>
            <label>Tamanho da garrafa (ml)<input inputMode="numeric" value={master.bottleMl}
              onChange={(e) => set({ bottleMl: parseInt(e.target.value) || 710 })} /></label>
          </div>
          <h4>Entradas padrão do dia</h4>
          <div className="grid2">
            <label>☕ Cafeína (mg)<input inputMode="numeric" value={s.cafeinaMg || ''} placeholder="0"
              onChange={(e) => save({ ...s, cafeinaMg: Math.round(fnum(e.target.value)) })} /></label>
            <label>🍷 Álcool (doses)<input inputMode="decimal" value={s.alcoolDoses || ''} placeholder="0"
              onChange={(e) => save({ ...s, alcoolDoses: fnum(e.target.value) })} /></label>
          </div>
          <label className="check"><input type="checkbox" checked={s.dispositivoCama}
            onChange={(e) => save({ ...s, dispositivoCama: e.target.checked })} /> 📱 Usei dispositivo na cama ontem à noite</label>
          <h4>Registros de hoje</h4>
          {s.water.filter((w) => w.date === today).map((w) => (
            <div key={w.id} className="txrow"><span>💧 {w.ml} ml · {w.time}</span>
              <button onClick={() => save({ ...s, water: s.water.filter((x) => x.id !== w.id) })}>Excluir</button></div>
          ))}
          {!s.water.some((w) => w.date === today) && <p className="empty">Nenhuma água registrada hoje ainda. Toca em +200 ml para começar.</p>}
        </div>
      )}

      {cat === 'alimentacao' && (
        <div className="card">
          <h3>🥗 Alimentação</h3>
          <p className="hint">Registre a refeição com suas palavras (proteína em todas protege o músculo). Foto/IA de alimento: pendente — aqui nada é inventado, vale o que você digitar. Cardápio continua com sua nutricionista.</p>
          <label>O que comeu<input value={meal.name} placeholder="Ex.: frango, arroz, feijão e salada"
            onChange={(e) => setMeal({ ...meal, name: e.target.value })} /></label>
          <div className="grid2">
            <label>🍗 Proteína (g)<input inputMode="decimal" value={meal.proteinG} placeholder="Ex.: 40"
              onChange={(e) => setMeal({ ...meal, proteinG: e.target.value })} /></label>
            <label>🔥 Calorias (kcal, opcional)<input inputMode="numeric" value={meal.kcal} placeholder="Ex.: 650"
              onChange={(e) => setMeal({ ...meal, kcal: e.target.value })} /></label>
          </div>
          <button className="primary big" onClick={() => {
            if (!meal.name.trim()) { notify('Digite o que você comeu.'); return }
            save({ ...s, meals: [{ id: uid(), date: today, time: nowTime(), name: meal.name.trim(), proteinG: fnum(meal.proteinG), kcal: Math.round(fnum(meal.kcal)) }, ...s.meals] })
            setMeal({ name: '', proteinG: '', kcal: '' }); notify('🥗 Refeição registrada!')
          }}>➕ Registrar refeição</button>
          <p>Hoje: <b>{fmtNum(proteinOn(s, today))} g de proteína</b> · {mealsOn(s, today).reduce((a, m) => a + (m.kcal || 0), 0)} kcal registradas</p>
          {mealsOn(s, today).map((m) => (
            <div key={m.id} className="txrow"><span>🍽️ <b>{m.time}</b> · {m.name}{m.proteinG ? ` · ${fmtNum(m.proteinG)} g proteína` : ''}{m.kcal ? ` · ${m.kcal} kcal` : ''}</span>
              <button onClick={() => save({ ...s, meals: s.meals.filter((x) => x.id !== m.id) })}>Excluir</button></div>
          ))}
          {!mealsOn(s, today).length && <p className="empty">Nenhuma refeição registrada hoje.</p>}
        </div>
      )}

      {cat === 'biomarcadores' && (
        <div className="card">
          <h3>🧬 Biomarcadores</h3>
          <p className="hint">Valores do seu relógio, balança ou avaliação, registrados por você. Tendência importa mais que um dia isolado. Sem diagnóstico.</p>
          <div className="status-grid">
            {BIOMARKERS.map((b) => {
              const last = latestBiomarker(s, b.kind)
              const trend = biomarkerTrend(s, b.kind)
              return (
                <div key={b.kind}><b>{b.label}</b><br />
                  <span className="saude-bio-value">{last ? `${fmtNum(last.value)} ${b.unit}` : '—'}</span><br />
                  <small>{last ? `${trend ? `${trend === 'subindo' ? '↗️' : trend === 'diminuindo' ? '↘️' : '➡️'} ${trend} · ` : ''}${last.date.split('-').reverse().join('/')}` : b.hint}</small>
                </div>
              )
            })}
          </div>
          <div className="grid2">
            <label>Marcador
              <select value={bio.kind} onChange={(e) => setBio({ ...bio, kind: e.target.value })}>
                {BIOMARKERS.map((b) => <option key={b.kind} value={b.kind}>{b.label} ({b.unit})</option>)}
              </select></label>
            <label>Valor<input inputMode="decimal" value={bio.value} placeholder="Ex.: 121,8"
              onChange={(e) => setBio({ ...bio, value: e.target.value })} /></label>
            <label>Data<input type="date" value={bio.date} onChange={(e) => setBio({ ...bio, date: e.target.value })} /></label>
          </div>
          <button className="primary big" onClick={() => {
            const value = fnum(bio.value)
            if (!value) { notify('Digite o valor do marcador.'); return }
            save({ ...s, biomarkers: [{ id: uid(), date: bio.date || today, kind: bio.kind, value }, ...s.biomarkers] })
            setBio({ ...bio, value: '' }); notify('🧬 Biomarcador registrado!')
          }}>➕ Registrar biomarcador</button>
          {s.biomarkers.slice(0, 10).map((b) => (
            <div key={b.id} className="txrow"><span>{BIOMARKERS.find((x) => x.kind === b.kind)?.label || b.kind}: <b>{fmtNum(b.value)}</b> · {b.date.split('-').reverse().join('/')}</span>
              <button onClick={() => save({ ...s, biomarkers: s.biomarkers.filter((x) => x.id !== b.id) })}>Excluir</button></div>
          ))}
        </div>
      )}

      {cat === 'sono' && (
        <div className="card">
          <h3>🌙 Sono &amp; Recuperação</h3>
          <p className="hint">Dormir bem protege o joelho, o músculo e o bolso. Registre como foi a noite — do relógio/app ou da sua percepção.</p>
          <div className="saude-rings">
            <Ring pct={day.sono} label="🌙 Sono" color="#818cf8" />
            <Ring pct={day.recuperacao} label="🔋 Recuperação" color="#84cc16" />
            <Ring pct={day.esforco} label="🔥 Esforço" color="#f97316" />
          </div>
          <div className="grid2">
            <label>⏰ Horas dormidas<input inputMode="decimal" value={day.sonoHoras || ''} placeholder="Ex.: 6,5"
              onChange={(e) => setDay({ sonoHoras: fnum(e.target.value) })} /></label>
            <label>🌙 Qualidade do sono (%)<input inputMode="numeric" value={day.sono || ''} placeholder="0–100"
              onChange={(e) => setDay({ sono: clampPct(fnum(e.target.value)) })} /></label>
            <label>🔋 Recuperação (%)<input inputMode="numeric" value={day.recuperacao || ''} placeholder="0–100"
              onChange={(e) => setDay({ recuperacao: clampPct(fnum(e.target.value)) })} /></label>
            <label>🔥 Esforço do dia (%)<input inputMode="numeric" value={day.esforco || ''} placeholder="0–100"
              onChange={(e) => setDay({ esforco: clampPct(fnum(e.target.value)) })} /></label>
          </div>
          <h4>Últimos 14 dias</h4>
          <div className="saude-days">
            {Array.from({ length: 14 }, (_, i) => {
              const d = new Date(); d.setDate(d.getDate() - (13 - i))
              const iso = d.toISOString().slice(0, 10)
              const rec = s.days.find((x) => x.date === iso)
              const v = rec?.recuperacao || 0
              return (
                <div key={iso} className="saude-day" title={`${iso.split('-').reverse().join('/')}: recuperação ${v}%`}>
                  <span className="saude-day-dot" style={{ background: v >= 70 ? '#84cc16' : v >= 40 ? '#facc15' : v > 0 ? '#f97316' : 'rgba(148,163,184,.3)' }} />
                  <small>{d.getDate()}</small>
                </div>
              )
            })}
          </div>
          <p className="hint">🟢 recuperação boa (70%+) · 🟡 média · 🟠 baixa — dia de pegar leve no treino e cuidar do joelho.</p>
        </div>
      )}

      {cat === 'treino' && treino}
    </>
  )
}
