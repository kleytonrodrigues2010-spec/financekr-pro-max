import { useEffect, useMemo, useState } from 'react'
import { brl, monthKey, parseMoney, todayISO, uid } from './lib'
import {
  IDEIAS20, belezaCustoMes, cartaEntrega, cartaLiberada, detoxResumo, exameEvolucao,
  estresseResumo, flashcardRevisar, garantiaStatus, janelaResumo, joelhoPlano, jujubaResumo,
  livroPrevisao, loadCategorias20, manutencaoStatus, naoComprarProjecao, organizarDescarrego,
  portfolioResumo, portfolioTexto, precoHora, proteinaCusto10g, proximaDataAnual, racaoDias,
  rankProteinas, saveCategorias20, termometroDividas, viagemPorDia,
  type Categorias20State,
} from './categorias20'

const fmt = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '—')
const num = (v: string) => { const x = parseFloat((v || '').replace(',', '.')); return Number.isFinite(x) ? x : 0 }

/** 🌈 Categorias 20 — as 20 ideias novas por categoria, funcionais.
 *  Estado próprio em localStorage (financekr-categorias20-v1): não mexe
 *  nos dados do resto do app. Formulários simples, cálculos reais. */
export function Categorias20({ notify }: { notify?: (m: string) => void }) {
  const [st, setSt] = useState<Categorias20State>(() => loadCategorias20())
  const [sel, setSel] = useState(IDEIAS20[0].id)
  const [busca, setBusca] = useState('')
  const hoje = todayISO()
  useEffect(() => { saveCategorias20(st) }, [st])

  const set = (patch: Partial<Categorias20State>) => setSt((p) => ({ ...p, ...patch }))
  const inp = (k: string) => st.inputs[k] || ''
  const setInp = (k: string, v: string) => setSt((p) => ({ ...p, inputs: { ...p.inputs, [k]: v } }))
  const money = (k: string) => parseMoney(inp(k))
  const say = (m: string) => notify?.(m)

  const field = (k: string, label: string, type = 'text', ph = '') => (
    <label key={k}>{label}
      <input type={type} inputMode={type === 'number' ? 'decimal' : undefined} placeholder={ph}
        value={inp(k)} onChange={(e) => setInp(k, e.target.value)} />
    </label>
  )
  const area = (k: string, label: string, ph = '') => (
    <label key={k}>{label}
      <textarea rows={4} placeholder={ph} value={inp(k)} onChange={(e) => setInp(k, e.target.value)} />
    </label>
  )
  const del = <T extends { id: string }>(key: keyof Categorias20State, id: string) =>
    set({ [key]: (st[key] as unknown as T[]).filter((x) => x.id !== id) } as Partial<Categorias20State>)
  const row = (id: string, key: keyof Categorias20State, main: React.ReactNode) => (
    <div className="txrow" key={id} style={{ padding: '8px 0', borderTop: '1px solid rgba(127,127,127,.25)' }}>
      <div className="txmain">{main}</div>
      <button onClick={() => del(key, id)} aria-label="Apagar item">🗑️</button>
    </div>
  )
  const ideias = useMemo(() => IDEIAS20.filter((i) =>
    (i.categoria + ' ' + i.titulo).toLowerCase().includes(busca.trim().toLowerCase())), [busca])
  const atual = IDEIAS20.find((i) => i.id === sel) || IDEIAS20[0]

  const painel = () => {
    switch (sel) {
      case 'nao-comprar': {
        const p = naoComprarProjecao(money('nc-valor'), num(inp('nc-taxa')) || 0.8)
        const total = st.naoComprar.reduce((a, x) => a + x.valorCents, 0)
        return <>
          <p className="hint">Antes de comprar, vê quanto esse dinheiro viraria guardado. Taxa é a que você espera por mês (ex.: 0,8% ≈ CDB/CDI — confere no seu banco, não é promessa).</p>
          {field('nc-nome', 'O que você quase comprou?', 'text', 'Ex.: tênis novo')}
          {field('nc-valor', 'Valor (R$)', 'text', '300,00')}
          {field('nc-taxa', 'Rendimento esperado (% ao mês)', 'number', '0,8')}
          {money('nc-valor') > 0 && <div className="card">
            <p>Guardando {brl(money('nc-valor'))}: em 1 ano <strong>{brl(p.ano1)}</strong> · 5 anos <strong>{brl(p.ano5)}</strong> · 10 anos <strong>{brl(p.ano10)}</strong></p>
            <button className="primary" onClick={() => {
              set({ naoComprar: [{ id: uid(), nome: inp('nc-nome') || 'Compra evitada', valorCents: money('nc-valor'), data: hoje }, ...st.naoComprar] })
              setInp('nc-nome', ''); setInp('nc-valor', ''); say('🛑 Boa! Compra evitada registrada.')
            }}>🛑 Não comprei — registrar economia</button>
          </div>}
          {total > 0 && <p><strong>Total já evitado: {brl(total)}</strong> em {st.naoComprar.length} decisão(ões).</p>}
          {st.naoComprar.map((x) => row(x.id, 'naoComprar', <><span>{x.nome}</span><small>{fmt(x.data)} · {brl(x.valorCents)}</small></>))}
        </>
      }
      case 'dividas': {
        const t = termometroDividas(money('dv-parcelas'), money('dv-renda'), money('dv-total'))
        const cor = t.nivel === 'verde' ? '🟢' : t.nivel === 'amarelo' ? '🟡' : t.nivel === 'vermelho' ? '🔴' : '⚪'
        return <>
          <p className="hint">Quanto da sua renda do mês já está comprometido com parcelas.</p>
          {field('dv-renda', 'Renda do mês (R$)')}
          {field('dv-parcelas', 'Parcelas/dívidas que vencem no mês (R$)')}
          {field('dv-total', 'Total que falta quitar tudo (R$, opcional)')}
          {money('dv-renda') > 0 && <div className="card">
            <p style={{ fontSize: 20 }}>{cor} <strong>{t.pct.toFixed(1).replace('.', ',')}% da renda</strong> em parcelas</p>
            <div className="bar"><span style={{ width: `${Math.min(100, t.pct)}%` }} /></div>
            <p>{t.nivel === 'verde' ? 'Saudável: abaixo de 30%.' : t.nivel === 'amarelo' ? 'Atenção: entre 30% e 50%. Evita dívida nova.' : 'Crítico: metade ou mais da renda. Prioriza quitar a mais cara.'}</p>
            <p>Sobra no mês: <strong>{brl(t.sobraCents)}</strong>{t.mesesPraQuitar ? ` · nesse ritmo quita tudo em ~${t.mesesPraQuitar} mês(es)` : ''}</p>
          </div>}
        </>
      }
      case 'joelho': {
        const dor = Math.min(10, Math.max(0, num(inp('jo-dor'))))
        const p = joelhoPlano(dor, num(inp('jo-carga')))
        return <>
          <p className="hint">Como tá o joelho direito hoje? A carga sugerida é só um ajuste de treino — não é diagnóstico.</p>
          <label>Dor de hoje: <strong>{dor}/10</strong>
            <input type="range" min={0} max={10} step={1} value={dor} onChange={(e) => setInp('jo-dor', e.target.value)} />
          </label>
          {field('jo-carga', 'Carga que você usaria normal (kg)', 'number', '40')}
          <div className="card">
            <p>{p.dica}</p>
            {num(inp('jo-carga')) > 0 && <p>Carga sugerida hoje: <strong>{p.cargaSugeridaKg} kg</strong> ({Math.round(p.fator * 100)}% da normal)</p>}
            <button className="primary" onClick={() => {
              set({ joelho: [{ id: uid(), data: hoje, dor, cargaKg: p.cargaSugeridaKg }, ...st.joelho.filter((x) => x.data !== hoje)] })
              say(`🦵 Joelho de hoje registrado: dor ${dor}/10.`)
            }}>Salvar dor de hoje</button>
          </div>
          {st.joelho.slice(0, 14).map((x) => row(x.id, 'joelho', <><span>{fmt(x.data)} — dor {x.dor}/10</span><small>carga sugerida {x.cargaKg} kg</small></>))}
        </>
      }
      case 'proteina': {
        const rank = rankProteinas(st.proteinas)
        return <>
          <p className="hint">Cadastra o que viu no mercado: preço do pacote e quantos gramas de proteína tem no pacote todo (rótulo: proteína por porção × porções).</p>
          {field('pr-nome', 'Alimento', 'text', 'Ex.: peito de frango 1kg')}
          {field('pr-preco', 'Preço (R$)')}
          {field('pr-gramas', 'Proteína total no pacote (g)', 'number', '230')}
          <button className="primary" onClick={() => {
            if (!inp('pr-nome').trim() || money('pr-preco') <= 0 || num(inp('pr-gramas')) <= 0) { say('Preenche alimento, preço e proteína.'); return }
            set({ proteinas: [{ id: uid(), nome: inp('pr-nome').trim(), precoCents: money('pr-preco'), proteinaG: num(inp('pr-gramas')) }, ...st.proteinas] })
            setInp('pr-nome', ''); setInp('pr-preco', ''); setInp('pr-gramas', '')
          }}>Adicionar</button>
          {rank.map((x, i) => row(x.id, 'proteinas', <>
            <span>{i === 0 ? '🏆 ' : `${i + 1}º `}{x.nome}</span>
            <small>{brl(x.precoCents)} · {x.proteinaG}g proteína · <strong>{brl(Math.round(proteinaCusto10g(x.precoCents, x.proteinaG)))}</strong> a cada 10g</small>
          </>))}
        </>
      }
      case 'janela': {
        const r = janelaResumo(st.janela)
        return <>
          <p className="hint">Tarefas curtinhas pra janela 06:20–07:30 (70 min) e pausas. Pendentes: {r.pendentes} ({r.minutosPendentes} min) · {r.cabeNaJanela ? `cabe na janela, sobram ${r.sobraMin} min` : `passa da janela em ${-r.sobraMin} min`}</p>
          {field('ja-tarefa', 'Tarefa curta', 'text', 'Ex.: responder cliente')}
          {field('ja-min', 'Minutos', 'number', '10')}
          <button className="primary" onClick={() => {
            if (!inp('ja-tarefa').trim()) return
            set({ janela: [...st.janela, { id: uid(), tarefa: inp('ja-tarefa').trim(), minutos: num(inp('ja-min')) || 10, feita: false }] })
            setInp('ja-tarefa', '')
          }}>Adicionar</button>
          {st.janela.map((x) => (
            <div className="txrow" key={x.id} style={{ padding: '8px 0' }}>
              <label className="check"><input type="checkbox" checked={x.feita}
                onChange={() => set({ janela: st.janela.map((y) => y.id === x.id ? { ...y, feita: !y.feita } : y) })} />
                <span style={{ textDecoration: x.feita ? 'line-through' : 'none' }}>{x.tarefa} · {x.minutos} min</span></label>
              <button onClick={() => del('janela', x.id)} aria-label="Apagar">🗑️</button>
            </div>
          ))}
          {st.janela.some((x) => x.feita) && <button onClick={() => set({ janela: st.janela.filter((x) => !x.feita) })}>Limpar feitas</button>}
        </>
      }
      case 'carta': return <>
        <p className="hint">Escreve hoje, o app só mostra na data de entrega (90 dias). Fica só neste aparelho.</p>
        {area('ct-texto', 'Sua carta', 'Eu de daqui a 90 dias, lembra que...')}
        {field('ct-dias', 'Entregar em quantos dias?', 'number', '90')}
        <button className="primary" onClick={() => {
          if (!inp('ct-texto').trim()) return
          const entrega = cartaEntrega(hoje, num(inp('ct-dias')) || 90)
          set({ cartas: [{ id: uid(), texto: inp('ct-texto').trim(), criada: hoje, entrega, lida: false }, ...st.cartas] })
          setInp('ct-texto', ''); say(`✉️ Carta guardada. Entrega em ${fmt(entrega)}.`)
        }}>Guardar carta</button>
        {st.cartas.map((x) => {
          const liberada = cartaLiberada(x.entrega, hoje)
          return row(x.id, 'cartas', <>
            <span>{liberada ? '📬 Carta liberada!' : `🔒 Entrega em ${fmt(x.entrega)}`}</span>
            <small>escrita em {fmt(x.criada)}{liberada ? '' : ' · conteúdo escondido até lá'}</small>
            {liberada && <p style={{ whiteSpace: 'pre-wrap' }}>{x.texto}</p>}
          </>)
        })}
      </>
      case 'exames': {
        const nomes = [...new Set(st.exames.map((e) => e.nome).filter(Boolean))]
        const ev = exameEvolucao(st.exames, inp('ex-busca'))
        return <>
          <p className="hint">Exames por data, com resultado e nome do arquivo foto/PDF (o arquivo em si fica onde você guardou — aqui vai o registro e a evolução).</p>
          {field('ex-nome', 'Exame', 'text', 'Ex.: Glicemia')}
          {field('ex-data', 'Data', 'date')}
          {field('ex-valor', 'Valor numérico (opcional, pra evolução)', 'number', '95')}
          {field('ex-resultado', 'Resultado/observação', 'text', 'Ex.: dentro do normal')}
          {field('ex-arquivo', 'Nome do arquivo foto/PDF (opcional)', 'text', 'glicemia-2026.pdf')}
          <button className="primary" onClick={() => {
            if (!inp('ex-nome').trim()) return
            set({ exames: [{ id: uid(), nome: inp('ex-nome').trim(), data: inp('ex-data') || hoje, resultado: inp('ex-resultado'), valor: inp('ex-valor') ? num(inp('ex-valor')) : undefined, arquivo: inp('ex-arquivo') || undefined }, ...st.exames] })
            setInp('ex-resultado', ''); setInp('ex-valor', ''); setInp('ex-arquivo', '')
          }}>Guardar exame</button>
          {nomes.length > 0 && <>
            <label>Ver evolução de
              <select value={inp('ex-busca')} onChange={(e) => setInp('ex-busca', e.target.value)}>
                <option value="">Escolhe o exame…</option>
                {nomes.map((n2) => <option key={n2} value={n2}>{n2}</option>)}
              </select></label>
            {ev.serie.length >= 2 && <p><strong>{inp('ex-busca')}:</strong> {ev.serie.map((e) => `${fmt(e.data)}: ${e.valor}`).join(' → ')} · variação {ev.variacao > 0 ? '+' : ''}{ev.variacao.toFixed(1)} ({ev.variacaoPct.toFixed(1)}%)</p>}
          </>}
          {[...st.exames].sort((a, b) => b.data.localeCompare(a.data)).map((x) => row(x.id, 'exames', <>
            <span>🩺 {x.nome}{typeof x.valor === 'number' ? ` — ${x.valor}` : ''}</span>
            <small>{fmt(x.data)}{x.resultado ? ` · ${x.resultado}` : ''}{x.arquivo ? ` · 📎 ${x.arquivo}` : ''}</small>
          </>))}
        </>
      }
      case 'manutencao': return <>
        <p className="hint">Filtro, lâmpada, rejunte: lembra antes de quebrar.</p>
        {field('ma-item', 'Item', 'text', 'Ex.: filtro do ar / troca de óleo da moto')}
        {field('ma-ultima', 'Última vez que fez', 'date')}
        {field('ma-intervalo', 'Repetir a cada quantos dias?', 'number', '90')}
        <button className="primary" onClick={() => {
          if (!inp('ma-item').trim()) return
          set({ manutencao: [{ id: uid(), item: inp('ma-item').trim(), ultima: inp('ma-ultima') || hoje, intervaloDias: Math.max(1, num(inp('ma-intervalo')) || 90) }, ...st.manutencao] })
          setInp('ma-item', '')
        }}>Adicionar</button>
        {st.manutencao.map((x) => {
          const s2 = manutencaoStatus(x.ultima, x.intervaloDias, hoje)
          return <div className="txrow" key={x.id} style={{ padding: '8px 0' }}>
            <div className="txmain"><span>{s2.status === 'vencida' ? '🔴' : s2.status === 'urgente' ? '🟡' : '🟢'} {x.item}</span>
              <small>última {fmt(x.ultima)} · próxima {fmt(s2.proxima)} ({s2.faltam < 0 ? `atrasada ${-s2.faltam} dia(s)` : `faltam ${s2.faltam} dia(s)`})</small></div>
            <span className="row" style={{ marginTop: 0 }}>
              <button onClick={() => set({ manutencao: st.manutencao.map((y) => y.id === x.id ? { ...y, ultima: hoje } : y) })}>Fiz hoje ✅</button>
              <button onClick={() => del('manutencao', x.id)} aria-label="Apagar">🗑️</button>
            </span></div>
        })}
      </>
      case 'flashcard': {
        const devidas = st.flashcards.filter((f) => !f.proxima || f.proxima <= hoje)
        return <>
          <p className="hint">Errou uma questão? Vira flashcard e volta pra revisar em 1, 3, 7, 15, 30 dias. Pra revisar hoje: <strong>{devidas.length}</strong></p>
          {field('fc-pergunta', 'Pergunta (o que você errou)', 'text', 'Ex.: qual a fórmula dos juros compostos?')}
          {field('fc-resposta', 'Resposta certa', 'text', 'M = C × (1+i)^t')}
          <button className="primary" onClick={() => {
            if (!inp('fc-pergunta').trim()) return
            set({ flashcards: [{ id: uid(), pergunta: inp('fc-pergunta').trim(), resposta: inp('fc-resposta').trim(), acertos: 0, proxima: hoje }, ...st.flashcards] })
            setInp('fc-pergunta', ''); setInp('fc-resposta', '')
          }}>Criar flashcard</button>
          {st.flashcards.map((x) => {
            const devida = !x.proxima || x.proxima <= hoje
            const aberta = inp('fc-aberta') === x.id
            return <div className="card" key={x.id}>
              <p><strong>{x.pergunta}</strong></p>
              <small>{devida ? '📌 revisar hoje' : `próxima revisão ${fmt(x.proxima)}`} · acertos seguidos: {x.acertos}</small>
              {aberta ? <>
                <p>✅ {x.resposta || '(sem resposta cadastrada)'}</p>
                <div className="row">
                  <button className="primary" onClick={() => { const r = flashcardRevisar(x.acertos, true, hoje); set({ flashcards: st.flashcards.map((y) => y.id === x.id ? { ...y, ...r } : y) }); setInp('fc-aberta', ''); say(`🎉 Acertou! Volta em ${r.dias} dia(s).`) }}>Acertei</button>
                  <button onClick={() => { const r = flashcardRevisar(x.acertos, false, hoje); set({ flashcards: st.flashcards.map((y) => y.id === x.id ? { ...y, ...r } : y) }); setInp('fc-aberta', ''); say('Sem problema: volta amanhã.') }}>Errei de novo</button>
                </div></>
                : <div className="row"><button onClick={() => setInp('fc-aberta', x.id)}>Ver resposta</button>
                  <button onClick={() => del('flashcards', x.id)}>🗑️</button></div>}
            </div>
          })}
        </>
      }
      case 'livro': return <>
        <p className="hint">Quantas páginas por dia pra terminar, e quando termina.</p>
        {field('li-titulo', 'Livro', 'text', 'Ex.: Essencialismo')}
        {field('li-total', 'Total de páginas', 'number', '272')}
        {field('li-atual', 'Página onde você está', 'number', '0')}
        {field('li-dia', 'Páginas por dia', 'number', '10')}
        <button className="primary" onClick={() => {
          if (!inp('li-titulo').trim() || num(inp('li-total')) <= 0) return
          set({ livros: [{ id: uid(), titulo: inp('li-titulo').trim(), totalPaginas: num(inp('li-total')), paginaAtual: num(inp('li-atual')), paginasDia: num(inp('li-dia')) || 10 }, ...st.livros] })
          setInp('li-titulo', '')
        }}>Adicionar livro</button>
        {st.livros.map((x) => {
          const p = livroPrevisao(x.totalPaginas, x.paginaAtual, x.paginasDia, hoje)
          return <div className="card" key={x.id}>
            <p><strong>📖 {x.titulo}</strong> — página {x.paginaAtual}/{x.totalPaginas} ({p.pct.toFixed(0)}%)</p>
            <div className="bar"><span style={{ width: `${p.pct}%` }} /></div>
            <p>{p.restantes === 0 ? '🎉 Terminou!' : `Faltam ${p.restantes} páginas · a ${x.paginasDia}/dia termina em ${p.dias} dia(s), dia ${fmt(p.fim)}`}</p>
            <div className="row">
              <button onClick={() => set({ livros: st.livros.map((y) => y.id === x.id ? { ...y, paginaAtual: Math.min(y.totalPaginas, y.paginaAtual + y.paginasDia) } : y) })}>Li {x.paginasDia} páginas hoje ✅</button>
              <button onClick={() => del('livros', x.id)}>🗑️</button>
            </div></div>
        })}
      </>
      case 'beleza': {
        const totalMes = st.beleza.reduce((a, x) => a + belezaCustoMes(x.precoCents, x.duraDias), 0)
        return <>
          <p className="hint">Barba, pele, cabelo: quanto custa por mês cada produto.</p>
          {field('be-produto', 'Produto', 'text', 'Ex.: óleo pra barba')}
          {field('be-preco', 'Preço (R$)')}
          {field('be-dura', 'Dura quantos dias?', 'number', '60')}
          <button className="primary" onClick={() => {
            if (!inp('be-produto').trim() || money('be-preco') <= 0) return
            set({ beleza: [{ id: uid(), produto: inp('be-produto').trim(), precoCents: money('be-preco'), duraDias: Math.max(1, num(inp('be-dura')) || 30) }, ...st.beleza] })
            setInp('be-produto', ''); setInp('be-preco', '')
          }}>Adicionar</button>
          {totalMes > 0 && <p><strong>Rotina toda: {brl(totalMes)}/mês</strong> ({brl(totalMes * 12)}/ano)</p>}
          {st.beleza.map((x) => row(x.id, 'beleza', <>
            <span>{x.produto}</span>
            <small>{brl(x.precoCents)} dura {x.duraDias} dias · <strong>{brl(belezaCustoMes(x.precoCents, x.duraDias))}/mês</strong></small>
          </>))}
        </>
      }
      case 'viagem': {
        const v = viagemPorDia(money('vi-meta'), money('vi-guardado'), inp('vi-data'), hoje)
        return <>
          <p className="hint">Meta dividida: guardar quanto por dia até viajar.</p>
          {field('vi-destino', 'Pra onde?', 'text', 'Ex.: praia com a família')}
          {field('vi-meta', 'Meta total (R$)')}
          {field('vi-guardado', 'Já guardado (R$)')}
          {field('vi-data', 'Data da viagem', 'date')}
          {money('vi-meta') > 0 && inp('vi-data') && <div className="card">
            <p><strong>{inp('vi-destino') || 'Viagem'}:</strong> faltam {brl(v.faltaCents)} em {v.dias} dia(s)</p>
            <div className="bar"><span style={{ width: `${v.pct}%` }} /></div>
            <p>Guardando <strong>{brl(v.porDiaCents)}/dia</strong> ({brl(v.porSemanaCents)}/semana) você chega lá. Já tem {v.pct.toFixed(0)}% da meta.</p>
          </div>}
        </>
      }
      case 'hora': {
        const p = precoHora(money('ho-quero'), money('ho-custos'), num(inp('ho-horas')), num(inp('ho-imposto')))
        const orcamento = Math.round(p.horaCents * num(inp('ho-orc-horas')))
        return <>
          <p className="hint">Freela/diarista: valor justo da sua hora, já contando custos e imposto.</p>
          {field('ho-quero', 'Quanto você quer ganhar limpo no mês (R$)')}
          {field('ho-custos', 'Custos do mês: transporte, material (R$)')}
          {field('ho-horas', 'Horas trabalhadas no mês', 'number', '80')}
          {field('ho-imposto', 'Imposto estimado (%)', 'number', '6')}
          {p.horaCents > 0 && <div className="card">
            <p>Sua hora vale <strong>{brl(p.horaCents)}</strong> · diária de 8h: <strong>{brl(p.diaria8hCents)}</strong></p>
            {field('ho-orc-horas', 'Orçamento rápido: quantas horas o serviço leva?', 'number', '5')}
            {orcamento > 0 && <p>Preço justo desse serviço: <strong>{brl(orcamento)}</strong></p>}
          </div>}
        </>
      }
      case 'descarrego': {
        const pendentes = st.tarefasBrain.filter((t) => !t.feita)
        return <>
          <p className="hint">Joga tudo da cabeça, uma coisa por linha. O app separa por categoria pra você.</p>
          {area('de-texto', 'Descarrego (3 min, sem pensar)', 'pagar boleto\ncomprar ração da Jujuba\ntreinar perna leve\nligar pro cliente')}
          <button className="primary" onClick={() => {
            const itens = organizarDescarrego(inp('de-texto'))
            if (!itens.length) return
            set({ tarefasBrain: [...itens.map((i) => ({ id: uid(), ...i, feita: false, data: hoje })), ...st.tarefasBrain] })
            setInp('de-texto', ''); say(`🧠 ${itens.length} item(ns) organizados!`)
          }}>Organizar pra mim</button>
          {pendentes.length > 0 && <p><strong>{pendentes.length} pendente(s)</strong></p>}
          {st.tarefasBrain.map((x) => (
            <div className="txrow" key={x.id} style={{ padding: '6px 0' }}>
              <label className="check"><input type="checkbox" checked={x.feita}
                onChange={() => set({ tarefasBrain: st.tarefasBrain.map((y) => y.id === x.id ? { ...y, feita: !y.feita } : y) })} />
                <span style={{ textDecoration: x.feita ? 'line-through' : 'none' }}>{x.categoria} — {x.texto}</span></label>
              <button onClick={() => del('tarefasBrain', x.id)} aria-label="Apagar">🗑️</button>
            </div>
          ))}
        </>
      }
      case 'datas': {
        const ordenadas = [...st.datas].map((x) => ({ x, p: proximaDataAnual(x.data, hoje) }))
          .sort((a, b) => a.p.faltam - b.p.faltam)
        return <>
          <p className="hint">Aniversários e combinados sem esquecer — repete todo ano.</p>
          {field('da-nome', 'Quem / o quê', 'text', 'Ex.: aniversário da mãe')}
          {field('da-data', 'Data (com ano, se souber)', 'date')}
          {field('da-tipo', 'Tipo', 'text', 'Aniversário / combinado / renovação')}
          <button className="primary" onClick={() => {
            if (!inp('da-nome').trim() || !inp('da-data')) return
            set({ datas: [{ id: uid(), nome: inp('da-nome').trim(), data: inp('da-data'), tipo: inp('da-tipo') || 'Aniversário' }, ...st.datas] })
            setInp('da-nome', '')
          }}>Adicionar</button>
          {ordenadas.map(({ x, p }) => row(x.id, 'datas', <>
            <span>🎂 {x.nome} <small>({x.tipo})</small></span>
            <small>{p.faltam === 0 ? '🎉 É HOJE!' : `faltam ${p.faltam} dia(s)`} · {fmt(p.proxima)}{p.anos > 0 ? ` · faz ${p.anos} ano(s)` : ''}</small>
          </>))}
        </>
      }
      case 'jujuba': {
        const petId = st.pets.some((p) => p.id === inp('ju-pet')) ? inp('ju-pet') : st.pets[0]?.id
        const pet = st.pets.find((p) => p.id === petId)
        const itensPet = st.jujuba.filter((x) => x.petId === petId)
        const r = jujubaResumo(st.jujuba, monthKey(hoje), petId)
        const diasRacao = racaoDias(num(inp(`ju-kg-${petId}`)), num(inp(`ju-gramas-${petId}`)))
        const editando = itensPet.find((x) => x.id === inp('ju-editando'))
        const salvarItem = () => {
          if (money('ju-valor') <= 0 && !inp('ju-desc').trim()) return
          const dados = { petId, tipo: inp('ju-tipo') || 'Ração', descricao: inp('ju-desc'), valorCents: money('ju-valor'), data: inp('ju-data') || hoje, proxima: inp('ju-proxima') || undefined }
          if (editando) {
            set({ jujuba: st.jujuba.map((x) => x.id === editando.id ? { ...x, ...dados } : x) })
            setInp('ju-editando', ''); say(`✏️ Registro de ${pet?.nome} atualizado.`)
          } else {
            set({ jujuba: [{ id: uid(), ...dados }, ...st.jujuba] })
            say(`🐾 Registrado pra ${pet?.nome}.`)
          }
          setInp('ju-desc', ''); setInp('ju-valor', ''); setInp('ju-proxima', '')
        }
        return <>
          <p className="hint">🐾 Carteira de cada pet: vacina, ração, areia e custo do mês — separado por animal.</p>
          <div className="row" style={{ marginTop: 0 }}>
            {st.pets.map((p) => (
              <button key={p.id} className={p.id === petId ? 'primary' : ''} onClick={() => { setInp('ju-pet', p.id); setInp('ju-editando', '') }}>
                🐾 {p.nome}{p.especie ? ` (${p.especie})` : ''}
              </button>
            ))}
          </div>
          {pet && <div className="card">
            <strong>Editar {pet.nome}</strong>
            <label>Nome do animal
              <input value={pet.nome} onChange={(e) => set({ pets: st.pets.map((p) => p.id === pet.id ? { ...p, nome: e.target.value } : p) })} />
            </label>
            <label>Espécie (gata, cachorro…)
              <input value={pet.especie} onChange={(e) => set({ pets: st.pets.map((p) => p.id === pet.id ? { ...p, especie: e.target.value } : p) })} />
            </label>
            {st.pets.length > 1 && <button onClick={() => {
              if (!confirm(`Remover ${pet.nome} e todos os registros dele(a)?`)) return
              const restantes = st.pets.filter((p) => p.id !== pet.id)
              set({ pets: restantes, jujuba: st.jujuba.filter((x) => x.petId !== pet.id) })
              setInp('ju-pet', restantes[0].id); say(`🗑️ ${pet.nome} removido(a).`)
            }}>🗑️ Remover este pet</button>}
          </div>}
          <div className="card">
            <strong>➕ Adicionar outro pet</strong>
            {field('ju-novo-nome', 'Nome do animal', 'text', 'Ex.: Thor')}
            {field('ju-novo-especie', 'Espécie', 'text', 'Ex.: Cachorro')}
            <button className="primary" onClick={() => {
              if (!inp('ju-novo-nome').trim()) { say('Coloca o nome do animal.'); return }
              const novo = { id: uid(), nome: inp('ju-novo-nome').trim(), especie: inp('ju-novo-especie').trim() }
              set({ pets: [...st.pets, novo] }); setInp('ju-pet', novo.id)
              setInp('ju-novo-nome', ''); setInp('ju-novo-especie', '')
              say(`🐾 ${novo.nome} entrou pra família no app!`)
            }}>Adicionar pet</button>
          </div>
          <strong>{editando ? `✏️ Editando registro de ${pet?.nome}` : `Novo registro — ${pet?.nome}`}</strong>
          <label>Tipo
            <select value={inp('ju-tipo') || 'Ração'} onChange={(e) => setInp('ju-tipo', e.target.value)}>
              {['Ração', 'Areia', 'Vacina', 'Veterinário', 'Banho/tosa', 'Brinquedo', 'Outro'].map((t) => <option key={t}>{t}</option>)}
            </select></label>
          {field('ju-desc', 'Descrição', 'text', 'Ex.: ração 3kg / vacina V4')}
          {field('ju-valor', 'Valor (R$)')}
          {field('ju-data', 'Data', 'date')}
          {field('ju-proxima', 'Próxima vacina/vermífugo (opcional)', 'date')}
          <div className="row">
            <button className="primary" onClick={salvarItem}>{editando ? 'Salvar edição' : `Registrar pra ${pet?.nome}`}</button>
            {editando && <button onClick={() => { setInp('ju-editando', ''); setInp('ju-desc', ''); setInp('ju-valor', '') }}>Cancelar edição</button>}
          </div>
          <div className="card">
            <p>{pet?.nome} este mês: <strong>{brl(r.totalMesCents)}</strong> ({brl(r.porDiaCents)}/dia) em {r.qtdMes} item(ns)</p>
            {Object.entries(r.porTipo).map(([t, v]) => <p key={t}>{t}: {brl(v)}</p>)}
            {field(`ju-kg-${petId}`, `Ração de ${pet?.nome} em casa (kg)`, 'number', '3')}
            {field(`ju-gramas-${petId}`, 'Come quantos gramas/dia?', 'number', '60')}
            {diasRacao > 0 && <p>A ração de {pet?.nome} dura ~<strong>{diasRacao} dia(s)</strong>.</p>}
          </div>
          {itensPet.map((x) => (
            <div className="txrow" key={x.id} style={{ padding: '8px 0', borderTop: '1px solid rgba(127,127,127,.25)' }}>
              <div className="txmain">
                <span>{x.tipo}{x.descricao ? ` — ${x.descricao}` : ''}</span>
                <small>{fmt(x.data)} · {brl(x.valorCents)}{x.proxima ? ` · próxima: ${fmt(x.proxima)}` : ''}</small>
              </div>
              <span className="row" style={{ marginTop: 0 }}>
                <button onClick={() => {
                  setInp('ju-editando', x.id); setInp('ju-tipo', x.tipo); setInp('ju-desc', x.descricao)
                  setInp('ju-valor', x.valorCents ? (x.valorCents / 100).toFixed(2).replace('.', ',') : '')
                  setInp('ju-data', x.data); setInp('ju-proxima', x.proxima || '')
                }}>✏️ Editar</button>
                <button onClick={() => del('jujuba', x.id)} aria-label="Apagar registro">🗑️</button>
              </span>
            </div>
          ))}
          {itensPet.length === 0 && <p className="hint">Nenhum registro de {pet?.nome} ainda — vacina, ração e areia entram aqui.</p>}
        </>
      }
      case 'detox': {
        const r = detoxResumo(st.detox)
        return <>
          <p className="hint">Registra o dia: tempo de tela, sono e gasto. O app cruza pra você (precisa de alguns dias pra fazer sentido).</p>
          {field('dx-data', 'Data', 'date')}
          {field('dx-tela', 'Tempo de tela (horas)', 'number', '6')}
          {field('dx-sono', 'Sono (horas)', 'number', '7')}
          {field('dx-gasto', 'Gasto do dia (R$)')}
          <button className="primary" onClick={() => {
            const data = inp('dx-data') || hoje
            set({ detox: [{ id: uid(), data, telaH: num(inp('dx-tela')), sonoH: num(inp('dx-sono')), gastoCents: money('dx-gasto') }, ...st.detox.filter((x) => x.data !== data)] })
            say('📵 Dia registrado.')
          }}>Registrar dia</button>
          {r.dias >= 3 && <div className="card">
            <p><strong>{r.dias} dia(s):</strong> tela média {r.mediaTelaH.toFixed(1)}h · sono médio {r.mediaSonoH.toFixed(1)}h · gasto médio {brl(r.mediaGastoCents)}/dia</p>
            <p>Dia de muita tela (5h+): gasta {brl(r.gastoMuitaTelaCents)} · pouca tela: {brl(r.gastoPoucaTelaCents)}</p>
            <p>Noite mal dormida (&lt;6h): gasta {brl(r.gastoPoucoSonoCents)} · dormindo bem: {brl(r.gastoBomSonoCents)}</p>
            <p className="hint">Correlação tela×gasto: {r.corrTelaGasto.toFixed(2)} (perto de 1 = andam juntos; perto de 0 = sem relação clara).</p>
          </div>}
          {st.detox.slice(0, 14).map((x) => row(x.id, 'detox', <><span>{fmt(x.data)}</span><small>tela {x.telaH}h · sono {x.sonoH}h · {brl(x.gastoCents)}</small></>))}
        </>
      }
      case 'garantias': return <>
        <p className="hint">Nota e prazo de garantia de cada item, num toque.</p>
        {field('ga-item', 'Item', 'text', 'Ex.: geladeira / celular')}
        {field('ga-compra', 'Data da compra', 'date')}
        {field('ga-meses', 'Garantia (meses)', 'number', '12')}
        {field('ga-loja', 'Loja / onde tá a nota', 'text', 'Ex.: nota no e-mail')}
        <button className="primary" onClick={() => {
          if (!inp('ga-item').trim()) return
          set({ garantias: [{ id: uid(), item: inp('ga-item').trim(), compra: inp('ga-compra') || hoje, meses: num(inp('ga-meses')) || 12, loja: inp('ga-loja') }, ...st.garantias] })
          setInp('ga-item', ''); setInp('ga-loja', '')
        }}>Adicionar</button>
        {st.garantias.map((x) => {
          const g = garantiaStatus(x.compra, x.meses, hoje)
          return row(x.id, 'garantias', <>
            <span>{g.status === 'ativa' ? '🟢' : g.status === 'acabando' ? '🟡' : '🔴'} {x.item}</span>
            <small>comprado {fmt(x.compra)} · garantia até {fmt(g.fim)} ({g.faltam < 0 ? `venceu há ${-g.faltam} dia(s)` : `faltam ${g.faltam} dia(s)`}){x.loja ? ` · ${x.loja}` : ''}</small>
          </>)
        })}
      </>
      case 'portfolio': {
        const r = portfolioResumo(st.portfolio)
        return <>
          <p className="hint">Serviços feitos viram prova pra cliente novo.</p>
          {field('po-servico', 'Serviço feito', 'text', 'Ex.: faxina completa / garçom em buffet')}
          {field('po-cliente', 'Cliente', 'text', '')}
          {field('po-data', 'Data', 'date')}
          {field('po-valor', 'Valor recebido (R$)')}
          {field('po-nota', 'Nota do cliente (1 a 5, opcional)', 'number', '5')}
          <button className="primary" onClick={() => {
            if (!inp('po-servico').trim()) return
            set({ portfolio: [{ id: uid(), servico: inp('po-servico').trim(), cliente: inp('po-cliente'), data: inp('po-data') || hoje, valorCents: money('po-valor'), nota: Math.min(5, num(inp('po-nota'))) }, ...st.portfolio] })
            setInp('po-servico', ''); setInp('po-cliente', ''); setInp('po-valor', '')
          }}>Adicionar ao portfólio</button>
          {r.servicos > 0 && <div className="card">
            <p><strong>{r.servicos} serviço(s)</strong> · {r.clientes} cliente(s) · {brl(r.totalCents)} recebidos{r.notaMedia ? ` · nota média ${r.notaMedia.toFixed(1)}/5` : ''}</p>
            <button className="primary" onClick={() => {
              const texto = portfolioTexto(st.portfolio)
              if (navigator.clipboard) navigator.clipboard.writeText(texto).then(() => say('👑 Portfólio copiado! Cola no WhatsApp do cliente.')).catch(() => say(texto))
              else say(texto)
            }}>📋 Copiar portfólio pra mandar pro cliente</button>
          </div>}
          {st.portfolio.map((x) => row(x.id, 'portfolio', <>
            <span>👑 {x.servico}{x.nota ? ` ${'⭐'.repeat(Math.round(x.nota))}` : ''}</span>
            <small>{fmt(x.data)}{x.cliente ? ` · ${x.cliente}` : ''} · {brl(x.valorCents)}</small>
          </>))}
        </>
      }
      case 'estresse': {
        const r = estresseResumo(st.estresse)
        const nivel = Math.min(10, Math.max(0, num(inp('es-nivel'))))
        return <>
          <p className="hint">Dia estressado gastou mais? Registra e o app mostra com seus números.</p>
          {field('es-data', 'Data', 'date')}
          <label>Estresse do dia: <strong>{nivel}/10</strong>
            <input type="range" min={0} max={10} step={1} value={nivel} onChange={(e) => setInp('es-nivel', e.target.value)} />
          </label>
          {field('es-gasto', 'Gasto do dia (R$)')}
          <button className="primary" onClick={() => {
            const data = inp('es-data') || hoje
            set({ estresse: [{ id: uid(), data, nivel, gastoCents: money('es-gasto') }, ...st.estresse.filter((x) => x.data !== data)] })
            say('😤 Dia registrado.')
          }}>Registrar dia</button>
          {r.dias >= 3 && <div className="card">
            <p>Dia estressado (7+): gasta em média <strong>{brl(r.mediaAltoCents)}</strong> ({r.diasAltos} dia(s))</p>
            <p>Dia tranquilo (até 4): <strong>{brl(r.mediaBaixoCents)}</strong> ({r.diasBaixos} dia(s))</p>
            {r.mediaBaixoCents > 0 && r.diasAltos > 0 && <p>{r.diferencaPct > 5 ? `⚠️ No estresse você gasta ${r.diferencaPct.toFixed(0)}% a mais.` : r.diferencaPct < -5 ? `Você gasta ${Math.abs(r.diferencaPct).toFixed(0)}% a menos no estresse.` : 'Estresse não muda muito seu gasto — bom sinal!'}</p>}
          </div>}
          {st.estresse.slice(0, 14).map((x) => row(x.id, 'estresse', <><span>{fmt(x.data)} — estresse {x.nivel}/10</span><small>{brl(x.gastoCents)}</small></>))}
        </>
      }
      default: return null
    }
  }

  return (
    <div>
      <div className="card hero">
        <h3 style={{ margin: '4px 0' }}>🌈 Categorias 20</h3>
        <p className="hint">20 ideias novas, uma por categoria — tudo funcional e salvo só neste aparelho.</p>
        <input placeholder="🔎 Buscar ideia ou categoria…" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>
      <div className="themes">
        {ideias.map((i) => (
          <button key={i.id} className={sel === i.id ? 'theme active' : 'theme'} onClick={() => setSel(i.id)}>
            <span>{i.emoji}</span><small>{i.categoria}</small><strong style={{ fontSize: 13 }}>{i.titulo}</strong>
          </button>
        ))}
      </div>
      {ideias.length === 0 && <p className="empty card">Nenhuma ideia com esse nome.</p>}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>{atual.emoji} {atual.categoria} — {atual.titulo}</h3>
        {painel()}
      </div>
    </div>
  )
}

export default Categorias20
