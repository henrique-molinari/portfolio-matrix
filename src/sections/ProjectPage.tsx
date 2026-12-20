import { content } from '../content'
import { Decode } from '../effects/Decode'
import { Emblem } from '../effects/Emblem'
import { neighbors } from '../lib/projects'
import { projectHref } from '../lib/route'
import { formatMonthYear } from '../lib/text'
import { ArrowLeftIcon, ArrowRightIcon, CodeIcon, ExternalIcon } from './Icons'
import { ext, publicUrl } from './shared'
import { TechTag } from './TechTag'

export function ProjectPage({ name, fx }: { name: string; fx: boolean }) {
  const { current: p, prev, next } = neighbors(content.projects, name)
  if (!p) {
    return (
      <section className="panel" aria-labelledby="nf">
        <h1 id="nf" className="ph1">Projeto não encontrado</h1>
        <p><a className="btn" href="#/"><ArrowLeftIcon />voltar ao início</a></p>
      </section>
    )
  }
  const d = content.details[p.name]
  const date = formatMonthYear(p.pushed_at, 'long')
  return (
    <article className="project">
      <p className="back"><a className="btn" href="#/"><ArrowLeftIcon />voltar aos projetos</a></p>
      <header className="phead panel">
        <div className="part big">
          {p.imagem ? <img src={publicUrl(p.imagem)} alt={`Logo de ${p.titulo}`} /> : <Emblem name={p.name} />}
        </div>
        <div>
          <p className="prompt">&gt; projeto</p>
          <h1 className="ph1"><Decode text={p.titulo} enabled={fx} /></h1>
          <p className="lead">{d?.resumo || p.description}</p>
          {d?.status && <p className="status">{d.status}</p>}
          <p className="meta">
            {p.language && <span>{p.language}</span>}
            {p.stargazers_count > 0 && <span>★ {p.stargazers_count}</span>}
            {date && <span>atualizado em {date}</span>}
          </p>
          <p className="cta">
            <a className="btn solid" href={p.html_url} {...ext}><CodeIcon />ver código no GitHub</a>
            {p.homepage && <a className="btn" href={p.homepage} {...ext}><ExternalIcon />abrir o projeto</a>}
          </p>
        </div>
      </header>

      {d && d.criei.length > 0 && (
        <section className="panel" aria-labelledby="criei-h">
          <h2 id="criei-h"><span className="p">&gt; </span>o que foi criado</h2>
          <ul className="bullets">{d.criei.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
      )}
      {d && d.conquistas.length > 0 && (
        <section className="panel" aria-labelledby="conq-h">
          <h2 id="conq-h"><span className="p">&gt; </span>conquistas e entregas</h2>
          <ul className="bullets win">{d.conquistas.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
      )}
      {d && d.tecnologias.length > 0 && (
        <section className="panel" aria-labelledby="tec-h">
          <h2 id="tec-h"><span className="p">&gt; </span>tecnologias</h2>
          <ul className="tags techs">{d.tecnologias.map((t) => <TechTag key={t} nome={t} />)}</ul>
          {d.nota && <p className="muted">{d.nota}</p>}
        </section>
      )}

      <nav className="pager" aria-label="Outros projetos">
        {prev ? <a className="btn" href={projectHref(prev.name)}><ArrowLeftIcon />{prev.titulo}</a> : <span />}
        {next ? <a className="btn" href={projectHref(next.name)}>{next.titulo}<ArrowRightIcon /></a> : <span />}
      </nav>
    </article>
  )
}
