import { describe, expect, it } from 'vitest'
import {
  SEED_ITEMS_2027, dailyGoal, debtInfo, debtsOf, dueDateFor, entryStatus,
  expectedIncomeCents, findDuplicate, generateEntries, incomeOutlook, monthSummary, planningCsv, seedPlanning,
} from './planning2027'
import { parseAmountBR, parseScanText } from './ocr'

const TODAY = '2026-12-13'

describe('Financial Planning 2027 — cadastro inicial', () => {
  const p = seedPlanning(null)
  const jan = monthSummary(p.entries, '2027-01', TODAY)
  it('19 lançamentos em janeiro, todos pendentes', () => {
    expect(SEED_ITEMS_2027).toHaveLength(19)
    expect(jan.count).toBe(19)
    expect(p.entries.filter((e) => e.month === '2027-01').every((e) => !e.paid)).toBe(true)
  })
  it('totais exatos: 7.273,45 / reservas 136 / apartamento 1.110 / faturas 2.800 / consórcio 280', () => {
    expect(jan.total).toBe(727345)
    expect(jan.reserves).toBe(13600)
    expect(jan.consumption).toBe(713745)
    expect(jan.apartment).toBe(111000)
    expect(jan.invoices).toBe(280000)
    expect(jan.consorcio).toBe(28000)
  })
  it('quinzenas 3.512,45 / 3.761', () => {
    expect(jan.firstHalf).toBe(351245)
    expect(jan.secondHalf).toBe(376100)
  })
})

describe('recorrência e parcelas', () => {
  const p = seedPlanning(null)
  it('gera 12 meses sem duplicar (idempotente)', () => {
    const again = generateEntries(p.items, p.entries)
    expect(again).toHaveLength(p.entries.length)
    expect(new Set(again.map((e) => e.id)).size).toBe(again.length)
    for (const m of ['2027-02', '2027-06', '2027-12'])
      expect(p.entries.some((e) => e.month === m)).toBe(true)
  })
  it('parcelas: CLT 11x586,45 até nov, César 3x200 e Shopee 3x190 até mar', () => {
    const debts = debtsOf(p)
    const by = Object.fromEntries(debts.map((d) => [d.name, d]))
    expect(by['Empréstimo consignado CLT']).toMatchObject({ remainingInstallments: 11, remainingCents: 645095, lastMonth: '2027-11' })
    expect(by['César']).toMatchObject({ remainingInstallments: 3, remainingCents: 60000, lastMonth: '2027-03' })
    expect(by['Shopee']).toMatchObject({ remainingInstallments: 3, remainingCents: 57000, lastMonth: '2027-03' })
    expect(debts.reduce((s, d) => s + d.remainingInstallments, 0)).toBe(17)
    expect(debts.reduce((s, d) => s + d.remainingCents, 0)).toBe(762095)
    // abril sem César/Shopee; dezembro sem CLT
    expect(monthSummary(p.entries, '2027-04', TODAY).total).toBe(727345 - 39000)
    expect(monthSummary(p.entries, '2027-12', TODAY).total).toBe(727345 - 97645)
  })
  it('quitação: pagar todas encerra e não gera novas', () => {
    const cesar = p.items.find((i) => i.name === 'César')!
    const paid = p.entries.map((e) => e.itemId === cesar.id ? { ...e, paid: true } : e)
    const info = debtInfo(cesar, paid)
    expect(info).toMatchObject({ quitada: true, remainingInstallments: 0, progressPct: 100 })
    expect(generateEntries(p.items, paid).filter((e) => e.itemId === cesar.id)).toHaveLength(3)
  })
  it('variáveis/editáveis aguardam confirmação nos meses seguintes', () => {
    const fev = p.entries.filter((e) => e.month === '2027-02')
    expect(fev.find((e) => e.name === 'iFood')?.needsConfirm).toBe(true)
    expect(fev.find((e) => e.name === 'Fatura Caixa')?.needsConfirm).toBe(true)
    expect(fev.find((e) => e.name === 'Netflix')?.needsConfirm).toBeFalsy()
    expect(entryStatus(fev.find((e) => e.name === 'iFood')!, TODAY)).toBe('aguardando')
  })
  it('dia inexistente cai no último dia do mês', () => {
    expect(dueDateFor('2027-02', 30)).toBe('2027-02-28')
    expect(dueDateFor('2027-01', 30)).toBe('2027-01-30')
  })
  it('status pago/vencido/agendado e totais recalculam', () => {
    const jan = p.entries.filter((e) => e.month === '2027-01')
    expect(entryStatus({ ...jan[0], paid: true }, TODAY)).toBe('pago')
    expect(entryStatus(jan[0], '2027-02-01')).toBe('vencido')
    expect(entryStatus({ ...jan[0], scheduled: true }, TODAY)).toBe('agendado')
    const paidEntries = p.entries.map((e) => e.id === jan[0].id ? { ...e, paid: true } : e)
    expect(monthSummary(paidEntries, '2027-01', TODAY).paid).toBe(jan[0].amountCents)
  })
  it('meta diária e duplicidade', () => {
    expect(dailyGoal(727400, 350000, 0, 0, 22)).toEqual({ remainingCents: 377400, perDayCents: Math.ceil(377400 / 22) })
    expect(dailyGoal(100000, 200000, 0, 0, 22).remainingCents).toBe(0)
    expect(findDuplicate(p.entries, 'Netflix', 5200, '2027-01')?.name).toBe('Netflix')
    expect(findDuplicate(p.entries, 'Padaria', 5200, '2027-01')).toBeUndefined()
  })
  it('CSV exporta com cabeçalho e valores', () => {
    const csv = planningCsv(p.entries, TODAY)
    expect(csv.split('\n')[0]).toContain('Vencimento')
    expect(csv).toContain('Cartão de Todos')
    expect(csv).toContain('35,00')
  })
  it('backup/restauração: seed não duplica dados restaurados', () => {
    const restored = seedPlanning(JSON.parse(JSON.stringify(p)))
    expect(restored.entries).toHaveLength(p.entries.length)
    expect(restored.items).toHaveLength(19)
  })
})

describe('scanner Gasparzinho — parser (nunca código bruto)', () => {
  it('lê caderno manuscrito transcrito: nome, valor e dia', () => {
    const items = parseScanText([
      'Cartao de Todos 35,00 dia 01',
      'Yes Fibra 84,00 10/01',
      'Evolucao de obra R$ 648,00 13/01/2027',
      'Netflix 52',
      'lixo ### @@ 12',
      'sem valor aqui',
    ].join('\n'))
    expect(items).toHaveLength(4)
    expect(items[0]).toMatchObject({ amountCents: 3500, dueDay: 1 })
    expect(items[1]).toMatchObject({ name: 'Yes Fibra', amountCents: 8400, dueDay: 10, category: 'Contas' })
    expect(items[2]).toMatchObject({ amountCents: 64800, dateISO: '2027-01-13', category: 'Apartamento' })
    expect(items[3]).toMatchObject({ name: 'Netflix', amountCents: 5200, category: 'Assinaturas' })
  })
  it('lê comprovante Pix: valor com milhar e data', () => {
    const items = parseScanText('Comprovante de transferencia\nValor R$ 3.200,00\n08/12/2026 Pix empresa')
    expect(items.some((i) => i.amountCents === 320000)).toBe(true)
  })
  it('foto ilegível devolve lista vazia (UI mostra formulário manual)', () => {
    expect(parseScanText('### @@@ ~~~\n123 456\n...')).toEqual([])
    expect(parseScanText('')).toEqual([])
  })
  it('parseAmountBR não inventa', () => {
    expect(parseAmountBR('1.900,00')).toBe(190000)
    expect(parseAmountBR('84,00')).toBe(8400)
    expect(parseAmountBR('abc')).toBe(0)
  })
})

describe('receita prevista editável', () => {
  it('soma salário + diárias + extras e cai para o campo antigo', () => {
    const p = seedPlanning(null)
    p.incomeDetailByMonth = { '2027-01': { salarioCents: 320000, diariasCents: 54000, extrasCents: 20000 } }
    expect(expectedIncomeCents(p, '2027-01')).toBe(394000)
    p.incomeByMonth = { '2027-02': 350000 }
    expect(expectedIncomeCents(p, '2027-02')).toBe(350000)
    expect(expectedIncomeCents(p, '2027-03')).toBe(0)
  })
  it('sem previsão não assusta; com previsão mostra sobra/falta', () => {
    expect(incomeOutlook(0, 0, 727400)).toMatchObject({ hasForecast: false, committedPct: 0 })
    expect(incomeOutlook(800000, 320000, 727400)).toMatchObject({ hasForecast: true, stillToReceiveCents: 480000, leftoverCents: 72600, committedPct: 91 })
  })
})
