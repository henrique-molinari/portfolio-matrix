// Aplica o visual salvo antes da primeira pintura (evita o lampejo do tema errado).
// Arquivo separado porque a política de segurança do servidor não aceita script inline.
(function () {
  try {
    var s = localStorage.getItem('pm_scheme');
    if (s !== 'light' && s !== 'dark') s = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    var t = localStorage.getItem('pm_matrix') === '1' ? 'matrix' : s;
    document.documentElement.dataset.theme = t;
    document.querySelector('meta[name="theme-color"]').setAttribute('content', { light: '#ffffff', dark: '#0b1020', matrix: '#000000' }[t]);
  } catch (e) { document.documentElement.dataset.theme = 'light'; }
})();
