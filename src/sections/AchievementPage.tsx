import { achievementHref } from '../lib/route'
import { ArrowLeftIcon, ArrowRightIcon, ExternalIcon } from './Icons'
import { Button } from './Button'
import { ACHIEVEMENTS } from './achievementList'
import { TechTag } from './TechTag'
import { t } from '../i18n'

export function AchievementPage({ id }: { id: string }) {
  const i = ACHIEVEMENTS.findIndex((x) => x.id === id)
  const a = ACHIEVEMENTS[i]
  if (!a) {
    return (
      <section className="panel" aria-labelledby="nf">
        <h1 id="nf" className="ph1">{t('Feito não encontrado')}</h1>
        <p><Button href="#/" icon={<ArrowLeftIcon />}>{t('voltar ao início')}</Button></p>
      </section>
    )
  }
  const prev = ACHIEVEMENTS[i - 1], next = ACHIEVEMENTS[i + 1]
  const paras = (a.descricao ?? '').split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean)
  return (
    <article className="project">
      <p className="back"><Button href="#/" icon={<ArrowLeftIcon />}>{t('voltar aos feitos')}</Button></p>
      <header className="panel apage-head">
        {a.data && <p className="kicker">{a.data}</p>}
        <h1 className="ph1">{a.titulo}</h1>
        {a.tecnologias && a.tecnologias.length > 0 && <ul className="tags techs">{a.tecnologias.map((t) => <TechTag key={t} nome={t} />)}</ul>}
        {a.link && <p className="cta"><Button variant="solid" href={a.link} external icon={<ExternalIcon />}>{t('ver publicação')}</Button></p>}
      </header>
      {paras.length > 0 && (
        <section className="panel" aria-labelledby="feito-h">
          <h2 id="feito-h"><span className="p">&gt; </span>{t('Descrição e entregas')}</h2>
          {paras.map((t) => <p className="prose" key={t}>{t}</p>)}
        </section>
      )}
      <nav className="pager" aria-label={t('Outros feitos')}>
        {prev ? <Button href={achievementHref(prev.id)} icon={<ArrowLeftIcon />}>{prev.titulo}</Button> : <span />}
        {next ? <Button href={achievementHref(next.id)} iconAfter={<ArrowRightIcon />}>{next.titulo}</Button> : <span />}
      </nav>
    </article>
  )
}
