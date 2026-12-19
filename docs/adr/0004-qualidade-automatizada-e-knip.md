# ADR-0004: Qualidade automatizada e detecção de código morto (knip)

- Status: aceito
- Data: 2026-12-19

## Contexto
O kit de desenvolvimento pede ausência de código morto e de duplicação, e detecção automática em vez de revisão manual.

## Alternativas consideradas
1. **knip como devDependency** (escolhida): detecta arquivos, exports, tipos e dependências sem uso; pacote oficial do npm; só roda em desenvolvimento (não entra no bundle).
2. `tsc --noUnusedLocals` apenas: não vê exports nem arquivos órfãos.
3. Revisão manual: não escala e já deixou passar `storage.ts`, que nunca foi usado.

## Decisão
Opção 1 (`npm run knip`, config em `knip.json`; scripts de `scripts/*.mjs` são entradas). Duplicação (`jscpd`) e ciclos (`madge`) rodam sob demanda via `npx`, sem instalar, pelos comandos listados em `docs/auditoria-2026-12-19.md`.

## Consequências
- Positivas: código morto detectado em segundos; zero impacto no bundle.
- Negativas: uma devDependency a mais para manter.
- Reavaliar se: knip passar a gerar ruído frequente.
