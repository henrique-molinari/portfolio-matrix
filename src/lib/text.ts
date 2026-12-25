/** Texto → identificador de URL ("Soluções IoT" → "solucoes-iot"). */
export function slugify(text: string, max = 60): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/, '')
}

/** Primeira frase do texto, limitada a `max` caracteres (com reticências). */
export function shortText(text: string, max = 190): string {
  const first = text.split(/(?<=\.)\s/)[0]
  return first.length > max ? first.slice(0, max - 3).trimEnd() + '…' : first
}

/** "jan. de 2026" (curto) ou "janeiro de 2026" (longo), em pt-BR ou no idioma pedido. Data vazia ou inválida → ''. */
export function formatMonthYear(iso: string, month: 'short' | 'long' = 'short', locale = 'pt-BR'): string {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString(locale, { month, year: 'numeric' }) : ''
}

/** Primeira letra em maiúscula; o resto fica como está. */
export const cap = (s: string) => s.charAt(0).toLocaleUpperCase('pt-BR') + s.slice(1)
