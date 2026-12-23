/**
 * Planilha de quadros do personagem (public/pill/sprite.webp): 8 colunas x 8 linhas, 64 quadros, da esquerda para a direita.
 * Quadros 0–31: sai do portal, anda com a arma, guarda a arma, ajeita o casaco e os óculos.
 * Quadros 32–63: anda, tira a pílula do casaco e a oferece (o último quadro é a pílula em primeiro plano).
 *
 * Para andar com fluidez, os quadros trocam em ritmo de desenho (12 por segundo) mas o corpo desliza de forma
 * contínua (a cada rAF), com a velocidade casada com o passo; a caminhada repete um ciclo limpo (34–37) quantas
 * vezes forem precisas para cobrir a distância medida na tela.
 */
export const PILL = {
  cols: 8, rows: 8, frames: 64, fps: 12,
  cellW: 168,       // largura de um quadro na planilha, em px
  stride: 44,       // quanto o corpo avança (px da planilha) a cada ciclo de 4 quadros da caminhada
  ramp: 260,        // ms para arrancar e para frear
} as const

/** Ciclo de caminhada que se repete (o quadro 38 fecha o ciclo no 34). */
const LOOP = [34, 35, 36, 37]
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)

export interface Step { frame: number; moving: boolean }
export interface Timeline {
  steps: Step[]
  frameMs: number
  runs: { start: number; len: number }[] // trechos (ms) em que ele se desloca
  v: number      // px por ms
  dist: number
  total: number  // ms até o último quadro
  loops: number
}

/** Monta a sequência de quadros para cobrir `dist` px na tela, com a planilha desenhada na escala `scale`. */
export function buildTimeline(dist: number, scale = 1): Timeline {
  const frameMs = 1000 / PILL.fps
  const head = [...range(0, 7).map((f) => ({ frame: f, moving: false })), ...range(8, 15).map((f) => ({ frame: f, moving: true })), ...range(16, 32).map((f) => ({ frame: f, moving: false }))]
  const approach = (n: number): Step[] => [33, ...Array.from({ length: n }, () => LOOP).flat(), 38, 39, ...range(40, 48)].map((f) => ({ frame: f, moving: true }))
  const tail = range(49, PILL.frames - 1).map((f) => ({ frame: f, moving: false }))

  const r = PILL.ramp
  const v0 = (PILL.stride * scale) / (LOOP.length * frameMs) // velocidade casada com o passo
  const run1 = 8 * frameMs
  const d1 = Math.max(0, v0 * (run1 - r))
  const fixed2 = (approach(0).length) * frameMs
  const need2 = Math.max(0, dist - d1) / v0 + r
  const loops = Math.max(0, Math.ceil((need2 - fixed2) / (LOOP.length * frameMs)))
  const steps = [...head, ...approach(loops), ...tail]

  const runs: { start: number; len: number }[] = []
  steps.forEach((s, i) => {
    if (!s.moving) return
    const last = runs[runs.length - 1]
    if (last && Math.abs(last.start + last.len - i * frameMs) < 1e-6) last.len += frameMs
    else runs.push({ start: i * frameMs, len: frameMs })
  })
  const eff = runs.reduce((a, x) => a + Math.max(0, x.len - Math.min(r, x.len / 2)), 0)
  const v = eff > 0 ? dist / eff : 0
  return { steps, frameMs, runs, v, dist, total: steps.length * frameMs, loops }
}

/** Quadro mostrado depois de `t` ms (o último quadro fica parado). */
export function frameAt(tl: Timeline, t: number): number {
  const i = Math.max(0, Math.min(tl.steps.length - 1, Math.floor(t / tl.frameMs)))
  return tl.steps[i].frame
}

/** Quanto ele já andou (px) depois de `t` ms: arranca, mantém a velocidade e freia suavemente em cada trecho. */
export function offsetAt(tl: Timeline, t: number): number {
  const r = PILL.ramp
  let sum = 0
  for (const run of tl.runs) {
    const m = Math.max(0, Math.min(run.len, t - run.start))
    const rr = Math.min(r, run.len / 2)
    const k = tl.v
    if (m < rr) sum += (k * m * m) / (2 * rr)
    else if (m <= run.len - rr) sum += k * (m - rr / 2)
    else { const left = run.len - m; sum += k * (run.len - rr) - (k * left * left) / (2 * rr) }
  }
  return Math.min(tl.dist, sum)
}

/** Posição do quadro na planilha, em % (formato do background-position). */
export function spritePos(frame: number): { x: number; y: number } {
  const f = Math.max(0, Math.min(PILL.frames - 1, frame))
  return { x: ((f % PILL.cols) / (PILL.cols - 1)) * 100, y: (Math.floor(f / PILL.cols) / (PILL.rows - 1)) * 100 }
}

export const isDone = (tl: Timeline, t: number) => t >= tl.total - tl.frameMs
