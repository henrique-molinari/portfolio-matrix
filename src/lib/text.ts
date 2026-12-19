/** Primeira frase do texto, limitada a `max` caracteres (com reticências). */
export function shortText(text: string, max = 190): string {
  const first = text.split(/(?<=\.)\s/)[0]
  return first.length > max ? first.slice(0, max - 3).trimEnd() + '…' : first
}

/** "jan. de 2026" (curto) ou "janeiro de 2026" (longo), em pt-BR. Data vazia ou inválida → ''. */
export function formatMonthYear(iso: string, month: 'short' | 'long' = 'short'): string {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('pt-BR', { month, year: 'numeric' }) : ''
}
