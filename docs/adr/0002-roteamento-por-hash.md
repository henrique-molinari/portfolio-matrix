# ADR-0002: Roteamento por hash

- Status: aceito
- Data: 2026-12-19

## Contexto
Cada projeto tem página própria. A hospedagem é estática, sem regras de reescrita para SPA.

## Alternativas consideradas
1. **Hash (`#/projeto/<repo>`)** (escolhida): funciona em qualquer hospedagem estática, sem biblioteca (<20 linhas em `src/lib/route.ts`).
2. History API + fallback do servidor: URLs limpas, mas exige configurar o servidor e tratar 404 nos deep links.
3. react-router: mais recursos, dependência extra sem necessidade (só há 2 tipos de página).

## Decisão
Opção 1, com `parseRoute`/`projectHref` puros e testados.

## Consequências
- Positivas: zero configuração e zero dependência.
- Negativas: URLs com `#`; ancoras internas (`#projetos`) precisam ser distinguidas de rotas (`parseRoute` retorna null para elas).
- Reavaliar se: surgirem SEO por página ou mais de ~5 tipos de rota.
