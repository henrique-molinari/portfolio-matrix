import { useEffect, useState } from 'react'
import type { SectionInfo } from '../lib/sections'
import type { Scheme } from '../lib/theme'
import { MenuIcon, CloseIcon } from './Icons'
import { ThemeToggle } from './ThemeToggle'
import { LangSwitch } from './LangSwitch'
import { t, type Lang } from '../i18n'
import { cap } from '../lib/text'


interface Props {
  name: string
  sections: SectionInfo[]
  view: 'home' | 'project'
  scheme: Scheme
  lang: Lang
  onToggleLang: () => void
  onToggleScheme: (from: Element) => void
  onGo: (e: React.MouseEvent<HTMLAnchorElement>, id: string) => void
  /** O botão claro/escuro só existe no visual comercial. */
  showTheme: boolean
}

/** Barra superior do visual comercial. No celular: botão de menu (abre a lista de seções) e nome à esquerda, botão de tema à direita. */
export function AppBar({ name, sections, view, lang, onToggleLang, scheme, onToggleScheme, onGo, showTheme }: Props) {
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
        {view === 'home' && (
          <button type="button" className="icon-btn menu-btn" aria-expanded={open} aria-controls="menu" aria-label={open ? t('Fechar menu') : t('Abrir menu')} onClick={() => setOpen((o) => !o)}>
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        )}
        <a className="brand" href="#/" onClick={top}>
          <span className="brand-name">{name}</span>
        </a>
        {view === 'home' ? (
          <nav id="menu" className={`appnav${open ? ' open' : ''}`} aria-label={t('Seções')}>
            <ul>
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} aria-current={active === s.id ? 'true' : undefined} onClick={(e) => { setOpen(false); onGo(e, s.id) }}>{cap(t(s.label))}</a>
                </li>
              ))}
            </ul>
          </nav>
        ) : (
          <nav className="appnav project-nav" aria-label={t('Navegação')}><ul><li><a href="#/">{t('Início')}</a></li></ul></nav>
        )}
        <div className="bar-actions">
          <LangSwitch lang={lang} onToggle={onToggleLang} />
          {showTheme && <ThemeToggle scheme={scheme} onToggle={onToggleScheme} />}
        </div>
      </div>
    </header>
  )
}
