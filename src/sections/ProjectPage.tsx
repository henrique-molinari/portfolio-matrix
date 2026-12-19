import { content } from '../content'
import { Decode } from '../effects/Decode'
import { Emblem } from '../effects/Emblem'
import { assetUrl, projectHref } from '../lib/route'

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const
export const projectImage = (path: string) => assetUrl(path, import.meta.env.BASE_URL)

export function ProjectPage({ name, fx }: { name: string; fx: boolean }) {
  const list = content.projects
  const i = list.findIndex((p) => p.name === name)
  const p = list[i]
  if (!p) {
    return (
      <section className="panel" aria-labelledby="nf">
        <h1 id="nf" className="ph1">Projeto não encontrado</h1>
        <p><a href="#/">← voltar ao início</a></p>
      </section>
    )
  }
  const d = content.details[p.name]
  const prev = i > 0 ? list[i - 1] : null
  const next = i < list.length - 1 ? list[i + 1] : null
  const date = p.pushed_at ? new Date(p.pushed_at).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) : ''
  return (
    <article className="project">
      <p className="back"><a href="#/">← voltar aos projetos</a></p>
      <header className="phead panel">
        <div className="part big">
          {p.imagem ? <img src={projectImage(p.imagem)} alt={`Logo de ${p.titulo}`} /> : <Emblem name={p.name} />}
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
            <a className="btn solid" href={p.html_url} {...ext}>ver código no GitHub</a>
            {p.homepage && <a className="btn" href={p.homepage} {...ext}>abrir o projeto</a>}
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
          <ul className="tags">{d.tecnologias.map((t) => <li key={t}>{t}</li>)}</ul>
          {d.nota && <p className="muted">{d.nota}</p>}
        </section>
      )}

      <nav className="pager" aria-label="Outros projetos">
        {prev ? <a href={projectHref(prev.name)}>← {prev.titulo}</a> : <span />}
        {next ? <a href={projectHref(next.name)}>{next.titulo} →</a> : <span />}
      </nav>
    </article>
  )
}
