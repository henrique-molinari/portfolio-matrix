/** Esconde a tela de carregamento (#boot do index.html) quando a página termina de carregar. */
export function dismissBoot(doc: Document = document, win: Window = window) {
  const boot = doc.getElementById('boot')
  if (!boot) return
  let done = false
  const hide = () => {
    if (done) return
    done = true
    boot.classList.add('done')
    win.setTimeout(() => boot.remove(), 300)
  }
  if (doc.readyState === 'complete') win.requestAnimationFrame(hide)
  else {
    win.addEventListener('load', () => win.requestAnimationFrame(hide), { once: true })
    win.setTimeout(hide, 10000) // trava de segurança: nunca prende o visitante na tela de carregamento
  }
}
