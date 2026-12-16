import { describe, expect, it } from 'vitest'
import {
  MONETIZACAO_KEY, SALE_IDEAS, brlToUsdCents, contentTotals, defaultMonetizacao,
  goalProgress, loadMonetizacao, normalizeMonetizacao, parseRate, planLate,
  saleCommissionCents, salesTotals, saveMonetizacao, upcomingPlans, usdToBrlCents,
  type ContentEarning, type SaleRecord,
} from './monetizacao'

const earning = (p: Partial<ContentEarning>): ContentEarning => ({
  id: 'e1', format: 'reels', platform: 'Instagram', title: 'x', date: '2026-12-10',
  currency: 'USD', amountCents: 1000, status: 'pendente', ...p,
})
const sale = (p: Partial<SaleRecord>): SaleRecord => ({
  id: 's1', date: '2026-12-10', product: 'app', channel: 'app', qty: 1,
  grossCents: 4700, commissionPct: 0, commissionCents: 0, status: 'pendente', ...p,
})

describe('monetização — início vazio, sem ganho inventado', () => {
  it('estado padrão não tem nenhum ganho/venda/meta', () => {
    const s = defaultMonetizacao()
    expect(s.earnings).toEqual([]); expect(s.sales).toEqual([])
    expect(s.goals).toEqual([]); expect(s.plans).toEqual([])
    expect(contentTotals([], s.usdBrlRate, '2026-12').totalBrlCents).toBe(0)
    expect(salesTotals([], '2026-12').commissionCents).toBe(0)
  })
  it('ideias não prometem ganho', () => {
    const text = SALE_IDEAS.map((i) => `${i.title} ${i.hook} ${i.cta}`).join(' ').toLowerCase()
    expect(text).not.toMatch(/garant|promet|fique rico|ganhe r\$|renda garantida/)
    expect(SALE_IDEAS.some((i) => i.category === 'app')).toBe(true)
    expect(SALE_IDEAS.some((i) => i.category === 'afiliado')).toBe(true)
  })
})

describe('conversão USD/BRL editável', () => {
  it('converte nos dois sentidos com a cotação dele', () => {
    expect(usdToBrlCents(1000, 5.25)).toBe(5250) // US$10 = R$52,50
    expect(brlToUsdCents(5250, 5.25)).toBe(1000)
    expect(usdToBrlCents(1000, 0)).toBe(5000) // cotação inválida cai no padrão editável
  })
  it('lê cotação escrita em pt-BR', () => {
    expect(parseRate('5,25')).toBe(5.25)
    expect(parseRate('R$ 5,10')).toBe(5.1)
    expect(parseRate('abc')).toBe(0)
  })
})

describe('ganhos de conteúdo', () => {
  it('soma por formato, recebido x pendente e mês, convertendo USD', () => {
    const t = contentTotals([
      earning({ id: 'a', format: 'reels', currency: 'USD', amountCents: 1000, status: 'recebido' }),
      earning({ id: 'b', format: 'stories', currency: 'BRL', amountCents: 2000, status: 'pendente' }),
      earning({ id: 'c', format: 'fotos', currency: 'BRL', amountCents: 3000, status: 'confirmado', date: '2026-11-01' }),
    ], 5, '2026-12')
    expect(t.totalBrlCents).toBe(5000 + 2000 + 3000)
    expect(t.receivedBrlCents).toBe(5000)
    expect(t.pendingBrlCents).toBe(5000)
    expect(t.totalUsdCents).toBe(1000)
    expect(t.byFormatBrl).toEqual({ reels: 5000, stories: 2000, fotos: 3000, outro: 0 })
    expect(t.monthBrlCents).toBe(7000)
  })
})

describe('vendas e comissões', () => {
  it('comissão por % considera quantidade; manual usa o valor lançado', () => {
    expect(saleCommissionCents(sale({ grossCents: 4700, qty: 2, commissionPct: 50 }))).toBe(4700)
    expect(saleCommissionCents(sale({ commissionCents: 470 }))).toBe(470)
    expect(saleCommissionCents(sale({ commissionCents: 470, status: 'cancelada' }))).toBe(0)
  })
  it('totais separam pendente/aprovada/paga e ignoram cancelada', () => {
    const t = salesTotals([
      sale({ id: 'a', commissionCents: 1000, status: 'paga' }),
      sale({ id: 'b', commissionCents: 2000, status: 'aprovada' }),
      sale({ id: 'c', commissionCents: 3000, status: 'pendente', date: '2026-11-05' }),
      sale({ id: 'd', commissionCents: 9999, status: 'cancelada' }),
    ], '2026-12')
    expect(t).toMatchObject({ paidCents: 1000, approvedCents: 2000, pendingCents: 3000, commissionCents: 6000, count: 3, monthCommissionCents: 3000 })
  })
})

describe('metas e calendário', () => {
  it('meta anda só com recebido/pago', () => {
    const content = contentTotals([earning({ amountCents: 1000, status: 'recebido' }), earning({ id: 'x', amountCents: 9000, status: 'pendente' })], 5, '2026-12')
    const sales = salesTotals([sale({ commissionCents: 5000, status: 'paga' }), sale({ id: 'y', commissionCents: 7000, status: 'pendente' })], '2026-12')
    const g = goalProgress({ id: 'g', title: 'meta', targetCents: 20000, base: 'geral' }, content, sales)
    expect(g.currentCents).toBe(5000 + 5000)
    expect(g.pct).toBe(50)
    expect(g.done).toBe(false)
    expect(goalProgress({ id: 'g', title: 'm', targetCents: 10000, base: 'geral' }, content, sales).done).toBe(true)
  })
  it('próximos conteúdos excluem postados e marcam atraso', () => {
    const plans = [
      { id: '1', date: '2026-12-20', format: 'reels' as const, platform: '', title: 'depois', status: 'ideia' as const },
      { id: '2', date: '2026-12-01', format: 'fotos' as const, platform: '', title: 'atrasado', status: 'gravado' as const },
      { id: '3', date: '2026-12-05', format: 'stories' as const, platform: '', title: 'feito', status: 'postado' as const },
    ]
    expect(upcomingPlans(plans, '2026-12-16').map((p) => p.id)).toEqual(['2', '1'])
    expect(planLate(plans[1], '2026-12-16')).toBe(true)
    expect(planLate(plans[2], '2026-12-16')).toBe(false)
  })
})

describe('normalize + localStorage', () => {
  it('limpa lixo sem apagar o que é válido', () => {
    const s = normalizeMonetizacao({
      usdBrlRate: -3,
      earnings: [{ id: 'a', format: 'xyz', currency: 'EUR', amountCents: -50, status: '??', date: 'ontem' }, null, 'lixo'],
      sales: [{ id: 'b', commissionPct: 250, qty: 0 }],
      goals: 'não é lista',
    })
    expect(s.usdBrlRate).toBe(5)
    expect(s.earnings).toHaveLength(1)
    expect(s.earnings[0]).toMatchObject({ format: 'reels', currency: 'BRL', amountCents: 0, status: 'pendente', date: '' })
    expect(s.sales[0]).toMatchObject({ commissionPct: 0, qty: 1 })
    expect(s.goals).toEqual([])
    expect(normalizeMonetizacao(null)).toEqual(defaultMonetizacao())
  })
  it('salva e carrega do storage; corrompido volta vazio', () => {
    const mem = new Map<string, string>()
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v) } }
    const state = { ...defaultMonetizacao(), usdBrlRate: 5.25, earnings: [earning({})] }
    expect(saveMonetizacao(state, store)).toBe(true)
    expect(mem.has(MONETIZACAO_KEY)).toBe(true)
    expect(loadMonetizacao(store)).toEqual(state)
    mem.set(MONETIZACAO_KEY, '{quebrado')
    expect(loadMonetizacao(store)).toEqual(defaultMonetizacao())
  })
})
