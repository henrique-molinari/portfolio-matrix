// Aplica o visual salvo antes da primeira pintura (evita o lampejo do tema errado).
// Arquivo separado porque a política de segurança do servidor não aceita script inline.
(function () {
  try {
    var s = sessionStorage.getItem('pm_scheme'); // claro só vale nesta aba
    if (s !== 'light' && s !== 'dark') s = 'dark'; // padrão: escuro
    var t = localStorage.getItem('pm_matrix') === '1' ? 'matrix' : s;
    document.documentElement.dataset.theme = t;
    document.querySelector('meta[name="theme-color"]').setAttribute('content', { light: '#f4f8ee', dark: '#09120c', matrix: '#000000' }[t]);
  } catch (e) { document.documentElement.dataset.theme = 'dark'; }
})();

// Vigia de carregamento: se em 10 s o site não iniciou (rede ruim, arquivo ausente), troca a tela
// "WakeUP..." por uma mensagem com botão de recarregar. Fica aqui, e não no pacote principal,
// porque esse pacote é justamente o que pode ter falhado.
(function () {
  setTimeout(function () {
    try {
      var boot = document.getElementById('boot');
      if (!boot || !document.querySelector('#root > main[data-static]')) return;
      var box = document.createElement('div'); box.className = 'boot-error';
      var t = document.createElement('strong'); t.textContent = 'Não foi possível carregar o portfólio.';
      var p = document.createElement('span'); p.textContent = 'Verifique a conexão e tente de novo.';
      var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Recarregar';
      b.addEventListener('click', function () { location.reload(); });
      box.appendChild(t); box.appendChild(p); box.appendChild(b);
      while (boot.firstChild) boot.removeChild(boot.firstChild);
      boot.appendChild(box);
      boot.style.opacity = '1'; boot.style.visibility = 'visible';
    } catch (e) { /* sem mensagem; o visitante ainda pode recarregar */ }
  }, 10000);
})();
