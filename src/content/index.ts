import profileRaw from './profile.json'
import experienceRaw from './experience.json'
import achievementsRaw from './achievements.json'
import talksRaw from './talks.json'
import skillsRaw from './skills.json'
import overridesRaw from './projects.overrides.json'
import snapshotRaw from './github.snapshot.json'
import detailsRaw from './project-details.json'
import { applyOverrides, type Overrides, type Project, type Repo } from '../lib/projects'

export interface Profile { nome: string; headline: string; sobre: string; localizacao: string; links: { github: string; linkedin: string; email: string; site: string } }
export interface Experience { cargo: string; empresa: string; inicio: string; fim?: string; local?: string; descricao?: string }
export interface Achievement { titulo: string; descricao?: string; data?: string; link?: string }
export interface Talk { titulo: string; evento?: string; data?: string; link?: string; descricao?: string }
export interface SkillGroup { categoria: string; itens: string[] }

export interface ProjectDetail { resumo: string; status?: string; criei: string[]; conquistas: string[]; tecnologias: string[]; nota?: string; imagem?: string }

export interface Content {
  details: Record<string, ProjectDetail>
  profile: Profile
  projects: Project[]
  achievements: Achievement[]
  experience: Experience[]
  talks: Talk[]
  skills: SkillGroup[]
  skillsDerived: boolean
}
export interface RawContent {
  profile?: Partial<Profile> & { links?: Partial<Profile['links']> }
  experience?: unknown; achievements?: unknown; talks?: unknown; skills?: unknown
  overrides?: Partial<Overrides>
  snapshot?: { repos?: Repo[] } | null
  details?: Record<string, Partial<ProjectDetail>> | null
}

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

/** Normaliza o conteúdo: listas ausentes/vazias viram [] e campos de texto viram ''. */
export function loadContent(raw: RawContent): Content {
  const p = raw.profile ?? {}
  const profile: Profile = {
    nome: str(p.nome), headline: str(p.headline), sobre: str(p.sobre), localizacao: str(p.localizacao),
    links: { github: str(p.links?.github), linkedin: str(p.links?.linkedin), email: str(p.links?.email), site: str(p.links?.site) },
  }
  const o: Overrides = { destaques: raw.overrides?.destaques ?? [], ocultar: raw.overrides?.ocultar ?? [], ajustes: raw.overrides?.ajustes ?? {} }
  const details: Record<string, ProjectDetail> = {}
  for (const [name, d] of Object.entries(raw.details ?? {})) {
    details[name] = {
      resumo: str(d?.resumo), status: str(d?.status) || undefined, nota: str(d?.nota) || undefined, imagem: str(d?.imagem) || undefined,
      criei: arr<string>(d?.criei).filter(Boolean), conquistas: arr<string>(d?.conquistas).filter(Boolean), tecnologias: arr<string>(d?.tecnologias).filter(Boolean),
    }
  }
  const projects = applyOverrides(arr<Repo>(raw.snapshot?.repos), o).map((p) => ({ ...p, imagem: p.imagem ?? details[p.name]?.imagem }))
  let skills = arr<SkillGroup>(raw.skills).filter((g) => g && g.categoria && arr(g.itens).length > 0)
  let skillsDerived = false
  if (skills.length === 0) {
    const counts = new Map<string, number>()
    for (const r of projects) if (r.language) counts.set(r.language, (counts.get(r.language) ?? 0) + 1)
    const langs = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l)
    if (langs.length) { skills = [{ categoria: 'Linguagens nos repositórios públicos', itens: langs }]; skillsDerived = true }
  }
  return {
    profile, projects, skills, skillsDerived, details,
    achievements: arr<Achievement>(raw.achievements).filter((x) => x?.titulo),
    experience: arr<Experience>(raw.experience).filter((x) => x?.cargo && x?.empresa),
    talks: arr<Talk>(raw.talks).filter((x) => x?.titulo),
  }
}

export const content: Content = loadContent({
  profile: profileRaw, experience: experienceRaw, achievements: achievementsRaw, talks: talksRaw,
  skills: skillsRaw, overrides: overridesRaw, snapshot: snapshotRaw, details: detailsRaw,
})
