# Auditoria do detalhe dos itens · variante 14 contra a 08 (terminal)

Referência principal: o inspetor da **variante 08** (`08-mesa-terminal`, funções `descritivo`, `justoDetalhe`,
`mesDetalhe`, `histDetalhe`, `periodoCasos`, detalhe de dia, mês, produto e versão). A 13 (mesmas contas e dados
reais que a 14 usa) e o app serviram de apoio para portar as contas. A 08 usa dados fictícios, então os números
diferem: aqui se compara **o que o detalhe mostra e como mostra**.

Método: navegador headless (CDP), mesmo item clicado nas duas variantes, painel capturado em PNG e texto
(script `capturar.mjs` no scratchpad da sessão). Inventário: 14 rotas da 14 e 29 telas da 08.

## O que mudou na casca (vale para todos os itens)

O item ganhou quatro campos novos, desenhados igual no painel, na página inteira (Enter) e, resumidos, na prévia (Espaço):

- `chaves`: a linha de números-chave (o "trio" Compra · Justo · Venda da 08, generalizado), com destaque no número pedido;
- `secoes`: blocos na ordem do detalhe, cada um com título, tabela (linha de total, destaque, colunas em cinza,
  subtexto na célula, casas por coluna), gráfico e nota;
- `Q.regua`: a régua dos anos climáticos com as marcas C, J e V (o `nen-regua` da 08);
- CSV: exporta a tabela principal **e** todas as tabelas das seções.

Correções de exibição: anos e horas saíam como "2.021,00" e "720,00" (a tabela formatava tudo com duas casas);
agora há casas por coluna e células de texto. A página inteira passou a ter o mesmo corpo do painel.

## Itens auditados

Legenda: **R** = resolvido (equivalente ou superior à 08), **P** = parcial.

### Pricing (nen)

| Item | O que a 14 mostrava | O que a 08 mostra | Lacuna | Correção feita | |
|---|---|---|---|---|---|
| Compra (célula "NE compra" da cotação) | faixa "−9,1 a −0,1", uma frase e uma tabela "venda mês a mês" com números mal formatados; mesmo detalhe para compra e venda | trio Compra/Justo/Venda com o lado em destaque; frase "sozinho · fechando o ano · pelos trimestres"; régua dos anos com C/J/V; anos climáticos com SE e descolamento realizados do mesmo produto e marcas mais/menos; tabela de critério (quantil × cauda); venda mês a mês com ano e % da folga; notas de α e da limitação | quase todo o descritivo | `itemCotacao(p, sub, "compra")`: números-chave (compra, justo, venda com PLD implícito, largura, SE), leitura do lado, régua, anos climáticos com o realizado, critério com o vencedor em negrito, venda mês a mês, contribuição para o ano, notas; "Origem e cálculo" com a conta passo a passo e os números do produto | R |
| Venda (célula "NE venda") | igual à compra (mesmo conteúdo, id diferente) | descritivo com o lado venda em destaque | o lado não mudava nada | `itemCotacao(p, sub, "venda")`: destaque, leitura da âncora (meses ancorados, venda sem âncora) | R |
| Justo (célula "NE justo" da cotação) | não clicável | — (a 08 abre o justo na DES) | sem detalhe | abre o detalhe do produto (anos climáticos NE e N, realizado) | R |
| Descolamento de um produto (grade ano × sem × tri) | valor, frase, barras por ano e tabela "Ano · Descolamento · Meses (2,00)" | `justoDetalhe`: SE, NE e N justos com faixa, PLD implícito, trava; por ano climático NE e N com marcas; o mesmo produto realizado | N ao lado do NE, marcas, PLD, realizado | `itemProduto`: números-chave, régua com J, tabela por ano NE e N com marcas, o mesmo produto realizado com % da folga, conta passo a passo e insumos | R |
| Descolamento de um mês (clique no gráfico mês a mês) | igual ao de produto | `mesDetalhe`: SE, NE, N; mecanismo do semestre, trava e k; cenários com trava e k; fundamentos do deck × realizado; realizado do mês | cenários com trava e k, fundamentos, mecanismo | mesmo item, modo mês: cenários (NE, N, trava, k), fundamentos do deck × realizado (10 linhas), mecanismo do semestre, realizado do mês | R |
| Resposta: justo do ano, o outro submercado | igual ao produto | idem | idem | idem | R |
| Horas travadas no NE | uma frase | trava nos números-chave da DES | sem semestres nem meses | `itemTrava`: período e semestres, barras por mês, tabela com trava, k, NE e N | R |
| Âncora no realizado (novo) | não existia | linha de decisão da 08 COT | ausente | resposta no topo da aba: "9 de 12 meses ancorados; a venda sobe de −14,4 para −8,7", abrindo o descritivo da venda | R |
| Backtest por período (novo) | não existia | NEN-5: períodos, perda da compra e da venda, casos por deck | ausente | cartão "Como essa cotação se saiu no passado" (NE ou N, trimestres ou semestres); período → `itemBt` com a cotação de cada deck, gráfico da faixa contra o realizado e o lado que perdeu em vermelho; total → `itemBtTotal` | R |
| Realizado de um período (aba Realizado) | frase com SE, NE, N e cobertura | `histDetalhe`: SE, NE, N; tabela contra a média do período (física do DESSEM, % da folga, trava, k) com Δ e posição | a comparação inteira | `itemReal`: números-chave, tabela com valor, média, Δ e posição, nota; grade mês a mês nova com ◆ no ano de referência da âncora | R |
| Bloco da Mesa "Descolamento justo" e "Compra e venda" | detalhe pobre | — | — | herdam os itens acima | R |

Fica de fora (telas que a 14 não tem): "Conferir o ano" (a 14 mostra a contribuição para o ano dentro do descritivo),
choque na curva, Física, Desempenho do modelo e rodadas da 08.

### PLD diário (risk)

| Item | O que a 14 mostrava | O que a 08 mostra | Lacuna | Correção feita | |
|---|---|---|---|---|---|
| Dia (clique no gráfico de 60 dias ou de blocos) | uma frase e a tabela de 4 blocos | tipo de dia, DESSEM, DECOMP, desvio, vale no piso, mín. e máx., piso, revisão (RV e semana, "em curso"), desvio por bloco, gráfico hora a hora com vale, ponta, demais e hora mais cara | hora a hora, revisão, médias por bloco | `itemDia`: números-chave, leitura com a semana operativa, barras hora a hora coloridas por bloco com DECOMP e piso, tabela por bloco (PLD médio e contribuição) com a hora mais cara, tabela hora a hora 24 h com vale/ponta, conta e insumos (lê `dias_perfil.json`) | R |
| PLD do último dia (resposta e bloco da Mesa) | frase e últimos 30 dias | detalhe do dia | hora a hora | o detalhe do dia + gráfico e tabela dos últimos 30 dias | R |
| Desvio de um mês (tabela "Desvio por mês") | DESSEM − DECOMP e 4 linhas de blocos | `detBlocos`: DESSEM, DECOMP, desvio, vale, ponta, demais | — (a 14 já tinha o essencial) | `itemMes`: números-chave, dia mais afastado, gráfico diário por bloco, tabela com os dias do mês, conta passo a passo | R (superior) |
| Desvio do mês em curso (resposta e bloco) | frase e 12 meses | idem | — | mês em curso com os dias + 12 meses com gráfico | R |
| Simulador · PLD previsto | frase e dias do mês | resumo para a mesa (direção com histórico, faixa, de onde vem, estresse, quando muda) e "Dias de dezembro": contagem de dias, média = previsto ✓, estresse | resumo da mesa, conferência da média, alertas da conta | `itemSim`: números-chave (direção, faixa, estresse, ponta de 12 meses, RV0), leitura com os pesos de cada grupo de horas e os alertas (DECOMP no piso, ponta longe da média), gráfico dos dias, resumo para a mesa, premissas por tipo de dia, dias do mês com total "média = previsto ✓", conta passo a passo e insumos | R |
| Faixa, estresse e direção (outros cartões do simulador) | mesmo item | — | — | herdam o simulador completo | R |
| Desempenho por antecedência | frase | M+1: erro, só o DECOMP, viés, direção; meses da direção | meses do horizonte | `itemDesemp`: números-chave, gráfico oficial × previsto × DECOMP, tabela mês a mês com erros grandes em vermelho | R |
| DECOMP vigente, PLD de hoje | frase | — | — | sem mudança (são informativos) | R |

### Bandeiras (band)

| Item | O que a 14 mostrava | O que a 08 mostra | Lacuna | Correção feita | |
|---|---|---|---|---|---|
| Mês projetado (resposta, cabeçalho da grade, bloco da Mesa) | chance em frase e cenários | chance, cenário esperado, "sobe para Amarela se…", ENA do mês, GH/GF e falta para o GSF verde, adicional, rodadas para o mês, mesmo mês do ano anterior | virada de cor, composição do GSF, rodadas, ano anterior | `itemMes`: chance de cada cor nos números-chave, virada de cor (`viraCor` da 13), ano anterior, barra de chance e ENA por cenário contra a MLT, cenários com ENA % MLT, composição do GSF (GH_band, GF_band), rodadas para o mês com a atual em destaque, conta do X | R |
| Bandeira oficial de um mês (histórico, novo) | só dica no quadrado | cor, GSF, PLD gatilho, X, adicional, fonte | sem detalhe | `itemOficial` em cada quadrado do histórico | R |
| Acerto do modelo | frase e tabela | acerto em M+h contra ano anterior, repetir e teto, ganho | ganho e gráfico | números-chave com o ganho sobre repetir e gráfico por horizonte | R |
| Séries do NEWAVE de um cenário (08 BAND-2) | — | X de cada uma das 15 séries | a 14 não tem a tela de cenários | fora do escopo (tela que a 14 não tem) | — |

### Hidrologia (hyd)

| Item | O que a 14 mostrava | O que a 08 mostra | Lacuna | Correção feita | |
|---|---|---|---|---|---|
| ENA do mês em curso por subsistema (resposta, bloco) | frase e tabela da previsão | MLT, média % e MWmed, p10·p50·p90, anomalia, rodada, anos similares (cada ano), todos os subsistemas no mês | MWmed, similares, todos os subsistemas, rodada | `itemMesHyd`: números-chave (média e MWmed, percentis, anomalia, MLT, realizado, similares), leitura com a rodada mensal, cada ano similar com MWmed, todos os subsistemas (SE, SE-sul, SE-resto, S, NE, N), mês a mês com MLT, realizado, modelo, faixa e similares | R |
| Mês de um subsistema (célula da tabela e clique no gráfico, novos) | a linha inteira abria o mês em curso | detalhe do mês | sem detalhe por mês | cada célula e cada ponto do gráfico abrem o mês | R |
| Niño 3.4 | frase e tabela | — | — | sem mudança | R |

### Mercado (mkt, fictício)

| Item | O que a 14 mostrava | O que a 08 mostra | Lacuna | Correção feita | |
|---|---|---|---|---|---|
| Célula de produto (compra, venda, último; fita de negócios; bloco da Mesa) | frase, fechamentos e negócios | produto, entrega, último, fech. anterior, variação, faixa do dia, médio ponderado, negócios hoje e em 20 dias, candles de 20 dias, por submercado | quase tudo | `itemCel`: números-chave (8), candles (mín.–máx. e fechamento), produto e entrega, por submercado com spread e livro, profundidade, composição pela curva quando derivado, velas por dia, últimos negócios | R |
| Spread entre submercados | pernas e fonte | — | — | sem mudança | R |

### Research (res, fictício)

| Item | O que a 14 mostrava | O que a 08 mostra | Lacuna | Correção feita | |
|---|---|---|---|---|---|
| Esperado ou cenário de um mês (resposta, tabela, bloco) | faixa em frase; sup., inf. e sensibilidades com uma frase só | cenários com Δ contra a anterior e − esperado; esperado nos 4 submercados; premissas | quase tudo | `itemEsp(sub, i, cenário)`: números-chave, esperado por versão, cenários do mês com Δ e − esperado, quatro submercados, premissas | R |
| Versão | nota | data, autor, anterior, esperado por mês × submercado com Δ, cenários e premissas | tabela e premissas | `itemVer` | R |

### Mesa

Os blocos da Mesa usam os mesmos itens das funções (Pricing, PLD, Bandeiras, Hidrologia, Mercado, Research): o
detalhe aberto da Mesa é o mesmo da função. Conferido com o bloco "Compra e venda" (`14-mesa-cot`).

## Capturas (antes e depois)

Pasta: `/private/tmp/claude-501/-Users-arthur-projects-quantia-ui-lab/5b6aa0a1-55f9-4774-9a92-b901f1217ab4/scratchpad/cap/`
(`antes/` = 14 antes da correção, `depois/` = 14 depois, `ref08/` = inspetor da 08; cada PNG tem um `.txt` com o
texto do painel). Curva do SE da 14 em R$ 250 em todos os anos; a 08 usa a curva de exemplo (R$ 220).

| Item | 14 antes | 14 depois | Referência 08 |
|---|---|---|---|
| Pricing · NE compra | `antes/14-nen-compra.png` | `depois/14-nen-compra.png` | `ref08/08-NEN-1-BUTTON-nenval.png` (venda; mesma função `descritivo`) |
| Pricing · NE venda | `antes/14-nen-venda.png` | `depois/14-nen-venda.png` | `ref08/08-NEN-1-BUTTON-nenval.png` |
| Pricing · descolamento de um mês | `antes/14-nen-mes.png` | `depois/14-nen-mes.png` | `ref08/08-NEN-2-TR-.png` (justo) e `mesDetalhe` |
| Pricing · produto, justo, trava, backtest, realizado | `antes/14-nen-prod.png`, `antes/14-nen-real.png` | `depois/14-nen-prod.png`, `-justo`, `-trava`, `-bt`, `-real`, `-realmes` | `ref08/08-NEN-2-TR-.png`, `08-NEN-5-TR-.png`, `08-NEN-3-TD-n.png` |
| PLD · um dia | `antes/14-risk-dia.png` | `depois/14-risk-dia.png` | `ref08/08-RISK-1-TR-.png` |
| PLD · simulador | `antes/14-risk-sim.png` | `depois/14-risk-sim.png` | `ref08/08-RISK-4-BUTTON-riskbtn.png` |
| PLD · mês, último dia, desempenho | `antes/14-risk-desvio.png` | `depois/14-risk-mes.png`, `-ultimo`, `-desvio`, `-desemp` | `ref08/08-RISK-5-TR-destaque.png` |
| Bandeira de um mês | `antes/14-band-mes.png` | `depois/14-band-mes.png`, `-of`, `-acerto` | `ref08/08-BAND-1-TH-bandmcab.png`, `08-BAND-3-DIV-bandc.png` |
| ENA de um mês | `antes/14-hyd-mes.png` | `depois/14-hyd-mes.png`, `-cel` | `ref08/08-HYD-1-TH-n.png`, `08-HYD-1-TR-.png` |
| Produto do Mercado | `antes/14-mkt-prod.png` | `depois/14-mkt-prod.png` | `ref08/08-MKT-1-TR-mktprod.png` |
| Research · mês e versão | `antes/14-res-mes.png` | `depois/14-res-mes.png`, `-ver` | `ref08/08-RES-3-TR-.png`, `08-RES-4-TR-.png` |
| Mesa · bloco Compra e venda | — | `depois/14-mesa-cot.png` | — |
