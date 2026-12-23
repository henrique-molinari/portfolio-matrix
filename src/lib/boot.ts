/** O resumo em texto que o HTML traz para buscadores fica dentro de #root até o site iniciar (React troca o conteúdo). */
const STATIC = '#root > main[data-static]'

/** Esconde a tela de carregamento (#boot do index.html) quando a página terminou de carregar E o site realmente iniciou.
 *  Se o site não iniciar, a mensagem de falha com botão de recarregar vem do vigia em public/theme-init.js. */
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
  const started = () => !doc.querySelector(STATIC)
  let waited = 0
  const tick = () => {
    if (done) return
    if (doc.readyState === 'complete' && started()) { win.requestAnimationFrame(hide); return }
    waited += 100
    if (waited >= 10000) { if (started()) hide(); return }
    win.setTimeout(tick, 100)
  }
  tick()
}
