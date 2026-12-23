import { useEffect, useRef } from 'react'
import { fallSpeed } from './curtain'

const GLYPHS = Array.from({ length: 0x60 }, (_, i) => String.fromCharCode(0x30a0 + i)).join('') + '0123456789:=*+<>|'
/** Velocidade da queda: 1 = ritmo original (linhas por quadro a 60 fps). */
const SPEED = 0.45
/** Distância entre colunas, em larguras de linha: maior = menos colunas. */
const GAP = 1.4
const pick = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]

const normalSpeed = () => (window.innerWidth < 768 ? 0.35 : 0.3) + Math.random() * 0.7

/**
 * E1: chuva digital. Canvas fixo; pausa com aba oculta; DPR<=2; 30 fps no mobile; quadro estático em reduced-motion.
 * Com layer="front" nasce como cortina na frente da página: cada coluna cobre de preto o que já percorreu, e
 * `onCovered` avisa quando a última chega ao fim da tela.
 */
export function MatrixRain({ still, layer = '', onCovered }: { still: boolean; layer?: '' | 'front' | 'reveal'; onCovered?: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const curtain = useRef(layer === 'front') // verdadeiro até a primeira descida terminar
  const covered = useRef(onCovered)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let raf = 0, timer = 0, last = 0
    let cols = 0, size = 16, gap = 22
    let drops: number[] = [], speeds: number[] = [], heads: string[] = [], landed: boolean[] = []
    let w = 0, h = 0

    const setup = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = window.innerWidth; h = window.innerHeight
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const mobile = w < 768
      size = mobile ? 18 : 16 // glifo maior no mobile
      gap = Math.round(size * GAP)
      cols = Math.ceil(w / gap)
      drops = Array.from({ length: cols }, () => Math.random() * (curtain.current ? -4 : -h / size))
      speeds = drops.map((d) => curtain.current ? fallSpeed(h / size, d, Math.random()) / SPEED : normalSpeed())
      landed = drops.map(() => !curtain.current)
      heads = Array.from({ length: cols }, pick)
      // como cortina o fundo começa transparente: quem cobre a página é cada coluna, ao passar
      if (!curtain.current) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h) }
      ctx.font = `${size}px "JetBrains Mono", monospace`
      ctx.textBaseline = 'top'
    }

    const step = (dt: number) => {
      ctx.fillStyle = `rgba(0,0,0,${Math.min(0.5, (curtain.current ? 0.045 : 0.08) * SPEED * dt).toFixed(3)})`
      if (!curtain.current) ctx.fillRect(0, 0, w, h)
      else for (let i = 0; i < cols; i++) ctx.fillRect(i * gap, 0, gap, landed[i] ? h : Math.max(0, Math.floor(drops[i]) * size)) // o rastro só apaga atrás da coluna
      for (let i = 0; i < cols; i++) {
        const x = i * gap, row = Math.floor(drops[i]), y = row * size
        drops[i] += speeds[i] * SPEED * dt
        if (!landed[i] && drops[i] >= 0) { ctx.fillStyle = '#000'; ctx.fillRect(x, Math.max(0, y), gap, (Math.floor(drops[i]) + 1) * size - Math.max(0, y)) }
        if (y >= 0 && Math.floor(drops[i]) !== row) { // só desenha ao entrar numa nova linha
          // cabeça anterior vira verde, nova cabeça é branco-esverdeada
          ctx.fillStyle = '#00ff41'; ctx.fillText(heads[i], x, y - size)
          heads[i] = pick()
          ctx.fillStyle = '#d8ffe4'; ctx.fillText(heads[i], x, y)
        }
        if (drops[i] * size > h) {
          if (!landed[i]) { // chegou ao fim: fecha a sobra e já emenda a próxima leva, para a tela não esvaziar
            landed[i] = true; speeds[i] = normalSpeed()
            ctx.fillStyle = '#000'; ctx.fillRect(x, y + size, gap, h)
            drops[i] = Math.random() * -10
          } else if (Math.random() > 0.975) drops[i] = Math.random() * -20
        }
      }
      if (curtain.current && landed.every(Boolean)) {
        curtain.current = false
        if (w !== window.innerWidth || h !== window.innerHeight) setup() // a tela mudou durante a descida
        covered.current?.()
      }
    }

    const still1 = () => { // quadro estático gerado uma vez
      setup()
      for (let n = 0; n < 60; n++) {
        for (let i = 0; i < cols; i++) {
          if (Math.random() < 0.55) continue
          ctx.fillStyle = Math.random() < 0.06 ? '#d8ffe4' : '#00b82e'
          ctx.fillText(pick(), i * gap, Math.floor(Math.random() * (h / size)) * size)
        }
      }
    }

    const mobile = () => window.innerWidth < 768
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      if (mobile() && t - last < 33) return
      step(Math.min(4, (t - (last || t - 16.7)) / 16.7)) // dt em quadros de 60 fps: mesma velocidade em qualquer taxa
      last = t
    }
    const start = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(loop) }
    const stop = () => { cancelAnimationFrame(raf); raf = 0 }
    const onVis = () => (document.hidden ? stop() : start())
    const onResize = () => {
      clearTimeout(timer)
      timer = window.setTimeout(() => { if (still) still1(); else if (!curtain.current) setup() }, 150)
    }

    if (still) { still1(); window.addEventListener('resize', onResize) }
    else { setup(); start(); document.addEventListener('visibilitychange', onVis); window.addEventListener('resize', onResize) }
    return () => {
      stop(); clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('resize', onResize)
    }
  }, [still])
  return <canvas ref={ref} className={layer ? `rain ${layer}` : 'rain'} aria-hidden="true" data-testid="rain" />
}
