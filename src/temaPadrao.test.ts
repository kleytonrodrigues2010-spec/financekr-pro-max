import { describe, expect, it } from 'vitest'
// @ts-expect-error sem @types/node no projeto; o Vitest roda em Node e resolve
import { readFileSync } from 'node:fs'
import { THEMES, ACCENT_COLORS, DEFAULT_THEME_ID, DEFAULT_ACCENT_ID, resolveAccentColor, mixHex, isCustomAccent, customAccentHex } from './themes'

// Tema Padrão Limpo (17/12/2026): o Kleyton aprovou o visual limpo das artes
// de referência e decidiu que ele vira o tema padrão/primário do app, com o
// rosa como cor padrão e troca de cor salva nos Ajustes — sem remover temas.
const app = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8')
const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')

describe('tema padrão limpo — definição', () => {
  it('é o primeiro tema da lista, claro e rosa #e91e63', () => {
    expect(DEFAULT_THEME_ID).toBe('padrao-limpo')
    expect(THEMES[0].id).toBe('padrao-limpo')
    expect(THEMES[0].accent).toBe('#e91e63')
    expect(THEMES[0].bg).toBe('#fdf2f7')
    expect(THEMES[0].surface).toBe('#ffffff')
  })

  it('cores trocáveis: as 5 originais primeiro + paleta maior (v44)', () => {
    expect(DEFAULT_ACCENT_ID).toBe('rosa')
    expect(ACCENT_COLORS.map((c) => c.id)).toEqual(['rosa', 'azul', 'roxo', 'verde', 'preto-dourado', 'laranja', 'vermelho', 'ciano', 'turquesa', 'magenta', 'indigo', 'chocolate', 'grafite'])
    expect(ACCENT_COLORS[0].accent).toBe('#e91e63')
    // preto/dourado precisa da paleta escura para continuar legível
    expect(ACCENT_COLORS.find((c) => c.id === 'preto-dourado')?.dark?.bg).toBe('#0d0b06')
  })

  it('nenhum tema antigo foi removido', () => {
    for (const id of ['galaxy', 'rosa', 'super-mario', 'mapa-master-galaxy', 'galaxy-edition', 'miami']) {
      expect(THEMES.some((t) => t.id === id)).toBe(true)
    }
  })
})

describe('tema padrão limpo — aplicação no app', () => {
  it('migração única aplica o tema padrão e marca a flag', () => {
    expect(app).toContain('temaPadraoV43')
    expect(app).toContain('themeId: DEFAULT_THEME_ID')
    expect(app).toContain("accentColor: saved.accentColor || DEFAULT_ACCENT_ID")
  })

  it('a cor escolhida entra nas variáveis CSS e persiste nas configurações', () => {
    expect(app).toContain('accentColor?: string')
    expect(app).toContain('resolveAccentColor(settings.accentColor)')
    expect(app).toContain('settings.accentColor')
    // settings já são salvos no localStorage pelo efeito existente do App
    expect(app).toContain('localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))')
  })

  it('Ajustes têm as amostras de cor que aplicam tema + cor de uma vez', () => {
    expect(app).toContain('accent-swatches')
    expect(app).toContain('Tema Padrão Limpo — o visual principal do app')
    expect(app).toContain('Usar o Tema Padrão Limpo 👻')
  })

  it('tela inicial limpa: blocos na ordem aprovada, antes das últimas despesas', () => {
    expect(app).toContain("if (theme.id === DEFAULT_THEME_ID)")
    expect(app).toContain('function CleanHome')
    const saldo = app.indexOf('Saldo total nas contas ·')
    const pago = app.indexOf('✅ Pago', saldo)
    const porDia = app.indexOf('Quanto posso gastar por dia sem me endividar?', pago)
    const banner = app.indexOf('clean-banner', porDia)
    const limite = app.indexOf('{limiteCard}', banner)
    const lista = app.indexOf('Últimas despesas', limite)
    for (const pos of [saldo, pago, porDia, banner, limite, lista]) expect(pos).toBeGreaterThan(-1)
    expect(saldo).toBeLessThan(pago)
    expect(pago).toBeLessThan(porDia)
    expect(porDia).toBeLessThan(banner)
    expect(banner).toBeLessThan(limite)
    expect(limite).toBeLessThan(lista)
    // lista simples com ícone e selo Pago/Pendente
    expect(app).toContain('clean-tx-icon')
    expect(app).toContain("t.paid ? '✓ Pago' : 'Pendente'")
    // fantasminha pequeno e discreto no bloco do saldo
    expect(app).toContain('clean-ghost')
  })

  it('estilo limpo existe no CSS (cartões arredondados, banner fino, selos)', () => {
    expect(css).toContain('.theme-padrao-limpo .card{border-radius:22px')
    expect(css).toContain('.clean-banner{')
    expect(css).toContain('.selo-pago{')
    expect(css).toContain('.selo-pendente{')
    expect(css).toContain('.swatch-dot{')
  })
})

describe('painel de cores v44 — cor em todas as telas + cor personalizada', () => {
  it('cada cor clara traz a paleta tingida (fundo/superfície/texto) da própria cor', () => {
    for (const c of ACCENT_COLORS) {
      if (c.id === 'preto-dourado') { expect(c.dark).toBeTruthy(); continue }
      expect(c.light, c.id).toBeTruthy()
      expect(c.light!.surface).toBe('#ffffff')
      if (c.id !== 'rosa') expect(c.light!.bg).not.toBe('#fdf2f7') // só o rosa mantém o rosé original
    }
    expect(ACCENT_COLORS[0].light!.bg).toBe('#fdf2f7')
  })

  it('resolveAccentColor resolve id, padrão e cor personalizada', () => {
    expect(resolveAccentColor('azul').accent).toBe('#2563eb')
    expect(resolveAccentColor(undefined).accent).toBe('#e91e63')
    expect(resolveAccentColor('nao-existe').accent).toBe('#e91e63')
    const custom = resolveAccentColor('custom:#123abc')
    expect(custom.custom).toBe(true)
    expect(custom.accent).toBe('#123abc')
    expect(custom.accent2).toBe(mixHex('#123abc', '#ffffff', 0.45))
    expect(custom.light!.surface).toBe('#ffffff')
    expect(isCustomAccent('custom:#123abc')).toBe(true)
    expect(isCustomAccent('custom:xyz')).toBe(false)
    expect(customAccentHex('custom:#ABCDEF')).toBe('#abcdef')
    expect(customAccentHex('rosa')).toBeNull()
  })

  it('o efeito de variáveis usa o resolvedor e a paleta da cor (não só o destaque)', () => {
    expect(app).toContain('resolveAccentColor(settings.accentColor)')
    expect(app).toContain('accentChoice?.dark || accentChoice?.light || theme')
  })

  it('Ajustes têm o painel de cores com seletor de cor personalizada', () => {
    expect(app).toContain('Painel de cores — a cor do app inteiro')
    expect(app).toContain('type="color"')
    expect(app).toContain('accentColor: `custom:${e.target.value}`')
    expect(app).toContain('swatch-custom')
  })

  it('CSS troca as cores fixas pelo esquema da cor só no tema padrão', () => {
    expect(css).toContain('.theme-padrao-limpo .resumo{background:linear-gradient(160deg,var(--accent)')
    expect(css).toContain('.theme-padrao-limpo .cover{background:linear-gradient(120deg')
    expect(css).toContain('.theme-padrao-limpo .bottomnav button.active{color:var(--accent)')
    expect(css).toContain('.theme-padrao-limpo .topbar{background:color-mix')
    expect(css).toContain('.swatch-color-input input[type=\'color\']')
  })
})

describe('correções v45 — prints do Kleyton (topo, contraste, overflow, apê)', () => {
  const media = readFileSync(new URL('./Media.tsx', import.meta.url), 'utf8')
  const meudia = readFileSync(new URL('./MeuDia.tsx', import.meta.url), 'utf8')
  const ideias40 = readFileSync(new URL('./Ideias40.tsx', import.meta.url), 'utf8')

  it('cabeçalho: fileira 📻 ▶️ 🎨 dentro do topbar, via portal, sem fixed cortado', () => {
    expect(app).toContain('id="top-actions"')
    expect(app).toContain('className="top-actions"')
    expect(media).toContain('useTopActionsSlot')
    expect(media).toContain('createPortal')
    expect(media).toContain("getElementById('top-actions')")
    expect(css).toContain('.top-actions{display:flex;align-items:center;gap:8px;flex:none}')
    expect(css).not.toContain('.radio-mini,.video-fab{position:fixed;top:calc(16px + var(--safe-top))')
    expect(css).not.toContain('.topbar>div{padding-right:78px')
  })

  it('subtítulo: no tema padrão, uma identificação só (👑 Padrão Limpo KR)', () => {
    expect(app).toContain('theme.id === DEFAULT_THEME_ID ? `👑 ${theme.name}`')
  })

  it('contraste: primary/banner/vídeo restaurados no tema padrão (texto branco legível)', () => {
    expect(css).toContain('.theme-padrao-limpo button.primary{background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff')
    expect(css).toContain('.theme-padrao-limpo button.clean-banner{background:linear-gradient(90deg')
    expect(css).toContain('.theme-padrao-limpo .treino-video-btn{background:linear-gradient(90deg,#ff0033,#ff7a00);color:#fff}')
  })

  it('quanto posso gastar/dia: pergunta e valor em blocos próprios, valor sem quebrar', () => {
    expect(app).toContain('className="clean-perday-q"')
    expect(app).toContain('className="clean-perday-value"')
    expect(css).toContain('.clean-perday-value{display:block;font-size:clamp(23px,7vw,32px);line-height:1.12;white-space:nowrap')
    expect(css).toContain('.clean-perday-q{display:block}')
  })

  it('fantasminha menor e dentro da tela + varredura anti-overflow no tema padrão', () => {
    expect(css).toContain('.theme-padrao-limpo .gaspar-fab{background:linear-gradient(135deg,var(--accent),var(--accent2));width:52px;height:52px')
    expect(css).toContain('.theme-padrao-limpo{overflow-x:clip}')
    expect(css).toContain('.theme-padrao-limpo .grid2>*{min-width:0}')
    expect(css).toContain('.theme-padrao-limpo input,.theme-padrao-limpo select,.theme-padrao-limpo textarea{min-width:0;max-width:100%}')
  })

  it('Meu Dia: Dia × Hora na grade que cabe (meudia-when)', () => {
    expect(meudia).toContain('grid2 meudia-when')
    expect(css).toContain('.meudia-when{grid-template-columns:repeat(2,minmax(0,1fr))}')
    expect(css).toContain('.meudia-when input{min-width:0;width:100%;max-width:100%}')
  })

  it('Amortizar o Apê: valor do apartamento em destaque, editável e salvo', () => {
    expect(ideias40).toContain('Valor do apartamento')
    expect(ideias40).toContain("money('amorValorApe')")
    expect(ideias40).toContain('aquisicaoContratoCents || 35000000')
    expect(ideias40).toContain('k="amorValorApe"')
    // a simulação continua usando o saldo de sempre (nada inventado)
    expect(ideias40).toContain('Saldo Caixa: {brl(amor.saldoCents)}')
  })
})

describe('correções v46 — Lançar: Data × Vencimento alinhados + varredura das grades', () => {
  const treinoSocial = readFileSync(new URL('./TreinoSocial.tsx', import.meta.url), 'utf8')

  it('Lançar: Data × Vencimento na grade que cabe (lancar-when), igual ao meudia-when', () => {
    expect(app).toContain('grid2 lancar-when')
    expect(css).toContain('.lancar-when{grid-template-columns:repeat(2,minmax(0,1fr))}')
    expect(css).toContain('.lancar-when label{min-width:0}')
    expect(css).toContain('.lancar-when input{min-width:0;width:100%;max-width:100%}')
  })

  it('base do .grid2 já nasce com colunas que encolhem (sem depender de override)', () => {
    expect(css).toContain('.grid2 { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }')
    expect(css).not.toContain('grid-template-columns:1fr 1fr')
  })

  it('varredura: nenhum campo dentro de .grid2 força a coluna (qualquer formulário)', () => {
    expect(css).toContain('.grid2 input,.grid2 select,.grid2 textarea{min-width:0;width:100%;max-width:100%}')
  })

  it('v47 — causa raiz no iOS: campo de data sem aparência nativa (a grade sozinha não bastava)', () => {
    // sem -webkit-appearance:none o input[type=date] do iOS mantém a
    // largura intrínseca da data localizada e cruza a coluna vizinha
    expect(css).toContain('input[type="date"],input[type="time"],input[type="month"]{-webkit-appearance:none;appearance:none}')
    expect(css).toContain('.lancar-when input[type="date"]{display:block;text-align:center;min-height:48px}')
  })

  it('TreinoSocial: linha de séries kg × reps com itens que encolhem', () => {
    expect(treinoSocial).toContain(".tsx-input{width:100%;min-width:0;min-height:44px;font-size:16px}")
    expect(treinoSocial).toContain('<label style={{minWidth:0}}>kg')
    expect(treinoSocial).toContain('<label style={{minWidth:0}}>reps')
  })
})
