import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { edges } from './edges'
import { ArrowLeftIcon, ArrowRightIcon } from './Icons'
import { t } from '../i18n'

/** Lista em carrossel lateral. No computador tem setas; no celular é só deslizar (as setas somem no CSS). */
export function Carousel({ label, children }: { label: string; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null)
  const [can, setCan] = useState({ prev: false, next: false })

  const update = useCallback(() => {
    const el = list.current
    if (el) setCan(edges(el.scrollLeft, el.clientWidth, el.scrollWidth))
  }, [])

  useEffect(() => {
    update()
    if (typeof ResizeObserver === 'undefined' || !list.current) return
    const ro = new ResizeObserver(update)
    ro.observe(list.current)
    return () => ro.disconnect()
  }, [update])

  const move = (dir: 1 | -1) => {
    const el = list.current, card = el?.firstElementChild
    if (!el || !card) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({ left: dir * (card.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || '0')), behavior: still ? 'auto' : 'smooth' })
  }

  return (
    <div className="carousel">
      {(can.prev || can.next) && (
        <div className="carousel-nav">
          <button type="button" className="icon-btn" aria-label={`${label}: ${t('anteriores')}`} aria-disabled={!can.prev} onClick={() => move(-1)}><ArrowLeftIcon /></button>
          <button type="button" className="icon-btn" aria-label={`${label}: ${t('próximos')}`} aria-disabled={!can.next} onClick={() => move(1)}><ArrowRightIcon /></button>
        </div>
      )}
      <ul className="cards" ref={list} onScroll={update}>{children}</ul>
    </div>
  )
}
