import { describe, expect, it } from 'vitest'
import { APP_TREE, APP_VERSION, forecastBalance, improvementSuggestions, appStats, normalizeAdm, parseNfce, recurringTxs, txsToCsv } from './atualizador'
import { SOUND_PACKS } from './sounds'
import type { AppData, Tx } from './lib'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'

const tx = (p: Partial<Tx>): Tx => ({ id: '1', type: 'despesa', description: 'Internet', category: 'Casa', amountCents: 10000, date: '2026-12-10', dueDate: '2026-12-10', paid: false, createdAt: '', ...p })
const data: AppData = { accounts: [{ id: 'a', name: 'Conta', kind: 'corrente', balanceCents: 50000, color: '#fff' }], txs: [tx({})], pots: [] }

describe('atualizador + adm + miami', () => {
  it('versão v38 e cache batem', () => {
    expect(APP_VERSION).toContain('v38')
    expect(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')).toContain(APP_VERSION)
  })
  it('normalizeAdm protege foto inválida e completa padrões', () => {
    expect(normalizeAdm(null).autoUpdate).toBe(true)
    expect(normalizeAdm({ adminPhoto: 'http://x' }).adminPhoto).toBe('')
    expect(normalizeAdm({ adminPhoto: 'data:image/jpeg;base64,AA' }).adminPhoto).toContain('data:image')
  })
  it('sugestões com base nos dados (foto, miami, backup, vencidas)', () => {
    const s = improvementSuggestions(appStats(data), normalizeAdm(null), 'classico')
    expect(s.map((x) => x.id)).toEqual(expect.arrayContaining(['foto-adm', 'tema-miami', 'backup-1']))
  })
  it('árvore estrutural tem os 6 pilares do prompt', () => {
    expect(APP_TREE).toHaveLength(6)
    expect(APP_TREE[5].status).toBe('parcial') // Open Finance honesto
  })
  it('recorrência não duplica mês existente', () => {
    const existing = [tx({}), tx({ id: '2', date: '2027-01-10', dueDate: '2027-01-10' })]
    const novos = recurringTxs(tx({}), 3, existing)
    expect(novos.map((t) => t.dueDate)).toEqual(['2027-02-10', '2027-03-10'])
  })
  it('NFC-e extrai chave de 44 dígitos e valor', () => {
    const chave = '3'.repeat(44)
    expect(parseNfce(`https://nfce?p=${chave}|2|1|1|150.25|`)).toMatchObject({ chave, valorCents: 15025 })
    expect(parseNfce('sem chave')).toBeNull()
  })
  it('CSV exporta com tags e valor em reais', () => {
    const csv = txsToCsv([tx({ tags: ['trabalho'] })])
    expect(csv).toContain('100,00'); expect(csv).toContain('trabalho')
  })
  it('previsão de saldo parte do saldo atual', () => {
    expect(forecastBalance(data)[0].cents).toBe(50000)
  })
  it('sons: 9 pacotes com escolha (5 antigos + 4 novos)', () => {
    expect(SOUND_PACKS).toHaveLength(9)
    expect(SOUND_PACKS.map((p) => p.id)).toEqual(expect.arrayContaining(['miami-neon', 'sino-ouro', 'retro-8bit', 'chuva-mar']))
  })
  it('interface Miami e Adm ligadas no App, arte original sem print', () => {
    const app = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8')
    const adm = readFileSync(new URL('./Adm.tsx', import.meta.url), 'utf8')
    expect(app).toContain('gt-miami-pro-max'); expect(app).toContain("go('adm')")
    expect(adm).toContain('MiamiScene'); expect(adm).toContain('arte original')
    expect(adm).not.toContain('gracilianojean')
  })
})
