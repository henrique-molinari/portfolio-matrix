export type DetailKind = 'sobre' | 'experiencia' | 'apresentacao' | 'topico'
export type Route = { page: 'home' } | { page: 'project'; name: string } | { page: 'feito'; id: string } | { page: 'detalhe'; kind: DetailKind; id: string } | { page: 'admin' }

/** Rotas por hash (funciona em hospedagem estática, sem configurar servidor).
 *  `#/projeto/<repo>` abre o projeto; vazio ou `#/` volta ao início;
 *  qualquer outro hash (âncoras como #conteudo) não muda a rota (retorna null). */
export function parseRoute(hash: string): Route | null {
  if (hash === '' || hash === '#' || hash === '#/') return { page: 'home' }
  if (hash === '#/admin') return { page: 'admin' }
  const m = /^#\/projeto\/(.+)$/.exec(hash)
  if (m) {
    try { return { page: 'project', name: decodeURIComponent(m[1]) } } catch { return { page: 'home' } }
  }
  const f = /^#\/feito\/(.+)$/.exec(hash)
  if (f) {
    try { return { page: 'feito', id: decodeURIComponent(f[1]) } } catch { return { page: 'home' } }
  }
  if (hash === '#/sobre') return { page: 'detalhe', kind: 'sobre', id: '' }
  const d = /^#\/(experiencia|apresentacao|topico)\/(.+)$/.exec(hash)
  if (d) {
    try { return { page: 'detalhe', kind: d[1] as DetailKind, id: decodeURIComponent(d[2]) } } catch { return { page: 'home' } }
  }
  return null
}
export const detailHref = (kind: DetailKind, id = '') => (kind === 'sobre' ? '#/sobre' : `#/${kind}/${encodeURIComponent(id)}`)
export const achievementHref = (id: string) => `#/feito/${encodeURIComponent(id)}`
export const projectHref = (name: string) => `#/projeto/${encodeURIComponent(name)}`

/** Resolve caminhos de imagem relativos à base do site (subcaminho do Pages, etc.). */
export function assetUrl(path: string, base = '/'): string {
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path
  return base + path.replace(/^\/+/, '')
}
