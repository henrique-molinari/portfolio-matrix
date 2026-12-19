export const read = (s: 'local' | 'session', k: string): string | null => {
  try { return (s === 'local' ? localStorage : sessionStorage).getItem(k) } catch { return null }
}
export const write = (s: 'local' | 'session', k: string, v: string): void => {
  try { (s === 'local' ? localStorage : sessionStorage).setItem(k, v) } catch { /* armazenamento indisponível */ }
}
