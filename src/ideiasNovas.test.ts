import { describe, expect, it } from 'vitest'
import {
  cleanPixKey, crc16, maskPixKey, parsePixKeysImport, pixKeyType,
  pixPayload, qrMatrix, qrVersionFor,
} from './pixqr'
import {
  bairroRanking, decisionReviewDue, findDuplicates, gasRanking,
  normalizeIdeiasNovas, overtimeAdvice, perHourCents, timerElapsedSec, weekChances,
} from './ideiasNovas'
import type { Tx } from './lib'

describe('QR Pix (BR Code)', () => {
  it('monta payload sem valor (quem paga digita) com CRC válido', () => {
    const p = pixPayload({ key: '11940177709', name: 'KLEYTON RODRIGUES', city: 'SAO PAULO' })
    expect(p.startsWith('000201')).toBe(true)
    expect(p).toContain('br.gov.bcb.pix')
    expect(p).toContain('011111940177709')
    expect(p).not.toContain('54') // sem campo de valor
    expect(p.slice(-8, -4)).toBe('6304')
    expect(crc16(p.slice(0, -4))).toBe(p.slice(-4))
  })
  it('com valor, nome sem acento e limitado', () => {
    const p = pixPayload({ key: 'a@b.co', name: 'Kleyton dos Santos Rodrigues Júnior', city: 'São Paulo SP Brasil', amountCents: 15000 })
    expect(p).toContain('5406150.00')
    expect(p).toContain('5925KLEYTON DOS SANTOS RODRIG')
    expect(crc16(p.slice(0, -4))).toBe(p.slice(-4))
  })
  it('sem chave não gera payload', () => {
    expect(pixPayload({ key: ' ', name: 'KR', city: 'SP' })).toBe('')
  })
  it('importação privada: código JSON com as 7 contas, nome e cidade', () => {
    const parsed = parsePixKeysImport(JSON.stringify({
      app: 'financekr-pix-import', nome: 'KLEYTON RODRIGUES', cidade: 'SAO PAULO',
      chaves: {
        'mercado-pago': 'mp@teste.com', nubank: '+5511999990000',
        inter: 'inter@teste.com', picpay: '123e4567-e89b-12d3-a456-426614174000',
        caixa: 'caixa@teste.com', santander: 'santander@teste.com', itau: 'itau@teste.com',
      },
    }))!
    expect(Object.keys(parsed.keys)).toHaveLength(7)
    expect(parsed.keys.nubank).toBe('+5511999990000')
    expect(parsed.name).toBe('KLEYTON RODRIGUES')
    // aliases que a Pipa pode mandar
    const alias = parsePixKeysImport('{"pixKeys":{"Mercado Pago":"a@b.co","Nu":"c@d.co","Banco Inter":"e@f.co","Pic Pay":"g@h.co","Caixa Econômica":"i@j.co","Banco Santander":"k@l.co","Itaú":"m@n.co"}}')!
    expect(Object.keys(alias.keys).sort()).toEqual(['caixa', 'inter', 'itau', 'mercado-pago', 'nubank', 'picpay', 'santander'])
  })
  it('importação privada: linhas "Banco: chave" coladas', () => {
    const parsed = parsePixKeysImport('Mercado Pago: mp@teste.com\nNubank = +5511999990000\nInter: inter@teste.com\nCaixa: caixa@teste.com\nSantander: santander@teste.com')!
    expect(parsed.keys['mercado-pago']).toBe('mp@teste.com')
    expect(parsed.keys.inter).toBe('inter@teste.com')
    expect(parsed.keys.caixa).toBe('caixa@teste.com')
    expect(parsed.keys.santander).toBe('santander@teste.com')
    expect(parsed.keys.picpay).toBeUndefined()
  })
  it('importação recusa modelo/lixo e não inventa chave', () => {
    expect(parsePixKeysImport('{"chaves":{"nubank":"COLE-AQUI-SUA-CHAVE"}}')).toBeNull()
    expect(parsePixKeysImport('texto qualquer sem banco')).toBeNull()
    expect(cleanPixKey(' chave com espacos ')).toBe('')
    expect(cleanPixKey('x'.repeat(78))).toBe('')
  })
  it('tipo e máscara da chave para conferir sem expor', () => {
    expect(pixKeyType('kleyton@teste.com')).toBe('e-mail')
    expect(maskPixKey('kleyton@teste.com')).toBe('k•••@teste.com')
    expect(pixKeyType('+5511999997709')).toBe('celular')
    expect(maskPixKey('+5511999997709')).toBe('•••7709')
    expect(pixKeyType('123e4567-e89b-12d3-a456-426614174000')).toBe('aleatória')
    expect(maskPixKey('123e4567-e89b-12d3-a456-426614174000')).toBe('123e•••4000')
  })
  it('matriz QR tem tamanho da versão e cantos de localização', () => {
    const p = pixPayload({ key: 'kleyton.rodrigues2010@gmail.com', name: 'KLEYTON RODRIGUES', city: 'SAO PAULO' })
    const v = qrVersionFor(p)
    const m = qrMatrix(p)!
    expect(m.length).toBe(v * 4 + 17)
    expect(m[0][0]).toBe(true); expect(m[0][6]).toBe(true); expect(m[6][0]).toBe(true)
    expect(m[1][1]).toBe(false)
    expect(qrMatrix('x'.repeat(500))).toBeNull()
  })
})

const tx = (id: string, description: string, amountCents: number, date: string): Tx => ({
  id, type: 'despesa', description, category: 'Teste', amountCents, date, paid: true, createdAt: date,
})

describe('10 Ideias Novas', () => {
  it('gasolina: mais barato e economia por tanque', () => {
    const r = gasRanking([
      { id: '1', station: 'A', place: '', priceCents: 589, date: '2026-12-15' },
      { id: '2', station: 'B', place: '', priceCents: 619, date: '2026-12-15' },
    ], 40)
    expect(r.best?.station).toBe('A')
    expect(r.savingPerTankCents).toBe(1200)
  })
  it('duplicada: mesmo valor e descrição parecida em até 3 dias', () => {
    const dups = findDuplicates([
      tx('1', 'Netflix assinatura', 3990, '2026-12-10'),
      tx('2', 'Netflix assinatura', 3990, '2026-12-11'),
      tx('3', 'Mercado compra', 3990, '2026-12-11'),
      tx('4', 'Netflix assinatura', 3990, '2026-11-10'),
    ])
    expect(dups).toHaveLength(1)
    expect(dups[0].daysApart).toBe(1)
  })
  it('bairros: lucro por hora tirando deslocamento', () => {
    const r = bairroRanking([
      { id: '1', bairro: 'Mooca', receivedCents: 20000, minutes: 240, travelCents: 2000, date: '2026-12-15' },
      { id: '2', bairro: 'Sapopemba', receivedCents: 18000, minutes: 300, travelCents: 0, date: '2026-12-15' },
    ])
    expect(r[0].bairro).toBe('Mooca')
    expect(r[0].perHourCents).toBe(4500)
  })
  it('cronômetro soma tempo correndo e valor/hora', () => {
    const started = new Date(Date.now() - 3600_000).toISOString()
    expect(timerElapsedSec({ label: '', startedAt: started, accumulatedSec: 60, running: true })).toBeGreaterThanOrEqual(3660)
    expect(perHourCents(18000, 360)).toBe(3000)
  })
  it('decisão pede revisão depois de 7 dias', () => {
    const d = { id: '1', title: 'Tênis', amountCents: 30000, reason: '', date: '2026-12-01', review: '' as const }
    expect(decisionReviewDue(d, '2026-12-07')).toBe(false)
    expect(decisionReviewDue(d, '2026-12-08')).toBe(true)
  })
  it('semana marca domingo/feriado como chance', () => {
    const w = weekChances('2026-12-21') // segunda; domingo 27/12 na janela
    expect(w).toHaveLength(7)
    expect(w.some((d) => d.chance)).toBe(true)
    expect(weekChances('2026-12-25')[0].label).toContain('Natal')
  })
  it('hora extra alerta sono curto', () => {
    expect(overtimeAdvice(18000, 6, 5).tired).toBe(true)
    expect(overtimeAdvice(18000, 6, 8).perHourCents).toBe(3000)
  })
  it('normalize completa estado antigo sem perder chaves', () => {
    const s = normalizeIdeiasNovas({ pixKeys: { nubank: 'chave-teste' } })
    expect(s.pixKeys.nubank).toBe('chave-teste')
    expect(s.gas).toEqual([])
    expect(s.tankLiters).toBe(40)
  })
})
