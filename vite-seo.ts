import type { Plugin } from 'vite'
import { content } from './src/content'
import { jsonLd, llmsTxt, robotsTxt, seoDescription, seoTitle, sitemapXml, staticSummaryHtml, type SeoInput } from './src/lib/seo'
import { shortText } from './src/lib/text'

function input(): SeoInput {
  const { profile: p, projects, details } = content
  return {
    nome: p.nome, headline: p.headline, sobre: p.sobre, url: p.links.site, imagem: p.foto && p.links.site ? `${p.links.site.replace(/\/+$/, '')}/${p.foto}` : undefined,
    sameAs: [p.links.github, p.links.linkedin].filter(Boolean),
    projects: projects.map((r) => ({ titulo: r.titulo, resumo: shortText(details[r.name]?.resumo || r.description), url: `${p.links.site}/#/projeto/${encodeURIComponent(r.name)}`, repoUrl: r.html_url || r.homepage || `${p.links.site}/#/projeto/${encodeURIComponent(r.name)}` })),
  }
}

/** Injeta título, descrição, Open Graph, JSON-LD e um resumo estático no HTML; emite robots, sitemap e llms.txt. */
export function seoPlugin(): Plugin {
  return {
    name: 'portfolio-seo',
    transformIndexHtml(html) {
      const i = input()
      if (!i.url) return html
      const url = `${i.url.replace(/\/+$/, '')}/`
      const t = seoTitle(i), d = seoDescription(i)
      const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
      const head = [
        `<meta name="description" content="${attr(d)}" />`,
        `<meta name="author" content="${attr(i.nome)}" />`,
        `<link rel="canonical" href="${url}" />`,
        `<meta property="og:type" content="profile" />`,
        `<meta property="og:locale" content="pt_BR" />`,
        `<meta property="og:site_name" content="${attr(i.nome)}" />`,
        `<meta property="og:title" content="${attr(t)}" />`,
        `<meta property="og:description" content="${attr(d)}" />`,
        `<meta property="og:url" content="${url}" />`,
        `<meta property="profile:first_name" content="${attr(i.nome.split(' ')[0])}" />`,
        `<meta property="profile:last_name" content="${attr(i.nome.split(' ').slice(1).join(' '))}" />`,
        ...(i.imagem ? [`<meta property="og:image" content="${i.imagem}" />`, `<meta property="og:image:alt" content="Foto de ${attr(i.nome)}" />`] : []),
        `<meta name="twitter:card" content="summary" />`,
        `<meta name="twitter:title" content="${attr(t)}" />`,
        `<meta name="twitter:description" content="${attr(d)}" />`,
        `<script type="application/ld+json">${jsonLd(i)}</script>`,
      ].join('\n    ')
      return html
        .replace(/<meta name="description"[^>]*>\s*/, '')
        .replace(/<title>.*<\/title>/, `<title>${attr(t)}</title>\n    ${head}`)
        .replace('<div id="root"></div>', `<div id="root">${staticSummaryHtml(i)}</div>`)
    },
    generateBundle() {
      const i = input()
      if (!i.url) return
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt(i.url) })
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(i.url, new Date().toISOString().slice(0, 10)) })
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llmsTxt(i) })
    },
  }
}
