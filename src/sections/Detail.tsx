import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ArrowRightIcon, CloseIcon } from './Icons'
import { TechTag } from './TechTag'

/** Controla qual item de uma lista está aberto na janela de detalhes. */
export function useDetail<T>(items: T[]) {
  const [index, setIndex] = useState<number | null>(null)
  return { item: index === null ? null : items[index] ?? null, open: (i: number) => setIndex(i), close: () => setIndex(null) }
}

/** Cartão enxuto: título, resumo e "ver detalhes". O botão do título cobre o cartão inteiro (alvo de toque grande, um só foco). */
export function DetailCard({ kicker, title, sub, summary, techs, onOpen, href, logo }: {
  kicker?: string; title: string; sub?: string; summary?: string; techs?: string[]; onOpen?: () => void; href?: string; logo?: ReactNode
}) {
  return (
    <li className="dcard">
      {logo}
      {kicker && <p className="kicker">{kicker}</p>}
      <h3>{href
        ? <a className="stretch" href={href}>{title}</a>
        : <button type="button" className="stretch" onClick={onOpen}>{title}<span className="sr-only"> (abrir detalhes)</span></button>}</h3>
      {sub && <p className="sub">{sub}</p>}
      {summary && <p className="dsum">{summary}</p>}
      {techs && techs.length > 0 && <ul className="tags techs mini">{techs.slice(0, 4).map((t) => <TechTag key={t} nome={t} />)}</ul>}
      <span className="more" aria-hidden="true">ver detalhes <ArrowRightIcon /></span>
    </li>
  )
}

/** Janela de detalhes (elemento <dialog> nativo: foco preso, Esc fecha, foco volta ao cartão). No celular vira uma folha que sobe da base. */
export function DetailDialog({ open, onClose, title, kicker, children }: { open: boolean; onClose: () => void; title: string; kicker?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
    if (!open) return
    document.documentElement.classList.add('modal-open')
    return () => document.documentElement.classList.remove('modal-open')
  }, [open])
  return (
    <dialog ref={ref} className="dialog" aria-labelledby={id} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="dialog-body">
        <header className="dialog-head">
          <div>
            {kicker && <p className="kicker">{kicker}</p>}
            <h2 id={id}>{title}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar"><CloseIcon /></button>
        </header>
        {open && children}
      </div>
    </dialog>
  )
}
