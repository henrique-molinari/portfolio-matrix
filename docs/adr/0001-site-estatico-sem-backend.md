# ADR-0001: Site estático, sem backend nem banco

- Status: aceito
- Data: 2026-12-19

## Contexto
Portfólio pessoal com conteúdo que muda raramente. Dados de projetos vêm do GitHub.

## Alternativas consideradas
1. **Estático + JSON versionado** (escolhida): custo ~zero, rápido, sem superfície de ataque, deploy trivial.
2. Backend próprio/CMS: permitiria edição online, mas exige servidor, autenticação e manutenção, sem ganho para uma pessoa editando JSON.
3. Chamar a API do GitHub no navegador: dados sempre frescos, porém sujeito a limite de requisições e a falhas na primeira visita; piora LCP.

## Decisão
Opção 1. `npm run sync:github` gera `github.snapshot.json`, que é versionado.

## Consequências
- Positivas: desempenho, segurança, simplicidade.
- Negativas: snapshot precisa ser regenerado manualmente para refletir novos repositórios.
- Reavaliar se: o conteúdo passar a ser editado por outras pessoas ou com frequência alta.
