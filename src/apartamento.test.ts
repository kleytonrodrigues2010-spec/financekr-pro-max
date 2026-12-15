import { describe, expect, it } from 'vitest'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'
import {
  acumularPct, cenarioIncc, cenariosIncc, emptyApartamentoFluxo, normalizeApartamentoFluxo,
  parcelasDoFluxo, parseApartamentoImport, parseSelic, parseSerieMensal, parseTrPeriodo,
  type ApartamentoFluxo,
} from './apartamento'

// Fluxo sintético (valores redondos) só para testar a matemática —
// o fluxo real entra por importação privada no aparelho.
const fluxo: ApartamentoFluxo = {
  ...emptyApartamentoFluxo,
  basePosicao: '2026-10-22', saldoBaseCents: 1000000,
  mensalQtd: 27, mensalBaseCents: 10000, mensalInicio: '2026-11-25', mensalFim: '2029-01-25',
  anualQtd: 3, anualBaseCents: 100000, anualDatas: ['2026-12-25', '2027-12-25', '2028-12-25'],
  posQtd: 10, posBaseCents: 20000, posInicio: '2029-01-25', posFim: '2029-10-25',
}

describe('Apartamento — índices oficiais BCB/FGV', () => {
  it('acumula 12 meses com juros compostos', () => {
    expect(acumularPct(Array(12).fill(1))).toBeCloseTo(12.6825, 3)
    expect(acumularPct([])).toBe(0)
  })
  it('lê série mensal do BCB (último mês + acumulado 12m)', () => {
    const rows = Array.from({ length: 13 }, (_, i) => ({ data: `01/${String((i % 12) + 1).padStart(2, '0')}/2026`, valor: '0.50' }))
    const parsed = parseSerieMensal(rows)
    expect(parsed?.ultimoPct).toBe(0.5)
    expect(parsed?.acumulado12Pct).toBeCloseTo(acumularPct(Array(12).fill(0.5)), 6)
    expect(parseSerieMensal([])).toBeNull()
    expect(parseSerieMensal('lixo')).toBeNull()
  })
  it('lê TR do período e Selic', () => {
    expect(parseTrPeriodo([{ data: '11/12/2026', dataFim: '11/01/2027', valor: '0.1103' }]))
      .toEqual({ pct: 0.1103, inicioBR: '11/12/2026', fimBR: '11/01/2027' })
    expect(parseSelic([{ data: '14/12/2026', valor: '13.75' }])).toBe(13.75)
    expect(parseSelic([])).toBeNull()
  })
})

describe('Apartamento — cenários INCC 5,5 / 6,77 / 8', () => {
  it('monta mensais + anuais + pós-chave com meses desde a base', () => {
    const parcelas = parcelasDoFluxo(fluxo)
    expect(parcelas).toHaveLength(40)
    expect(parcelas[0]).toMatchObject({ tipo: 'mensal', data: '2026-11-25', mesesDaBase: 1 })
    expect(parcelas.filter((p) => p.tipo === 'anual').map((p) => p.mesesDaBase)).toEqual([2, 14, 26])
    expect(parcelas[parcelas.length - 1]).toMatchObject({ tipo: 'pos', data: '2029-10-25', mesesDaBase: 36 })
    expect(parcelasDoFluxo(emptyApartamentoFluxo)).toEqual([])
  })
  it('corrige com taxa mensal equivalente e separa obra × pós-chave', () => {
    const c = cenarioIncc(fluxo, 6.77)
    expect(c.mensalEquivalentePct).toBeCloseTo(0.5474, 3)
    // anual dez/2027: 14 meses de correção sobre a base
    const im = Math.pow(1.0677, 1 / 12) - 1
    expect(c.anuais[1].cents).toBe(Math.round(100000 * Math.pow(1 + im, 14)))
    expect(c.ultimaMensal?.data).toBe('2029-01-25')
    expect(c.totalComPosCents).toBeGreaterThan(c.totalObraCents)
    expect(c.extraTotalCents).toBeGreaterThan(c.extraObraCents)
    expect(c.extraObraCents).toBeGreaterThan(0)
  })
  it('cenário maior custa mais; os três vêm na ordem pedida', () => {
    const [baixo, base, alto] = cenariosIncc(fluxo)
    expect([baixo.taxaAnualPct, base.taxaAnualPct, alto.taxaAnualPct]).toEqual([5.5, 6.77, 8])
    expect(baixo.totalComPosCents).toBeLessThan(base.totalComPosCents)
    expect(base.totalComPosCents).toBeLessThan(alto.totalComPosCents)
  })
})

describe('Apartamento — importação privada (sem contrato completo no código)', () => {
  it('aceita o código privado e normaliza', () => {
    const parsed = parseApartamentoImport(JSON.stringify({
      app: 'financekr-apartamento-import', version: 1,
      fluxo: { ...fluxo, contratoCaixaMascarado: '••••950-5' },
      financiamento: { valorImovelCents: 123 },
    }))
    expect(parsed?.fluxo.saldoBaseCents).toBe(1000000)
    expect(parsed?.fluxo.contratoCaixaMascarado).toContain('••••')
    expect(parsed?.financiamento.valorImovelCents).toBe(123)
  })
  it('rejeita código inválido/sem fluxo', () => {
    expect(parseApartamentoImport('não é json')).toBeNull()
    expect(parseApartamentoImport('{"app":"outro"}')).toBeNull()
    expect(parseApartamentoImport(JSON.stringify({ app: 'financekr-apartamento-import', fluxo: {} }))).toBeNull()
  })
  it('padrão público vem sem valores do contrato', () => {
    expect(emptyApartamentoFluxo.saldoBaseCents).toBe(0)
    expect(emptyApartamentoFluxo.contratoCaixaMascarado).toBe('')
    expect(normalizeApartamentoFluxo(null).cenariosPct).toEqual([5.5, 6.77, 8])
  })
})

describe('Apartamento — tela (achável e sem dados privados)', () => {
  const tela: string = readFileSync(new URL('./ApartamentoIndices.tsx', import.meta.url), 'utf8')
  it('mostra valor, INCC/TR online, fluxo, cenários e importação', () => {
    for (const trecho of ['Valor do apartamento, INCC e TR', 'INCC e TR online — fonte oficial',
      'Fluxo da construtora e cenários de INCC', 'Importar dados do apartamento',
      'Atenção pós-chave', 'Atualizar INCC e TR agora']) expect(tela).toContain(trecho)
  })
  it('busca nas séries oficiais do BCB ao abrir', () => {
    const lib: string = readFileSync(new URL('./apartamento.ts', import.meta.url), 'utf8')
    for (const serie of ['bcdata.sgs.7456', 'bcdata.sgs.192', 'bcdata.sgs.7811', 'bcdata.sgs.226', 'bcdata.sgs.432'])
      expect(lib).toContain(serie)
    expect(tela).toContain('buscar(true)')
  })
})
