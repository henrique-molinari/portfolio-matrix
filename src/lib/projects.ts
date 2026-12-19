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

/** Remove forks, arquivados e sem descrição; ordena por estrelas e atividade recente. */
export function filterAndSort(raw: RawRepo[]): Repo[] {
  return raw
    .filter((r) => !r.fork && !r.archived && typeof r.description === 'string' && r.description.trim() !== '' && r.name && r.html_url)
    .map((r) => ({
      name: r.name!, description: r.description!.trim(), html_url: r.html_url!,
      homepage: r.homepage || null, language: r.language ?? null, topics: r.topics ?? [],
      stargazers_count: r.stargazers_count ?? 0, pushed_at: r.pushed_at ?? '',
    }))
    .sort((a, b) => b.stargazers_count - a.stargazers_count || b.pushed_at.localeCompare(a.pushed_at))
}

export interface Overrides {
  destaques: string[]
  ocultar: string[]
  ajustes: Record<string, { titulo?: string; descricao?: string; imagem?: string }>
}
export interface Project extends Repo { titulo: string; imagem?: string }

/** Aplica overrides manuais: oculta, ajusta título/descrição e põe destaques primeiro (na ordem dada). */
export function applyOverrides(repos: Repo[], o: Overrides): Project[] {
  const list = repos
    .filter((r) => !o.ocultar.includes(r.name))
    .map((r) => ({ ...r, titulo: o.ajustes[r.name]?.titulo ?? r.name, description: o.ajustes[r.name]?.descricao ?? r.description, imagem: o.ajustes[r.name]?.imagem }))
  const rank = (n: string) => { const i = o.destaques.indexOf(n); return i < 0 ? Infinity : i }
  return list.map((p, i) => ({ p, i })).sort((a, b) => rank(a.p.name) - rank(b.p.name) || a.i - b.i).map((x) => x.p)
}
