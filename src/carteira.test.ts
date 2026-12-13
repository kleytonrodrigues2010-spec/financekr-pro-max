import { describe, expect, it } from 'vitest'
import { seedCarteira, walletTotals, applyMove, normalizeCarteira } from './carteira'
import { SOUND_EVENTS } from './sounds'
import { emptyFinancing } from './master'
describe('Carteira KR', () => {
  it('saldos históricos e total', () => { const c = seedCarteira(); const t = walletTotals(c)
    expect(c.accounts).toHaveLength(14); expect(t.naoInformados).toBe(2)
    expect(t.total).toBe(35000+31953+42280+197074+4350+3042+35204+13500+20000+85657)
    expect(t.investimentos).toBe(85657); expect(t.reservas).toBe(42280+197074+13500+20000) })
  it('transferência não muda total', () => { const c = seedCarteira(); const d = applyMove(c, { id:'1', tipo:'transferencia', de:'nubank', para:'fisica', valorCents:10000, obs:'', data:'2026-12-13' })
    expect(walletTotals(d).total).toBe(walletTotals(c).total); expect(d.moves).toHaveLength(1) })
  it('normalize vazio usa seed', () => { expect(normalizeCarteira(null).accounts.length).toBe(14) })
})
describe('Financial Intelligence', () => {
  it('28 sons', () => { expect(SOUND_EVENTS).toHaveLength(28) })
  it('contrato caixa e pós-chaves', () => { const f = emptyFinancing
    expect(f.aquisicaoContratoCents).toBe(35000000); expect(f.financiadoCents).toBe(23799838)
    expect((f.posChavesAmortJurosCents||0)+(f.posChavesTarifaCents||0)+(f.posChavesSegurosCents||0)).toBe(170395)
    expect((f.pagoIncorporadoraCents||0)+(f.totalPagoCaixaCents||0)).toBe(689142) })
})
