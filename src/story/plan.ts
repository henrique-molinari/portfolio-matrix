/** Duração de cada slide de projeto (ms). */
export const projectSlideMs = 1700
/** Duração do desfoque final (ms). */
export const BLUR_MS = 3600
export const SCENE_MS = { name: 4200, person: 4500, expBase: 1800, expEach: 800, projectsLead: 600, feat: 4300, stack: 4000, cta: 4500 }

/** Duração (ms) de cada cena, na ordem: nome, pessoa, experiência, projetos, feito, stack, chamada. */
export function storyPlan(projects: number, experiences: number): number[] {
  const s = SCENE_MS
  return [s.name, s.person, s.expBase + experiences * s.expEach, s.projectsLead + projects * projectSlideMs, s.feat, s.stack, s.cta]
}

/** `https://github.com/x` → `github.com/x` (sem protocolo nem barra final). */
export function linkLabel(url: string): string {
  try { const u = new URL(url); return (u.host.replace(/^www\./, '') + u.pathname).replace(/\/+$/, '') } catch { return url }
}
