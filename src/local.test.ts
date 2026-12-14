import { describe, expect, it } from 'vitest'
import { freshTxsForPlace, placeLabelFromGeocode, placeLine } from './local'

describe('local automático do lançamento', () => {
  it('monta nome do lugar bairro · cidade · UF', () => {
    expect(placeLabelFromGeocode({ locality: 'Sapopemba', city: 'São Paulo', principalSubdivisionCode: 'BR-SP' }))
      .toBe('Sapopemba · São Paulo · SP')
    expect(placeLabelFromGeocode({ city: 'São Paulo', principalSubdivision: 'São Paulo' })).toBe('São Paulo · São Paulo')
    expect(placeLabelFromGeocode(null)).toBe('')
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
