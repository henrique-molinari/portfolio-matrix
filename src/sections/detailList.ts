import { sourceContent } from '../content'
import { withIds } from '../lib/achievements'
import { onLang, translate } from '../i18n'

/** Experiência, apresentações e tópicos extras, cada um com um identificador estável para a URL da página dele. */
const experiences = withIds(sourceContent.experience.map((e) => ({ ...e, titulo: `${e.cargo} ${e.empresa}` })))
const talks = withIds(sourceContent.talks)
const topics = withIds(sourceContent.topics)
export let EXPERIENCES = translate(experiences)
export let TALKS = translate(talks)
export let TOPICS = translate(topics)
onLang(() => { EXPERIENCES = translate(experiences); TALKS = translate(talks); TOPICS = translate(topics) })
