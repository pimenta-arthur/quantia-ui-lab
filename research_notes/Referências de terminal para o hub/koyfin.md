# Koyfin: padrões de interface (referência para o hub da mesa de energia)

Pesquisa feita em 09/12/2026 só com fontes públicas: central de ajuda, release notes e páginas de produto da Koyfin, reviews e os arquivos CSS públicos do app (`app.koyfin.com`). Convenção: o que está em **Cited Findings** foi verificado na fonte citada. O que está em **Inferences** é dedução minha e não foi confirmado.

## 1. Layout e navegação (casca, sidebar, barra de comando, "My Dashboards")

### Takeaway
A casca tem três faixas: navegação à esquerda (personalizável desde maio/2026), barra de comando no topo (acionada por `/`) e uma barra vertical à direita com watchlists, movers, notícias e o sino de notificações. A página inicial é "Home", com os favoritos fixados no topo.

### Cited Findings
- O menu lateral esquerdo organiza as seções: My Watchlists, My Screens, My Portfolio, Model Portfolios, My Dashboards etc. — [Getting started](https://koyfin.com/help/getting-started-with-koyfin)
- Barra de comando no topo, acionada pela tecla `/`, "to find securities and charts instead of navigating through the side menu" — [Getting started](https://koyfin.com/help/getting-started-with-koyfin); [Command Bar & Search](https://koyfin.com/help/command-bar-search)
- Barra lateral direita com "watchlists, movers and news which you can open and close by clicking on the icons". Clicar num ativo dessa barra carrega o ativo na tela principal — [Getting started](https://koyfin.com/help/getting-started-with-koyfin)
- O sino de notificações fica na "right-side vertical toolbar" — [v3.66 Desktop alerts](https://www.koyfin.com/help/release-notes/v3-66-desktop-alerts)
- v3.87 (19/05/2026), navegação esquerda personalizável:
  - qualquer função pode receber uma estrela e ir para "Favorites", no topo da navegação, com reordenação por arrastar;
  - as seções recolhem ao clicar no nome e podem ser arrastadas para mudar de ordem; o layout é salvo automaticamente;
  - novos nomes: "My Koyfin" (reúne o que o usuário criou: watchlists, dashboards, templates), "Market Overview" (antes Dashboards), "Research Tools" (antes Analytics) e "Advisor Tools" (antes Portfolio Tools);
  - "Home" substitui "Today's Markets" como página de entrada;
  - com a navegação recolhida, os rótulos dos ícones aparecem no hover.

  Fonte: [v3.87 Customizable Left Navigation](https://www.koyfin.com/help/release-notes/customizable-left-navigation/)
- Também na v3.87, nas páginas de Security Analysis: basta começar a digitar em qualquer ponto da página para ativar a busca de ticker, e clicar no título da página abre a busca. Logos das empresas aparecem na busca e no cabeçalho — [v3.87](https://www.koyfin.com/help/release-notes/customizable-left-navigation/)
- Security Analysis reúne snapshots e gráficos de um único ativo (ação, ETF, fundo, FX ou série). As subpáginas ficam agrupadas em categorias no menu esquerdo. Exemplo: "Analyst Estimates" se divide em Actuals & Consensus, Price Target, Estimates Overview e Estimates Trends — [busca/help Koyfin](https://koyfin.com/help/actuals-consensus); [Getting started](https://koyfin.com/help/getting-started-with-koyfin)
- My Dashboards: criado pelo botão "Create New" da barra esquerda, em branco ou a partir de "customized template[s]" — [My Dashboards (MYD)](https://koyfin.com/help/mydashboards-myd)

### Inferences
- A navegação é a de um app web convencional (sidebar com árvore de funções e página principal única), não a de painéis/abas múltiplas do Bloomberg. A barra de comando é o atalho para o usuário avançado e a sidebar com favoritos é o caminho do usuário comum.
- Não encontrei menção a breadcrumbs. A hierarquia parece vir do realce na sidebar e do título da página (ticker com logo).

### Gaps
- Não achei documentação pública sobre abas de navegador internas (várias telas abertas dentro do app) nem sobre breadcrumbs.
- Não há descrição detalhada do conteúdo do novo "Home" (que blocos aparecem além dos favoritos).

## 2. Densidade de informação

### Takeaway
A densidade vem de tabelas/watchlists muito configuráveis: colunas salvas como template, agrupamentos, linhas de resumo, fórmulas e notas. Tudo em corpo de 11 a 14 px, numa grotesca sem serifa com pesos 500/700. A arrumação é de "web app moderno" (escala de cinzas suave, elevação por tons), não de tela preta com texto colorido.

### Cited Findings
- As tabelas/watchlists aceitam "stocks, ETFs, Mutual Funds, fx, economic data or any other data series". O template de tabela é "a saved selection of columns, groups, sort and summary rows" — [My Dashboards](https://koyfin.com/help/mydashboards-myd)
- Watchlists: "group instruments as desired, add summary rows or notes". Colunas salvas são reaproveitadas em outras watchlists, e fórmulas personalizadas viram colunas — [Watchlists](https://www.koyfin.com/features/watchlists)
- Em 2025 entraram "Views to save and reuse table layouts", busca e dados financeiros históricos em watchlists/screener — [v3.75 What we built in 2025](https://www.koyfin.com/help/release-notes/v3-75-2025-updates/amp/)
- Tamanhos de fonte mais frequentes no CSS do app: 12px (275 ocorrências), 14px (258), 11px (206), 13px (167), 16px (87), 10px (57). Pesos: 700 (483), 500 (391), 400 (160). Há `font-variant-numeric: tabular-nums` / `"tnum"` em poucos seletores (9 ocorrências) — inspeção direta das folhas de estilo públicas de [app.koyfin.com](https://app.koyfin.com/) (ex.: `/styles/main.B3dlxFrt.css`; os nomes têm hash e mudam a cada deploy)
- Snapshots de empresa são "responsive snapshot pages" para qualquer tamanho de tela — [Company snapshots](https://www.koyfin.com/features/company-snapshots/)

### Inferences
- A faixa de 11 a 13 px para dados e 14 px para interface indica uma hierarquia densa mas legível. Os números são separados do texto pelo peso (500/700), não por uma fonte mono.
- O uso escasso de `tabular-nums` sugere que a fonte principal já tem algarismos adequados, ou que o alinhamento é feito à direita na grade. Não confirmado.

### Gaps
- Não encontrei fonte pública confirmando sparklines nas watchlists, formatação condicional ou heatmaps em células. A página de Watchlists não detalha isso.
- Altura de linha das tabelas não verificada.

## 3. Personalização (dashboards, widgets, templates, compartilhamento, Home)

### Takeaway
Os dashboards são grades de widgets redimensionáveis e arrastáveis (tabela/watchlist, gráfico histórico, gráfico de performance, notícias, scatter). Podem nascer de templates, ganhar atalho próprio e ser compartilhados. Watchlists, screeners, carteiras modelo e relatórios também se compartilham.

### Cited Findings
- Tipos de widget: Table/Watchlist, Historical Graph (pode carregar um template de gráfico do G) e Performance Graph (variação percentual acumulada de vários tickers) — [My Dashboards](https://koyfin.com/help/mydashboards-myd)
- "The widgets are resizable and you can drag widgets around in the dashboard". Dá para arrastar tickers de uma tabela para um gráfico — [My Dashboards](https://koyfin.com/help/mydashboards-myd)
- Os dashboards aceitam "watchlists, graphs, news feeds, and scatter plots" — [Getting started](https://koyfin.com/help/getting-started-with-koyfin)
- Drag & drop chegou na v3.0 (28/11/2020) — [v3.0 Global Equities, Drag & Drop](https://koyfin.com/help/release-notes/release-notes-v3-0)
- Dashboards, templates de gráfico e templates de análise financeira podem receber um atalho próprio (ex.: dashboard "DBOLL") — [Hotkeys and Custom Shortcuts](https://koyfin.com/help/hotkeys-and-custom-shortcuts)
- Compartilhamento:
  - watchlists desde a v3.24 ([v3.24 Watchlist Sharing](https://www.koyfin.com/help/release-notes/v3-24/amp/));
  - templates de screener, mesmo para quem não tem conta, e carteiras modelo colaborativas;
  - relatórios, para pessoas ou para um time inteiro (v3.85).

  Fontes: [v3.51 What We Built in 2024](https://www.koyfin.com/help/release-notes/v3-51-2024-updates/); [v3.85 Report sharing](https://www.koyfin.com/help/release-notes/v3-85-report-sharing/)
- "Home" é a página de entrada desde 19/05/2026, com os favoritos fixados no topo. Antes era "Today's Markets" — [v3.87](https://www.koyfin.com/help/release-notes/customizable-left-navigation/)
- Na área de advisor, as colunas da homepage são configuráveis (2025) — [v3.75](https://www.koyfin.com/help/release-notes/v3-75-2025-updates/amp/)

### Inferences
- O modelo é "template + atalho": a configuração salva vira uma função chamável pela barra de comando, o que aproxima o usuário comum do fluxo do usuário avançado.

### Gaps
- Não confirmei se dashboards individuais podem ser compartilhados (a fonte cita watchlists, screeners, carteiras, relatórios e templates de relatório). Também não achei limites de quantidade nem organização em pastas.

## 4. Teclado e barra de comando

### Takeaway
O modelo copia a sintaxe do Bloomberg (`TICKER <enter> FUNÇÃO <enter>`) dentro de uma barra aberta com `/`, mas tolera nomes por extenso: dá para buscar "Overview" ou "Actuals and Consensus" em vez do código.

### Cited Findings
- `/` ativa a barra. Formato: "ticker <enter> function <enter>". Exemplos: `AAPL <enter> G <enter>` (gráfico) e `AAPL <enter> EST <enter>` (estimativas). Também funciona `AAPL <enter> Overview <enter>` — [Command Bar & Search](https://koyfin.com/help/command-bar-search)
- Códigos padrão: MOV (Market Movers), MYW (Watchlists), MP (Model Portfolios), G (gráfico), FA (Financial Analysis), TS (Transcripts) — [Hotkeys](https://koyfin.com/help/hotkeys-and-custom-shortcuts)
- Quem esqueceu o código digita `/`, o ticker, enter e o nome da função — [Hotkeys](https://koyfin.com/help/hotkeys-and-custom-shortcuts)
- O dashboard tem a função MYD — [MyDashboards (MYD)](https://koyfin.com/help/mydashboards-myd)
- Começar a digitar em qualquer ponto de uma página de ativo abre a busca de ticker (v3.87) — [v3.87](https://www.koyfin.com/help/release-notes/customizable-left-navigation/)

### Inferences
- Códigos curtos de 1 a 3 letras e busca por nome convivem na mesma barra. É a ponte entre o usuário Bloomberg e o iniciante.

### Gaps
- Não encontrei lista pública de atalhos de teclado além de `/` (navegação por setas em tabelas, atalhos de gráfico etc.).

## 5. Detalhe ao clicar, drill-down e widgets vinculados

### Takeaway
O vínculo entre widgets é feito por grupos de cor (7 cores, azul por padrão): selecionar um ticker numa tabela atualiza todos os widgets da mesma cor. O drill-down se apoia em menu de contexto (botão direito no ticker) e em painéis laterais (barra direita, painel de notificações).

### Cited Findings
- Grupos de cor:
  - há "1 of 7 color groups"; widgets novos entram no grupo azul;
  - a cor é atribuída no canto superior esquerdo do cabeçalho do widget;
  - comportamento: "if you group a table and two graphs together, and then select a new stock in the table widget, it will load the selected security in all three widgets";
  - o modo de seleção (único, múltiplo, a partir de watchlist) também se propaga dentro do grupo. Exceção: widgets que usam My Watchlists como fonte não são sobrescritos.

  Fonte: [My Dashboards Groups](https://www.koyfin.com/help/my-dashboards-groups)
- Clicar com o botão direito numa célula de ticker em tabelas (Watchlists, Screener) abre um menu de contexto com opção de criar alerta — [v3.66](https://www.koyfin.com/help/release-notes/v3-66-desktop-alerts)
- Clicar numa notificação leva ao conteúdo relacionado (ex.: a página da transcrição, no caso de um filing) — [v3.66](https://www.koyfin.com/help/release-notes/v3-66-desktop-alerts)
- Os ativos da barra direita (watchlists/movers/news) carregam na área principal ao serem clicados — [Getting started](https://koyfin.com/help/getting-started-with-koyfin)

### Inferences
- O padrão de "canal de cor" serve para uma mesa de energia: por exemplo, clicar num produto/vencimento (M+1, Q+1) numa tabela e sincronizar curva, histórico e notícias do mesmo grupo.
- O app carrega a folha de ícones do Blueprint (Palantir) (`blueprint-icons.min.css`), o que sugere que popovers/menus de contexto venham dessa família de componentes. Não confirmado.

### Gaps
- Não encontrei documentação de painel lateral de detalhe (tipo "inspector") nem de popovers de hover nas tabelas.

## 6. Alertas e notificações

### Takeaway
Os alertas são criados onde o dado aparece (quote box, botão direito na tabela) e chegam em três canais: painel de notificações (sino na barra direita), e-mail e push no celular. Há uma central para buscar, filtrar e editar.

### Cited Findings
- Desktop Alerts saiu na v3.66 (19/06/2025):
  - os alertas são criados pelo botão "My Alerts" nas quote boxes (Security Analysis, Graphs, Snapshots) ou pelo botão direito nas tabelas;
  - a janela de criação tem, no topo, toggles de documentos (press releases, news, filings, transcripts) e, embaixo, "Create New Alert" para preço, técnico e valuation;
  - o Alerts Center fica no menu do perfil e tem duas abas. "My Alerts" busca por ticker, filtra por Documents/Price/Technical/Valuation, ordena e oferece editar/parar/excluir num menu de três pontos. "Notification Settings" liga e desliga Desktop, Mobile push e Email.

  Fonte: [v3.66 Desktop alerts](https://www.koyfin.com/help/release-notes/v3-66-desktop-alerts)
- Os tipos de alerta são preço e técnicos, múltiplos de valuation (P/L, EV/EBITDA), notícias/filings/transcrições e alertas em lote para watchlists e carteiras inteiras ("set news alerts for the entire watchlist at once"). Os alertas são criados "right from the tools you use, such as charts, snapshots, or tables" — [Alerts](https://www.koyfin.com/features/alerts/); [Watchlists](https://www.koyfin.com/features/watchlists)
- Um agregador menciona também SMS e webhook — resultado de busca não verificado na fonte primária; a página oficial cita só desktop, e-mail e push ([Alerts](https://www.koyfin.com/features/alerts/)).

### Inferences
- O painel de notificações fica numa barra lateral e não em toasts invasivos, o que combina com "não interromper o fluxo". Não verifiquei se também há toasts.

### Gaps
- A existência de toasts/pop-ups na tela no momento do disparo não está documentada nas fontes lidas.

## 7. Design visual (temas, paleta, fontes, gráficos)

### Takeaway
Desde fevereiro/2026 há só dois temas, Light (padrão) e Dark (o antigo "Midnight Blue"). A tipografia é Aktiv Grotesk (Adobe Fonts). A paleta tem azul de marca #0F71F0, verde #00A848, vermelho #F04438 e cinzas frios. O tema escuro é azul-acinzentado (#121926 e tons de elevação), não preto.

### Cited Findings
- Em 19/02/2026 os temas foram reduzidos a Light Mode (novo padrão; substitui Default Koyfin e Old Koyfin) e Dark Mode (antes Midnight Blue; absorveu Monochrome, Pitch Black e Deep Ocean). Caminho: Settings → Colors & Themes — [Theme update](https://www.koyfin.com/help/theme-update-light-and-dark-modes-in-koyfin/)
- Conflito: a TraderHQ (atualizada em 01/09/2026) ainda fala em "6 color themes", o que está desatualizado em relação ao anúncio oficial de fevereiro/2026 — [TraderHQ](https://traderhq.com/koyfin-review-best-investment-analysis-tool)
- Fontes carregadas por app.koyfin.com:
  - Adobe Typekit kit `baz2fpx` com família `aktiv-grotesk`. É a fonte dominante: `font-family: aktiv-grotesk, sans-serif` aparece em 190 regras, às vezes com fallback `Inter`;
  - Google Fonts "Titillium Web" (400/700), usada em uma regra;
  - Courier New/monospace em poucos pontos;
  - ícones Font Awesome e Blueprint icons.

  Verificado por inspeção do HTML e do CSS públicos de [app.koyfin.com](https://app.koyfin.com/) e de [use.typekit.net/baz2fpx.css](https://use.typekit.net/baz2fpx.css)
- Tokens de cor no CSS do app (tema claro/escuro via `--color-*`), verificados por inspeção do [CSS público do app](https://app.koyfin.com/):
  - **brand**: 500 `#0F71F0`, 600 `#0D5EC8`, 400 `#3789F2`, 50 `#D7E7FD`, 900 `#052650`
  - **success (alta)**: 500 `#00A848`, 600 `#008C3C`, 400 `#2AB666`
  - **error (baixa)**: 500 `#F04438`, 600 `#D92D20`, 400 `#F97066`
  - **warning**: 500 `#F79009`, 300 `#FEC84B`
  - **cinzas do claro**: texto `#101828` (gray-light-900), texto secundário `#344054`, bordas `#E1E4EB`/`#98A2B3`/`#8794A6`, fundo branco
  - **escuro**: fundo primário `#121926` (gray-dark-900), mais fundo `#0C111D`; elevações `#181D28` (1) → `#1D222D` (2) → `#1F242F` (3) → `#222631` (4) → `#272B36` (6) → `#292E38` (8) → `#2E323D` (12) → `#30353F` (16) → `#333741` (24); texto primário `#F5F5F6`, secundário `#CECFD2`; bordas `#85888E`/`#41454F`
  - há tokens de elevação numerados (1, 2, 3, 4, 6, 8, 12, 16, 24), no estilo Material: no escuro a superfície fica mais clara conforme sobe.

### Inferences
- As escalas de cinza claro (`#101828`, `#344054`, `#667085`, `#EAECF0`...) e de erro/aviso coincidem com a paleta pública do kit Untitled UI. É provável que o design system atual parta dela, mas a Koyfin não declara isso.
- Não achei tokens nomeados "up/down" para preço. É provável que alta e baixa usem `success`/`error` (verde `#00A848`, vermelho `#F04438`), mas isso não foi verificado na tela.
- O tema escuro "azul-noite" com elevação por tons (e não preto puro) é parte do que deixa a ferramenta "amigável": contraste menor que o do terminal preto com âmbar.

### Gaps
- Estilo dos gráficos (cor padrão das séries, grade, área vs. linha) não documentado publicamente nas fontes lidas.
- Não verifiquei visualmente qual token pinta as variações positivas e negativas nas tabelas.

## 8. O que torna a Koyfin mais amigável que o Bloomberg, e críticas

### Takeaway
A Koyfin é mais amigável por quatro motivos: visual web moderno, navegação dupla (sidebar com favoritos e barra de comando que aceita nomes), templates com atalho e criação de alertas no contexto. As críticas são dados atrasados fora dos EUA, foco em análise fundamental (não em trading), flexibilidade menor que a do Launchpad Bloomberg, falta de API e algum tempo de montagem inicial.

### Cited Findings
- Os revisores do G2 citam interface intuitiva e facilidade de uso. Um usuário diz "much easier to use and makes me more efficient" — [G2 Bloomberg vs Koyfin](https://www.g2.com/compare/bloomberg-terminal-vs-koyfin)
- "Clean interface that doesn't feel like software from 2003"; "Budget a few hours to set up your workspace"; sem API; "15-20 minute delays on some international exchanges"; tempo real limitado a NYSE/NASDAQ; plano gratuito com 2 anos de histórico; Plus a US$ 468/ano; apps iOS e Android com cerca de 90% das funções do desktop — [TraderHQ, 01/09/2026](https://traderhq.com/koyfin-review-best-investment-analysis-tool)
- Os dashboards da Koyfin são menos flexíveis que o Launchpad do Bloomberg (fórmulas, formatação condicional, visões multiativo complexas), mas cobrem a maior parte do fluxo de pesquisa — snippet de [DEV Community (pickuma)](https://dev.to/pickuma/koyfin-review-a-financial-data-terminal-that-costs-a-fraction-of-bloomberg-1mn1). A página retornou 404 quando tentei abrir; a citação vem só do resultado de busca.
- "Clean and modern — a stark contrast to Bloomberg's 1990s aesthetic", "significantly faster to navigate than Bloomberg or FactSet" — snippets de [quantroutine.com](https://quantroutine.com/tools/koyfin/) via busca (página não aberta)
- 2025 teve "over 40 features" e o produto se voltou fortemente a advisors (relatórios, custodians, households) — [v3.75](https://www.koyfin.com/help/release-notes/v3-75-2025-updates/amp/)

### Inferences
- A lição para o hub da mesa:
  - uma grade de widgets com "canais de cor" para sincronizar seleção;
  - uma barra de comando com códigos curtos que também aceita nomes;
  - favoritos fixados na Home;
  - templates salvos que viram atalhos;
  - alertas criados direto no dado, com o sino num trilho lateral;
  - temas claro e escuro com cinzas frios e elevação por tons;
  - corpo de 11 a 13 px em grotesca com pesos 500/700.
- O que não copiar: a dependência de dados com atraso. Para energia, que tem preço intradiário, o horário/frescor do dado precisa ficar visível.

### Gaps
- Não consegui abrir as reviews completas do G2 (HTTP 403). As críticas detalhadas dos usuários sobre bugs e performance ficaram sem verificação.
- Não achei write-ups de design (blog de UX/design system) publicados pela própria Koyfin.
