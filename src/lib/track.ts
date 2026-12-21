/** Avisa o servidor de uma visualização de página. Só em produção; falhas são ignoradas (nunca atrapalham o visitante). */
export function trackHit(page: string): void {
  if (!import.meta.env.PROD) return
  try {
    void fetch('/api/hit', {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page, referrer: document.referrer }),
    }).catch(() => undefined)
  } catch { /* sem rede */ }
}
