import type { ReactNode } from 'react'
import { ArrowRightIcon } from './Icons'
import { TechTag } from './TechTag'
import { t } from '../i18n'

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
        : <button type="button" className="stretch" onClick={onOpen}>{title}<span className="sr-only"> ({t('abrir detalhes')})</span></button>}</h3>
      {sub && <p className="sub">{sub}</p>}
      {summary && <p className="dsum">{summary}</p>}
      {techs && techs.length > 0 && <ul className="tags techs mini">{techs.slice(0, 4).map((t) => <TechTag key={t} nome={t} />)}</ul>}
      <span className="more" aria-hidden="true">{t('ver detalhes')} <ArrowRightIcon /></span>
    </li>
  )
}
