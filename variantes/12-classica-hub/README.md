# 12 · Clássica hub

O caminho inverso da 11. A 11 partiu do terminal (08) e vestiu a pele da clássica; a 12 parte da **10E · Clássica**
e leva para ela o que o terminal tem de útil, pensando no **hub**. Pedido do Arthur: "pegue a versão clássica e
tente fazer uma adaptação dela para o terminal [...] sem perder a essência da clássica: a simplicidade e o storytelling".

## O que ficou da clássica
- Paleta (`#f6f7f8`, painéis brancos de borda fina, azul `#1d5f86`), IBM Plex Sans no texto e Mono nos números.
- A história de cada função: rótulo de horizonte → título-pergunta → rodada → indicadores → seções que se leem
  descendo, com legenda curta e detalhes recolhidos. Poucas abas, com nomes claros (no máximo 4).
- Todo o conteúdo da E: Visões, Metodologia e Fundamentos, a curva do SE de 5 anos no Descolamento e o Research com
  a tabela única.
- Descolamento: a entrada da curva do SE tem **um ano por linha** (2027–2031), como na 10O e na 10Q. Por padrão aparece
  só o ano; os botões "Semestres · Trimestres · Meses" abrem as colunas. Vale o nível mais específico informado, e os
  derivados (de `QX.nen.curva.saz`) aparecem em cinza; digitar num derivado o torna informado. Tab anda para a direita,
  Enter desce ao mesmo produto do ano seguinte, Esc desfaz, e colar do Excel preenche. Há "Preencher" e "Restaurar".
  O resultado fica **na mesma linha**, à direita: NE e N justos com ▲▼ contra a mesa e a faixa mín–máx em trilho fino.
  É uma estimativa proporcional ao SE e fica fixa à direita quando a grade rola.

## O que veio do terminal
- **Mesa (tecla 0)**: as seis funções numa tela de 1600×950 com o inspetor aberto. Cada bloco traz a resposta,
  um mini gráfico ou uma mini tabela que já diz algo e dois números de apoio. Com "Personalizar" você mostra,
  esconde e move os blocos (localStorage `quantia-12-hub`).
- **Largura toda**, com gutters de 16 px.
- **Navegação**: barra de funções com nome + chip (0 Mesa, 1–6) e abas numa linha fina. Teclas: `0`–`6`, `←` `→`
  (abas), `/` (comando: `band`, `risk 2`, `nen 2029`, `hyd clima`, `mesa`), `?` (ajuda), `T` (tema),
  `M` (metodologia) e `I` (inspetor). Nas tabelas, as setas movem a célula ativa e `Enter` abre o detalhe.
- **Inspetor à direita** (340 px, tecla `I` ou botão "Alertas"), no lugar da janela flutuante da E. Tem duas abas:
  em **Alertas** chega um aviso novo a cada 30 s, com a hora atual (`?intervalo=2000` para testar), e o contador
  aparece no botão do topo; em **Detalhe** fica o que foi clicado. Fechado, o conteúdo usa a largura toda;
  no celular, ele vai para baixo do conteúdo (localStorage `quantia-12-insp`).
- **Densidade moderada**: dentro das funções, as seções ficam lado a lado quando cabem. Em Bandeiras, a tabela
  fica ao lado de "Por que Verde" e "O que mudou"; em PLD diário, os 14 dias ficam ao lado da hora a hora;
  em Hidrologia, a tabela mês a mês fica ao lado do clima e da chuva de hoje; em Research, o armazenamento fica
  ao lado de "Por que o esperado fica abaixo do mercado".

## O que ficou de fora
Fita de cotações, caixa alta, códigos de painel (BAND-1…), rodapé com atalhos (eles estão na ajuda `?`) e
fileiras de cartões repetindo números.

## Arquivos
Um só `index.html` (estático), com dados de `../10-exploracao/comum/dados.js`. Os dados são fictícios.
Tema claro por padrão; o escuro fica em localStorage `quantia-tema` = `dark`.
