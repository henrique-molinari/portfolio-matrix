import { assetUrl } from '../lib/route'

/** Atributos de links externos (abrem em nova aba sem expor window.opener). */
export const ext = { target: '_blank', rel: 'noopener noreferrer' } as const

/** URL de um arquivo de public/ (imagens), respeitando o caminho-base da hospedagem. */
export const publicUrl = (path: string) => assetUrl(path, import.meta.env.BASE_URL)
