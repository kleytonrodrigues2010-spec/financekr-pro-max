import { useEffect, useRef, useState } from 'react'
import { brl, parseMoney, playSound, uid, todayISO } from './lib'
import {
  walletTotals, applyMove, parseCarteiraImport, applyCarteiraImport, zeroCarteira, updateAccountBalance,
  type Carteira as CarteiraData, type WalletAccount,
} from './carteira'

export default function Carteira({ carteira, setCarteira, notify }: { carteira: CarteiraData; setCarteira: (c: CarteiraData) => void; notify: (m: string) => void }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [move, setMove] = useState({ tipo: 'transferencia', de: '', para: '', valor: '', obs: '' })
  const [importText, setImportText] = useState('')
  const [confirmZero, setConfirmZero] = useState(false)
  const [salvoEm, setSalvoEm] = useState('')
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const carteiraRef = useRef(carteira)
  useEffect(() => { carteiraRef.current = carteira }, [carteira])
  useEffect(() => () => { Object.values(timers.current).forEach(clearTimeout) }, [])
  const fileRef = useRef<HTMLInputElement>(null)
  const t = walletTotals(carteira)
  const val = (cents: number | null) => carteira.hide ? 'R$ •••••' : cents === null ? 'não informado' : brl(cents)
  const startEdit = () => { setDraft(Object.fromEntries(carteira.accounts.map((x) => [x.id, x.saldoCents === null ? '' : String(x.saldoCents / 100).replace('.', ',')]))); setEditing(true) }
  // Salvamento automático: ao sair de cada campo, o valor já grava neste
  // aparelho (não depende de achar o botão Salvar nem de fechar o app).
  const salvarValor = (x: WalletAccount, bruto: string, avisar: boolean) => {
    const limpo = bruto.trim()
    if (!limpo) return
    const novo = parseMoney(limpo)
    const atual = carteiraRef.current.accounts.find((y) => y.id === x.id)
    if (!atual || novo === atual.saldoCents) return
    setCarteira(updateAccountBalance(carteiraRef.current, x.id, novo, todayISO(), uid))
    setSalvoEm(new Date().toLocaleTimeString('pt-BR'))
    if (avisar) notify(`💾 ${x.nome} · ${x.tipo}: ${brl(novo)} salvo automaticamente neste aparelho!`)
  }
  const salvarCampo = (x: WalletAccount) => salvarValor(x, draft[x.id] ?? '', true)
  // Salvamento automático ao digitar: espera uma pausa curta (0,9s) e grava
  // sozinho, sem precisar sair do campo nem tocar em botão.
  const digitar = (x: WalletAccount, valor: string) => {
    setDraft((d) => ({ ...d, [x.id]: valor }))
    clearTimeout(timers.current[x.id])
    timers.current[x.id] = setTimeout(() => salvarValor(x, valor, false), 900)
  }
  const save = () => {
    let c = carteira
    for (const x of carteira.accounts) {
      const bruto = draft[x.id]?.trim()
      if (!bruto) continue
      c = updateAccountBalance(c, x.id, parseMoney(bruto), todayISO(), uid)
    }
    setCarteira({ ...c, accounts: c.accounts.map((x) => ({ ...x, conferir: x.saldoCents === null })) }); setEditing(false); playSound('saldo-atualizado'); notify('💾 Saldos salvos neste aparelho e registrados no histórico!')
  }
  const novaConta = () => {
    const nome = prompt('Nome da conta ou carteira:'); if (!nome?.trim()) return
    const digital = confirm('É banco digital/conta? OK = digital · Cancelar = carteira física')
    setCarteira({ ...carteira, accounts: [...carteira.accounts, { id: uid(), nome: nome.trim(), tipo: digital ? 'Conta digital' : 'Dinheiro em espécie', grupo: digital ? 'digital' : 'fisica', classe: 'disponivel', cor: '#10b981', saldoCents: 0, limiteCents: 0 }] })
  }
  const registrarMove = () => {
    const valorCents = parseMoney(move.valor)
    if (!valorCents || (move.tipo !== 'deposito' && !move.de) || (move.tipo !== 'retirada' && !move.para)) { playSound('erro'); notify('⚠️ Preencha conta(s) e valor.'); return }
    setCarteira(applyMove(carteira, { id: uid(), tipo: move.tipo as 'deposito' | 'retirada' | 'transferencia', de: move.de || undefined, para: move.para || undefined, valorCents, obs: move.obs, data: todayISO() }))
    playSound(move.tipo === 'transferencia' ? 'transferencia-bancos' : move.tipo === 'deposito' ? 'receita' : 'retirada')
    setMove({ ...move, valor: '', obs: '' }); notify('✅ Movimentação registrada!')
  }
  const importar = (texto: string) => {
    try {
      const entries = parseCarteiraImport(texto, new Set(carteira.accounts.map((x) => x.id)))
      const nova = applyCarteiraImport(carteira, entries, todayISO(), uid)
      setCarteira(nova); setImportText(''); playSound('saldo-atualizado')
      notify(`✅ Saldos importados neste aparelho: ${entries.length} conta(s). Total agora ${brl(walletTotals(nova).total)} — confira cada valor!`)
    } catch (e) {
      playSound('erro'); notify(`⚠️ ${e instanceof Error ? e.message : 'Não consegui importar.'}`)
    }
  }
  const exportar = () => {
    const blob = new Blob([JSON.stringify({
      app: 'financekr-carteira-import', version: 1, exportedAt: new Date().toISOString(),
      aviso: 'Arquivo PRIVADO com seus saldos. Guarde só com você; não publique.',
      accounts: carteira.accounts.filter((x) => x.saldoCents !== null).map((x) => ({ id: x.id, nome: x.nome, tipo: x.tipo, saldoCents: x.saldoCents })),
    }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a'); link.href = url; link.download = 'meus-saldos-carteira-kr.json'; link.click()
    URL.revokeObjectURL(url); notify('⬇️ Arquivo privado dos seus saldos baixado. Guarde só com você!')
  }
  const zerarTudo = () => {
    const zerada = zeroCarteira(carteira, todayISO(), uid)
    setCarteira(zerada); setConfirmZero(false)
    // Já abre a edição com tudo em 0,00 para ele digitar os valores reais.
    setDraft(Object.fromEntries(zerada.accounts.map((x) => [x.id, '0,00']))); setEditing(true)
    playSound('saldo-atualizado')
    notify('🧹 Carteira zerada! Agora digita o valor real da carteira física e de cada banco e toca em 💾 Salvar Saldos.')
  }
  const grupo = (titulo: string, lista: WalletAccount[], subtotal: number) => (
    <div className="card"><h3>{titulo} · <strong>{val(subtotal)}</strong></h3><div className="grid2">
      {lista.map((x) => <div key={x.id} className="mini-card">
        <b><span className="dot" style={{ background: x.cor }} /> {x.nome}</b><small>{x.tipo}{x.conferir && x.saldoCents !== null ? ' · ⚠️ conferir' : ''}</small>
        {editing ? <input inputMode="decimal" value={draft[x.id] ?? ''} onChange={(e) => digitar(x, e.target.value)} onBlur={() => salvarCampo(x)} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} placeholder="0,00" aria-label={`Saldo ${x.nome} ${x.tipo}`} /> : <strong>{val(x.saldoCents)}</strong>}
        {x.limiteCents > 0 && <small>Limite (não é saldo): {val(x.limiteCents)}</small>}
        {x.atualizadoEm && <small>Atualizado em {x.atualizadoEm}</small>}
        {editing && <button onClick={() => setCarteira({ ...carteira, accounts: carteira.accounts.map((y) => y.id === x.id ? { ...y, arquivada: !y.arquivada } : y) })}>{x.arquivada ? 'Desarquivar' : 'Arquivar'}</button>}
      </div>)}
    </div></div>
  )
  const ativas = carteira.accounts.filter((x) => editing || !x.arquivada)
  const semSaldos = t.informados === 0
  return <section>
    <div className="card hero"><small>PATRIMÔNIO LÍQUIDO</small><h2>💼 CARTEIRA KR</h2>
      <p>Saldo total (carteira física + bancos digitais)<br /><strong className="big">{val(t.total)}</strong></p>
      <p>💵 Carteira física <b>{val(t.fisica)}</b> · 📱 Bancos digitais <b>{val(t.digital)}</b></p>
      <p>💵 Disponível {val(t.disponivel)} · 📈 Investimentos {val(t.investimentos)} · 🐷 Reservas {val(t.reservas)} · Limites separados {val(t.limites)}</p>
      <p className="hint">Saldos ficam só neste aparelho (não vão para o código público do app) e são sujeitos à sua conferência — não são valores bancários em tempo real.{t.naoInformados ? ` ${t.naoInformados} conta(s) sem saldo informado.` : ''}</p>
      <div className="row">
        <button className="primary" onClick={() => editing ? setEditing(false) : startEdit()}>{editing ? '✖ Fechar edição' : '🔄 Atualizar / ✏️ Editar valores'}</button>
        <button onClick={() => setCarteira({ ...carteira, hide: !carteira.hide })}>{carteira.hide ? '👁️ Revelar valores' : '🙈 Ocultar valores'}</button>
        <button onClick={() => setConfirmZero(true)}>🧹 Zerar minha carteira</button>
      </div>
      {confirmZero && <div className="card">
        <h3>🧹 Zerar todos os saldos?</h3>
        <p className="hint">A carteira física e <b>cada banco digital</b> vão ficar em <b>R$ 0,00</b> para você adicionar os valores reais. As contas e o histórico ficam; só os saldos zeram. Se quiser guardar os valores atuais antes, baixa o arquivo privado primeiro.</p>
        <div className="row">
          <button onClick={exportar}>⬇️ Baixar meus saldos antes</button>
          <button className="primary" onClick={zerarTudo}>✅ Sim, zerar tudo</button>
          <button onClick={() => setConfirmZero(false)}>✖ Cancelar</button>
        </div>
      </div>}
      {editing && <div className="row"><button onClick={novaConta}>+ Nova Conta</button><button className="primary" onClick={save}>💾 Salvar Saldos</button></div>}
      {editing && <p className="hint">✍🏻 Digita o valor real de cada conta: o salvamento é <b>automático</b> — parou de digitar, já grava neste aparelho (e também ao sair do campo). O botão 💾 Salvar Saldos salva tudo de uma vez, se preferir.{salvoEm ? ` ✅ Último salvamento automático às ${salvoEm}.` : ''}</p>}
    </div>
    <div className="card">
      <h3>📥 Importar meus saldos (só neste aparelho)</h3>
      {semSaldos && <p className="hint">⚠️ Ainda não há saldos neste aparelho — por isso o total está zerado. Cole abaixo o código privado que a Pipa te mandou (ou escolha o arquivo) e toque em importar: a carteira física e cada banco digital aparecem na hora, com o total lá em cima.</p>}
      <p className="hint">Seus valores não ficam no código público do app: a importação grava só no seu celular. Depois confira cada saldo e ajuste em 🔄 Atualizar / ✏️ Editar valores se algo mudou.</p>
      <label>Código privado de saldos<textarea rows={4} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder="Cole aqui o código que a Pipa te enviou…" /></label>
      <div className="row">
        <button className="primary" onClick={() => importar(importText)}>📥 Importar saldos</button>
        <button onClick={() => fileRef.current?.click()}>📂 Escolher arquivo</button>
        <button onClick={exportar}>⬇️ Baixar meus saldos</button>
      </div>
      <input ref={fileRef} type="file" accept=".json,.txt,application/json,text/plain" style={{ display: 'none' }}
        onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) importar(await f.text()) }} />
    </div>
    {grupo('💵 Carteira Física', ativas.filter((x) => x.grupo === 'fisica'), t.fisica)}
    {grupo('📱 Bancos Digitais & Contas', ativas.filter((x) => x.grupo === 'digital'), t.digital)}
    {editing && <div className="card"><div className="row"><button className="primary" onClick={save}>💾 Salvar Saldos</button><button onClick={() => setEditing(false)}>✖ Fechar edição</button></div><p className="hint">Cada campo salva sozinho ao digitar (pausa curta) e ao sair dele. Depois de salvar, pode fechar e abrir o app: os valores ficam neste aparelho.</p></div>}
    <div className="card"><h3>🔁 Depósito, retirada e transferência</h3>
      <p className="hint">Transferência entre suas contas não é receita nem despesa.</p>
      <label>Tipo<select value={move.tipo} onChange={(e) => setMove({ ...move, tipo: e.target.value })}><option value="transferencia">Transferência entre contas</option><option value="deposito">Depósito</option><option value="retirada">Retirada</option></select></label>
      {move.tipo !== 'deposito' && <label>De<select value={move.de} onChange={(e) => setMove({ ...move, de: e.target.value })}><option value="">Escolha…</option>{carteira.accounts.filter((x) => !x.arquivada).map((x) => <option key={x.id} value={x.id}>{x.nome} · {x.tipo}</option>)}</select></label>}
      {move.tipo !== 'retirada' && <label>Para<select value={move.para} onChange={(e) => setMove({ ...move, para: e.target.value })}><option value="">Escolha…</option>{carteira.accounts.filter((x) => !x.arquivada).map((x) => <option key={x.id} value={x.id}>{x.nome} · {x.tipo}</option>)}</select></label>}
      <label>Valor (R$)<input inputMode="decimal" value={move.valor} onChange={(e) => setMove({ ...move, valor: e.target.value })} placeholder="0,00" /></label>
      <label>Observação<input value={move.obs} onChange={(e) => setMove({ ...move, obs: e.target.value })} /></label>
      <button className="primary" onClick={registrarMove}>Registrar movimentação</button>
    </div>
    <div className="card"><h3>🧾 Histórico / extrato</h3>
      {carteira.moves.length === 0 ? <p className="hint">Nenhuma movimentação ainda. Importações, ajustes de saldo, depósitos, retiradas e transferências aparecem aqui.</p>
        : carteira.moves.slice(0, 50).map((m) => <p key={m.id}>{m.data} · {m.tipo} · <b>{val(m.valorCents)}</b>{m.obs ? ` · ${m.obs}` : ''}</p>)}
    </div>
  </section>
}
