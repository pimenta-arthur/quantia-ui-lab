# Grafana (10/11/12/13) como referência para a MESA e o painel de alertas

Notas de pesquisa (09/12/2026). Fontes públicas: grafana.com/docs, blog e "What's new". Cada item diz se foi **verificado** (lido na fonte nesta sessão) ou é **inferido / de memória** (não conferido agora). Aviso: as páginas foram lidas por um resumidor automático. Os trechos entre aspas vêm do resumo e podem não ser a frase exata da documentação.

## 1. Layout do dashboard: grade, tamanhos, linhas, repetição, variáveis, tempo, dashboards dinâmicos

### Takeaway
O Grafana de 2026 tem dois modos de layout: **Custom** (grade livre, com arrastar e redimensionar) e **Auto grid** (grade uniforme e responsiva). Também organiza os painéis em **linhas recolhíveis** e **abas**, que podem ser aninhadas até 3 níveis. Essa estrutura, chamada "dynamic dashboards", ficou disponível para todos (GA) em 08/04/2026 com o schema v2 e passou a ser o padrão de todo dashboard. Variáveis e o seletor de tempo ficam numa barra fixa no topo.

### Cited Findings
- (verificado) Existem dois layouts. **Custom**: posição e tamanho manuais, sem suporte a regras de mostrar/ocultar. **Auto grid**: "os painéis se redimensionam e se encaixam automaticamente numa grade uniforme", não aceita ajuste manual e suporta regras de mostrar/ocultar. — [Grafana docs: create dynamic dashboard](https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/create-dynamic-dashboard/)
- (verificado) Parâmetros do Auto grid:
  - largura mínima de coluna: Standard, Narrow, Wide ou Custom;
  - máximo de colunas: até 10;
  - altura de linha: Standard, Short, Tall ou Custom;
  - "Auto fit" (em preview): dimensiona cada painel pelo conteúdo, sob a flag `dashboardsAutoHeightPanels`. — [mesma fonte](https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/create-dynamic-dashboard/)
- (verificado) Painéis, linhas e abas podem ser repetidos dinamicamente a partir de uma variável multivalor ("repeat options"). — [mesma fonte](https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/create-dynamic-dashboard/)
- (verificado) Há três tipos de regra de mostrar/ocultar:
  - resultado da consulta: "Has data" / "No data";
  - valor de variável, com igualdade ou regex;
  - "Time range less than": oculta o elemento se o intervalo de tempo do dashboard for menor que o limite definido. — [mesma fonte](https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/create-dynamic-dashboard/)
- (verificado) O **Content outline** é uma árvore com todas as partes do dashboard (painéis, linhas, abas, variáveis) e serve para navegar entre elas. — [mesma fonte](https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/create-dynamic-dashboard/); [blog Grafana 12](https://grafana.com/blog/dynamic-dashboards-grafana-12/)
- (verificado) Linha do tempo dos dynamic dashboards:
  - experimental no Grafana 12 (GrafanaCON, maio/2025);
  - public preview em 14/01/2026;
  - GA em 08/04/2026, ligado por padrão no Cloud e no self-managed.
  - Com o GA, os dashboards v1 migram para o schema v2 ao abrir. As abas viram elemento de primeira classe (até 3 níveis, com filtros de variável próprios por seção). A barra de ferramentas passou a ser única, no lugar das duas barras anteriores. — [What's new: GA](https://grafana.com/whats-new/2026-04-08-dynamic-dashboards-is-now-generally-available/); [What's new: public preview](https://grafana.com/whats-new/2026-01-14-dynamic-dashboards-in-public-preview/); [blog Grafana 12](https://grafana.com/blog/2025/05/07/grafana-12-release-all-the-new-features)
- (verificado) Problemas que o redesenho do Grafana 12 declara resolver:
  - excesso de informação (cada usuário só precisa de um subconjunto);
  - poluição visual (variáveis e linhas recolhidas que geram painéis vazios);
  - layout que não se adapta à tela;
  - atrito de navegação (rolar muito, abrir e fechar linhas).
  - A base técnica é a biblioteca **Scenes** com o schema v2, inspirado nas CRDs do Kubernetes. — [blog dynamic dashboards](https://grafana.com/blog/dynamic-dashboards-grafana-12/)
- (verificado) Seletor de tempo:
  - intervalos relativos ("Last 30 minutes", ou texto livre como `13h`);
  - absolutos, com calendário;
  - semi-relativos (início absoluto até `now`);
  - zoom out e zoom in (`t-` / `t+`) e zoom por arrasto horizontal no gráfico;
  - botão de refresh com intervalos de atualização automática. — [Grafana docs: use dashboards](https://grafana.com/docs/grafana/latest/dashboards/use-dashboards/)
- (verificado) Opções de tempo nas configurações: fuso horário, intervalos de auto refresh, **now delay** (desloca o "agora" para compensar atraso de agregação dos dados), início da semana e opção de ocultar o seletor de tempo. Os links do dashboard ficam logo abaixo do cabeçalho. — [Grafana docs: dashboard settings](https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/modify-dashboard-settings/)
- (inferido, de memória) A grade Custom tem 24 colunas. A altura do painel é medida em unidades de cerca de 30 px (`gridPos` com x/y/w/h). As linhas recolhidas guardam os painéis dentro delas. Não conferido nesta sessão.

### Inferences
- Para a MESA: o Auto grid (máximo de colunas, largura mínima, altura de linha em 3 tamanhos) é um modelo de personalização que dá menos trabalho que a grade livre e quebra menos o layout. A grade livre fica como opção avançada.
- A regra "Time range less than" e a "Has data/No data" mostram uma ideia útil para o hub: ocultar automaticamente cartões vazios ou que não fazem sentido no horizonte escolhido (por exemplo, curva intradiária num horizonte mensal).
- Abas com filtros próprios por seção servem para separar "Hoje / Semana / Portfólio" sem multiplicar páginas.

### Gaps
- Não confirmei nesta sessão os valores em pixels dos presets Standard/Narrow/Wide nem o tamanho da unidade de grade.

## 2. Personalização: edição × visualização, salvar, versões, home, playlists, quiosque/TV

### Takeaway
O Grafana separa com clareza o modo de visualização do modo de edição. No GA dos dynamic dashboards, a edição acontece numa barra lateral contextual, sem sair do dashboard. Salvar cria uma versão (20 por padrão) que pode ser comparada e restaurada. Playlists e o modo quiosque são o recurso de "parede de TV".

### Cited Findings
- (verificado) Painel lateral contextual: mostra as opções do elemento selecionado (aba, linha ou painel) e permite editar rápido sem entrar no modo de edição completo. Variáveis e anotações também passaram para a barra lateral, com reordenação por arrastar. — [blog Grafana 12](https://grafana.com/blog/dynamic-dashboards-grafana-12/); [What's new GA](https://grafana.com/whats-new/2026-04-08-dynamic-dashboards-is-now-generally-available/)
- (verificado) A barra de controles do dashboard reúne: título, favorito (estrela), compartilhar, seletor de tempo com zoom, refresh com auto-refresh, seletor de modo (editar/visualizar) e exportar. — [use dashboards](https://grafana.com/docs/grafana/latest/dashboards/use-dashboards/)
- (verificado) Versões:
  - cada save guarda uma cópia; o padrão é manter **20 versões** (configurável em `[dashboards] versions_to_keep`);
  - a aba Versions compara duas versões, com diferença em texto e "View JSON diff" expansível;
  - restaurar cria uma **nova versão** com o conteúdo antigo, sem alterar o histórico, e salva na hora. — [manage version history](https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/manage-version-history/)
- (verificado) Playlists:
  - dashboards adicionados um a um ou por **tag**;
  - intervalo como `30s`, `5m` ou `1h`, que cada dashboard pode substituir;
  - quatro modos: Normal, Normal com auto fit, **Kiosk** e Kiosk com auto fit;
  - controles na tela (anterior, próximo, parar); `Esc` encerra;
  - só Editor ou acima cria playlist. — [playlists](https://grafana.com/docs/grafana/latest/dashboards/create-manage-playlists/)
- (verificado) Modo quiosque: atalho `d k` ou menu do usuário; esconde a navegação para apresentação. — [use dashboards](https://grafana.com/docs/grafana/latest/dashboards/use-dashboards/)
- (inferido, de memória) Cada usuário, time e organização pode definir seu "home dashboard" nas preferências, e o atalho `g h` leva até ele. O antigo "TV mode" foi fundido no quiosque em versões recentes. Não conferido agora.

### Inferences
- Para a MESA: (a) "Leitura | Mesa" já equivale a ver × editar. Vale copiar o painel lateral contextual, que edita o cartão selecionado sem mudar de tela. (b) O histórico de versões com restauração não destrutiva é barato de imitar no protótipo (lista de "layouts salvos").
- Para a parede da mesa de energia: playlist em quiosque com auto fit, girando por tag (ex.: "PLD", "Posição", "Alertas") a cada 30 a 60 s, é um padrão que se transfere direto.

### Gaps
- Não verifiquei nesta sessão as regras exatas de precedência do home dashboard (usuário > time > organização).

## 3. Densidade de informação: stat, sparkline, tabela, thresholds, value mappings

### Takeaway
A densidade do Grafana vem de poucos mecanismos reaproveitados em todos os painéis. Os **thresholds** (por padrão: base verde, 80 vermelho) e os **value mappings** pintam o valor por estado. O **stat panel** junta número, sparkline em segundo plano e variação percentual num só bloco. Para limitar a poluição, a cor só pinta o valor ou o fundo, e as regras de mostrar/ocultar removem o que não tem dado.

### Cited Findings
- (verificado) Stat panel:
  - Color mode: None, Value (pinta o valor e a área do gráfico), Background gradient ou Background solid;
  - Graph mode: None ou **Area** (sparkline no fundo do valor);
  - Text mode: Auto, Value, Value and name ou Name;
  - orientação: auto, horizontal ou vertical;
  - "Wide layout": nome e valor lado a lado;
  - **Show percent change**: desligado por padrão; cor Standard, Inverted ou Same as value;
  - redutores como Last e Mean;
  - tamanho de texto configurável para título, valor e variação. — [stat](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/stat/)
- (verificado) Thresholds:
  - modo Absolute ou Percentage (relativo a mín./máx.);
  - padrão: "Base = green" e "80 = red";
  - nos gráficos podem aparecer como linha sólida ou tracejada, região preenchida ou as duas;
  - pintam o valor e o fundo de stat e gauge, o texto ou o fundo de células de tabela, e linhas e regiões de séries temporais. — [thresholds](https://grafana.com/docs/grafana/latest/panels-visualizations/configure-thresholds/)
- (verificado) Value mappings de quatro tipos: **Value** (valor → texto e cor), **Range** (faixa → "Low"/"High"), **Regex** e **Special** (Null, NaN, true/false → ex.: "N/A"). Cada mapeamento define texto exibido, cor e, só no canvas, ícone. — [value mappings](https://grafana.com/docs/grafana/latest/panels-visualizations/configure-value-mappings/)
- (verificado) Esquemas de cor:
  - Single color, Shades of a color, From thresholds (by value), Classic palette, Classic palette (by series name), Multiple continuous colors e Single continuous color;
  - paletas contínuas: Green-Yellow-Red, Red-Yellow-Green, Blue-Yellow-Red, Yellow-Red, Blue-Purple e Yellow-Blue;
  - unidades padrão e customizadas, incluindo moeda: o formato "financial currency" mostra o número completo, sem abreviar;
  - casas decimais configuráveis. — [standard options](https://grafana.com/docs/grafana/latest/panels-visualizations/configure-standard-options/)

### Inferences
- Transferível: um único mecanismo de "faixas → estado → cor" (verde, âmbar, vermelho) aplicado igual em cartão, célula de tabela e linha de gráfico. Na MESA, a cor deve ficar só no número ou numa barra lateral fina, não no fundo inteiro, para evitar que a parede vire uma "árvore de Natal".
- O formato "financial currency" sem abreviação conversa com a regra do GUIA de números pt-BR completos (R$ e MWh).
- Value mapping "Special" (null → "—" ou "N/A") é um padrão útil para PLD ainda não publicado.

### Gaps
- Não verifiquei as opções da tabela nesta sessão (cell types como sparkline e gauge por célula, coloração por célula).

## 4. Detalhe ao clicar: inspect, painel em tela cheia, data links, crosshair compartilhado

### Takeaway
O drill-down tem quatro níveis:
- **ver** o painel em tela cheia (`v`);
- **inspecionar** a gaveta com Data, Stats, Query, JSON e Errors, que exporta CSV;
- **data links** com variáveis de contexto, que levam a outro dashboard mantendo tempo e filtros (opcionalmente com um clique);
- **crosshair ou tooltip compartilhados** entre todos os gráficos do dashboard.

### Cited Findings
- (verificado) Panel inspector, abas:
  - **Data**: dados com as transformações aplicadas; baixa CSV ou versão para Excel, alterna "Formatted data", junta por tempo;
  - **Stats**: tempo e tamanho da consulta;
  - **Query**: requisições enviadas;
  - **Error and notices**: só aparece quando a consulta dá erro ou aviso;
  - **JSON**: JSON do painel, dos dados e do data frame. — [panel inspector](https://grafana.com/docs/grafana/latest/panels-visualizations/panel-inspector/)
- (verificado) Atalhos com o mouse sobre o painel:
  - `v` alterna tela cheia; `e` abre a edição;
  - `p u` copia o link, `p e` abre o embed, `p s` abre o snapshot;
  - `p d` duplica e `p r` remove;
  - `Esc` sai da tela cheia ou da edição. — [use dashboards](https://grafana.com/docs/grafana/latest/dashboards/use-dashboards/)
- (inferido, de memória) O atalho `i` abre o inspector com o mouse sobre o painel. A doc resumida não o listou.
- (verificado) Data links:
  - variáveis disponíveis: `${__url_time_range}`, `${__from}`/`${__to}`, `${__series.name}`, `${__field.labels.<LABEL>}`, `${__value.raw|numeric|text|time}`, `${__all_variables}` e `${__url_tab_state}`;
  - o toggle **One click** abre o link direto, sem menu (só um link por visualização);
  - para drill-down, incluir o intervalo de tempo e "Include all variables";
  - **Actions** disparam chamadas de API direto do painel. — [data links](https://grafana.com/docs/grafana/latest/panels-visualizations/configure-data-links/)
- (verificado) "Graph tooltip" do dashboard tem três modos: Default (nada compartilhado), **Shared crosshair** (a mira aparece em todos os painéis) e **Shared tooltip** (mira e tooltip em todos os gráficos). — [dashboard settings](https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/modify-dashboard-settings/)
- (inferido, de memória) `Ctrl+O` alterna o modo de tooltip compartilhado. Não conferido.

### Inferences
- Para o hub: clicar num cartão da MESA deveria (1) expandir em foco ou (2) abrir uma gaveta lateral "Inspecionar" com abas Dados, Origem e Cálculo, mais exportar CSV. É o mesmo padrão do inspector, traduzido para o trader: "de onde vem esse número".
- O crosshair compartilhado é muito valioso para comparar PLD, carga e posição no mesmo instante, em vários gráficos alinhados pelo eixo de tempo.
- Data links que carregam tempo e filtros correspondem, no hub, à navegação para a aba de detalhe (ex.: submercado SE → página do submercado com o mesmo período).

### Gaps
- Comportamento do "Explore" a partir do painel não verificado.

## 5. Alertas: regras, estados, políticas, contact points, painel Alert list, anotações

### Takeaway
O Grafana Alerting separa três coisas:
- **avaliação**: regra, grupo e intervalo de avaliação, com *pending period* e *keep firing for*;
- **estado da instância**: Normal, Pending, Alerting, Recovering, No Data, Error;
- **roteamento**: árvore de notification policies por labels, contact points, agrupamento, silences e mute timings.

Dentro do dashboard, o alerta aparece de dois jeitos: no painel **Alert list** (em modo lista ou stat, com filtros por estado e label) e como anotações de estado nos gráficos.

### Cited Findings
- (verificado) Estados da instância:
  - **Normal**: nenhuma condição atendida;
  - **Pending**: condição atendida, mas o *pending period* ainda não passou;
  - **Alerting**: limite rompido depois do pending period;
  - **Recovering**: o limite não é mais rompido, mas o *keep firing for* ainda não passou;
  - **No Data**: consulta sem dados ou só com nulos;
  - **Error**: erro ou timeout na avaliação.
  - O pending period pode ser 0 (pula o Pending). O keep firing for evita oscilação (flapping): Recovering → Normal (Resolved). Cada regra pertence a um grupo de avaliação com intervalo próprio. — [alert rule evaluation](https://grafana.com/docs/grafana/latest/alerting/fundamentals/alert-rule-evaluation/)
- (verificado) No Data e Error podem ser configurados para ir a Alerting, a Normal ou a "Keep last state". A anotação `grafana_state_reason` explica por que o estado difere da avaliação. — [state and health](https://grafana.com/docs/grafana/latest/alerting/fundamentals/alert-rule-evaluation/state-and-health/)
- (verificado) Notificação:
  - **contact points** (e-mail, Slack, IRM, webhook…);
  - **notification policies** em árvore, que casam com os labels do alerta, com herança e sobrescrita;
  - agrupamento: *group by*, *group wait*, *group interval*, *repeat interval*;
  - **silences** e **mute timings** suprimem a notificação sem parar a avaliação;
  - templates de mensagem;
  - anotações de alerta visíveis nos dashboards, junto do histórico de estado. — [notifications](https://grafana.com/docs/grafana/latest/alerting/fundamentals/notifications/)
- (verificado) Painel **Alert list**:
  - View mode: List ou Stat;
  - Group mode: por regra, ou custom por labels;
  - Max items: 20 por padrão;
  - ordenação alfabética, por importância ou por tempo;
  - filtros por nome, por label de instância (`{severity="critical"}`), por datasource e por pasta;
  - filtros de estado: Alerting/Firing, Pending, No Data, Recovering, Normal e Error;
  - "Show alerts with 0 instances";
  - "Alerts linked to this dashboard". — [alert list](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/alert-list/)
- (inferido, de memória) Nos gráficos de série temporal, as transições de estado das regras ligadas ao painel aparecem como marcadores e regiões verticais (anotação embutida "Annotations & Alerts"). O cabeçalho do painel mostra um ícone de estado do alerta. Não conferido nesta sessão.

### Inferences
- Para a caixa de alertas do hub, os estados se transferem quase 1:1: Normal, **Pendente** (condição detectada, aguardando confirmação), **Disparado**, **Recuperando**, **Sem dados** e **Erro**. "Sem dados" e "Erro" são distintos de "Normal", o que importa quando o PLD ou a CCEE não publicam.
- *Pending period* e *keep firing for* são a resposta pronta para alertas de preço que oscilam em torno do limite.
- Silence e mute timing correspondem a "Silenciar até…" e "janela de manutenção" na caixa de entrada, sem desligar a regra.
- O Alert list em modo Stat (contagem por estado) serve de cartão-resumo na MESA, e o modo List com agrupamento por label (submercado, contraparte, severidade) serve de caixa de entrada.

### Gaps
- Não verifiquei a tela de lista de regras de alerta redesenhada no Grafana 12 ("new alert rule list view") nem o visual exato das anotações de alerta.

## 6. Atalhos de teclado e busca / paleta de comandos

### Takeaway
O Grafana usa atalhos em sequência, no estilo Vim/Gmail (`g h`, `d k`, `t -`, `p d`), um painel de ajuda em `?` e uma paleta de comandos em `Ctrl/Cmd+K`.

### Cited Findings
- (verificado) Atalhos gerais e de dashboard:
  - `?` mostra todos os atalhos;
  - `Ctrl+K` abre a paleta de comandos;
  - `f` abre a busca de dashboards;
  - `Ctrl+S` salva;
  - `d k` alterna o quiosque, `d e` expande todas as linhas, `d s` abre as configurações;
  - `Esc` sai da tela cheia ou da edição.
- (verificado) Atalhos de tempo: `t c` copia o intervalo, `t v` cola, `t -` / `t +` fazem zoom.
- (verificado) Atalhos de painel: `e`, `v`, `p u`, `p e`, `p s`, `p d`, `p r`. — [use dashboards](https://grafana.com/docs/grafana/latest/dashboards/use-dashboards/)
- (inferido, de memória) Também existem:
  - `g h` (home), `g d` (dashboards), `g e` (Explore), `g p` (perfil);
  - `d r` (refresh), `d a` (auto-fit), `t z` (zoom out), `t ←` / `t →` (desloca o intervalo).
  - A paleta Ctrl+K estreou por volta do Grafana 9.x/10 e passou a ser destaque na navegação nova do Grafana 10. A página de release do Grafana 10 retornou 404 e isso não foi confirmado.

### Inferences
- Para o hub: `?` para ajuda, `Ctrl+K` para a paleta (ir a página ou cartão, trocar submercado) e sequências curtas (`g m` = MESA, `g a` = Alertas, `t -` / `t +` = horizonte) formam um vocabulário familiar para quem já usa Grafana.

### Gaps
- Data exata da introdução do Ctrl+K e lista completa dos atalhos `g *` não verificadas (a página de release do Grafana 10 retornou 404).

## 7. Design visual: temas, Saga, fontes, paletas

### Takeaway
O design system é o **Saga**, open source, com bibliotecas Figma de tema escuro e claro e componentes React em `@grafana/ui`. Uma "visual UI refresh" entrou em public preview em out/2026 (Grafana 13.x):
- cinzas mais profundos;
- laranja Grafana mais contido (vira cor de *accent*);
- botão primário branco;
- cantos mais arredondados;
- bordas sutis em painéis e cartões;
- escala tipográfica mais harmônica.

### Cited Findings
- (verificado) O Saga é o design system open source da Grafana Labs, a "linguagem visual compartilhada" de todos os produtos, com assets Figma dos temas escuro e claro e componentes React. — [blog Saga, 2023](https://grafana.com/blog/2023/11/07/saga-design-system-shaping-the-future-of-user-experiences-at-grafana-labs); [Saga overview](https://grafana.com/developers/saga/about/overview/)
- (verificado) A visual UI refresh:
  - é "a maior modernização visual desde a v7", em public preview, "fase um";
  - traz cinzas mais profundos e mais opinativos, mais tons por cor e laranja usado de forma estratégica;
  - os botões de ação principal ficam brancos sólidos nos dois temas;
  - o raio de borda aumenta e aparecem bordas sutis em cartões, painéis e elementos flutuantes;
  - os pesos e tamanhos de fonte seguem uma escala mais harmônica;
  - inputs, dropdowns, botões e tags foram refeitos;
  - fica atrás da flag `grafana.visualDesignRefresh`, e o usuário pode voltar ao visual antigo. — [What's new: visual UI refresh (26/10/2026)](https://grafana.com/whats-new/2026-10-26-grafana-visual-ui-refresh/)
- (verificado) Tokens da refresh:
  - `theme.shape.radius.sm` (checkbox, badge), `.md` (controles de formulário) e `.lg` (cartões, painéis, menus, modais), desde a 12.3.0;
  - `theme.colors.background.page` e `theme.colors.accent` (laranja, para estados marcados, foco e indicadores ativos), desde a 13.1.0;
  - o primário vira branco no escuro, "reservado à ação principal da página";
  - usar `theme.spacing()` e as variantes de `theme.typography`. — [plugin migration guide: visual design refresh](https://grafana.com/developers/plugin-tools/migration-guides/visual-design-refresh)
- (inferido, fonte secundária fraca) Laranja da marca `#f46800`. Inter para o texto e Roboto Mono para rótulos, chips de métrica e números de ticker. A fonte é um agregador ([webdesignhot](https://www.webdesignhot.com/design.md/grafana/)) e se refere sobretudo ao site de marketing. De memória: o tema do produto usa Inter como `fontFamily` e "Roboto Mono" como `fontFamilyMonospace` desde o Grafana 8; não conferido no código nesta sessão.
- (verificado) A paleta de séries vem da "Classic palette". Os thresholds usam verde, amarelo e vermelho nominais. — [standard options](https://grafana.com/docs/grafana/latest/panels-visualizations/configure-standard-options/)

### Inferences
- A direção da refresh (cinzas profundos, cor de marca reservada a *accent* e foco, primário neutro, bordas sutis no lugar de sombras) conversa bem com a estética terminal escolhida para o Quantia: cor só para estado e seleção, nunca decorativa.
- Os três raios (sm, md, lg) e os tokens `background.page` e `accent` são um vocabulário de tokens fácil de espelhar em `:root`.

### Gaps
- Não obtive os hex oficiais da paleta clássica nem dos cinzas novos. As fontes do produto não foram confirmadas no código-fonte.

## 8. O que se transfere para a MESA e para a caixa de alertas de um hub de trading de energia

### Takeaway
O que mais rende copiar:
1. Auto grid com poucos parâmetros (colunas, largura mínima, altura).
2. Abas e linhas recolhíveis com outline.
3. Ocultar cartões sem dado.
4. Um único sistema "faixa → estado → cor" (thresholds e mappings).
5. Stat com sparkline e variação percentual.
6. Gaveta "Inspecionar" e drill-down que carrega tempo e filtros.
7. Crosshair compartilhado.
8. Estados de alerta com Pendente, Recuperando, Sem dados e Erro, mais silenciar e agrupar.
9. Playlist em quiosque para a parede.
10. `?` e `Ctrl+K` como atalhos.

### Cited Findings
- Base de cada item: Auto grid e show/hide — [create dynamic dashboard](https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/create-dynamic-dashboard/); stat — [stat](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/stat/); thresholds — [thresholds](https://grafana.com/docs/grafana/latest/panels-visualizations/configure-thresholds/); inspector — [panel inspector](https://grafana.com/docs/grafana/latest/panels-visualizations/panel-inspector/); estados — [alert rule evaluation](https://grafana.com/docs/grafana/latest/alerting/fundamentals/alert-rule-evaluation/); Alert list — [alert list](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/alert-list/); playlists — [playlists](https://grafana.com/docs/grafana/latest/dashboards/create-manage-playlists/); tooltip compartilhado — [dashboard settings](https://grafana.com/docs/grafana/latest/dashboards/build-dashboards/modify-dashboard-settings/)

### Inferences
- **MESA**:
  - grade auto (ex.: 2 a 4 colunas conforme a largura) com cartões stat (valor, sparkline e Δ% com cor invertível: para custo, subir é ruim);
  - edição pelo painel lateral do cartão selecionado;
  - "layouts salvos" com histórico;
  - cartões ocultos automaticamente quando o dado não existe no horizonte;
  - modo Parede: quiosque com rotação.
- **Caixa de alertas**:
  - lista agrupável por label (submercado, contrato, severidade);
  - filtros por estado;
  - contagem por estado em cartão-resumo na MESA;
  - ações Silenciar até… e Reconhecer;
  - marcadores de alerta sobre os gráficos do mesmo período.
- **O que não transferir**: a grade livre de 24 colunas como padrão (muito trabalho para o trader), o excesso de opções por painel (o Grafana é ferramenta de construtor, o hub é ferramenta de consumo) e as Actions que disparam APIs a partir de um cartão (risco operacional numa mesa de trading).

### Gaps
- A Grafana não publica estudos de uso com usuários de trading. As transferências acima são inferência de design.
