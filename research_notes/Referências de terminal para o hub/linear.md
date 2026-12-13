# Linear (linear.app) como referência de interface keyboard-first para o hub de trading

Pesquisa feita em 09/12/2026, só com fontes públicas. Legenda: **[V]** = verificado em fonte primária (linear.app: docs, changelog, blog/"Now", Method); **[S]** = fonte secundária (terceiros: agregadores de atalhos, análises); **[I]** = inferência minha.

## 1. Command palette (Cmd/Ctrl+K): o que busca e executa, correspondência aproximada, comandos de contexto, itens recentes, agrupamento

### Takeaway
No Linear, o Cmd/Ctrl+K é a "porta universal": abre páginas e executa qualquer ação pelo nome (centenas de ações, de mudar propriedade de issue a trocar o tema). Os comandos aparecem agrupados por função, e os grupos são ordenados pelo contexto (a vista atual ou a seleção). A mesma paleta também abre ancorada no elemento que a chamou, como um dropdown pesquisável. A busca de conteúdo fica num atalho à parte (`/`).

### Cited Findings
- [V] "Press `Cmd + K` on Mac or `Ctrl + K` on Windows, then type the page or action you need": serve para navegar e agir sem tirar a mão do teclado. — [Linear Enablement: Navigating Linear](https://linear.app/enablement/guides/navigating-linear)
- [V] A busca é separada da paleta: `/` busca em issues, projetos e documentos do workspace inteiro, inclusive por identificador (ex.: `LIN-123`). — [Navigating Linear](https://linear.app/enablement/guides/navigating-linear)
- [V] O redesenho do command menu (dez/2019) passou a agrupar os comandos por função. Os grupos são "prioritized based on what you are focusing on, or the view you're currently in" (ex.: na vista de cycles, os comandos de cycle aparecem primeiro). Os grupos ainda se dividem por tipo de comando para facilitar a leitura rápida de listas longas, e cada comando tem ícone. O menu reúne centenas de ações, de propriedades de issue até troca de tema da interface. — [Changelog 2019-12-18: New command menu](https://linear.app/changelog/2019-12-18-new-command-menu)
- [V] Command menu contextual (out/2019): "gives you access to all actions applicable to your view or selection". Antes o menu sempre abria no centro da tela; passou a abrir junto do elemento que o acionou, "almost like a drop-down element but still retains its searchability and keyboard controllability" (ex.: atribuir responsável, definir prioridade). — [Changelog 2019-10-07: Contextual command menu](https://linear.app/changelog/2019-10-07-contextual-command-menu)
- [S] Recomendação recorrente de terceiros: se o usuário esquecer um atalho, basta abrir o Cmd+K e digitar o que quer fazer ("change status, assign, move team, everything"). — [fastshortcuts.com: Linear (jun/2026)](https://fastshortcuts.com/shortcuts/linear/)

### Inferences
- [I] O desenho tem duas camadas: uma paleta global (Cmd+K, centralizada) e paletas locais (os atalhos de uma tecla, como `S` status e `A` responsável, abrem o mesmo componente filtrado e posicionado junto do item). O usuário aprende um único componente que vale para tudo.
- [I] Separar "fazer" (Cmd+K) de "achar" (`/`) mantém a paleta curta e previsível. No hub, isso daria Ctrl+K para comandos e funções e `/` para buscar um ativo, contrato ou relatório.
- [I] O contexto define a ordem dos resultados, sem esconder os outros. É o que permite à paleta ser universal e ao mesmo tempo relevante.

### Gaps
- Não achei documentação primária sobre o algoritmo de correspondência (fuzzy ou por prefixo), o ranking nem uma seção de "recentes" no Cmd+K. A página de docs `linear.app/docs/keyboard-shortcuts` devolveu 404. Pelo uso do produto, a paleta tolera digitação parcial e mostra o atalho de cada comando à direita, mas não consegui confirmar isso em fonte pública: tratar como não verificado.

## 2. Atalhos de teclado: tecla única, sequências, descoberta, conflitos e foco

### Takeaway
Os atalhos seguem uma gramática mnemônica: **tecla única = ação sobre o item focado** (S status, P prioridade, A responsável, L label, C criar), **G + letra = ir para** (G I inbox, G M minhas issues), **O + letra = abrir entidade**, **Shift+número = valor direto** (Shift+1–4 prioridade). J/K navegam, X seleciona, Espaço dá o peek, Enter abre e Esc volta. Para descobrir os atalhos, há o `?` (ajuda pesquisável) e o Cmd+K como rede de segurança.

### Cited Findings
- [V] `G` então `I` abre a Inbox; `G` então `M` abre My Issues; `?` mostra a referência completa de atalhos. — [Navigating Linear](https://linear.app/enablement/guides/navigating-linear)
- [V] A tela de ajuda abre com `?` ou pelo menu Help & Feedback da sidebar > Keyboard shortcuts, e é **pesquisável**. Motivo declarado: os atalhos são "frequently used and loved by our power users" e permitem "control all of the common (and much of the less common) functionality"; o redesenho buscava levá-los a mais usuários. — [Changelog 2021-03-25: Keyboard shortcuts help](https://linear.app/changelog/2021-03-25-keyboard-shortcuts-help)
- [V] Atalhos da Inbox: `G I` vai para a inbox, `J/K` ou setas navegam, `U` marca lido/não lido, `Alt+U` marca tudo como lido, `H` adia (snooze/lembrete), `Backspace` apaga, `Shift+Backspace` apaga os lidos, `Shift+S` cancela a inscrição e `Cmd/Ctrl+F` faz busca rápida. — [Linear Docs: Inbox](https://linear.app/docs/inbox)
- [V] Peek: `Espaço` liga e desliga; segurar `Espaço` liga só enquanto a tecla está pressionada; com o peek ativo, `J/K` ou setas percorrem a lista e o preview acompanha. — [Linear Docs: Peek preview](https://linear.app/docs/peek) (conteúdo visto no snippet de busca; o fetch direto deu 404)
- [V] `Cmd/Ctrl+B` alterna lista/quadro. — [Linear Docs: Display options](https://linear.app/docs/display-options)
- [V] `Cmd/Ctrl`+clique abre um link em nova aba. — [Navigating Linear](https://linear.app/enablement/guides/navigating-linear)
- [S] Mapa mais completo (agregador): G E (All issues), G D (Board), G P (Projects), G T (Teams), G R (Roadmap), G C (Cycles), G V (Active cycle), G B (Backlog), G X (Archived), G S (Settings); O I/O P/O C/O F/O U/O T/O M para abrir issue, projeto, cycle, favorito, usuário, time e perfil; C cria issue, Alt+C cria a partir de template, V abre o editor em tela cheia; J/K movem, Enter abre, X seleciona, Cmd+A seleciona tudo; S status, P prioridade, Shift+1–4 urgente→baixa, Shift+0 sem prioridade; A atribuir, I atribuir a mim, L labels, Shift+D vencimento, Shift+E estimativa; Shift+C adiciona ao cycle, Shift+P ao projeto; M B/M X/M R para relações bloqueado/bloqueando/relacionado; F filtro; Esc volta/fecha. — [fastshortcuts.com: Linear](https://fastshortcuts.com/shortcuts/linear/)
- [S] O mesmo agregador afirma que os atalhos são processados em menos de 50 ms. Não há fonte primária para esse número: tratar com cautela. — [fastshortcuts.com](https://fastshortcuts.com/shortcuts/linear/)
- [V] O changelog de 12/03/2026 corrige "keyboard shortcuts on non-US layouts", o que mostra que o conflito com layouts de teclado não americanos é um problema real e mantido. Também passou a ser possível escolher se Enter sozinho ou Cmd/Ctrl+Enter envia comentário, um ajuste de conflito entre digitar e agir. — [Changelog 2026-03-12](https://linear.app/changelog/2026-03-12-ui-refresh)

### Inferences
- [I] A gramática "verbo de uma tecla + destino com prefixo" é o que faz o Linear ser rápido sem parecer terminal: não há linha de comando visível, e o teclado atua sobre o foco na lista (cursor de linha) e abre popovers ricos.
- [I] Atalhos de tecla única só funcionam se ficarem desativados quando o foco está num campo de texto. Por isso Enter/Cmd+Enter e Esc são as "fronteiras" entre editar e navegar.
- [I] Para o hub com layout ABNT2 (ç, acentos mortos `´ ~ ^`), evitar atalhos em teclas de acento e em `/` ou `?` que dependam de Shift em layouts diferentes. O próprio Linear precisou corrigir isso.
- [I] O tooltip de cada botão ou menu mostra o atalho correspondente (comportamento observado no produto, sem doc primária localizada). É um padrão de descoberta que vale copiar.

### Gaps
- Não achei documentação oficial sobre personalização ou remapeamento de atalhos. A busca sugere que não existe.
- Não achei regras oficiais de timeout entre as teclas de uma sequência (G… I) nem de indicação visual do prefixo pendente.

## 3. Layout: sidebar, vistas, abas/filtros, densidade de lista, peek, painel lateral, split view

### Takeaway
A estrutura é **sidebar (navegação) + área de conteúdo com cabeçalho de vista (abas, filtros, display options) + lista densa**. O detalhe do item aparece de três formas, sem perder a lista: **peek** (preview flutuante tipo Quick Look), **split view** (lista à esquerda, item focado à direita, usado em Inbox, Triage e buscas) e **abrir em página inteira** (Enter).

### Cited Findings
- [V] Seções da sidebar: Inbox, My Issues, Workspace (projetos, iniciativas e vistas compartilhadas), Teams (issues, cycles, projetos e filas de Triage por time) e Favorites (páginas fixadas). — [Navigating Linear](https://linear.app/enablement/guides/navigating-linear)
- [V] Views são "different perspectives on the same work without changing it". — [Linear Docs: Conceptual model](https://linear.app/docs/conceptual-model)
- [V] Display options: layouts lista/quadro (issues) e lista/timeline (projetos e iniciativas); agrupamento e subagrupamento ("swim-lane"); ordenação; **display properties** que escolhem quais atributos aparecem na linha (ID, responsável, prioridade, labels, vencimento, estimativa), separadas dos filtros, que escolhem quais itens aparecem; "show empty groups"; alternância de sub-issues. As mudanças são pessoais por padrão e "Set as default" as aplica ao workspace. — [Linear Docs: Display options](https://linear.app/docs/display-options)
- [V] O peek mostra os detalhes do item focado "at a glance from any list or board view, similar to Quicklook in macOS": descrição, responsável, status, prioridade, cycle, labels, estimativa, criação e atualização. — [Linear Docs: Peek preview](https://linear.app/docs/peek)
- [V] Split view do Triage: "The left-hand column shows the list of issues… The right-hand column opens up the focused issue, so that you can review and update it without moving to a new view and losing context". A Split Inbox segue o mesmo modelo (notificação à esquerda, issue à direita). Depois o split view passou a funcionar também em telas do tamanho de tablet. — [Newsletter do changelog do Linear: Triage split view](https://newsletter.linear.app/issues/linear-changelog-preview-new-sidebar-team-icons-triage-split-view-release-987375); [Split inbox preview](https://newsletter.linear.app/issues/linear-changelog-split-inbox-preview-new-linear-guide-workspace-level-templates-886267)
- [S] Correção registrada no changelog: filtros da vista (Cmd/Ctrl+F) eram resetados ao navegar para um item numa lista em split view. Mostra que o filtro precisa persistir enquanto se percorre o detalhe. — snippet de busca em [linear.app/changelog](https://linear.app/changelog) (entrada exata não localizada)
- [V] Na reforma de 2026, o tab bar ficou "more compact rather than spanning the full width of the screen, with rounded corners and smaller icon and text sizing"; cabeçalhos, navegação e controles foram unificados entre projetos, issues, reviews e documentos. — [Behind the latest design refresh](https://linear.app/now/behind-the-latest-design-refresh); [Changelog 2026-03-12](https://linear.app/changelog/2026-03-12-ui-refresh)

### Inferences
- [I] Há uma progressão de profundidade sem troca de tela: linha da lista → peek (Espaço, efêmero) → split/inspector (persistente) → página inteira (Enter). Isso equivale diretamente a linha da tabela → hover/peek com mini-gráfico → inspector lateral → função cheia no hub.
- [I] A separação entre "filtro" e "propriedades exibidas" ajuda numa tabela de trading com muitas colunas: o usuário escolhe colunas (display) sem mexer no conjunto de dados (filtro).

### Gaps
- Não achei documentação oficial sobre altura de linha ou modo compacto/confortável: o Linear parece não oferecer alternância de densidade (a página de display options não menciona).

## 4. Densidade vs. calma: tipografia, espaçamento, contenção de cor, redesenhos, temas

### Takeaway
O Linear é denso, mas "calmo" porque **hierarquiza o peso visual**: a navegação recua (sidebar escurecida, ícones menores, sem fundos coloridos), a estrutura é "sentida, não vista" (menos divisórias, de baixo contraste) e a cor quase não aparece (cinzas, com acento contido). Dois redesenhos marcam isso: **mar/2024** (cores em LCH, temas gerados de 3 variáveis, Inter Display nos títulos) e **mar/2026** ("A calmer interface for a product in motion": cinza mais quente, sidebar mais escura, abas compactas, ícones redesenhados).

### Cited Findings
- [V] 2024: migração de HSL para **LCH**, porque "LCH has the benefit that it's perpetually [perceptually] uniform, meaning a red and a yellow color with lightness 50 will appear roughly equally light to the human eye". — [How we redesigned the Linear UI (part II)](https://linear.app/now/how-we-redesigned-the-linear-ui)
- [V] A definição de tema caiu de **98 variáveis para 3**: base color, accent color e contrast. O contraste permite "super high-contrast themes" por acessibilidade. — [How we redesigned the Linear UI](https://linear.app/now/how-we-redesigned-the-linear-ui)
- [V] Tipografia: "Inter Display to add more expression to our headings while maintaining their readability", com Inter normal no corpo. — [How we redesigned the Linear UI](https://linear.app/now/how-we-redesigned-the-linear-ui)
- [V] Densidade: ajustes em "sidebar, tabs, headers, and panels to reduce visual noise, maintain visual alignment, and increase the hierarchy and density of navigation elements". Neutralidade: "limiting how much chrome (blue in our case) was used in the calculations applied to our color system". Texto e ícones ficaram mais escuros no claro e mais claros no escuro, para mais contraste. Projeto de cerca de 6 semanas, anunciado em mar/2024 (changelog de 20/03/2024). — [How we redesigned the Linear UI](https://linear.app/now/how-we-redesigned-the-linear-ui); [Changelog 2024-03-20: New Linear UI](https://linear.app/changelog/2024-03-20-new-linear-ui)
- [V] A parte I do redesenho de 2024 (27/03/2024) defende resets periódicos: "Design debt… has to be paid if you aim to keep your product experience excellent", com o redesenho vindo de cima (CEO). — [A design reset](https://linear.app/blog/a-design-reset)
- [V] 2026 (12/03/2026, Charlie Aufmann e Maxime Heckel): "not every element of the interface should carry equal visual weight"; os elementos de orientação e navegação "should recede". Sidebar "a few notches dimmer"; "Structure should be felt not seen" (bordas mantidas, mas com contraste suavizado e cantos arredondados, "fewer separators"); ícones menores e sem "colored team icon backgrounds"; paleta padrão saiu de um "cool, blue-ish hue" para "a warmer gray that still feels crisp, but less saturated", no claro e no escuro. Usaram um editor de temas interno e color picker na toolbar de dev. — [Behind the latest design refresh](https://linear.app/now/behind-the-latest-design-refresh)
- [V] Changelog: "Introducing a calmer, more consistent interface": cabeçalhos, navegação e controles unificados, ícones redesenhados, sidebars escurecidas. — [Changelog 2026-03-12: UI refresh](https://linear.app/changelog/2026-03-12-ui-refresh)
- [V] Temas personalizados: presets ou tema próprio, em Settings > Account > Preferences. — [Linear Docs: Custom themes](https://linear.app/docs/custom-themes) (conteúdo visto via snippet de busca; o fetch deu 404); histórico de temas em [Changelog 2020-12-04: Themes](https://linear.app/changelog/2020-12-04-themes)
- [S] A comunidade mantém mais de 70 temas compartilháveis em linear.style (ex.: Catppuccin), o que mostra que um tema cabe em poucos valores copiáveis. — [github.com/alii/linear-style](https://www.GitHub.com/alii/linear-style); [catppuccin/linear](https://github.com/catppuccin/linear)

### Inferences
- [I] A fórmula de "denso sem parecer terminal": fonte proporcional (Inter) no lugar de monoespaçada, cinzas neutros e quentes, cor reservada a estado (prioridade, status) e ao acento, divisórias quase invisíveis, chrome de navegação com peso menor que o conteúdo. No hub, os números podem usar `font-variant-numeric: tabular-nums` (Inter tem tnum) para alinhar colunas sem cair no visual de terminal monoespaçado.
- [I] O modelo de 3 variáveis (base, acento, contraste) em LCH/OKLCH é diretamente aplicável aos tokens em `:root` do padrão Mesa: gerar superfícies e textos por lightness a partir da base dá temas claro e escuro coerentes e um modo de alto contraste quase de graça.
- [I] Num hub de trading, verde e vermelho de P&L são "cor de dado", não de chrome. Seguir a contenção do Linear significa não colorir navegação, abas ou ícones, para que o vermelho e o verde dos dados se destaquem.

### Gaps
- Não achei os valores exatos (tamanhos de fonte, altura de linha, espaçamentos) publicados pelo Linear; só descrições qualitativas.

## 5. Notificações / Inbox: entrega e triagem

### Takeaway
A Inbox funciona como uma fila de triagem por teclado: abas Priority/Other, split view com o item à direita, ações de uma tecla (U lido, H adiar, Backspace apagar, Shift+S cancelar inscrição), lembretes em linguagem natural e limite de 2.000 notificações abertas. Há também uma fila de **Triage** por time para trabalho novo que ainda não foi aceito.

### Cited Findings
- [V] O usuário é inscrito automaticamente ao criar uma issue, ser atribuído ou ser mencionado. As notificações se dividem em **Priority** (precisam de atenção, aba padrão) e **Other**. — [Linear Docs: Inbox](https://linear.app/docs/inbox)
- [V] Ações na lista: apagar uma ou limpar as lidas, adiar, marcar lido/não lido, cancelar inscrição e editar propriedades da issue direto da inbox. — [Linear Docs: Inbox](https://linear.app/docs/inbox)
- [V] Busca rápida (Cmd/Ctrl+F) por título, ID, tipo de notificação, responsável, time, projeto e prioridade. Display options: mostrar adiadas, não lidas primeiro e contador do badge da aba Priority. — [Linear Docs: Inbox](https://linear.app/docs/inbox)
- [V] O snooze/lembrete aceita linguagem natural ("Jan 3 10am", "next quarter", "for 2 weeks"). O limite é de 2.000 notificações abertas; as mais antigas não são mantidas. — [Linear Docs: Inbox](https://linear.app/docs/inbox)
- [V] Filtro da inbox por autor da notificação (mar/2026). — [Changelog 2026-03-12](https://linear.app/changelog/2026-03-12-ui-refresh)
- [V] Triage: processo de revisar trabalho novo antes de agendar ou priorizar; cada time tem sua fila. — [Conceptual model](https://linear.app/docs/conceptual-model); [Navigating Linear](https://linear.app/enablement/guides/navigating-linear)

### Inferences
- [I] Para os alertas do hub (preço cruzou limite, contrato vencendo, desvio de modelo): mesma mecânica de Priority/Other, split view com o contexto do alerta (gráfico, posição) à direita, adiamento em linguagem pt-BR ("amanhã 9h", "por 2 semanas") e limite com descarte dos mais antigos.

### Gaps
- Os detalhes de entrega por desktop, mobile, e-mail e Slack não estavam na página da Inbox que consegui ler.

## 6. O que o próprio Linear escreve sobre princípios de design (Linear Method, blog)

### Takeaway
O Linear Method defende software **feito para quem constrói, com propósito definido e opinativo**: "simple first, then powerful", sem trabalho burocrático, clareza de termos, ritmo constante. Os textos de design (2024 e 2026) somam a isso a hierarquia de peso visual e a quitação periódica da dívida de design.

### Cited Findings
- [V] Princípios do Method: "Build for the creators"; "Purpose-built" ("Productivity software needs to be designed for purpose"); "Create momentum – don't sprint"; "Meaningful direction"; "Aim for clarity" ("Don't invent terms if possible"); "Say no to busy work" ("A tool should work for you, not the other way around"); "Simple first, then powerful"; "Decide and move on". — [Linear Method: Introduction](https://linear.app/method/introduction)
- [V] O Method se apresenta como recuperação de "a lost art of building true quality software". — [Linear Method](https://linear.app/method)
- [V] Princípios de interface de 2026: peso visual desigual de propósito, navegação que recua, "Structure should be felt not seen". — [Behind the latest design refresh](https://linear.app/now/behind-the-latest-design-refresh)
- [V] Dívida de design paga com resets amplos e patrocínio da liderança. — [A design reset](https://linear.app/blog/a-design-reset)

### Inferences
- [I] "Simple first, then powerful" é a justificativa para esconder a potência no teclado: a interface é legível para quem chega (cliques e menus), e quem já domina ganha velocidade com atalhos e paleta, sem que a tela mude de cara.

### Gaps
- Não localizei palestras (vídeo) da equipe de design com detalhes adicionais. Ficaram fora do escopo deste levantamento.

## 7. O que transfere para o hub de trading/analytics (funções 0–6, abas, inspector, "/" ou Ctrl+K, inbox de alertas)

### Takeaway
Quase tudo transfere: uma paleta universal com ordem por contexto, a gramática de atalhos mnemônicos com `?` pesquisável, a progressão linha → peek → inspector → página, a Inbox em split view com ações de uma tecla, e a calma visual (navegação recua, cor só no dado, tema de 3 variáveis). O ponto de atenção é o conflito com o layout ABNT2 e com campos numéricos (ordens e preços), onde as teclas únicas precisam ficar desativadas.

### Cited Findings
(base nas seções acima; aqui só a aplicação)
- [V] Paleta universal com ordem por contexto e versão ancorada no elemento: [Changelog 2019-12-18](https://linear.app/changelog/2019-12-18-new-command-menu), [Changelog 2019-10-07](https://linear.app/changelog/2019-10-07-contextual-command-menu)
- [V] Split view para triagem sem perder o contexto: [newsletter do changelog](https://newsletter.linear.app/issues/linear-changelog-preview-new-sidebar-team-icons-triage-split-view-release-987375)

### Inferences
- [I] **Ctrl+K = comandos e funções** (ir para a função 0–6, trocar aba, alternar tema, exportar), com o grupo da função atual no topo; **`/` = busca de entidades** (ativo, submercado, contrato, relatório, por código). No campo de busca, aceitar códigos digitados diretamente, como o `LIN-123` do Linear.
- [I] **Funções 0–6**: no Linear, `G`+letra navega; no hub, as teclas `0`–`6` diretas (ou `G 0`–`G 6`, para não conflitar com a digitação de números) trocam de função. Preferir `G`+número se houver tabelas em que o usuário digita valores, para evitar disparos acidentais.
- [I] **Abas**: compactas, sem ocupar a largura toda, ícone e texto pequenos (modelo de 2026). Atalho para a próxima/anterior aba e Cmd/Ctrl+clique para abrir em nova aba.
- [I] **Inspector**: Espaço = peek efêmero do ativo ou linha focada; painel lateral persistente = split view; Enter = página cheia; Esc volta um nível. J/K percorrem a lista e o inspector acompanha. Os filtros precisam persistir enquanto se navega no detalhe (o Linear teve que corrigir esse bug).
- [I] **Inbox de alertas**: abas Prioridade/Outros, split view, `U` lido, `H` adiar com linguagem natural em pt-BR, `Backspace` dispensar, `Shift+S` silenciar a regra. Badge só para Prioridade.
- [I] **Descoberta**: `?` abre a folha de atalhos pesquisável; cada tooltip e item de menu mostra o atalho; a paleta mostra o atalho ao lado de cada comando. Ver o terminal já escolhido (memória do projeto: "terminal com fita") só como inspiração de densidade, mantendo a estética calma do Linear: Inter (ou a fonte do padrão Mesa) com algarismos tabulares, no lugar de monoespaçada em tudo.
- [I] **Tema**: gerar os tokens do `:root` a partir de base, acento e contraste em OKLCH (equivalente moderno do LCH, suportado em CSS), com o escuro derivado por inversão de lightness. Isso combina com a regra do `padrao/GUIA.md` (tokens em `:root` com tema escuro).
- [I] **Riscos**: teclas únicas não podem disparar dentro de inputs de preço ou quantidade; atalhos com `/`, `?` e acentos variam no ABNT2 (o Linear corrigiu bugs de layouts não americanos em 2026); ações destrutivas ou de envio de ordem não devem ter atalho de uma tecla.

### Gaps
- Não há fonte pública do Linear sobre telas de dados numéricos (tabelas financeiras) específicas. A aplicação ao trading é toda inferência.
