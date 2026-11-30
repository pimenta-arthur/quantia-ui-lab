/* Variante 10 · Exploração de UX · dados comuns (FICTÍCIOS, fixos, sem contas).
   Só para comparar interfaces: os números são coerentes entre si e com a 08, mas não saem de nenhum modelo.
   Uso: window.QX (somente leitura). */
window.QX = {
  rodada: { data: "15/11/26 06:10", anterior: "08/11/26", deck: "NEWAVE out/26", ecmwf: "01/11" },

  // ---------- funções do app (para a navegação e a página inicial) ----------
  funcoes: [
    { cod: "BAND", nome: "Bandeiras", longo: "Forecast Bandeiras", pergunta: "Qual vai ser a bandeira tarifária?", sinal: "dez/26 Verde 69%", detalhe: "Amarela 31% · primeira verde: dez/26", tom: "neutro" },
    { cod: "RISK", nome: "PLD diário", longo: "Risk Lab DESSEM", pergunta: "Onde está o PLD do dia e da semana?", sinal: "SE/CO 15/11 R$ 106,40", detalhe: "▼ 35,06 abaixo do DECOMP (141,46)", tom: "desce" },
    { cod: "NEN", nome: "Descolamento", longo: "Pricing Descolamento", pergunta: "Quanto o NE e o N descolam do SE?", sinal: "NE 2027 −R$ 39,90", detalhe: "N 2027 −R$ 32,80 · SE 2027 a R$ 225", tom: "neutro" },
    { cod: "HYD", nome: "Hidrologia", longo: "Hydro Inflow Similarity", pergunta: "Vai chover quanto nos próximos meses?", sinal: "ENA SE dez/26 85% MLT", detalhe: "▲ 17 p.p. vs. rodada out/26 · El Niño moderado", tom: "sobe" },
    { cod: "MKT", nome: "Mercado", longo: "Mercado BBCE", pergunta: "Quanto o mercado está pagando?", sinal: "SE dez/26 R$ 214,45", detalhe: "▲ 1,05 (+0,5%) no dia · 386 negócios", tom: "sobe" },
    { cod: "RES", nome: "Research", longo: "Cenários do research LP", pergunta: "O que o research espera para o preço?", sinal: "Esp. SE dez/26 R$ 186", detalhe: "▲ 5 vs 07/11 · faixa 156–227", tom: "neutro" },
  ],
  // notificações que "chegam" durante o dia no protótipo (sorteadas a cada ~30 s)
  novas: [
    { f: "MKT", nivel: "normal", texto: "Negócio de 20 MWm em dez/26 a R$ 215,10, acima do último" },
    { f: "RISK", nivel: "alto", texto: "PLD do SE/CO de amanhã (DESSEM) publicado: R$ 98,70, ▼ 7,70 contra hoje" },
    { f: "HYD", nivel: "normal", texto: "Chuva no Grande já passou do previsto para o dia (15,9 mm de 12,4 mm)" },
    { f: "BAND", nivel: "normal", texto: "Nova emissão do ECMWF disponível: rodada de bandeiras às 18h" },
    { f: "MKT", nivel: "alto", texto: "Spread NE − SE dez/26 abriu para −R$ 31,40" },
    { f: "RES", nivel: "normal", texto: "Research publicou nota sobre o cenário Seca no SE" },
  ],
  alertas: [
    { quando: "15/11 14:27", f: "MKT", nivel: "alto", texto: "SE jan/27 subiu 4,0% no dia (R$ 230,75, 28 negócios)" },
    { quando: "15/11 06:10", f: "BAND", nivel: "alto", texto: "Relato do DECOMP dá Amarela em dez/26 em 2 de 3 execuções; o modelo dá Verde 69%" },
    { quando: "15/11 06:10", f: "HYD", nivel: "normal", texto: "ENA do S em nov/26 está em 196% da MLT com 14 dias" },
    { quando: "14/11 16:45", f: "RES", nivel: "normal", texto: "Nova rodada do research: esperado SE/CO dez/26 sobe R$ 5 (181 → 186)" },
    { quando: "14/11 16:45", f: "NEN", nivel: "normal", texto: "Venda do NE 2027 ancorada no realizado em 3 de 12 meses" },
  ],

  // ---------- Forecast Bandeiras ----------
  band: {
    meses: ["nov/26", "dez/26", "jan/27", "fev/27", "mar/27", "abr/27", "mai/27"],
    oficial: [true, false, false, false, false, false, false],
    // probabilidade de cada cor (%), na ordem Verde, Amarela, Vermelha 1, Vermelha 2
    prob: [[0, 100, 0, 0], [69, 31, 0, 0], [91, 9, 0, 0], [100, 0, 0, 0], [100, 0, 0, 0], [78, 21, 1, 0], [52, 40, 8, 0]],
    gsf: [0.79, 0.88, 0.97, 1.02, 1.04, 0.95, 0.89],
    pld: [214, 165, 132, 110, 98, 141, 188],
    gatilho: [null, 229, 268, null, null, 205, 172],  // PLD acima do qual a cor piora (null = verde com qualquer preço)
    anterior: [[0, 100, 0, 0], [62, 38, 0, 0], [84, 16, 0, 0], [100, 0, 0, 0], [93, 7, 0, 0], [71, 28, 1, 0], [45, 44, 11, 0]],   // variações de uma série (~7 p.p.) por vez
    cenarios: [   // por cenário hidrológico, mês a mês (dez a mai): ENA do SIN % MLT, GSF e PLD
      { nome: "Esperado", ena: [86, 91, 95, 97, 98, 96], gsf: [0.88, 0.97, 1.02, 1.04, 0.95, 0.89], pld: [165, 132, 110, 98, 141, 188] },
      { nome: "Seco (P10)", ena: [68, 72, 76, 80, 82, 80], gsf: [0.81, 0.86, 0.90, 0.93, 0.86, 0.80], pld: [242, 228, 205, 190, 236, 279] },
      { nome: "Úmido (P90)", ena: [108, 114, 118, 120, 116, 112], gsf: [0.97, 1.08, 1.12, 1.13, 1.04, 0.98], pld: [96, 72, 61, 61, 88, 120] },
    ],
    adicional: { Verde: 0, Amarela: 1.885, "Vermelha 1": 4.463, "Vermelha 2": 7.877 },   // R$ por 100 kWh
    desempenho: { acerto: 83, meses: 46, erroGsf: 0.031 },
  },

  // ---------- Pricing Descolamento (NE e N contra o SE) ----------
  nen: {
    produtos: ["2027", "1S27", "2S27", "2028", "2029", "2030"],
    se: [225, 214, 236, 203, 192, 181],     // curva do SE informada (R$/MWh)
    seOrigem: ["informado", "derivado", "derivado", "informado", "informado", "informado"],
    ne: { justo: [-39.9, -52.3, -27.4, -31.2, -24.8, -19.6], min: [-61, -78, -44, -52, -43, -37], max: [-12.4, -19, -6, -9, -5, -3] },
    n: { justo: [-32.8, -44.1, -21.6, -25.0, -19.9, -15.7], min: [-55, -70, -38, -46, -38, -32], max: [-8.1, -14, -3, -6, -3, -2] },
    realizado: { anos: ["2021", "2022", "2023", "2024", "2025"], ne: [-8.2, -41.5, -36.9, -22.4, -29.7], n: [-5.1, -30.2, -28.8, -16.0, -21.3] },
    choque: { rs: 10, ne: [-1.8, -2.4, -1.2, -1.5, -1.3, -1.1], n: [-1.5, -2.1, -0.9, -1.2, -1.0, -0.9] },   // Δ do descolamento (R$/MWh) com SE +10: proporcional ao SE do produto, a mesma regra da estimativa da curva (SE maior, descolamento mais negativo)
    // curva do SE em 5 anos, com abertura por semestre, trimestre e mês (como a página original: vale o nível mais
    // específico informado; os outros saem dele, em cinza). saz = fator de cada mês sobre a média do ano (soma 12).
    curva: {
      anos: ["2027", "2028", "2029", "2030", "2031"],
      ano: [225, 203, 192, 181, 175],
      informado: { "2027": { "1S": 214, "jan": 230.75 } },   // exemplo: 2027 tem o 1º semestre e janeiro informados
      saz: [1.03, 0.94, 0.88, 0.86, 0.92, 1.00, 1.04, 1.07, 1.10, 1.09, 1.05, 1.02],
      meses: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
      descNE: [-39.9, -31.2, -24.8, -19.6, -16.0],   // descolamento justo por ano (R$/MWh)
      descN:  [-32.8, -25.0, -19.9, -15.7, -12.9],
      faixaNE: [[-61, -12.4], [-52, -9], [-43, -5], [-37, -3], [-33, -2]],
      faixaN:  [[-55, -8.1], [-46, -6], [-38, -3], [-32, -2], [-29, -1]],
      // descolamento por mês (NE e N), fator sobre o do ano: mais forte no período úmido do Norte (fev–mai)
      sazDesc: [1.05, 1.35, 1.45, 1.40, 1.25, 0.95, 0.75, 0.65, 0.60, 0.70, 0.85, 1.00],
    },
    compraVenda: { ne2027: { compra: -39.9, venda: -12.4 }, n2027: { compra: -32.8, venda: -8.1 } },
  },

  // ---------- PLD diário (Risk Lab DESSEM) ----------
  risk: {
    hoje: "15/11/26", decompSemana: { SE: 141.46, S: 141.46, NE: 96.20, N: 118.30 }, revisao: "RV2 (14/11 a 20/11)",
    dias: ["02/11", "03/11", "04/11", "05/11", "06/11", "07/11", "08/11", "09/11", "10/11", "11/11", "12/11", "13/11", "14/11", "15/11"],
    media: { SE: [152, 168, 171, 160, 149, 131, 118, 126, 139, 143, 128, 117, 110, 106.4],
             S:  [152, 168, 171, 160, 149, 131, 118, 126, 139, 143, 128, 117, 110, 106.4],
             NE: [ 94, 101, 104,  98,  92,  80,  71,  75,  83,  88,  77,  69,  64, 61.2],
             N:  [118, 130, 133, 124, 116, 101,  92,  97, 108, 111,  99,  91,  86, 83.5] },
    ponta: { SE: [298, 341, 352, 318, 290, 244, 212, 230, 268, 281, 239, 214, 198, 189.7] },
    horaSE: [62.4, 58.1, 57.3, 57.3, 57.3, 60.2, 74.5, 88.3, 96.1, 102.7, 108.4, 112.9, 115.6, 118.2, 121.0, 123.4, 129.8, 141.2, 172.5, 189.7, 176.3, 151.8, 112.6, 84.9],
    piso: 57.31, teto: 785.27,
  },

  // ---------- Hidrologia (ENA por submercado, % da MLT) ----------
  hyd: {
    subs: ["SE/CO", "S", "NE", "N"],
    nov: { obs: [78, 196, 61, 70], dias: 14 },                       // novembro parcial, 14 dias
    meses: ["dez/26", "jan/27", "fev/27", "mar/27", "abr/27", "mai/27"],
    prev: { "SE/CO": [85, 88, 92, 95, 96, 98], S: [104, 97, 94, 100, 110, 116], NE: [70, 74, 80, 85, 88, 90], N: [80, 84, 88, 92, 95, 98] },
    p10:  { "SE/CO": [64, 67, 71, 74, 76, 79], S: [72, 69, 68, 74, 82, 88], NE: [48, 52, 57, 62, 66, 69], N: [59, 63, 66, 70, 73, 76] },
    p90:  { "SE/CO": [108, 112, 115, 118, 117, 118], S: [146, 133, 126, 130, 141, 148], NE: [94, 99, 104, 108, 110, 111], N: [102, 106, 110, 114, 116, 119] },
    rodadaAnterior: { "SE/CO": [68, 75, 84, 90, 93, 96], S: [96, 92, 91, 98, 106, 112], NE: [66, 71, 78, 83, 87, 89], N: [77, 82, 86, 91, 94, 97] },
    enso: { fase: "El Niño moderado", nino34: 1.49, tendencia: "enfraquecendo até mar/27" },
    similares: ["1997", "2015", "1965", "1991", "1972"],
    chuvaHoje: [   // mm até as 22h: observado, previsto no dia
      { bacia: "Grande", sub: "SE", obs: 15.9, prev: 12.4 }, { bacia: "Paranaíba", sub: "SE", obs: 8.8, prev: 10.1 },
      { bacia: "Tietê", sub: "SE", obs: 4.6, prev: 7.6 }, { bacia: "Paranapanema", sub: "SE", obs: 6.9, prev: 6.2 },
      { bacia: "Iguaçu", sub: "S", obs: 1.5, prev: 4.3 }, { bacia: "São Francisco", sub: "NE", obs: 3.2, prev: 5.8 },
      { bacia: "Tocantins", sub: "N", obs: 11.4, prev: 9.0 },
    ],
  },

  // ---------- Mercado (BBCE, SE) ----------
  mkt: {
    hora: "14:30", produtos: [
      { p: "dez/26", tipo: "Mês", ult: 214.45, var: 1.05, neg: 386, mwm: 3726, min: 211.8, max: 216.2 },
      { p: "jan/27", tipo: "Mês", ult: 230.75, var: 8.88, neg: 28, mwm: 410, min: 221.0, max: 231.5 },
      { p: "fev/27", tipo: "Mês", ult: 205.10, var: -0.40, neg: 12, mwm: 160, min: 203.9, max: 206.0 },
      { p: "1T27", tipo: "Trimestre", ult: 212.00, var: 2.10, neg: 19, mwm: 240, min: 209.5, max: 212.4 },
      { p: "2T27", tipo: "Trimestre", ult: 188.00, var: -1.20, neg: 7, mwm: 95, min: 187.0, max: 189.9 },
      { p: "Cal 27", tipo: "Ano", ult: 226.10, var: 1.60, neg: 54, mwm: 820, min: 224.0, max: 226.8 },
      { p: "Cal 28", tipo: "Ano", ult: 203.00, var: 0.00, neg: 4, mwm: 60, min: 202.5, max: 203.4 },
    ],
    intradiaDez: [213.4, 213.1, 213.6, 214.0, 213.8, 214.4, 215.1, 215.6, 216.2, 215.4, 214.9, 214.2, 213.7, 213.2, 212.6, 211.8, 212.4, 213.0, 213.9, 214.1, 214.6, 214.3, 214.45],
    negocios: [
      { h: "14:30:01", p: "dez/26", preco: 214.45, mwm: 10 }, { h: "14:28:44", p: "Cal 27", preco: 226.10, mwm: 5 },
      { h: "14:27:50", p: "dez/26", preco: 214.30, mwm: 15 }, { h: "14:26:12", p: "jan/27", preco: 230.75, mwm: 10 },
      { h: "14:22:07", p: "dez/26", preco: 214.60, mwm: 5 },
    ],
  },

  // ---------- Research LP (Morning Call) ----------
  res: {
    rodada: "14/11/26 16:45", anterior: "07/11/26", meses: ["dez/26", "jan/27", "fev/27", "mar/27", "abr/27", "mai/27"],
    esperado: { "SE/CO": [186, 158, 132, 121, 148, 205], S: [190, 160, 131, 118, 149, 211], NE: [168, 116, 77, 63, 113, 197], N: [176, 123, 82, 61, 108, 200] },
    deltaAnt: { "SE/CO": [5, 3, 2, 1, 2, 2], S: [5, 3, 3, 1, 2, 2], NE: [5, 3, 2, 0, 2, 2], N: [5, 3, 1, 1, 2, 2] },
    cenariosSE: [
      { nome: "Esperado", tipo: "Base", data: "14/11", v: [186, 158, 132, 121, 148, 205] },
      { nome: "Superior", tipo: "Base", data: "14/11", v: [227, 199, 171, 160, 192, 262] },
      { nome: "Inferior", tipo: "Base", data: "14/11", v: [156, 126, 100, 89, 114, 164] },
      { nome: "Seca no SE −10% ENA", tipo: "Sensibilidade", data: "14/11", v: [197, 174, 149, 139, 169, 230] },
      { nome: "Carga +3%", tipo: "Sensibilidade", data: "07/11", v: [188, 163, 136, 127, 154, 213] },
    ],
    mercadoSE: [214, 222, 205, 209, 188, 188],
    partida: { "SE/CO": [25.8, 22.7], S: [72.0, 76.0], NE: [29.9, 39.0], N: [29.2, 28.0] },   // EAR % em 30/11/26 e 30/11/25
  },

  // ---------- fundamentos do Descolamento (trecho, para testar a leitura) ----------
  fundNen: [
    { t: "O que é o descolamento", p: ["O NE e o N descolam do SE quando a transmissão entre as regiões chega ao limite: a energia barata do Norte e do Nordeste não consegue subir, e o preço lá cai em relação ao SE.", "Isso acontece mais nas horas de muito vento e sol e no período úmido do Norte."] },
    { t: "Quando acontece", p: ["Em 2022 e 2023, o NE ficou descolado em mais de 40% das horas do ano. Em 2021, com o SE caro e os reservatórios baixos, quase nunca."] },
    { t: "Do diagnóstico ao modelo", p: ["O modelo parte do preço do SE informado pela mesa, estima a chance de cada hora estar descolada e a intensidade do descolamento, e soma por produto."] },
  ],

  // ---------- metodologia e fundamentos (trecho, para testar a leitura) ----------
  met: [
    { t: "A regra da bandeira", p: ["Por volta do dia 25 de cada mês, a ANEEL anuncia a bandeira do mês seguinte. A decisão usa as projeções do PMO do ONS para aquele mês, e não valores realizados. Dois números entram na conta: o GSF, que mede quanto as hidrelétricas geram em relação à garantia física, e o PLD gatilho.", "O índice X = PLD gatilho × máx(0, 1 − GSF) decide a cor. Quanto mais baixo o GSF e mais alto o preço, mais cara a bandeira. Com GSF acima de 0,96, a bandeira é verde com qualquer preço."] },
    { t: "De onde vêm os cenários", p: ["Partimos das 2.000 séries hidrológicas do NEWAVE e escolhemos, para cada mês, as 15 mais parecidas com a previsão de chuva do ECMWF. Cada série escolhida vira um caminho possível de GSF e de PLD.", "O cenário esperado é a média das 15 séries; o seco e o úmido são os percentis 10 e 90."] },
    { t: "Probabilidade de cada cor", p: ["A probabilidade de uma cor é a parcela das 15 séries que cai na faixa daquela cor no ábaco. Com 15 séries, cada série vale cerca de 7 pontos percentuais.", "Por isso uma mudança de 62% para 69% de uma rodada para a outra significa uma série a mais caindo no verde: é um sinal, mas pequeno."] },
    { t: "Como foi testado", p: ["Reconstruímos 46 meses de projeção só com a informação disponível em cada data. A cor mais provável acertou a bandeira oficial em 83% dos meses; o erro médio do GSF projetado foi de 0,031."] },
  ],
};
