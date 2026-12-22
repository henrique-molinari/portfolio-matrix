export interface Repo {
  name: string
  description: string
  html_url: string
  homepage: string | null
  language: string | null
  topics: string[]
  stargazers_count: number
  pushed_at: string
}
interface RawRepo extends Partial<Repo> { fork?: boolean; archived?: boolean }

/** Remove forks, arquivados e sem descrição (exceto os nomes em `incluir`); ordena por estrelas e atividade recente. */
export function filterAndSort(raw: RawRepo[], incluir: string[] = []): Repo[] {
  const hasText = (r: RawRepo) => typeof r.description === 'string' && r.description.trim() !== ''
  return raw
    .filter((r) => !r.fork && !r.archived && r.name && r.html_url && (hasText(r) || incluir.includes(r.name)))
    .map((r) => ({
      name: r.name!, description: (r.description ?? '').trim(), html_url: r.html_url!,
      homepage: r.homepage || null, language: r.language ?? null, topics: r.topics ?? [],
      stargazers_count: r.stargazers_count ?? 0, pushed_at: r.pushed_at ?? '',
    }))
    .sort((a, b) => b.stargazers_count - a.stargazers_count || b.pushed_at.localeCompare(a.pushed_at))
}

export interface Overrides {
  /** Se não vazio, só estes projetos aparecem (a ordem é alfabética). */
  somente: string[]
  destaques: string[]
  ocultar: string[]
  ajustes: Record<string, { titulo?: string; descricao?: string; imagem?: string; site?: string; semCodigo?: boolean }>
}
export interface Project extends Repo { titulo: string; imagem?: string }

/** Ordem alfabética pelo título (pt-BR, sem diferenciar acentos nem maiúsculas). */
const byTitle = (a: { titulo: string }, b: { titulo: string }) => a.titulo.localeCompare(b.titulo, 'pt-BR', { sensitivity: 'base' })

/** Aplica overrides manuais: oculta, filtra por `somente`, ajusta título/descrição/site e ordena em ordem alfabética (destaques primeiro, na ordem dada). */
export function applyOverrides(repos: Repo[], o: Overrides): Project[] {
  const only = o.somente.length > 0
  const list = repos
    .filter((r) => !o.ocultar.includes(r.name) && (!only || o.somente.includes(r.name)))
    .map((r) => ({ ...r, titulo: o.ajustes[r.name]?.titulo ?? r.name, description: o.ajustes[r.name]?.descricao ?? r.description, imagem: o.ajustes[r.name]?.imagem, homepage: o.ajustes[r.name]?.site ?? r.homepage, html_url: o.ajustes[r.name]?.semCodigo ? '' : r.html_url }))
  const rank = (n: string) => { const i = o.destaques.indexOf(n); return i < 0 ? Infinity : i }
  return list.sort((a, b) => (rank(a.name) === rank(b.name) ? byTitle(a, b) : rank(a.name) - rank(b.name)))
}

export interface SkillGroup { categoria: string; itens: string[] }

/** Linguagens dos projetos, da mais usada para a menos usada (empate: ordem de entrada). */
export function languagesByUse(projects: Pick<Repo, 'language'>[]): string[] {
  const counts = new Map<string, number>()
  for (const r of projects) if (r.language) counts.set(r.language, (counts.get(r.language) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l)
}

/** Projetos vizinhos na lista (anterior/próximo) e índice; `current` é null se o nome não existe. */
export function neighbors<T extends { name: string }>(list: T[], name: string) {
  const i = list.findIndex((p) => p.name === name)
  return { current: list[i] ?? null, prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null }
}
