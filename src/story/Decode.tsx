import { useEffect, useState } from 'react'

const GLYPHS = '01<>/\\|=+*#$%&'
/** Revela o texto letra a letra, com caracteres ASCII aleatórios no resto (mesma largura em fonte mono, sem salto de layout). */
export function Decode({ text, delay = 0, dur = 1000 }: { text: string; delay?: number; dur?: number }) {
  const [out, setOut] = useState(() => ' '.repeat(text.length))
  useEffect(() => {
    let raf = 0
    const t0 = performance.now() + delay
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - t0) / dur))
      if (now >= t0) {
        const fixed = Math.floor(p * text.length)
        setOut(text.split('').map((c, i) => (c === ' ' ? ' ' : i < fixed ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(''))
      }
      if (p < 1) raf = requestAnimationFrame(tick)
      else setOut(text)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [text, delay, dur])
  return <span aria-label={text}>{out}</span>
}
