import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { content } from '../content'
import { Emblem } from '../effects/Emblem'
import { useReducedMotion } from '../effects/useReducedMotion'
import { TechTag } from '../sections/TechTag'
import { publicUrl } from '../sections/shared'
import { StoryRain } from './StoryRain'
import { Decode } from './Decode'
import { storyPlan, linkLabel, BLUR_MS, projectSlideMs } from './plan'
import './story.css'

const d = (s: number): CSSProperties => ({ ['--d' as string]: `${s}s` })

/** Cena 1: nome decodificado. */
function SceneName() {
  const [first, ...rest] = content.profile.nome.toUpperCase().split(' ')
  return (
    <div className="center">
      <p className="kicker in" style={d(0.1)}>&gt; portfólio online</p>
      <h1 className="big"><Decode text={first} delay={500} dur={900} /><br /><Decode text={rest.join(' ')} delay={1100} dur={1300} /></h1>
      {content.profile.localizacao && <p className="sub in" style={d(2.6)}>{content.profile.localizacao}</p>}
    </div>
  )
}

/** Cena 2: foto + headline. */
function ScenePerson() {
  const [role, ...more] = content.profile.headline.split(' · ')
  return (
    <div className="center">
      {content.profile.foto && <div className="photo in" style={d(0)}><img src={publicUrl(content.profile.foto)} alt="" /></div>}
      <h2 className="mid in" style={d(0.5)}>{role}</h2>
      {more.map((m, i) => <p key={m} className="sub in" style={d(1 + i * 0.3)}>{m}</p>)}
    </div>
  )
}

/** Cena 3: experiência. */
function SceneExperience() {
  return (
    <div className="center">
      <p className="kicker in" style={d(0)}>&gt; experiência</p>
      {content.experience.map((e, i) => (
        <div key={e.empresa} className="row in" style={d(0.4 + i * 0.7)}>
          <strong>{e.empresa}</strong>
          <span>{e.cargo}{e.periodo ? ` · ${e.periodo.toLowerCase()}` : ''}</span>
        </div>
      ))}
    </div>
  )
}

/** Cena 4: projetos, um por vez (animação só em CSS). */
function SceneProjects() {
  const list = content.projects
  const total = list.length
  return (
    <div className="center projects">
      <p className="kicker in" style={d(0)}>&gt; projetos</p>
      {list.map((p, i) => (
        <div key={p.name} className="slide" style={{ animationDelay: `${(i * projectSlideMs) / 1000}s`, animationDuration: `${projectSlideMs / 1000}s` }}>
          <div className="art">{p.imagem ? <img src={publicUrl(p.imagem)} alt="" /> : <Emblem name={p.name} />}</div>
          <h2 className="mid">{p.titulo}</h2>
          {p.language && <p className="sub">{p.language}</p>}
          <p className="count">{String(i + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</p>
        </div>
      ))}
    </div>
  )
}

/** Cena 5: maior feito. */
function SceneFeat() {
  const a = content.achievements[0]
  if (!a) return null
  const [name, ...rest] = a.titulo.split(': ')
  return (
    <div className="center">
      <p className="kicker in" style={d(0)}>&gt; maior feito</p>
      <h2 className="big in" style={d(0.4)}>{name}</h2>
      {rest.length > 0 && <p className="sub in" style={d(0.9)}>{rest.join(': ')}</p>}
      {a.tecnologias && a.tecnologias.length > 0 && <ul className="chips in" style={d(1.4)}>{a.tecnologias.map((t) => <TechTag key={t} nome={t} />)}</ul>}
    </div>
  )
}

/** Cena 6: tecnologias entrando em sequência. */
function SceneStack() {
  const items = content.skills.flatMap((g) => g.itens)
  return (
    <div className="center">
      <p className="kicker in" style={d(0)}>&gt; stack</p>
      <ul className="chips cloud">
        {items.map((t, i) => <span key={t} className="pop" style={d(0.3 + i * 0.1)}><TechTag nome={t} /></span>)}
      </ul>
    </div>
  )
}

/** Cena 7: chamada final com os links. */
function SceneCta() {
  const { site, github, linkedin } = content.profile.links
  return (
    <div className="center">
      <p className="kicker in" style={d(0)}>&gt; vamos conversar</p>
      <h2 className="big in" style={d(0.3)}>{content.profile.nome}</h2>
      {site && <p className="url in" style={d(0.9)}>{linkLabel(site)}</p>}
      {github && <p className="sub in" style={d(1.3)}>{linkLabel(github)}</p>}
      {linkedin && <p className="sub in" style={d(1.6)}>{linkLabel(linkedin)}</p>}
    </div>
  )
}

const SCENES = [SceneName, ScenePerson, SceneExperience, SceneProjects, SceneFeat, SceneStack, SceneCta]

export default function StoryPage() {
  const reduced = useReducedMotion()
  const [phase, setPhase] = useState<'idle' | 'play' | 'end'>('idle')
  const [scene, setScene] = useState(0)
  const [run, setRun] = useState(0)
  const [okMotion, setOkMotion] = useState(false)
  const timer = useRef(0)
  const plan = storyPlan(content.projects.length, content.experience.length)

  const start = useCallback(() => {
    clearTimeout(timer.current)
    setScene(0); setRun((n) => n + 1); setPhase('play')
  }, [])

  useEffect(() => {
    if (phase !== 'play') return
    timer.current = window.setTimeout(() => {
      if (scene + 1 < SCENES.length) setScene(scene + 1)
      else setPhase('end')
    }, plan[scene])
    return () => clearTimeout(timer.current)
  }, [phase, scene, plan])

  useEffect(() => {
    document.title = 'Story · Henrique Molinari'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') location.hash = '#/'
      else if (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'r') { e.preventDefault(); if (!reduced || okMotion) start() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [start, reduced, okMotion])

  const Scene = SCENES[scene]
  const blocked = reduced && !okMotion
  return (
    <div className={`story ${phase}`} style={{ ['--blur-ms' as string]: `${BLUR_MS}ms` }}>
      <div className="stage">
        <StoryRain playing={phase !== 'idle' && !blocked} />
        {phase !== 'idle' && !blocked && (
          <div className={`layer${scene === SCENES.length - 1 ? ' last' : ''}`} key={`${run}-${scene}`} style={{ ['--len' as string]: `${plan[scene] / 1000}s` }}>
            <Scene />
          </div>
        )}
        {phase === 'end' && <p className="ghost">{content.profile.links.site && linkLabel(content.profile.links.site)}</p>}
        {phase === 'idle' && (
          <div className="gate">
            {blocked ? (
              <>
                <p className="mid">Esta apresentação é animada.</p>
                <p className="sub">Seu sistema pede movimento reduzido.</p>
                <button type="button" onClick={() => { setOkMotion(true); start() }}>assistir mesmo assim</button>
              </>
            ) : (
              <>
                <p className="kicker">&gt; story · {Math.round((plan.reduce((a, b) => a + b, 0) + BLUR_MS) / 1000)} s</p>
                <button type="button" onClick={start} autoFocus>iniciar</button>
                <p className="hint">Comece a gravar a tela e então clique ou aperte ESPAÇO. R reinicia · Esc sai.</p>
              </>
            )}
          </div>
        )}
      </div>
      {phase === 'end' && <button type="button" className="again" onClick={start}>repetir (R)</button>}
    </div>
  )
}
