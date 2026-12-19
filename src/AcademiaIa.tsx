import { useState } from 'react'
import {
  CURSOS_GRATIS, IA_TIPOS, LIVROS_AUDIOS, PLANO_30_DIAS, PROMPTS_VENDAS,
  iaProgress, loadIaChecks, saveIaChecks, toggleIaCheck,
} from './academiaIa'

type Aba = 'ias' | 'plano' | 'prompts' | 'livros' | 'cursos'
const ABAS: [Aba, string][] = [
  ['ias', 'Tipos de IA'], ['plano', 'Plano 30 Dias'], ['prompts', 'Prompts Vendas'],
  ['livros', 'Livros & Áudios'], ['cursos', 'Cursos Grátis'],
]

/**
 * 🤖 Academia IA & Negócios — trilha 100% gratuita que o Kleyton enviou
 * (19/12/2026), integrada dentro da KR Academy sem remover nada.
 * Visual segue o tema do app (Padrão Limpo); o checklist do Plano 30 Dias
 * salva o progresso só neste aparelho (chave kr_ia_checks).
 */
export default function AcademiaIa({ notify, onBack }: { notify: (m: string) => void; onBack: () => void }) {
  const [aba, setAba] = useState<Aba>('ias')
  const [checks, setChecks] = useState<Record<number, boolean>>(() => loadIaChecks())
  const pct = iaProgress(checks)

  const toggle = (i: number) => {
    const next = toggleIaCheck(checks, i)
    setChecks(next)
    saveIaChecks(next)
    if (next[i]) notify('🤖 Bloco do Plano 30 Dias concluído! Progresso salvo.')
  }
  const copiar = async (texto: string) => {
    try { await navigator.clipboard.writeText(texto); notify('📋 Prompt copiado!') }
    catch { notify('Não consegui copiar neste aparelho.') }
  }

  return (
    <>
      <div className="card hero">
        <small>🤖 Academia IA & Negócios</small>
        <h2>Trilha 100% gratuita • FINANCEKR PRO</h2>
        <p>Tipos de IA, plano de 30 dias, prompts de vendas pro KR Achadinhos PRO, livros em áudio e cursos grátis — tudo sem pagar nada e sem aparecer em câmera.</p>
        <div className="bar"><span style={{ width: `${pct}%` }} /></div>
        <p className="hint">Progresso do Plano 30 Dias: <strong>{pct}%</strong> — salvo neste aparelho.</p>
        <div className="row"><button onClick={onBack}>← Voltar pra KR Academy</button></div>
      </div>

      <div className="segmented" role="tablist">
        {ABAS.map(([id, label]) => (
          <button key={id} className={aba === id ? 'active' : ''} onClick={() => setAba(id)}>{label}</button>
        ))}
      </div>

      {aba === 'ias' && IA_TIPOS.map((t) => (
        <div key={t.titulo} className="card">
          <p className="hint">{t.tag}</p>
          <h3>{t.titulo}</h3>
          <p>{t.texto}</p>
        </div>
      ))}

      {aba === 'plano' && (
        <div className="card">
          <h3>🗓️ Plano 30 Dias</h3>
          <p className="hint">Marca cada bloco quando concluir — fica salvo neste aparelho.</p>
          {PLANO_30_DIAS.map((t, i) => (
            <label key={t} className="check">
              <input type="checkbox" checked={!!checks[i]} onChange={() => toggle(i)} /> {t}
            </label>
          ))}
          <div className="bar small"><span style={{ width: `${pct}%` }} /></div>
          <p className="hint">{pct}% concluído</p>
        </div>
      )}

      {aba === 'prompts' && PROMPTS_VENDAS.map((p) => (
        <div key={p.titulo} className="card">
          <p className="hint">{p.tag}</p>
          <h3>{p.titulo}</h3>
          <p style={{ whiteSpace: 'pre-wrap' }}>{p.texto}</p>
          <div className="row"><button className="primary" onClick={() => void copiar(p.texto)}>📋 Copiar prompt</button></div>
        </div>
      ))}

      {aba === 'livros' && LIVROS_AUDIOS.map((l) => (
        <div key={l.titulo} className="card">
          <p className="hint">{l.tag}</p>
          <h3>{l.titulo} — {l.autor}</h3>
          <p>{l.texto}</p>
          <div className="row">
            <a className="linkbtn" href={l.youtube} target="_blank" rel="noreferrer">▶️ YouTube Grátis</a>
            <a className="linkbtn" href={l.spotify} target="_blank" rel="noreferrer">🎧 Spotify</a>
          </div>
        </div>
      ))}

      {aba === 'cursos' && CURSOS_GRATIS.map((c) => (
        <div key={c.titulo} className="card">
          <p className="hint">{c.tag}</p>
          <h3>{c.titulo}</h3>
          <p>{c.texto}</p>
          <div className="row">
            {c.links.map(([label, url]) => (
              <a key={url} className="linkbtn" href={url} target="_blank" rel="noreferrer">{label}</a>
            ))}
          </div>
        </div>
      ))}
    </>
  )
}
