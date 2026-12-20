import { describe, expect, it } from 'vitest'
import { jsonLd, llmsTxt, robotsTxt, seoDescription, seoTitle, sitemapXml, staticSummaryHtml, type SeoInput } from './seo'

const i: SeoInput = {
  nome: 'Henrique Molinari', headline: 'Desenvolvedor de software', sobre: '', url: 'https://ex.com/',
  sameAs: ['https://github.com/x'], projects: [{ titulo: 'A <b>', resumo: 'R & S', url: 'u', repoUrl: 'https://github.com/x/a' }],
}
describe('seo', () => {
  it('título e descrição dizem que é desenvolvedor de software', () => {
    expect(seoTitle(i)).toContain('Desenvolvedor de software')
    expect(seoDescription(i)).toMatch(/^Henrique Molinari é um desenvolvedor de software\./)
  })
  it('JSON-LD é válido e tem Person com cargo e perfis', () => {
    const d = JSON.parse(jsonLd(i))
    const p = d['@graph'].find((x: { '@type': string }) => x['@type'] === 'Person')
    expect(p.jobTitle).toBe('Desenvolvedor de software')
    expect(p.sameAs).toEqual(['https://github.com/x'])
    expect(p.url).toBe('https://ex.com/')
  })
  it('escapa HTML no resumo estático e no JSON-LD', () => {
    expect(staticSummaryHtml(i)).toContain('A &lt;b&gt;')
    expect(jsonLd({ ...i, nome: '</script>' })).not.toContain('</script>')
  })
  it('robots, sitemap e llms.txt usam a URL sem barra dupla', () => {
    expect(robotsTxt(i.url)).toContain('Sitemap: https://ex.com/sitemap.xml')
    expect(sitemapXml(i.url, '2026-01-01')).toContain('<loc>https://ex.com/</loc>')
    expect(llmsTxt(i)).toContain('# Henrique Molinari')
  })
})

describe('seo com foto', () => {
  it('inclui image no Person', () => {
    const d = JSON.parse(jsonLd({ ...i, imagem: 'https://ex.com/f.jpg' }))
    expect(d['@graph'][0].image).toBe('https://ex.com/f.jpg')
  })
})
