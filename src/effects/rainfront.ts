/** Cortina de chuva da entrada no Matrix. Medidas em linhas de glifos, salvo onde está escrito px. */
/** Altura da faixa preta, o quanto o site novo vem atrás da chuva: mais da metade da tela, para dar suspense. */
export const bandFor = (rows: number) => Math.round(rows * .6)
export const FALL = { min: 2.8, max: 3.6 } as const      // segundos da descida: igual em qualquer altura de tela

/** Onde está a ponta da coluna no instante `t` (s): sai de `start` (<= 0) e, ao fim de `dur`, leva a faixa para fora da tela. */
export const headAt = (rows: number, start: number, dur: number, t: number) => start + (rows + bandFor(rows) - start) * (t / dur)

/** Recorte do site antigo: em cada coluna sobra só o que está abaixo do meio da faixa (ali está tudo preto). Px. */
export function oldClip(heads: number[], col: number, row: number, height: number) {
  const band = bandFor(height / row)
  const pts = heads.flatMap((h, i) => {
    const y = Math.round(Math.min(height, Math.max(0, (h - band / 2) * row)))
    return [`${i * col}px ${y}px`, `${(i + 1) * col}px ${y}px`]
  })
  return `polygon(${pts.join(',')},${heads.length * col}px ${height}px,0px ${height}px)`
}
