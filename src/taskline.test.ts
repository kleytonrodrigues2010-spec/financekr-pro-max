import { describe, expect, it } from 'vitest'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'
import type { Tx } from './lib'
import {
  areaTotals, buildDiariaRecebida, cardAlerts, categoryBars, categoryCompare,
  centralReminders, compromissosPatrimonio, dueOnHoliday, heatmapMonth,
  holidayReminders, holidaysKR, importedToTxs, inQuietHours, keywordFrom,
  learnRule, monthGoal, monthReportText, nextBridge, nextDayOfMonth,
  nextHolidays, normalizeTaskLine, openInvoices, parseCSVExtrato, parseOFX,
  pendingDiarias, reviewQueue, suggestCategory, weekendCompare,
} from './taskline'

const tx = (p: Partial<Tx>): Tx => ({
  id: Math.random().toString(36).slice(2), type: 'despesa', description: 'Teste',
  category: 'Outros', amountCents: 1000, date: '2026-12-10', paid: true,
  createdAt: '2026-12-10T00:00:00.000Z', ...p,
})

describe('1. Feriados 2027 (imagem do Kleyton)', () => {
  it('bate com as 13 datas da imagem, facultativos separados', () => {
    const h = holidaysKR(2027)
    expect(h.map((x) => x.date)).toEqual([
      '2027-01-01', '2027-02-08', '2027-02-09', '2027-03-26', '2027-04-21',
      '2027-05-01', '2027-05-27', '2027-09-07', '2027-10-12', '2027-11-02',
      '2027-11-15', '2027-11-20', '2027-12-25',
    ])
    expect(h.find((x) => x.date === '2027-02-08')?.official).toBe(false)
    expect(h.find((x) => x.date === '2027-05-27')?.official).toBe(false)
    expect(h.find((x) => x.date === '2027-12-25')?.name).toBe('Natal')
  })
  it('contagem regressiva e lembretes 7/1/0 dias', () => {
    expect(nextHolidays('2026-12-15', 1)[0]).toMatchObject({ date: '2026-12-25', name: 'Natal', inDays: 10 })
    expect(holidayReminders('2026-12-24')[0].title).toContain('Amanhã é feriado: Natal')
    expect(holidayReminders('2026-12-25')[0].title).toContain('Hoje é feriado: Natal')
    expect(holidayReminders('2026-12-20')[0].title).toContain('em 5 dias')
  })
})

describe('2. Diária de feriado inteligente', () => {
  it('lista domingo/feriado recente sem resposta e sem diária', () => {
    const pend = pendingDiarias('2026-12-15', [], {})
    expect(pend.some((p) => p.date === '2026-12-13' && p.kind === 'domingo')).toBe(true)
    expect(pendingDiarias('2026-12-15', [], { '2026-12-13': 'folguei' })
      .some((p) => p.date === '2026-12-13')).toBe(false)
  })
  it('trabalhei gera diária + receita com id fixo (sem duplicar)', () => {
    const { rec, tx: receita } = buildDiariaRecebida('2026-12-25', 'Natal', 'feriado', 13500)
    expect(rec.amountCents).toBe(13500)
    expect(receita).toMatchObject({ type: 'receita', category: 'Trabalho', amountCents: 13500 })
    expect(buildDiariaRecebida('2026-12-25', 'Natal', 'feriado', 13500).tx.id).toBe(receita.id)
  })
})

describe('3+4. Revisar transações e aprender categoria', () => {
  it('fila só com sem categoria/Outros e não revisados', () => {
    const txs = [tx({ id: 'a', category: 'Outros' }), tx({ id: 'b', category: 'Moto' }), tx({ id: 'c', category: '' })]
    expect(reviewQueue(txs, ['c']).map((t) => t.id)).toEqual(['a'])
  })
  it('corrige 1 vez e aprende a regra', () => {
    expect(keywordFrom('Posto Shell gasolina')).toBe('posto')
    const rules = learnRule([], 'Posto Shell gasolina', 'Moto')
    expect(suggestCategory('POSTO Ipiranga', rules)).toBe('Moto')
    expect(learnRule(rules, 'Posto BR', 'Transporte')).toEqual([{ keyword: 'posto', category: 'Transporte' }])
  })
})

describe('5-10. Onde foi, calor, fim de semana, meta, comparação, áreas', () => {
  const txs = [
    tx({ category: 'Alimentação', amountCents: 167579, date: '2026-12-05' }), // sábado
    tx({ category: 'Alimentação', amountCents: 50000, date: '2026-12-07' }),
    tx({ category: 'Alimentação', amountCents: 100000, date: '2026-11-10' }),
    tx({ type: 'receita', category: 'Salário', amountCents: 320000, date: '2026-12-08' }),
    tx({ type: 'receita', category: 'Vendas', amountCents: 5000, date: '2026-12-09' }),
  ]
  it('barra amarela/vermelha conforme limite', () => {
    const bars = categoryBars(txs, '2026-12', { 'Alimentação': 200000 })
    expect(bars[0]).toMatchObject({ category: 'Alimentação', cents: 217579, status: 'passou', overCents: 17579 })
    expect(categoryBars(txs, '2026-12', {})[0].status).toBe('sem-meta')
  })
  it('mapa de calor: maior dia, média e níveis', () => {
    const heat = heatmapMonth(txs, '2026-12')
    expect(heat.maxDay).toMatchObject({ day: 5, cents: 167579, level: 4 })
    expect(heat.totalCents).toBe(217579)
    expect(heat.avgCents).toBe(108790)
  })
  it('fim de semana x semana', () => {
    const w = weekendCompare(txs, '2026-12')
    expect(w.weekendAvg).toBe(167579)
    expect(w.weekdayAvg).toBe(50000)
    expect(w.ratio).toBe(3.4)
  })
  it('meta do mês e quanto passou', () => {
    expect(monthGoal(txs, '2026-12', 200000)).toMatchObject({ pct: 109, overCents: 17579 })
  })
  it('mês anterior x agora', () => {
    const cmp = categoryCompare(txs, '2026-12').find((c) => c.category === 'Alimentação')!
    expect(cmp).toMatchObject({ cents: 217579, prevCents: 100000, deltaPct: 118 })
  })
  it('áreas sem misturar comissão com salário', () => {
    const areas = areaTotals(txs, '2026-12')
    expect(areas.find((a) => a.area === 'Trabalho')?.receitas).toBe(320000)
    expect(areas.find((a) => a.area === 'Achadinhos')?.receitas).toBe(5000)
  })
})

describe('12-14. Faturas, relatório e importar extrato sem senha', () => {
  it('próximo vencimento e alerta de fatura', () => {
    expect(nextDayOfMonth(17, '2026-12-15')).toBe('2026-12-17')
    expect(nextDayOfMonth(10, '2026-12-15')).toBe('2027-01-10')
    expect(nextDayOfMonth(31, '2027-02-01')).toBe('2027-02-28')
    const alerts = cardAlerts([{ id: 'c1', name: 'Caixa', closingDay: 10, dueDay: 17, limitCents: 0 }], '2026-12-15')
    expect(alerts[0]).toMatchObject({ due: '2026-12-17', inDays: 2 })
  })
  it('faturas abertas dos lançamentos Cartão X', () => {
    const inv = openInvoices([tx({ category: 'Cartão Caixa', amountCents: 136100, paid: false, dueDate: '2026-12-17' })], '2026-12-15')
    expect(inv[0]).toMatchObject({ category: 'Cartão Caixa', cents: 136100, inDays: 2 })
  })
  it('relatório esconde saldo quando pedido', () => {
    const txs = [tx({ type: 'receita', category: 'Salário', amountCents: 320000 })]
    expect(monthReportText(txs, '2026-12', true)).not.toContain('Saldo do mês')
    expect(monthReportText(txs, '2026-12', false)).toContain('Saldo do mês')
  })
  it('OFX e CSV viram lançamentos revisáveis, sem duplicar', () => {
    const ofx = parseOFX('<STMTTRN><DTPOSTED>20261210<TRNAMT>-201.43<MEMO>Posto Shell</STMTTRN><STMTTRN><DTPOSTED>20261211<TRNAMT>300.00<MEMO>Pix recebido</STMTTRN>')
    expect(ofx).toEqual([
      { date: '2026-12-10', description: 'Posto Shell', amountCents: 20143, type: 'despesa' },
      { date: '2026-12-11', description: 'Pix recebido', amountCents: 30000, type: 'receita' },
    ])
    const csv = parseCSVExtrato('data;descricao;valor\n10/12/2026;Mercado;-150,00')
    expect(csv[0]).toMatchObject({ date: '2026-12-10', amountCents: 15000, type: 'despesa' })
    const rules = learnRule([], 'Posto Shell', 'Moto')
    const { txs: novos, skipped } = importedToTxs(ofx, [], rules)
    expect(novos[0].category).toBe('Moto')
    expect(importedToTxs(ofx, novos, rules).skipped).toBe(2)
    expect(skipped).toBe(0)
  })
})

describe('17-20. Patrimônio, ponte, vencimento em feriado e central', () => {
  it('compromissos x patrimônio', () => {
    const r = compromissosPatrimonio([tx({ paid: false, amountCents: 50000 })], 100000, 20000, 0, 7353779, 0)
    expect(r.patrimonio).toBe(120000)
    expect(r.compromissos).toBe(7403779)
  })
  it('ponte: Tiradentes 2027 cai quarta, sem ponte; Corpus Christi quinta tem emenda sexta', () => {
    const bridge = nextBridge('2027-05-01')
    expect(bridge?.holiday.name).toBe('Corpus Christi')
    expect(bridge?.bridgeDay).toBe('2027-05-28')
  })
  it('vencimento no feriado avisa para antecipar', () => {
    const alerts = dueOnHoliday([tx({ description: 'Boleto', paid: false, dueDate: '2026-12-25' })], '2026-12-15')
    expect(alerts[0].title).toContain('vence em feriado (Natal)')
  })
  it('central junta feriado, diária pendente, fatura e meta', () => {
    const reminders = centralReminders({
      today: '2026-12-24', txs: [tx({ category: 'Alimentação', amountCents: 90000, date: '2026-12-10' })],
      diarias: [], answers: {}, monthGoalCents: 100000,
      cards: [{ id: 'c1', name: 'Santander', closingDay: 18, dueDay: 25, limitCents: 0 }],
    })
    const kinds = reminders.map((r) => r.kind)
    expect(kinds).toContain('feriado')
    expect(kinds).toContain('diaria')
    expect(kinds).toContain('fatura')
    expect(kinds).toContain('meta')
  })
  it('horário de silêncio no trabalho', () => {
    expect(inQuietHours(new Date('2026-12-15T10:00:00'), '08:00', '22:00')).toBe(true)
    expect(inQuietHours(new Date('2026-12-15T06:30:00'), '08:00', '22:00')).toBe(false)
  })
  it('normalize completa estado antigo', () => {
    expect(normalizeTaskLine(undefined).quietStart).toBe('08:00')
    expect(normalizeTaskLine({ monthGoalCents: 500 }).monthGoalCents).toBe(500)
  })
})

describe('6b. Mapa de calor enquadrado no iPhone (sábado visível)', () => {
  it('7 colunas minmax(0,1fr), dia sem padding lateral que estoura a tela', () => {
    const css: string = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
    const tela: string = readFileSync(new URL('./TaskLine.tsx', import.meta.url), 'utf8')
    expect(css).toContain('.heatmap-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))')
    expect(css).toContain('.heatmap-day{display:flex')
    expect(css).toContain('min-width:0;max-width:100%;min-height:48px;padding:5px 1px')
    expect(tela).toContain('className="heatmap-grid"')
    expect(tela).toContain('className="heatmap-day"')
    expect(tela).not.toContain("gridTemplateColumns: 'repeat(7, 1fr)'")
  })
})
