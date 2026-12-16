import { describe, expect, it } from 'vitest'
import { KR_CATALOG, emptyKrClean, krOrdersFromAdminState, krQuoteText, krQuoteTotalCents, krTravelCents, krWhatsAppPicker, mergeKrOrders, normalizeKrClean, normalizeKrOrder } from './krclean'
import { krQuotePdfBase64 } from './KrClean'

const order = () => normalizeKrOrder({ id: 'o1', client: 'Maria', date: '2026-12-20', start: '08:00', items: { quarto: 2, banheiro: 1, inexistente: 5 }, travelCents: 1060 })!

describe('KR Clean Express', () => {
  it('catálogo 29 ambientes + 29 extras', () => {
    expect(KR_CATALOG.filter((i) => !i.extra)).toHaveLength(29)
    expect(KR_CATALOG.filter((i) => i.extra)).toHaveLength(29)
  })
  it('orçamento soma itens + deslocamento e ignora item inválido', () => {
    expect(krQuoteTotalCents(order())).toBe(2500 * 2 + 3500 + 1060)
  })
  it('deslocamento grátis até o limite, ida+volta depois', () => {
    expect(krTravelCents(3, emptyKrClean.travel)).toBe(0)
    expect(krTravelCents(8, emptyKrClean.travel)).toBe(1060)
  })
  it('WhatsApp do orçamento escolhe a pessoa, sem número fixo', () => {
    const url = krWhatsAppPicker(krQuoteText(order(), 'Kleyton Rodrigues'))
    expect(url.startsWith('https://api.whatsapp.com/send?text=')).toBe(true)
    expect(url).not.toMatch(/phone=|wa\.me\/\d/)
    expect(decodeURIComponent(url)).toContain('Maria')
  })
  it('PDF do orçamento é PDF de verdade', () => {
    expect(atob(krQuotePdfBase64('Orcamento', ['Total: R$ 100']))).toContain('%PDF-1.4')
  })
  it('pedidos do proxy não duplicam nem apagam trabalho local', () => {
    const local = [{ ...order(), status: 'concluido' as const, receivedCents: 9000 }]
    const remote = krOrdersFromAdminState({ requests: [{ id: 'o1', day: '2026-12-20', created: '2026-12-16T10:00:00Z', payload: { client: 'Maria', phone: '11999998888', address: 'Rua X', date: '2026-12-20', start: '08:00', items: { quarto: 2 } } }],
      quotes: [{ request_id: 'o1', token: 'a'.repeat(32), status: 'accepted', expires: '2026-12-23', payload: { total: 95.6, travel: 10.6 } }],
      reviews: [{ record_id: 'o1', token: 'b'.repeat(32), stars: 5, comment: 'Ótimo' }] })
    const merged = mergeKrOrders(local, remote)
    expect(merged).toHaveLength(1)
    expect(merged[0].status).toBe('concluido')
    expect(merged[0].receivedCents).toBe(9000)
    expect(merged[0].stars).toBe(5)
  })
  it('estado antigo abre vazio sem quebrar', () => {
    expect(normalizeKrClean(undefined).orders).toEqual([])
    expect(normalizeKrClean({ orders: [order()] } as never).orders).toHaveLength(1)
  })
})
