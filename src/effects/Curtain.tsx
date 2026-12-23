import { useEffect, useRef } from 'react'
import { DURATION, LEAD, bandFor, cover, frontAt, oldClip, streak, swell, veil } from './rainfront'
import { pick, rainMetrics } from './glyphs'

const EDGE = 4 // largura (px) de cada fatia do véu e passo do recorte
const TONES = ['#e6fff0', '#7dffa0', '#00ff41']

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
    // as letras são desenhadas uma vez, em três tons (a ponta já com o brilho); a cada quadro só se copia
    const set = Array.from({ length: 64 }, pick), box = size * 2, px = Math.ceil(box * dpr)
    const atlas = document.createElement('canvas'), ink = atlas.getContext('2d')!
    atlas.width = px * set.length; atlas.height = px * TONES.length
    TONES.forEach((tone, k) => set.forEach((char, i) => {
      ink.setTransform(dpr, 0, 0, dpr, i * px, k * px)
      ink.font = `${size}px "JetBrains Mono", monospace`
      ink.textBaseline = 'top'
      ink.shadowColor = '#00ff41'; ink.shadowBlur = k === 0 ? size * .8 * dpr : 0
      ink.fillStyle = tone
      ink.fillText(char, size / 2, size / 2)
    }))
    const glyph = () => Math.floor(Math.random() * set.length)

    // seis fios por coluna, cada um com velocidade, comprimento e profundidade próprios
    const columns = Array.from({ length: cols }, () => ({
      text: Array.from({ length: Math.ceil(rows) + 1 }, glyph),
      streaks: Array.from({ length: 6 }, (_, k) => ({ seed: (k + Math.random() * .8) / 6, speed: 12 + Math.random() * 34, len: 12 + Math.random() * 20, depth: .65 + Math.random() * .35 })),
    }))

    const light = new Float32Array(Math.ceil(rows) + 1), tones = new Uint8Array(light.length)
    let raf = 0, prev = 0, t = 0, clipped = -Infinity, half = false
    const frame = (now: number) => {
      // um engasgo (a foto da página, no começo) atrasa a chuva em vez de fazê-la saltar
      t += prev ? Math.min(.034, (now - prev) / 1000) : 0
      prev = now
      const front = frontAt(rows, t)
      ctx.clearRect(0, 0, w, h)
      ctx.globalAlpha = 1
      ctx.drawImage(shade, 0, (front - band + low) * size, w, shade.height)
      columns.forEach(({ text, streaks }, i) => {
        const x = i * col, edge = front + waves[Math.min(waves.length - 1, Math.round((x + col / 2) / EDGE))]
        light.fill(0)
        // onde os fios se cruzam vale o mais forte: cada letra é desenhada uma vez só
        for (const { seed, speed, len, depth } of streaks) {
          const head = edge - streak(t, seed, speed, band)
          const last = Math.min(text.length - 1, Math.ceil(head)), first = Math.max(0, Math.floor(head - len))
          for (let row = first; row <= last; row++) {
            const tail = head - row // contínuo: o brilho acende e apaga aos poucos, sem saltar de linha
            const glow = tail < 0 ? Math.max(0, 1 + tail) : Math.max(0, 1 - tail / len)
            if (glow * depth > light[row]) { light[row] = glow * depth; tones[row] = tail < 1 ? 0 : tail < 3 ? 1 : 2 }
          }
        }
        for (let row = 0; row < text.length; row++) {
          const alpha = light[row] * cover(edge - row, band)
          if (alpha < .03) continue
          if (Math.random() < .03) text[row] = glyph()
          ctx.globalAlpha = alpha
          ctx.drawImage(atlas, text[row] * px, tones[row] * px, px, px, x - size / 2, row * size - size / 2, box, box)
        }
      })
      // mover o recorte recalcula a página toda: só vale a pena de poucas em poucas linhas (o véu esconde o passo)
      if (front - clipped >= 4 || t >= DURATION) { clipped = front; root.style.setProperty('--curtain', oldClip(ridge.map(([x, wave]) => [x, (front + wave - band / 2) * size]), w, h)) }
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
