import { assetUrl } from '../lib/route'

/** Atributos de links externos (abrem em nova aba sem expor window.opener). */
export const ext = { target: '_blank', rel: 'noopener noreferrer' } as const

/** URL de uma imagem de projeto, respeitando o caminho-base da hospedagem. */
export const projectImage = (path: string) => assetUrl(path, import.meta.env.BASE_URL)
