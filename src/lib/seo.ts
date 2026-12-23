/** Metadados para buscadores e assistentes de IA, gerados do conteúdo (nada é digitado duas vezes). */

export interface SeoInput {
  nome: string
  headline: string
  sobre: string
  url: string
  /** URL absoluta da foto (opcional). */
  imagem?: string
  sameAs: string[]
  projects: { titulo: string; resumo: string; url: string; repoUrl: string }[]
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const trimSlash = (u: string) => u.replace(/\/+$/, '')

export const seoTitle = (i: SeoInput) => `${i.nome} — ${i.headline || 'Desenvolvedor de software'} | Portfólio`

export function seoDescription(i: SeoInput): string {
  const role = (i.headline || 'Desenvolvedor de software').toLowerCase()
  const n = i.projects.length
  const projetos = n > 0 ? ` Portfólio com ${n} projetos públicos, o que foi criado em cada um e links para GitHub e LinkedIn.` : ' Portfólio com links para GitHub e LinkedIn.'
  return `${i.nome} é um ${role}.${projetos}`
}

/** Dados estruturados schema.org (Person + WebSite) em JSON-LD. */
export function jsonLd(i: SeoInput): string {
  const url = trimSlash(i.url)
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person', '@id': `${url}/#pessoa`, name: i.nome, givenName: i.nome.split(' ')[0], familyName: i.nome.split(' ').slice(1).join(' '),
        jobTitle: i.headline || 'Desenvolvedor de software', description: seoDescription(i), url: `${url}/`,
        sameAs: i.sameAs, knowsLanguage: 'pt-BR', ...(i.imagem ? { image: i.imagem } : {}),
      },
      { '@type': 'WebSite', '@id': `${url}/#site`, url: `${url}/`, name: `${i.nome} — Portfólio`, inLanguage: 'pt-BR', about: { '@id': `${url}/#pessoa` }, author: { '@id': `${url}/#pessoa` } },
      {
        '@type': 'ItemList', name: `Projetos de ${i.nome}`,
        itemListElement: i.projects.map((p, k) => ({ '@type': 'ListItem', position: k + 1, name: p.titulo, url: p.repoUrl })),
      },
    ],
  }
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

/** Conteúdo em HTML semântico para quem não executa JavaScript (rastreadores de IA). O React o substitui ao iniciar. */
export function staticSummaryHtml(i: SeoInput): string {
  const items = i.projects.map((p) => `<li><a href="${esc(p.repoUrl)}">${esc(p.titulo)}</a>${p.resumo ? ` — ${esc(p.resumo)}` : ''}</li>`).join('')
  const links = i.sameAs.map((u) => `<li><a href="${esc(u)}">${esc(u)}</a></li>`).join('')
  return `<main data-static><h1>${esc(i.nome)}</h1><p>${esc(seoDescription(i))}</p>${i.sobre ? `<p>${esc(i.sobre)}</p>` : ''}`
    + `${items ? `<h2>Projetos</h2><ul>${items}</ul>` : ''}${links ? `<h2>Perfis</h2><ul>${links}</ul>` : ''}</main>`
}

export function llmsTxt(i: SeoInput): string {
  const url = trimSlash(i.url)
  const lines = [`# ${i.nome}`, '', `> ${seoDescription(i)}`, '', `Site oficial: ${url}/`, ...i.sameAs.map((u) => `Perfil: ${u}`), '']
  if (i.projects.length) lines.push('## Projetos', ...i.projects.map((p) => `- [${p.titulo}](${p.repoUrl})${p.resumo ? `: ${p.resumo}` : ''}`), '')
  return lines.join('\n')
}

export const robotsTxt = (url: string) => `User-agent: *\nAllow: /\n\nSitemap: ${trimSlash(url)}/sitemap.xml\n`

export function sitemapXml(url: string, lastmod: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${esc(trimSlash(url))}/</loc><lastmod>${lastmod}</lastmod></url></urlset>\n`
}
