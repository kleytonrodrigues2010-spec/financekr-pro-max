import { useRef, useState } from 'react'
import {
  ALTERNATIVAS_BAIXO_IMPACTO, AVALIACAO_PROFISSIONAL, AVISO_JOELHO, EVOLUCAO_KEY, GUIA_INICIANTE, MODOS, REGRA_DOR, SINAIS_ALERTA, dicaExercicio, PERSONAL_KEY, TREINOS, parseEvolucao, planoSemanal, resumoEvolucao,
  rotinaAjustada, todosExercicios, treinoPorId, type Desconforto, type Equipamento, type EvolucaoEntry, type Exercicio,
  type Foco, type ModoTreino, type Nivel, type TreinoObjetivoId,
} from './treinos'
import { todayISO } from './lib'
import PersonalProMax from './PersonalProMax'
import { formatDuration, searchCacheKey, searchYoutube, youtubeEmbedUrl, youtubeSearchUrl, type YoutubeResult } from './videolite'

// 🏋️ Treinos com vídeo — emagrecimento, ganho de massa e fortalecimento do
// joelho acidentado. Tocar em "▶️ Ver vídeo" busca no YouTube (mesma busca
// interna do app) e toca embutido aqui, sem sair do FinanceKR. Se a busca
// interna falhar, sobra o botão para abrir a busca oficial do YouTube.

export default function Treinos({ notify }: { notify?: (m: string) => void }) {
  const [objetivo, setObjetivo] = useState<TreinoObjetivoId>('emagrecimento')
  const [aberto, setAberto] = useState<string | null>(null)
  const [resultados, setResultados] = useState<Record<string, YoutubeResult[]>>({})
  const [buscando, setBuscando] = useState<string | null>(null)
  const [erro, setErro] = useState<Record<string, boolean>>({})
  const [tocando, setTocando] = useState<Record<string, string>>({})
  const seq = useRef(0)

  const treino = treinoPorId(objetivo)

  // 🤖 Personal Trainer KR: plano semanal pelas respostas + evolução salva
  const [diasSemana, setDiasSemana] = useState(5)
  const [minutos, setMinutos] = useState(90)
  const [equipamento, setEquipamento] = useState<Equipamento>('academia')
  const [dor, setDor] = useState(4)
  const [planoAberto, setPlanoAberto] = useState(false)
  const [modo, setModo] = useState<ModoTreino>('academia')
  const [nivel, setNivel] = useState<Nivel>('iniciante')
  const [desconforto, setDesconforto] = useState<Desconforto>('moderado')
  const [foco, setFoco] = useState<Foco>('equilibrio')
  const rotina = rotinaAjustada({ diasSemana, minutos, nivel, desconforto, foco, modo })
  const plano = planoSemanal({ objetivo, diasSemana, minutos, equipamento, dorJoelho: dor })
  const [evolucao, setEvolucao] = useState<EvolucaoEntry[]>(() => {
    try { return parseEvolucao(JSON.parse(localStorage.getItem(EVOLUCAO_KEY) || '[]')) } catch { return [] }
  })
  const [peso, setPeso] = useState('')
  const resumo = resumoEvolucao(evolucao, todayISO())
  const registrarHoje = () => {
    const hoje = todayISO()
    const entry: EvolucaoEntry = {
      data: hoje, objetivo, feito: true,
      pesoKg: parseFloat(peso.replace(',', '.')) || 0, dorJoelho: dor, nota: '',
    }
    const next = parseEvolucao([entry, ...evolucao.filter((e) => e.data !== hoje)])
    setEvolucao(next)
    try {
      localStorage.setItem(EVOLUCAO_KEY, JSON.stringify(next))
      localStorage.setItem(PERSONAL_KEY, JSON.stringify({ objetivo, diasSemana, minutos, equipamento, dorJoelho: dor }))
    } catch { /* aparelho cheio */ }
    notify?.('🏋️ Treino de hoje registrado na sua evolução!')
  }

  const verVideo = async (ex: Exercicio) => {
    if (aberto === ex.id) { setAberto(null); return }
    setAberto(ex.id)
    if (resultados[ex.id]?.length) return
    // reserva tocável guardada no aparelho (mesma chave da busca de música)
    try {
      const cached = JSON.parse(localStorage.getItem(searchCacheKey(ex.buscaVideo)) || '[]') as YoutubeResult[]
      if (Array.isArray(cached) && cached.length) setResultados((r) => ({ ...r, [ex.id]: cached }))
    } catch { /* sem reserva */ }
    const meu = ++seq.current
    setBuscando(ex.id)
    try {
      const found = await searchYoutube(ex.buscaVideo)
      if (seq.current !== meu) return
      if (found.length) {
        setResultados((r) => ({ ...r, [ex.id]: found.slice(0, 6) }))
        setErro((e) => ({ ...e, [ex.id]: false }))
        try { localStorage.setItem(searchCacheKey(ex.buscaVideo), JSON.stringify(found.slice(0, 6))) } catch { /* aparelho cheio */ }
      } else if (!resultados[ex.id]?.length) {
        setErro((e) => ({ ...e, [ex.id]: true }))
      }
    } catch {
      if (seq.current === meu && !resultados[ex.id]?.length) setErro((e) => ({ ...e, [ex.id]: true }))
    } finally {
      if (seq.current === meu) setBuscando(null)
    }
  }

  return (
    <div className="card">
      <h3>🏋️ Treinos com vídeo — como fazer cada exercício</h3>
      <p className="hint">Escolha o objetivo, toque no exercício e assista ao vídeo aqui dentro do app, com o passo a passo do lado.</p>
      <div style={{ border: '1.5px solid rgba(0,255,157,.45)', borderRadius: 12, padding: '8px 12px', margin: '8px 0' }}>
        <p style={{ margin: '0 0 4px' }}><b>🌱 Começando do zero? Leia isto primeiro</b></p>
        {GUIA_INICIANTE.map((g) => <p key={g} className="hint" style={{ margin: '2px 0' }}>{g}</p>)}
      </div>
      <div className="music-chips" role="tablist" aria-label="Objetivo do treino">
        {TREINOS.map((t) => (
          <button key={t.id} role="tab" aria-selected={objetivo === t.id}
            className={objetivo === t.id ? 'music-chip active' : 'music-chip'}
            onClick={() => { setObjetivo(t.id); setAberto(null) }}>
            {t.emoji} {t.nome}
          </button>
        ))}
      </div>
      <p><b>{treino.emoji} {treino.nome}</b> — {treino.resumo}</p>
      <p className="hint">📅 Frequência sugerida: {treino.frequencia}. Aquecimento de 5 min antes (caminhada leve) e água durante.</p>
      {objetivo === 'joelho' && <p className="hint">{AVISO_JOELHO}</p>}

      {treino.exercicios.map((ex) => {
        const lista = resultados[ex.id] || []
        const videoId = tocando[ex.id] || ''
        return (
          <div key={ex.id} style={{ borderTop: '1px solid rgba(128,128,128,.25)', padding: '10px 0' }}>
            <p style={{ margin: '0 0 4px' }}><b>{ex.emoji} {ex.nome}</b></p>
            <p className="hint" style={{ margin: '0 0 6px' }}>🔁 {ex.dose}{ex.cuidadoJoelho ? ' · ⚠️ cuidado com o joelho: sem dor forte' : ''}</p>
            <ol style={{ margin: '0 0 8px', paddingLeft: 20 }}>
              {ex.passos.map((p) => <li key={p}>{p}</li>)}
            </ol>
            <p className="hint" style={{ margin: '0 0 2px' }}>🌱 <b>Dica de iniciante:</b> {dicaExercicio(ex.id).dica}</p>
            <p className="hint" style={{ margin: '0 0 8px' }}>🚫 <b>Erro comum:</b> {dicaExercicio(ex.id).erro}</p>
            <div className="row">
              <button className="primary" onClick={() => void verVideo(ex)}>
                {aberto === ex.id ? '➖ Fechar vídeo' : '▶️ Assistir passo a passo (vídeo)'}
              </button>
              <a href={youtubeSearchUrl(ex.buscaVideo)} target="_blank" rel="noreferrer">
                <button type="button">Abrir no YouTube</button>
              </a>
            </div>
            {aberto === ex.id && (
              <div style={{ marginTop: 10 }}>
                {buscando === ex.id && !lista.length && <p className="hint">🔍 Buscando vídeos de “{ex.nome}”… pode levar alguns segundos.</p>}
                {erro[ex.id] && !lista.length && (
                  <p className="hint">A busca interna não respondeu agora. Toque em <b>Abrir no YouTube</b> aqui em cima para ver os vídeos de {ex.nome}, ou tente de novo em instantes.</p>
                )}
                {videoId && (
                  <iframe title={`Vídeo: ${ex.nome}`} src={youtubeEmbedUrl(videoId, true)}
                    style={{ width: '100%', aspectRatio: '16 / 9', border: 0, borderRadius: 12 }}
                    allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
                )}
                {lista.map((v) => (
                  <p key={v.videoId} style={{ margin: '8px 0' }}>
                    <button className={videoId === v.videoId ? 'music-chip active' : 'music-chip'}
                      style={{ textAlign: 'left', width: '100%' }}
                      onClick={() => { setTocando((t) => ({ ...t, [ex.id]: v.videoId })); notify?.(`▶️ ${v.title}`) }}>
                      ▶️ {v.title}{v.author ? ` · ${v.author}` : ''}{v.lengthSeconds ? ` · ${formatDuration(v.lengthSeconds)}` : ''}
                    </button>
                  </p>
                ))}
                {!!lista.length && !videoId && <p className="hint">Toque num vídeo acima para assistir aqui dentro. 👆</p>}
              </div>
            )}
          </div>
        )
      })}
      <div style={{ borderTop: '2px solid rgba(128,128,128,.35)', marginTop: 14, paddingTop: 12 }}>
        <h3>🤖 Personal Trainer KR — plano da semana grátis</h3>
        <p className="hint">Responda rapidinho e eu monto seu plano de {treino.nome.toLowerCase()} ajustado ao seu tempo, equipamento e dor no joelho. Sem custo, aqui dentro do app.</p>
        <div className="row">
          <label>Dias por semana
            <select value={diasSemana} onChange={(e) => setDiasSemana(parseInt(e.target.value) || 3)}>
              {[2, 3, 4, 5, 6].map((d) => <option key={d} value={d}>{d}x</option>)}
            </select></label>
          <label>Tempo por treino
            <select value={minutos} onChange={(e) => setMinutos(parseInt(e.target.value) || 40)}>
              <option value={20}>20 min (corrido)</option>
              <option value={40}>40 min</option>
              <option value={60}>60 min</option>
              <option value={90}>1h30 (seu treino)</option>
            </select></label>
          <label>Equipamento
            <select value={equipamento} onChange={(e) => setEquipamento(e.target.value as Equipamento)}>
              <option value="academia">🏋️ Academia</option>
              <option value="casa">🏠 Casa, sem equipamento</option>
              <option value="elastico">🎗️ Casa com elástico/garrafas</option>
            </select></label>
        </div>
        <label>Dor no joelho hoje: <b>{dor}/10</b> {dor >= 7 ? '🚨 alta' : dor >= 4 ? '⚠️ moderada' : '✅ leve/sem dor'}
          <input type="range" min={0} max={10} step={1} value={dor} onChange={(e) => setDor(parseInt(e.target.value) || 0)} style={{ width: '100%' }} />
        </label>
        <div className="row">
          <button className="primary" onClick={() => setPlanoAberto(!planoAberto)}>
            {planoAberto ? '➖ Esconder meu plano' : '🤖 Montar meu plano da semana'}
          </button>
        </div>
        {planoAberto && (
          <div>
            <p><b>Seu plano:</b> {diasSemana}x por semana · ~{minutos} min · intensidade {plano.intensidade}</p>
            {plano.avisos.map((a) => <p key={a} className="hint">{a}</p>)}
            {plano.dias.map((d) => (
              <div key={d.dia + d.foco} style={{ borderTop: '1px solid rgba(128,128,128,.25)', padding: '8px 0' }}>
                <p style={{ margin: '0 0 4px' }}><b>{d.dia} — {d.foco}</b></p>
                <ol style={{ margin: '0 0 4px', paddingLeft: 20 }}>
                  {d.exercicios.map((ex) => <li key={ex.id}>{ex.emoji} {ex.nome} <small>· {ex.dose}</small></li>)}
                </ol>
                <p className="hint" style={{ margin: 0 }}>{d.observacao} Vídeo de cada exercício: na lista aqui em cima, botão ▶️.</p>
              </div>
            ))}
          </div>
        )}
        <h3 style={{ marginTop: 14 }}>📅 Minha rotina da semana — 5 dias</h3>
        <p className="hint">Modo do treino e ajustes rápidos. A rotina já vem adaptada ao joelho acidentado, sem impacto e sem dor aguda.</p>
        <div className="music-chips" role="tablist" aria-label="Modo de treino">
          {MODOS.map((m) => (
            <button key={m.id} role="tab" aria-selected={modo === m.id} title={m.desc}
              className={modo === m.id ? 'music-chip active' : 'music-chip'} onClick={() => setModo(m.id)}>
              {m.emoji} {m.nome}
            </button>
          ))}
        </div>
        <div className="row">
          <label>Seu nível
            <select value={nivel} onChange={(e) => setNivel(e.target.value as Nivel)}>
              <option value="iniciante">🌱 Iniciante</option>
              <option value="intermediario">💪 Intermediário</option>
              <option value="avancado">🔥 Avançado</option>
            </select></label>
          <label>Desconforto no joelho
            <select value={desconforto} onChange={(e) => setDesconforto(e.target.value as Desconforto)}>
              <option value="nenhum">✅ Nenhum</option>
              <option value="leve">🦵 Leve</option>
              <option value="moderado">⚠️ Moderado</option>
              <option value="agudo">🚨 Agudo (dor forte)</option>
            </select></label>
          <label>Foco principal
            <select value={foco} onChange={(e) => setFoco(e.target.value as Foco)}>
              <option value="equilibrio">⚖️ Equilibrar: emagrecer + ganhar massa</option>
              <option value="emagrecimento">🔥 Emagrecer</option>
              <option value="massa">💪 Ganhar massa</option>
              <option value="joelho">🦵 Fortalecer o joelho</option>
              <option value="forca">🏋️ Força</option>
            </select></label>
        </div>
        {rotina.avisos.map((a) => <p key={a} className="hint">{a}</p>)}
        {rotina.dias.map((d) => (
          <div key={d.dia} style={{ borderTop: '1px solid rgba(128,128,128,.25)', padding: '8px 0' }}>
            <p style={{ margin: '0 0 4px' }}><b>{d.dia} — {d.titulo}</b></p>
            <p className="hint" style={{ margin: '0 0 4px' }}>{d.foco}</p>
            <ol style={{ margin: '0 0 4px', paddingLeft: 20 }}>
              {d.exercicios.map((ex) => <li key={ex.id}>{ex.emoji} {ex.nome} <small>· {ex.dose}</small></li>)}
            </ol>
            <p className="hint" style={{ margin: 0 }}>{d.observacao} Sábado e domingo: descanso ou caminhada leve. Vídeos: lista aqui em cima, botão ▶️.</p>
          </div>
        ))}
        <div style={{ border: '1.5px solid rgba(255,170,0,.55)', borderRadius: 12, padding: '8px 12px', margin: '12px 0' }}>
          <p style={{ margin: '0 0 4px' }}><b>🦵 Plano sem dor — joelho que limita a carga</b></p>
          {REGRA_DOR.map((r) => <p key={r} className="hint" style={{ margin: '2px 0' }}>{r}</p>)}
          <p style={{ margin: '8px 0 4px' }}><b>🔁 Alternativas de baixo impacto (doeu? troca):</b></p>
          {ALTERNATIVAS_BAIXO_IMPACTO.map((a) => (
            <p key={a.de} className="hint" style={{ margin: '2px 0' }}>
              Se <b>{todosExercicios().find((e) => e.id === a.de)?.nome || a.de}</b> doer → faça <b>{todosExercicios().find((e) => e.id === a.para)?.nome || a.para}</b> ({a.motivo.toLowerCase()}).
            </p>
          ))}
          <p style={{ margin: '8px 0 4px' }}><b>🚨 Pare e procure avaliação se tiver:</b></p>
          {SINAIS_ALERTA.map((sinal) => <p key={sinal} className="hint" style={{ margin: '2px 0' }}>• {sinal}</p>)}
          <p className="hint" style={{ margin: '6px 0 0' }}>{AVALIACAO_PROFISSIONAL}</p>
        </div>
        <h3 style={{ marginTop: 14 }}>📈 Minha evolução</h3>
        <p>Treinos feitos: <b>{resumo.totalFeitos}</b> · últimos 7 dias: <b>{resumo.ultimos7}</b>
          {resumo.pesoAtual ? <> · peso: <b>{resumo.pesoAtual} kg</b> ({resumo.variacaoPeso > 0 ? '+' : ''}{resumo.variacaoPeso} kg desde o início)</> : ''}
          {' '}· dor média do joelho: <b>{resumo.dorMedia}/10</b></p>
        <div className="row">
          <label>Seu peso hoje (kg, opcional)
            <input inputMode="decimal" value={peso} onChange={(e) => setPeso(e.target.value)} placeholder="Ex.: 82,5" /></label>
          <button className="primary" onClick={registrarHoje}>✅ Fiz o treino de hoje</button>
        </div>
        {evolucao.slice(0, 5).map((e) => (
          <p key={e.data} className="hint" style={{ margin: '2px 0' }}>
            {e.feito ? '✅' : '○'} {e.data.split('-').reverse().join('/')} · {treinoPorId(e.objetivo).nome}
            {e.pesoKg ? ` · ${e.pesoKg} kg` : ''} · dor no joelho {e.dorJoelho}/10
          </p>
        ))}
        {!evolucao.length && <p className="hint">Nenhum treino registrado ainda — faça o primeiro e toque em “Fiz o treino de hoje”. 💪</p>}
      </div>
      <PersonalProMax notify={notify} />
      <p className="hint">💡 Emagrecimento também depende de comida e sono; ganho de massa, de proteína e descanso. Dor forte, inchaço ou travamento no joelho = parar e procurar médico/fisioterapeuta.</p>
    </div>
  )
}
