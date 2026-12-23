import { useEffect, useRef } from 'react'
import { DURATION, LEAD, bandFor, cover, frontAt, oldClip, streak, swell, veil } from './rainfront'
import { pick, rainMetrics } from './glyphs'

const EDGE = 4 // largura (px) de cada fatia do véu e passo do recorte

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
    const shade = document.createElement('canvas'), shadeCtx = shade.getContext('2d')
    if (!canvas || !ctx || !shadeCtx) { calls.current.onHalf(); calls.current.onDone(); return }
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1)
    const { size, col } = rainMetrics(w), cols = Math.ceil(w / col), rows = h / size, band = bandFor(rows)
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.font = `${size}px "JetBrains Mono", monospace`
    ctx.textBaseline = 'top'

    const phase = Math.random() * 6, waves = Array.from({ length: Math.ceil(w / EDGE) + 1 }, (_, i) => swell(i * EDGE, phase))
    // o véu é desenhado uma vez (gradiente vertical que segue a onda); a cada quadro só muda de lugar
    const low = Math.min(...waves), tall = (band + LEAD + Math.max(...waves) - low) * size
    shade.width = w; shade.height = Math.ceil(tall)
    waves.forEach((wave, i) => {
      const front = (wave - low + band) * size, grad = shadeCtx.createLinearGradient(0, front - band * size, 0, front + LEAD * size)
      for (let s = 0; s <= 16; s++) grad.addColorStop(s / 16, `rgba(0,0,0,${veil(band - (s / 16) * (band + LEAD), band).toFixed(3)})`)
      shadeCtx.fillStyle = grad
      shadeCtx.fillRect(i * EDGE, 0, EDGE, shade.height)
    })

    // o recorte usa um ponto a cada 4 fatias: a curva é a mesma e o polígono fica leve
    const ridge = waves.flatMap((wave, i): [number, number][] => (i % 4 === 0 || i === waves.length - 1 ? [[i * EDGE, wave]] : []))
    // três fios por coluna, cada um com velocidade, comprimento e profundidade próprios
    const columns = Array.from({ length: cols }, () => ({
      text: Array.from({ length: Math.ceil(rows) + 1 }, pick),
      streaks: Array.from({ length: 3 }, (_, k) => ({ seed: (k + Math.random() * .8) / 3, speed: 12 + Math.random() * 34, len: 7 + Math.random() * 16, depth: .45 + Math.random() * .55 })),
    }))

    let raf = 0, t0 = 0, half = false
    const frame = (now: number) => {
      t0 ||= now
      const t = (now - t0) / 1000, front = frontAt(rows, t)
      ctx.clearRect(0, 0, w, h)
      ctx.globalAlpha = 1
      ctx.drawImage(shade, 0, (front - band + low) * size, w, shade.height)
      columns.forEach(({ text, streaks }, i) => {
        const x = i * col, edge = front + waves[Math.min(waves.length - 1, Math.round((x + col / 2) / EDGE))]
        for (const { seed, speed, len, depth } of streaks) {
          const d = streak(t, seed, speed, band), head = edge - d
          const last = Math.min(text.length - 1, Math.ceil(head)), first = Math.max(0, Math.floor(head - len))
          for (let row = first; row <= last; row++) {
            const tail = head - row // contínuo: o brilho acende e apaga aos poucos, sem saltar de linha
            const glow = tail < 0 ? Math.max(0, 1 + tail) : Math.max(0, 1 - tail / len)
            const alpha = glow * depth * cover(edge - row, band)
            if (alpha < .03) continue
            if (Math.random() < .03) text[row] = pick()
            ctx.globalAlpha = alpha
            ctx.fillStyle = tail < 1 ? '#d8ffe4' : tail < 3 ? '#7dffa0' : '#00ff41'
            ctx.fillText(text[row], x, row * size)
          }
        }
      })
      root.style.setProperty('--curtain', oldClip(ridge.map(([x, wave]) => [x, (front + wave - band / 2) * size]), w, h))
      if (!half && t > DURATION / 2) { half = true; calls.current.onHalf() }
      if (t >= DURATION) calls.current.onDone()
      else raf = requestAnimationFrame(frame)
    }
    root.style.setProperty('--curtain', 'none')
    raf = requestAnimationFrame(frame)
    calls.current.onReady()
    return () => { cancelAnimationFrame(raf); root.style.removeProperty('--curtain') }
  }, [])

  return <canvas ref={ref} className="curtain" aria-hidden="true" />
}
