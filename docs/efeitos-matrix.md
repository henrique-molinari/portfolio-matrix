> Atualização 2026-12-20: a decodificação de texto (E3) e o glitch de títulos (E6) foram removidos a pedido do dono. Permanecem chuva, transição, emblema e scanlines.

# Catálogo de efeitos Matrix

Orçamento geral: nenhum efeito pode derrubar o FPS abaixo do alvo de desempenho (60 fps no desktop, 30 fps ou mais no mobile).
Todo efeito tem fallback de reduced-motion e some no modo rápido.

E1  CHUVA DIGITAL (canvas, fundo fixo)
  - Colunas de glifos caindo em velocidades diferentes; cabeça mais clara
    (branco-esverdeado), cauda que esmaece (fillRect com alpha baixo).
  - Glifos trocam aleatoriamente; densidade e velocidade escalam com a
    largura da tela (menos colunas no mobile).
  - DPR limitado a 2; limite de 30 fps no mobile; pausa com document.hidden;
    resize com debounce; cleanup completo (cancelAnimationFrame, listeners).
  - Intensidade cai quando o conteúdo está em foco (opacidade do canvas ~.35
    atrás de painéis) para preservar a leitura.
  - Reduced-motion: um quadro estático gerado uma vez.

E2  SEQUÊNCIA DE BOOT (intro)
  - Terminal digita linhas curtas e originais (ex.: "iniciando sistema...",
    "carregando perfil: henrique-molinari", "acesso concedido"). Duração
    máxima 4 s. Botão "pular" visível e qualquer tecla também pula.
  - Roda uma vez por sessão (sessionStorage em try/catch).
  - Reduced-motion: mostra direto a tela final.

E3  DECODIFICAÇÃO DE TEXTO (títulos e destaques)
  - Caracteres embaralhados em glifos viram o texto final da esquerda para a
    direita (150 a 600 ms por título). Dispara ao entrar no viewport
    (IntersectionObserver) e ao passar o mouse nos títulos.
  - O elemento mantém o texto final em aria-label/atributo para leitores de
    tela; sem layout shift (largura fixa em fonte mono).
  - Lógica pura em função testada (entrada: texto, progresso; saída: string).

E4  ESCOLHA DAS PÍLULAS (após o boot)
  - Duas opções originais: "pílula vermelha: experiência completa" e "pílula
    azul: modo rápido". A escolha fica salva (try/catch) e há um botão para
    trocar depois. Operável por teclado, com foco visível.
  - Vermelha: experiência imersiva. Azul: versão estática, sem canvas.

E5  TRANSIÇÃO ENTRE SEÇÕES / "RAIN WIPE"
  - Ao navegar por âncora, colunas de glifos varrem a tela (<= 700 ms) e
    revelam a seção destino. Usa transform/opacity; sem forçar layout.
  - Reduced-motion: rolagem direta ou corte simples.

E6  GLITCH E CRT
  - Glitch curto (separação RGB, deslocamento de 1 a 2 px, 120 a 200 ms) em
    hover de títulos e na troca de seção; nunca em texto corrido.
  - Scanlines e leve vinheta num overlay com pointer-events: none.
  - Respeita reduced-motion (sem glitch, scanlines estáticas ou desligadas).

E7  (opcional) CARTÕES DE PROJETO COMO JANELAS DE TERMINAL
  - Barra de título com três pontos, linguagem e estrelas como "metadados",
    revelação do resumo ao hover/foco. Funciona sem hover (toque/teclado).

E8  (opcional) RASTRO DO CURSOR
  - Glifos que esmaecem atrás do cursor, só em dispositivos com mouse
    (pointer: fine), máximo 12 glifos, desligado em reduced-motion.
