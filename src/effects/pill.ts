/**
 * Lógica da cena do rodapé. A animação vem pronta de scripts/pill-anim (60 quadros por segundo):
 *  - public/pill/cena-N.webp: planilhas com os quadros aparados, em ordem de tempo;
 *  - public/pill/cena.json: roteiro, quadro a quadro (qual desenho, onde o personagem está, qual portal).
 * Aqui só se decide a composição para a largura disponível: onde fica o portal e quanto a câmera anda.
 * Unidade: px nativo da arte; na tela cada um ocupa PX px de CSS.
 */
export const PX = .5

export interface Script {
  v: string                       // versão das planilhas; vai no endereço delas para nenhum cache misturar versões
  sheets: number                  // quantas planilhas
  fps: number; w: number; h: number; cx: number; ground: number; portalX: number
  walk: number                    // quadro em que ele já saiu do portal (a câmera começa a acompanhar)
  zoom: [number, number]          // aproximação final: o chão some
  pill: [number, number]          // centro da pílula no último quadro: x relativo ao personagem, y na célula
  rects: [number, number, number, number, number, number, number][] // x, y, largura, altura na planilha; x, y na célula; qual planilha
  seq: [number, number, number][] // desenho, posição no mundo, portal (-1 = nenhum)
}

export interface Layout {
  narrow: boolean
  w: number       // largura do palco
  origin: number  // posição do portal na tela no início
  pan: number     // quanto a câmera anda até o fim
  end: number     // posição final do personagem na tela
}

const EDGE = 176       // folga para o portal caber inteiro
const REACH = 248      // do centro do personagem até a borda direita no quadro final
export const BUBBLE = 320 // largura do balão ao lado (px de CSS)
export const NARROW = 640 // abaixo disso o balão fica em cima

const travel = (s: Script) => s.seq[s.seq.length - 1][1]

/** Ele para no meio do palco; se o balão não couber ao lado, um pouco antes. No celular a câmera anda junto. */
export function layoutFor(s: Script, cssW: number): Layout {
  const w = Math.max(1, Math.ceil(cssW / PX)), narrow = cssW < NARROW
  const mid = Math.round(w / 2)
  const end = narrow ? mid + 28 : Math.min(mid, Math.floor(cssW / PX - REACH - (BUBBLE + 28) / PX))
  const origin = Math.max(EDGE, end - travel(s))
  return { narrow, w, origin, pan: origin + travel(s) - end, end }
}

/** Deslocamento da câmera: acompanha o personagem na proporção certa para terminar enquadrado. */
export function cameraAt(s: Script, l: Layout, x: number): number {
  const from = s.seq[s.walk][1]
  return Math.round(l.pan * Math.max(0, Math.min(1, (x - from) / (travel(s) - from))))
}

/** Planilhas usadas pelo quadro `k`. */
export const sheetsAt = (s: Script, k: number) => [...new Set([s.seq[k][0], s.seq[k][2]].filter((n) => n >= 0).map((n) => s.rects[n][6]))]

/** Quadros a avançar neste passo do rAF. Perto de um número inteiro, trava nele: em telas de 60/120 Hz nenhum quadro repete nem pula. */
export function framesFor(dtMs: number, fps: number): number {
  const n = Math.min(dtMs, 50) * fps / 1000, r = Math.round(n)
  if (r >= 1 && Math.abs(n - r) < .2) return r
  return Math.abs(n - .5) < .08 ? .5 : n
}
