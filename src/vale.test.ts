import { describe, expect, it } from 'vitest'
import { parseScanText } from './ocr'
import { parseWhatsAppMessage } from './lib'
import { addValeDedup, emptyUltragaz, nextDiscountMonth } from './master'

describe('foto do vale / @KR vale — Empresa, desconto no pagamento', () => {
  it('scanner reconhece vale com valor em qualquer posição', () => {
    expect(parseScanText('@KR vale almoço 35')[0]).toMatchObject({ kind: 'vale', amountCents: 3500, category: 'Trabalho' })
    expect(parseScanText('vale 35')[0]).toMatchObject({ kind: 'vale', amountCents: 3500 })
    expect(parseScanText('35 vale')[0]).toMatchObject({ kind: 'vale', amountCents: 3500 })
    expect(parseScanText('Vale almoço R$ 35,00')[0]).toMatchObject({ kind: 'vale', amountCents: 3500 })
    expect(parseScanText('@KR\nvale almoco\n35')[0]).toMatchObject({ kind: 'vale', amountCents: 3500 })
  })
  it('@KR vale não cai em Alimentação nem confunde data com valor', () => {
    expect(parseWhatsAppMessage('@KR vale almoço 35')).toMatchObject({ kind: 'vale', amountCents: 3500, category: 'Trabalho' })
    expect(parseWhatsAppMessage('@KR vale 30')).toMatchObject({ kind: 'vale', amountCents: 3000 })
    expect(parseWhatsAppMessage('@KR vale 13/12 35')).toMatchObject({ kind: 'vale', amountCents: 3500 })
    expect(parseWhatsAppMessage('@KR gasolina 40')).toMatchObject({ category: 'Moto', amountCents: 4000 })
  })
  it('desconta no pagamento do mês seguinte', () => {
    expect(nextDiscountMonth('2026-12-13')).toBe('2027-01')
    expect(nextDiscountMonth('2027-01-31')).toBe('2027-02')
  })
  it('não duplica mesmo dia+valor; 30 e 35 no mesmo dia ficam separados p/ confirmar', () => {
    // já existe o vale de R$ 30 de 13/12/2026
    const dup = addValeDedup(emptyUltragaz, { date: '2026-12-13', amountCents: 3000 })
    expect(dup).toMatchObject({ added: false, duplicate: true })
    expect(dup.ultragaz.vales).toHaveLength(1)
    const outro = addValeDedup(emptyUltragaz, { date: '2026-12-13', amountCents: 3500, notes: 'Vale almoço — foto @KR.' })
    expect(outro).toMatchObject({ added: true, duplicate: false, pendingConfirmation: true })
    expect(outro.ultragaz.vales).toHaveLength(2)
    expect(outro.ultragaz.vales[0]).toMatchObject({ amountCents: 3500, discountMonth: '2027-01', status: 'a-descontar' })
    expect(outro.ultragaz.vales[0].notes).toContain('confirmar se são vales separados')
    // e o de R$ 30 continua intacto, sem juntar
    expect(outro.ultragaz.vales[1].amountCents).toBe(3000)
  })
})
