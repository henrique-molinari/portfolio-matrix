/** Cliente da API do admin (cookie de sessão HttpOnly; nada de senha ou token em JS). */
export interface Stats {
  total: Count; hoje: Count; seteDias: Count; trintaDias: Count
  porDia: { dia: string; acessos: number }[]
  paginas: { pagina: string; acessos: number }[]
  recentes: { quando: string; ip: string; pais: string; browser: string; os: string; mobile: boolean; origem: string; pagina: string; visitante: string }[]
}
interface Count { acessos: number; unicos: number }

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
  stats: () => call<Stats>('/api/admin/stats'),
  clearVisits: () => call<{ ok: true }>('/api/admin/visits', 'DELETE', {}),
}
