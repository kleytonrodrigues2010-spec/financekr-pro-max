import { describe, expect, it } from 'vitest'
import {
  seedCarteira, walletTotals, applyMove, normalizeCarteira,
  parseCarteiraImport, applyCarteiraImport, CARTEIRA_CATALOGO,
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

describe('Financial Intelligence', () => {
  it('28 sons', () => { expect(SOUND_EVENTS).toHaveLength(28) })
  it('contrato caixa e pós-chaves', () => { const f = emptyFinancing
    expect(f.aquisicaoContratoCents).toBe(35000000); expect(f.financiadoCents).toBe(23799838)
    expect((f.posChavesAmortJurosCents||0)+(f.posChavesTarifaCents||0)+(f.posChavesSegurosCents||0)).toBe(170395)
    expect((f.pagoIncorporadoraCents||0)+(f.totalPagoCaixaCents||0)).toBe(689142) })
})
