/**
 * Planilha de quadros do personagem (public/pill/sprite.webp): 8 colunas x 8 linhas, 64 quadros, da esquerda para a direita.
 * Quadros 0–31: sai do portal, anda com a arma, guarda a arma, ajeita o casaco e os óculos.
 * Quadros 32–63: anda, tira a pílula do casaco e a oferece (o último quadro é a pílula em primeiro plano).
 */
export const PILL = {
  cols: 8, rows: 8, frames: 64, fps: 11,
  portalEnd: 7,    // até aqui ele sai do portal, sem sair do lugar
  gunWalkEnd: 15,  // dá uns passos com a arma na mão
  walkStart: 32,   // começa a caminhada principal
  walkEnd: 48,     // chega ao lugar final, com a pílula na mão
  firstStep: 0.12, // parte da distância já percorrida nos passos com a arma
} as const

/** Quadro mostrado depois de `elapsedMs` de animação (o último quadro fica parado). */
export function frameAt(elapsedMs: number): number {
  return Math.max(0, Math.min(PILL.frames - 1, Math.floor((elapsedMs * PILL.fps) / 1000)))
}

/** 0 = no portal (início); 1 = no lugar final. Anda pouco com a arma, bastante na caminhada principal e depois fica parado. */
export function walkProgress(frame: number): number {
  const { portalEnd, gunWalkEnd, walkStart, walkEnd, firstStep } = PILL
  if (frame <= portalEnd) return 0
  if (frame <= gunWalkEnd) return (firstStep * (frame - portalEnd)) / (gunWalkEnd - portalEnd)
  if (frame < walkStart) return firstStep
  if (frame >= walkEnd) return 1
  return firstStep + ((1 - firstStep) * (frame - walkStart)) / (walkEnd - walkStart)
}

/** Posição do quadro na planilha, em % (formato do background-position). */
export function spritePos(frame: number): { x: number; y: number } {
  const f = Math.max(0, Math.min(PILL.frames - 1, frame))
  return { x: ((f % PILL.cols) / (PILL.cols - 1)) * 100, y: (Math.floor(f / PILL.cols) / (PILL.rows - 1)) * 100 }
}

export const isLastFrame = (frame: number) => frame >= PILL.frames - 1
