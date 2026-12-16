import { describe, expect, it } from 'vitest'
import { expenseDetailLines, freshTxsForPlace, neighborhoodLabelFromNominatim, placeLabelFromGeocode, placeLabelFromNominatim, placeLine } from './local'

describe('local automático do lançamento', () => {
  it('monta nome do lugar bairro · cidade · UF', () => {
    expect(placeLabelFromGeocode({ locality: 'Sapopemba', city: 'São Paulo', principalSubdivisionCode: 'BR-SP' }))
      .toBe('Sapopemba · São Paulo · SP')
    expect(placeLabelFromGeocode({ city: 'São Paulo', principalSubdivision: 'São Paulo' })).toBe('São Paulo · São Paulo')
    expect(placeLabelFromGeocode(null)).toBe('')
  })

  it('clima mostra bairro · cidade · UF sem rua', () => {
    expect(neighborhoodLabelFromNominatim({ address: {
      road: 'Rua Exemplo', neighbourhood: 'Fazenda da Juta', suburb: 'Sapopemba',
      city: 'São Paulo', state_code: 'BR-SP',
    } })).toBe('Fazenda da Juta · Sapopemba · São Paulo · SP')
    expect(neighborhoodLabelFromNominatim({ address: {
      neighbourhood: 'Fazenda da Juta', city: 'São Paulo', state_code: 'BR-SP',
    } })).toBe('Fazenda da Juta · São Paulo · SP')
  })

  it('linha mostra lugar, dia e hora', () => {
    const line = placeLine(
      { label: 'Sapopemba · São Paulo · SP', source: 'gps', capturedAt: '2026-12-14T09:13:00.000Z' },
      '2026-12-14T09:13:00.000Z',
    )
    expect(line).toContain('📍 Sapopemba')
    expect(line).toMatch(/14\/12\/2026/)
    expect(placeLine(undefined, '2026-12-14T09:13:00.000Z')).toContain('🕐 Lançado em')
  })

  it('endereço completo do OpenStreetMap: rua, número, bairro, cidade, UF', () => {
    expect(placeLabelFromNominatim({ address: {
      road: 'Rua Exemplo', house_number: '123', suburb: 'Sapopemba',
      city: 'São Paulo', state_code: 'BR-SP',
    } })).toBe('Rua Exemplo, 123 · Sapopemba · São Paulo · SP')
    // sem número devolvido, não inventa número
    expect(placeLabelFromNominatim({ address: { road: 'Av. Sapopemba', suburb: 'Sapopemba', city: 'São Paulo', state: 'São Paulo' } }))
      .toBe('Av. Sapopemba · Sapopemba · São Paulo · São Paulo')
    expect(placeLabelFromNominatim(null)).toBe('')
    expect(placeLabelFromNominatim({ display_name: 'Rua X, Sapopemba, São Paulo, SP, Brasil, 03900' }))
      .toBe('Rua X, Sapopemba, São Paulo, SP')
  })

  it('despesa mostra produto, valor, data, hora da adição e endereço', () => {
    const lines = expenseDetailLines({
      description: 'Gasolina', amountLabel: 'R$ 40,00', date: '2026-12-15',
      createdAt: '2026-12-15T05:30:00.000Z',
      place: { label: 'Rua Exemplo, 123 · Sapopemba · São Paulo · SP', source: 'gps', capturedAt: '2026-12-15T05:30:00.000Z' },
    })
    expect(lines.product).toBe('🛒 Produto: Gasolina')
    expect(lines.amount).toBe('💰 Valor: R$ 40,00')
    expect(lines.date).toBe('📅 Data: 15/12/2026')
    expect(lines.time).toContain('🕐 Hora da adição:')
    expect(lines.address).toBe('📍 Endereço: Rua Exemplo, 123 · Sapopemba · São Paulo · SP')
    const semEndereco = expenseDetailLines({
      description: 'Uber', amountLabel: 'R$ 23,50', date: '2026-12-15', createdAt: '2026-12-15T05:30:00.000Z',
    })
    expect(semEndereco.address).toContain('não registrado')
    expect(semEndereco.address).toContain('Editar')
  })

  it('carimba só lançamento novo e recente, nunca importação em massa', () => {
    const now = new Date('2026-12-14T09:13:00.000Z').getTime()
    const tx = (id: string, createdAt: string, type = 'despesa') => ({ id, type, createdAt })
    expect(freshTxsForPlace([], [tx('a', '2026-12-14T09:12:00.000Z')], now)).toHaveLength(1)
    expect(freshTxsForPlace([tx('a', '2026-12-14T09:12:00.000Z')], [tx('a', '2026-12-14T09:12:00.000Z')], now)).toHaveLength(0)
    expect(freshTxsForPlace([], [tx('old', '2026-12-13T00:00:00.000Z')], now)).toHaveLength(0)
    expect(freshTxsForPlace([], [1, 2, 3, 4].map((i) => tx(`i${i}`, '2026-12-14T09:12:00.000Z')), now)).toHaveLength(0)
    expect(freshTxsForPlace([], [tx('t', '2026-12-14T09:12:00.000Z', 'transferencia')], now)).toHaveLength(0)
  })
})
