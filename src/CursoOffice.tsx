import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CHAVE_PROGRESSO_OFFICE, CURSO_OFFICE, MODULOS_OFFICE, NOME_EBOOK_OFFICE,
  alternarAulaOffice, ebookOffice, minutosCursoOffice, notaModuloOffice,
  parseProgressoOffice, pedacosParaFala, responderExercicioOffice,
  resumoProgressoOffice, roteiroAudioAulaOffice, roteiroAudiobookModuloOffice,
  type AulaOffice, type ModuloOffice, type ProgressoOffice,
} from './cursoOffice'

/**
 * Curso gratuito completo de Office (Word, Excel, PowerPoint, Outlook,
 * OneDrive). Autossuficiente: progresso salvo só neste aparelho
 * (localStorage), áudio/audiobook pela voz do aparelho (speechSynthesis),
 * ebook em texto gerado e baixado no navegador, vídeos por busca gratuita
 * no YouTube + material oficial da Microsoft. Não emite certificado oficial.
 */
export default function CursoOffice({ notify }: { notify?: (m: string) => void }) {
  const avisar = notify ?? (() => {})
  const [progresso, setProgresso] = useState<ProgressoOffice>(() => {
    try { return parseProgressoOffice(window.localStorage.getItem(CHAVE_PROGRESSO_OFFICE)) }
    catch { return parseProgressoOffice(null) }
  })
  const [moduloAberto, setModuloAberto] = useState<string | null>(MODULOS_OFFICE[0].id)
  const [busca, setBusca] = useState('')
  const [falando, setFalando] = useState<string | null>(null)
  const [pausado, setPausado] = useState(false)
  const [velocidade, setVelocidade] = useState(0.95)
  const falandoRef = useRef<string | null>(null)

  useEffect(() => {
    try { window.localStorage.setItem(CHAVE_PROGRESSO_OFFICE, JSON.stringify(progresso)) } catch { /* sem espaço/permissão: segue sem salvar */ }
  }, [progresso])

  const pararAudio = () => {
    falandoRef.current = null
    setFalando(null)
    setPausado(false)
    try { window.speechSynthesis?.cancel() } catch { /* aparelho sem voz */ }
  }

  useEffect(() => () => { try { window.speechSynthesis?.cancel() } catch { /* idem */ } }, [])

  const ouvir = (id: string, texto: string, rotulo: string) => {
    if (falando === id && !pausado) {
      try { window.speechSynthesis.pause() } catch { /* idem */ }
      setPausado(true)
      return
    }
    if (falando === id && pausado) {
      try { window.speechSynthesis.resume() } catch { /* idem */ }
      setPausado(false)
      return
    }
    if (!('speechSynthesis' in window)) {
      avisar('Este aparelho não tem voz de leitura. Baixe o ebook para ler o mesmo conteúdo.')
      return
    }
    pararAudio()
    falandoRef.current = id
    setFalando(id)
    const pedacos = pedacosParaFala(texto)
    pedacos.forEach((pedaco, i) => {
      const u = new SpeechSynthesisUtterance(pedaco)
      u.lang = 'pt-BR'
      u.rate = velocidade
      if (i === pedacos.length - 1) {
        u.onend = () => { if (falandoRef.current === id) { falandoRef.current = null; setFalando(null); setPausado(false) } }
      }
      window.speechSynthesis.speak(u)
    })
    avisar(`🎧 Ouvindo ${rotulo} pela voz do aparelho.`)
  }

  const baixarEbook = (formato: 'md' | 'txt') => {
    const blob = new Blob([ebookOffice()], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = formato === 'md' ? NOME_EBOOK_OFFICE : NOME_EBOOK_OFFICE.replace(/\.md$/, '.txt')
    a.click()
    URL.revokeObjectURL(url)
    avisar('📚 Ebook do curso Office baixado! Abra no celular ou compartilhe.')
  }

  const resumo = resumoProgressoOffice(progresso)
  const termo = busca.trim().toLowerCase()
  const modulosVisiveis = useMemo(() => {
    if (!termo) return MODULOS_OFFICE
    return MODULOS_OFFICE.filter((m) =>
      `${m.nome} ${m.app} ${m.resumo}`.toLowerCase().includes(termo)
      || m.aulas.some((a) => `${a.titulo} ${a.texto}`.toLowerCase().includes(termo)))
  }, [termo])

  const zerarProgresso = () => {
    if (!window.confirm('Zerar seu progresso do curso Office neste aparelho? As aulas e respostas marcadas serão apagadas.')) return
    pararAudio()
    setProgresso({ aulasFeitas: [], respostas: {} })
    avisar('Progresso do curso Office zerado neste aparelho.')
  }

  return (
    <section aria-label="Curso gratuito completo de Office">
      <div className="card hero">
        <small>🎓 KR Academy · curso gratuito completo</small>
        <h2>{CURSO_OFFICE.emoji} {CURSO_OFFICE.nome}</h2>
        <p>{CURSO_OFFICE.resumo}</p>
        <p className="hint">
          {CURSO_OFFICE.duracao} · {resumo.aulasTotal} aulas · {resumo.exerciciosTotal} exercícios ·
          cerca de {Math.round(minutosCursoOffice() / 60)}h de estudo no total, no seu ritmo.
          Progresso salvo só neste aparelho.
        </p>
        <div className="bar" role="progressbar" aria-valuenow={resumo.pctAulas} aria-valuemin={0} aria-valuemax={100}
          aria-label={`Progresso do curso: ${resumo.pctAulas}% das aulas concluídas`}>
          <span style={{ width: `${resumo.pctAulas}%` }} />
        </div>
        <p>
          <b>{resumo.aulasFeitas}/{resumo.aulasTotal} aulas</b> ({resumo.pctAulas}%) ·
          exercícios: <b>{resumo.acertos} acerto(s)</b> em {resumo.respondidos}/{resumo.exerciciosTotal} respondidos
        </p>
        {resumo.concluido && (
          <p>🏆 Você concluiu todas as aulas e exercícios! Monte seu portfólio (Módulo 6) e continue praticando com seus arquivos reais.</p>
        )}
        <p className="hint">⚠️ {CURSO_OFFICE.avisoCertificado}</p>
        <div className="row">
          <button type="button" className="primary" onClick={() => baixarEbook('md')}>📚 Baixar ebook completo (.md)</button>
          <button type="button" onClick={() => baixarEbook('txt')}>📄 Ebook em texto (.txt)</button>
          {falando && <button type="button" onClick={pararAudio}>⏹️ Parar áudio</button>}
        </div>
        <div className="row">
          <label>Velocidade da voz{' '}
            <select value={velocidade} onChange={(e) => setVelocidade(Number(e.target.value))} aria-label="Velocidade da voz de leitura">
              <option value={0.8}>Devagar</option>
              <option value={0.95}>Normal</option>
              <option value={1.15}>Rápida</option>
            </select>
          </label>
          <label>Buscar no curso{' '}
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: PROCV, currículo, anexo" aria-label="Buscar módulo ou aula do curso Office" />
          </label>
        </div>
        <p className="hint">Vídeo de cada aula: busca gratuita no YouTube. Cada módulo também tem o link do material oficial gratuito da Microsoft.</p>
      </div>

      {modulosVisiveis.length === 0 && <div className="card"><p className="empty">Nada encontrado para “{busca}”. Tente outra palavra, como Excel, e-mail ou nuvem.</p></div>}

      {modulosVisiveis.map((modulo) => (
        <ModuloCard
          key={modulo.id}
          modulo={modulo}
          progresso={progresso}
          aberto={termo !== '' || moduloAberto === modulo.id}
          onAlternar={() => setModuloAberto(moduloAberto === modulo.id ? null : modulo.id)}
          falando={falando}
          pausado={pausado}
          ouvir={ouvir}
          pararAudio={pararAudio}
          onAula={(aulaId) => setProgresso((p) => alternarAulaOffice(p, aulaId))}
          onResponder={(exercicioId, opcao) => setProgresso((p) => responderExercicioOffice(p, exercicioId, opcao))}
        />
      ))}

      <div className="card">
        <h3>🔁 Recomeçar do zero</h3>
        <p className="hint">Apaga aulas concluídas e respostas dos exercícios salvos neste aparelho. O ebook baixado não é afetado.</p>
        <button type="button" onClick={zerarProgresso}>Zerar meu progresso</button>
      </div>
    </section>
  )
}

function ModuloCard({ modulo, progresso, aberto, onAlternar, falando, pausado, ouvir, pararAudio, onAula, onResponder }: {
  modulo: ModuloOffice
  progresso: ProgressoOffice
  aberto: boolean
  onAlternar: () => void
  falando: string | null
  pausado: boolean
  ouvir: (id: string, texto: string, rotulo: string) => void
  pararAudio: () => void
  onAula: (aulaId: string) => void
  onResponder: (exercicioId: string, opcao: number) => void
}) {
  const feitas = modulo.aulas.filter((a) => progresso.aulasFeitas.includes(a.id)).length
  const nota = notaModuloOffice(modulo, progresso)
  const pct = Math.round((feitas / modulo.aulas.length) * 100)
  const idAudiobook = `audiobook-${modulo.id}`
  return (
    <div className="card curso-completo">
      <button type="button" className="course-head" onClick={onAlternar} aria-expanded={aberto}>
        <strong>{modulo.emoji} {modulo.nome}</strong>
        <span>{feitas}/{modulo.aulas.length} aulas · {pct}% {aberto ? '▲' : '▼'}</span>
      </button>
      <div className="bar small"><span style={{ width: `${pct}%` }} /></div>
      <p className="hint">{modulo.resumo}<br /><b>Objetivo:</b> {modulo.objetivo}</p>
      {aberto && (
        <>
          <div className="row">
            <button type="button" onClick={() => ouvir(idAudiobook, roteiroAudiobookModuloOffice(modulo), `o audiobook de ${modulo.app}`)}>
              {falando === idAudiobook ? (pausado ? '▶️ Continuar audiobook' : '⏸️ Pausar audiobook') : '🎧 Ouvir audiobook do módulo'}
            </button>
            {falando === idAudiobook && <button type="button" onClick={pararAudio}>⏹️ Parar</button>}
            <a className="linkbtn" href={modulo.oficial.url} target="_blank" rel="noreferrer">{modulo.oficial.rotulo}</a>
          </div>

          {modulo.aulas.map((aula, i) => (
            <AulaCard
              key={aula.id}
              modulo={modulo}
              aula={aula}
              numero={i + 1}
              feita={progresso.aulasFeitas.includes(aula.id)}
              falando={falando}
              pausado={pausado}
              ouvir={ouvir}
              pararAudio={pararAudio}
              onAula={onAula}
            />
          ))}

          <div className="curso-modulo">
            <h4>✍️ Exercícios de fixação — {modulo.app}</h4>
            <p className="hint">
              Responda e veja a explicação na hora. Nota do módulo: <b>{nota.acertos}/{nota.total} acertos</b>
              {nota.respondidos < nota.total ? ` · faltam ${nota.total - nota.respondidos} responder` : ' · tudo respondido ✅'}
            </p>
            {modulo.exercicios.map((exercicio, i) => {
              const escolhida = progresso.respostas[exercicio.id]
              return (
                <fieldset key={exercicio.id} className="curso-aula">
                  <legend><strong>{i + 1}. {exercicio.pergunta}</strong></legend>
                  {exercicio.opcoes.map((opcao, j) => (
                    <label key={opcao} className="check">
                      <input
                        type="radio"
                        name={exercicio.id}
                        checked={escolhida === j}
                        onChange={() => onResponder(exercicio.id, j)}
                      />{' '}
                      {'ABC'[j]}) {opcao}
                      {escolhida === j && (j === exercicio.correta ? ' ✅' : ' ❌')}
                    </label>
                  ))}
                  {escolhida !== undefined && (
                    <p className="hint">
                      {escolhida === exercicio.correta ? '✅ Acertou! ' : `❌ Não foi dessa vez. Resposta certa: ${'ABC'[exercicio.correta]}. `}
                      {exercicio.explicacao}
                    </p>
                  )}
                </fieldset>
              )
            })}
            <p><b>🛠️ Projeto do módulo:</b> {modulo.projeto}</p>
          </div>
        </>
      )}
    </div>
  )
}

function AulaCard({ modulo, aula, numero, feita, falando, pausado, ouvir, pararAudio, onAula }: {
  modulo: ModuloOffice
  aula: AulaOffice
  numero: number
  feita: boolean
  falando: string | null
  pausado: boolean
  ouvir: (id: string, texto: string, rotulo: string) => void
  pararAudio: () => void
  onAula: (aulaId: string) => void
}) {
  const idAudio = `aula-${aula.id}`
  return (
    <div className="curso-aula">
      <strong>{feita ? '✅' : '▶️'} Aula {numero} — {aula.titulo}</strong>
      <p className="hint">⏱️ Cerca de {aula.minutos} minutos</p>
      <p>{aula.texto}</p>
      <ol>
        {aula.passos.map((passo) => <li key={passo}>{passo}</li>)}
      </ol>
      <p className="hint">✍️ <b>Tarefa prática:</b> {aula.tarefa}</p>
      <p className="hint">💡 <b>Dica:</b> {aula.dica}</p>
      <div className="row">
        <button type="button" onClick={() => ouvir(idAudio, roteiroAudioAulaOffice(modulo, aula), `a aula ${aula.titulo}`)}>
          {falando === idAudio ? (pausado ? '▶️ Continuar áudio' : '⏸️ Pausar áudio') : '🔊 Ouvir esta aula'}
        </button>
        {falando === idAudio && <button type="button" onClick={pararAudio}>⏹️ Parar</button>}
        <a className="linkbtn" href={aula.video} target="_blank" rel="noreferrer">🎬 Vídeo gratuito desta aula (YouTube)</a>
        <label className="check">
          <input type="checkbox" checked={feita} onChange={() => onAula(aula.id)} /> Concluí esta aula
        </label>
      </div>
    </div>
  )
}
