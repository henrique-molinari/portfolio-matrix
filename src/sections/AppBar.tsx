import { useEffect, useState } from 'react'
import type { SectionInfo } from '../lib/sections'
import type { Scheme } from '../lib/theme'
import { MenuIcon, CloseIcon } from './Icons'
import { ThemeToggle } from './ThemeToggle'
import { cap } from '../lib/text'

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')

interface Props {
  name: string
  sections: SectionInfo[]
  view: 'home' | 'project'
  scheme: Scheme
  onToggleScheme: (from: Element) => void
  onGo: (e: React.MouseEvent<HTMLAnchorElement>, id: string) => void
  /** O botão claro/escuro só existe no visual comercial. */
  showTheme: boolean
}

/** Barra superior do visual comercial. No celular: marca, botão de tema e botão de menu que abre uma lista de seções. */
export function AppBar({ name, sections, view, scheme, onToggleScheme, onGo, showTheme }: Props) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')

  useEffect(() => { // destaca a seção que está na tela
    if (view !== 'home' || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(e.target.id)
    }, { rootMargin: '-35% 0px -60% 0px' })
    sections.forEach((s) => { const el = document.getElementById(s.id); if (el) io.observe(el) })
    return () => io.disconnect()
  }, [sections, view])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const top = (e: React.MouseEvent) => {
    setOpen(false)
    if (view === 'home') { e.preventDefault(); window.scrollTo({ top: 0 }); history.replaceState(null, '', '#/') }
  }

  return (
    <header className="appbar">
      {open && <div className="sheet-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}
      <div className="appbar-in">
        <a className="brand" href="#/" onClick={top}>
          <span className="mono" aria-hidden="true">{initials(name)}</span>
          <span className="brand-name">{name}</span>
        </a>
        {view === 'home' ? (
          <nav id="menu" className={`appnav${open ? ' open' : ''}`} aria-label="Seções">
            <ul>
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} aria-current={active === s.id ? 'true' : undefined} onClick={(e) => { setOpen(false); onGo(e, s.id) }}>{cap(s.label)}</a>
                </li>
              ))}
            </ul>
          </nav>
        ) : (
          <nav className="appnav project-nav" aria-label="Navegação"><ul><li><a href="#/">Início</a></li></ul></nav>
        )}
        <div className="bar-actions">
          {showTheme && <ThemeToggle scheme={scheme} onToggle={onToggleScheme} />}
          {view === 'home' && (
            <button type="button" className="icon-btn menu-btn" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Fechar menu' : 'Abrir menu'} onClick={() => setOpen((o) => !o)}>
              {open ? <CloseIcon /> : <MenuIcon />}
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
