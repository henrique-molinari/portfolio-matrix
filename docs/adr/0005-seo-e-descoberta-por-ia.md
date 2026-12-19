# ADR-0005: SEO e descoberta por buscadores e IAs

- Status: aceito
- Data: 2026-12-19

## Contexto
Objetivo: quem pesquisar "Henrique Molinari" (no Google ou em assistentes de IA) deve encontrar o portfólio. O site é uma SPA; rastreadores de IA muitas vezes não executam JavaScript.

## Alternativas
1. **Metadados + JSON-LD + resumo HTML estático gerados no build** (escolhida): `vite-seo.ts` + `src/lib/seo.ts`, tudo derivado de `src/content`, sem dependência nova.
2. SSR/pré-renderização completa: mais código e infraestrutura para um site de uma página.
3. Só meta description: não ajuda quem não executa JavaScript.

## Decisão
Opção 1: título, descrição, canonical, Open Graph, Person/WebSite/ItemList (schema.org), `robots.txt`, `sitemap.xml`, `llms.txt` e um `<main>` estático dentro de `#root` (substituído pelo React ao iniciar). Só a página inicial é indexável (rotas por hash, ADR-0002).

## Consequências
- Nenhuma ferramenta garante posição no Google ou citação por IA; o que depende de terceiros está em `docs/descoberta-passos-manuais.md`.
- Reavaliar se: surgir necessidade de páginas indexáveis por projeto (migrar para URLs reais).
