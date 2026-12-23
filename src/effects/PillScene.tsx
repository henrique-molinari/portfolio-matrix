import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BUBBLE, cameraAt, framesFor, layoutFor, PX, sheetsAt, type Layout, type Script } from './pill'
import { publicUrl } from '../sections/shared'

const SPEECH = 'Se tomar a pílula vermelha, fica no País das Maravilhas e eu vou mostrar até onde vai a toca do coelho.'

type Sheet = ImageBitmap | HTMLImageElement
interface Assets { script: Script; reel: Reel }

/** Planilhas da cena: baixa todas, mas só mantém decodificadas a do quadro atual e a próxima (memória baixa no celular). */
class Reel {
  private blobs: Promise<Blob>[]
  private open = new Map<number, Sheet | null>() // null = decodificando
  private onReady = () => {}
  private onFail = () => {}
  private failed = false
  constructor(private script: Script) {
    this.blobs = Array.from({ length: script.sheets }, (_, i) => fetch(this.url(i)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob() }))
    this.blobs.forEach((b) => b.catch(() => this.fail()))
  }
  private fail() { this.failed = true; this.onFail() }
  listen(onReady: () => void, onFail: () => void) { this.onReady = onReady; this.onFail = onFail; if (this.failed) onFail() }
  private url(i: number) { return `${publicUrl(`pill/cena-${i}.webp`)}?v=${this.script.v}` }
  private async decode(i: number): Promise<Sheet> {
    const blob = await this.blobs[i]
    if (typeof createImageBitmap === 'function') return createImageBitmap(blob)
    const img = new Image()
    img.src = this.url(i)
    await img.decode()
    return img
  }
  /** Abre o que o quadro `k` precisa e adianta a próxima planilha. Devolve true se já dá para desenhar. */
  ready(k: number): boolean {
    const now = sheetsAt(this.script, k), keep = new Set([...now, Math.min(this.script.sheets - 1, Math.max(0, ...now) + 1)])
    for (const [i, s] of this.open) if (s && !keep.has(i)) { if ('close' in s) s.close(); this.open.delete(i) }
    for (const i of keep) if (!this.open.has(i)) {
      this.open.set(i, null)
      this.decode(i).then((s) => { this.open.set(i, s); this.onReady() }, () => this.fail())
    }
    return now.every((i) => this.open.get(i))
  }
  get(i: number) { return this.open.get(i) }
  dispose() { this.listen(() => {}, () => {}); for (const s of this.open.values()) if (s && 'close' in s) s.close(); this.open.clear() }
}

async function load(): Promise<Assets> {
  const r = await fetch(publicUrl('pill/cena.json'), { cache: 'no-cache' })
  if (!r.ok) throw new Error(String(r.status))
  const script = await r.json() as Script
  return { script, reel: new Reel(script) }
}

/** Chão: uma linha com pedrinhas fixas no mundo (é o que mostra a câmera andando no celular) e pontas que somem. */
function drawGround(c: CanvasRenderingContext2D, w: number, y: number, cam: number, color: string, strength: number) {
  if (strength <= 0) return
  c.fillStyle = color
  for (let x = 0; x < w; x++) {
    const edge = Math.min(1, Math.min(x, w - 1 - x) / 144), wx = x + cam
    c.globalAlpha = Math.ceil(edge * 20) / 20 * strength
    c.fillRect(x, y, 1, 4)
    const h = (Math.imul(wx + 911, 2654435761) >>> 0) % 97
    if (h < 2) c.fillRect(x, y + 10 + ((wx >>> 3) % 4) * 4, h < 1 ? 8 : 4, 4)
  }
  c.globalAlpha = 1
}

/**
 * Cena do rodapé: sai de um portal já andando, guarda a arma, tira a pílula vermelha do casaco e a oferece no meio do palco.
 * No fim aparece o balão; clicar na pílula chama `onTake` (entrar no modo Matrix).
 * O espaço do palco e do balão é reservado desde o início: nada na página se move. Pausa com a aba escondida ou fora da
 * tela; tem "pular" e "rever"; com "reduzir movimento" mostra direto o último quadro.
 */
export function PillScene({ onTake, reduced }: { onTake: () => void; reduced: boolean }) {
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
    const get = () => { load().then((a) => { if (alive) setAssets(a) }, () => { if (alive) setFailed(true) }) }
    if (typeof IntersectionObserver === 'undefined') { get(); return () => { alive = false } }
    const near = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { near.disconnect(); get() } }, { rootMargin: '900px 0px' })
    const seen = new IntersectionObserver((e) => { visible.current = e[e.length - 1].intersectionRatio >= .45 }, { threshold: [0, .45, .6] })
    near.observe(el); seen.observe(el)
    return () => { alive = false; near.disconnect(); seen.disconnect() }
  }, [])

  // composição para a largura do palco
  useLayoutEffect(() => {
    const el = stage.current
    if (!el || !assets) return
    const measure = () => setLayout(layoutFor(assets.script, el.clientWidth))
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [assets])

  const paint = useCallback((i: number) => {
    const cv = canvas.current, c = cv?.getContext('2d')
    if (!cv || !c || !assets || !layout) return
    const { script: s, reel } = assets, k = Math.floor(i)
    if (!reel.ready(k)) return
    // tela com densidade quebrada (2,6 no celular): desenha no múltiplo inteiro acima e o navegador reduz; os pixels ficam iguais e nítidos
    const d = Math.min(3, Math.max(1, Math.ceil((window.devicePixelRatio || 1) * PX)))
    if (cv.width !== layout.w * d || cv.height !== s.h * d) { cv.width = layout.w * d; cv.height = s.h * d }
    c.setTransform(d, 0, 0, d, 0, 0)
    c.imageSmoothingEnabled = false
    c.clearRect(0, 0, layout.w, s.h)
    const x = s.seq[k][1], cam = cameraAt(s, layout, x)
    const put = (n: number, left: number) => { if (n >= 0) { const r = s.rects[n], sheet = reel.get(r[6]); if (sheet) c.drawImage(sheet, r[0], r[1], r[2], r[3], left + r[4], r[5], r[2], r[3]) } }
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
      if (!visible.current || document.hidden || !assets.reel.ready(Math.floor(frame.current))) return
      const before = Math.floor(frame.current)
      frame.current = Math.min(end, frame.current + framesFor(dt, assets.script.fps))
      if (Math.floor(frame.current) !== before) paint(frame.current)
      if (frame.current >= end) setEnded(true)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [assets, layout, done, paint])

  // planilha pronta: redesenha (vale para o quadro final, que não tem reprodução correndo)
  useEffect(() => {
    assets?.reel.listen(() => paint(frame.current), () => setFailed(true))
  }, [assets, paint])
  useEffect(() => () => assets?.reel.dispose(), [assets])

  // a cor da linha do chão acompanha a troca claro/escuro
  useEffect(() => {
    const mo = new MutationObserver(() => paint(frame.current))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [paint])

  const replay = () => { frame.current = 0; setEnded(false) }

  if (failed) return null
  const pill = assets && layout ? { left: (layout.end + assets.script.pill[0]) * PX, top: assets.script.pill[1] * PX } : undefined
  return (
    <section className={`pill${done ? ' done' : ''}`} aria-label="Convite para o modo Matrix">
      <div className="pill-bubble" aria-live="polite" style={layout && !layout.narrow ? { left: (layout.end + 240) * PX, width: BUBBLE } : undefined}><p>{SPEECH}</p></div>
      <div className="pill-stage" ref={stage}>
        <canvas ref={canvas} width={1} height={584} role="img" aria-label="Personagem em pixel art, de casaco preto e óculos escuros, sai de um portal verde, caminha e oferece uma pílula vermelha" style={layout ? { width: layout.w * PX } : undefined} />
        {done && <button type="button" className="pill-hit" style={pill} onClick={onTake} aria-label="Pegar a pílula vermelha e entrar no modo Matrix" />}
        {!reduced && assets && <button type="button" className="pill-ctl" onClick={done ? replay : () => setEnded(true)}>{done ? 'Rever' : 'Pular'}</button>}
      </div>
    </section>
  )
}
