import { useEffect, useState } from 'react'
import { content as c } from '../content'
import { languagesByUse } from '../lib/projects'
import { topicId, visibleSections } from '../lib/sections'
import { shortText } from '../lib/text'
import { useSecretTap } from './useSecretTap'
import { Panel } from './Panel'
import { ProjectCard } from './ProjectCard'
import { TechTag } from './TechTag'
import { ArrowRightIcon, ExternalIcon, GithubIcon, LinkedinIcon, MailIcon } from './Icons'
import { Button } from './Button'
import { DetailCard, DetailDialog, useDetail } from './Detail'
import { ACHIEVEMENTS } from './achievementList'
import { achievementHref } from '../lib/route'
import { ext, publicUrl } from './shared'

const shortUrl = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
const period = (x: { inicio?: string; fim?: string; periodo?: string; local?: string }) =>
  [x.periodo || (x.inicio ? `${x.inicio} – ${x.fim || 'atual'}` : ''), x.local].filter(Boolean).join(' · ')
/** Logo da empresa (arquivo em public/, definido no campo `logo`); sem arquivo, mostra a inicial. */
function CompanyLogo({ nome, logo }: { nome: string; logo?: string }) {
  return <span className="clogo" aria-hidden="true">{logo ? <img src={publicUrl(logo)} alt="" loading="lazy" /> : <b>{nome.trim().charAt(0).toUpperCase()}</b>}</span>
}
const paragraphs = (t: string) => t.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)
export const SECTIONS = visibleSections(c)

/** Faixa decorativa com as tecnologias (o conteúdo completo está em "habilidades"). */
function TechMarquee() {
  const names = c.skills.flatMap((g) => g.itens).slice(0, 16)
  if (names.length === 0) return null
  return (
    <div className="marquee" aria-hidden="true">
      {[0, 1].map((k) => <ul className="marquee-track" key={k}>{names.map((n) => <TechTag key={n} nome={n} />)}</ul>)}
    </div>
  )
}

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
          {c.projects.length > 0 && <Button variant="solid" href="#projetos" iconAfter={<ArrowRightIcon />}>ver projetos</Button>}
          {p.links.github && <Button href={p.links.github} external icon={<GithubIcon />}>GitHub</Button>}
          {p.links.linkedin && <Button href={p.links.linkedin} external icon={<LinkedinIcon />}>LinkedIn</Button>}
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
      <TechMarquee />
    </header>
  )
}

function About() {
  const [first, ...rest] = paragraphs(c.profile.sobre)
  const [open, setOpen] = useState(false)
  return (
    <Panel id="sobre" title="sobre">
      <div className="about">
        <p className="about-lead">{first}</p>
        {rest.length > 0 && <p><Button onClick={() => setOpen(true)} iconAfter={<ArrowRightIcon />}>ler a história completa</Button></p>}
      </div>
      <DetailDialog open={open} onClose={() => setOpen(false)} title={`Sobre ${c.profile.nome.split(' ')[0]}`} kicker="sobre">
        {[first, ...rest].map((t) => <p className="prose" key={t}>{t}</p>)}
      </DetailDialog>
    </Panel>
  )
}

function Achievements() {
  return (
    <Panel id="feitos" title="feitos durante a graduação">
      <ul className="dgrid">
        {ACHIEVEMENTS.map((x) => (
          <DetailCard key={x.id} kicker={x.data} title={x.titulo} summary={shortText(x.descricao ?? '', 150)} techs={x.tecnologias} href={achievementHref(x.id)} />
        ))}
      </ul>
    </Panel>
  )
}

function Experience() {
  const d = useDetail(c.experience)
  const x = d.item
  return (
    <Panel id="experiencia" title="experiência">
      <ul className="dgrid">
        {c.experience.map((e, i) => (
          <DetailCard key={e.cargo + e.empresa + e.inicio} logo={<CompanyLogo nome={e.empresa} logo={e.logo} />} kicker={period(e) || undefined} title={e.cargo} sub={e.empresa} summary={shortText(e.descricao ?? '', 110)} onOpen={() => d.open(i)} />
        ))}
      </ul>
      <DetailDialog open={!!x} onClose={d.close} title={x ? `${x.cargo} · ${x.empresa}` : ''} kicker={x ? period(x) || 'experiência' : undefined}>
        {x && <>
          <p className="dialog-company"><CompanyLogo nome={x.empresa} logo={x.logo} /><strong>{x.empresa}</strong></p>
          {paragraphs(x.descricao ?? '').map((t) => <p className="prose" key={t}>{t}</p>)}
        </>}
      </DetailDialog>
    </Panel>
  )
}

function Talks() {
  const d = useDetail(c.talks)
  const t = d.item
  const when = (x: { evento?: string; data?: string }) => [x.evento, x.data].filter(Boolean).join(' · ')
  return (
    <Panel id="apresentacoes" title="apresentações">
      <ul className="dgrid">
        {c.talks.map((x, i) => <DetailCard key={x.titulo} kicker={when(x) || undefined} title={x.titulo} summary={shortText(x.descricao ?? '', 140)} onOpen={() => d.open(i)} />)}
      </ul>
      <DetailDialog open={!!t} onClose={d.close} title={t?.titulo ?? ''} kicker={t ? when(t) : undefined}>
        {t && <>
          {paragraphs(t.descricao ?? '').map((x) => <p className="prose" key={x}>{x}</p>)}
          {t.link && <p className="dialog-actions"><Button variant="solid" href={t.link} external icon={<ExternalIcon />}>abrir link</Button></p>}
        </>}
      </DetailDialog>
    </Panel>
  )
}

function Topics() {
  const d = useDetail(c.topics)
  const t = d.item
  return (
    <>
      {c.topics.map((x, i) => (
        <Panel key={x.titulo + i} id={topicId(i)} title={x.titulo.toLowerCase()}>
          <ul className="dgrid one"><DetailCard title={x.titulo} summary={shortText(x.texto.split(/\n\s*\n/)[0] ?? '', 160)} onOpen={() => d.open(i)} /></ul>
        </Panel>
      ))}
      <DetailDialog open={!!t} onClose={d.close} title={t?.titulo ?? ''}>
        {t && <>
          {paragraphs(t.texto).map((x) => <p className="prose" key={x}>{x}</p>)}
          {t.itens.length > 0 && <ul className="bullets">{t.itens.map((x) => <li key={x}>{x}</li>)}</ul>}
        </>}
      </DetailDialog>
    </>
  )
}

export function Sections() {
  const ids = new Set(SECTIONS.map((s) => s.id))
  const { profile: p } = c
  return (
    <>
      {ids.has('sobre') && <About />}
      {ids.has('projetos') && (
        <Panel id="projetos" title="projetos">
          <p className="swipe-hint" aria-hidden="true">deslize para o lado →</p>
          <ul className="cards">
            {c.projects.map((r) => <ProjectCard key={r.name} r={r} />)}
          </ul>
        </Panel>
      )}
      {ids.has('feitos') && <Achievements />}
      {ids.has('experiencia') && <Experience />}
      {ids.has('apresentacoes') && <Talks />}
      {ids.has('habilidades') && (
        <Panel id="habilidades" title="habilidades">
          <div className="skill-groups">
            {c.skills.map((g, n) => (
              <section className="skill-group" key={g.categoria || n} aria-label={g.categoria || 'Habilidades'}>
                <header><h3>{g.categoria || 'Habilidades'}</h3><span aria-hidden="true">{g.itens.length}</span></header>
                <ul className="skill-tiles">{g.itens.map((i) => <TechTag key={i} nome={i} />)}</ul>
              </section>
            ))}
          </div>
        </Panel>
      )}
      <Topics />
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
