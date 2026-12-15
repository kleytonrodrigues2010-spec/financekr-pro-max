import { describe, expect, it } from 'vitest'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'
import {
  groupInvoiceForecast, invoiceForecastByMonth, monthLabelKR,
  normalizeInvoiceForecast, parseInvoiceForecastImport,
} from './faturas'

// Valores FICTÍCIOS de teste — os valores reais do Kleyton nunca vão no código.
const fake = [
  { card: 'Cartão A', month: '2027-02', dueDate: '2027-02-10', cents: 20000, status: 'previsao' },
  { card: 'Cartão A', month: '2027-01', dueDate: '2027-01-10', cents: 30000, status: 'aberta', items: ['Parcela exemplo'] },
  { card: 'Cartão B', month: '2027-01', dueDate: '2027-01-20', cents: 10000, status: 'paga' },
  { card: '', month: '2027-01', cents: 999 },
  { card: 'Cartão C', month: '2027-13', cents: 999 },
  { card: 'Cartão C', month: '2027-03', cents: -5 },
]

describe('Previsão de faturas (importação privada)', () => {
  it('normaliza, descarta inválidos e ordena por cartão/mês', () => {
    const entries = normalizeInvoiceForecast(fake)
    expect(entries).toHaveLength(3)
    expect(entries.map((e) => `${e.card} ${e.month}`)).toEqual([
      'Cartão A 2027-01', 'Cartão A 2027-02', 'Cartão B 2027-01',
    ])
  })
  it('aceita o código privado e rejeita texto qualquer', () => {
    const code = JSON.stringify({ app: 'financekr-faturas-import', faturas: fake,
      limites: [{ card: 'Cartão A', availableCents: 12345, note: 'exemplo' },
        { card: 'Cartão B', limitCents: 500000 }] })
    const parsed = parseInvoiceForecastImport(code)
    expect(parsed?.entries).toHaveLength(3)
    expect(parsed?.limits).toEqual([
      { card: 'Cartão A', limitCents: undefined, availableCents: 12345, note: 'exemplo' },
      { card: 'Cartão B', limitCents: 500000, availableCents: undefined, note: undefined },
    ])
    expect(parseInvoiceForecastImport('oi')).toBeNull()
    expect(parseInvoiceForecastImport(JSON.stringify({ app: 'outro', faturas: fake }))).toBeNull()
  })
  it('agrupa por cartão e soma mês a mês', () => {
    const entries = normalizeInvoiceForecast(fake)
    const groups = groupInvoiceForecast(entries)
    expect(groups[0].totalCents).toBe(50000)
    expect(invoiceForecastByMonth(entries)).toEqual([
      { month: '2027-01', cents: 40000 }, { month: '2027-02', cents: 20000 },
    ])
    expect(monthLabelKR('2027-01')).toBe('jan/2027')
  })
  it('tela achável no card de Faturas, sem valores reais no código', () => {
    const tela = readFileSync(new URL('./FaturasPrevisao.tsx', import.meta.url), 'utf8')
    const taskline = readFileSync(new URL('./TaskLine.tsx', import.meta.url), 'utf8')
    expect(tela).toContain('Previsão de faturas')
    expect(tela).toContain('Importar previsão de faturas')
    expect(tela).toContain('Limite disponível')
    expect(taskline).toContain('<FaturasPrevisao')
  })
})
