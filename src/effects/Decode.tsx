import { useEffect, useRef, useState } from 'react'
import { decodeDuration, decodeFrame } from '../lib/decode'

/** E3: decodificação. Texto final fica no DOM para leitores de tela; o embaralhado é aria-hidden. */
export function Decode({ text, enabled }: { text: string; enabled: boolean }) {
  const [anim, setAnim] = useState<string | null>(null) // null = texto final
  const el = useRef<HTMLSpanElement>(null)
  const raf = useRef(0)

  const run = () => {
    cancelAnimationFrame(raf.current)
    const dur = decodeDuration(text.length), t0 = performance.now()
    const tick = (t: number) => {
      const p = (t - t0) / dur
      setAnim(decodeFrame(text, p))
      if (p < 1 && !document.hidden) raf.current = requestAnimationFrame(tick)
      else setAnim(null)
    }
    raf.current = requestAnimationFrame(tick)
  }

  useEffect(() => {
    const node = el.current
    if (!enabled || !node || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { run(); io.disconnect() } }, { threshold: 0.6 })
    io.observe(node)
    return () => { io.disconnect(); cancelAnimationFrame(raf.current) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, enabled])

  return (
    <span ref={el} className="decode glitch" onMouseEnter={enabled ? run : undefined}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{anim ?? text}</span>
    </span>
  )
}
