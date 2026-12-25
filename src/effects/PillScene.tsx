import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BUBBLE, cameraAt, framesFor, layoutFor, pixelFor, type Layout, type Script } from './pill'
import { publicUrl } from '../sections/shared'
import { TerminalBubble } from './TerminalBubble'
import { t } from '../i18n'

/** A mesma cena dos dois lados: vermelha (site comum, leva ao Matrix) e azul (no Matrix, leva de volta). */
const PILLS = {
  red: { sheet: 'pill/cena.webp', art: 'Personagem em pixel art, de casaco preto e óculos escuros, sai de um portal verde, caminha e oferece uma pílula vermelha', take: 'Pegar a pílula vermelha e entrar no modo Matrix', label: 'Convite para o modo Matrix', speech: 'Se tomar a pílula vermelha, fica no País das Maravilhas e eu vou mostrar até onde vai a toca do coelho.' },
  blue: { sheet: 'pill/cena-azul.webp', art: 'Personagem em pixel art, de casaco preto e óculos escuros, sai de um portal verde, caminha e oferece uma pílula azul', take: 'Pegar a pílula azul e voltar ao site comum', label: 'Convite para voltar ao site comum', speech: 'Se tomar a pílula azul, fim da história. Vai acordar em sua cama e acreditar no que você quiser.' },
} as const
type Pill = keyof typeof PILLS
const STAGE = 292    // altura do palco (.pill-stage em ui.css)
const HEAD_GAP = 12  // do balão (cuja ponta desce 7px) ao cabelo, no celular
const CTL_GAP = 10   // do balão ao botão pular/rever, no celular

interface Assets { script: Script; sheet: HTMLImageElement }

async function load(pill: Pill): Promise<Assets> {
  const r = await fetch(publicUrl('pill/cena.json'), { cache: 'no-cache' })
  if (!r.ok) throw new Error(String(r.status))
  const script = await r.json() as Script
  const sheet = new Image()
  sheet.src = `${publicUrl(PILLS[pill].sheet)}?v=${pill === 'blue' ? script.vb : script.v}`
  await sheet.decode()
  return { script, sheet }
}

/** Chão: uma linha com pedrinhas fixas no mundo (é o que mostra a câmera andando no celular) e pontas que somem. */
function drawGround(c: CanvasRenderingContext2D, w: number, y: number, cam: number, color: string, strength: number) {
  if (strength <= 0) return
  c.fillStyle = color
  for (let x = 0; x < w; x++) {
    const edge = Math.min(1, Math.min(x, w - 1 - x) / 36), wx = x + cam
    c.globalAlpha = Math.ceil(edge * 5) / 5 * strength
    c.fillRect(x, y, 1, 1)
    const h = (Math.imul(wx + 911, 2654435761) >>> 0) % 97
    if (h < 7) c.fillRect(x, y + 2 + (h % 4), h < 3 ? 2 : 1, 1)
  }
  c.globalAlpha = 1
}

/**
 * Cena do rodapé: sai de um portal já andando, guarda a arma, tira a pílula vermelha do casaco e a oferece no meio do palco.
 * No fim aparece o balão; clicar na pílula chama `onTake` (entrar no modo Matrix ou sair dele, conforme a cor).
 * O espaço do palco e do balão é reservado desde o início: nada na página se move. Pausa com a aba escondida ou fora da
 * tela; tem "pular" e "rever"; com "reduzir movimento" mostra direto o último quadro.
 */
export function PillScene({ pill: color, onTake, reduced }: { pill: Pill; onTake: () => void; reduced: boolean }) {
  const { art, take, label, speech } = PILLS[color]
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [assets, setAssets] = useState<Assets | null>(null)
  const [failed, setFailed] = useState(false)
  const [layout, setLayout] = useState<Layout | null>(null)
  const [ended, setEnded] = useState(false)
  const frame = useRef(0)       // quadro atual da apresentação
  const visible = useRef(false)
  const done = !!assets && (ended || reduced)

  // baixa a cena só quando o rodapé se aproxima
  useEffect(() => {
    const el = stage.current
    if (!el) return
    let alive = true
    const get = () => { load(color).then((a) => { if (alive) setAssets(a) }, () => { if (alive) setFailed(true) }) }
    if (typeof IntersectionObserver === 'undefined') { get(); return () => { alive = false } }
    const near = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { near.disconnect(); get() } }, { rootMargin: '900px 0px' })
    const seen = new IntersectionObserver((e) => { visible.current = e[e.length - 1].intersectionRatio >= .45 }, { threshold: [0, .45, .6] })
    near.observe(el); seen.observe(el)
    return () => { alive = false; near.disconnect(); seen.disconnect() }
  }, [color])

  // composição para a largura do palco
  useLayoutEffect(() => {
    const el = stage.current
    if (!el || !assets) return
    const measure = () => setLayout(layoutFor(assets.script, el.clientWidth, pixelFor(window.devicePixelRatio || 1)))
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [assets])

  const paint = useCallback((i: number) => {
    const cv = canvas.current, c = cv?.getContext('2d')
    if (!cv || !c || !assets || !layout) return
    const { script: s, sheet } = assets
    if (cv.width !== layout.w || cv.height !== s.h) { cv.width = layout.w; cv.height = s.h }
    c.imageSmoothingEnabled = false
    c.clearRect(0, 0, layout.w, s.h)
    const k = Math.floor(i), x = s.seq[k][1], cam = cameraAt(s, layout, x)
    const put = (n: number, left: number) => { if (n >= 0) { const r = s.rects[n]; c.drawImage(sheet, r[0], r[1], r[2], r[3], left + r[4], r[5], r[2], r[3]) } }
    drawGround(c, layout.w, s.ground, cam, getComputedStyle(cv).color, 1 - Math.max(0, Math.min(1, (k - s.zoom[0]) / (s.zoom[1] - s.zoom[0]))))
    put(s.seq[k][2], layout.origin - cam - s.portalX)
    put(s.seq[k][0], layout.origin + x - cam - s.cx)
  }, [assets, layout])

  // reprodução: um quadro por atualização de tela a 60 Hz
  useEffect(() => {
    if (!assets || !layout) return
    const end = assets.script.seq.length - 1
    if (done) { frame.current = end; paint(end); return }
    paint(frame.current)
    let raf = 0, last = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = last ? now - last : 0
      last = now
      if (!visible.current || document.hidden) return
      const before = Math.floor(frame.current)
      frame.current = Math.min(end, frame.current + framesFor(dt, assets.script.fps))
      if (Math.floor(frame.current) !== before) paint(frame.current)
      if (frame.current >= end) setEnded(true)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [assets, layout, done, paint])

  // a cor da linha do chão acompanha a troca claro/escuro
  useEffect(() => {
    const mo = new MutationObserver(() => paint(frame.current))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [paint])

  const replay = () => { frame.current = 0; setEnded(false) }

  if (failed) return null
  const hit = assets && layout ? { left: (layout.end + assets.script.pill[0]) * layout.px, bottom: (assets.script.h - assets.script.pill[1]) * layout.px } : undefined
  // no palco largo o balão fica ao lado; no estreito ele desce sobre o vazio do palco, até perto da cabeça do último quadro
  let bubble: React.CSSProperties | undefined, ctl: React.CSSProperties | undefined
  if (assets && layout) {
    const s = assets.script, top = s.rects[s.seq[s.seq.length - 1][0]][5]
    const down = STAGE - (s.h - top) * layout.px - HEAD_GAP      // quanto o balão invade o palco (varia com a densidade da tela)
    bubble = layout.narrow ? { marginBottom: -down } : { left: (layout.end + 60) * layout.px, width: BUBBLE }
    if (layout.narrow) ctl = { top: down + CTL_GAP }             // o botão fica sempre abaixo do balão
  }
  return (
    <section className={`pill ${color}${done ? ' done' : ''}`} aria-label={t(label)}>
      <div className="pill-bubble" aria-live="polite" style={bubble}><TerminalBubble text={t(speech)} on={done} still={reduced} /></div>
      <div className="pill-stage" ref={stage}>
        <canvas ref={canvas} width={1} height={146} role="img" aria-label={t(art)} style={layout ? { width: layout.w * layout.px, height: assets!.script.h * layout.px } : { visibility: 'hidden' }} />
        {done && <button type="button" className="pill-hit" style={hit} onClick={onTake} aria-label={t(take)} />}
        {!reduced && assets && <button type="button" className="pill-ctl" style={ctl} onClick={done ? replay : () => setEnded(true)}>{done ? t('Rever') : t('Pular')}</button>}
      </div>
    </section>
  )
}
