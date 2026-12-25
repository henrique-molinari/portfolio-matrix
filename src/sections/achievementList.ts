import { sourceContent } from '../content'
import { withIds } from '../lib/achievements'
import { onLang, translate } from '../i18n'

/** Feitos da graduação, já com identificador para a URL. */
// o identificador sai do título em português: o endereço da página não muda com o idioma
const source = withIds(sourceContent.achievements)
export let ACHIEVEMENTS = translate(source)
onLang(() => { ACHIEVEMENTS = translate(source) })
