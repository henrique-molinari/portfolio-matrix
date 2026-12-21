export type Route = { page: 'home' } | { page: 'project'; name: string } | { page: 'admin' } | { page: 'story' }

/** Rotas por hash (funciona em hospedagem estática, sem configurar servidor).
 *  `#/projeto/<repo>` abre o projeto; vazio ou `#/` volta ao início;
 *  qualquer outro hash (âncoras como #conteudo) não muda a rota (retorna null). */
export function parseRoute(hash: string): Route | null {
  if (hash === '' || hash === '#' || hash === '#/') return { page: 'home' }
  if (hash === '#/admin') return { page: 'admin' }
  if (hash === '#/story') return { page: 'story' }
  const m = /^#\/projeto\/(.+)$/.exec(hash)
  if (m) {
    try { return { page: 'project', name: decodeURIComponent(m[1]) } } catch { return { page: 'home' } }
  }
  return null
}
export const projectHref = (name: string) => `#/projeto/${encodeURIComponent(name)}`

/** Resolve caminhos de imagem relativos à base do site (subcaminho do Pages, etc.). */
export function assetUrl(path: string, base = '/'): string {
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path
  return base + path.replace(/^\/+/, '')
}
