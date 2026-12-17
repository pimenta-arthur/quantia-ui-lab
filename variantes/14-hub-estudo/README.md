# 14 · Hub estudo

Interface nova, construída do zero, que **aplica** o estudo *Referências de terminal para o hub*
(`reports/Referências de terminal para o hub.md` e `research_notes/…/koyfin.md, trayport.md, linear.md, grafana.md`).
Não reaproveita casca, CSS nem JS das variantes anteriores: só a lógica de leitura de dados e as contas do app.

Abrir em `http://127.0.0.1:8787/variantes/14-hub-estudo/index.html` (precisa do servidor: os dados vêm por `fetch`).

## Dados
- **Reais** (publicados por decisão do Arthur), lidos por caminho relativo da variante 13, sem cópia:
  `../13-classica-hub-app/dados/<função>/` e as contas do app, sem alteração, em `../13-classica-hub-app/app/`
  (`descolamento_conta.js`, `compra_venda_conta.js`, `simulador_conta.js`).
- **Fictícios** só no Mercado e no Research (não existem no app), com o selo "dados fictícios" e geradores com semente fixa
  (o mesmo modelo da variante 13). Não entram em nenhuma conta real.

## Arquivos
| Arquivo | Papel |
|---|---|
| `index.html` | casca: barra lateral, área da vista, o inspetor e as camadas flutuantes (dica, prévia, paleta, ajuda, parede) |
| `hub.css` | tema de três variáveis em OKLCH (claro padrão, escuro azul-acinzentado), casca, Mesa de widgets, camadas, caixa de alertas, grade do Mercado |
| `hub.js` | núcleo: números pt-BR, dados, frescor, itens e camadas de detalhe, inspetor, vínculo por cor, mira compartilhada, gráficos SVG, rotas, Mesa de widgets (casca, Personalizar, layouts), caixa de alertas, paleta, ajuda, teclado, parede (API `Q.registrar`, documentada no topo) |
| `funcoes/band.js` · `risk.js` · `nen.js` · `hyd.js` · `mkt.js` · `res.js` | Bandeiras, PLD diário, Pricing, Hidrologia, Mercado, Research |

Rotas: `#mesa`, `#alertas[/id]`, `#<função>/<aba>`, `#item/<id>`. Parâmetros de teste: `?intervalo=2000` (aviso novo a
cada 2 s), `?parede=5` (giro da parede em 5 s), `?hoje=AAAA-MM-DD` (simula o dia para conferir o frescor).

## Cada padrão, de onde veio (com a recomendação do relatório)
| Padrão na 14 | Referência | Rec. |
|---|---|---|
| **Paleta de comando** em `Ctrl K` e `/`: lista agrupada (Nesta tela, Funções, Abas, Produtos e períodos, Ações), o grupo da tela atual no topo, "Melhor resultado" quando o casamento é exato, atalho de cada item à direita, recentes com a busca vazia; aceita código ou nome (`nen 2027`, `pricing compra`, `mkt ne jan`). | Linear (grupos ordenados pelo contexto, Ctrl+K), Koyfin (código ou nome na barra `/`) | 3 |
| **Ajuda `?` pesquisável** com todos os atalhos; atalho também na dica de cada botão. | Linear (ajuda pesquisável), Grafana (`?`) | 4 |
| **Teclado seguro**: nenhuma tecla única dispara com foco em campo ou célula editável (Esc sai do campo); `G` + número, `G A`, `G M`; números sozinhos só fora de campos; nada depende de AltGr nem de teclas de acento (ABNT2), e `/` e `?` têm `Ctrl K` como alternativa. | Linear (correção de layouts não americanos em 2026; `G` + letra) | 2 |
| **Mesa de widgets**: cada função vira um widget interativo numa grade de 12 colunas (8 ou 16 em Personalizar), tamanhos P 3 · M 4 · G 6 · GG 8 colunas; cabeçalho de uma linha (vínculo por cor, nome, atalho, ações curtas, “abrir ›”), corpo interativo e rodapé com o frescor e o estado num filete lateral (Normal, Atenção, Alerta, Sem dados); Personalizar num painel lateral: mostrar/esconder, ordenar, tamanho por widget, colunas, **layouts salvos** com nome (o anterior fica como “Anterior”). | Koyfin (widgets com grupo de cor, templates salvos), Grafana (grade de 12 colunas, estados, versões que restauram sem apagar) | 7, 8 |
| **Frescor do dado**: todo número tem a data; o que não é de hoje (ou passou do prazo da rodada) fica em cinza com o dia e "há N dias"; não publicado = "—" com o motivo (ex.: "PLD de 10/12/26 não publicado: último deck de 15/10/26"). Datas reais: `gerado_em`, `publicada_em`, `rodada`, `ultimo_deck`, `atualizacao.ate`. | Trayport (último cinza quando não é de hoje), Grafana ("Sem dados" ≠ "Normal", N/A), crítica de atraso da Koyfin | 1 |
| **Caixa de alertas própria** (`G A` ou `A`), separada do detalhe: lista em split view com o contexto à direita (número, gráfico, regra, link para a função); estados Disparado, Pendente, Recuperando e Sem dados com ícone e texto; agrupar por função, submercado ou estado; `U` lida, `S` silenciar até… (1 hora, 18h, amanhã 9h, segunda 9h; a regra continua avaliando), `Enter` abre; contador na barra lateral. Regras sobre os dados reais + um aviso de exemplo do Mercado a cada 30 s. | Linear (Inbox em split view, ações de uma tecla, adiar), Grafana (estados, silences) | 5 |
| **Detalhe em camadas**: passar o mouse = dica curta; `Espaço` = prévia flutuante (setas ou J/K percorrem e ela acompanha); clique = **inspetor** (sempre: troca o switch para Detalhe), com abas **Dados** (tabela + Exportar CSV) e **Origem e cálculo** (arquivo, rodada e qual conta); `Enter` no detalhe = página inteira do item; `Esc` volta uma camada. Ver a seção “Inspetor”. | Linear (peek → split → página), Grafana (inspector com Data e CSV), Trayport (hover → expansão → janela), terminal 08 (inspetor fixo) | 6 |
| **Seleção vinculada por cor**: widgets e painéis com o ponto de cor do grupo; escolher submercado ou produto num deles propaga para todos do mesmo grupo, inclusive em outras telas (ex.: NE no PLD diário → Mercado, Research, Hidrologia e Pricing do grupo azul). **Mira compartilhada** entre gráficos do mesmo eixo de tempo na tela (PLD × desvio por bloco; curva do SE × descolamento; ENA dos quatro subsistemas; ENA × GSF). | Koyfin (grupos de cor dos widgets), Grafana (shared crosshair) | 10 |
| **Mercado como grade produto × período**: colunas SE/CO, S, NE, N (compra, venda, último), linhas em blocos (curto prazo, meses, trimestres, semestres, anos) com divisórias recolhíveis; último em cinza com o dia quando não é de hoje; `Enter` abre profundidade e negócios; `Espaço` mostra a composição dos preços derivados (∑); spreads SE − S/NE/N como colunas opcionais; estado da cotação (firme, indicativa, derivada) no fundo da célula e variação só com ▲▼ e sinal, sem verde/vermelho; mapa de atividade. | Trayport Joule (marketsheet, barra cinza, último cinza, Espaço investiga, Jump Grid, cor = "posso agir?") | 9 |
| **Modo parede** (`P`): tela cheia, sem barras, letras maiores, gira Mesa e telas marcadas (Personalizar → Modo parede; 15/30/60 s), barra discreta com a próxima troca; `Esc` sai, setas avançam. | Grafana (playlist em quiosque) | 12 |
| **Visual**: tokens gerados de três variáveis (`--base-h`, `--acento-h`, `--contraste`) em OKLCH; claro neutro com acento azul como padrão e escuro azul-acinzentado com elevação por tons; Inter com algarismos tabulares (sem mono nos dados); barra lateral um tom mais apagada que o conteúdo; divisórias quase invisíveis; cor reservada ao dado; sem caixa alta; códigos só na paleta. | Linear (3 variáveis, navegação que recua), Koyfin (claro padrão, escuro #121926, grotesca sem mono), Grafana 2026 (acento só em foco e estado) | 12 |

## Inspetor: detalhe e alertas sem sair da Mesa
Decisão do Arthur: o painel de detalhe, que abria e fechava a cada clique, virou o **inspetor** (como no terminal 08).
É uma coluna fixa à direita (380 px; 340 px entre 901 e 1100 px), ligada e desligada com `I` ou pelo botão
“Inspetor” no topo (no celular, o ícone ao lado da busca). Ligado, a página se reorganiza: a grade da Mesa cai de 12 para
2 colunas e se preenche sem buracos (Bandeiras ao lado do PLD diário); desligado, a página usa a largura toda. No celular
(≤ 900 px) é uma **folha que sobe de baixo** (64% da altura), começa recolhida e a página ganha folga embaixo para rolar.
No modo parede o inspetor fica oculto. Estado em `localStorage` (`quantia-14.inspetor`): ligado (computador e celular
separados), exibição, modo por página e a altura do divisor.

**Switch com regra (padrão).** No topo do inspetor, `Alertas · Detalhe` (`Shift I` alterna), lembrado **por página**:
a Mesa começa em Alertas (acompanhar) e as páginas de função em Detalhe (investigar); a caixa de alertas e a página de um
item também começam em Detalhe.

| Modo | O que mostra | Clique num número |
|---|---|---|
| **Alertas** (acompanhar) | A lista ao vivo da caixa de alertas (estado com ícone, hora, função, texto), com o contador de não lidos no switch; os novos chegam no topo com um destaque breve. Na lista: `U` marca lido, `S` silencia (`1` 1 hora · `2` até amanhã · `3` escolher: as quatro opções da caixa e data e hora livres), `Enter` ou clique abre o **contexto** (número, mini gráfico, regra, “Abrir na função ›”) dentro do inspetor, com “← voltar aos alertas” (`Esc`). “abrir a caixa ›” leva à triagem completa, que continua existindo. Fora da lista, `U` e `S` agem no alerta em destaque (o mais novo, até o trader escolher outro). | Troca o switch para **Detalhe** e mostra o item no inspetor. Para voltar aos alertas, um clique em “Alertas” no switch. (A prévia flutuante no clique e o modo dividido foram testados e saíram por decisão do Arthur.) |
| **Detalhe** (investigar) | O detalhe rico de antes: Dados · Origem e cálculo, CSV, `Enter` = página inteira. Quando chega um alerta, aparece uma **faixa** de uma linha no rodapé (“▲ 14:30 SE/CO 1T27: +2,7% no dia · 3 novos”); clicada, troca para Alertas. | Preenche o inspetor. |

Com o inspetor desligado, clicar num número abre a prévia completa (com “Fixar no inspetor”, que o liga); no celular,
em Detalhe, o clique abre a folha. Os avisos de alerta novo no canto só aparecem com o inspetor desligado (ligado, o aviso
é a própria lista ou a faixa).

**Dividido:** testado como opção e removido; o switch ficou como a única exibição.

Teclado seguro: `I`, `Shift I`, `U` e `S` não disparam dentro de campos (nem os números do menu de silêncio enquanto se
digita a data). O contador de alertas da barra lateral continua.

## Mesa: a tela principal do trader
A Mesa não é uma vitrine de números: cada função tem **um widget** para agir sem sair dela; o detalhe completo fica
na página da função (“abrir ›”). Clique em qualquer número = o mesmo detalhe em camadas das páginas (dica, `Espaço`,
inspetor ou prévia, `Enter` = página). Layout padrão em 1600 × 950 (rola pouco): Pricing (GG) e Bandeiras (M); Mercado (G),
PLD diário (P) e Hidrologia (P); Research (G). Os alertas ficam no inspetor.

| Widget | O que permite fazer |
|---|---|
| **Pricing · curva do SE → descolamento** | Anos nas linhas (horizonte do deck: nov–dez/26 a 2030), colunas SE Ano · 1S · 2S · T1–T4 como campos; ▸ em cada ano abre os 12 meses (derivados em cinza, fora do horizonte desligados). Na mesma linha: NE justo, N justo e compra · venda (política vigente, NE ou N pelo vínculo) com ▲▼ contra o valor anterior. Mesmas regras da página: vale o nível mais específico, colar do Excel (linhas = anos, colunas = produtos), `Enter` desce para o mesmo produto do ano seguinte (`Shift Enter` sobe), `Tab` ao lado, `Esc` desfaz, “Preencher todos os anos”, “Limpar”, sazonalidade plana ou histórica. A **mesma curva** (memória e `localStorage`) e as mesmas contas (`ContaDescolamento`, `CVC`): digitar na Mesa muda a página do Pricing e vice-versa (também entre abas do navegador). Começa vazia, com a grade pronta para digitar. |
| **Bandeiras · 6 meses** | Barras empilhadas da chance de cada cor por mês, com a sigla escrita (Vd, Am, V1, V2); Esperado · Seco · Úmido; o último mês oficial marcado (◆) e os meses que já passaram em cinza; clique num mês abre o detalhe do mês. |
| **Mercado · produto × submercado** | M+1, M+2, M+3, T+1 e Cal+1 × SE/CO, S, NE, N; último (cinza com o dia quando não é de hoje, ≈ derivado) ou compra · venda do livro; ao vivo; clique abre o produto; selo “dados fictícios”. |
| **PLD diário** | O último dia real × DECOMP por submercado (com o desvio), 14 dias do submercado escolhido (clique num dia abre o hora a hora) e o campo DECOMP do simulador → PLD previsto do mês pela conta real (`ContaSimulador`), com o mesmo estado da aba Simulador. Substitui os quatro cartões antigos. |
| **Hidrologia · ENA** | % da MLT por subsistema × meses numa faixa de calor (abaixo da MLT quente, acima azul; mais meses quando o widget é maior); clique abre o mês. |
| **Research · esperado × mercado** | Esperado do research por mês, a linha do mercado como campos (em cinza, o preço da grade do Mercado; digitado fica guardado) e a diferença recalculada, com “fora da faixa” quando sai do inferior–superior; selo “dados fictícios”. |

Saiu da Mesa: os 12 cartões “stat” (número + sparkline), a altura dos blocos e “ocultar blocos sem dado”. Continuam:
vínculo por cor, paleta `Ctrl K`, caixa de alertas, modo parede (que gira a nova Mesa) e o teclado seguro: nenhum
atalho de uma tecla (0–6, G, A, T, P, E) dispara dentro dos campos dos widgets. Layouts salvos no formato antigo
(blocos) voltam ao padrão novo sem erro e mantêm o nome, com a nota “formato antigo”. O widget **Alertas** saiu da Mesa e
do Personalizar (o inspetor cumpre o papel): layouts salvos que o tenham perdem só esse widget, sem erro, e, se ele estava
visível, um aviso diz que os alertas estão no inspetor (tecla `I`).

## Funções (dados e contas reais)
- **Pricing** (paridade com o app, 15/12/26; ver `MAPA-APP.md` › 2). A aba Descolamento **saiu** (a mesa só usa compra e
  venda; `#nen/descolamento` leva à Compra e venda). Abas: **Compra e venda** (principal: 1 curva do SE compacta, a mesma
  grade do widget da Mesa → política numa linha, “Política: Conservador · âncora ligada ▾”, que abre um popover pequeno com
  âncora, p, α, λ e Voltar ao Conservador, e “ⓘ Leia antes de usar” → 2 cotação por produto alinhada à curva, compra em
  cima e venda embaixo, com NE | N, Descolamento | PLD implícito, Fechar o ano, Mostrar justo e Conferir o ano → 3 mês a
  mês, curva do SE e descolamento, clique no mês → detalhe → Resumo por produto e Backtest recolhidos), **Realizado e
  deck**, **Física e desempenho** e **Metodologia**. O detalhe de cada produto (inspetor) tem as seções **Mês a mês**
  (justo, faixa e trava por mês). O choque no SE foi retirado por decisão do Arthur (não será mais usado).
  Uma curva do SE só; Swap fora, como no app. Abre vazia, como o app.
  **Visão Compacta | Completa** (16/12/26, proposta para o Arthur reavaliar; chave na linha das abas, à direita, guardada em
  `quantia-14.nen.visao`). Compacta = o descrito acima. **Completa** = o benefício do terminal 08 (NEN-1 + NEN-2): UMA
  tabela (um colgroup, `table-layout: fixed`) com Ano | 1S 2S | T1–T4 | jan–dez de **todos os anos com os meses abertos**,
  a curva do SE em cima (mesmas regras de edição; colar uma linha a partir do Ano segue pelos semestres, trimestres e
  meses) e, depois de uma faixa “Cotação · NE” com NE | N, Descolamento | PLD, Fechar o ano e Mostrar justo, a cotação
  (compra em cima, venda embaixo; clique → inspetor). Densidade de terminal só nessa grade (linhas de 26 px na curva e
  31 px na cotação, 11,5 px tabular, separadores entre os grupos). Abaixo: política numa linha, mês a mês só do
  descolamento (mais baixo; a curva já está na grade) e os recolhidos. A barra lateral recolhe para os ícones enquanto a
  Completa está na tela e volta ao sair. Medido em 1600×950 com o SE em 250: colunas de 72 px (inspetor fechado) e 52 px
  (aberto), nenhuma célula cortada, curva + cotação terminam em 531/560 px e a página inteira cabe na dobra (sobram 32/3
  px); filtros com deslocamento 0. Abaixo de ~1490 px com o inspetor aberto, a grade rola na horizontal dentro de si (o
  rótulo fica fixo; 126 px em 1366). No celular (≤ 900 px) vale sempre a Compacta e a chave some.
  **Ênfase e leitura (16/12/26, aprovado pelo Arthur; versão anterior na tag `v14-antes-enfase`)**:
  - *Ordem* (as duas visões): curva → política → cotação → **Resumo por produto aberto** → **Mês a mês recolhido** (uma
    linha; o gráfico é desenhado ao abrir) → Backtest recolhido. Na Completa, curva e cotação seguem na mesma tabela e a
    política vem logo depois dela.
  - *Campos* (tokens comuns, valem na aplicação toda): `--campo`, `--campo-borda`, `--campo-dig`, `--campo-der`, `--foco`,
    `--foco-anel`. No escuro o campo é mais escuro que o painel (0,115 contra 0,19) e o número digitado sai branco e em
    negrito; o derivado é cinza, sem itálico e sem casa decimal (as contas usam o valor exato). No claro, campo branco com borda firme sobre a grade tingida. Foco com anel de 3 px.
  - *Escuro mais profundo*, perto do preto do terminal: `--bg` 0,16 · `--lat` 0,14 · `--surface` 0,19 · `--surface-2`
    0,215 · `--sunken` 0,145 · `--line` 0,31 · `--line-soft` 0,25 (OKLCH, matiz 262, croma 0,008–0,016).
  - *Grupos de colunas* (componentes comuns `cab2`, `GCOL`, classes `ga gs gt gm` e `gi`): cabeçalho em dois níveis (Ano |
    Semestres | Trimestres | Meses em cima), faixa alternada `--faixa-g` em Ano e Trimestres, separador `--sep-g` no início de
    cada grupo. `--orienta` (o papel do âmbar do terminal) só em cabeçalhos de grupo, rótulos de linha e no produto
    selecionado (`.item-ativo`). Na cotação, produto informado na curva em destaque e derivado mais apagado.
  - *Meses alinhados* (Compacta e widget): ▸ abre uma linha em que cada trimestre vira 3 mini colunas com os seus meses
    (rótulo em cima, valor embaixo, à direita); a cotação abre do mesmo jeito, por submercado. Ano, 1S e 2S mais estreitos
    (7%) para os meses caberem sem corte em 1470.
  - *NE e N juntos*: seletor NE · N · **Ambos** (padrão) na cotação das duas visões; duas linhas por ano com a marca de cor do
    submercado (`--sub-ne`, `--sub-n`) e um separador entre anos; o Conferir o ano segue. O widget da Mesa continua NE/N.
  - Conferência: over 0, nan 0, sem erros em 1470, 1600 e 390, claro e escuro (Pricing nas duas visões, Mesa e as outras
    funções); deslocamento 0 ao trocar NE/N/Ambos, Descolamento/PLD, Fechar o ano, Mostrar justo e ao abrir ▸ (o que está acima).
- **PLD diário**: Hoje e mês (nível × DECOMP com faixa horária, desvio por bloco, por mês), **Simulador** com
  `ContaSimulador.resumo` e `diasMes` (mês, DECOMP, janela), Desempenho.
- **Bandeiras**: chance de cada cor M+1 a M+6, cenários seco e úmido, ENA e GSF; histórico desde 2015 e acerto.
- **Hidrologia**: ENA dos quatro subsistemas com modelo-v1 e p10–p90; Clima (Niño 3.4).
- **Mercado** e **Research**: dados fictícios.

## Fluidez (15/12/26)
Diagnóstico aprovado pelo Arthur: colunas que mudavam de largura ao filtrar, painéis redesenhados inteiros, dicas secas
que piscavam, quase sem transição, áreas que mudavam de altura. O que mudou:
- **Tabelas estáveis** (`Q.estabilizar` no `hub.js`): toda tabela de dados do `#vista` ganha um `colgroup` em px e
  `table-layout: fixed`, medidos na primeira vez (largura do conteúdo + folga para sinal, ▲▼ e um dígito) e guardados pela
  posição na tela; ao redesenhar, a tabela volta com as mesmas larguras (só cresce se o conteúdo novo não couber). Números
  em `tabular-nums`; no Realizado, um lugar fixo para ◆ e ▲▼ em toda célula. Curva e cotação do Pricing usam o mesmo
  colgroup (colunas alinhadas). Remede quando a fonte Inter termina de carregar.
- **Atualizar no lugar**: Compra e venda, Mercado (grade e negócios) trocam só o `tbody`, os números e o gráfico; os
  controles só mudam o `aria-pressed`. `Q.grafico` guarda a altura enquanto refaz o SVG.
- **Altura reservada**: gráfico mês a mês do Pricing e gráfico do Mercado têm a altura final com ou sem dados.
- **Dicas**: fade de 100 ms; depois que uma apareceu, o modo fica “aquecido” por 400 ms e passar para o vizinho troca o
  conteúdo e desliza, sem fechar; mantém o lado (acima do item, abaixo só sem espaço); nunca cobre o valor; some ao rolar.
- **Transições** de 120–140 ms em abas, segmentados, botões, recolhidos, popover e inspetor (só cor e opacidade, nada de
  animar a grade); `prefers-reduced-motion` desliga tudo. Estados de hover, foco e pressionado iguais em botões,
  células clicáveis e abas.
- **Conferência objetiva** (script no scratchpad, baseado em `ferramentas/verificar.mjs`): aciona cada filtro, segmentado,
  seletor, chave, ▸ e recolhido de cada rota e mede posição e largura de painéis e tabelas acima e de cada coluna. Antes:
  até 152 px (Mostrar justo), 148 (âncora), 139 (Fundamentos por semestre), 137 (Mercado, rolagem), 128 (Negócios);
  depois: 0 px em todas as rotas, em 1600 e 390.

## O que ficou fora
Swap do Pricing (oculto no app), Relato do DECOMP das Bandeiras, perfis e mapas de calor do PLD diário, similares e El Niño da Hidrologia, cadastro do
Research, criação de alerta no número (recomendação 11, P3) e favoritos com estrela. Não registrada na galeria
(`index.html` da raiz), porque a tarefa pediu para não editar fora desta pasta.
