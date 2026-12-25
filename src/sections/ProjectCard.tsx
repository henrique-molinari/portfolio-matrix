import { content } from '../content'
import type { Project } from '../lib/projects'
import { projectHref } from '../lib/route'
import { shortText } from '../lib/text'
import { Emblem } from '../effects/Emblem'
import { ArrowRightIcon } from './Icons'
import { publicUrl } from './shared'
import { TechTag } from './TechTag'
import { t } from '../i18n'

/** Cartão enxuto: arte, título, resumo e algumas tecnologias. Código e site ficam na página do projeto. */
export function ProjectCard({ r }: { r: Project }) {
  const d = content.details[r.name]
  const resumo = d?.resumo
  return (
    <li className="card">
      <div className="bar" aria-hidden="true"><i /><i /><i /><span>{r.name}</span></div>
      <div className="art">
        {r.imagem ? <img src={publicUrl(r.imagem)} alt="" loading="lazy" /> : <Emblem name={r.name} />}
        {r.language && <span className="lang">{r.language}</span>}
      </div>
      <div className="body">
        <h3><a className="stretch" href={projectHref(r.name)}>{r.titulo}</a></h3>
        <p className="dsum">{shortText(resumo || r.description, 130)}</p>
        {d && d.tecnologias.length > 0 && <ul className="tags techs mini">{d.tecnologias.slice(0, 3).map((t) => <TechTag key={t} nome={t} />)}</ul>}
        <span className="more" aria-hidden="true">{t('ver detalhes')} <ArrowRightIcon /></span>
      </div>
    </li>
  )
}
