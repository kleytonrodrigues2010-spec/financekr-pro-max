import { describe, expect, it } from 'vitest'
import {
  seedCarteira, walletTotals, applyMove, normalizeCarteira,
  parseCarteiraImport, applyCarteiraImport, CARTEIRA_CATALOGO,
  zeroCarteira, updateAccountBalance, saveCarteiraToStorage, loadCarteiraFromStorage,
} from './carteira'
import { SOUND_EVENTS } from './sounds'
import { emptyFinancing } from './master'

describe('Carteira KR — privacidade e catálogo', () => {
  it('catálogo público só tem nomes, nenhum saldo pessoal', () => {
    const c = seedCarteira(); const t = walletTotals(c)
    expect(c.accounts).toHaveLength(CARTEIRA_CATALOGO.length)
    expect(c.accounts.every((x) => x.saldoCents === null)).toBe(true)
    expect(t.total).toBe(0); expect(t.informados).toBe(0)
    expect(t.naoInformados).toBe(CARTEIRA_CATALOGO.length)
    expect(c.accounts.filter((x) => x.grupo === 'fisica')).toHaveLength(1)
    expect(c.accounts.filter((x) => x.grupo === 'digital').length).toBeGreaterThan(10)
  })
  it('normalize repara estado quebrado/zerado sem apagar saldos salvos', () => {
    // Estado antigo: contas sem grupo válido, tudo arquivado, uma com saldo.
    const quebrado = {
      hide: false, moves: [],
      accounts: [
        { id: 'fisica', nome: 'Carteira física', saldoCents: 12345, arquivada: true },
        { id: 'nubank', nome: 'Nubank', saldoCents: 6789, arquivada: true },
      ],
    }
    const c = normalizeCarteira(quebrado)
    expect(c.accounts).toHaveLength(CARTEIRA_CATALOGO.length)
    expect(c.accounts.every((x) => !x.arquivada)).toBe(true)
    expect(c.accounts.find((x) => x.id === 'fisica')?.grupo).toBe('fisica')
    expect(walletTotals(c).fisica).toBe(12345)
    expect(walletTotals(c).digital).toBe(6789)
    expect(walletTotals(c).total).toBe(12345 + 6789)
    expect(normalizeCarteira(null).accounts.length).toBe(CARTEIRA_CATALOGO.length)
    expect(normalizeCarteira({ accounts: [] }).accounts.length).toBe(CARTEIRA_CATALOGO.length)
  })
  it('99 Pay existe no catálogo e aceita importação/autosave de saldo', () => {
    const conta = CARTEIRA_CATALOGO.find((x) => x.id === '99pay')
    expect(conta?.nome).toBe('99 Pay'); expect(conta?.grupo).toBe('digital')
    const entries = parseCarteiraImport(JSON.stringify({ accounts: [{ id: '99pay', saldoCents: 123 }] }))
    expect(entries).toEqual([{ id: '99pay', saldoCents: 123 }])
    const c = applyCarteiraImport(seedCarteira(), entries, '2026-12-15', () => 'x')
    expect(walletTotals(c).digital).toBe(123)
    const editada = updateAccountBalance(c, '99pay', 1000, '2026-12-15', () => 'y')
    expect(editada.accounts.find((x) => x.id === '99pay')?.saldoCents).toBe(1000)
  })
  it('transferência não muda total', () => {
    const base = applyCarteiraImport(seedCarteira(), [
      { id: 'nubank', saldoCents: 10000 }, { id: 'fisica', saldoCents: 5000 },
    ], '2026-12-14', () => 'imp')
    const d = applyMove(base, { id: '1', tipo: 'transferencia', de: 'nubank', para: 'fisica', valorCents: 3000, obs: '', data: '2026-12-14' })
    expect(walletTotals(d).total).toBe(walletTotals(base).total)
    expect(walletTotals(d).fisica).toBe(8000)
  })
})

describe('Carteira KR — importação local de saldos', () => {
  it('lê arquivo/código privado e preenche física + bancos + total no topo', () => {
    const codigo = JSON.stringify({
      app: 'financekr-carteira-import', version: 1,
      accounts: [
        { id: 'fisica', saldoCents: 11111 },
        { id: 'caixa-poupanca', saldoCents: 22222 },
        { id: 'nubank', saldo: 33.33 },
        { id: 'desconhecido', saldoCents: 99999 },
      ],
    })
    const entries = parseCarteiraImport(codigo)
    expect(entries).toHaveLength(3)
    const c = applyCarteiraImport(seedCarteira(), entries, '2026-12-14', () => 'x')
    const t = walletTotals(c)
    expect(t.fisica).toBe(11111)
    expect(t.digital).toBe(22222 + 3333)
    expect(t.total).toBe(11111 + 22222 + 3333)
    expect(t.reservas).toBe(22222)
    expect(c.accounts.find((x) => x.id === 'fisica')?.conferir).toBe(true)
    expect(c.moves).toHaveLength(3)
  })
  it('aceita backup completo e mapa simples em reais', () => {
    expect(parseCarteiraImport(JSON.stringify({ carteira: { accounts: [{ id: 'mp', saldoCents: 500 }] } })))
      .toEqual([{ id: 'mp', saldoCents: 500 }])
    expect(parseCarteiraImport(JSON.stringify({ fisica: 10.5, santander: 2 })))
      .toEqual([{ id: 'fisica', saldoCents: 1050 }, { id: 'santander', saldoCents: 200 }])
  })
  it('rejeita código vazio/inválido sem alterar nada', () => {
    expect(() => parseCarteiraImport('')).toThrow()
    expect(() => parseCarteiraImport('não é json')).toThrow()
    expect(() => parseCarteiraImport(JSON.stringify({ accounts: [{ id: 'nada', saldoCents: 1 }] }))).toThrow()
  })
})

describe('Carteira KR — zerar, alterar e recarregar (persistência)', () => {
  const fakeStorage = () => {
    const map = new Map<string, string>()
    return { map, getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v) } }
  }
  it('zerar: física + cada banco em 0, contas/limites/histórico ficam', () => {
    let c = applyCarteiraImport(seedCarteira(), [
      { id: 'fisica', saldoCents: 50000 }, { id: 'nubank', saldoCents: 12345 }, { id: 'caixa-poupanca', saldoCents: 99999 },
    ], '2026-12-14', () => 'imp')
    c = { ...c, accounts: [...c.accounts.map((x) => x.id === 'nubank' ? { ...x, limiteCents: 200000, arquivada: true } : x),
      { id: 'minha', nome: 'Minha conta', tipo: 'Conta digital', grupo: 'digital' as const, classe: 'disponivel' as const, cor: '#000', saldoCents: 777, limiteCents: 0 }] }
    const z = zeroCarteira(c, '2026-12-14', () => 'zero')
    const t = walletTotals(z)
    expect(z.accounts.every((x) => x.saldoCents === 0)).toBe(true)
    expect(t.total).toBe(0); expect(t.fisica).toBe(0); expect(t.digital).toBe(0)
    expect(z.accounts).toHaveLength(c.accounts.length)
    expect(z.accounts.find((x) => x.id === 'nubank')?.limiteCents).toBe(200000)
    expect(z.moves[0].obs).toContain('Carteira zerada')
    expect(z.moves.length).toBe(c.moves.length + 1)
  })
  it('alterar saldos, gravar e RECARREGAR: valores reais continuam lá', () => {
    const storage = fakeStorage()
    let c = zeroCarteira(seedCarteira(), '2026-12-14', () => 'zero')
    c = updateAccountBalance(c, 'fisica', 35000, '2026-12-14', () => 'a')
    c = updateAccountBalance(c, 'nubank', 123456, '2026-12-14', () => 'b')
    c = updateAccountBalance(c, 'caixa-poupanca', 200000, '2026-12-14', () => 'c')
    expect(saveCarteiraToStorage(storage, c)).toBe(true)
    // Simula fechar e abrir o app: lê só do armazenamento.
    const recarregada = loadCarteiraFromStorage(storage)
    const t = walletTotals(recarregada)
    expect(recarregada.accounts.find((x) => x.id === 'fisica')?.saldoCents).toBe(35000)
    expect(recarregada.accounts.find((x) => x.id === 'nubank')?.saldoCents).toBe(123456)
    expect(t.fisica).toBe(35000); expect(t.digital).toBe(323456); expect(t.total).toBe(358456)
    // Alterar de novo depois de recarregar também persiste.
    const c2 = updateAccountBalance(recarregada, 'fisica', 40000, '2026-12-14', () => 'd')
    expect(saveCarteiraToStorage(storage, c2)).toBe(true)
    expect(loadCarteiraFromStorage(storage).accounts.find((x) => x.id === 'fisica')?.saldoCents).toBe(40000)
  })
  it('gravação que falha retorna false (não finge que salvou)', () => {
    const cheio = { getItem: () => null, setItem: () => { throw new Error('quota') } }
    expect(saveCarteiraToStorage(cheio, seedCarteira())).toBe(false)
  })
})

describe('Financial Intelligence', () => {
  it('28 sons', () => { expect(SOUND_EVENTS).toHaveLength(28) })
  it('contrato caixa e pós-chaves', () => { const f = emptyFinancing
    expect(f.aquisicaoContratoCents).toBe(35000000); expect(f.financiadoCents).toBe(23799838)
    expect((f.posChavesAmortJurosCents||0)+(f.posChavesTarifaCents||0)+(f.posChavesSegurosCents||0)).toBe(170395)
    expect((f.pagoIncorporadoraCents||0)+(f.totalPagoCaixaCents||0)).toBe(689142) })
})
