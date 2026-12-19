import { useEffect, useState } from 'react'
import { todayISO, uid } from './lib'
import { HABITS, PRIORIDADES_2027, dayProgress, dueNow, fraseDoDia, prioridadesProgress, tasksForDay, type MeuDiaState } from './meudia'
import { fmtDate, holidayReminders, nextHolidays, weekdayName } from './taskline'

export default function MeuDia({ state, setState, notify }: { state: MeuDiaState; setState: (s: MeuDiaState) => void; notify: (m: string) => void }) {
  const today = todayISO()
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('')
  const [date, setDate] = useState(today)
  const tasks = tasksForDay(state, today)
  const progress = dayProgress(state, today)
  const habitsDone = state.habits[today] || []
  const water = state.water[today] || 0
  const pending = tasks.filter((t) => !t.done)
  const prio = prioridadesProgress(state)
  const togglePrio = (id: string) => setState({ ...state, prioridades: state.prioridades.includes(id) ? state.prioridades.filter((x) => x !== id) : [...state.prioridades, id] })

  // Lembrete dentro do app: ao abrir/voltar, avisa tarefas vencidas do dia.
  useEffect(() => {
    const due = dueNow(state.tasks)
    if (due.length) notify(`🔔 Lembrete: ${due.map((t) => t.title).join(' · ')}`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const add = (t = title) => {
    const clean = t.trim()
    if (!clean) { notify('Escreva a tarefa primeiro 🙂'); return }
    setState({ ...state, tasks: [...state.tasks, { id: uid(), title: clean, date: date || today, time: time || undefined, done: false, createdAt: new Date().toISOString() }] })
    setTitle(''); setTime('')
    notify(`✅ Tarefa anotada para ${date === today ? 'hoje' : date}${time ? ` às ${time}` : ''}: ${clean}`)
  }
  const toggleTask = (id: string) => setState({ ...state, tasks: state.tasks.map((t) => t.id === id ? { ...t, done: !t.done } : t) })
  const removeTask = (id: string) => setState({ ...state, tasks: state.tasks.filter((t) => t.id !== id) })
  const toggleHabit = (id: string) => {
    const cur = state.habits[today] || []
    setState({ ...state, habits: { ...state.habits, [today]: cur.includes(id) ? cur.filter((h) => h !== id) : [...cur, id] } })
  }
  const setWater = (n: number) => setState({ ...state, water: { ...state.water, [today]: Math.max(0, Math.min(20, n)) } })
  const enableNotify = async () => {
    try {
      if (!('Notification' in window)) { notify('Este aparelho não libera notificação do app; o lembrete aparece ao abrir o app.'); return }
      const perm = await Notification.requestPermission()
      notify(perm === 'granted' ? '🔔 Notificações ligadas! Com o app aberto/fechado recente, eu aviso.' : 'Sem permissão, o lembrete aparece ao abrir o app.')
    } catch { notify('Não consegui ligar a notificação; o lembrete aparece ao abrir o app.') }
  }

  return (
    <section className="meudia">
      <div className="card meudia-hero">
        <small>CONSTRUINDO UM NOVO EU · um passo de cada vez</small>
        <h2>☀️ Meu Dia</h2>
        <p>“{fraseDoDia()}”</p>
        <div className="bar"><span style={{ width: `${progress.pct}%` }} /></div>
        <p><b>{progress.done}/{progress.total}</b> feito hoje ({progress.pct}%){pending.length ? ` · faltam ${pending.length} tarefa(s)` : ' · nenhuma tarefa pendente 🎉'}</p>
      </div>

      {/* 📆 Feriados com lembrete (ideia TaskLine 1) — detalhe em 📆 Feriados + Revisar */}
      <div className="card">
        <h3>🗓️ Próximo feriado</h3>
        {holidayReminders(today).map((r) => <p key={r.id}>{r.icon} <b>{r.title}</b><br /><small>{r.detail}</small></p>)}
        {nextHolidays(today, 3).map((h) => (
          <p key={h.date} className="txrow"><span><b>{h.name}</b>{h.official ? '' : ' *'}<br />
            <small>{weekdayName(h.date)} · {fmtDate(h.date)}</small></span>
            <b>{h.inDays === 0 ? 'HOJE 🎉' : h.inDays === 1 ? 'amanhã' : `em ${h.inDays} dias`}</b></p>
        ))}
        <p className="hint">* Ponto facultativo — confirmar na empresa. Diária de feriado e todos os
          feriados ficam em 📆 Feriados + Revisar (tela inicial).</p>
      </div>

      <div className="card">
        <h3>📝 O que eu tenho que fazer hoje?</h3>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: mandar 2 carros para o mecânico na empresa" onKeyDown={(e) => { if (e.key === 'Enter') add() }} />
        <div className="grid2 meudia-when">
          <label>Dia<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <label>Hora do lembrete<input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
        </div>
        <div className="row">
          <button className="primary" onClick={() => add()}>➕ Anotar tarefa</button>
          <button onClick={() => add('🚗 Mandar 2 carros para o mecânico na empresa')}>🚗 Exemplo: carros no mecânico</button>
          <button onClick={enableNotify}>🔔 Ligar lembrete</button>
        </div>
        <p className="hint">Anotou, não esquece: a tarefa fica aqui com dia e hora. Resolveu? Toque em concluir. O lembrete aparece ao abrir o app (e por notificação se você liberar).</p>
      </div>

      <div className="card">
        <h3>✅ Tarefas de hoje ({tasks.filter((t) => t.done).length}/{tasks.length})</h3>
        {tasks.length === 0 ? <p className="empty">Nenhuma tarefa hoje. Anota a primeira aqui em cima 👆</p> : tasks.map((t) => (
          <div key={t.id} className={`meudia-task${t.done ? ' done' : ''}`}>
            <button className="meudia-check" onClick={() => toggleTask(t.id)} aria-label={t.done ? 'Reabrir tarefa' : 'Concluir tarefa'}>{t.done ? '✅' : '⬜'}</button>
            <div><strong>{t.title}</strong>{t.time && <small>🔔 hoje às {t.time}</small>}</div>
            <button onClick={() => toggleTask(t.id)}>{t.done ? 'Reabrir' : 'Concluir'}</button>
            <button onClick={() => removeTask(t.id)} aria-label="Apagar tarefa">🗑️</button>
          </div>
        ))}
      </div>

      <div className="card">
        <h3>🌱 Metas do dia</h3>
        <div className="meudia-habits">
          {HABITS.map(([id, icon, label]) => (
            <button key={id} className={habitsDone.includes(id) ? 'meudia-habit active' : 'meudia-habit'} onClick={() => toggleHabit(id)}>
              <span>{icon}</span><small>{label}</small><b>{habitsDone.includes(id) ? '✅ feito' : 'tocar p/ fazer'}</b>
            </button>
          ))}
        </div>
        <div className="row meudia-water">
          <span>💧 Água do dia: <b>{water} copo(s)</b> {water >= 8 ? '🎉 meta batida!' : `· faltam ${8 - water} p/ 8`}</span>
          <button onClick={() => setWater(water - 1)}>−</button>
          <button className="primary" onClick={() => setWater(water + 1)}>+ 1 copo</button>
        </div>
        <p className="hint">🎯 Metas para 2027 continuam na aba Metas (caixinhas). Aqui é o dia a dia: meditar, foco, semente de luz e água.</p>
      </div>

      <div className="card prioridades-2027">
        <h3>📓 Prioridades 2027 — sem desculpa 🔥</h3>
        <div className="bar"><span style={{ width: `${prio.pct}%` }} /></div>
        <p><b>{prio.done}/{prio.total} concluídas ({prio.pct}%)</b>{prio.pct === 100 ? ' · 2027 dominado! 👑' : ' · um passo de cada vez, sem desculpa'}</p>
        {PRIORIDADES_2027.map((p) => {
          const done = state.prioridades.includes(p.id)
          return (
            <div key={p.id} className={`meudia-task prioridade${done ? ' done' : ''}${p.destaque ? ' destaque' : ''}`}>
              <button className="meudia-check" onClick={() => togglePrio(p.id)} aria-label={done ? 'Reabrir prioridade' : 'Concluir prioridade'}>{done ? '✅' : p.icon}</button>
              <div><strong>{p.title}{p.destaque ? ' ⭐ destaque' : ''}</strong><small>{p.detail}</small></div>
              <button className={done ? '' : 'primary'} onClick={() => togglePrio(p.id)}>{done ? 'Reabrir' : 'Concluir'}</button>
            </div>
          )
        })}
      </div>
    </section>
  )
}
