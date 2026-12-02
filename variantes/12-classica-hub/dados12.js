/* Variante 12 · Clássica hub · dados das abas que vão além da Visão (FICTÍCIOS, fixos).
   Complementa window.QX (../10-exploracao/comum/dados.js, compartilhado: não editar) sem repetir o que já está lá.
   Os valores foram gerados uma vez com semente fixa e escritos aqui; batem com os resumos de QX
   (mesmos meses, rodada 15/11/26, médias e probabilidades). Os negócios do dia (mkt) saem de um gerador com semente fixa,
   no fim do arquivo. Uso: window.Q12 (somente leitura). */
window.Q12 = {
  ficticio: true,

  // ---------- Bandeiras ----------
  band: {
    // fronteira Verde | Amarela de cada mês (dez/26 a mai/27): X = PLD × (1 − GSF) acima deste valor piora a cor.
    // Passa pelo PLD gatilho do esperado (QX.band.gatilho); em fev e mar/27 (GSF > 0,96) vale a de dez/26.
    // Amarela | Vermelha 1 = 2 × L1; Vermelha 1 | Vermelha 2 = 3,2 × L1.
    L1: [27.48, 8.04, 27.48, 27.48, 10.25, 18.92],
    // as 15 séries hidrológicas do NEWAVE escolhidas pela semelhança com o ECMWF (ano da série e peso em %, soma 100).
    // ena (% MLT do SIN), gsf, pld (R$/MWh) e cor (0 Verde, 1 Amarela, 2 Vermelha 1, 3 Vermelha 2), de dez/26 a mai/27.
    // Média ponderada = QX.band.cenarios[0]; soma dos pesos por cor = QX.band.prob.
    series: [
      {ano:"1997", peso:12, ena:[93, 91, 93, 97, 95, 106], gsf:[0.91, 0.99, 1.02, 1.03, 0.94, 0.95], pld:[147, 108, 101, 111, 127, 214], cor:[0, 0, 0, 0, 0, 0]},
      {ano:"2015", peso:10, ena:[94, 89, 102, 94, 102, 112], gsf:[0.92, 0.95, 1.04, 1.02, 0.97, 0.97], pld:[183, 120, 130, 91, 162, 229], cor:[0, 0, 0, 0, 0, 0]},
      {ano:"1965", peso:9, ena:[73, 83, 98, 97, 84, 87], gsf:[0.81, 0.92, 1.02, 1.05, 0.88, 0.84], pld:[183, 129, 104, 110, 111, 154], cor:[1, 1, 0, 0, 1, 1]},
      {ano:"1991", peso:9, ena:[90, 92, 97, 100, 98, 102], gsf:[0.91, 0.96, 1.03, 1.06, 0.94, 0.93], pld:[147, 115, 108, 108, 162, 205], cor:[0, 0, 0, 0, 0, 0]},
      {ano:"1972", peso:8, ena:[72, 97, 91, 95, 88, 79], gsf:[0.8, 1, 1.01, 1.03, 0.91, 0.81], pld:[187, 156, 123, 97, 140, 241], cor:[1, 0, 0, 0, 1, 2]},
      {ano:"1983", peso:8, ena:[91, 92, 92, 98, 105, 106], gsf:[0.91, 0.99, 1, 1.03, 0.98, 0.96], pld:[141, 128, 115, 74, 180, 261], cor:[0, 0, 0, 0, 0, 0]},
      {ano:"1953", peso:7, ena:[89, 93, 89, 99, 102, 83], gsf:[0.9, 0.98, 1, 1.05, 0.96, 0.81], pld:[136, 121, 104, 114, 132, 118], cor:[0, 0, 0, 0, 0, 1]},
      {ano:"2009", peso:7, ena:[87, 87, 96, 93, 107, 103], gsf:[0.89, 0.97, 1.02, 1.04, 0.99, 0.94], pld:[107, 178, 95, 73, 134, 220], cor:[0, 0, 0, 0, 0, 0]},
      {ano:"1979", peso:6, ena:[79, 87, 94, 102, 100, 87], gsf:[0.83, 0.95, 1.03, 1.06, 0.98, 0.84], pld:[222, 153, 78, 66, 143, 143], cor:[1, 0, 0, 0, 0, 1]},
      {ano:"2004", peso:6, ena:[90, 96, 99, 94, 106, 111], gsf:[0.89, 0.99, 1.04, 1.02, 0.99, 0.96], pld:[176, 107, 76, 123, 114, 184], cor:[0, 0, 0, 0, 0, 0]},
      {ano:"1957", peso:5, ena:[77, 95, 91, 97, 102, 85], gsf:[0.83, 0.98, 1, 1.05, 0.97, 0.83], pld:[202, 128, 133, 94, 121, 129], cor:[1, 0, 0, 0, 0, 1]},
      {ano:"1946", peso:5, ena:[96, 90, 93, 101, 104, 82], gsf:[0.93, 0.97, 1.02, 1.06, 0.96, 0.81], pld:[118, 167, 137, 92, 175, 124], cor:[0, 0, 0, 0, 0, 1]},
      {ano:"2012", peso:4, ena:[94, 92, 98, 94, 85, 89], gsf:[0.91, 0.96, 1.01, 1.03, 0.88, 0.84], pld:[201, 144, 138, 113, 117, 150], cor:[0, 0, 0, 0, 1, 1]},
      {ano:"1934", peso:3, ena:[78, 91, 91, 97, 107, 84], gsf:[0.83, 0.97, 1, 1.04, 0.99, 0.83], pld:[217, 140, 113, 105, 143, 126], cor:[1, 0, 0, 0, 0, 1]},
      {ano:"2000", peso:1, ena:[86, 89, 91, 96, 76, 84], gsf:[0.89, 0.95, 1, 1.04, 0.84, 0.82], pld:[160, 108, 124, 97, 162, 119], cor:[0, 0, 0, 0, 2, 1]},
    ],
    // teste histórico: 46 meses (jan/23 a out/26). of = bandeira oficial; g = GSF verificado; gp = GSF projetado 1 mês antes;
    // h1, h2, h3 = [cor mais provável, chance em %] projetada 1, 2 e 3 meses antes. Cores: 0 Verde … 3 Vermelha 2.
    // Acerto em 1 mês = 38 de 46 (83%), erro médio do GSF = 0,031 (QX.band.desempenho).
    antes: [0, 0, 0],   // out, nov e dez/22 (para a regra "repetir a bandeira atual")
    historico: [
      {m:"jan/23", of:0, g:0.99, gp:0.98, h1:[0, 57], h2:[0, 71], h3:[0, 84]},
      {m:"fev/23", of:0, g:1.04, gp:1.07, h1:[0, 69], h2:[0, 81], h3:[0, 48]},
      {m:"mar/23", of:0, g:1.04, gp:0.99, h1:[0, 72], h2:[0, 56], h3:[0, 48]},
      {m:"abr/23", of:0, g:1.05, gp:1.1, h1:[0, 81], h2:[0, 55], h3:[0, 78]},
      {m:"mai/23", of:0, g:1.06, gp:1.11, h1:[0, 86], h2:[0, 79], h3:[0, 53]},
      {m:"jun/23", of:0, g:0.99, gp:0.98, h1:[0, 67], h2:[0, 77], h3:[0, 66]},
      {m:"jul/23", of:0, g:0.95, gp:0.97, h1:[0, 74], h2:[0, 66], h3:[0, 47]},
      {m:"ago/23", of:0, g:0.93, gp:0.97, h1:[0, 65], h2:[0, 65], h3:[0, 55]},
      {m:"set/23", of:0, g:0.98, gp:0.94, h1:[0, 90], h2:[0, 71], h3:[0, 88]},
      {m:"out/23", of:0, g:0.97, gp:0.98, h1:[0, 86], h2:[0, 93], h3:[1, 47]},
      {m:"nov/23", of:0, g:1, gp:1.02, h1:[0, 73], h2:[0, 71], h3:[0, 47]},
      {m:"dez/23", of:0, g:1, gp:1.05, h1:[0, 76], h2:[0, 78], h3:[0, 63]},
      {m:"jan/24", of:0, g:1.02, gp:1.05, h1:[0, 84], h2:[0, 65], h3:[0, 82]},
      {m:"fev/24", of:0, g:1.02, gp:1.04, h1:[0, 90], h2:[0, 80], h3:[0, 56]},
      {m:"mar/24", of:0, g:0.99, gp:1.03, h1:[0, 75], h2:[0, 57], h3:[0, 54]},
      {m:"abr/24", of:0, g:1.02, gp:1, h1:[0, 67], h2:[0, 85], h3:[0, 74]},
      {m:"mai/24", of:0, g:1.01, gp:0.99, h1:[0, 77], h2:[0, 94], h3:[0, 70]},
      {m:"jun/24", of:0, g:0.94, gp:0.97, h1:[0, 68], h2:[0, 83], h3:[0, 67]},
      {m:"jul/24", of:1, g:0.86, gp:0.87, h1:[0, 45], h2:[0, 55], h3:[0, 63]},
      {m:"ago/24", of:0, g:1.01, gp:0.95, h1:[0, 90], h2:[0, 62], h3:[0, 84]},
      {m:"set/24", of:3, g:0.73, gp:0.76, h1:[1, 62], h2:[1, 55], h3:[1, 52]},
      {m:"out/24", of:2, g:0.83, gp:0.8, h1:[2, 60], h2:[1, 48], h3:[1, 50]},
      {m:"nov/24", of:1, g:0.85, gp:0.88, h1:[1, 81], h2:[2, 53], h3:[2, 52]},
      {m:"dez/24", of:0, g:1, gp:1.02, h1:[1, 59], h2:[1, 50], h3:[1, 51]},
      {m:"jan/25", of:0, g:1.02, gp:0.98, h1:[0, 64], h2:[0, 62], h3:[0, 67]},
      {m:"fev/25", of:0, g:0.95, gp:0.92, h1:[0, 56], h2:[0, 64], h3:[0, 56]},
      {m:"mar/25", of:0, g:0.98, gp:0.95, h1:[0, 95], h2:[0, 93], h3:[0, 68]},
      {m:"abr/25", of:0, g:1.01, gp:0.95, h1:[0, 76], h2:[0, 92], h3:[0, 58]},
      {m:"mai/25", of:1, g:0.88, gp:0.83, h1:[0, 56], h2:[0, 45], h3:[0, 48]},
      {m:"jun/25", of:2, g:0.78, gp:0.79, h1:[2, 57], h2:[1, 54], h3:[1, 50]},
      {m:"jul/25", of:2, g:0.82, gp:0.77, h1:[2, 67], h2:[2, 71], h3:[1, 48]},
      {m:"ago/25", of:3, g:0.74, gp:0.72, h1:[2, 61], h2:[2, 58], h3:[2, 49]},
      {m:"set/25", of:3, g:0.72, gp:0.69, h1:[3, 81], h2:[3, 70], h3:[2, 46]},
      {m:"out/25", of:2, g:0.81, gp:0.8, h1:[2, 59], h2:[2, 73], h3:[2, 58]},
      {m:"nov/25", of:2, g:0.8, gp:0.79, h1:[2, 59], h2:[2, 53], h3:[2, 68]},
      {m:"dez/25", of:1, g:0.85, gp:0.87, h1:[2, 59], h2:[2, 47], h3:[2, 48]},
      {m:"jan/26", of:0, g:0.94, gp:0.96, h1:[0, 72], h2:[0, 77], h3:[0, 52]},
      {m:"fev/26", of:0, g:0.94, gp:0.99, h1:[0, 86], h2:[0, 94], h3:[0, 68]},
      {m:"mar/26", of:0, g:1.05, gp:1.09, h1:[0, 94], h2:[0, 65], h3:[0, 82]},
      {m:"abr/26", of:0, g:1.05, gp:1.08, h1:[0, 95], h2:[0, 63], h3:[0, 75]},
      {m:"mai/26", of:0, g:0.97, gp:1.01, h1:[0, 82], h2:[0, 55], h3:[0, 77]},
      {m:"jun/26", of:1, g:0.84, gp:0.8, h1:[0, 48], h2:[0, 63], h3:[0, 50]},
      {m:"jul/26", of:1, g:0.84, gp:0.89, h1:[1, 61], h2:[1, 72], h3:[0, 56]},
      {m:"ago/26", of:2, g:0.81, gp:0.83, h1:[2, 64], h2:[1, 63], h3:[1, 49]},
      {m:"set/26", of:2, g:0.82, gp:0.8, h1:[2, 56], h2:[2, 79], h3:[2, 60]},
      {m:"out/26", of:1, g:0.84, gp:0.88, h1:[2, 59], h2:[2, 63], h3:[2, 53]},
    ],
  },

  // ---------- PLD diário ----------
  risk: {
    // PLD horário (R$/MWh), 00h a 23h. Hoje = 15/11/26 (SE/CO = QX.risk.horaSE); amanhã = 16/11/26 (DESSEM publicado).
    // S e SE/CO acoplados nos dois dias. Médias: hoje SE 107,19 (a média oficial do dia, QX.risk.media, é 106,40),
    // NE 61,20, N 83,50; amanhã SE 98,70, NE 59,80, N 78,40.
    hora: {
      hoje: {
        "SE": [62.4, 58.1, 57.3, 57.3, 57.3, 60.2, 74.5, 88.3, 96.1, 102.7, 108.4, 112.9, 115.6, 118.2, 121, 123.4, 129.8, 141.2, 172.5, 189.7, 176.3, 151.8, 112.6, 84.9],
        "S": [62.4, 58.1, 57.3, 57.3, 57.3, 60.2, 74.5, 88.3, 96.1, 102.7, 108.4, 112.9, 115.6, 118.2, 121, 123.4, 129.8, 141.2, 172.5, 189.7, 176.3, 151.8, 112.6, 84.9],
        "NE": [57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 59.71, 59.87, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 60.51, 71.41, 83.71, 79.91, 72.61, 64.11, 57.31],
        "N": [59.98, 57.72, 57.31, 57.31, 57.31, 58.83, 66.34, 73.58, 77.68, 81.14, 84.14, 86.5, 87.92, 89.28, 90.75, 92.01, 95.37, 101.36, 117.79, 126.82, 119.79, 106.93, 86.34, 71.8],
      },
      amanha: {
        "SE": [61.53, 57.31, 57.31, 57.31, 57.31, 58.27, 71.04, 84.44, 91.82, 95.98, 98.19, 100.58, 104.08, 109.01, 113.08, 114.08, 116.46, 123.47, 149.56, 167.76, 159.93, 138.78, 103.11, 78.39],
        "S": [61.53, 57.31, 57.31, 57.31, 57.31, 58.27, 71.04, 84.44, 91.82, 95.98, 98.19, 100.58, 104.08, 109.01, 113.08, 114.08, 116.46, 123.47, 149.56, 167.76, 159.93, 138.78, 103.11, 78.39],
        "NE": [57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 57.31, 58.91, 68.51, 72.87, 75.71, 67.21, 60.41, 57.31],
        "N": [59.46, 57.31, 57.31, 57.31, 57.31, 57.8, 64.31, 71.13, 74.89, 77.01, 78.14, 79.36, 81.14, 83.65, 85.73, 86.24, 87.45, 91.02, 104.32, 113.59, 109.6, 98.82, 80.65, 68.05],
      },
    },
    // horas no piso e no teto antes de hoje: de 01/11 a 14/11 e no ano até 14/11
    horasMes: { piso: { SE: 38, S: 38, NE: 172, N: 89 }, teto: { SE: 0, S: 0, NE: 0, N: 0 } },
    horasAno: { piso: { SE: 812, S: 790, NE: 3104, N: 2236 }, teto: { SE: 6, S: 6, NE: 0, N: 2 } },
    // dois dias antes de QX.risk.dias, para fechar a semana da RV0 (31/10 a 06/11)
    diasAntes: { dias: ["31/10", "01/11"], SE: [148, 155], S: [148, 155], NE: [90, 93], N: [113, 117] },
    // semanas operativas de novembro e o DECOMP de cada revisão (R$/MWh)
    semanas: [
      { rv: "RV0", de: "31/10", ate: "06/11" }, { rv: "RV1", de: "07/11", ate: "13/11" }, { rv: "RV2", de: "14/11", ate: "20/11" },
      { rv: "RV3", de: "21/11", ate: "27/11" }, { rv: "RV4", de: "28/11", ate: "04/12" },
    ],
    // DECOMP de cada revisão para a própria semana, por submercado (RV2 = QX.risk.decompSemana)
    decomp: {
      RV0: { SE: 162.30, S: 162.30, NE: 104.50, N: 128.40 },
      RV1: { SE: 139.80, S: 139.80, NE: 92.10, N: 112.60 },
      RV2: { SE: 141.46, S: 141.46, NE: 96.20, N: 118.30 },
    },
    // como cada revisão viu as semanas seguintes, no SE/CO (null = semana que já tinha passado)
    visaoSE: {
      RV0: [162.30, 158.10, 150.20, 146.00, 144.00],
      RV1: [null, 139.80, 144.70, 142.10, 140.00],
      RV2: [null, null, 141.46, 137.90, 135.20],
    },
  },

  // ---------- Descolamento: referência do realizado para a venda ----------
  // descolamento mensal de referência do realizado (2021 a 2025, R$/MWh): a venda do mês nunca fica mais negativa que ele.
  // Com a curva de QX.nen.curva, a venda do NE 2027 se apoia no realizado em 3 de 12 meses (ago, set e out).
  nen: {
    ref: {
      NE: [-15.2, -20.4, -22.1, -21.3, -18.6, -13.9, -10.9, -5.2, -4.4, -5.3, -12.6, -14.8],
      N: [-12.1, -16.9, -18.0, -17.6, -15.3, -10.8, -6.3, -4.1, -4.6, -6.9, -9.9, -11.7],
    },
  },

  // ---------- Hidrologia ----------
  hyd: {
    // chuva de hoje (mm por hora), na ordem de QX.hyd.chuvaHoje. obs: 00h a 22h (soma = observado até 22h);
    // prev: 00h a 23h (soma = previsto no dia).
    chuvaHora: [
      { bacia: "Grande", obs: [0.5, 0.3, 0.3, 0.2, 0.4, 0.4, 0.1, 0.1, 0.1, 0.1, 0, 0.1, 0.2, 0.2, 0.3, 0.7, 1.5, 1.8, 0, 4, 3, 1.6, 0],
        prev: [0.1, 0.4, 0.3, 0.2, 0, 0.2, 0.1, 0.1, 0, 0.1, 0.1, 0.1, 0.1, 0.1, 0.3, 0.4, 0, 0, 1.9, 3.8, 1.7, 1.1, 0.9, 0.4] },
      { bacia: "Paranaíba", obs: [0.1, 0.2, 0, 0.3, 0.2, 0.1, 0.1, 0.1, 0.1, 0.1, 0, 0.1, 0.1, 0.1, 0.1, 0.4, 0, 1.1, 1.2, 1.5, 1.2, 1.2, 0.5],
        prev: [0.2, 0.2, 0, 0.1, 0.2, 0, 0.1, 0.1, 0, 0.1, 0, 0.1, 0.1, 0.1, 0.1, 0.2, 0.5, 1.4, 2, 1.8, 1.5, 1, 0, 0.3] },
      { bacia: "Tietê", obs: [0.1, 0.1, 0.1, 0, 0, 0, 0, 0, 0, 0, 0.1, 0.2, 0.5, 0.8, 1.1, 0.9, 0.6, 0, 0, 0.1, 0, 0, 0],
        prev: [0.3, 0.1, 0.3, 0, 0, 0.2, 0.1, 0.1, 0.1, 0.1, 0.2, 0, 0, 0, 1.6, 0, 2.1, 1.1, 0.5, 0.3, 0.2, 0.1, 0.1, 0.1] },
      { bacia: "Paranapanema", obs: [0.1, 0.2, 0.2, 0.1, 0.1, 0.1, 0, 0, 0, 0, 0.1, 0.1, 0.1, 0.2, 0.4, 0.7, 0.8, 2, 1.1, 0, 0.4, 0.2, 0],
        prev: [0.1, 0.1, 0.1, 0.1, 0.2, 0.1, 0, 0, 0, 0, 0, 0, 0.1, 0.2, 0, 1, 0.7, 1.1, 1.1, 0.5, 0.4, 0.2, 0.1, 0.1] },
      { bacia: "Iguaçu", obs: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.1, 0.1, 0.2, 0.2, 0.6, 0.2, 0.1, 0, 0, 0],
        prev: [0.1, 0.1, 0.1, 0.1, 0, 0.1, 0, 0, 0, 0, 0, 0.1, 0.1, 0.3, 0.5, 0.5, 0, 1, 0.7, 0.3, 0.2, 0.1, 0, 0] },
      { bacia: "São Francisco", obs: [0, 0, 0, 0, 0, 0.1, 0, 0, 0, 0, 0, 0.1, 0.1, 0.2, 0.3, 0.5, 0.5, 0.9, 0.3, 0, 0.1, 0.1, 0],
        prev: [0.1, 0, 0.1, 0.1, 0.1, 0.1, 0, 0, 0, 0, 0, 0.1, 0.2, 0.4, 0.4, 0.6, 1.3, 1.2, 0.6, 0.4, 0, 0.1, 0, 0] },
      { bacia: "Tocantins", obs: [0.2, 0.3, 0.3, 0.1, 0.1, 0.3, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.4, 0.8, 1.4, 0, 2.2, 2.3, 1.2, 0.7, 0.3, 0.1],
        prev: [0, 0.2, 0.1, 0.1, 0.2, 0, 0.1, 0, 0.1, 0.1, 0.1, 0.1, 0.2, 0.3, 0.9, 1.3, 1.8, 1.4, 0, 1.7, 0, 0, 0.2, 0.1] },
    ],
    // novembro por bacia (mm por dia): obs de 01 a 15/11 (15/11 = até 22h); prev de 01 a 30/11 (ECMWF de 01/11); normal = média de novembro
    mes: [
      { bacia: "Grande", normal: 190, obs: [9.2, 7.4, 8.1, 4.7, 0.1, 5.2, 6.5, 6.3, 2.7, 4.4, 3.1, 0, 0.2, 6.6, 15.9],
        prev: [3.3, 5.7, 7.2, 0.3, 0.1, 7.9, 0.1, 3.5, 7.2, 3.6, 0.3, 3.7, 7.6, 4.1, 12.4, 4.5, 5.9, 8.1, 0.1, 6.1, 8.4, 0.1, 5.5, 0.3, 8.7, 5.5, 4.7, 0.1, 5.5, 0.4] },
      { bacia: "Paranaíba", normal: 200, obs: [3.7, 0, 8.1, 0.2, 7.8, 6.7, 2.3, 3.2, 4, 8.6, 0.2, 5.2, 10.4, 0.1, 8.8],
        prev: [6, 7.8, 0.1, 4.3, 4.2, 4.3, 3.6, 4.1, 3.3, 0.1, 0.6, 7.3, 5.7, 0.2, 10.1, 9.7, 0.4, 0.6, 3.8, 6.5, 7.4, 6.8, 7, 0.3, 7.9, 4.6, 7.4, 0.4, 0.5, 7.4] },
      { bacia: "Tietê", normal: 150, obs: [4.2, 7.4, 4.4, 8.2, 0, 2.6, 4.3, 0.3, 3.1, 2.9, 2.5, 5.8, 2.3, 0, 4.6],
        prev: [2.9, 5.6, 0.2, 4.9, 0, 2.2, 4, 5.9, 0.4, 5.8, 3.7, 4.8, 3.1, 0.1, 7.6, 2.3, 0.3, 2.5, 4.3, 5.9, 0.2, 2.8, 0.2, 2.9, 6.5, 2.4, 0.1, 2.4, 0.4, 5.6] },
      { bacia: "Paranapanema", normal: 140, obs: [3.8, 0.4, 1.8, 5, 0.1, 4.4, 5.4, 8.3, 0.2, 8, 5.1, 6.9, 6.1, 0.2, 6.9],
        prev: [4, 2.7, 5.1, 0.3, 5, 0, 4.6, 0.3, 4.3, 5.8, 3, 6.2, 3.1, 5, 6.2, 0.1, 3.2, 0.4, 0.3, 0.1, 0, 4.6, 4.9, 2.9, 2.6, 3.1, 0.3, 0.4, 2.5, 6] },
      { bacia: "Iguaçu", normal: 170, obs: [18.4, 0.2, 17.5, 7.8, 27.4, 35.2, 26, 23.1, 0.2, 8.7, 31.6, 0.5, 0.2, 26.4, 1.5],
        prev: [7.6, 0, 4.4, 0.7, 6.8, 11.3, 11.9, 8.6, 0.4, 5.3, 6.5, 4.4, 6.8, 5.4, 4.3, 0, 0.4, 7.8, 0.2, 5.3, 0.7, 0.9, 4.5, 0.4, 13.1, 0.6, 11.9, 0.9, 0.2, 8.9] },
      { bacia: "São Francisco", normal: 160, obs: [1.6, 5.5, 3.8, 1.9, 0.2, 0.1, 0.1, 4.4, 0.2, 0.3, 5.9, 0.1, 0.1, 0.1, 3.2],
        prev: [2.1, 4.4, 4.4, 5, 0.2, 1.9, 5.4, 4.4, 3, 2.5, 2.7, 3.3, 1.9, 0.1, 5.8, 3.6, 0.3, 4.5, 5.6, 4.3, 2.8, 4.9, 0.2, 5, 4.7, 0.2, 0.1, 0.4, 4.4, 6] },
      { bacia: "Tocantins", normal: 180, obs: [7.6, 2.9, 0, 3.5, 0.2, 7.8, 0.4, 6.7, 0, 8.4, 0.4, 6.6, 0.3, 6.6, 11.4],
        prev: [4.5, 4.1, 0.3, 2.5, 0.2, 7.1, 0.5, 0.3, 4.9, 4.6, 4.3, 6.5, 5.5, 4.1, 9, 5.4, 0.4, 0.5, 6.5, 0.4, 4.7, 4.5, 3.1, 0.4, 4.1, 7.5, 6.5, 3.1, 6.5, 3.3] },
    ],
    // índices climáticos: Niño 3.4 de jan/26 a nov/26 e previsão de dez/26 a mai/27 (com faixa p10–p90)
    enso: {
      meses: ["jan/26", "fev/26", "mar/26", "abr/26", "mai/26", "jun/26", "jul/26", "ago/26", "set/26", "out/26", "nov/26"],
      obs: [-0.3, -0.1, 0.1, 0.3, 0.5, 0.7, 0.9, 1.1, 1.25, 1.4, 1.49],
      prev: [1.45, 1.32, 1.10, 0.82, 0.55, 0.30],
      p10: [1.20, 1.00, 0.75, 0.40, 0.10, -0.20],
      p90: [1.70, 1.60, 1.45, 1.20, 1.00, 0.80],
    },
    indices: [
      { nome: "Dipolo do Índico", atual: 0.42, prev: [0.35, 0.22, 0.10, 0.05, 0.00, -0.05], efeito: "positivo fraco: um pouco mais de chuva no Sul" },
      { nome: "Atlântico Norte tropical", atual: 0.35, prev: [0.38, 0.40, 0.42, 0.40, 0.35, 0.30], efeito: "quente: puxa a chuva para o norte e tira do Nordeste" },
      { nome: "Atlântico Sul, costa do Sudeste", atual: 0.60, prev: [0.55, 0.50, 0.45, 0.40, 0.35, 0.30], efeito: "quente: mais umidade para o Sudeste no verão" },
      { nome: "Oscilação Antártica", atual: -0.80, prev: [-0.60, -0.40, -0.20, 0.00, 0.10, 0.10], efeito: "negativa: frentes frias chegam mais ao norte" },
    ],
    chuvaOut2026: 104,   // chuva de outubro/26 no SIN, % da normal
    // anos parecidos (QX.hyd.similares): peso na previsão (%), Niño 3.4 em novembro e chuva de outubro (% da normal)
    similares: [
      { ano: "1997", peso: 26, nino: 2.3, chuvaOut: 118 }, { ano: "2015", peso: 24, nino: 2.4, chuvaOut: 92 },
      { ano: "1965", peso: 19, nino: 1.6, chuvaOut: 109 }, { ano: "1991", peso: 17, nino: 1.2, chuvaOut: 96 },
      { ano: "1972", peso: 14, nino: 1.5, chuvaOut: 101 },
    ],
    // ENA (% MLT) de dez a mai em cada ano parecido, na ordem acima; a média ponderada dá QX.hyd.prev
    enaSimilares: {
        "SE/CO": [[96, 99, 102, 104, 106, 109], [75, 78, 78, 85, 88, 86], [101, 99, 108, 108, 108, 107], [74, 81, 83, 86, 86, 89], [76, 81, 86, 91, 89, 94]],
        "S": [[128, 119, 116, 119, 130, 138], [74, 69, 70, 76, 85, 90], [112, 104, 98, 106, 121, 123], [100, 90, 91, 92, 106, 112], [103, 101, 95, 104, 108, 116]],
        "NE": [[92, 96, 100, 104, 105, 110], [58, 59, 70, 77, 76, 81], [75, 80, 82, 86, 96, 92], [57, 62, 71, 74, 79, 82], [56, 62, 69, 74, 75, 77]],
        "N": [[95, 96, 104, 104, 108, 112], [73, 77, 77, 82, 85, 89], [79, 85, 89, 96, 99, 99], [73, 80, 81, 87, 92, 93], [74, 76, 84, 87, 89, 90]],
    },
  },

  // ---------- Research ----------
  res: {
    // versões do research (horizonte dez/26 a mai/27). A última é QX.res.rodada; a penúltima é QX.res.anterior.
    // esperado por submercado (R$/MWh); a última = QX.res.esperado, e a diferença para a penúltima = QX.res.deltaAnt.
    versoes: [
      { data: "17/10/26 17:10", autor: "M. Costa", deck: "NEWAVE set/26", enaSE: 70, ear: 24.9, carga: 76900,
        nota: "Primeira versão do horizonte dez/26 a mai/27.", esperado: { "SE/CO": [181, 148, 124, 115, 145, 202], "S": [185, 150, 122, 112, 146, 208], "NE": [163, 104, 67, 56, 110, 194], "N": [171, 111, 73, 53, 105, 197] } },
      { data: "24/10/26 16:30", autor: "M. Costa", deck: "NEWAVE set/26", enaSE: 66, ear: 25.1, carga: 76900,
        nota: "ECMWF mais seco para dezembro: a ENA do SE/CO cai 4 p.p. e o esperado de dez/26 cai R$ 3.", esperado: { "SE/CO": [178, 146, 123, 115, 144, 200], "S": [182, 148, 121, 112, 145, 206], "NE": [159, 101, 66, 56, 109, 191], "N": [167, 108, 72, 53, 104, 194] } },
      { data: "31/10/26 18:05", autor: "R. Lima", deck: "NEWAVE out/26", enaSE: 72, ear: 25.4, carga: 77400,
        nota: "Deck NEWAVE de outubro e carga do PMO de novembro: o esperado sobe em todos os meses, R$ 9 em dez/26.", esperado: { "SE/CO": [187, 151, 127, 118, 148, 202], "S": [191, 153, 125, 115, 149, 208], "NE": [171, 108, 71, 60, 114, 194], "N": [179, 115, 77, 57, 109, 197] } },
      { data: "07/11/26 16:20", autor: "R. Lima", deck: "NEWAVE out/26", enaSE: 68, ear: 25.5, carga: 77400,
        nota: "Chuva da primeira semana de novembro abaixo do previsto no SE/CO: o esperado de dez/26 cai R$ 6.", esperado: { "SE/CO": [181, 155, 130, 120, 146, 203], "S": [185, 157, 128, 117, 147, 209], "NE": [163, 113, 75, 63, 111, 195], "N": [171, 120, 81, 60, 106, 198] } },
      { data: "14/11/26 16:45", autor: "M. Costa", deck: "NEWAVE out/26", enaSE: 85, ear: 25.8, carga: 79030,
        nota: "Carga de dezembro revista para cima (+2,1%, calor); a ENA maior (85% da MLT) segura parte da alta: esperado de dez/26 sobe R$ 5.", esperado: { "SE/CO": [186, 158, 132, 121, 148, 205], "S": [190, 160, 131, 118, 149, 211], "NE": [168, 116, 77, 63, 113, 197], "N": [176, 123, 82, 61, 108, 200] } },
    ],
    // cadastro de cenários (exemplo inicial; o navegador guarda as edições). v = SE/CO de dez/26 a mai/27 (QX.res.cenariosSE)
    cadastro: [
      { nome: "Esperado", tipo: "Base", data: "14/11/26", v: [186, 158, 132, 121, 148, 205], autor: "M. Costa", quando: "14/11/26 16:45",
        premissas: "Média das séries condicionadas ao ECMWF; ENA do SE/CO em 85% da MLT em dez/26; carga do PMO com +2,1% em dez/26" },
      { nome: "Superior", tipo: "Base", data: "14/11/26", v: [227, 199, 171, 160, 192, 262], autor: "M. Costa", quando: "14/11/26 16:45",
        premissas: "ENA no percentil 10 das séries (seco); mesma carga do esperado" },
      { nome: "Inferior", tipo: "Base", data: "14/11/26", v: [156, 126, 100, 89, 114, 164], autor: "M. Costa", quando: "14/11/26 16:45",
        premissas: "ENA no percentil 90 das séries (úmido); mesma carga do esperado" },
      { nome: "Seca no SE −10% ENA", tipo: "Sensibilidade", data: "14/11/26", v: [197, 174, 149, 139, 169, 230], autor: "M. Costa", quando: "14/11/26 16:45",
        premissas: "ENA do SE/CO 10% abaixo do esperado em todos os meses; demais submercados iguais ao esperado" },
      { nome: "Carga +3%", tipo: "Sensibilidade", data: "07/11/26", v: [188, 163, 136, 127, 154, 213], autor: "R. Lima", quando: "07/11/26 16:20",
        premissas: "Carga do SIN 3% acima do PMO, de dez/26 a mai/27; hidrologia do esperado" },
    ],
  },
};

/* ---------- Mercado: todos os negócios do dia (gerador com semente fixa) ----------
   Para cada produto de QX.mkt.produtos: o número de negócios, o volume (MWm), o mínimo, o máximo e o último batem com QX;
   dez/26 segue QX.mkt.intradiaDez; os cinco últimos negócios do dia são QX.mkt.negocios. Hora: 10:00 a 14:30:01. */
(function () {
  const Q = window.QX; if (!Q) return;
  let s = 151126; const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  const r05 = v => Math.round(v * 20) / 20, seg = t => { const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, x = t % 60; return [h, m, x].map(n => String(n).padStart(2, "0")).join(":"); };
  const aSeg = h => { const [a, b, c] = h.split(":").map(Number); return a * 3600 + b * 60 + c; };
  const T0 = 10 * 3600, T1 = aSeg("14:22:00"), TAM = [5, 5, 5, 5, 10, 10, 10, 10, 15, 15, 20, 25, 30];
  const fixos = Q.mkt.negocios, todos = [];
  Q.mkt.produtos.forEach(p => {
    const fx = fixos.filter(n => n.p === p.p), n = p.neg - fx.length;
    const ts = Array.from({ length: n }, () => T0 + Math.floor(rnd() * (T1 - T0))).sort((a, b) => a - b);
    const ab = p.ult - p.var;
    const L = ts.map((t, i) => {
      let alvo;
      if (p.p === "dez/26") { const v = Q.mkt.intradiaDez, x = (t - T0) / (aSeg("14:30:00") - T0) * (v.length - 1), i0 = Math.floor(x); alvo = v[i0] + (v[Math.min(i0 + 1, v.length - 1)] - v[i0]) * (x - i0) + (rnd() - 0.5) * 0.3; }
      else alvo = ab + (p.ult - ab) * (i + 1) / n + (rnd() - 0.5) * (p.max - p.min) * 0.8;
      return { t, p: p.p, preco: Math.min(p.max, Math.max(p.min, r05(alvo))), mwm: TAM[Math.floor(rnd() * TAM.length)] };
    });
    if (!fx.length && L.length) L[L.length - 1].preco = p.ult;
    // o mínimo e o máximo do dia aparecem em algum negócio
    const iMin = L.reduce((b, x, i) => x.preco < L[b].preco ? i : b, 0), iMax = L.reduce((b, x, i) => x.preco > L[b].preco ? i : b, 0);
    if (L.length > 2) { L[iMin === L.length - 1 ? 0 : iMin].preco = p.min; L[iMax === L.length - 1 || iMax === iMin ? Math.floor(L.length / 2) : iMax].preco = p.max; }
    fx.forEach(f => L.push({ t: aSeg(f.h), p: p.p, preco: f.preco, mwm: f.mwm }));
    // volume do dia: acerta a soma de MWm (múltiplos de 5, e o resto num negócio só)
    let dif = p.mwm - L.reduce((t, x) => t + x.mwm, 0), k = 0;
    const livres = L.filter(x => !fx.some(f => aSeg(f.h) === x.t));
    while (Math.abs(dif) >= 5 && k < 100000) { const x = livres[k++ % livres.length]; if (dif > 0) { x.mwm += 5; dif -= 5; } else if (x.mwm > 5) { x.mwm -= 5; dif += 5; } }
    if (dif) livres[0].mwm += dif;
    todos.push(...L);
  });
  todos.sort((a, b) => b.t - a.t);
  window.Q12.mkt = { negocios: todos.map(x => ({ h: seg(x.t), seg: x.t, p: x.p, preco: x.preco, mwm: x.mwm })) };
})();
