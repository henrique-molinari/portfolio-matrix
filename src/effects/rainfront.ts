/** Cortina de chuva da entrada no Matrix. Medidas em linhas de glifos, salvo onde está escrito px. */
export const BAND = 11                                   // altura da faixa preta: o quanto o site novo vem atrás da chuva
export const FALL = { min: 1.7, max: 2.3 } as const      // segundos da descida: igual em qualquer altura de tela

/** Onde está a ponta da coluna no instante `t` (s): sai de `start` (<= 0) e, ao fim de `dur`, leva a faixa para fora da tela. */
export const headAt = (rows: number, start: number, dur: number, t: number) => start + (rows + BAND - start) * (t / dur)

/** Recorte do site antigo: em cada coluna sobra só o que está abaixo do meio da faixa (ali está tudo preto). Px. */
export function oldClip(heads: number[], col: number, row: number, height: number) {
  const pts = heads.flatMap((h, i) => {
    const y = Math.round(Math.min(height, Math.max(0, (h - BAND / 2) * row)))
    return [`${i * col}px ${y}px`, `${(i + 1) * col}px ${y}px`]
  })
  return `polygon(${pts.join(',')},${heads.length * col}px ${height}px,0px ${height}px)`
}
