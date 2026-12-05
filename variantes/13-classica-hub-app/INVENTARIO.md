# Inventário do app para a variante 13 · Clássica hub (app)

Especificação para construir a 13 a partir do **app original** (`~/projects/quant-energia-app/web/`, só leitura,
01/12/26). Fonte: o código das páginas (HTML, `app.js`, `compra_venda.js`, `*_conta.js`). Existe uma cópia fictícia
no laboratório (variante 07, mesmo formato de dados); ela aparece aqui só como nota.

**Pendência: dados reais.** Não li `data/serving/<função>/`: a leitura foi bloqueada pela permissão do ambiente (o
CLAUDE.md autoriza só o front-end). Por isso faltam, por arquivo, o tamanho, a data da última rodada e os valores reais.
O formato abaixo é o que o JS **espera** (campos lidos no código). Para liberar a leitura, o Arthur precisa autorizá-la
diretamente (permissão do Claude Code ou CLAUDE.md).

Convenções do app: meses `"AAAA-MM"`; R$/MWh; descolamento negativo = NE/N abaixo do SE; % da MLT.

---

## 1. Forecast Bandeiras

### 1.1 Páginas e ordem da história
| Página | Seção (ordem) | O que responde |
|---|---|---|
| `index.html` | hero + **painel** (`#painel`) | Chance de cada cor de M+1 a M+6 (cenário de referência), GSF · PLD esperado e a cor dos cenários seco (P10) e úmido (P90). A bandeira oficial aparece quando já foi anunciada. |
| | h2 **Seleção de cenários hidrológicos e PLD gatilho** | Como as 15 séries do NEWAVE (de 2.000) foram escolhidas pela semelhança com o ECMWF; trajetórias de ENA, GSF e PLD por mês; ou a composição do GSF (cascata). |
| | h2 **Fundamentos: hidrologia, geração e preço** | ENA do SIN, GSF e PLD gatilho: oficial e projetado, com a faixa LI–LS. |
| | h2 **Posicionamento no ábaco regulatório** | Onde cada mês cai em X = PLD × (1 − GSF), esperado ligado ao seco (S) e ao úmido (U). |
| | h2 **Histórico e projeção** | Como a projeção de cada mês mudou de rodada em rodada (cor, GSF ou PLD) e a faixa de bandeiras desde 2015. |
| | h2 **Adicional tarifário na conta de energia** | R$/100 kWh por mês, com a projeção e a faixa úmido–seco. |
| | h2 **Desempenho histórico do modelo** | Acerto por horizonte contra repetir a bandeira, o mesmo mês do ano anterior e o teto (chuva real); calibração. |
| `relato.html` | h2 **Entrada** → **Resultado** → **Posição no ábaco** → details **Conferência das contas** | A cor do mês calculada direto dos relatos do DECOMP (sem NEWAVE), com a probabilidade quando há várias execuções. |
| `metodologia.html` | texto | Regra ANEEL, seleção das séries, probabilidade e teste. |

### 1.2 Entradas do usuário
- `index.html`: só visão. Botões de cenário (`#abas-cen`: Esperado, Seco (LI), Úmido (LS)) mudam as 6 minis; os botões
  de visão (`#abas-vis`: Trajetórias, Composição do GSF) trocam `#mini6` por `#wf6`; `#abas-var` (Bandeira, GSF, PLD
  gatilho) e `#abas-rod` (Últimas 6 rodadas, 12, Todas) mudam a grade de rodadas; `#abas-adic` (Últimos 24 meses +
  projeção, Desde 2015) mudam o adicional. Nada é recalculado.
- `relato.html` (a **única entrada de verdade**): ano (lista) e mês (grade de botões; marca os meses com boletim e os
  com horas estimadas), `#gf` GF_band (MWmed), `#pmin` e `#pmax` (PLD mín./máx.), todos preenchidos pelo boletim
  (`valoresPublicados`) e editáveis. Cada **execução** tem relato da CCEE e do ONS (`input type=file`, `.rv0`, `.gz`,
  `.txt`, `.dat`), um nome e o PLD manual (só se não houver relato da CCEE). Botões "+ Adicionar execução", remover,
  "Restaurar premissas do boletim" e "Baixar memória de cálculo (CSV)". Há exemplos embutidos (`RELATO_EXEMPLOS`).

### 1.3 Contas (`relato_conta.js` → `window.ContaRelato`)
| Função | Entra → sai |
|---|---|
| `calcular(e)` | `{periodo, horas[3][nSem], fatores, limites_x, ccee, ons, gf_band, pld_min, pld_max, pld_gatilho_manual?}` → `{gh_band, gsf, pld_gatilho, pld_submercado, x, cor, x_limite_inferior/superior, folga_para_cor_acima_x/abaixo_x, pld_cor_acima, gsf_cor_acima, fontes, avisos}` |
| `memoria(e)` / `memoriaCsv(m)` | mesma entrada → tabelas patamar × semana (Ghid, Itaipu, ANDE, PCH, CMO limitado por submercado, pesos de carga) / CSV `secao;item;patamar;semana;valor` |
| `probabilidadeCores(cores, ordem)` | cores das execuções → fração de cada cor |
| `valoresPublicados(boletim, periodo)` | → `{gf_band, pld_min, pld_max, origem}` do último boletim até 36 meses antes |
| `corBandeira(gsf, pld, limites)`, `gsfBand(gh, gf)` | regra: X = PLD × máx(0, 1 − GSF), GSF com 2 casas |
| `ghBand`, `pldGatilho`, `lerCmo`, `lerBalanco`, `lerPequenas`, `lerAnde`, `mesDoRelato`, `mediaMensal` | leitores do relato |

Recalculado no navegador: tudo do `relato.html` a cada arquivo ou campo. O `index.html` não calcula nada.

### 1.4 Dados
- `index.html` lê `/dados/forecast_bandeiras/produto_dados.js` → `window.DADOS`:
  `rodada{publicada_em, motivo, modelo, insumos{deck, deck_versao, ecmwf_emissao}, id}`, `modelo{versao, k:15,
  horizonte:6, gsf_verde:0.96, quantil_li, quantil_ls}`, `deck`, `pld_min`, `pld_max`, `limites_x{Verde, Amarela,
  "Vermelha 1"}`, `adicional_vigente{cor: R$/MWh}` (a página divide por 10), `fatores{perda_bruta_conexao,
  perda_conexao_cg, part_pch_mre, perda_pch_cg}` (em %),
  `projecoes[6]{alvo, h, anunciada, gsf_|pld_|x_|cor_ × esp/li/ls, prob{cor: fração}, adicional}`,
  `historico[]{mes, cor, adicional}` (desde 2015-01), `rodadas[]{rodada, tipo, publicada, deck, ecmwf, alvo, h, real,
  esp, li, ls, prob (texto "Vd 69%"), gsf_esp, pld_esp, …}`,
  `selecao{periodos[], faixa{p10,p90}, referencias{esp,li,ls}, alvos[mes][cen]{series[15] (índices 1–2000), ena[15][],
  gsf[15], pld[15]}}`, `calculo_gsf_cenarios{esp|li|ls: [{alvo, gh_ons, ande, perdas, pch, pch_mre, gh_band, gf_band,
  gsf}]}`, `insumos{realizado[]{mes, ena, mlt, gsf, pld}, projetado[]{mes, mlt, ena_esp/li/ls, gsf_*, pld_*}}`,
  `desempenho{acerto_por_h{modelo[6], persistencia[6], ano_anterior[6], oraculo[6]}, n_previsoes, n_decks, periodo,
  cobertura_li_ls, confiabilidade[]{prevista, observada, n}}`.
- `relato.html` lê `/dados/forecast_bandeiras/relato_dados.js` → `window.RELATO_DADOS{fatores{desde: {…}},
  limites_x, cores, horas{mes: [3][nSem]}, horas_estimadas[], boletim{mes: {gf_band, pld_min, pld_max, pld_gatilho, gsf,
  gh_band, cor}}}` e `window.RELATO_EXEMPLOS{mes, execucoes[]{nome, ccee{nome, texto}, ons{…}, pld_manual}}`.

### 1.5 Saídas
- Painel: linhas Vermelha 2 → Verde × colunas M+1…M+6 (cor de fundo proporcional à chance); linha GSF · PLD; seco e úmido com chip de cor.
- Minis (6): eixo x = meses do deck até o alvo, y = ENA (mil MWmed); faixa P10–P90 das 2.000, 15 trajetórias, ECMWF tracejado; embaixo, fileiras GSF e PLD com as 15 séries, a média e as zonas de cor ("→ Am 229" quando vira).
- Cascata do GSF: GH NEWAVE → deduções → PCH no MRE → GH_band ÷ GF_band; "cada 1.000 MWmed elevam o GSF em ~x".
- Três gráficos (ENA, GSF, PLD) oficial × esperado com faixa LI–LS; ábaco 1040 × 340 (x = GSF 0,55–1,12, y = PLD).
- Rodadas: grade rodada × mês-alvo com cor e ▲▼; faixa longa 2015–2026; adicional em barras; acerto por horizonte (4 séries) e calibração (pontos).
- Relato: probabilidade das cores; tabela execução × GH_band, GSF, PLD gatilho, X, bandeira, "Muda de cor se…"; ábaco com as execuções numeradas; memória de cálculo.

---

## 2. Pricing Descolamento

### 2.1 Páginas e ordem da história
| Página | Seção | O que responde |
|---|---|---|
| `index.html` (Descolamento) | h2 **Curva do Sudeste** | A entrada: o SE da mesa, no nível que houver preço. |
| | h2 **Descolamento previsto** (grade ano/sem/tri/mês, com details **Descolamento realizado (histórico)**), details **Choque no PLD do SE**, gráfico por mês, tabela **Preço justo por produto** | Quanto o NE e o N descolam, com a faixa entre anos climáticos; quanto muda se o SE mudar. |
| | details **Fundamentos do deck** | Renovável, carga, hidráulica, limite de exportação, trava e k por mês (modelo × realizado). |
| | h2 **Próximos passos** | Registro (compra e venda, Sul). |
| `compra_venda.html` | details **Leia antes de usar**, details **Política de cotação** (com **Avançado**) | Regra de risco e limites. |
| | h2 **Curva do Sudeste** → h2 **Cotação por produto** (details **Conferir o ano**) → h2 **Resumo por produto** → h2 **Descolamento por mês** → details **Fundamentos do deck** → details **Descolamento realizado** → (Swap, `hidden`) → details **Como essa cotação se saiu no passado** → h2 **Próximos passos** | Até quanto comprar e a partir de quanto vender o descolamento, por produto. |
| `fundamentos.html` | c1 É episódico e depende do nível do SE · c2 Tem estação e tem hora · c3 Dois gargalos · c4 O que explica · c5 Raso ou fundo · c6 Do diagnóstico ao modelo | Por que o NE e o N descolam. |
| `metodologia.html`, `compra_venda_metodologia.html` | texto | Modelo e política. |

### 2.2 Entradas do usuário
**Curva do SE** (igual nas duas páginas; `app.js` `desenharCurva`):
- Grade: uma linha por ano do **horizonte do deck** (`meta.horizonte`, ex.: dez/26 a dez/27; ano parcial vira
  "dez–dez/26"), colunas **Ano · 1º sem · 2º sem · T1–T4** e "▸ abrir" para os 12 meses. Chaves `A2027`, `S2027-1`,
  `T2027-3`, `M2027-05`; períodos fora do horizonte ficam desabilitados.
- Vale o nível mais específico; os outros derivam (placeholder em cinza) para fechar a média **ponderada por horas**.
  Se todos os filhos forem digitados e a média divergir mais de 0,05, aviso "média diferente"; SE derivado abaixo do
  piso → aviso e descolamento zero.
- "Preencher todos os anos com [R$] · Aplicar" (`#valor-todos`, `#btn-todos`: zera a curva e põe `A<ano>`), "Limpar
  curva" (`#btn-limpar`).
- Rádio **plana × sazonalidade histórica do SE** (`saz`: `plana`/`hist`, usa `sazonal_se.fator`).
- Colar do Excel: tabulação ou quebra de linha preenche a partir do campo, na ordem dos campos habilitados.
- A página **abre vazia** (não há "curva da mesa"); guarda em `localStorage` `descolamento.curva.v2` (Descolamento) e
  `compra_venda.curva.v1` (Compra e venda, curva separada).

**Descolamento** (`index.html`): `#abas-sub` NE | N e `#abas-modo` Descolamento | PLD implícito (valem para a grade,
o gráfico e o realizado); `#abas-prod` Mês | Trimestre | Semestre | Ano (tabela) + "Copiar tabela" (TSV com vírgula
decimal); **Choque**: `#choque` (padrão 10), unidade R$/MWh | % do SE, atalhos −30, −10, +10, +30; `#abas-fund`
Mês | Tri | Sem | Ano + "Copiar tabela".

**Compra e venda** (`compra_venda.js`): o usuário informa **a curva do SE** e a **política**; não informa preço,
produto nem lado: a página devolve compra e venda de todos os produtos, para NE e N.
- Política: checkbox `#anc` (ancorar a venda no maior descolamento realizado no mês, em proporção da folga);
  Avançado: p, α, λ da compra (`#pc #ac #lc`) e da venda (`#pv #av #lv`), limitados a p, α ∈ [1%, 50%], λ ∈ [0, 1].
  Padrão **Conservador** = `{compra:{p:0.30, alfa:0.10, lam:1}, venda:{p:0.30, alfa:0.10, lam:1}, ancora:true}`;
  "Voltar ao Conservador"; guarda em `compra_venda.apetite.v3`.
- Cotação por produto: NE | N, Descolamento | PLD implícito, toggles **Fechar o ano** (contribuição de cada pedaço
  para o preço do ano) e **Mostrar justo**. Resumo: Mês | Tri | Sem | Ano + "Copiar tabela". Gráfico: NE | N,
  Descolamento | PLD. Realizado: NE | N, Descolamento | PLD. Backtest: NE | N (usa trimestres ou semestres).
- Swap (seção `hidden`, código ativo): duas pernas (submercado SE/NE/N, produto, período, SE da perna, volume MWm).

### 2.3 Contas
`descolamento_conta.js` → `ContaDescolamento.criar(M, SAZ)` devolve:
| Função | Entra → sai |
|---|---|
| `resolver(ENT, sazModo)` | curva digitada `{A…, S…, T…, M…}` e `plana`/`hist` → `{se{mes: R$}, info{chave: {v, digitado, media?}}, avisos[{tipo: media|piso}]}` |
| `calcular(se, ajuste?)` | SE por mês (e choque opcional) → `{mes: {se, NE, N, trava, cen[{id, peso, NE, N, trava, k}], NEmin, NEmax, Nmin, Nmax}}`; por cenário d = −Σ_h c_h · máx(SE · perfil_h − piso, 0) |
| `agregar(res, meses)` | → produto `{se, NE, N, trava, NEmin, NEmax, Nmin, Nmax}` (média por horas; faixa = mín–máx dos cenários agregados, só os presentes em todos os meses) |
| `porAno(res, meses, sub, pld)` | → `[{ano, v, parcial, meses}]` (detalhe por ano climático na dica) |
| `PER`, `ANOS`, `IDX`, `horas(ms)` | períodos do horizonte e utilidades |

`compra_venda_conta.js` → `window.CVC`:
| Função | Entra → sai |
|---|---|
| `precificar(amostra, {p, alfa, lam})` | valores por ano climático → `{justo, compra, venda}`; método combinado (o mais conservador entre quantil e cauda) |
| `viaQuantil(x, p)` | compra = mín(q_p, E), venda = máx(q_{1−p}, E) |
| `viaCauda(x, alfa, lam)` | compra = E − λ(E − ES_inf), venda = E + λ(ES_sup − E) |
| `cotarLado(amostra, lado, par)` | um lado |
| `vendaMensal(m, par, ancora)` / `vendaProduto(meses, par, ancora)` | venda do mês = máx(venda do modelo, `hist`); produto = média por horas (a âncora **sobe** a venda; os outros meses não compensam) |
| `swapComSE(recebeS, seS, d, seSE, k)`, `swapVetor(xRec, xPag, k, parC, parV)` | swap |
| `quantil(x, q)` | interpolação linear (numpy) |

Funções de página em `compra_venda.js`: `cotarProduto(ms)` (amostra = `valoresPorAno`; compra limitada ao justo e
venda nunca abaixo dele), `histMes(p)` (maior fração da folga realizada no mês do calendário, de `cv_historico`),
`mesesDoProduto` (`hist = f × (SE − piso)`), `realizadoProduto`, `calcComp` (Fechar o ano), `painelBacktest`.
Recalculado no navegador a cada digitação: `resolver` → `calcular` → grade, gráfico, tabelas, choque e cotações.
Fundamentos e realizado vêm prontos do Python.

### 2.4 Dados (`/dados/pricing_descolamento/<chave>.json`)
- Descolamento: `meta, sazonal_se, meses, historico_periodos, fund_periodos`. Compra e venda: os mesmos +
  `cv_backtest, cv_historico`. Fundamentos: `fundamentos.json`. Metodologias leem outras chaves (`${arq}`).
- `meta{deck, versao, rodada, dados_ate, piso, teto, horizonte[2]}`; `sazonal_se{anos[], fator[12]}`.
- `meses[]{mes, horas, piso, perfil[24], cen[]{id ("2021"…), peso, cNE[24], cN[24], trava, k}, real{mes, se, d_NE, d_N, …}}`.
- `historico_periodos[]{ano, rot, parcial, A, S1, S2, T1–T4, M{mes: …}}`, cada célula `{rot, meses, SE, d_NE, d_N, cob,
  marca{NE, N: "▲"|"▼"|""}, anos[], linhas[]{nome, tipo, v, med, pos, n}}`.
- `fund_periodos{serie[]{mes, mod, rea}, mes|tri|sem|ano[]{rot, parcial, meses, mod, rea, refs}}`, com
  `mod/rea{renov_NE, carga_NE, carga_N, lim_NE, hidr_N, hidr_NE, trava, k, sobra, folga}` (GW; trava em fração).
- `cv_historico{deck, ate, NE|N{1..12: [[ano, fração_da_folga, SE, d]]}, real{"AAAA-MM": [SE, d_NE, d_N]}}`.
- `cv_backtest{meta{decks, alvos, versao}, casos[]{tipo, periodo, deck, real{NE, N}, anos{NE[], N[]}, meses[]{h, anos{NE,N}, hist{NE,N}}}}`.
- `fundamentos.json{serie, mapa, travas, auc, resposta, k}`.

### 2.5 Saídas
- Grade "Descolamento previsto": mesma forma da curva (ano × ano/sem/tri + meses), justo em negrito e faixa mín–máx embaixo; dica com SE, NE, N, PLDs e o valor de cada ano climático (mais e menos descolado).
- Gráfico 1040 × 280: x = meses do horizonte, y = R$/MWh; justo + faixa; no PLD implícito, também o SE e o piso. Dica mês a mês: trava, k, sobra (1º sem.) ou folga até o limite (2º sem.), realizado do mesmo mês e anos extremos.
- Tabela por produto: Período · SE · NE justo (faixa) · N justo (faixa) · PLD NE · PLD N · % horas travadas NE.
- Choque: Período (ano e semestres) · Δ NE · Δ N · SE base · SE com choque · NE base · NE com choque · N base · N com choque.
- Fundamentos: 9 minigráficos (modelo = linha, realizado = pontos) e tabela Período × Renov. NE, Carga NE, Carga N, Hidr. N, Hidr. NE, Sobra NE, Lim. exp. NE, Folga, Trava NE, k NE.
- Compra e venda: grade compacta compra / venda (e justo) por ano, semestre e trimestre, com o SE em cinza; Resumo (Descolamento NE, N, PLD implícito NE, N × compra, venda, justo); descritivo do produto (anos climáticos, quantil, cauda, venda mês a mês com o ano de referência); backtest Período × Casos, Perda da compra, Perda da venda, Ganho médio compra, Ganho médio venda, Largura.

---

## 3. Risk Lab DESSEM

### 3.1 Páginas e ordem da história
| Página | Bloco (ordem) | O que responde |
|---|---|---|
| `index.html` (acompanhamento) | **PLD médio do dia: DESSEM e DECOMP** + PLD horário alinhado | Onde está o PLD do dia contra o DECOMP vigente. |
| | h3 **Desvio por bloco de horas** (mensal + mês por dia) e details **Por tipo de dia** | De onde vem o desvio sobre o DECOMP: vale 8–15h, ponta 18–21h, demais horas; útil, sábado, domingo. |
| | h3 **Perfil horário do mês, dia a dia** e details **Mapa de calor** | O formato do dia, dia a dia. |
| | details **Perfil horário por mês do ano, todos os anos** | Sazonalidade do perfil. |
| | h3 **Indicadores por ano** | Carga líquida no vale e na ponta, rampa, demanda, renovável no vale e PLD (ano ou trimestre). |
| | details **Horas no piso por hora e tipo de dia** | Em que horas o PLD vai ao piso (ou fica abaixo/acima do DECOMP), por semana operativa. |
| | details **Mecanismos do vale · SE/CO** | Folga hidráulica e acoplamento SE–Norte / Belo Monte. |
| `simulador.html` | veredito + h3 **Simulação do mês** (premissas, sensibilidade, resumo para a mesa, dias do mês) | Qual o PLD médio do mês dado um DECOMP, e com que confiança. |
| | h3 **Histórico das premissas**, details **Premissas mês a mês**, h3 **Preço da ponta por mês e dispersão** | De onde vêm as premissas. |
| | h2 **Desempenho do simulador · SE/CO** (mês a mês, matriz de direção, faixa 10–90%, por antecedência, **Onde errou**) | Quanto confiar. |
| `metodologia.html` | texto | — |

### 3.2 Entradas do usuário
- Acompanhamento (só visão): submercado em cada bloco (SE/CO, S, NE, N; nos perfis e indicadores também SIN);
  período do nível (Revisão atual RVn, Mês corrente, Últimos 3 meses, No ano, Todo o histórico); histórico mensal (No
  ano, 12 meses, Todo); período da contribuição (Mês corrente, Último mês fechado, 3m, 12m, anos); `#sel-mes-dias`,
  `#sel-mes-pdia`; variável do perfil (PLD, DECOMP vigente, Carga líquida, Demanda bruta, Demanda sem MMGD, …); visão
  (Por hora do dia | Média do mês por ano); período dos indicadores (Ano, Q1–Q4); medida das horas (No piso | Abaixo
  do DECOMP | Acima do DECOMP) e mês; clique num dia destaca a linha.
- **Simulador**: `#sel-mes` (meses de `calendario`, M+1…M+6), `#inp-decomp` (DECOMP médio, R$/MWh) + botão
  "vigente"; janela das premissas `#abas-jan` (7, 14 (padrão), 30, 60 dias); tabela de premissas editável por tipo de
  dia (útil, sábado, domingo/feriado): **horas do vale no piso** (0–8), **outras horas** (% do espaço DECOMP − piso,
  um número para os três tipos), **preço da ponta** (digitar fixa o preço; senão acompanha DECOMP + prêmio);
  **sensibilidade**: `#inp-sens` (preço da ponta útil no cenário; padrão = p90 do mês, `sensibilidade.preco`) e régua
  do % dos dias úteis (padrão `sensibilidade.pct`); "↺ Premissas padrão"; "Ver os dias do mês" + "Baixar CSV".
  Blocos abaixo: período (6 meses, 12 meses, Desde jan/2025), tipo de dia, antecedência (1–6 meses, M+1–M+6).

### 3.3 Contas
`simulador_conta.js` → `ContaSimulador.criar(NV=8, NP=4, LIMIAR=5, ESPACO_MIN=20, REGIME="2025-03")`:
| Função | Entra → sai |
|---|---|
| `diaTipico(p, Dm, P, premio)` | premissas do tipo, DECOMP, piso, prêmio → `{pld, vpiso, fora, ponta, horas_piso, outras_horas, preco_ponta}` |
| `somar(c, Dm, premissa, premio)` | mês do calendário (partes útil/sáb./dom.) → `{tot, pld (≥ piso), vpiso, fora, ponta, porTipo}` |
| `classe(d)` | desvio → desconto (< −5), neutro, prêmio (> 5) |
| `resumo(D, c, Dm, prem, premio, premioSens, pct, editado)` | → `{pld_previsto, desvio, direcao, faixa_10_90, direcao_hist{acertos e previsões desde mar/25 e jul/24}, erro_medio, de_onde_vem{vpiso, fora, ponta}, pld_ponta_na_media_12m, premio_ponta, alertas{decomp_perto_do_piso, historico_no_piso, ponta_afastada_da_media_12m, premissas_editadas}, sensibilidade{preco_ponta_util, pct_dias_uteis, pld}}` |
| `diasMes(c, Dm, prem, premio, premioSens, pct)` | → um dia por linha: data, tipo, horas no piso, outras horas, ponta, PLD do dia, PLD com ponta estressada |

`app.js` (1.201 linhas) desenha as duas páginas (`PAGINA` = acompanhamento | simulador); tudo do acompanhamento vem
pronto do Python. No simulador, recalcula a cada mudança: `prever`, `resumo`, `diasMes`, sensibilidade e o veredito.

### 3.4 Dados (`/dados/risk_lab_dessem/<chave>.json`)
- Sempre: `estado{gerado_em, modelo, ultimo_deck, ultimo_publicado, calculados[], rodada, nova_rodada}`,
  `referencia[{ultimo_dia, ultimo_publicado, decomp_vigente}]`.
- Acompanhamento: `dias_nivel{sub: [[data, média do dia, DECOMP, piso, horas no piso, tipo, mín, máx]]}`,
  `dias_perfil{sub:{mes:[{data, tipo, pld[24]}]}}`, `semanas_perfil{sub:{mes:[{rv, inicio, dias, dias_uteis, pld[24],
  pld_util[24], decomp_media}]}}`, `revisoes[[data, rv, mes]]`, `desvio_mensal[]{sub, mes, parcial, dias, decomp, dessem,
  delta, vale, ponta, demais}`, `dias_blocos{sub:[{data, dessem, decomp, delta, vale, ponta, demais}]}`,
  `horas{mensal, semanal}`, `contribuicao{sub:{corrente|ultimo|3m|12m|aAAAA:{meses, total, linhas[]{tipo, faixa, nh,
  contrib, medio, dias, piso, abaixo, acima}}}}`, `perfis{var:{sub:{mes:[24]}}}`, `perfis_dia`, `calor{pld:{sub:{mes:{lo,
  hi, dia[], nh[], hora[], mes}}}}`, `media_mes`, `indicadores{sub:{ano|Q1..Q4:[{ano, meses, cl_vale, cl_ponta, rampa,
  demanda, renov_vale, pld, pld_ponta, pld_vale}]}}`, `mecanismos_se[]{mes, piso_util, hid_nec, gh_min, corte, acopl, …}`.
- Simulador: `calendario[]{mes, h, rv0, rv0_publicada, piso, piso_estimado, parte_util, parte_sabado, parte_domingo,
  dias ("dfuuuus…")}`, `confianca[]`, `backtest[]{mes, h, decomp, real, prev, erro, delta_real, delta_prev,
  direcao_prevista, direcao_real}`, `janela_padrao` (14), `premissas_janelas{7|14|30|60:{útil|sábado|domingo/feriado|todos:
  {dias, horas_piso, frac_fora, premio_ponta, ponta_media, ponta_min_dia, ponta_max_dia, ponta_max_hora}, inicio, fim}}`,
  `premissas_mensal`, `premissas_hist{janela, colunas, tipos}`, `trajetoria`, `ponta_janelas`, `ponta_horas`,
  `ponta_mensal`, `ponta_dias`, `ref_fora{tipo:{valor, meses, de, ate}}`, `ref_fora_tipo`, `piso_hist[]{mes, delta}`,
  `estresse{tipo:{com, sem}}`, `desempenho[]{h, erro, vies, dir, dec, meses}`, `sensibilidade{mes, preco, pct}`,
  `media12`, `ponta_quantis`.

### 3.5 Saídas
- Nível: 1040 × 320, x = dias, y = R$/MWh; DESSEM (linha), DECOMP vigente (degraus), piso; embaixo o PLD horário (faixa mín–máx e média).
- Desvio mensal: barras empilhadas vale/ponta/demais por mês (700 × 260) e por dia do mês (350 × 260).
- Contribuição: tipo de dia × faixa (barras) e horas abaixo/acima do DECOMP por dia.
- Perfil dia a dia (uma linha por dia, 24 h), mapa de calor dia × hora, grade 12 painéis por mês do ano.
- Indicadores: tabela Ano × Meses, Carga líq. vale, Carga líq. ponta, Rampa, Demanda s/ MMGD, Renov. vale, PLD, PLD ponta, PLD vale.
- Simulador: tabela de premissas (+ "No mês" e "Peso"), régua da sensibilidade, **Resumo para a mesa** (PLD previsto, direção e desvio; Direção · Faixa provável · De onde vem · Estresse de ponta · Quando muda; alertas), dias do mês; gráficos das premissas, ponta por mês e dispersão; backtest mês a mês, matriz previu × veio, tabela por antecedência (erro, só DECOMP, viés, direção certa).

---

## 4. Hydro Inflow Similarity

### 4.1 Páginas e ordem da história
| Página | Seção | O que responde |
|---|---|---|
| `index.html` | h2 **ENA por subsistema** (4 gráficos + details tabela mês a mês) | Quanto vai chegar de água, M+0 (mês em curso) a M+12, com faixa p10–p90. |
| | details h2 **Anos similares ao regime atual** | Os 5 anos de ENSO mais parecidos e onde a recomposição merece peso. |
| | h2 **2026 ao lado dos anos similares** | Trajetória jul–jun contra os similares ou os El Niños fortes. |
| | h2 **Os anos similares no histórico** | ENA de cada período úmido (nov–abr). |
| | h2 **Contribuição de cada bacia** | GWmed acima/abaixo da MLT por bloco ou bacia. |
| | h2 **Camada de El Niño forte** | Desvio histórico da persistência nos El Niños fortes; Niño 3.4 relativo. |
| | h2 **Modelos-sombra 2026/27**, h2 **Desempenho do modelo-v1**, h2 **Rodadas** | Variantes T2/T7, CRPSS por antecedência, registro das rodadas. |
| `clima.html` | Leitura de hoje (+ 14 índices em tabela) · Previsão oficial do ENSO (CPC/NOAA) · Os índices, um a um · Fontes | O estado do clima. |
| `fundamentos.html` | c1 O normal mudou … c8 As outras variáveis · c9 Do diagnóstico ao modelo | Por que o clima entra (ou não) no número. |
| `metodologia.html` | texto + `metodologia.json` | — |

### 4.2 Entradas
Só visão (nenhuma conta no navegador): recorte do SE (Agregado | SE-sul | SE-resto), recorte da tabela (Visão geral,
SE-sul, SE-resto, SE, Sul, Nordeste, Norte), subsistema da trajetória, anos de comparação (Anos similares | El Niños
fortes), chaves **Dispersão** e **ENA armazenável**, destaque do histórico (similares, El Niño forte, La Niña forte;
mais de um), subsistema e detalhe das bacias (Blocos | Bacias), Niño 3.4 (Só 2026 | Com anos similares). Em
`fundamentos.html`: fase (evento | seguinte), regime (El Niño forte, moderado, La Niña fraca, forte), subsistema.

### 4.3 Contas
Nenhuma no navegador: "contas no Python, desenho no JS". A página só escolhe a **atualização com o mês em curso**
(`atualizacao.previsoes`, h = 0) quando existe; senão a rodada mensal (`rodada.previsoes`). Horizonte H_MAX = 12.

### 4.4 Dados
`/dados/hydro_inflow_similarity/produto.json` (index): `rodada{id, emissao, tipo, versao, registrada_em,
insumos{ultimo_mes_ena, nino34_rel_3m, regime_enso, hashes}, previsoes[]{nome (SE, SE-sul, SE-resto, S, NE, N), alvo, h,
media, p10, p50, p90, anomalia_gw}, sombra[]{modelo T2|T7, nome, h, media, p10, p90}, vies_el_nino_forte{ativa, ativa_3m,
ativa_mes, por_nome{sub:{direcao, media, minimo, maximo, positivos, eventos}}}}`, `atualizacao{mes, dias, ate,
previsoes[]}`, `observado{meses[], parcial[], pct{sub:[]}, gw, bacias}`, `similares{anos[]{ano, mes, n, dn, distancia},
por_nome{sub:[{h, alvo, media, minimo, maximo, anos{ano: %}}]}}`, `similares_desempenho[]{nome, recorte, ref, crpss,
ic05, ic95}`, `umido`, `trajetorias{ano_atual, fortes[], anos{ano:{parcial[], sub:[]}}}`, `contribuicao{sub:{BACIA:[]}}`,
`mlt_sub{sub:[12]}`, `enso{meses, mensal, tres_meses}`, `enso_similares`, `habilidade{sub:{h[], crpss[], ic05[], ic95[]}}`,
`rodadas[]{id, emissao, tipo, registrada_em, versao, regime, nino3m}`.
`clima.json` (clima.html): `indices{id:{ultimo_mes, valor, tres_meses, variacao_3m, percentil, serie, medido, parecidos,
tabela}}` (14 índices), `anos_similares`, `cpc_fases`, `cpc_forca`. `fundamentos.json`: `anual, normais, umido_anual,
umido_blocos, bacias_fase, fortes, trajetorias, memoria, correlacao_set, oni_seguinte, pesos_t, compostos, anos_fase,
blocos_eventos, blocos_neutros`.

### 4.5 Saídas
- 4 gráficos 520 × 250 (x = meses observados + projetados, y = % MLT): realizado, mês parcial (círculo), modelo-v1 (média) com faixa p10–p90, recomposição dos similares tracejada, 100% MLT; resumo de cada um.
- Tabela mês a mês (modelo-v1 e similares, % MLT); trajetória 1040 × 300 (jul–jun, com a dispersão e a ENA armazenável opcionais); barras do período úmido por ano; anomalia por bacia em GWmed; tabela do viés El Niño forte; Niño 3.4; tabela dos modelos-sombra; CRPSS por antecedência; tabela de rodadas.

---

## 5. Mercado e Research (não existem no app)
- Não há páginas, contas nem dados no app para eles.
- Na 08: `funcoes/mkt.js` gera tudo internamente, com semente fixa (`semente(20261115)`): 60 dias úteis de histórico,
  o pregão até 14:30 e um gerador que cria um negócio a cada 1–4 s (telas Candles, Curva, Negócios, Fonte).
  `funcoes/res.js` gera cenários de exemplo (`gerarExemplo`, semente fixa; esperado, superior, inferior,
  sensibilidades, versões semanais, ENA e armazenamento de partida) e compara com `window.DADOS.projecoes[].pld_esp`
  (SE/CO) e o piso/teto de `window.PD.meta`; o cadastro fica em `localStorage` `mesa.res.*`.
- Na 12: vêm de `QX.mkt`, `QX.res` (`10-exploracao/comum/dados.js`) e `Q12` (`dados12.js`; negócios por gerador com semente).
- Na 13: manter como **exemplo marcado** ("sem dados ainda") e de fora das contas das outras funções.

---

## 6. Comparação com a 12 (contra o app)

### Bandeiras
- **Perdeu**: a página **Relato do DECOMP** inteira (a única entrada da função: relatos CCEE/ONS, GF_band, PLD mín./máx.,
  execuções, probabilidade, "Muda de cor se…", memória de cálculo e CSV); as trajetórias de ENA (15 de 2.000 + ECMWF)
  e a **Composição do GSF**; os fundamentos ENA/GSF/PLD com faixa LI–LS; a evolução por rodada (6/12/todas, cor/GSF/PLD);
  a faixa 2015–2026; o adicional; a calibração e a comparação com persistência, ano anterior e teto.
- **Inventou**: horizonte até mai/27 (o app tem `modelo.horizonte` = 6: M+1…M+6, nov/26–abr/27 na rodada de 15/11);
  15 séries com **nome de ano histórico e peso desigual** (12%, 10%…): no app são índices das 2.000 séries do NEWAVE,
  escolhidas por mês e por cenário, com **peso igual** (`selecao.alvos[mes][cen].series`); "teste de 46 meses
  jan/23–out/26, acerto 83%, erro do GSF 0,031" (o app tem `desempenho.acerto_por_h` por horizonte, `n_previsoes`,
  `n_decks`, `cobertura_li_ls` e não mede erro do GSF); "O que mudou desde 08/11 ▲7 p.p." (no app, a mudança está na
  grade de rodadas); "Por que Verde" em texto.
- **Números**: a 12 usa o adicional em R$/100 kWh fixo (`QX.band.adicional`, Amarela 1,885); o app lê
  `adicional_vigente` em R$/MWh e divide por 10. O "gatilho R$ 229" da 12 é digitado; no app sai das zonas de cor de
  cada mini (`limites_x` e GSF de cada série).

### Risk Lab DESSEM
- **Perdeu**: o **Simulador** inteiro (DECOMP digitável, janela 7/14/30/60, premissas editáveis por tipo de dia,
  sensibilidade de ponta, Resumo para a mesa com direção, faixa 10–90%, de onde vem e alertas, dias do mês + CSV) e o
  **Desempenho** (backtest por antecedência, matriz previu × veio, onde errou); no acompanhamento, a decomposição do
  desvio em **vale / ponta / demais horas** (o coração da função), a contribuição por tipo de dia, os perfis com outras
  variáveis (carga líquida, demanda, MMGD), o mapa de calor, os indicadores por ano, as horas no piso por hora e os
  mecanismos do vale; os períodos do gráfico do nível (revisão, mês, 3 meses, ano, todo).
- **Inventou**: "hoje × amanhã" (o app mostra os dias até `referencia.ultimo_dia`, inclusive os calculados e ainda não
  publicados, sem recorte "amanhã"); "horas no teto"; "como cada revisão viu as semanas de novembro" (o app só tem o
  DECOMP vigente de cada semana: `revisoes`, `semanas_perfil[].decomp_media`); "máximo da ponta" por dia (o app guarda
  mín. e máx. horário do dia em `dias_nivel`).

### Pricing Descolamento
- **Inventou**: curva de **5 anos (2027–2031)**: o app só aceita o horizonte do deck (`meta.horizonte`, ~13 meses);
  uma **curva da mesa pré-preenchida** e "▲▼ contra a mesa" (o app abre vazio); o resultado como **estimativa
  proporcional ao SE** (`descNE × SE/SE_mesa × sazDesc`): no app é a conta não linear com piso e perfil horário por
  cenário (`calcular`); "compra = justo" e "venda = máximo da faixa"; a venda ancorada com **"os outros meses
  compensam, a média do ano não muda"** (`vendaMes` da 12): no app a venda de cada mês é máx(modelo, histórico) e o
  produto é a média por horas, então a âncora sobe a venda do ano; choque fixo de +10 em tabela pronta.
- **Perdeu**: semestre/trimestre na mesma grade com avisos (média divergente, SE abaixo do piso); sazonalidade plana ×
  histórica; NE | N e Descolamento | PLD implícito; tabela por produto com % de horas travadas e "Copiar tabela";
  gráfico mensal com a dica do porquê (trava, k, sobra/folga, realizado, extremos); detalhe por ano climático; choque
  digitável (R$ ou %, atalhos ±10/±30) com Δ por ano e semestre; realizado em grade ano/sem/tri/mês com ▲▼ e posição;
  Fundamentos do deck (9 minis + tabela modelo × realizado); a política de cotação (âncora, p/α/λ por lado, Conservador),
  "Fechar o ano", "Mostrar justo", "Conferir o ano", descritivo do produto e o **backtest** da cotação.
- **Números** (ilustração: contas do app rodadas sobre a cópia fictícia do lab, SE plano em R$ 225): NE 2027 justo
  −24,98 (faixa −41,11 a −15,45), N −18,92; Conservador: compra −41,11, venda −15,45 sem âncora e −12,77 com âncora
  (3 meses ancorados). A 12 mostra NE −39,90 (−61 a −12,40), N −32,80, compra −39,90, venda −12,40: forma e regra
  diferentes, não só valor. Refazer com os JSON reais quando a leitura for liberada.

### Hydro Inflow Similarity
- **Inventou**: **chuva de hoje por bacia** (mm por hora, acumulado × normal): o app não tem precipitação; "anos
  parecidos com média ponderada = previsão": no app a previsão é o **modelo-v1 (persistência ajustada; o clima não entra
  no número)** e os similares são uma recomposição à parte, tracejada; "▲17 p.p. contra a rodada anterior" (o app não
  compara rodadas em número; `rodadas` é só registro); "tendência até mar/27".
- **Perdeu**: SE-sul e SE-resto; o mês em curso pela atualização (`atualizacao`, h = 0); horizonte até M+12 (a 12 vai
  até mai/27); similares com desempenho (onde merecem peso); trajetórias e dispersão; ENA armazenável; período úmido
  histórico; contribuição por bacia (GW); camada de El Niño forte; modelos-sombra; CRPSS; os 14 índices e a previsão do
  CPC (`clima.json`); os 9 capítulos dos fundamentos.
- **Números**: a 12 dá SE/CO dez/26 = 85% (64–108). Na cópia do lab, no formato do app, SE dez/26 = 108,4% (78,5–142,3)
  e nov/26 parcial = 140,2%; os valores da 12 vêm de `QX.hyd`, sem ligação com `previsoes`.

---

## 7. Recomendação para o hub (13)

Princípio: a **Mesa** mostra, por função, a resposta que o app já calcula (mesmos campos e contas); cada função abre
nas abas abaixo, na ordem da história do app. As contas `*_conta.js` entram sem alteração (scripts copiados para a 13,
com `fetch` dos JSON reais ou um `dados.js` gerado a partir deles). Mercado e Research ficam como exemplo marcado.

### Bandeiras · abas: **Projeção · Cenários e GSF · Relato do DECOMP · Histórico e desempenho**
1. Projeção: painel M+1…M+6 (`projecoes[].prob`, `gsf_esp`, `pld_esp`, `cor_li`, `cor_ls`, `anunciada`) → ábaco → fundamentos ENA/GSF/PLD (`insumos`).
2. Cenários e GSF: botões Esperado/Seco/Úmido; trajetórias (`selecao`) e cascata (`calculo_gsf_cenarios`, `fatores`).
3. Relato do DECOMP: entradas à mão (mês, GF_band, PLD mín./máx., arquivos, PLD manual) com `ContaRelato.calcular/memoria`.
4. Histórico e desempenho: rodadas (`rodadas`, botões 6/12/todas e cor/GSF/PLD), faixa 2015+ (`historico`), adicional, `desempenho`.
- **Bloco na Mesa**: M+1 e M+2 com a cor mais provável e a chance (`prob`), a oficial quando anunciada; mini barra empilhada das 6 cores; apoio: GSF · PLD de M+1 e "acerto M+1 = `acerto_por_h.modelo[0]` (`n_previsoes` previsões)".

### Risk Lab DESSEM · abas: **Hoje e mês · Simulador · Perfis · Desempenho**
1. Hoje e mês: nível dia a dia × DECOMP vigente (`dias_nivel`, `revisoes`, períodos) → desvio por bloco (`desvio_mensal`, `dias_blocos`) → contribuição por tipo de dia (`contribuicao`).
2. Simulador: mês, DECOMP (+ "vigente" = `referencia[0].decomp_vigente`), janela, premissas, sensibilidade, Resumo para a mesa (`ContaSimulador.resumo`), dias + CSV.
3. Perfis: perfil dia a dia, calor, perfil por mês do ano, horas no piso, indicadores, mecanismos.
4. Desempenho: `backtest`, `confianca`, `desempenho`, onde errou (`premissas_mensal`).
- **Entradas à mão**: submercado (uma escolha para a função toda, não por bloco), DECOMP do simulador.
- **Bloco na Mesa**: PLD médio do último dia SE/CO (`dias_nivel.SE` última linha) e o desvio contra o DECOMP; mini 14 dias com o DECOMP em degraus; apoio: desvio do mês até agora (`desvio_mensal` parcial: delta, vale, ponta) e "M+1 previsto R$ x, desconto/prêmio, faixa 10–90%" (`resumo` com as premissas padrão e o DECOMP vigente).

### Pricing Descolamento · abas: **Descolamento · Compra e venda · Realizado e fundamentos · Metodologia**
1. Descolamento: curva do SE (grade do app, horizonte do deck, avisos, plana × histórica, colar do Excel, preencher, limpar) → grade do previsto (NE | N, Descolamento | PLD) → gráfico mensal → tabela por produto → choque.
2. Compra e venda: a **mesma curva** (recomendo uma chave só, em vez das duas do app, e dizer isso na tela) → política (Conservador, âncora, avançado) → cotação compacta (Fechar o ano, Mostrar justo) → resumo → backtest.
3. Realizado e fundamentos: `historico_periodos` em grade, `fund_periodos`, capítulos de `fundamentos.json`.
- **Entradas à mão**: a curva do SE (no topo da função, sempre visível), NE | N, unidade do choque.
- **Bloco na Mesa**: depende da curva. Sem curva: "Informe a curva do SE" com atalho para preencher o ano. Com curva: por ano do horizonte, NE e N justos com a faixa (`agregar`) e compra/venda do Conservador (`cotarProduto`); apoio: % de horas travadas do NE e o realizado do último ano (`historico_periodos`).

### Hydro Inflow Similarity · abas: **ENA · Similares e El Niño · Clima · Desempenho e rodadas**
1. ENA: 4 subsistemas (com SE agregado/sul/resto), mês em curso + M+1…M+12, tabela mês a mês.
2. Similares e El Niño: similares (e onde merecem peso), trajetória, período úmido, contribuição por bacia, camada El Niño forte, sombra.
3. Clima: `clima.json` (leitura de hoje, CPC, índices).
4. Desempenho e rodadas: `habilidade`, `rodadas` (metodologia e fundamentos por link ou tecla M).
- **Bloco na Mesa**: SE, S, NE e N do mês em curso (`atualizacao`, h = 0, com os dias observados) e de M+1 (`media`, faixa `p10`–`p90`), barras contra 100% MLT; apoio: regime ENSO e Niño 3.4 de 3 meses (`rodada.insumos`) e a direção da camada El Niño forte quando ativa.

### Mercado e Research
Blocos na Mesa com o selo "exemplo, sem dados", gerados como na 08 (`mkt.js`, `res.js`). Não misturar com os números reais.

### Erros da 12 a não repetir
Curvas fora do horizonte do deck; resultados "proporcionais" no lugar das contas; pesos e nomes de séries inventados;
chuva por bacia; similares como previsão; venda ancorada que preserva a média; "amanhã", teto e revisões futuras do
DECOMP que o app não tem.
