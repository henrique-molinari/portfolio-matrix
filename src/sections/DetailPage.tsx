import type { ReactNode } from 'react'
import { content as c } from '../content'
import { detailHref, type DetailKind } from '../lib/route'
import { cap } from '../lib/text'
import { topicId } from '../lib/sections'
import { ArrowLeftIcon, ArrowRightIcon, ExternalIcon } from './Icons'
import { Button } from './Button'
import { CompanyLogo, period } from './CompanyLogo'
import { EXPERIENCES, TALKS, TOPICS } from './detailList'
import { t } from '../i18n'

const paragraphs = (t: string) => t.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)

interface View { lead?: string; kicker?: string; title: string; logo?: ReactNode; company?: string; body: string[]; bullets?: string[]; link?: string; linkLabel?: string; heading: string; backTo: string; backLabel: string; pager: { id: string; titulo: string }[]; index: number; pagerLabel: string }

/** Monta o que a página mostra para cada tipo de detalhe. */
function build(kind: DetailKind, id: string): View | null {
  if (kind === 'sobre') {
    const body = paragraphs(c.profile.sobre)
    if (body.length === 0) return null
    return { kicker: t('sobre'), title: `${t('Sobre')} ${c.profile.nome.split(' ')[0]}`, body, heading: t('Trajetória'), backTo: 'sobre', backLabel: t('voltar ao início'), pager: [], index: 0, pagerLabel: '' }
  }
  if (kind === 'experiencia') {
    const i = EXPERIENCES.findIndex((x) => x.id === id), x = EXPERIENCES[i]
    if (!x) return null
    return { lead: x.resumo, kicker: period(x) || t('experiência'), title: x.cargo, company: x.empresa, logo: <CompanyLogo nome={x.empresa} logo={x.logo} />, body: paragraphs(x.descricao ?? ''), heading: t('Atuação e responsabilidades'), backTo: 'experiencia', backLabel: t('voltar à experiência'), pager: EXPERIENCES, index: i, pagerLabel: t('Outras experiências') }
  }
  if (kind === 'apresentacao') {
    const i = TALKS.findIndex((x) => x.id === id), x = TALKS[i]
    if (!x) return null
    return { kicker: [x.evento, x.data].filter(Boolean).join(' · ') || t('apresentação'), title: x.titulo, body: paragraphs(x.descricao ?? ''), link: x.link, linkLabel: t('abrir link'), heading: t('Resumo da apresentação'), backTo: 'apresentacoes', backLabel: t('voltar às apresentações'), pager: TALKS, index: i, pagerLabel: t('Outras apresentações') }
  }
  const i = TOPICS.findIndex((x) => x.id === id), x = TOPICS[i]
  if (!x) return null
  return { title: x.titulo, body: paragraphs(x.texto), bullets: x.itens, heading: t('Detalhes'), backTo: topicId(i), backLabel: t('voltar ao início'), pager: TOPICS, index: i, pagerLabel: t('Outros tópicos') }
}

/** Página própria de um detalhe (sobre, experiência, apresentação ou tópico extra), no mesmo molde da página de cada feito. */
export function DetailPage({ kind, id }: { kind: DetailKind; id: string }) {
  const v = build(kind, id)
  if (!v) {
    return (
      <section className="panel" aria-labelledby="nf">
        <h1 id="nf" className="ph1">{t('Página não encontrada')}</h1>
        <p><Button href="#/" icon={<ArrowLeftIcon />}>{t('voltar ao início')}</Button></p>
      </section>
    )
  }
  const prev = v.pager[v.index - 1], next = v.pager[v.index + 1]
  return (
    <article className="project">
      <p className="back"><Button href="#/" icon={<ArrowLeftIcon />}>{v.backLabel}</Button></p>
      <header className="panel apage-head">
        {v.logo && <p className="dialog-company">{v.logo}<strong>{v.company}</strong></p>}
        {v.kicker && <p className="kicker">{cap(v.kicker)}</p>}
        <h1 className="ph1">{v.title}</h1>
        {v.lead && <p className="prose">{v.lead}</p>}
        {v.link && <p className="cta"><Button variant="solid" href={v.link} external icon={<ExternalIcon />}>{v.linkLabel}</Button></p>}
      </header>
      {(v.body.length > 0 || (v.bullets?.length ?? 0) > 0) && (
        <section className="panel" aria-labelledby="det-h">
          <h2 id="det-h"><span className="p">&gt; </span>{v.heading}</h2>
          {v.body.map((t) => <p className="prose" key={t}>{t}</p>)}
          {v.bullets && v.bullets.length > 0 && <ul className="bullets">{v.bullets.map((b) => <li key={b}>{b}</li>)}</ul>}
        </section>
      )}
      {v.pager.length > 1 && (
        <nav className="pager" aria-label={v.pagerLabel}>
          {prev ? <Button href={detailHref(kind, prev.id)} icon={<ArrowLeftIcon />}>{prev.titulo}</Button> : <span />}
          {next ? <Button href={detailHref(kind, next.id)} iconAfter={<ArrowRightIcon />}>{next.titulo}</Button> : <span />}
        </nav>
      )}
    </article>
  )
}

/** Id da seção da página inicial para onde cada detalhe volta. */
export function backSection(kind: DetailKind, id: string): string {
  if (kind === 'sobre') return 'sobre'
  if (kind === 'experiencia') return 'experiencia'
  if (kind === 'apresentacao') return 'apresentacoes'
  const i = TOPICS.findIndex((x) => x.id === id)
  return i >= 0 ? topicId(i) : ''
}

export function detailTitle(kind: DetailKind, id: string): string | undefined {
  if (kind === 'sobre') return `${t('Sobre')} ${c.profile.nome.split(' ')[0]}`
  const x = kind === 'experiencia' ? EXPERIENCES.find((y) => y.id === id) : kind === 'apresentacao' ? TALKS.find((y) => y.id === id) : TOPICS.find((y) => y.id === id)
  return x ? (kind === 'experiencia' ? `${(x as typeof EXPERIENCES[number]).cargo} · ${(x as typeof EXPERIENCES[number]).empresa}` : x.titulo) : undefined
}
