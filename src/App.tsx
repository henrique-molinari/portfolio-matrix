import { useCallback, useEffect, useState } from 'react'
import { MatrixRain } from './effects/MatrixRain'
import { RainWipe } from './effects/RainWipe'
import { useReducedMotion } from './effects/useReducedMotion'
import { Hero, Sections, SECTIONS } from './sections/Sections'

export default function App() {
  const reduced = useReducedMotion()
  const [wipe, setWipe] = useState(0)

  const fx = !reduced // animações ligadas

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
            {SECTIONS.map((s) => (
              <li key={s.id}><a href={`#${s.id}`} onClick={(e) => go(e, s.id)}>{s.label}</a></li>
            ))}
          </ul>
        </nav>
        <main id="conteudo" tabIndex={-1}>
          <Hero fx={fx} />
          <Sections fx={fx} />
        </main>
        <footer className="foot">© Henrique Molinari · tema inspirado em ficção, sem material oficial</footer>
      </div>
    </>
  )
}
