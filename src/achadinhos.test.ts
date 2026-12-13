import { describe, expect, it } from 'vitest'
import { ACHADINHOS_LINKS } from './achadinhos'

describe('atalhos KR Achadinhos PRO', () => {
  it('tem site, Instagram e as 3 plataformas de afiliados', () => {
    expect(ACHADINHOS_LINKS.map((l) => l.id)).toEqual(['site', 'instagram', 'shopee', 'tiktok', 'mercadolivre'])
  })
  it('site e Instagram são os dele; plataformas são domínios oficiais', () => {
    const by = Object.fromEntries(ACHADINHOS_LINKS.map((l) => [l.id, l.url]))
    expect(by.site).toBe('https://kleytonrodrigues2010-spec.github.io/kr-achadinhos-pro/')
    expect(by.instagram).toContain('instagram.com/krachadinhospro')
    expect(by.shopee).toContain('affiliate.shopee.com.br')
    expect(by.tiktok).toContain('seller-br.tiktok.com')
    expect(by.mercadolivre).toContain('mercadolivre.com.br/l/afiliados-home')
    for (const l of ACHADINHOS_LINKS) expect(l.url.startsWith('https://')).toBe(true)
  })
})
