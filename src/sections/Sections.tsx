import type { ReactNode } from 'react'
import { content } from '../content'
import { Decode } from '../effects/Decode'
import { Emblem } from '../effects/Emblem'
import { projectHref } from '../lib/route'
import { projectImage } from './ProjectPage'

const c = content
const shortText = (t: string) => { const first = t.split(/(?<=\.)\s/)[0]; return first.length > 190 ? first.slice(0, 187).trimEnd() + '…' : first }
export const SECTIONS = [
  { id: 'sobre', label: 'sobre', show: c.profile.sobre !== '' },
  { id: 'projetos', label: 'projetos', show: c.projects.length > 0 },
  { id: 'feitos', label: 'feitos', show: c.achievements.length > 0 },
  { id: 'experiencia', label: 'experiência', show: c.experience.length > 0 },
  { id: 'apresentacoes', label: 'apresentações', show: c.talks.length > 0 },
  { id: 'habilidades', label: 'habilidades', show: c.skills.length > 0 },
  { id: 'contato', label: 'contato', show: Object.values(c.profile.links).some(Boolean) },
].filter((s) => s.show)

function Panel({ id, title, fx, children }: { id: string; title: string; fx: boolean; children: ReactNode }) {
  return (
    <section id={id} className="panel" aria-labelledby={`${id}-h`} tabIndex={-1}>
      <h2 id={`${id}-h`}><span className="p">&gt; </span><Decode text={title} enabled={fx} /></h2>
      {children}
    </section>
  )
}
const ext = { target: '_blank', rel: 'noopener noreferrer' } as const

export function Hero({ fx }: { fx: boolean }) {
  const { profile: p } = c
  const langs = new Set(c.projects.map((r) => r.language).filter(Boolean)).size
  return (
    <header className="hero">
      <p className="prompt">&gt; portfólio<span className="cursor" aria-hidden="true">_</span></p>
      <h1><Decode text={p.nome} enabled={fx} /></h1>
      {p.headline && <p className="lead">{p.headline}</p>}
      {p.localizacao && <p className="muted">{p.localizacao}</p>}
      <p className="cta">
        {p.links.github && <a className="btn solid" href={p.links.github} {...ext}>GitHub</a>}
        {p.links.linkedin && <a className="btn" href={p.links.linkedin} {...ext}>LinkedIn</a>}
        {c.projects.length > 0 && <a className="btn ghost" href="#projetos">ver projetos ↓</a>}
      </p>
      {c.projects.length > 0 && (
        <dl className="stats">
          <div><dt>projetos públicos</dt><dd>{c.projects.length}</dd></div>
          {langs > 0 && <div><dt>linguagens</dt><dd>{langs}</dd></div>}
        </dl>
      )}
    </header>
  )
}

export function Sections({ fx }: { fx: boolean }) {
  const ids = new Set(SECTIONS.map((s) => s.id))
  const { profile: p } = c
  const date = (iso: string) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }) : '')
  return (
    <>
      {ids.has('sobre') && <Panel id="sobre" title="sobre" fx={fx}><p className="prose">{p.sobre}</p></Panel>}
      {ids.has('projetos') && (
        <Panel id="projetos" title="projetos" fx={fx}>
          <ul className="cards">
            {c.projects.map((r) => (
              <li key={r.name} className="card">
                <div className="bar" aria-hidden="true"><i /><i /><i /><span>{r.name}</span></div>
                <div className="art">
                  {r.imagem ? <img src={projectImage(r.imagem)} alt="" loading="lazy" /> : <Emblem name={r.name} />}
                  {r.language && <span className="lang">{r.language}</span>}
                </div>
                <div className="body">
                  <h3><a className="stretch" href={projectHref(r.name)}>{r.titulo}</a></h3>
                  <p>{c.details[r.name]?.resumo ? shortText(c.details[r.name].resumo) : r.description}</p>
                  <p className="meta">
                    {r.language && <span>{r.language}</span>}
                    {r.stargazers_count > 0 && <span>★ {r.stargazers_count}</span>}
                    {r.pushed_at && <span>atualizado em {date(r.pushed_at)}</span>}
                  </p>
                  <p className="links">
                    <span className="more" aria-hidden="true">ver detalhes →</span>
                    <a href={r.html_url} {...ext}>código<span className="sr-only"> de {r.titulo} no GitHub</span></a>
                    {r.homepage && <a href={r.homepage} {...ext}>site<span className="sr-only"> de {r.titulo}</span></a>}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {ids.has('feitos') && (
        <Panel id="feitos" title="feitos" fx={fx}>
          <ul className="list">
            {c.achievements.map((a) => (
              <li key={a.titulo}>
                <h3>{a.link ? <a href={a.link} {...ext}>{a.titulo}</a> : a.titulo}</h3>
                {a.data && <p className="muted">{a.data}</p>}
                {a.descricao && <p>{a.descricao}</p>}
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {ids.has('experiencia') && (
        <Panel id="experiencia" title="experiência" fx={fx}>
          <ul className="list">
            {c.experience.map((x) => (
              <li key={x.cargo + x.empresa + x.inicio}>
                <h3>{x.cargo} · {x.empresa}</h3>
                <p className="muted">{x.inicio} – {x.fim || 'atual'}{x.local ? ` · ${x.local}` : ''}</p>
                {x.descricao && <p>{x.descricao}</p>}
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {ids.has('apresentacoes') && (
        <Panel id="apresentacoes" title="apresentações" fx={fx}>
          <ul className="list">
            {c.talks.map((t) => (
              <li key={t.titulo}>
                <h3>{t.link ? <a href={t.link} {...ext}>{t.titulo}</a> : t.titulo}</h3>
                <p className="muted">{[t.evento, t.data].filter(Boolean).join(' · ')}</p>
                {t.descricao && <p>{t.descricao}</p>}
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {ids.has('habilidades') && (
        <Panel id="habilidades" title="habilidades" fx={fx}>
          {c.skills.map((g) => (
            <div key={g.categoria}>
              <h3>{g.categoria}</h3>
              <ul className="tags">{g.itens.map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
          ))}
        </Panel>
      )}
      {ids.has('contato') && (
        <Panel id="contato" title="contato" fx={fx}>
          <ul className="list">
            {p.links.github && <li><a href={p.links.github} {...ext}>GitHub · henrique-molinari</a></li>}
            {p.links.linkedin && <li><a href={p.links.linkedin} {...ext}>LinkedIn · henrique-molinari</a></li>}
            {p.links.email && <li><a href={`mailto:${p.links.email}`}>{p.links.email}</a></li>}
            {p.links.site && <li><a href={p.links.site} {...ext}>{p.links.site}</a></li>}
          </ul>
        </Panel>
      )}
    </>
  )
}
