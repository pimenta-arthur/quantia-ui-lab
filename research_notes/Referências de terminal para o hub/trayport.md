# Trayport (Joule / Trading Gateway / Joule Direct / analytics): como a tela de negociação apresenta energia

Notas de pesquisa (dez/2026). Fontes públicas apenas. A documentação completa do Joule (Web Help, Learning Hub em vídeo, "Joule Direct User Guide") é **restrita a clientes**; o grosso do detalhe verificado vem de três PDFs públicos de terceiros e da própria Trayport:

- **[A] "Trayport Trading Screen Quickstart Guide"** (Trayport, 2013, tela do Trading Gateway/GlobalVision para petróleo) — https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf
- **[B] "Joule Set-Up / Quick Start Guide"** (Trayport, 4 páginas, distribuído pela bolsa búlgara BETP, 2021) — https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf
- **[C] "EGSI Futures trading in Trayport Joule"** (EEX, 2021) — https://www.eex.com/fileadmin/EEX/Markets/Natural_Gas/EGSI_Futures/Quick_Guide_to_EGSI_Futures_in_Joule.pdf
- Páginas do site trayport.com (produto Joule, mercado de energia elétrica, ciclo de vida, E-world 2025).

Observação sobre "Pathfinder": **não encontrei nenhum produto Trayport com esse nome**. Os produtos de análise da Trayport hoje são **Tradesignal** (gráficos/estratégias), **Data Analytics** e **Periotheus** (aparece como filtro no Learning Hub). Ver seção de redesenho.

Legenda: **Verificado** = está numa fonte citada. **Inferido** = dedução minha a partir do verificado ou de padrões do setor; não confirmado.

---

## 1. Layout: grade de preços ("marketsheet"), agrupamento de produtos, agregação de venues

### Takeaway
A unidade central do Joule é a **marketsheet**: uma grade com **produtos nas colunas (ex.: German Base, TTF) e períodos de entrega nas linhas**, agrupados por tipo de período (dia, fim de semana, semana, mês, trimestre, estação, ano), cada célula mostrando bid/ask (preço e quantidade) com profundidade expansível. A grade **agrega ("commingled") as ofertas de todos os brokers e bolsas** para o mesmo produto numa única pilha, com a venue identificada por ordem.

### Cited Findings
- "By default, products are shown across the top of the sheet and delivery periods are shown vertically on the left side." — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- Os tipos de período são blocos separados por uma **barra cinza**; "To extend or reduce the number of deliveries on screen, click and drag up or down from the grey bar between delivery types." — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- Adicionar produto: clicar no "+" ao lado do nome do produto, digitar e Enter; reordenar arrastando o cabeçalho da coluna. Criar folha: "Joule > New Marketsheet" abre em janela flutuante; adiciona-se produtos por busca e depois "select from a list of available periods". — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- Ícone de engrenagem na folha: abre edição, muda o "spread sorting mode" ou troca para "jump grid mode"; um **seletor de colunas** adiciona/remove estatísticas na grade; "Market depth is unlimited: click + or - to adjust to the depth required." — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- Configuração de períodos: engrenagem → "Configure Items" → aba "Periods" → "All Days", "weeks (WD) and weekends", "weeks". A folha padrão já mostra "Months, Quarters, Seasons and Calendar Years"; dias isolados precisam ser adicionados. — [C](https://www.eex.com/fileadmin/EEX/Markets/Natural_Gas/EGSI_Futures/Quick_Guide_to_EGSI_Futures_in_Joule.pdf)
- **Pilha agregada ("commingled stack")**: marcada com **asterisco** no título; passar o mouse sobre a barra de título mostra quais produtos/venues estão incluídos. Ao inserir ordem a partir dela, o diálogo pede o **Venue Code** (ex.: "EEX", "EEX F" para financeiro, "EEX O" para OTF). — [C](https://www.eex.com/fileadmin/EEX/Markets/Natural_Gas/EGSI_Futures/Quick_Guide_to_EGSI_Futures_in_Joule.pdf)
- Na tela antiga (Trading Gateway): vencimentos negociáveis à esquerda; botões "+" expandem a profundidade e setas duplas "extend the visible curve"; a pilha de ordens fica à direita; chevrons azuis expandem colunas extras como **Last** (último preço) e spreads. Colunas opcionais: **Clear** (câmara de compensação que seria usada), **Broker**, **QDeal** (negociação com um clique), **Qty**. — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)
- Região **"Custom Spreads"** na parte de baixo da tela, que "dynamically fills up with any implied and firm prices for non-standard spreads. For example, Q4 12 x 2013." — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)
- **Jump Grid**: modo alternativo para "manage multiple trading hubs and multiple commodities quickly and easily on one screen"; cada caixa de produto mostra o último preço negociado e "the red background indicates the activity compared to other products. Hover over the product to see the last five trades." — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- Posicionamento oficial: "For traders, the screen provides an aggregated view of prices from all brokers and exchanges"; "See aggregated prices from all connected venues on a single screen"; "over 50 brokers and exchanges, and 200 products"; "from spot to years ahead"; "Access prices not available elsewhere, including implied and spreads". — [Trayport Joule](https://trayport.com/products/joule/)
- Em energia elétrica: traders negociam "baseload, peakload and off-peak forwards, as well as futures and relevant location, time and cross-commodity spreads"; "view all orders from different order books in a single display – allowing best price execution in a single workflow." — [Trayport Power](https://trayport.com/markets/power/)
- Marketsheets prontas: "Joule > My Markets or Other User Markets" para acessar folhas pré-criadas (inclusive de outros usuários). — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf). Bolsas distribuem modelos de folha como arquivo `.jgsp` importado por "Import/Export > Import all…". — [EEX Joule Spot Set Up](https://eex.com/fileadmin/EEX/Downloads/Access/User_Guides_and_Manuals/EEX_Direct_Screen_Customers/EEX_User_Guide_Joule.pdf)
- O Joule mapeia nomenclaturas diferentes das bolsas: na MIBGAS, os diários D+1/D+2/D+3 aparecem no Joule como "DA (Day Ahead)" e dias nomeados (terça, quarta…), "Weekend" (às vezes estendido para 3 dias por feriado do Reino Unido). — [MIBGAS guide v19](https://www.mibgas.es/sites/default/files/editor-files/trayport_guide.v19.pdf)

### Inferences
- A matriz "produto × período" com blocos por granularidade (curto prazo em cima, longo prazo embaixo) é a convenção canônica; a curva forward é lida **verticalmente** dentro de cada coluna.
- A célula padrão é do tipo "BidQty | Bid | Ask | AskQty" (colunas Qty/Last/Broker/Clear opcionais); o layout exato de colunas por célula não está descrito em texto público — ver Gaps.
- O asterisco + tooltip para indicar "pilha agregada de várias fontes" é um padrão barato e eficaz para sinalizar procedência sem poluir a grade.

### Gaps
- Não há descrição textual pública da ordem exata das subcolunas por produto no Joule atual (as figuras dos PDFs não são legíveis em texto).
- Não confirmei como o Joule rotula estritamente "Q1-27", "Sum-27", "Cal-27" na tela (os PDFs mencionam "Q4 12 x 2013" e "Seasons/Calendar Years").

---

## 2. Navegação e espaços de trabalho

### Takeaway
O Joule é um aplicativo desktop Windows (.NET) de **janelas acopláveis**: marketsheets e componentes (Watchlist, Order Book, Position Monitor, Deals, gráficos) podem ficar **acoplados (docked) em workspaces com abas no topo**, **empilhados como abas** ou **flutuando** em outros monitores. Layouts são exportáveis/importáveis.

### Cited Findings
- O Joule (2011) trouxe "the ability to dock and stack market sheets, view trade history, market depth, and use chart and Watchlist windows"; mercado-making em "dedicated screens"; experiência "familiar to Trayport's Trading Gateway customers". — [Mondo Visione, lançamento do Joule](https://mondovisione.com/media-and-resources/news/trayport-launches-joule-the-faster-more-flexible-and-feature-rich-energy-trad-20111123/)
- Trecho da ajuda (via resumo de busca, não acessei o texto integral): "Workspace tabs display along the top of the screen. Floating windows are not considered part of a workspace, and are not exported"; "You can attach a floating window to other windows or docked components as a tab. Tabs display along the bottom of the window." — **não verificado diretamente**; origem provável: [Joule Direct User Guide 2.58](https://demo.betp.bg/wp-content/uploads/2020/10/Joule_Direct_User_Guide.pdf) (retornou 401 para mim).
- Para trabalho remoto/poucos monitores, a Trayport destaca "watchlists, workspaces and keyboard shortcuts" como recursos para "reduced screen real estate". — [Trayport, Energy Trading Using Joule Remotely (2020)](https://trayport.com/insights/energy-trading-using-joule-remotely/)
- Outros componentes acessados pelo menu Joule: Watchlist, Position Monitor, Order Book, Spread Maker, Import/Export, Options (Theme, Trading Colours, Sounds, Connection). — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- "Customisable UI that lets you set up your screen exactly as you want it." — [Trayport Joule](https://trayport.com/products/joule/)
- Joule Mobile: "pre-built market templates, or build your own view choosing the exact contracts you want"; o mobile antigo dizia que usuários acessam no celular as telas desenhadas no desktop. — [Trayport Joule](https://trayport.com/products/joule/); [App Store Joule](https://apps.apple.com/fr/app/joule/id605267165)

### Inferences
- O modelo mental é "workbook de planilhas de mercado" (a tela antiga chamava a área de "Workbook" e tinha "setup mode" — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)): o trader monta várias folhas temáticas (ex.: "Power DE", "Gás", "Spreads") e alterna por abas.
- Não encontrei evidência pública de "linked views" no estilo Bloomberg (selecionar contrato numa folha atualiza o gráfico em outra); o gráfico é aberto **a partir** do contrato (F4/clique direito), não por vinculação de grupo.

### Gaps
- Vinculação entre janelas (link groups/cores de vínculo) — sem fonte pública.

---

## 3. Densidade e legibilidade

### Takeaway
A legibilidade vem de **cor semântica por estado da ordem** (firme/indicativa/implícita/própria/retida), não de cor por variação de preço. Estatísticas ficam escondidas por padrão (hover/colunas opcionais), o último preço fica cinza quando não é de hoje, e eventos (sessões de liquidez) fazem a grade **piscar**.

### Cited Findings
- Tabela de cores de ordem (tela Trayport, padrão do setor): **Vermelho** = firme negociável; **Rosa** = firme não negociável (permissão, crédito ou ordem própria); **Cinza** = suas ordens retidas (withheld); **Pêssego** = indicativa; **Azul** = implícita negociável (todas as pernas negociáveis); **Marrom** = implícita indicativa; **Verde** = implícita não negociável. — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)
- Ordens próprias e da empresa: "shown with a dark purple background – they are always pink as they are untradeable to you." — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)
- No Joule, resumo de busca do guia do Joule Direct cita que "your own orders are displayed with bright green highlighting by default" — **não verificado diretamente** (PDF inacessível); pode conflitar com o roxo escuro da tela antiga [A] — provavelmente mudou entre gerações ou é configurável.
- "Trading colours can be customized. Select Joule > Options > Trading Colours." — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- "Hover your mouse pointer over the last traded price to see today's market statistics for the contract. A grey last traded price indicates the trade was not today. All statistics can be added directly to the trade grid." — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- Sessões de liquidez: "The grid for the corresponding contract flashes dark purple to indicate that a liquidity session is running" (45 s para juntar volume ao preço do último negócio). — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)
- Jump Grid usa **fundo vermelho de intensidade relativa** para indicar atividade comparada a outros produtos (mapa de calor de atividade). — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- "Activity Ticker" na parte de baixo mostra toda a atividade e negócios recentes. — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)

### Inferences
- A cor nas células de preço codifica **"posso agir nisto?"** (negociável vs. não) mais do que "subiu/caiu". Para uma mesa brasileira, a lição é separar dois canais: cor do texto/fundo = acionabilidade/origem; seta ou flash breve = variação.
- Texto cinza para dado "velho" (último negócio de dias anteriores) é um padrão simples e poderoso para curvas pouco líquidas — muito relevante para o BBCE, onde muitos vencimentos não negociam todo dia.
- Não encontrei documentação pública de flash verde/vermelho em mudança de preço no Joule; é comum em telas do tipo, mas trate como não confirmado.

### Gaps
- Tipografia (fonte, tamanho padrão) não é documentada publicamente.
- Comportamento de "tick flash" na mudança de preço: sem fonte.

---

## 4. Teclado e entrada rápida

### Takeaway
Tudo é feito **sobre a célula selecionada**: começar a digitar abre a boleta; Enter negocia a ordem de terceiros ou atualiza a própria; Delete apaga; teclas de função abrem boleta de compra/venda, profundidade, negócios e gráfico. Há clique único opcional (QDeal) com confirmação.

### Cited Findings
- Teclado (tela Trayport): **Delete** apaga ordem; **Enter** negocia ordem anônima ou atualiza a própria; **Insert** abre boleta; **\*** modificar; **+** nova ordem; **/** "join the market"; **-** apagar; **Space** investigar ordem (ver pernas de implícitas); **Alt+B** cesta de negócios (Deal Basket); **Alt+D** janela de negócio; **Ctrl+A** selecionar tudo; **Ctrl+F** firmar; **Ctrl+H** histórico da ordem; **Ctrl+W** reter; **F2** boleta de compra (bid) na célula; **F3** janela de profundidade; **F9** negócios realizados (Deals Done); **F12** boleta de venda (ask). — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)
- Joule: na ordem própria, Enter atualiza, Delete apaga, Ctrl+F firma, Ctrl+W retém, **Space abre detalhes**, **Ctrl+Page Up/Page Down sobe/desce o preço**; em ordens de terceiros, Enter negocia, Insert ou + insere nova. **F4** abre gráfico do contrato; **F1** ajuda. — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- Entrada por teclado: "Select a cell where you want to add your order and start typing. As you type, the Order Entry window displays"; Tab navega entre campos; Enter envia. Atualizar: selecionar a célula de preço ou volume e digitar o novo valor. — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)
- Negociar mais rápido: selecionar preço/quantidade → Enter → janela "Deal Confirmation" → Espaço marca "I confirm that the deal details are correct" → Enter. Com coluna **QDeal**: clicar no "green tick" ao lado do preço e confirmar. — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)
- No Joule, Enter numa ordem negociável abre "Deal Order", onde se ajusta a quantidade antes de confirmar. — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- Boleta unificada para ordens normais e automáticas: Ghost (quantidade visível 0), Iceberg (Private + quantidade total), Discretionary. Bulk Order Import: até 500 ordens coladas do Excel. Botões "Withdraw / Withdraw All" (atenção: All retira ordens de toda a empresa). — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf); [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)
- No lançamento: "Users can update and trade with a single click and update prices directly from the keyboard." — [Mondo Visione](https://mondovisione.com/media-and-resources/news/trayport-launches-joule-the-faster-more-flexible-and-feature-rich-energy-trad-20111123/)

### Inferences
- O padrão "célula selecionada = contexto" com teclas de função simétricas (F2 compra / F12 venda) é diretamente replicável num hub web (teclas de setas para navegar, Enter para detalhar, atalhos para "registrar operação" pré-preenchida com produto/vencimento da célula).
- Confirmação explícita em dois passos (checkbox + Enter) mostra que, mesmo em telas rápidas, a confirmação de negócio é obrigatória.

### Gaps
- Navegação por setas na grade e atalhos de troca de abas/workspaces do Joule atual: não documentados publicamente.

---

## 5. Detalhe sob demanda

### Takeaway
O detalhe é em camadas: **hover** (estatísticas do dia, últimos 5 negócios no Jump Grid, venues da pilha agregada) → **expansão inline** (+/- profundidade, chevrons para Last/spreads) → **janelas** (Market Depth F3, Investigate Order Espaço, histórico Ctrl+H, Deals F9, gráfico F4, Position Monitor).

### Cited Findings
- Order Book: gestão de ordens em lote em vários produtos; Deals Done/View Deals: negócios executados na plataforma. — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)
- "Investigate Order" mostra as pernas de uma ordem implícita. — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)
- Trade History com busca "inteligente" por commodity, produto, região, Trade ID, traders, contraparte. **Position Monitor**: posição líquida do dia por trader, com **VWAP comprado e vendido por contrato**. Gráficos: clicar com o direito > Chart ou F4; navegação arrastando com botão direito. — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- "8 different chart types"; "net position in real-time… calculate Volume Weighted Average Prices (VWAP)". — [Trayport Joule](https://trayport.com/products/joule/)
- Excel: copiar dados estáticos ou **ao vivo** para o Excel via add-in. — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)

### Inferences
- O Position Monitor com VWAP por contrato é o análogo mais próximo de um painel "minhas operações por vencimento" para a mesa.

### Gaps
- Layout detalhado da janela de profundidade (níveis, agregação por preço vs. por ordem): sem texto público.

---

## 6. Alertas e notificações

### Takeaway
Os alertas públicos documentados são **sonoros por categoria de negócio**, **janelas de confirmação** e **pop-ups de sessão de liquidez**; não achei documentação pública de alertas de preço configuráveis no Joule desktop.

### Cited Findings
- "You can set sounds for My Trades, My Company Trades, All Trades and Market Making Breach" (Joule > Options > Sounds). — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- Liquidity Sessions: "windows that pop-up when trades are executed"; grade pisca roxo escuro; botão "Timer" reabre a janela. — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)
- Ordem com validade "Conditional": retida automaticamente se o último preço de referência variar além de um limite. — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)
- Mobile: acompanhar "Orders and Trades… your own, your company's and all market trades"; aba "My Trades" (2025). — [Trayport Joule](https://trayport.com/products/joule/); [E-world 2025](https://trayport.com/event/back-at-e-world-trayport-showcases-the-future-of-energy-trading-in-2025/)

### Inferences
- A tríade "meus negócios / minha empresa / mercado" é uma boa taxonomia de notificações para o hub.

### Gaps
- Alertas de preço (limiares) no Joule: sem fonte pública. Mensagens de mercado (avisos de bolsa/broker): sem fonte pública.

---

## 7. Design visual

### Takeaway
O Joule oferece **temas** (há um tema escuro, usado nas capturas oficiais) e **cores de negociação customizáveis**. A paleta semântica herdada é a de estados de ordem (vermelho/rosa/cinza/pêssego/azul/marrom/verde). Fontes não são públicas.

### Cited Findings
- "Select Joule > Options > Theme to select your preferred display theme. The screens on this page show the Dark theme." — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- Cores de negociação customizáveis (Options > Trading Colours), com padrões definidos. — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- Cores padrão de estado de ordem e roxo escuro para ordens da própria empresa. — [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)

### Inferences
- Note que **vermelho = "firme, negociável"** na convenção Trayport — não "queda". Quem desenhar para traders vindos desse mundo deve evitar usar vermelho/verde só para variação sem rótulo.

### Gaps
- Valores hexadecimais e tipografia: sem fonte pública.

---

## 8. Redesenho e evolução (2011–2026); críticas

### Takeaway
Não houve um "redesenho web" do Joule de mesa: ele continua um **aplicativo desktop Windows** (migrou de .NET 4.8 para .NET 8 e segue evoluindo); o investimento recente foi em **mobile redesenhado**, **automação (autoTRADER)**, **Data Analytics / Advanced Position Monitor**, **Tradesignal** (colaboração) e **conversão de FX/unidades**. Existiu um "Joule Web App" (v3.0.0.12) com fim de vida em 31/03/2026.

### Cited Findings
- Linhagem: Trading Gateway → Joule (lançado em nov/2011), "familiar to Trayport's Trading Gateway customers". — [Mondo Visione](https://mondovisione.com/media-and-resources/news/trayport-launches-joule-the-faster-more-flexible-and-feature-rich-energy-trad-20111123/)
- Ciclo de vida: "Joule 5.5.1 will be the final version of Joule on .NET 4.8" (EOL 28/11/2025); "Joule 6.0.36 will be the final version of Joule on .NET 8" (EOL 10/11/2026); **Joule Web App 3.0.0.12 e Joule Mobile 1.5.68 com fim de vida/acesso em 31/03/2026**; Joule Direct API 2.225.0 EOL 01/07/2027. — [Trayport Lifecycle](https://trayport.com/resources/lifecycle-information/)
- Instalação via ClickOnce (`Joule.application`), requer Windows; mais antigo: Windows 7+ e .NET 4.6.1. — [EEX Joule Spot Set Up (2026)](https://eex.com/fileadmin/EEX/Downloads/Access/User_Guides_and_Manuals/EEX_Direct_Screen_Customers/EEX_User_Guide_Joule.pdf); [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- E-world 2025: novo Joule Mobile com aba "My Trades" e login simplificado; autoTRADER com "synthetic order types"; prévia do **Advanced Position Monitor** ("improved visibility into market exposure across venues"); Tradesignal com compartilhamento de workspaces por link seguro. — [Trayport E-world 2025](https://trayport.com/event/back-at-e-world-trayport-showcases-the-future-of-energy-trading-in-2025/)
- Mobile redesenhado: biometria, ordens e negócios em tempo real, templates de mercado, gráficos 1 h a 6 meses com OHLCV. Novo no desktop: "Integrated FX & Unit conversions with real-time currency swaps and side-by-side unit analysis". Escala: 9.800 licenças, 400 empresas de trading. — [Trayport Joule](https://trayport.com/products/joule/)
- Integração antiga com gráficos externos (Updata) a partir do Joule Direct. — [WatersTechnology](https://www.waterstechnology.com/inside-market-data/news/2481243/updata-trayport-tighten-charting-linkage)
- Trayport é subsidiária integral do TMX Group. — [CME Group vendor page](https://www.cmegroup.com/solutions/market-tech-and-data-services/technology-vendor-services/trayport-limited.html)

### Inferences
- O fim de vida do "Joule Web App" sem sucessor web anunciado sugere que a Trayport não priorizou uma tela de negociação completa no navegador; o desktop denso segue sendo o padrão do mercado europeu.
- A ênfase recente em posição/exposição entre venues e em conversão de unidades indica que o valor percebido migrou da grade de preços (comoditizada) para contexto: posição, VWAP, análise.

### Gaps
- **Críticas de usuários**: não consegui acessar reviews (Capterra/GetApp bloqueados por Cloudflare/403); não encontrei crítica pública substantiva em imprensa especializada. Qualquer afirmação sobre "interface datada/curva de aprendizado" seria inferência não sustentada.
- "Pathfinder": nenhum produto Trayport com esse nome encontrado.
- O que era exatamente o "Joule Web App" (somente leitura? para admin?) não está documentado publicamente.

---

## 9. Aplicabilidade ao mercado brasileiro (BBCE; SE/CO, S, NE, N)

### Takeaway
O modelo **produto × período** do Joule mapeia quase 1:1 para o BBCE: colunas = submercado (SE/CO, S, NE, N) e/ou tipo de energia (convencional, incentivada 50%/100%); linhas = blocos de período (semanal/"balanço do mês", M+1…M+n, trimestres, semestres, anos), com a curva lida verticalmente.

### Cited Findings (base Trayport para cada recomendação)
- Matriz produto × período com blocos separados e expansíveis — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- Spreads de localização/tempo como produtos de primeira classe e região de spreads não padronizados — [Trayport Power](https://trayport.com/markets/power/); [A](https://downloads.trayport.com/downloads/Oil/Doc/TrayportScreenCheatSheet.pdf)
- Último preço cinza quando não é de hoje; estatísticas por hover — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- Position Monitor com VWAP por contrato — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)
- Jump Grid com intensidade de atividade — [B](https://betp.bg/wp-content/uploads/2021/02/Quick-Start-Guide-Joule.pdf)

### Inferences (recomendações para o hub da Quantia, não verificadas no contexto BBCE)
- **Grade principal**: colunas SE/CO | S | NE | N (e opcionalmente Conv/I5/I100 como subcolunas ou folhas separadas); linhas agrupadas "Curto prazo (semanas/balanço) / Meses / Trimestres / Semestres / Anos", com divisória arrastável ou recolhível por bloco (equivalente à barra cinza do Joule).
- **Célula**: bid | ask | último, com último em tom apagado quando a data do último negócio não é hoje (e a data no hover). Em curvas pouco líquidas, mostrar também "preço de referência/curva" para não deixar buracos.
- **Spreads de submercado** (ex.: SE−NE, SE−S) como colunas derivadas, análogas aos spreads de localização do Joule; spreads de tempo (M+1 vs M+2) numa região própria.
- **Cores por estado, não só por direção**: reservar um canal para "origem/acionabilidade" (firme, indicativo, curva calculada, minha operação) e outro discreto para variação (seta ▲▼ ou flash curto). Evitar vermelho = queda sem rótulo, dado o legado Trayport.
- **Destaque de "meu/minha empresa"** com fundo próprio (equivalente ao roxo escuro/verde do Joule) para as operações da mesa na grade.
- **Teclado**: setas para navegar, Enter = detalhe do vencimento, atalhos simétricos para "registrar compra/venda" pré-preenchidos, Espaço = "investigar" (composição de um preço derivado, como as pernas de uma implícita).
- **Painel de posição** por vencimento com VWAP de compra e de venda, análogo ao Position Monitor.
- **Mapa de atividade** (Jump Grid) adaptado: grade compacta submercado × produto com intensidade de cor pelo volume negociado no dia no BBCE.
- **Notificações** em três níveis: meus negócios / mesa / mercado, com som opcional por nível.
- O que **não** se aplica diretamente: pilha de ordens multi-broker com negociação clicável (o hub é de análise/registro, não de execução no BBCE), cores de implícitas e sessões de liquidez.

### Gaps
- Não pesquisei aqui a tela do próprio BBCE para comparar nomenclaturas de produto (fora do escopo desta nota).
