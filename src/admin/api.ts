/** Cliente da API do admin (cookie de sessão HttpOnly; nada de senha ou token em JS). */
export const FILTER_KEYS = ['ip', 'pais', 'pagina', 'origem', 'navegador', 'sistema', 'aparelho'] as const
export type Filters = Partial<Record<typeof FILTER_KEYS[number], string>>
export interface Stats {
  periodo: { de: string; ate: string }; primeiro: string; bucket: 'hora' | 'dia' | 'mes'
  serie: { chave: string; acessos: number; unicos: number }[]
  total: Count; anterior: Count; horas: number[]
  grupos: Record<Exclude<typeof FILTER_KEYS[number], 'ip'>, { nome: string; acessos: number }[]>
  ips: { ip: string; acessos: number; pais: string; aparelho: string; ultimo: string }[]
  recentes: { quando: string; ip: string; pais: string; browser: string; os: string; mobile: boolean; origem: string; pagina: string }[]
}
interface Count { acessos: number; unicos: number; ips: number }

async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method, credentials: 'same-origin', headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data?.error || `erro ${res.status}`), { status: res.status })
  return data as T
}

export const api = {
  me: () => call<{ user: string }>('/api/admin/me'),
  login: (user: string, pass: string) => call<{ user: string }>('/api/admin/login', 'POST', { user, pass }),
  logout: () => call<{ ok: true }>('/api/admin/logout', 'POST', {}),
  content: () => call<{ docs: Record<string, unknown> }>('/api/admin/content'),
  /** `null` num documento remove a edição e volta ao padrão do site. */
  save: (docs: Record<string, unknown>) => call<{ docs: Record<string, unknown> }>('/api/admin/content', 'PUT', { docs }),
  stats: (query = '') => call<Stats>(`/api/admin/stats${query ? `?${query}` : ''}`),
  clearVisits: () => call<{ ok: true }>('/api/admin/visits', 'DELETE', {}),
}
