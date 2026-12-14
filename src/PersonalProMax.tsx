import { useMemo, useState } from 'react'
import { todayISO, uid } from './lib'
import {
  ACADEMY_TRAILS, PERSONAL_MEASURES_KEY, PERSONAL_MODULES, PERSONAL_PROFILE_KEY,
  PERSONAL_SUPPLEMENTS_KEY, PERSONAL_THEME_KEY, SPORT_THEMES, bmi, bmiLabel,
  bmrTdee, coachAnswer, emptyProfile, heartZones, measureDivergences, nightTraining,
  oneRepMax, parseMeasures, parseProfile, parseSupplements, proteinRange, waterMl,
  type MeasureEntry, type PersonalProfile, type SupplementEntry,
} from './personal'
import { youtubeSearchUrl } from './videolite'

// KR PERSONAL PRO MAX — saúde, nutrição, recovery do joelho direito, body,
// muscle, performance, Academy 20 trilhas e Gasparzinho Coach.
// PRIVACIDADE: tudo digitado aqui fica só neste aparelho (localStorage).
// Nenhum exame/dado de saúde vai para o código público. Sem prescrição.

const load = <T,>(key: string, parse: (raw: unknown) => T, fallback: T): T => {
  try { const raw = localStorage.getItem(key); return raw ? parse(JSON.parse(raw)) : fallback } catch { return fallback }
}
const save = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* aparelho cheio */ } }
const fnum = (v: string) => parseFloat(v.replace(',', '.')) || 0
const fmtDate = (iso: string) => iso ? iso.split('-').reverse().join('/') : '—'

export default function PersonalProMax({ notify }: { notify?: (m: string) => void }) {
  const [theme, setTheme] = useState<string>(() => { try { return localStorage.getItem(PERSONAL_THEME_KEY) || 'neon' } catch { return 'neon' } })
  const [measures, setMeasures] = useState<MeasureEntry[]>(() => load(PERSONAL_MEASURES_KEY, parseMeasures, []))
  const [supplements, setSupplements] = useState<SupplementEntry[]>(() => load(PERSONAL_SUPPLEMENTS_KEY, parseSupplements, []))
  const [profile, setProfile] = useState<PersonalProfile>(() => load(PERSONAL_PROFILE_KEY, parseProfile, emptyProfile))
  const [editing, setEditing] = useState<string>('')
  const [form, setForm] = useState<Record<string, string>>({ date: todayISO() })
  const [supForm, setSupForm] = useState({ date: todayISO(), name: '', dose: '', note: '' })
  const [nightStart, setNightStart] = useState('23:40')
  const [nightMinutes, setNightMinutes] = useState(90)
  const [activity, setActivity] = useState(1.45)
  const [rmWeight, setRmWeight] = useState(''); const [rmReps, setRmReps] = useState('')
  const [question, setQuestion] = useState(''); const [answer, setAnswer] = useState('')
  const [trail, setTrail] = useState(0)
  const [recovery, setRecovery] = useState<Record<string, boolean>>({})

  const latest = measures[0]
  const first = measures[measures.length - 1]
  const heightCm = profile.confirmedHeightCm || latest?.heightCm || 0
  const weightKg = latest?.weightKg || 0
  const age = profile.birthYear ? Math.max(0, new Date().getFullYear() - profile.birthYear) : 0
  const imc = bmi(weightKg, heightCm)
  const energy = bmrTdee(profile.sex, weightKg, heightCm, age, activity)
  const protein = proteinRange(weightKg)
  const divergences = useMemo(() => measureDivergences(measures, profile.confirmedHeightCm), [measures, profile.confirmedHeightCm])
  const night = nightTraining(nightStart, nightMinutes)

  const setProfileSave = (patch: Partial<PersonalProfile>) => {
    const next = { ...profile, ...patch }; setProfile(next); save(PERSONAL_PROFILE_KEY, next)
  }
  const saveMeasure = () => {
    const entry: MeasureEntry = {
      id: editing || uid(), date: form.date || todayISO(),
      weightKg: fnum(form.weightKg || ''), heightCm: fnum(form.heightCm || ''),
      bodyFatPct: fnum(form.bodyFatPct || ''), muscleKg: fnum(form.muscleKg || ''),
      waistCm: fnum(form.waistCm || ''), abdomenCm: fnum(form.abdomenCm || ''),
      chestCm: fnum(form.chestCm || ''), armCm: fnum(form.armCm || ''),
      thighCm: fnum(form.thighCm || ''), calfCm: fnum(form.calfCm || ''), note: form.note || '',
    }
    if (!entry.weightKg && !entry.waistCm && !entry.bodyFatPct) { notify?.('Digite pelo menos peso, cintura ou % de gordura.'); return }
    const next = parseMeasures([entry, ...measures.filter((m) => m.id !== entry.id)])
    setMeasures(next); save(PERSONAL_MEASURES_KEY, next); setEditing(''); setForm({ date: todayISO() })
    notify?.('📏 Medição salva só neste aparelho.')
  }
  const editMeasure = (m: MeasureEntry) => {
    setEditing(m.id)
    setForm(Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v ? String(v).replace('.', ',') : ''])))
  }
  const saveSupplement = () => {
    if (!supForm.name.trim()) { notify?.('Digite o nome do suplemento/remédio do histórico.'); return }
    const next = parseSupplements([{ id: uid(), ...supForm, name: supForm.name.trim() }, ...supplements])
    setSupplements(next); save(PERSONAL_SUPPLEMENTS_KEY, next)
    setSupForm({ date: todayISO(), name: '', dose: '', note: '' })
    notify?.('💊 Histórico salvo só neste aparelho. Sem prescrição.')
  }
  const field = (label: string, key: string, placeholder = '') => (
    <label>{label}<input inputMode="decimal" value={form[key] || ''} placeholder={placeholder}
      onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
  )
  const statusEmoji = { implementado: '✅', parcial: '🟡', pendente: '⏳' } as const

  return (
    <div className={`personal-pro theme-${theme}`}>
      <h3>🏆 KR PERSONAL PRO MAX</h3>
      <p className="hint">Saúde, nutrição, recovery do joelho direito, body/muscle, performance e Academy — foco equilibrado: <b>emagrecer + ganhar massa</b>, 5 dias/semana, 1h30, iniciante com vídeo passo a passo.</p>
      <p className="hint">🔐 <b>Privacidade:</b> peso, bioimpedância, medidas, suplementos e contexto ficam <b>só neste aparelho</b>. Nada de exame detalhado vai para código público. Você pode apagar tudo no final deste módulo.</p>
      <div className="music-chips" aria-label="Tema esportivo">
        {SPORT_THEMES.map((t) => (
          <button key={t.id} className={theme === t.id ? 'music-chip active' : 'music-chip'}
            onClick={() => { setTheme(t.id); save(PERSONAL_THEME_KEY, t.id) }}>{t.emoji} {t.name}</button>
        ))}
      </div>

      <h3 style={{ marginTop: 14 }}>📊 Dashboard do corpo</h3>
      <div className="status-grid">
        <div>Peso atual<br /><b>{weightKg ? `${String(weightKg).replace('.', ',')} kg` : 'registre abaixo'}</b>
          {first && latest && first.id !== latest.id && weightKg && first.weightKg ? <><br /><small>{latest.weightKg - first.weightKg > 0 ? '+' : ''}{String(Math.round((latest.weightKg - first.weightKg) * 10) / 10).replace('.', ',')} kg desde {fmtDate(first.date)}</small></> : null}</div>
        <div>IMC<br /><b>{imc ? String(imc).replace('.', ',') : '—'}</b><br /><small>{bmiLabel(imc)}</small></div>
        <div>Gordura corporal<br /><b>{latest?.bodyFatPct ? `${String(latest.bodyFatPct).replace('.', ',')}%` : '—'}</b><br /><small>bioimpedância varia com água/horário</small></div>
        <div>Massa muscular<br /><b>{latest?.muscleKg ? `${String(latest.muscleKg).replace('.', ',')} kg` : '—'}</b><br /><small>compare a tendência, não 1 dia</small></div>
        <div>Cintura<br /><b>{latest?.waistCm ? `${String(latest.waistCm).replace('.', ',')} cm` : '—'}</b>
          {first?.waistCm && latest?.waistCm && first.id !== latest.id ? <><br /><small>{String(Math.round((latest.waistCm - first.waistCm) * 10) / 10).replace('.', ',')} cm desde o início</small></> : null}</div>
        <div>Meta de peso<br /><b>{profile.goalWeightKg ? `${String(profile.goalWeightKg).replace('.', ',')} kg` : 'defina abaixo'}</b>
          {profile.goalWeightKg && weightKg ? <><br /><small>faltam {String(Math.round(Math.abs(weightKg - profile.goalWeightKg) * 10) / 10).replace('.', ',')} kg</small></> : null}</div>
      </div>
      {divergences.map((d) => <p key={d} className="hint">{d}</p>)}

      <h3 style={{ marginTop: 14 }}>🧍 Meu perfil privado (editável, só no aparelho)</h3>
      <div className="grid2">
        <label>Ano de nascimento<input inputMode="numeric" value={profile.birthYear || ''} placeholder="Ex.: 1994"
          onChange={(e) => setProfileSave({ birthYear: parseInt(e.target.value) || 0 })} /></label>
        <label>Sexo (para calculadora)
          <select value={profile.sex} onChange={(e) => setProfileSave({ sex: e.target.value as PersonalProfile['sex'] })}>
            <option value="">Prefiro não informar</option><option value="masculino">Masculino</option><option value="feminino">Feminino</option>
          </select></label>
        <label>📏 Altura confirmada (cm)<input inputMode="decimal" value={profile.confirmedHeightCm || ''} placeholder="Confirme a sua"
          onChange={(e) => setProfileSave({ confirmedHeightCm: fnum(e.target.value) })} /></label>
        <label>Peso objetivo (kg)<input inputMode="decimal" value={profile.goalWeightKg || ''} placeholder="Sua meta"
          onChange={(e) => setProfileSave({ goalWeightKg: fnum(e.target.value) })} /></label>
        <label>Meses com nutricionista<input inputMode="numeric" value={profile.nutritionMonths || ''} placeholder="Ex.: 2"
          onChange={(e) => setProfileSave({ nutritionMonths: parseInt(e.target.value) || 0 })} /></label>
      </div>
      <label>Meu contexto de saúde (privado — ex.: acompanhamento, remédio que já tomou, restrições)
        <textarea rows={3} value={profile.context} placeholder="Escreva aqui só o resumo que você quer lembrar. Exames detalhados: guarde com seu médico/nutricionista."
          onChange={(e) => setProfileSave({ context: e.target.value })} /></label>

      <h3 style={{ marginTop: 14 }}>📏 Histórico — peso, bioimpedância e medidas</h3>
      <p className="hint">Digite os valores da sua balança/avaliação. Editável, apagável e só neste aparelho. Divergência aparece como aviso para você confirmar — o app não “corrige” seu dado de saúde.</p>
      <div className="grid2">
        <label>Data<input type="date" value={form.date || todayISO()} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
        {field('Peso (kg)', 'weightKg')}{field('Altura nessa medição (cm)', 'heightCm')}
        {field('% gordura', 'bodyFatPct')}{field('Massa muscular (kg)', 'muscleKg')}
        {field('Cintura (cm)', 'waistCm')}{field('Abdômen (cm)', 'abdomenCm')}
        {field('Tórax (cm)', 'chestCm')}{field('Braço (cm)', 'armCm')}
        {field('Coxa (cm)', 'thighCm')}{field('Panturrilha (cm)', 'calfCm')}
      </div>
      <label>Observação<input value={form.note || ''} placeholder="Ex.: balança de casa, manhã em jejum"
        onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
      <div className="row">
        <button className="primary" onClick={saveMeasure}>{editing ? 'Salvar edição' : '➕ Registrar medição'}</button>
        {editing && <button onClick={() => { setEditing(''); setForm({ date: todayISO() }) }}>Cancelar edição</button>}
      </div>
      {measures.slice(0, 12).map((m) => (
        <div key={m.id} className="txrow" style={{ borderTop: '1px solid rgba(128,128,128,.25)', padding: '7px 0' }}>
          <span><b>{fmtDate(m.date)}</b>{m.weightKg ? ` · ${String(m.weightKg).replace('.', ',')} kg` : ''}
            {m.bodyFatPct ? ` · gordura ${String(m.bodyFatPct).replace('.', ',')}%` : ''}
            {m.muscleKg ? ` · músculo ${String(m.muscleKg).replace('.', ',')} kg` : ''}
            {m.waistCm ? ` · cintura ${String(m.waistCm).replace('.', ',')} cm` : ''}
            {m.note ? <><br /><small>{m.note}</small></> : null}</span>
          <span className="row">
            <button onClick={() => editMeasure(m)}>Editar</button>
            <button onClick={() => { const next = measures.filter((x) => x.id !== m.id); setMeasures(next); save(PERSONAL_MEASURES_KEY, next) }}>Excluir</button>
          </span>
        </div>
      ))}
      {!measures.length && <p className="empty">Nenhuma medição ainda. Registre a primeira com os valores dos seus aparelhos/avaliação.</p>}

      <h3 style={{ marginTop: 14 }}>🥗 Nutrição prática (equilíbrio)</h3>
      <p className="hint">Prato base: metade vegetais, 1/4 proteína (frango, ovos, peixe, carne magra, feijão), 1/4 carboidrato (arroz, batata, mandioca). Proteína em todas as refeições protege o músculo enquanto a gordura desce. Cardápio personalizado continua com sua nutricionista{profile.nutritionMonths ? ` (você registrou ${profile.nutritionMonths} mês/meses de acompanhamento)` : ''}.</p>
      <p>🍗 Proteína estimada: <b>{protein.min ? `${protein.min}–${protein.max} g/dia` : 'registre o peso'}</b> · 💧 Água estimada: <b>{weightKg ? `${(waterMl(weightKg) / 1000).toFixed(1).replace('.', ',')} L/dia` : '—'}</b> <small>(estimativas gerais; ajuste com sua nutricionista, calor e treino)</small></p>

      <h3 style={{ marginTop: 14 }}>🦵 Recovery — joelho direito</h3>
      {['Dor hoje anotada (0–10) no Personal Trainer aqui em cima', 'Gelo 15 min se inchou depois do treino (pano entre gelo e pele)', 'Perna elevada um tempo ao chegar em casa', 'Isometria de quadríceps leve, sem dor', 'Dormi bem / protegi o sono', 'Sem impacto hoje (nada de pular/correr)'].map((item) => (
        <label key={item} className="check">
          <input type="checkbox" checked={!!recovery[item]} onChange={(e) => setRecovery({ ...recovery, [item]: e.target.checked })} /> {item}
        </label>
      ))}
      <p className="hint">🚨 Pare e procure médico/fisioterapeuta se tiver dor aguda, inchaço importante, travamento, falseio, febre ou dor que piora dia após dia. Recovery não substitui avaliação.</p>

      <h3 style={{ marginTop: 14 }}>🌙 Treino noturno — regra da meia-noite</h3>
      <div className="grid2">
        <label>Começa às<input type="time" value={nightStart} onChange={(e) => setNightStart(e.target.value || '23:40')} /></label>
        <label>Duração (min)<input inputMode="numeric" value={nightMinutes} onChange={(e) => setNightMinutes(parseInt(e.target.value) || 90)} /></label>
      </div>
      <p>Treino das <b>{night.start}</b> às <b>{night.end}</b>{night.crossesMidnight ? ' (vira o dia 🌙)' : ''}.</p>
      {night.rules.map((r) => <p key={r} className="hint">{r}</p>)}

      <h3 style={{ marginTop: 14 }}>🧮 Calculadoras</h3>
      <label>Nível de atividade
        <select value={activity} onChange={(e) => setActivity(parseFloat(e.target.value) || 1.45)}>
          <option value={1.2}>Sedentário</option><option value={1.375}>Leve (1–3 treinos/semana)</option>
          <option value={1.55}>Moderado (3–5 treinos/semana)</option><option value={1.725}>Intenso (6–7 treinos/semana)</option>
        </select></label>
      <p>🔥 Gasto basal estimado: <b>{energy.bmr ? `${energy.bmr} kcal/dia` : 'preencha perfil + peso + altura'}</b> · Gasto total estimado: <b>{energy.tdee ? `${energy.tdee} kcal/dia` : '—'}</b><br />
        <small>Estimativa educacional (Mifflin-St Jeor). Para emagrecer + ganhar massa, quem define calorias é sua nutricionista.</small></p>
      <div className="grid2">
        <label>Carga levantada (kg)<input inputMode="decimal" value={rmWeight} onChange={(e) => setRmWeight(e.target.value)} placeholder="Ex.: 60" /></label>
        <label>Repetições feitas<input inputMode="numeric" value={rmReps} onChange={(e) => setRmReps(e.target.value)} placeholder="Ex.: 8" /></label>
      </div>
      <p>🏋️ 1RM estimado: <b>{oneRepMax(fnum(rmWeight), parseInt(rmReps) || 0) ? `${String(oneRepMax(fnum(rmWeight), parseInt(rmReps) || 0)).replace('.', ',')} kg` : '—'}</b> <small>(não teste 1RM de verdade sendo iniciante/com joelho lesionado)</small></p>
      {age > 0 && <p>❤️ Zonas de frequência (estimativa 220 − idade): {heartZones(age).map((z) => `${z.pct}% ≈ ${z.bpm} bpm`).join(' · ')}</p>}

      <h3 style={{ marginTop: 14 }}>💊 Suplementos e Mounjaro — só histórico, sem prescrição</h3>
      <p className="hint">Registre o que você <b>já usa ou já tomou</b> (nome, dose que seu médico/nutricionista passou, como se sentiu). O app <b>não prescreve, não indica dose, não manda começar, aumentar ou parar</b> nenhum remédio ou suplemento. Mudança só com seu médico. Efeito colateral forte (vômito persistente, dor abdominal forte, sinais de alergia) = procurar atendimento.</p>
      <div className="grid2">
        <label>Data<input type="date" value={supForm.date} onChange={(e) => setSupForm({ ...supForm, date: e.target.value })} /></label>
        <label>Nome<input value={supForm.name} placeholder="Ex.: creatina, whey, remédio…" onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} /></label>
        <label>Dose registrada por você<input value={supForm.dose} placeholder="Como foi orientado a você" onChange={(e) => setSupForm({ ...supForm, dose: e.target.value })} /></label>
        <label>Como se sentiu / observação<input value={supForm.note} placeholder="Energia, enjoo, apetite…" onChange={(e) => setSupForm({ ...supForm, note: e.target.value })} /></label>
      </div>
      <button className="primary" onClick={saveSupplement}>➕ Registrar no histórico</button>
      {supplements.slice(0, 10).map((s) => (
        <div key={s.id} className="txrow" style={{ borderTop: '1px solid rgba(128,128,128,.25)', padding: '7px 0' }}>
          <span><b>{fmtDate(s.date)} · {s.name}</b>{s.dose ? ` · ${s.dose}` : ''}{s.note ? <><br /><small>{s.note}</small></> : null}</span>
          <button onClick={() => { const next = supplements.filter((x) => x.id !== s.id); setSupplements(next); save(PERSONAL_SUPPLEMENTS_KEY, next) }}>Excluir</button>
        </div>
      ))}

      <h3 style={{ marginTop: 14 }}>🎓 Academy KR — 20 trilhas</h3>
      <div className="music-chips">
        {ACADEMY_TRAILS.map((t, i) => (
          <button key={t.name} className={trail === i ? 'music-chip active' : 'music-chip'} onClick={() => setTrail(i)}>{t.emoji} {i + 1}. {t.name}</button>
        ))}
      </div>
      <p><b>{ACADEMY_TRAILS[trail].emoji} {ACADEMY_TRAILS[trail].name}</b></p>
      {ACADEMY_TRAILS[trail].lessons.map((lesson) => (
        <p key={lesson} className="hint">• {lesson} —{' '}
          <a href={youtubeSearchUrl(`${lesson} musculação iniciante explicação simples`)} target="_blank" rel="noreferrer">▶️ vídeo guiado</a></p>
      ))}
      <p className="hint">🟡 Parcial honesto: roteiro completo das 20 trilhas aqui; aulas longas são vídeos guiados do YouTube, não curso gravado próprio ainda.</p>

      <h3 style={{ marginTop: 14 }}>👻 Gasparzinho Coach</h3>
      <div className="row">
        <input value={question} placeholder="Pergunte: joelho, proteína, sono, peso, suplemento, treino de hoje…"
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') setAnswer(coachAnswer(question)) }} />
        <button className="primary" onClick={() => setAnswer(coachAnswer(question))}>Perguntar</button>
      </div>
      {answer && <p>{answer}</p>}
      <p className="hint">🟡 Parcial honesto: coach por regras/palavras-chave dentro do app, grátis e offline. Conversa livre com IA em tempo real fica pendente.</p>

      <h3 style={{ marginTop: 14 }}>🧭 O que está pronto, parcial ou pendente</h3>
      <div className="status-grid">
        {PERSONAL_MODULES.map((m) => (
          <div key={m.name}><b>{statusEmoji[m.status]} {m.emoji} {m.name}</b><br />
            <small>{m.status === 'implementado' ? 'Implementado' : m.status === 'parcial' ? 'Parcial' : 'Pendente'} — {m.detail}</small></div>
        ))}
      </div>

      <h3 style={{ marginTop: 14 }}>🔐 Privacidade dos dados de saúde</h3>
      <p className="hint">Tudo deste módulo fica no armazenamento local deste aparelho. Não entra no código público e não é enviado para servidor pelo app. Se trocar de celular, exporte seu backup JSON do FinanceKR (dados do app) e anote suas medidas — ou registre de novo.</p>
      <button onClick={() => {
        if (!confirm('Apagar medidas, suplementos e perfil de saúde deste aparelho? Não dá para desfazer.')) return
        setMeasures([]); setSupplements([]); setProfile(emptyProfile)
        ;[PERSONAL_MEASURES_KEY, PERSONAL_SUPPLEMENTS_KEY, PERSONAL_PROFILE_KEY].forEach((k) => { try { localStorage.removeItem(k) } catch { /* ok */ } })
        notify?.('🔐 Dados de saúde apagados deste aparelho.')
      }}>🗑️ Apagar meus dados de saúde deste aparelho</button>
    </div>
  )
}
