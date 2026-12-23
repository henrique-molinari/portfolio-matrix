/** Tempo (s) da primeira descida: a coluna mais rápida e a mais lenta. Igual em qualquer altura de tela. */
export const FALL = { min: 1.4, max: 2.4 } as const

/** Linhas por quadro (a 60 fps) para uma coluna que parte de `start` chegar ao fim da tela; `luck` (0 a 1) sorteia a velocidade. */
export const fallSpeed = (rows: number, start: number, luck: number) => (rows - start) / ((FALL.min + (FALL.max - FALL.min) * luck) * 60)
