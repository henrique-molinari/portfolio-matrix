import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { bubble } from './effects/bubble'
import { RainWipe } from './effects/RainWipe'
import { Curtain } from './effects/Curtain'
import { PillScene } from './effects/PillScene'
import { useReducedMotion } from './effects/useReducedMotion'
import { Hero, Sections } from './sections/Sections'
import { getLang, setLang, t, type Lang } from './i18n'
import { visibleSections } from './lib/sections'
import { ProjectPage } from './sections/ProjectPage'
import { AchievementPage } from './sections/AchievementPage'
import { DetailPage, backSection, detailTitle } from './sections/DetailPage'
import { ACHIEVEMENTS } from './sections/achievementList'
import { content } from './content'
import { parseRoute, type Route } from './lib/route'
import { trackHit } from './lib/track'
import { applyLook, loadMatrix, loadScheme, lookOf, saveMatrix, saveScheme, type Scheme } from './lib/theme'
import { AppBar } from './sections/AppBar'
import { useSecretTap } from './sections/useSecretTap'

// O painel admin só é baixado quando alguém o abre (fora do JS inicial).
const AdminPage = lazy(() => import('./admin/AdminPage'))
// A chuva digital só é baixada no modo Matrix (o visual comercial não paga esse custo).
const loadRain = () => import('./effects/MatrixRain')
const MatrixRain = lazy(() => loadRain().then((m) => ({ default: m.MatrixRain })))
const UNLOCK_KEY = 'pm_unlock'
const readUnlocked = () => { try { return sessionStorage.getItem(UNLOCK_KEY) === '1' } catch { return false } }

export default function App() {
  const reduced = useReducedMotion()
  const [wipe, setWipe] = useState(0)
  const [waking, setWaking] = useState(false) // saída pela pílula azul
  const [raining, setRaining] = useState(false) // entrada pela pílula: a cortina de chuva está descendo
  const show = useRef<{ done?: () => void; flipped?: boolean }>({})
  const [route, setRoute] = useState<Route>(() => parseRoute(location.hash) ?? { page: 'home' })
  const [unlocked, setUnlocked] = useState(readUnlocked)
  const fx = !reduced // animações ligadas
  const [scheme, setScheme] = useState<Scheme>(loadScheme)
  const [matrix, setMatrix] = useState(loadMatrix)
  const [lang, setLangState] = useState<Lang>(getLang)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sections = useMemo(() => visibleSections(content), [lang])
  const toggleLang = useCallback(() => {
    const next: Lang = getLang() === 'pt' ? 'en' : 'pt'
    setLang(next) // troca o conteúdo antes de o React desenhar de novo
    setLangState(next)
  }, [])
  // #/admin só existe depois do gesto secreto; sem ele, a rota cai na página inicial.
  const view = route.page === 'admin' && !unlocked ? 'home' : route.page
  // O painel admin mantém o visual Matrix (é a única folha de estilo dele).
  const look = view === 'admin' ? 'matrix' : lookOf(scheme, matrix)
  const isMatrix = look === 'matrix'
  const wipeOn = useRef(false)
  useEffect(() => { wipeOn.current = fx && isMatrix }, [fx, isMatrix]) // a chuva de glifos só existe no modo Matrix
  useEffect(() => applyLook(look), [look])

  // claro/escuro: o tema novo aparece numa bolha que cresce a partir do botão
  const toggleScheme = useCallback((from: Element) => {
    const next: Scheme = scheme === 'dark' ? 'light' : 'dark'
    const flip = () => { flushSync(() => setScheme(next)); applyLook(lookOf(next, matrix)); saveScheme(next) }
    if (fx) bubble(from, flip); else flip()
  }, [scheme, matrix, fx])

  const onSecret = useCallback(() => {
    try { sessionStorage.setItem(UNLOCK_KEY, '1') } catch { /* sem storage: vale só até recarregar */ }
    setUnlocked(true)
    location.hash = '#/admin'
  }, [])
  const footTap = useSecretTap(onSecret)
  const onExitAdmin = useCallback(() => {
    try { sessionStorage.removeItem(UNLOCK_KEY) } catch { /* ignora */ }
    setUnlocked(false)
    location.hash = '#/'
  }, [])

  // Troca de página por hash (#/projeto/<repo>), com rain wipe quando há animação.
  useEffect(() => {
    let timer = 0
    const apply = (next: Route, from: Route) => {
      setRoute(next)
      window.scrollTo(0, 0)
      const back = next.page === 'home' ? (from.page === 'project' ? 'projetos' : from.page === 'feito' ? 'feitos' : from.page === 'detalhe' ? backSection(from.kind, from.id) : '') : ''
      if (back) requestAnimationFrame(() => document.getElementById(back)?.scrollIntoView({ behavior: 'auto', block: 'start' }))
    }
    let current = route
    const onHash = () => {
      const next = parseRoute(location.hash)
      if (!next || JSON.stringify(next) === JSON.stringify(current)) return
      const from = current
      current = next
      clearTimeout(timer)
      if (wipeOn.current) { setWipe((n) => n + 1); timer = window.setTimeout(() => apply(next, from), 300) } else apply(next, from)
    }
    window.addEventListener('hashchange', onHash)
    return () => { window.removeEventListener('hashchange', onHash); clearTimeout(timer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fx])

  useEffect(() => {
    const p = route.page === 'project' ? content.projects.find((x) => x.name === route.name) : null
    const f = route.page === 'feito' ? ACHIEVEMENTS.find((x) => x.id === route.id) : null
    if (route.page === 'admin') { document.title = 'Admin'; return }
    const own = p?.titulo ?? f?.titulo ?? (route.page === 'detalhe' ? detailTitle(route.kind, route.id) : undefined)
    document.title = own ? `${own} · Henrique Molinari` : `${content.profile.nome} — ${content.profile.headline || t('Portfólio')} | ${t('Portfólio')}`
  }, [route, lang])

  useEffect(() => { // numa página própria, o foco vai para o conteúdo (trocar de idioma não mexe no foco)
    if (route.page === 'project' || route.page === 'feito' || route.page === 'detalhe') document.getElementById('conteudo')?.focus({ preventScroll: true })
  }, [route])

  useEffect(() => { // contador de acessos (o servidor ignora robôs e o dono logado)
    if (route.page !== 'admin') trackHit(route.page === 'project' ? `#/projeto/${encodeURIComponent(route.name)}` : route.page === 'feito' ? `#/feito/${encodeURIComponent(route.id)}` : route.page === 'detalhe' ? `#/${route.kind}${route.id ? '/' + encodeURIComponent(route.id) : ''}` : '/')
  }, [route])

  useEffect(() => {
    document.documentElement.classList.toggle('calm', reduced)
  }, [reduced])

  const go = useCallback((e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id)
    if (!target) return
    e.preventDefault()
    const jump = () => {
      target.scrollIntoView({ behavior: 'auto', block: 'start' })
      target.focus({ preventScroll: true })
      history.replaceState(null, '', `#${id}`)
    }
    if (wipeOn.current) { setWipe((n) => n + 1); window.setTimeout(jump, 300) } else jump()
  }, [])

  // Pílula azul (só no Matrix): os olhos fecham, o visual volta ao comum por baixo e eles abrem.
  const wakeUp = useCallback(() => {
    const flip = () => { setMatrix(false); saveMatrix(false); window.scrollTo(0, 0) }
    if (!fx) return flip()
    setWaking(true)
    window.setTimeout(flip, 1150)
    window.setTimeout(() => setWaking(false), 2400)
  }, [fx])

  // Pílula vermelha do rodapé: uma cortina de chuva desce a tela e o Matrix já vai entrando atrás dela.
  // Com transição de visualização o site antigo vira uma imagem, recortada pela cortina; sem ela, a troca é no meio da descida.
  const enterMatrix = useCallback(() => {
    if (show.current.flipped) return
    show.current.flipped = true
    flushSync(() => setMatrix(true))
    applyLook('matrix'); saveMatrix(true); window.scrollTo(0, 0)
  }, [])
  const takePill = useCallback(() => {
    if (!fx) return enterMatrix()
    loadRain().then(() => { show.current = {}; setRaining(true) }, enterMatrix)
  }, [fx, enterMatrix])
  const onCurtainReady = useCallback(() => {
    if (!document.startViewTransition) return
    const root = document.documentElement
    root.classList.add('raining')
    const done = new Promise<void>((resolve) => { show.current.done = resolve })
    const t = document.startViewTransition(enterMatrix)
    // a transição dura o que a cortina durar: uma animação vazia segura a imagem antiga até ela acabar
    t.ready.then(() => {
      const hold = root.animate({ opacity: [1, 1] }, { duration: 60000, pseudoElement: '::view-transition' })
      void done.then(() => hold.finish())
    }, () => {})
    void t.finished.finally(() => root.classList.remove('raining'))
  }, [enterMatrix])
  const onCurtainHalf = useCallback(() => { if (!document.startViewTransition) enterMatrix() }, [enterMatrix])
  const onCurtainDone = useCallback(() => { enterMatrix(); show.current.done?.(); setRaining(false) }, [enterMatrix])

  return (
    <>
      <a className="skip" href="#conteudo">{t('pular para o conteúdo')}</a>
      {isMatrix && <Suspense fallback={null}><MatrixRain still={reduced} /></Suspense>}
      {raining && <Curtain onReady={onCurtainReady} onHalf={onCurtainHalf} onDone={onCurtainDone} />}
      {isMatrix && fx && <div className="crt" aria-hidden="true" />}
      {isMatrix && <RainWipe trigger={wipe} />}
      {waking && <div className="wake" aria-hidden="true"><i /><i /></div>}
      {!isMatrix && <div className="orbs" aria-hidden="true"><i /><i /><i /></div>}
      {view !== 'admin' && (
        <AppBar name={content.profile.nome} sections={sections} lang={lang} onToggleLang={toggleLang} view={view === 'home' ? 'home' : 'project'} scheme={scheme} onToggleScheme={toggleScheme} onGo={go} showTheme={!isMatrix} />
      )}
      <div className="shell">
        <main id="conteudo" tabIndex={-1}>
          {view === 'admin' ? <Suspense fallback={<p className="muted">carregando…</p>}><AdminPage onExit={onExitAdmin} /></Suspense>
            : route.page === 'project' ? <ProjectPage name={route.name} /> : route.page === 'feito' ? <AchievementPage id={route.id} /> : route.page === 'detalhe' ? <DetailPage kind={route.kind} id={route.id} /> : <><Hero onSecret={onSecret} matrix={isMatrix} /><Sections /></>}
        </main>
        {view === 'home' && <PillScene key={look} pill={isMatrix ? 'blue' : 'red'} onTake={isMatrix ? wakeUp : takePill} reduced={reduced} />}
        <footer className="foot"><span onClick={footTap}>© Henrique Molinari</span>{isMatrix && ` · ${t('tema inspirado em ficção, sem material oficial')}`}</footer>
      </div>
    </>
  )
}
