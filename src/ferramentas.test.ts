import { describe, expect, it } from 'vitest'
import { TOOLS, analyzeIngredients, convertUnit, daysBetween, fakeNewsScore, fixText, haversineKm, moonPhase, splitBill, strongPassword, weatherCodeLabel, wordStats } from './ferramentas'

describe('ferramentas KR', () => {
  it('catálogo: ferramentas das imagens + 10 novas', () => {
    expect(TOOLS.length).toBeGreaterThanOrEqual(59)
    expect(TOOLS.filter((t) => t.nova)).toHaveLength(10)
    expect(new Set(TOOLS.map((t) => t.id)).size).toBe(TOOLS.length)
    for (const id of ['qr', 'clima', 'xadrez', 'fakenews', 'ingredientes', 'pomodoro', 'wifiqr']) {
      expect(TOOLS.some((t) => t.id === id)).toBe(true)
    }
  })
  it('conversor de medidas e temperatura', () => {
    expect(convertUnit('comprimento', 1, 'km', 'm')).toBe(1000)
    expect(convertUnit('peso', 1, 'kg', 'g')).toBe(1000)
    expect(convertUnit('temperatura', 100, '°C', '°F')).toBe(212)
    expect(convertUnit('temperatura', 32, '°F', '°C')).toBe(0)
  })
  it('lua, distância, texto, ingredientes, fake news', () => {
    const m = moonPhase(new Date('2026-12-15T12:00:00'))
    expect(m.illum).toBeGreaterThanOrEqual(0); expect(m.illum).toBeLessThanOrEqual(100)
    expect(haversineKm(-23.55, -46.63, -22.91, -43.17)).toBeGreaterThan(300) // SP→RJ
    expect(fixText('oi vc ta bem')).toContain('você')
    expect(analyzeIngredients('açúcar, leite, trigo').alerts.length).toBe(3)
    expect(fakeNewsScore([false, false, false, false, false]).verdict).toContain('🔴')
  })
  it('novas: dividir conta, datas, palavras, senha', () => {
    expect(splitBill(10000, 4, 10)).toEqual({ withTip: 11000, each: 2750 })
    expect(daysBetween('2026-12-15', '2026-12-25')).toBe(10)
    expect(wordStats('um dois três.').words).toBe(3)
    expect(strongPassword(16, () => 0)).toHaveLength(16)
    expect(weatherCodeLabel(0)).toContain('Céu limpo')
    expect(weatherCodeLabel(61)).toContain('Chuva')
    expect(weatherCodeLabel(95)).toContain('Tempestade')
  })
})
