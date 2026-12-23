/**
 * Lógica da cena do rodapé. A animação vem pronta de scripts/pill-anim (60 quadros por segundo, pixel art):
 *  - public/pill/cena.webp: planilha com os quadros aparados;
 *  - public/pill/cena.json: roteiro, quadro a quadro (qual desenho, onde o personagem está, qual portal).
 * Aqui só se decide a composição para a largura disponível: quantos ciclos de caminhada repetir e quanto a câmera anda.
 * Unidade: px nativo da arte; na tela cada um ocupa PX px de CSS.
 */
export const PX = 2

export interface Script {
  fps: number; w: number; h: number; cx: number; ground: number; portalX: number
  loop: [number, number]          // trecho da caminhada que se repete sem emenda
  walk: [number, number]          // trecho em que ele cruza o palco (a câmera acompanha)
  zoom: [number, number]          // aproximação final: o chão some
  pill: [number, number]          // centro da pílula no último quadro: x relativo ao personagem, y na célula
  rects: [number, number, number, number, number, number][] // x, y, largura, altura na planilha; x, y na célula
  seq: [number, number, number][] // desenho, posição no mundo, portal (-1 = nenhum)
}

export interface Layout {
  narrow: boolean
  w: number       // largura do palco
  loops: number   // ciclos extras de caminhada
  origin: number  // posição do portal na tela no início
  pan: number     // quanto a câmera anda até o fim
  end: number     // posição final do personagem na tela
}

const EDGE = 44        // folga para o portal caber inteiro
const REACH = 62       // do centro do personagem até a borda direita no quadro final
export const BUBBLE = 320 // largura do balão ao lado (px de CSS)
export const NARROW = 640 // abaixo disso o balão fica em cima

export const loopWidth = (s: Script) => s.seq[s.loop[1]][1] - s.seq[s.loop[0]][1]

/** Composição para a largura `cssW`. `fixed` mantém o número de ciclos já escolhido (redimensionar no meio da cena). */
export function layoutFor(s: Script, cssW: number, fixed?: number): Layout {
  const w = Math.max(1, Math.ceil(cssW / PX)), narrow = cssW < NARROW
  const step = loopWidth(s), base = s.seq[s.seq.length - 1][1]
  const target = narrow ? Math.round(w / 2) + 3 : Math.floor(w - REACH - (BUBBLE + 28) / PX)
  const spare = target - EDGE - base
  const loops = fixed ?? (spare > 0 ? Math.min(2, Math.floor(spare / step)) : 0)
  const total = base + loops * step
  const free = target - EDGE - total
  const origin = EDGE + Math.max(0, Math.floor(free / 2))
  const pan = Math.max(0, -free)
  return { narrow, w, loops, origin, pan, end: origin + total - pan }
}

export const lengthOf = (s: Script, loops: number) => s.seq.length + loops * (s.loop[1] - s.loop[0])

/** Quadro `i` da apresentação → índice no roteiro e posição no mundo, com os ciclos repetidos já contados. */
export function at(s: Script, loops: number, i: number): { k: number; x: number } {
  const [a, b] = s.loop, n = b - a
  const j = Math.max(0, Math.min(lengthOf(s, loops) - 1, Math.floor(i)))
  if (j < b) return { k: j, x: s.seq[j][1] }
  const r = Math.min(loops, Math.floor((j - a) / n)), k = j - r * n
  return { k, x: s.seq[k][1] + r * loopWidth(s) }
}

/** Deslocamento da câmera: acompanha o personagem na proporção certa para terminar enquadrado. */
export function cameraAt(s: Script, l: Layout, x: number): number {
  const from = s.seq[s.walk[0]][1], to = s.seq[s.seq.length - 1][1] + l.loops * loopWidth(s)
  return Math.round(l.pan * Math.max(0, Math.min(1, (x - from) / (to - from))))
}

/** Quadros a avançar neste passo do rAF. Perto de um número inteiro, trava nele: em telas de 60/120 Hz nenhum quadro repete nem pula. */
export function framesFor(dtMs: number, fps: number): number {
  const n = Math.min(dtMs, 50) * fps / 1000, r = Math.round(n)
  if (r >= 1 && Math.abs(n - r) < .2) return r
  return Math.abs(n - .5) < .08 ? .5 : n
}
