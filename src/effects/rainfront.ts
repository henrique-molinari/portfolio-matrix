/** Cortina de chuva da entrada no Matrix. Medidas em linhas de glifos, salvo onde está escrito px. */

/** Altura da faixa escura, o quanto o site novo vem atrás da chuva: mais da metade da tela, para dar suspense. */
export const bandFor = (rows: number) => Math.round(rows * .6)
export const DURATION = 3.4  // segundos da descida: igual em qualquer altura de tela
export const LEAD = 6        // quanto o véu escuro se adianta, já transparente, à frente da chuva
export const SWELL = 3       // altura máxima da ondulação da frente

const smooth = (v: number) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x) }

/** Ondulação da frente na posição `x` (px): curva contínua, sem degraus entre colunas. */
export const swell = (x: number, phase: number) => (Math.sin(x / 71 + phase) * .65 + Math.sin(x / 33 + phase * 2.3) * .35) * SWELL

/** Frente da chuva no instante `t` (s): entra pelo topo e termina com a faixa toda fora da tela, arrancando e freando de leve. */
export function frontAt(rows: number, t: number) {
  const p = Math.min(1, Math.max(0, t / DURATION)), start = -LEAD - SWELL
  return start + (rows + bandFor(rows) + SWELL - start) * (p * .55 + smooth(p) * .45)
}

/** Escuridão do véu a `d` linhas atrás da frente (negativo = à frente): sobe e desce suave, cheia no meio da faixa. */
export const veil = (d: number, band: number) => smooth((d + LEAD) / (band * .3 + LEAD)) * smooth((band - d) / (band * .35))

export const REACH = 12      // quanto os fios podem passar à frente da chuva

/** Fio de chuva dentro da faixa: cai mais que o véu, ganhando velocidade (`speed` = média em linhas/s a mais), e recomeça atrás. */
export function streak(t: number, seed: number, speed: number, band: number) {
  const span = band + REACH, u = (seed + speed * t / span) % 1
  return band - span * u ** 1.4 // distância atrás da frente
}

/** Visibilidade das letras a `d` linhas atrás da frente: nascem suaves no fundo da faixa e se dissolvem na ponta. */
export const cover = (d: number, band: number) => smooth((d + REACH) / REACH) * smooth((band - d) / (band * .35))

/** Recorte do site antigo: só o que está abaixo de `points` ([x, y] em px, o meio do véu, onde tudo está escuro). */
export function oldClip(points: [number, number][], width: number, height: number) {
  const top = points.map(([x, y]) => `${x}px ${Math.round(Math.min(height, Math.max(0, y)))}px`)
  return `polygon(${top.join(',')},${width}px ${height}px,0px ${height}px)`
}
