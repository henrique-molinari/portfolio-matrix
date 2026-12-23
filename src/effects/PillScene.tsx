import { useCallback, useEffect, useRef, useState } from 'react'
import { buildTimeline, frameAt, isDone, offsetAt, PILL, spritePos, type Timeline } from './pill'
import { publicUrl } from '../sections/shared'

const SHEET = publicUrl('pill/sprite.webp')
const SPEECH = 'Se tomar a pílula vermelha, fica no País das Maravilhas e eu vou mostrar até onde vai a toca do coelho.'

/**
 * Cena do rodapé: o personagem entra andando, tira a pílula vermelha do casaco e a oferece.
 * No último quadro aparece o balão; clicar na pílula chama `onTake` (entrar no modo Matrix).
 * Só usa transform e background-position; pausa com a aba escondida; com "reduzir movimento" mostra direto o último quadro.
 */
export function PillScene({ onTake, reduced }: { onTake: () => void; reduced: boolean }) {
  const stage = useRef<HTMLDivElement>(null)
  const fig = useRef<HTMLDivElement>(null)
  const spr = useRef<HTMLDivElement>(null)
  const [seenNear, setNear] = useState(false) // perto da tela: baixa a planilha
  const [played, setPlayed] = useState(false) // terminou de tocar
  const started = useRef(false)
  const still = reduced || typeof IntersectionObserver === 'undefined' // sem animação: mostra direto o último quadro
  const near = seenNear || still
  const done = played || still

  /** Quanto ele anda do portal (beira esquerda do palco) até o lugar final. */
  const startDist = useCallback(() => Math.max(0, (fig.current?.offsetLeft ?? 0) - 4), [])

  /** Quadro (troca em ritmo de desenho) e posição (contínua, a cada rAF). `left` = quanto falta andar. */
  const paint = useCallback((frame: number, left: number) => {
    const s = spr.current, f = fig.current
    if (!s || !f) return
    const { x, y } = spritePos(frame)
    s.style.backgroundPosition = `${x}% ${y}%`
    f.style.transform = `translate3d(${(-left).toFixed(2)}px,0,0)`
  }, [])
  const scale = useCallback(() => (spr.current?.offsetWidth ?? PILL.cellW) / PILL.cellW, [])

  // 1) quando o rodapé se aproxima da tela, baixa a planilha; 2) quando aparece de verdade, toca uma vez.
  useEffect(() => {
    const el = stage.current
    if (!el) return
    if (still) { paint(PILL.frames - 1, 0); return }
    if (fig.current) fig.current.style.opacity = '0' // só aparece quando o portal abrir
    paint(0, startDist()) // começa na beira esquerda, onde o portal abre
    const preload = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); preload.disconnect() } }, { rootMargin: '600px 0px' })
    preload.observe(el)
    return () => preload.disconnect()
  }, [still, paint, startDist])

  useEffect(() => {
    const el = stage.current, f = fig.current
    if (!near || still || !el || !f || started.current) return
    let raf = 0, io: IntersectionObserver | undefined, cancelled = false
    const img = new Image()
    const play = () => {
      if (cancelled || started.current) return
      started.current = true
      const dist = startDist()
      const tl: Timeline = buildTimeline(dist, scale())
      f.style.opacity = '1'
      let elapsed = 0, last = performance.now()
      const tick = (now: number) => {
        const dt = now - last
        last = now
        if (document.hidden) { raf = requestAnimationFrame(tick); return } // aba escondida: pausa
        elapsed += Math.min(dt, 64) // engasgo não vira salto
        paint(frameAt(tl, elapsed), dist - offsetAt(tl, elapsed))
        if (isDone(tl, elapsed)) { paint(PILL.frames - 1, 0); setPlayed(true); return }
        raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }
    const whenSeen = () => {
      io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io?.disconnect(); play() } }, { threshold: 0.5 })
      io.observe(el)
    }
    img.onload = whenSeen
    img.onerror = whenSeen
    img.src = SHEET
    return () => { cancelled = true; cancelAnimationFrame(raf); io?.disconnect() }
  }, [near, still, paint, startDist, scale])

  return (
    <section className="pill" aria-label="Convite para o modo Matrix">
      <div className="pill-stage" ref={stage}>
        <div className="pill-fig" ref={fig}>
          <div className="pill-sprite" ref={spr} style={near ? { backgroundImage: `url(${SHEET})` } : undefined} role="img" aria-label="Personagem de casaco preto e óculos escuros oferecendo uma pílula vermelha" />
          {done && <button type="button" className="pill-hit" onClick={onTake} aria-label="Pegar a pílula vermelha e entrar no modo Matrix" />}
        </div>
        <div className={`pill-bubble${done ? ' show' : ''}`} aria-live="polite">{done && <p>{SPEECH}</p>}</div>
      </div>
    </section>
  )
}
