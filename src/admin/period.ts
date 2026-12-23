/** Períodos do painel de acessos. Datas AAAA-MM-DD no calendário de Brasília; as contas são feitas em UTC. */
export const MODES = [['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano'], ['tudo', 'Tudo'], ['datas', 'Entre datas']] as const
export type Mode = typeof MODES[number][0]
type Step = 'dia' | 'semana' | 'mes' | 'ano'

const iso = (d: Date) => d.toISOString().slice(0, 10)
const at = (y: number, m: number, d: number) => iso(new Date(Date.UTC(y, m, d)))
const parts = (day: string) => { const d = new Date(`${day}T00:00:00Z`); return [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCDay()] as const }

export const todayIn = (now = Date.now()) => iso(new Date(now - 3 * 3600000))

/** Primeiro e último dia do período que contém `day`. A semana vai de segunda a domingo. */
export function range(mode: Step, day: string): { de: string; ate: string } {
  const [y, m, d, w] = parts(day)
  if (mode === 'dia') return { de: day, ate: day }
  if (mode === 'semana') { const monday = d - ((w + 6) % 7); return { de: at(y, m, monday), ate: at(y, m, monday + 6) } }
  if (mode === 'mes') return { de: at(y, m, 1), ate: at(y, m + 1, 0) }
  return { de: at(y, 0, 1), ate: at(y, 11, 31) }
}

/** Anda um período para trás (-1) ou para frente (+1). */
export function shift(mode: Step, day: string, step: 1 | -1): string {
  const [y, m, d] = parts(day)
  if (mode === 'dia') return at(y, m, d + step)
  if (mode === 'semana') return at(y, m, d + 7 * step)
  if (mode === 'mes') return at(y, m + step, 1)
  return at(y + step, 0, 1)
}

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const br = (day: string) => day.split('-').reverse().join('/')

export function periodLabel(mode: Mode, de: string, ate: string): string {
  const [y, m] = parts(de)
  if (mode === 'dia') return br(de)
  if (mode === 'mes') return `${MONTHS[m]} de ${y}`
  if (mode === 'ano') return String(y)
  return `${br(de)} a ${br(ate)}`
}

/** Rótulo curto (eixo) e completo (dica e tabela) de cada ponto da série. */
export function pointLabel(bucket: 'hora' | 'dia' | 'mes', key: string): { short: string; long: string } {
  if (bucket === 'hora') return { short: `${key}h`, long: `${key}h às ${key}h59` }
  if (bucket === 'dia') return { short: `${key.slice(8)}/${key.slice(5, 7)}`, long: br(key) }
  const m = Number(key.slice(5)) - 1
  return { short: `${MONTHS[m].slice(0, 3)}/${key.slice(2, 4)}`, long: `${MONTHS[m]} de ${key.slice(0, 4)}` }
}

/** Variação em relação ao período anterior; sem base de comparação, não inventa porcentagem. */
export function delta(now: number, before: number): string {
  if (before === 0) return now === 0 ? 'sem acessos antes' : 'nada no período anterior'
  const p = Math.round(((now - before) / before) * 100)
  return p === 0 ? 'igual ao período anterior' : `${p > 0 ? '▲' : '▼'} ${Math.abs(p)}% vs. período anterior`
}

/** Topo "redondo" do eixo, múltiplo de 4 quando pequeno, para as linhas de grade caírem em números inteiros. */
export function niceMax(v: number): number {
  if (v <= 4) return 4
  const base = 10 ** Math.floor(Math.log10(v))
  return [1, 2, 4, 6, 8, 10].map((k) => k * base).find((n) => n >= v)!
}
