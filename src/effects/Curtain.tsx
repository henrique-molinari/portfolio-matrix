import { useEffect, useRef } from 'react'
import { FALL, bandFor, headAt, oldClip } from './rainfront'
import { pick } from './glyphs'

/**
 * Entrada no Matrix: uma faixa de chuva desce a tela uma vez. O que está atrás dela já é o site novo e o que está à
 * frente ainda é o antigo (quem recorta o antigo é a variável --curtain, usada na transição de visualização).
 */
export function Curtain({ onReady, onHalf, onDone }: { onReady: () => void; onHalf: () => void; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const calls = useRef({ onReady, onHalf, onDone })

  useEffect(() => {
    const canvas = ref.current, root = document.documentElement
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) { calls.current.onHalf(); calls.current.onDone(); return }
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1)
    const size = w < 768 ? 18 : 16, col = Math.round(size * 1.4), cols = Math.ceil(w / col), rows = h / size, band = bandFor(rows)
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.font = `${size}px "JetBrains Mono", monospace`
    ctx.textBaseline = 'top'
    const fall = Array.from({ length: cols }, () => ({ start: -Math.random() * 6, dur: FALL.min + Math.random() * (FALL.max - FALL.min), text: Array.from({ length: band }, pick) }))

    let raf = 0, t0 = 0, half = false
    const frame = (now: number) => {
      t0 ||= now
      const t = (now - t0) / 1000
      const heads = fall.map((f) => headAt(rows, f.start, f.dur, t))
      ctx.clearRect(0, 0, w, h)
      heads.forEach((head, i) => {
        const x = i * col, top = Math.floor(head)
        for (let k = 0; k < band; k++) {
          const y = (top - k) * size
          if (y <= -size || y >= h) continue
          ctx.globalAlpha = Math.min(1, (band - k) / (band * .4)) // a parte de trás se desfaz e deixa o site aparecer
          ctx.fillStyle = '#000'; ctx.fillRect(x, y, col, size)
          if (Math.random() < .03) fall[i].text[k] = pick()
          ctx.fillStyle = k === 0 ? '#d8ffe4' : '#00ff41'
          ctx.globalAlpha *= 1 - k / band
          ctx.fillText(fall[i].text[k], x, y)
        }
      })
      ctx.globalAlpha = 1
      root.style.setProperty('--curtain', oldClip(heads, col, size, h))
      if (!half && t > FALL.min / 2) { half = true; calls.current.onHalf() }
      if (heads.every((head) => head >= rows + band)) calls.current.onDone()
      else raf = requestAnimationFrame(frame)
    }
    root.style.setProperty('--curtain', 'none')
    raf = requestAnimationFrame(frame)
    calls.current.onReady()
    return () => { cancelAnimationFrame(raf); root.style.removeProperty('--curtain') }
  }, [])

  return <canvas ref={ref} className="curtain" aria-hidden="true" />
}
