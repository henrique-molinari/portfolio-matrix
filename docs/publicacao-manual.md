# Publicação

O site é estático. Gere o build e publique o conteúdo de `dist/` em qualquer hospedagem.

    VITE_BASE=/ npm run build

- Domínio próprio ou subdomínio: use `VITE_BASE=/`.
- Subcaminho (por exemplo `usuario.github.io/repositorio`): use `VITE_BASE=/repositorio/`.
- No Git Bash do Windows, prefixe o comando com `MSYS_NO_PATHCONV=1`.
- Se o servidor rodar nginx em container, garanta que os arquivos estejam legíveis (`chmod -R a+rX`).
