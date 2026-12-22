import { slugify } from './text'

/** Dá a cada feito um identificador estável e único (a partir do título), usado na URL da página dele. */
export function withIds<T extends { titulo: string }>(list: T[]): (T & { id: string })[] {
  const used = new Set<string>()
  return list.map((x, i) => {
    const base = slugify(x.titulo) || `feito-${i + 1}`
    let id = base, n = 2
    while (used.has(id)) id = `${base}-${n++}`
    used.add(id)
    return { ...x, id }
  })
}
