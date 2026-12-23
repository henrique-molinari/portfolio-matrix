/** Raio que a bolha precisa para, saindo de (x, y), alcançar o canto mais distante da tela. */
export const bubbleRadius = (x: number, y: number, w: number, h: number) => Math.ceil(Math.hypot(Math.max(x, w - x), Math.max(y, h - y)))

type Doc = Document & { startViewTransition?: (update: () => void) => { finished: Promise<void> } }

/**
 * Aplica `update` revelando o resultado numa bolha que cresce a partir do centro de `from`.
 * Sem suporte do navegador (View Transitions), a troca é direta.
 */
export function bubble(from: Element, update: () => void) {
  const doc = document as Doc, root = doc.documentElement
  if (!doc.startViewTransition) return update()
  const r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2
  root.style.setProperty('--bx', `${x}px`)
  root.style.setProperty('--by', `${y}px`)
  root.style.setProperty('--br', `${bubbleRadius(x, y, window.innerWidth, window.innerHeight)}px`)
  root.classList.add('bubbling')
  const done = () => root.classList.remove('bubbling')
  doc.startViewTransition(update).finished.then(done, done)
}
