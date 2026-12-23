/** Há conteúdo escondido antes ou depois? A folga de 4px absorve o arredondamento da rolagem com zoom. */
export const edges = (left: number, view: number, total: number) => ({ prev: left > 4, next: left + view < total - 4 })
