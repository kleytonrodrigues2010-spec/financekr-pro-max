import { describe, expect, it } from 'vitest'
import { mergeInboxEntries, payloadToTx, type InboxRow } from './sync'
import { emptyMaster } from './master'
import type { AppData } from './lib'

const baseData = (): AppData => ({
  accounts: [],
  pots: [],
  txs: [
    {
      id: 'tx-existente', type: 'despesa', description: 'Gasolina', category: 'Moto',
      amountCents: 4000, date: '2026-12-08', paid: true, createdAt: '2026-12-08T13:25:55.000Z',
    },
  ],
})

const row = (kind: 'tx' | 'vale', payload: unknown, id = `inbox-${Math.random()}`): InboxRow =>
  ({ id, kind, payload })

describe('ponte WhatsApp → app (merge da caixa de entrada)', () => {
  it('lançamento novo entra sem apagar o que já existe', () => {
    const r = mergeInboxEntries({ data: baseData(), master: emptyMaster }, [
      row('tx', { type: 'despesa', description: 'Almoço', category: 'Alimentação', amountCents: 3000, date: '2026-12-13', paid: true }),
    ])
    expect(r.addedTxs).toBe(1)
    expect(r.data.txs).toHaveLength(2)
    expect(r.data.txs[0]).toMatchObject({ description: 'Almoço', amountCents: 3000, category: 'Alimentação' })
    expect(r.data.txs[1].id).toBe('tx-existente')
  })

  it('anti-duplicata por id: mesmo id não entra de novo', () => {
    const r = mergeInboxEntries({ data: baseData(), master: emptyMaster }, [
      row('tx', { id: 'tx-existente', type: 'despesa', description: 'Outra coisa', category: 'Outros', amountCents: 9999, date: '2026-12-09', paid: true }),
    ])
    expect(r.addedTxs).toBe(0)
    expect(r.skipped).toBe(1)
    expect(r.data.txs).toHaveLength(1)
  })

  it('anti-duplicata por descrição|valor|data (mesma regra da importação)', () => {
    const r = mergeInboxEntries({ data: baseData(), master: emptyMaster }, [
      row('tx', { type: 'despesa', description: 'Gasolina', category: 'Transporte', amountCents: 4000, date: '2026-12-08', paid: true }),
    ])
    expect(r.addedTxs).toBe(0)
    expect(r.skipped).toBe(1)
    expect(r.data.txs).toHaveLength(1)
    // mesma descrição e valor em outro dia é lançamento novo, entra
    const r2 = mergeInboxEntries({ data: baseData(), master: emptyMaster }, [
      row('tx', { type: 'despesa', description: 'Gasolina', category: 'Moto', amountCents: 4000, date: '2026-12-14', paid: true }),
    ])
    expect(r2.addedTxs).toBe(1)
  })

  it('dois itens iguais na mesma leva: só o primeiro entra', () => {
    const payload = { type: 'despesa', description: 'Gasolina', category: 'Moto', amountCents: 3000, date: '2026-12-08', paid: true }
    const r = mergeInboxEntries({ data: baseData(), master: emptyMaster }, [row('tx', payload), row('tx', payload)])
    expect(r.addedTxs).toBe(1)
    expect(r.skipped).toBe(1)
  })

  it('payload quebrado é ignorado, não quebra o merge', () => {
    const r = mergeInboxEntries({ data: baseData(), master: emptyMaster }, [
      row('tx', { description: 'Sem valor' }),
      row('tx', null),
      row('vale', { date: '2026-12-13' }),
    ])
    expect(r.addedTxs).toBe(0)
    expect(r.addedVales).toBe(0)
    expect(r.skipped).toBe(3)
    expect(r.data.txs).toHaveLength(1)
  })

  it('vale novo entra na Empresa descontando no mês seguinte', () => {
    const r = mergeInboxEntries({ data: baseData(), master: emptyMaster }, [
      row('vale', { date: '2026-12-14', amountCents: 3500, notes: 'Vale almoço — WhatsApp.' }),
    ])
    expect(r.addedVales).toBe(1)
    expect(r.master.ultragaz.vales[0]).toMatchObject({
      date: '2026-12-14', amountCents: 3500, discountMonth: '2027-01', status: 'a-descontar',
    })
    expect(r.valeWarnings).toHaveLength(0)
  })

  it('vale mesmo dia+valor do que já existe não duplica', () => {
    // emptyMaster já traz o vale de R$ 30 de 13/12/2026
    const r = mergeInboxEntries({ data: baseData(), master: emptyMaster }, [
      row('vale', { date: '2026-12-13', amountCents: 3000, notes: 'Vale — WhatsApp.' }),
    ])
    expect(r.addedVales).toBe(0)
    expect(r.skipped).toBe(1)
    expect(r.master.ultragaz.vales).toHaveLength(1)
  })

  it('vale mesmo dia com valor diferente entra separado e avisa p/ confirmar', () => {
    // caso real: vale R$ 30 já no app e vale almoço R$ 35 do papelzinho
    const r = mergeInboxEntries({ data: baseData(), master: emptyMaster }, [
      row('vale', { date: '2026-12-13', amountCents: 3500, notes: 'Vale almoço — foto @KR.' }),
    ])
    expect(r.addedVales).toBe(1)
    expect(r.master.ultragaz.vales).toHaveLength(2)
    expect(r.master.ultragaz.vales[0].amountCents).toBe(3500)
    expect(r.master.ultragaz.vales[1].amountCents).toBe(3000)
    expect(r.valeWarnings).toHaveLength(1)
    expect(r.valeWarnings[0]).toContain('13/12/2026')
  })

  it('payloadToTx completa padrões seguros', () => {
    const tx = payloadToTx({ amountCents: 1234 })
    expect(tx).toMatchObject({ type: 'despesa', category: 'Outros', amountCents: 1234, paid: true })
    expect(tx?.id).toBeTruthy()
    expect(payloadToTx({ amountCents: 0 })).toBeNull()
    expect(payloadToTx('texto')).toBeNull()
  })
})
