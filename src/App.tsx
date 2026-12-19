import { useCallback, useEffect, useState } from 'react'
import { MatrixRain } from './effects/MatrixRain'
import { RainWipe } from './effects/RainWipe'
import { useReducedMotion } from './effects/useReducedMotion'
import { Hero, Sections, SECTIONS } from './sections/Sections'
import { ProjectPage } from './sections/ProjectPage'
import { content } from './content'
import { parseRoute, type Route } from './lib/route'

export default function App() {
  const reduced = useReducedMotion()
  const [wipe, setWipe] = useState(0)
  const [route, setRoute] = useState<Route>(() => parseRoute(location.hash) ?? { page: 'home' })
  const fx = !reduced // animações ligadas

  // Troca de página por hash (#/projeto/<repo>), com rain wipe quando há animação.
  useEffect(() => {
    let timer = 0
    const apply = (next: Route, from: Route) => {
      setRoute(next)
      window.scrollTo(0, 0)
      if (next.page === 'home' && from.page === 'project') {
        requestAnimationFrame(() => document.getElementById('projetos')?.scrollIntoView({ behavior: 'auto', block: 'start' }))
      }
    }
    let current = route
    const onHash = () => {
      const next = parseRoute(location.hash)
      if (!next || JSON.stringify(next) === JSON.stringify(current)) return
      const from = current
      current = next
      clearTimeout(timer)
      if (fx) { setWipe((n) => n + 1); timer = window.setTimeout(() => apply(next, from), 300) } else apply(next, from)
    }
    window.addEventListener('hashchange', onHash)
    return () => { window.removeEventListener('hashchange', onHash); clearTimeout(timer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fx])

  useEffect(() => {
    const p = route.page === 'project' ? content.projects.find((x) => x.name === route.name) : null
    document.title = p ? `${p.titulo} · Henrique Molinari` : `${content.profile.nome} — ${content.profile.headline || 'Portfólio'} | Portfólio`
    if (route.page === 'project') document.getElementById('conteudo')?.focus({ preventScroll: true })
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
      if (fx) { target.classList.add('hit'); window.setTimeout(() => target.classList.remove('hit'), 220) }
    }
    if (fx) { setWipe((n) => n + 1); window.setTimeout(jump, 300) } else jump()
  }, [fx])

  return (
    <>
      <a className="skip" href="#conteudo">pular para o conteúdo</a>
      <MatrixRain still={reduced} />
      {fx && <div className="crt" aria-hidden="true" />}
      <RainWipe trigger={wipe} />
      <div className="shell">
        <nav className="nav" aria-label="Seções">
          <ul>
            {route.page === 'project' && <li><a href="#/">início</a></li>}
            {route.page === 'home' && SECTIONS.map((s) => (
              <li key={s.id}><a href={`#${s.id}`} onClick={(e) => go(e, s.id)}>{s.label}</a></li>
            ))}
          </ul>
        </nav>
        <main id="conteudo" tabIndex={-1}>
          {route.page === 'project' ? <ProjectPage name={route.name} fx={fx} /> : <><Hero fx={fx} /><Sections fx={fx} /></>}
        </main>
        <footer className="foot">© Henrique Molinari · tema inspirado em ficção, sem material oficial</footer>
      </div>
    </>
  )
}
