# Aparecer na busca por "Henrique Molinari": passos manuais

O site já publica título, descrição, JSON-LD (Person), Open Graph, `sitemap.xml`, `robots.txt` e `llms.txt` (ADR-0005). Posição no Google e citação por IAs dependem de sinais externos que só você controla. Nenhum passo abaixo garante resultado; indexar leva dias ou semanas.

## 1. Google (fazer primeiro)
1. Abra o Google Search Console e adicione a propriedade `https://henrique-molinari.guaxim.com/` (verificação por DNS ou tag HTML; exige login seu).
2. Em "Sitemaps", envie `https://henrique-molinari.guaxim.com/sitemap.xml`.
3. Em "Inspeção de URL", cole a página inicial e clique em "Solicitar indexação".
4. Repita no Bing Webmaster Tools (o Bing alimenta vários assistentes de IA).

## 2. Links de volta (o sinal mais forte)
Buscadores e IAs confiam no nome quando perfis diferentes apontam para o mesmo site:
- GitHub: no perfil, campo "Website" = `https://henrique-molinari.guaxim.com` e bio "Desenvolvedor de software".
- LinkedIn: em "Informações de contato", adicione o site; no título/sobre use "Henrique Molinari, desenvolvedor de software".
- Em cada README de projeto, link para o portfólio.
- Se tiver outros perfis públicos (dev.to, Medium, Kaggle, Stack Overflow), use o mesmo nome e o mesmo link.

## 3. Domínio próprio (recomendado)
Um subdomínio de `guaxim.com` herda pouca autoridade. Um domínio como `henriquemolinari.dev` ou `.com.br` costuma ranquear melhor para o nome. Se mudar, atualize `links.site` em `src/content/profile.json` e faça novo build: canonical, sitemap e JSON-LD se ajustam sozinhos.

## 4. Conteúdo que o site ainda não tem
Quanto mais fatos verificáveis, mais as IAs têm o que citar. Preencha em `src/content`: `headline`, `localizacao`, `experience.json`, `achievements.json`, `talks.json` e o seu papel em cada projeto (`project-details.json`). Um artigo técnico publicado em um blog ou no dev.to, linkando o portfólio, ajuda mais que qualquer metadado.

## 5. Como conferir
- `site:henrique-molinari.guaxim.com` no Google mostra se já foi indexado.
- Teste de dados estruturados: https://search.google.com/test/rich-results (cole a URL).
- Pergunte a um assistente "quem é Henrique Molinari desenvolvedor de software?" depois de algumas semanas.

## Limite honesto
O nome "Henrique Molinari" pode ter homônimos; o Google decide quem aparece primeiro. Reforçar "desenvolvedor de software" e os links cruzados acima é o que ajuda a desambiguar.
