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

## As abas além da Visão
Todas no mesmo molde (rótulo, título-pergunta, quatro indicadores, seções que se leem descendo, detalhe recolhido).
Filtros sempre em botões; clicar num número, barra ou ponto põe o detalhe no inspetor.
- **Bandeiras · Cenários**: ábaco GSF × PLD do mês (botões dez/26–mai/27) com as 15 séries (tamanho = peso) e o
  esperado; tabela das 15 séries mês a mês com a cor de cada uma (PLD, GSF ou ENA), média ponderada e peso por cor
  (= chance da Visão: dez/26 Verde 69% com 10 séries).
- **Bandeiras · Histórico**: faixa de 46 meses (jan/23–out/26) com a bandeira oficial e a projeção a 1, 2 e 3 meses;
  acerto por horizonte (83%, 74%, 65%) contra repetir a bandeira atual; GSF projetado × verificado (erro 0,031).
- **PLD diário · Por hora**: hoje e amanhã (botões), linhas dos submercados, grade 00h–23h e horas no piso e no teto.
- **PLD diário · Semana**: dia a dia desde 31/10 com o DECOMP em degraus; DECOMP × realizado por revisão (RV0–RV2) e
  como cada revisão viu as semanas de novembro; botões de submercado.
- **Descolamento · Compra e venda**: compra e venda de NE e N, 2027–2031, e em quantos meses a venda se apoia no
  realizado; mês a mês por ano e submercado (a regra está em `vendaMes`: NE 2027 = 3 de 12 meses).
- **Hidrologia · Chuva hoje**: grade bacia × hora (00h–23h), o dia e o acumulado do mês da bacia escolhida e a tabela
  do mês × previsto × normal.
- **Hidrologia · Clima**: Niño 3.4 observado e previsto, outros índices com a previsão, anos parecidos (ENA de cada um
  e média ponderada = previsão), por submercado.
- **Mercado · Negócios**: os 510 negócios do dia com filtro por produto, volume por hora e resumo por produto.
- **Research · Cadastro**: cenários editáveis (nome, tipo Base/Sensibilidade, data, dez/26–mai/27, premissas,
  quem publicou e quando). Salvar guarda em localStorage `quantia-12-cadastro`; avisos não bloqueiam; Enter desce;
  colar do Excel preenche a partir da célula.
- **Research · Versões**: cinco versões (17/10 a 14/11), A × B em botões, tabela lado a lado com B − A, linha do
  esperado do SE/CO por versão e o que mudou em cada uma.
- **Metodologias** de PLD diário, Descolamento e Hidrologia: documentos de 5 a 6 capítulos com tabelas e equações.
  A tecla `M` do Descolamento vai agora à Metodologia (os Fundamentos continuam na aba).

## O que ficou de fora
Fita de cotações, caixa alta, códigos de painel (BAND-1…), rodapé com atalhos (eles estão na ajuda `?`) e
fileiras de cartões repetindo números.

## Arquivos
Um só `index.html` (estático), com dados de `../10-exploracao/comum/dados.js` (compartilhado, não editar) e de
`dados12.js` (só desta pasta: `window.Q12`, as 15 séries, o teste de 46 meses, o PLD horário de hoje e amanhã, as
revisões do DECOMP, a referência do realizado do Descolamento, a chuva por hora e no mês, os índices de clima e os anos
parecidos, as versões e o cadastro do Research; os negócios do dia saem de um gerador com semente fixa). Tudo é
fictício e bate com os resumos de `QX`. Uma diferença que vem de `QX`: a média simples das 24 horas do SE/CO de hoje
(`QX.risk.horaSE`) é 107,19, e a média oficial do dia (`QX.risk.media`) é 106,40; a tela mostra a oficial.
Tema claro por padrão; o escuro fica em localStorage `quantia-tema` = `dark`.
