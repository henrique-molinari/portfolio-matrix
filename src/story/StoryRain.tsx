import { useEffect, useRef } from 'react'

const GLYPHS = Array.from({ length: 0x60 }, (_, i) => String.fromCharCode(0x30a0 + i)).join('') + '0123456789'
const pick = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]

/** Chuva digital do story: ocupa o palco 9:16 (colunas proporcionais à largura), pausa com a aba oculta. */
export function StoryRain({ playing }: { playing: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = canvas.clientWidth, h = canvas.clientHeight
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const size = Math.max(14, w / 30)
    const cols = Math.ceil(w / size)
    const drops = Array.from({ length: cols }, () => Math.random() * -h / size)
    const speeds = Array.from({ length: cols }, () => 0.25 + Math.random() * 0.55)
    const heads = Array.from({ length: cols }, pick)
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h)
    ctx.font = `${size}px "JetBrains Mono", monospace`; ctx.textBaseline = 'top'
    let raf = 0, last = 0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (document.hidden) { last = 0; return }
      const dt = last ? Math.min(3, (now - last) / 16.67) : 1
      last = now
      ctx.fillStyle = `rgba(0,0,0,${Math.min(0.5, 0.05 * dt).toFixed(3)})`
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < cols; i++) {
        const x = i * size, row = Math.floor(drops[i]), y = row * size
        drops[i] += speeds[i] * 0.6 * dt
        if (y >= 0 && Math.floor(drops[i]) !== row) {
          ctx.fillStyle = '#00ff41'; ctx.fillText(heads[i], x, y - size)
          heads[i] = pick()
          ctx.fillStyle = '#d8ffe4'; ctx.fillText(heads[i], x, y)
        }
        if (drops[i] * size > h && Math.random() > 0.975) drops[i] = Math.random() * -20
      }
    }
    if (playing) raf = requestAnimationFrame(frame)
    else { // quadro parado antes de iniciar
      for (let n = 0; n < 50; n++) for (let i = 0; i < cols; i++) {
        if (Math.random() < 0.6) continue
        ctx.fillStyle = Math.random() < 0.06 ? '#d8ffe4' : '#00b82e'
        ctx.fillText(pick(), i * size, Math.floor(Math.random() * (h / size)) * size)
      }
    }
    return () => cancelAnimationFrame(raf)
  }, [playing])
  return <canvas ref={ref} className="rain" aria-hidden="true" />
}
