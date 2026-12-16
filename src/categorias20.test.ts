import { describe, expect, it } from 'vitest'
import {
  IDEIAS20, addDays, belezaCustoMes, cartaEntrega, cartaLiberada, correlacao, detoxResumo,
  exameEvolucao, estresseResumo, flashcardRevisar, garantiaStatus, janelaResumo, joelhoPlano,
  jujubaResumo, livroPrevisao, manutencaoStatus, naoComprarProjecao, normalizeCategorias20,
  organizarDescarrego, portfolioResumo, portfolioTexto, precoHora, proteinaCusto10g,
  proximaDataAnual, racaoDias, rankProteinas, termometroDividas, viagemPorDia,
} from './categorias20'

describe('categorias20 — as 20 ideias', () => {
  it('são 20 ideias com ids únicos', () => {
    expect(IDEIAS20).toHaveLength(20)
    expect(new Set(IDEIAS20.map((i) => i.id)).size).toBe(20)
  })

  it('1 não comprar: juros compostos 1/5/10 anos', () => {
    const p = naoComprarProjecao(10000, 1) // R$100 a 1%/mês
    expect(p.ano1).toBe(Math.round(10000 * 1.01 ** 12))
    expect(p.ano10).toBeGreaterThan(p.ano5)
    expect(naoComprarProjecao(10000, 0).ano10).toBe(10000)
  })

  it('2 termômetro: semáforo por % da renda', () => {
    expect(termometroDividas(20000, 100000).nivel).toBe('verde')
    expect(termometroDividas(40000, 100000).nivel).toBe('amarelo')
    const v = termometroDividas(60000, 100000, 600000)
    expect(v.nivel).toBe('vermelho'); expect(v.mesesPraQuitar).toBe(10); expect(v.sobraCents).toBe(40000)
    expect(termometroDividas(100, 0).nivel).toBe('sem-renda')
  })

  it('3 joelho: dor reduz carga, dor forte zera', () => {
    expect(joelhoPlano(1, 40).cargaSugeridaKg).toBe(40)
    expect(joelhoPlano(4, 40).cargaSugeridaKg).toBe(32)
    expect(joelhoPlano(9, 40).cargaSugeridaKg).toBe(0)
  })

  it('4 proteína por real: ranking pelo custo de 10g', () => {
    const rank = rankProteinas([
      { nome: 'whey', precoCents: 10000, proteinaG: 500 },
      { nome: 'ovo', precoCents: 2000, proteinaG: 200 },
    ])
    expect(rank[0].nome).toBe('ovo')
    expect(proteinaCusto10g(2000, 200)).toBe(100)
    expect(proteinaCusto10g(2000, 0)).toBe(Infinity)
  })

  it('5 janela: cabe ou não nos 70 min da manhã', () => {
    const r = janelaResumo([{ minutos: 10, feita: false }, { minutos: 10, feita: true }, { minutos: 5, feita: false }])
    expect(r.pendentes).toBe(2); expect(r.cabeNaJanela).toBe(true); expect(r.sobraMin).toBe(55)
    expect(janelaResumo([{ minutos: 90, feita: false }]).cabeNaJanela).toBe(false)
  })

  it('6 carta: entrega em 90 dias e só libera na data', () => {
    expect(cartaEntrega('2026-12-16')).toBe(addDays('2026-12-16', 90))
    expect(cartaLiberada('2027-03-16', '2027-03-15')).toBe(false)
    expect(cartaLiberada('2027-03-16', '2027-03-16')).toBe(true)
  })

  it('7 exames: evolução do mesmo exame', () => {
    const ev = exameEvolucao([
      { id: '1', nome: 'Glicemia', data: '2026-01-01', resultado: '', valor: 110 },
      { id: '2', nome: 'glicemia', data: '2026-06-01', resultado: '', valor: 99 },
      { id: '3', nome: 'Colesterol', data: '2026-06-01', resultado: '', valor: 180 },
    ], 'Glicemia')
    expect(ev.serie).toHaveLength(2); expect(ev.variacao).toBe(-11)
    expect(ev.variacaoPct).toBeCloseTo(-10, 5)
  })

  it('8 manutenção: próxima data e status', () => {
    expect(manutencaoStatus('2026-12-01', 30, '2026-12-16')).toMatchObject({ proxima: '2026-12-31', status: 'ok' })
    expect(manutencaoStatus('2026-11-01', 30, '2026-12-16').status).toBe('vencida')
    expect(manutencaoStatus('2026-11-20', 30, '2026-12-16').status).toBe('urgente')
  })

  it('9 flashcard: acerto espaça, erro volta pra amanhã', () => {
    expect(flashcardRevisar(0, true, '2026-12-16')).toMatchObject({ acertos: 1, dias: 3, proxima: '2026-12-19' })
    expect(flashcardRevisar(4, false, '2026-12-16')).toMatchObject({ acertos: 0, dias: 1 })
  })

  it('10 livro: dias e data de fim', () => {
    const p = livroPrevisao(272, 72, 10, '2026-12-16')
    expect(p.restantes).toBe(200); expect(p.dias).toBe(20); expect(p.fim).toBe('2027-01-05')
    expect(livroPrevisao(100, 100, 10, '2026-12-16').restantes).toBe(0)
  })

  it('11 beleza: custo por mês', () => {
    expect(belezaCustoMes(6000, 60)).toBe(3000)
    expect(belezaCustoMes(6000, 0)).toBe(0)
  })

  it('12 viagem por dia', () => {
    const v = viagemPorDia(300000, 100000, '2027-01-15', '2026-12-16') // 30 dias
    expect(v.dias).toBe(30); expect(v.faltaCents).toBe(200000)
    expect(v.porDiaCents).toBe(Math.ceil(200000 / 30)); expect(v.pct).toBeCloseTo(33.33, 1)
  })

  it('13 preço da hora com custos e imposto', () => {
    const p = precoHora(320000, 40000, 80, 0)
    expect(p.horaCents).toBe(4500); expect(p.diaria8hCents).toBe(36000)
    expect(precoHora(320000, 40000, 80, 10).horaCents).toBe(5000)
    expect(precoHora(320000, 0, 0).horaCents).toBe(0)
  })

  it('14 descarrego organiza por categoria', () => {
    const itens = organizarDescarrego('pagar boleto da luz\ncomprar ração da Jujuba\npensar na vida\n\n')
    expect(itens).toHaveLength(3)
    expect(itens[0].categoria).toContain('Dinheiro')
    expect(itens[1].categoria).toContain('Jujuba')
    expect(itens[2].categoria).toContain('Outros')
  })

  it('15 datas: próxima ocorrência anual', () => {
    expect(proximaDataAnual('1990-12-25', '2026-12-16')).toMatchObject({ proxima: '2026-12-25', faltam: 9, anos: 36 })
    expect(proximaDataAnual('1990-01-10', '2026-12-16')).toMatchObject({ proxima: '2027-01-10', anos: 37 })
  })

  it('16 Jujuba: custo do mês e ração', () => {
    const r = jujubaResumo([
      { id: '1', petId: 'jujuba', tipo: 'Ração', descricao: '', valorCents: 9000, data: '2026-12-05' },
      { id: '2', petId: 'jujuba', tipo: 'Areia', descricao: '', valorCents: 3000, data: '2026-12-06' },
      { id: '3', petId: 'thor', tipo: 'Ração', descricao: '', valorCents: 9000, data: '2026-11-05' },
    ], '2026-12')
    expect(r.totalMesCents).toBe(12000); expect(r.porTipo['Ração']).toBe(9000)
    // custo separado por pet
    expect(jujubaResumo([
      { id: '1', petId: 'jujuba', tipo: 'Vacina', descricao: '', valorCents: 8000, data: '2026-12-05' },
      { id: '2', petId: 'thor', tipo: 'Ração', descricao: '', valorCents: 15000, data: '2026-12-05' },
    ], '2026-12', 'thor').totalMesCents).toBe(15000)
    expect(racaoDias(3, 60)).toBe(50)
  })

  it('17 detox cruza tela/sono/gasto', () => {
    const r = detoxResumo([
      { id: '1', data: '2026-12-01', telaH: 8, sonoH: 5, gastoCents: 10000 },
      { id: '2', data: '2026-12-02', telaH: 7, sonoH: 5, gastoCents: 9000 },
      { id: '3', data: '2026-12-03', telaH: 2, sonoH: 8, gastoCents: 2000 },
      { id: '4', data: '2026-12-04', telaH: 3, sonoH: 8, gastoCents: 3000 },
    ])
    expect(r.gastoMuitaTelaCents).toBe(9500)
    expect(r.gastoPoucaTelaCents).toBe(2500)
    expect(r.corrTelaGasto).toBeGreaterThan(0.9)
  })

  it('18 garantia: fim e status', () => {
    expect(garantiaStatus('2026-01-15', 12, '2026-12-16')).toMatchObject({ fim: '2027-01-15', status: 'acabando' })
    expect(garantiaStatus('2024-01-15', 12, '2026-12-16').status).toBe('vencida')
    expect(garantiaStatus('2026-12-01', 24, '2026-12-16').status).toBe('ativa')
  })

  it('19 portfólio: resumo e texto pra cliente', () => {
    const itens = [
      { id: '1', servico: 'Faxina completa', cliente: 'Ana', data: '2026-12-10', valorCents: 20000, nota: 5 },
      { id: '2', servico: 'Garçom buffet', cliente: 'Ana', data: '2026-12-12', valorCents: 15000, nota: 4 },
    ]
    const r = portfolioResumo(itens)
    expect(r).toMatchObject({ servicos: 2, clientes: 1, totalCents: 35000, notaMedia: 4.5 })
    expect(portfolioTexto(itens)).toContain('Portfólio KR')
  })

  it('20 estresse x bolso', () => {
    const r = estresseResumo([
      { id: '1', data: '2026-12-01', nivel: 9, gastoCents: 15000 },
      { id: '2', data: '2026-12-02', nivel: 8, gastoCents: 13000 },
      { id: '3', data: '2026-12-03', nivel: 2, gastoCents: 5000 },
      { id: '4', data: '2026-12-04', nivel: 3, gastoCents: 7000 },
    ])
    expect(r.mediaAltoCents).toBe(14000); expect(r.mediaBaixoCents).toBe(6000)
    expect(r.diferencaPct).toBeGreaterThan(100)
    expect(correlacao([1, 2], [1, 2])).toBe(0) // pouco dado, sem inventar
  })

  it('normalize completa estado quebrado sem apagar o válido', () => {
    expect(normalizeCategorias20(null).janela).toEqual([])
    const st = normalizeCategorias20({
      inputs: { 'nc-valor': '300', ruim: 42 },
      janela: [{ tarefa: 'x', minutos: 10, feita: true }, 'lixo'],
      joelho: [{ data: '16/12/2026', dor: 99 }],
    })
    expect(st.inputs['nc-valor']).toBe('300')
    expect(st.inputs.ruim).toBeUndefined()
    expect(st.janela).toHaveLength(1); expect(st.janela[0].feita).toBe(true)
    expect(st.joelho[0].dor).toBe(10); expect(st.joelho[0].data).toBe('')
    // pets: padrão Jujuba, vários pets preservados, registro antigo cai no 1º pet
    expect(normalizeCategorias20(null).pets).toEqual([{ id: 'jujuba', nome: 'Jujuba', especie: 'Gata' }])
    const st2 = normalizeCategorias20({
      pets: [{ id: 'a', nome: 'Mel', especie: 'Cachorra' }, { id: 'b', nome: 'Thor', especie: 'Cachorro' }],
      jujuba: [{ tipo: 'Vacina', valorCents: 8000, data: '2026-12-01' }, { petId: 'b', tipo: 'Areia', valorCents: 3000, data: '2026-12-02' }],
    })
    expect(st2.pets.map((x) => x.nome)).toEqual(['Mel', 'Thor'])
    expect(st2.jujuba[0].petId).toBe('a'); expect(st2.jujuba[1].petId).toBe('b')
  })
})
