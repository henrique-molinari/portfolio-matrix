export interface SectionInfo { id: string; label: string }

/** Dados mínimos de que a regra de visibilidade precisa (RN-001: seção sem dados fica oculta). */
export interface SectionData {
  profile: { sobre: string; links: Record<string, string> }
  projects: unknown[]; achievements: unknown[]; experience: unknown[]; talks: unknown[]; skills: unknown[]
  topics?: { titulo: string }[]
}

const ALL: (SectionInfo & { has: (d: SectionData) => boolean })[] = [
  { id: 'sobre', label: 'sobre', has: (d) => d.profile.sobre !== '' },
  { id: 'projetos', label: 'projetos', has: (d) => d.projects.length > 0 },
  { id: 'feitos', label: 'graduação', has: (d) => d.achievements.length > 0 },
  { id: 'experiencia', label: 'experiência', has: (d) => d.experience.length > 0 },
  { id: 'apresentacoes', label: 'apresentações', has: (d) => d.talks.length > 0 },
  { id: 'habilidades', label: 'habilidades', has: (d) => d.skills.length > 0 },
  { id: 'contato', label: 'contato', has: (d) => Object.values(d.profile.links).some(Boolean) },
]

/** Seções que têm dados, na ordem de exibição. */
export function visibleSections(d: SectionData): SectionInfo[] {
  const all = ALL.filter((s) => s.has(d)).map(({ id, label }) => ({ id, label }))
  const topics = (d.topics ?? []).map((t, i) => ({ id: topicId(i), label: t.titulo.toLowerCase() }))
  const at = all.findIndex((s) => s.id === 'contato') // tópicos extras ficam antes do contato
  return at < 0 ? [...all, ...topics] : [...all.slice(0, at), ...topics, ...all.slice(at)]
}

export const topicId = (i: number) => `topico-${i + 1}`
