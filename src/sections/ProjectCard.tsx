import { content } from '../content'
import type { Project } from '../lib/projects'
import { projectHref } from '../lib/route'
import { formatMonthYear, shortText } from '../lib/text'
import { Emblem } from '../effects/Emblem'
import { ArrowRightIcon, CodeIcon, ExternalIcon } from './Icons'
import { Button } from './Button'
import { publicUrl } from './shared'

export function ProjectCard({ r }: { r: Project }) {
  const resumo = content.details[r.name]?.resumo
  const date = formatMonthYear(r.pushed_at)
  return (
    <li className="card">
      <div className="bar" aria-hidden="true"><i /><i /><i /><span>{r.name}</span></div>
      <div className="art">
        {r.imagem ? <img src={publicUrl(r.imagem)} alt="" loading="lazy" /> : <Emblem name={r.name} />}
        {r.language && <span className="lang">{r.language}</span>}
      </div>
      <div className="body">
        <h3><a className="stretch" href={projectHref(r.name)}>{r.titulo}</a></h3>
        <p>{resumo ? shortText(resumo) : r.description}</p>
        <p className="meta">
          {r.language && <span>{r.language}</span>}
          {r.stargazers_count > 0 && <span>★ {r.stargazers_count}</span>}
          {date && <span>atualizado em {date}</span>}
        </p>
        <p className="links">
          <Button size="sm" iconAfter={<ArrowRightIcon />}>ver detalhes</Button>
          {r.html_url && <Button size="sm" href={r.html_url} external icon={<CodeIcon />}>código<span className="sr-only"> de {r.titulo} no GitHub</span></Button>}
          {r.homepage && <Button size="sm" href={r.homepage} external icon={<ExternalIcon />}>site<span className="sr-only"> de {r.titulo}</span></Button>}
        </p>
      </div>
    </li>
  )
}
