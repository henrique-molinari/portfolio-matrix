import { content } from '../content'
import { withIds } from '../lib/achievements'

/** Experiência, apresentações e tópicos extras, cada um com um identificador estável para a URL da página dele. */
export const EXPERIENCES = withIds(content.experience.map((e) => ({ ...e, titulo: `${e.cargo} ${e.empresa}` })))
export const TALKS = withIds(content.talks)
export const TOPICS = withIds(content.topics)
