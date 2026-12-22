import { content as c } from '../content'
import { languagesByUse } from '../lib/projects'
import { topicId, visibleSections } from '../lib/sections'
import { useEffect } from 'react'
import { useSecretTap } from './useSecretTap'
import { Panel } from './Panel'
import { ProjectCard } from './ProjectCard'
import { TechTag } from './TechTag'
import { ArrowRightIcon, GithubIcon, LinkedinIcon, MailIcon } from './Icons'
import { Button } from './Button'
import { ext, publicUrl } from './shared'

const shortUrl = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
const period = (x: { inicio?: string; fim?: string; periodo?: string; local?: string }) =>
  [x.periodo || (x.inicio ? `${x.inicio} – ${x.fim || 'atual'}` : ''), x.local].filter(Boolean).join(' · ')
export const SECTIONS = visibleSections(c)

export function Hero({ onSecret, matrix, onToggleMatrix }: { onSecret: () => void; matrix: boolean; onToggleMatrix: () => void }) {
  const { profile: p } = c
  useEffect(() => { if (p.fotoMatrix) new Image().src = publicUrl(p.fotoMatrix) }, [p.fotoMatrix]) // já deixa a outra foto no cache
  const tap = useSecretTap(onSecret) // 10 cliques rápidos em "portfólio" (modo Matrix) abrem o login do admin
  const langs = (c.skills.find((g) => /linguagens/i.test(g.categoria))?.itens.length) ?? languagesByUse(c.projects).length
  return (
    <header className="hero">
      <div className="hero-text">
        <p className="prompt" onClick={tap}>&gt; portfólio<span className="cursor" aria-hidden="true">_</span></p>
        <h1>{p.nome}</h1>
        {p.headline && <p className="lead">{p.headline}</p>}
        {p.localizacao && <p className="muted">{p.localizacao}</p>}
        <p className="cta">
          {p.links.github && <Button variant="solid" href={p.links.github} external icon={<GithubIcon />}>GitHub</Button>}
          {p.links.linkedin && <Button href={p.links.linkedin} external icon={<LinkedinIcon />}>LinkedIn</Button>}
          {c.projects.length > 0 && <Button href="#projetos" iconAfter={<ArrowRightIcon />}>ver projetos</Button>}
        </p>
      </div>
      {p.foto && (
        <figure className="portrait">
          <button type="button" className="portrait-btn" onClick={onToggleMatrix} aria-pressed={matrix} aria-label={`Foto de ${p.nome}. Ativa ou desativa o modo Matrix`}>
            <img src={publicUrl(matrix && p.fotoMatrix ? p.fotoMatrix : p.foto)} alt="" width="240" height="240" fetchPriority="high" />
          </button>
        </figure>
      )}
      {c.projects.length > 0 && (
        <dl className="stats">
          <div><dt>projetos em destaque</dt><dd>{c.projects.length}</dd></div>
          {langs > 0 && <div><dt>linguagens</dt><dd>{langs}</dd></div>}
        </dl>
      )}
    </header>
  )
}

export function Sections() {
  const ids = new Set(SECTIONS.map((s) => s.id))
  const { profile: p } = c
  return (
    <>
      {ids.has('sobre') && <Panel id="sobre" title="sobre">{p.sobre.split(/\n\s*\n/).map((t) => <p className="prose" key={t}>{t}</p>)}</Panel>}
      {ids.has('projetos') && (
        <Panel id="projetos" title="projetos">
          <p className="swipe-hint" aria-hidden="true">deslize para o lado →</p>
          <ul className="cards">
            {c.projects.map((r) => <ProjectCard key={r.name} r={r} />)}
          </ul>
        </Panel>
      )}
      {ids.has('feitos') && (
        <Panel id="feitos" title="feitos">
          <ul className="list">
            {c.achievements.map((a) => (
              <li key={a.titulo}>
                <h3>{a.link ? <a href={a.link} {...ext}>{a.titulo}</a> : a.titulo}</h3>
                {a.data && <p className="muted">{a.data}</p>}
                {a.descricao && <p>{a.descricao}</p>}
                {a.tecnologias && a.tecnologias.length > 0 && <ul className="tags techs">{a.tecnologias.map((t) => <TechTag key={t} nome={t} />)}</ul>}
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {ids.has('experiencia') && (
        <Panel id="experiencia" title="experiência">
          <ul className="list">
            {c.experience.map((x) => (
              <li key={x.cargo + x.empresa + x.inicio}>
                <h3>{x.cargo} · {x.empresa}</h3>
                {period(x) && <p className="muted">{period(x)}</p>}
                {x.descricao && <p>{x.descricao}</p>}
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {ids.has('apresentacoes') && (
        <Panel id="apresentacoes" title="apresentações">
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
        <Panel id="habilidades" title="habilidades">
          {c.skills.map((g) => (
            <div key={g.categoria}>
              {g.categoria && <h3>{g.categoria}</h3>}
              <ul className="tags techs">{g.itens.map((i) => <TechTag key={i} nome={i} />)}</ul>
            </div>
          ))}
        </Panel>
      )}
      {c.topics.map((t, i) => (
        <Panel key={t.titulo + i} id={topicId(i)} title={t.titulo.toLowerCase()}>
          {t.texto.split(/\n\s*\n/).filter(Boolean).map((x) => <p className="prose" key={x}>{x}</p>)}
          {t.itens.length > 0 && <ul className="bullets">{t.itens.map((x) => <li key={x}>{x}</li>)}</ul>}
        </Panel>
      ))}
      {ids.has('contato') && (
        <Panel id="contato" title="contato">
          <p className="muted">Vamos conversar? Estes são os canais públicos.</p>
          <ul className="contacts">
            {p.links.github && <li><a className="contact" href={p.links.github} {...ext}><span className="ico"><GithubIcon /></span><span><strong>GitHub</strong><small>{shortUrl(p.links.github)}</small></span></a></li>}
            {p.links.linkedin && <li><a className="contact" href={p.links.linkedin} {...ext}><span className="ico"><LinkedinIcon /></span><span><strong>LinkedIn</strong><small>{shortUrl(p.links.linkedin)}</small></span></a></li>}
            {p.links.email && <li><a className="contact" href={`mailto:${p.links.email}`}><span className="ico"><MailIcon /></span><span><strong>E-mail</strong><small>{p.links.email}</small></span></a></li>}
          </ul>
        </Panel>
      )}
    </>
  )
}
