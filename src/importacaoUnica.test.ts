import { describe, expect, it } from 'vitest'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'
import { applyImportacaoUnica, parseImportacaoUnica } from './importacaoUnica'
import { seedCarteira } from './carteira'
import { emptyMaster } from './master'
import { seedPlanning } from './planning2027'
import type { AppData } from './lib'

// Valores FALSOS de teste — os reais vivem só no arquivo privado dele.
const arquivo = JSON.stringify({
  app: 'financekr-importacao-unica', version: 1,
  carteira: { app: 'financekr-carteira-import', accounts: [{ id: 'fisica', saldoCents: 111 }, { id: 'nubank', saldoCents: 222 }] },
  pix: { app: 'financekr-pix-import', nome: 'TESTE', cidade: 'SAO PAULO', chaves: { nubank: 'teste@teste.com' } },
  faturas: { faturas: [{ card: 'Cartão Teste', month: '2027-01', dueDate: '2027-01-10', cents: 333, status: 'previsao' }], limites: [{ card: 'Cartão Teste', limitCents: 999 }] },
  lancamentos: [{ id: 'seg-teste-1', type: 'receita', description: 'Benefício teste 1/2', category: 'Benefícios', amountCents: 444, date: '2027-01-25', paid: false, createdAt: '2027-01-01T00:00:00.000Z' }],
  consignado: { amountCents: 555, installments: 3, dueDay: 2, startMonth: '2027-01', note: 'teste' },
  dividas: [{ id: 'p27-teste', name: 'Empréstimo Teste', category: 'Contas', amountCents: 777, installments: 12, dueDay: 20, startMonth: '2027-01', note: 'teste' },
    { id: 'p27-cesar', name: 'César', category: 'Outros', amountCents: 20000, installments: 3, dueDay: 10, startMonth: '2027-01' }],
  apartamento: { obraProgressoPct: 11.11, obraProgressoData: '2026-12-14',
    encargos: [{ date: '2026-12-13', paidCents: 888, dueCents: 800 }],
    evolucaoEstimativa: { month: '2027-01', amountCents: 999, minCents: 900, maxCents: 1000, dueDay: 13 } },
})

const base = () => ({
  data: { accounts: [], txs: [], pots: [] } as AppData,
  carteira: seedCarteira(), master: structuredClone(emptyMaster), planning: seedPlanning(null),
})
let n = 0; const makeId = () => `id-${++n}`

describe('importação privada única', () => {
  it('lê o arquivo combinado e recusa formato errado', () => {
    const imp = parseImportacaoUnica(arquivo)!
    expect(imp.carteira).toHaveLength(2)
    expect(imp.pixKeys.nubank).toBe('teste@teste.com')
    expect(imp.faturas).toHaveLength(1)
    expect(imp.txs).toHaveLength(1)
    expect(imp.consignado?.installments).toBe(3)
    expect(imp.dividas).toHaveLength(2)
    expect(parseImportacaoUnica('{"app":"outro"}')).toBeNull()
    expect(parseImportacaoUnica('não é json')).toBeNull()
  })

  it('aplica tudo e reimportar NÃO duplica nada', () => {
    const imp = parseImportacaoUnica(arquivo)!
    const um = applyImportacaoUnica(base(), imp, '2026-12-15', makeId)
    expect(um.carteira.accounts.find((a) => a.id === 'fisica')?.saldoCents).toBe(111)
    expect(um.master.ideiasNovas.pixKeys.nubank).toBe('teste@teste.com')
    expect(um.master.taskline.invoiceForecast).toHaveLength(1)
    expect(um.data.txs).toHaveLength(1)
    const clt = um.planning.items.filter((i) => i.id === 'p27-clt')
    expect(clt).toHaveLength(1)
    expect(clt[0].amountCents).toBe(555)
    expect(um.planning.entries.filter((e) => e.itemId === 'p27-clt')).toHaveLength(3)

    const dois = applyImportacaoUnica(um, imp, '2026-12-15', makeId)
    expect(dois.resumo.saldos).toBe(0)
    expect(dois.resumo.lancamentosNovos).toBe(0)
    expect(dois.resumo.lancamentosIgnorados).toBe(1)
    expect(dois.data.txs).toHaveLength(1)
    expect(dois.master.taskline.invoiceForecast).toHaveLength(1)
    expect(dois.planning.items.filter((i) => i.id === 'p27-clt')).toHaveLength(1)
    expect(dois.planning.entries.filter((e) => e.itemId === 'p27-clt')).toHaveLength(3)
    expect(dois.planning.items.filter((i) => i.id === 'p27-teste')).toHaveLength(1)
    expect(dois.planning.entries.filter((e) => e.itemId === 'p27-teste')).toHaveLength(12)
    expect(dois.planning.entries.find((e) => e.itemId === 'p27-teste')?.dueDate).toBe('2027-01-20')
    expect(dois.planning.items.filter((i) => i.id === 'p27-cesar')).toHaveLength(1)
    expect(dois.planning.entries.filter((e) => e.itemId === 'p27-cesar')).toHaveLength(3)
    expect(dois.resumo.dividas).toBe(2)
    expect(dois.resumo.apartamentoAtualizado).toBe(true)
    expect(dois.master.financing.obraProgressoPct).toBe(11.11)
    expect(dois.master.financing.jurosObraHistorico.filter((h) => h.date === '2026-12-13')).toHaveLength(1)
    const ev = dois.planning.entries.filter((e) => e.id === 'p27-evolucao-obra-2027-01')
    expect(ev).toHaveLength(1); expect(ev[0].amountCents).toBe(999); expect(ev[0].needsConfirm).toBe(true)
    expect(dois.carteira.moves.length).toBe(um.carteira.moves.length)
  })

  it('tela de importação única existe nas Melhorias', () => {
    const tela = readFileSync(new URL('./Melhorias.tsx', import.meta.url), 'utf8')
    expect(tela).toContain('Importação única privada')
    expect(tela).toContain('parseImportacaoUnica')
  })
})
