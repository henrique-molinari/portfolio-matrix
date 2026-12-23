/** Planilha de quadros do personagem (public/pill/sprite.webp): 8 colunas x 4 linhas, 32 quadros, lidos da esquerda para a direita. */
export const PILL = { cols: 8, rows: 4, frames: 32, fps: 9, walkEnd: 16 } as const

/** Quadro mostrado depois de `elapsedMs` de animação (o último quadro fica parado). */
export function frameAt(elapsedMs: number): number {
  return Math.max(0, Math.min(PILL.frames - 1, Math.floor((elapsedMs * PILL.fps) / 1000)))
}

/** 0 = fora da tela, à esquerda; 1 = no lugar final. Ele só anda até o quadro `walkEnd`; depois fica parado. */
export function walkProgress(frame: number): number {
  return Math.max(0, Math.min(1, frame / PILL.walkEnd))
}

/** Posição do quadro na planilha, em % (formato do background-position). */
export function spritePos(frame: number): { x: number; y: number } {
  const f = Math.max(0, Math.min(PILL.frames - 1, frame))
  return { x: ((f % PILL.cols) / (PILL.cols - 1)) * 100, y: (Math.floor(f / PILL.cols) / (PILL.rows - 1)) * 100 }
}

export const isLastFrame = (frame: number) => frame >= PILL.frames - 1
