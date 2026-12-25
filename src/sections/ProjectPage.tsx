import { content } from '../content'
import { Emblem } from '../effects/Emblem'
import { neighbors } from '../lib/projects'
import { projectHref } from '../lib/route'
import { formatMonthYear } from '../lib/text'
import { ArrowLeftIcon, ArrowRightIcon, CodeIcon, ExternalIcon } from './Icons'
import { Button } from './Button'
import { publicUrl } from './shared'
import { TechTag } from './TechTag'
import { locale, t } from '../i18n'

export function ProjectPage({ name }: { name: string }) {
  const { current: p, prev, next } = neighbors(content.projects, name)
  if (!p) {
    return (
      <section className="panel" aria-labelledby="nf">
        <h1 id="nf" className="ph1">{t('Projeto não encontrado')}</h1>
        <p><Button href="#/" icon={<ArrowLeftIcon />}>{t('voltar ao início')}</Button></p>
      </section>
    )
  }
  const d = content.details[p.name]
  const date = formatMonthYear(p.pushed_at, 'long', locale())
  return (
    <article className="project">
      <p className="back"><Button href="#/" icon={<ArrowLeftIcon />}>{t('voltar aos projetos')}</Button></p>
      <header className="phead panel">
        <div className="part big">
          {p.imagem ? <img src={publicUrl(p.imagem)} alt={`${t('Logo de')} ${p.titulo}`} /> : <Emblem name={p.name} />}
        </div>
        <div>
          <p className="prompt">&gt; {t('projeto')}</p>
          <h1 className="ph1">{p.titulo}</h1>
          <p className="lead">{d?.resumo || p.description}</p>
          {d?.status && <p className="status">{d.status}</p>}
          <p className="meta">
            {p.language && <span>{p.language}</span>}
            {p.stargazers_count > 0 && <span>★ {p.stargazers_count}</span>}
            {date && <span>{t('atualizado em')} {date}</span>}
          </p>
          <p className="cta">
            {p.html_url && <Button variant="solid" href={p.html_url} external icon={<CodeIcon />}>{t('ver código no GitHub')}</Button>}
            {p.homepage && <Button variant={p.html_url ? 'outline' : 'solid'} href={p.homepage} external icon={<ExternalIcon />}>{t('abrir o projeto')}</Button>}
          </p>
        </div>
      </header>

      {d && d.criei.length > 0 && (
        <section className="panel" aria-labelledby="criei-h">
          <h2 id="criei-h"><span className="p">&gt; </span>{t('Escopo do projeto')}</h2>
          <ul className="bullets">{d.criei.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
      )}
      {d && d.conquistas.length > 0 && (
        <section className="panel" aria-labelledby="conq-h">
          <h2 id="conq-h"><span className="p">&gt; </span>{t('Conquistas e entregas')}</h2>
          <ul className="bullets win">{d.conquistas.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
      )}
      {d && d.tecnologias.length > 0 && (
        <section className="panel" aria-labelledby="tec-h">
          <h2 id="tec-h"><span className="p">&gt; </span>{t('Tecnologias')}</h2>
          <ul className="tags techs">{d.tecnologias.map((t) => <TechTag key={t} nome={t} />)}</ul>
          {d.nota && <p className="muted">{d.nota}</p>}
        </section>
      )}

      <nav className="pager" aria-label={t('Outros projetos')}>
        {prev ? <Button href={projectHref(prev.name)} icon={<ArrowLeftIcon />}>{prev.titulo}</Button> : <span />}
        {next ? <Button href={projectHref(next.name)} iconAfter={<ArrowRightIcon />}>{next.titulo}</Button> : <span />}
      </nav>
    </article>
  )
}
