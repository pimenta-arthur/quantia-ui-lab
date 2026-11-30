# 11 · Mesa clássica

O terminal da 08 (Mesa) com a pele da **10E · Clássica** e a navegação da **10I · Painéis**. Pedido do Arthur:
"o terminal 8, mas pegando inspiração da clássica (E) e dos painéis (I)", sem simplificar o conteúdo como a 10S fez.
Por isso a 11 mantém **todo** o conteúdo e a estrutura da 08 (MESA com os blocos de cada função, as telas de cada
função com todos os painéis, dados, inspetor, alertas, comando, teclas e metodologias) e muda só a pele e a navegação.

## O que muda em relação à 08
| 08 · Mesa (terminal) | 11 · Mesa clássica |
|---|---|
| Escuro por padrão, âmbar como destaque, Plex Mono e Sans Condensed, caixa alta | **Claro por padrão** (escuro guardado em `quantia-tema` = `dark`), fundo `#f6f7f8`, cartões brancos com borda fina, **um acento azul** (`#1d5f86`; `#6fb0d8` no escuro); âmbar só em aviso; **Plex Sans** em textos, títulos, barras e abas (títulos em frase), **Plex Mono** só em números, tabelas e eixos |
| Barra de funções com `[1] BAND Forecast Bandeiras` | Funções **pelo nome** no topo (Mesa, Bandeiras, Risk Lab, Pricing, Hidrologia, Mercado, Research) com a tecla num **chip** discreto; código e nome completo na dica |
| Abas `1 MON Monitor` | Abas **pelo nome** (Monitor, Cenários…), com o nome da função à esquerda; código da tela na dica |
| Código do painel em etiqueta âmbar antes do título (`BAND-1`) | Título primeiro; o código vira etiqueta cinza discreta no canto (e fica no `title`) |
| Fita de cotações sempre correndo | **Desligada** por padrão; botão "Fita de cotações" no rodapé (guardado em `mesa11.fita`) |
| Rodapé âmbar com todos os atalhos | Rodapé mínimo (dados fictícios, rodada, hora); atalhos na **ajuda** (`?` ou botão "Atalhos") |
| Inspetor com título e botão "Alertas" | **Painel lateral** de 340 px em cartão, abas **Alertas** (com contador) e **Detalhe**; o contador também no botão "Alertas" do topo; `I` ou o botão abre e fecha, e fechado o conteúdo usa a largura toda |
| Linha de decisão em faixa escura | Cartões brancos da 10E (o principal com um filete azul à esquerda) |

Teclas: as mesmas da 08 (`0`–`6`, `←` `→`/`[` `]`, `⇧1`–`9`, `Esc`, `/`, `I`, `T`), com duas mudanças: `?` abre a
ajuda de atalhos (antes abria a metodologia, que passou para **`M`** e para um botão dentro da ajuda; o `?` de cada
painel continua levando à seção certa da metodologia) e `↑` `↓` passam entre os itens clicáveis de um painel.

## Onde fica cada coisa
- `tema.css` (carregado por último): tokens da 10E nos dois temas (incluindo os das funções: `--band-*`, `--mkt-*`,
  `--nen-*`, `--res-*`, `--risk-*`, `--hyd-*`), tipografia, painéis, topo, abas, painel lateral, rodapé e ajuda.
- `mesa.js`: nome curto das funções, abas pelo nome, painel lateral com abas, ajuda, fita ligável e tema
  (claro por padrão; trata o botão e a tecla `T` antes do `terminal.js` do padrão v2.0, que só conhece o claro
  como exceção).
- `mesa.css`: a casca da 08, com a barra de funções dentro do topo.
- `funcoes/*.js` e `funcoes/*.css`: os da 08, com legendas que diziam "âmbar" (agora "azul"), o título do painel
  RISK-13 e, na revisão do storytelling, o registro das abas (seções, frases-resposta, leitura) e as referências
  internas por código de parte em vez de número de tela.
- Dados e contas: os da 07 (`../07-terminal-app/…`), sem cópia. Dados fictícios.

## Storytelling das funções (revisão de 30/11/26)
Pedido do Arthur: a casca e o layout da 11 ficam, mas dentro de cada função a informação se perdia (muitas abas, grades
de painéis sem ordem de leitura, cartões repetindo números). Agora cada função tem **no máximo quatro abas, cada uma com
um papel**, e cada aba se lê **de cima para baixo**: seções numeradas com título em frase (1 a resposta → 2 o porquê →
3 o que mudou → 4 o detalhe) e uma linha de "como ler". A seção 1 abre com a pergunta, a resposta em uma frase e a faixa
de números que importam (a antiga linha de cartões virou essa faixa única; nas seções seguintes, uma linha compacta).
Prova de segunda ordem fica **recolhida** ("▸ ver …", montada só ao abrir) ou no painel lateral. Fundamentos, física,
realizado e metodologia viram **um documento de leitura** com índice que acompanha a rolagem, e os painéis dessas telas
entram como figuras dentro dos capítulos que os explicam. **Nenhum painel saiu**: só mudou de lugar.

| Função | Antes (08) | Agora |
|---|---|---|
| Bandeiras | Monitor · Cenários · Histórico · Relato do DECOMP · Desempenho · Metodologia | **Monitor** (1 próxima bandeira: BAND-1, 2 · 2 o que mudou: BAND-3, 4) · **Cenários e histórico** (CEN: BAND-5–8 · HIS: BAND-9–12) · **Relato do DECOMP** (BAND-13–16) · **Metodologia** (leitura; Desempenho BAND-17–20 no capítulo "Como foi testado") |
| Risk Lab | Monitor · Perfis · Indicadores · Simulador · Desempenho · Metodologia | **Monitor** (RISK-1, 25, 2, 3, 4) · **Perfis e indicadores** (IND: RISK-16–19 · PER: RISK-11–15) · **Simulador** (SIM: RISK-5–10 · ▸ desempenho recolhido: RISK-20–24) · **Metodologia** |
| Pricing | Cotação · Descolamento · Fundamentos e realizado · Física · Backtest da cotação · Desempenho do modelo · Metodologia | **Cotação** (1 resposta + curva do SE: NEN-1 · 2 compra e venda por produto: NEN-2, 3, 4 · 3 por quê, o descolamento previsto: NEN-5, 6 · 4 e se o SE mudar: NEN-7, 8) · **Desempenho** (1 backtest: NEN-19, 20 · ▸ caso a caso: NEN-21, 22 · 3 o modelo: NEN-23, 24, 26, 28, 25 · ▸ casos, rodadas e hidráulica: NEN-27, 29, 30, 31) · **Fundamentos e método** (leitura: NEN-9 a NEN-18 como figuras dos capítulos f-deck, f-realizado, Cap. 1–5 e "Do diagnóstico ao modelo", depois o modelo, a cotação e a referência) |
| Hidrologia | Afluências · Trajetória e histórico · Indicadores climáticos · Fundamentos · Desempenho e rodadas · Metodologia | **Afluências** (ENA: HYD-1–4 · TRJ: HYD-5–9) · **Clima** (HYD-10–13) · **Fundamentos e metodologia** (leitura; FUN HYD-14–16 logo no início, Desempenho HYD-17–21 no capítulo "Desempenho") |
| Mercado | Candles · Curva · Negócios · Fonte e método | as mesmas quatro, cada uma abrindo com a resposta em uma frase |
| Research | Morning Call · Cadastro · Comparação · Versões · Como usar | **Morning Call** · **Cadastro** · **Comparação e versões** (CMP: RES-4–8 · VER: RES-9–11) · **Como usar** |

Como funciona (em `mesa.js`): uma aba pode juntar telas antigas (`partes`) e declarar `historia: { secoes }` (seções
numeradas, `recolhida` para "▸ ver …", `nums` para a faixa de números) ou `leitura: { capitulos }` (capítulos com
`figura`). `Mesa.estagio(tela)` monta uma tela antiga fora da página e devolve os painéis pelo código, para distribuí-los
em seções ou capítulos. Os códigos antigos continuam valendo como **partes**: a rota `#NEN-DES`, o comando `NEN FIS`,
`Mesa.ir("RISK", "DES")` e o `tela:` dos alertas levam à aba que contém a parte e rolam até a seção (abrindo a recolhida).
`←` `→` percorrem as novas abas; `?` de cada painel leva ao capítulo da leitura; `M` abre a leitura da função.

## Telas de cada função na 08 (para comparação)
| Função | Abas |
|---|---|
| Bandeiras · Forecast Bandeiras | Monitor · Cenários · Histórico · Relato do DECOMP · Desempenho · Metodologia |
| Risk Lab · DESSEM | Monitor · Perfis · Indicadores · Simulador · Desempenho · Metodologia |
| Pricing · Descolamento | Cotação · Descolamento · Fundamentos e realizado · Física · Backtest da cotação · Desempenho do modelo · Metodologia |
| Hidrologia · Hydro Inflow Similarity | Afluências · Trajetória e histórico · Indicadores climáticos · Fundamentos · Desempenho e rodadas · Metodologia |
| Mercado (BBCE, simulado) | Candles · Curva · Negócios · Fonte e método |
| Research · Cenários do research LP (exemplo) | Morning Call · Cadastro · Comparação · Versões · Como usar |

O comando (`/`) aceita os códigos da 08, agora como partes: `BAND`, `BAND 3`, `NEN COT`, `NEN FIS`, `RISK SIM`, `RISK DES`, `MESA`.
