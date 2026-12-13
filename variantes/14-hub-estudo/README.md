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
| `index.html` | casca: barra lateral, área da vista e as camadas flutuantes (dica, prévia, painel, paleta, ajuda, parede) |
| `hub.css` | tema de três variáveis em OKLCH (claro padrão, escuro azul-acinzentado), casca, Mesa, camadas, caixa de alertas, grade do Mercado |
| `hub.js` | núcleo: números pt-BR, dados, frescor, itens e camadas de detalhe, vínculo por cor, mira compartilhada, gráficos SVG, rotas, Mesa, caixa de alertas, paleta, ajuda, teclado, parede (API `Q.registrar`, documentada no topo) |
| `funcoes/band.js` · `risk.js` · `nen.js` · `hyd.js` · `mkt.js` · `res.js` | Bandeiras, PLD diário, Pricing, Hidrologia, Mercado, Research |

Rotas: `#mesa`, `#alertas[/id]`, `#<função>/<aba>`, `#item/<id>`. Parâmetros de teste: `?intervalo=2000` (aviso novo a
cada 2 s), `?parede=5` (giro da parede em 5 s), `?hoje=AAAA-MM-DD` (simula o dia para conferir o frescor).

## Cada padrão, de onde veio (com a recomendação do relatório)
| Padrão na 14 | Referência | Rec. |
|---|---|---|
| **Paleta de comando** em `Ctrl K` e `/`: lista agrupada (Nesta tela, Funções, Abas, Produtos e períodos, Ações), o grupo da tela atual no topo, "Melhor resultado" quando o casamento é exato, atalho de cada item à direita, recentes com a busca vazia; aceita código ou nome (`nen 2027`, `pricing compra`, `mkt ne jan`). | Linear (grupos ordenados pelo contexto, Ctrl+K), Koyfin (código ou nome na barra `/`) | 3 |
| **Ajuda `?` pesquisável** com todos os atalhos; atalho também na dica de cada botão. | Linear (ajuda pesquisável), Grafana (`?`) | 4 |
| **Teclado seguro**: nenhuma tecla única dispara com foco em campo ou célula editável (Esc sai do campo); `G` + número, `G A`, `G M`; números sozinhos só fora de campos; nada depende de AltGr nem de teclas de acento (ABNT2), e `/` e `?` têm `Ctrl K` como alternativa. | Linear (correção de layouts não americanos em 2026; `G` + letra) | 2 |
| **Mesa em auto grid**: máximo de colunas (2/3/4) com largura mínima de 230 px, altura curta/padrão/alta, mostrar/esconder/ordenar, "ocultar blocos sem dado", **layouts salvos** com nome (trocar e restaurar; o anterior fica guardado como "Anterior"), edição num painel lateral sem sair da Mesa. | Grafana (Auto grid, regra "No data", versões que restauram sem apagar, painel lateral contextual), Koyfin (templates salvos) | 8 |
| **Blocos stat**: valor, sparkline de fundo, Δ com ▲▼ e cor invertível pelo significado (bom/ruim/neutro), data do dado e estado num filete lateral; um só mapa faixa → estado → cor (Normal, Atenção, Alerta, Sem dados). | Grafana (stat panel, thresholds, cor invertida), Linear (cor só no dado) | 7 |
| **Frescor do dado**: todo número tem a data; o que não é de hoje (ou passou do prazo da rodada) fica em cinza com o dia e "há N dias"; não publicado = "—" com o motivo (ex.: "PLD de 10/12/26 não publicado: último deck de 15/10/26"). Datas reais: `gerado_em`, `publicada_em`, `rodada`, `ultimo_deck`, `atualizacao.ate`. | Trayport (último cinza quando não é de hoje), Grafana ("Sem dados" ≠ "Normal", N/A), crítica de atraso da Koyfin | 1 |
| **Caixa de alertas própria** (`G A` ou `A`), separada do detalhe: lista em split view com o contexto à direita (número, gráfico, regra, link para a função); estados Disparado, Pendente, Recuperando e Sem dados com ícone e texto; agrupar por função, submercado ou estado; `U` lida, `S` silenciar até… (1 hora, 18h, amanhã 9h, segunda 9h; a regra continua avaliando), `Enter` abre; contador na barra lateral. Regras sobre os dados reais + um aviso de exemplo do Mercado a cada 30 s. | Linear (Inbox em split view, ações de uma tecla, adiar), Grafana (estados, silences) | 5 |
| **Detalhe em camadas**: passar o mouse = dica curta; `Espaço` = prévia flutuante (setas ou J/K percorrem e ela acompanha); clique = painel lateral recolhível, fechado por padrão, com abas **Dados** (tabela + Exportar CSV) e **Origem e cálculo** (arquivo, rodada e qual conta); `Enter` no painel = página inteira do item; `Esc` volta uma camada. | Linear (peek → split → página), Grafana (inspector com Data e CSV), Trayport (hover → expansão → janela) | 6 |
| **Seleção vinculada por cor**: blocos e painéis com o ponto de cor do grupo; escolher submercado ou produto num deles propaga para todos do mesmo grupo, inclusive em outras telas (ex.: NE no PLD diário → Mercado, Research, Hidrologia e Pricing do grupo azul). **Mira compartilhada** entre gráficos do mesmo eixo de tempo na tela (PLD × desvio por bloco; curva do SE × descolamento; ENA dos quatro subsistemas; ENA × GSF). | Koyfin (grupos de cor dos widgets), Grafana (shared crosshair) | 10 |
| **Mercado como grade produto × período**: colunas SE/CO, S, NE, N (compra, venda, último), linhas em blocos (curto prazo, meses, trimestres, semestres, anos) com divisórias recolhíveis; último em cinza com o dia quando não é de hoje; `Enter` abre profundidade e negócios; `Espaço` mostra a composição dos preços derivados (∑); spreads SE − S/NE/N como colunas opcionais; estado da cotação (firme, indicativa, derivada) no fundo da célula e variação só com ▲▼ e sinal, sem verde/vermelho; mapa de atividade. | Trayport Joule (marketsheet, barra cinza, último cinza, Espaço investiga, Jump Grid, cor = "posso agir?") | 9 |
| **Modo parede** (`P`): tela cheia, sem barras, letras maiores, gira Mesa e telas marcadas (Personalizar → Modo parede; 15/30/60 s), barra discreta com a próxima troca; `Esc` sai, setas avançam. | Grafana (playlist em quiosque) | 12 |
| **Visual**: tokens gerados de três variáveis (`--base-h`, `--acento-h`, `--contraste`) em OKLCH; claro neutro com acento azul como padrão e escuro azul-acinzentado com elevação por tons; Inter com algarismos tabulares (sem mono nos dados); barra lateral um tom mais apagada que o conteúdo; divisórias quase invisíveis; cor reservada ao dado; sem caixa alta; códigos só na paleta. | Linear (3 variáveis, navegação que recua), Koyfin (claro padrão, escuro #121926, grotesca sem mono), Grafana 2026 (acento só em foco e estado) | 12 |

## Funções (dados e contas reais)
- **Pricing**: curva do SE por ano, semestre, trimestre e mês (vale o mais específico; derivado em cinza; colar do Excel;
  plana × histórica), `ContaDescolamento` real → justo e faixa por produto, NE | N, Descolamento | PLD implícito, gráfico
  mensal; **Compra e venda** com `CVC` e a política Conservador (âncora, p/α/λ); Realizado. Abre vazia, como o app.
- **PLD diário**: Hoje e mês (nível × DECOMP com faixa horária, desvio por bloco, por mês), **Simulador** com
  `ContaSimulador.resumo` e `diasMes` (mês, DECOMP, janela), Desempenho.
- **Bandeiras**: chance de cada cor M+1 a M+6, cenários seco e úmido, ENA e GSF; histórico desde 2015 e acerto.
- **Hidrologia**: ENA dos quatro subsistemas com modelo-v1 e p10–p90; Clima (Niño 3.4).
- **Mercado** e **Research**: dados fictícios.

## O que ficou fora
Relato do DECOMP das Bandeiras, perfis e mapas de calor do PLD diário, similares e El Niño da Hidrologia, cadastro do
Research, criação de alerta no número (recomendação 11, P3) e favoritos com estrela. Não registrada na galeria
(`index.html` da raiz), porque a tarefa pediu para não editar fora desta pasta.
