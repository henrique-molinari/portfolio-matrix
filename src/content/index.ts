import profileRaw from './profile.json'
import experienceRaw from './experience.json'
import achievementsRaw from './achievements.json'
import talksRaw from './talks.json'
import skillsRaw from './skills.json'
import overridesRaw from './projects.overrides.json'
import snapshotRaw from './github.snapshot.json'
import detailsRaw from './project-details.json'
import { onLang, translate } from '../i18n'
import { applyOverrides, languagesByUse, type Overrides, type Project, type Repo, type SkillGroup } from '../lib/projects'

interface Profile { nome: string; headline: string; sobre: string; localizacao: string; foto: string; fotoMatrix: string; links: { github: string; linkedin: string; email: string; whatsapp: string; site: string } }
interface Experience { cargo: string; empresa: string; logo?: string; inicio?: string; fim?: string; periodo?: string; local?: string; resumo?: string; descricao?: string }
interface Achievement { titulo: string; descricao?: string; data?: string; link?: string; tecnologias?: string[] }
interface Topic { titulo: string; texto: string; itens: string[] }
interface Talk { titulo: string; evento?: string; data?: string; link?: string; descricao?: string }

interface ProjectDetail { resumo: string; status?: string; criei: string[]; conquistas: string[]; tecnologias: string[]; nota?: string; imagem?: string }

export interface Content {
  details: Record<string, ProjectDetail>
  profile: Profile
  projects: Project[]
  achievements: Achievement[]
  experience: Experience[]
  talks: Talk[]
  topics: Topic[]
  skills: SkillGroup[]
  skillsDerived: boolean
}
export interface RawContent {
  profile?: Partial<Profile> & { links?: Partial<Profile['links']> }
  experience?: unknown; achievements?: unknown; talks?: unknown; skills?: unknown; topics?: unknown; extraRepos?: unknown
  overrides?: Partial<Overrides>
  snapshot?: { repos?: Repo[] } | null
  details?: Record<string, Partial<ProjectDetail>> | null
}

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
/** Só links http(s): qualquer outro esquema (javascript:, data:) vira vazio. */
const safeHttp = (v: unknown) => (/^https?:\/\//i.test(str(v)) ? str(v) : '')

/** Normaliza o conteúdo: listas ausentes/vazias viram [] e campos de texto viram ''. */
export function loadContent(raw: RawContent): Content {
  const p = raw.profile ?? {}
  const profile: Profile = {
    nome: str(p.nome), headline: str(p.headline), sobre: str(p.sobre), localizacao: str(p.localizacao), foto: str(p.foto), fotoMatrix: str(p.fotoMatrix),
    links: { github: safeHttp(p.links?.github), linkedin: safeHttp(p.links?.linkedin), email: str(p.links?.email), whatsapp: safeHttp(p.links?.whatsapp), site: safeHttp(p.links?.site) },
  }
  const o: Overrides = { somente: raw.overrides?.somente ?? [], destaques: raw.overrides?.destaques ?? [], ocultar: raw.overrides?.ocultar ?? [], ajustes: raw.overrides?.ajustes ?? {} }
  const details: Record<string, ProjectDetail> = {}
  for (const [name, d] of Object.entries(raw.details ?? {})) {
    details[name] = {
      resumo: str(d?.resumo), status: str(d?.status) || undefined, nota: str(d?.nota) || undefined, imagem: str(d?.imagem) || undefined,
      criei: arr<string>(d?.criei).filter(Boolean), conquistas: arr<string>(d?.conquistas).filter(Boolean), tecnologias: arr<string>(d?.tecnologias).filter(Boolean),
    }
  }
  const repos = [...arr<Repo>(raw.snapshot?.repos), ...arr<Repo>(raw.extraRepos)]
  const projects = applyOverrides(repos, o).map((p) => ({ ...p, imagem: p.imagem ?? details[p.name]?.imagem, homepage: safeHttp(p.homepage) || null, html_url: safeHttp(p.html_url) }))
  let skills = arr<SkillGroup>(raw.skills).filter((g) => g && arr(g.itens).length > 0)
  let skillsDerived = false
  if (skills.length === 0) {
    const langs = languagesByUse(projects)
    if (langs.length) { skills = [{ categoria: 'Linguagens nos repositórios públicos', itens: langs }]; skillsDerived = true }
  }
  return {
    profile, projects, skills, skillsDerived, details,
    achievements: arr<Achievement>(raw.achievements).filter((x) => x?.titulo).map((x) => ({ ...x, link: safeHttp(x.link) || undefined, tecnologias: arr<string>(x.tecnologias).filter(Boolean) })),
    experience: arr<Experience>(raw.experience).filter((x) => x?.cargo && x?.empresa),
    talks: arr<Talk>(raw.talks).filter((x) => x?.titulo).map((x) => ({ ...x, link: safeHttp(x.link) || undefined })),
    topics: arr<Topic>(raw.topics).filter((x) => x?.titulo).map((x) => ({ titulo: str(x.titulo), texto: str(x.texto), itens: arr<string>(x.itens).map(str).filter(Boolean) })),
  }
}

const bundled: RawContent = {
  profile: profileRaw, experience: experienceRaw, achievements: achievementsRaw, talks: talksRaw,
  skills: skillsRaw, overrides: overridesRaw, snapshot: snapshotRaw, details: detailsRaw,
}

/** Conteúdo editado no painel admin: o servidor o embute na página (script JSON não executável). Sem servidor, usa só o do build. */
function injected(): Record<string, unknown> {
  try {
    const el = typeof document === 'undefined' ? null : document.getElementById('portfolio-content')
    const v = el?.textContent ? JSON.parse(el.textContent) : null
    return v && typeof v === 'object' ? v : {}
  } catch { return {} }
}

/** Documentos brutos em vigor: o que foi editado no admin tem prioridade sobre os arquivos do build. */
export const rawContent: RawContent = { ...bundled, ...injected() }
export const bundledContent = bundled
export const sourceContent: Content = loadContent(rawContent)
/** Conteúdo no idioma em vigor (o que não tem tradução fica em português). */
export let content: Content = translate(sourceContent)
onLang(() => { content = translate(sourceContent) })
