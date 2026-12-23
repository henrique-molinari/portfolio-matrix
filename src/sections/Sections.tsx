import { useEffect } from 'react'
import { content as c } from '../content'
import { languagesByUse } from '../lib/projects'
import { topicId, visibleSections } from '../lib/sections'
import { shortText } from '../lib/text'
import { useSecretTap } from './useSecretTap'
import { Panel } from './Panel'
import { Carousel } from './Carousel'
import { ProjectCard } from './ProjectCard'
import { TechTag } from './TechTag'
import { ArrowRightIcon, GithubIcon, LinkedinIcon, MailIcon, PinIcon, WhatsappIcon } from './Icons'
import { Button } from './Button'
import { DetailCard } from './Detail'
import { CompanyLogo, period } from './CompanyLogo'
import { EXPERIENCES, TALKS, TOPICS } from './detailList'
import { ACHIEVEMENTS } from './achievementList'
import { achievementHref, detailHref } from '../lib/route'
import { ext, publicUrl } from './shared'

const shortUrl = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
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

export function Hero({ onSecret, matrix }: { onSecret: () => void; matrix: boolean }) {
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
        {p.localizacao && <p className="muted place"><PinIcon />{p.localizacao}</p>}
        <p className="cta">
          {c.projects.length > 0 && <Button variant="solid" href="#projetos" iconAfter={<ArrowRightIcon />}>ver projetos</Button>}
          {p.links.github && <Button href={p.links.github} external icon={<GithubIcon />}>GitHub</Button>}
          {p.links.linkedin && <Button href={p.links.linkedin} external icon={<LinkedinIcon />}>LinkedIn</Button>}
        </p>
      </div>
      {p.foto && (
        <figure className="portrait">
          <div className="portrait-frame">
            <img src={publicUrl(matrix && p.fotoMatrix ? p.fotoMatrix : p.foto)} alt={`Foto de ${p.nome}`} width="240" height="240" fetchPriority="high" />
          </div>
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
  return (
    <Panel id="sobre" title="sobre">
      <div className="about">
        <p className="about-lead">{first}</p>
        {rest.length > 0 && <p><Button href={detailHref('sobre')} iconAfter={<ArrowRightIcon />}>ler a história completa</Button></p>}
      </div>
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
  return (
    <Panel id="experiencia" title="experiência">
      <ul className="dgrid">
        {EXPERIENCES.map((e) => (
          <DetailCard key={e.id} logo={<CompanyLogo nome={e.empresa} logo={e.logo} />} kicker={period(e) || undefined} title={e.cargo} sub={e.empresa} summary={e.resumo || shortText(e.descricao ?? '', 110)} href={detailHref('experiencia', e.id)} />
        ))}
      </ul>
    </Panel>
  )
}

function Talks() {
  const when = (x: { evento?: string; data?: string }) => [x.evento, x.data].filter(Boolean).join(' · ')
  return (
    <Panel id="apresentacoes" title="apresentações">
      <ul className="dgrid">
        {TALKS.map((x) => <DetailCard key={x.id} kicker={when(x) || undefined} title={x.titulo} summary={shortText(x.descricao ?? '', 140)} href={detailHref('apresentacao', x.id)} />)}
      </ul>
    </Panel>
  )
}

function Topics() {
  return (
    <>
      {TOPICS.map((x, i) => (
        <Panel key={x.id} id={topicId(i)} title={x.titulo.toLowerCase()}>
          <ul className="dgrid one"><DetailCard title={x.titulo} summary={shortText(x.texto.split(/\n\s*\n/)[0] ?? '', 160)} href={detailHref('topico', x.id)} /></ul>
        </Panel>
      ))}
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
          <Carousel label="Projetos">
            {c.projects.map((r) => <ProjectCard key={r.name} r={r} />)}
          </Carousel>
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
                <header><h3>{g.categoria || 'Habilidades'}</h3></header>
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
            {p.links.whatsapp && <li><a className="contact" href={p.links.whatsapp} {...ext}><span className="ico"><WhatsappIcon /></span><span><strong>WhatsApp</strong><small>Enviar mensagem</small></span></a></li>}
            {p.links.email && <li><a className="contact" href={`mailto:${p.links.email}`}><span className="ico"><MailIcon /></span><span><strong>E-mail</strong><small>{p.links.email}</small></span></a></li>}
            {p.links.github && <li><a className="contact" href={p.links.github} {...ext}><span className="ico"><GithubIcon /></span><span><strong>GitHub</strong><small>{shortUrl(p.links.github)}</small></span></a></li>}
            {p.links.linkedin && <li><a className="contact" href={p.links.linkedin} {...ext}><span className="ico"><LinkedinIcon /></span><span><strong>LinkedIn</strong><small>{shortUrl(p.links.linkedin)}</small></span></a></li>}
          </ul>
        </Panel>
      )}
    </>
  )
}
