/* funcoes/risk.js · PLD diário (Risk Lab DESSEM) · variante 14
 * Dados reais lidos de ../13-classica-hub-app/dados/risk_lab_dessem/ e a conta do simulador do app, sem alteração
 * (window.ContaSimulador: resumo, diasMes). As regras de página que alimentam a conta (premissa padrão da janela,
 * desconto único de 12 meses, ponta = DECOMP + prêmio, sensibilidade no p90) seguem a lógica da variante 13.
 * Abas: Hoje e mês · Simulador · Desempenho. */
(function () {
"use strict";
const { n, sn, pct, esc, rot, dataBr, ddmm, dh, seta, ok, diasEntre, hojeIso, csv } = Q.u;
const D = {};
const K = ["dias_perfil", "estado", "referencia", "dias_nivel", "desvio_mensal", "dias_blocos", "calendario", "confianca", "backtest", "janela_padrao", "premissas_janelas", "ref_fora", "estresse", "desempenho", "sensibilidade", "piso_hist", "ponta_janelas", "revisoes"];
const SUBS = [["SE", "SE/CO"], ["S", "S"], ["NE", "NE"], ["N", "N"]];
const SUBN = { SE: "SE/CO", S: "S", NE: "NE", N: "N" };
const TIPOS = ["útil", "sábado", "domingo/feriado"];
const tg = t => ` <span class="tag">${t}</span>`;
const DIR = { desconto: "desconto", neutro: "neutro", "prêmio": "prêmio" };
const linha = r => ({ data: r[0], med: r[1], dec: r[2], piso: r[3], hpiso: r[4], tipo: r[5], min: r[6], max: r[7] });
const dias = sub => (D.dias_nivel[sub] || []).map(linha);
const ultimo = sub => { const L = D.dias_nivel[sub] || []; return L.length ? linha(L[L.length - 1]) : null; };
const meses = sub => D.desvio_mensal.filter(r => r.sub === sub).sort((a, b) => (a.mes < b.mes ? -1 : 1));
const calculado = d => D.estado.calculados && d >= D.estado.calculados[0] && d <= D.estado.calculados[1];
const quando = () => ({ data: D.estado.ultimo_deck, prazo: 1, rotulo: "Último deck do DESSEM" });
const frHtml = () => Q.frescor(D.estado.ultimo_deck, 1, "Último deck do DESSEM").html;
const origemBase = `<h4>De onde vem</h4><p>Risk Lab DESSEM do app: PLD horário dos decks do DESSEM (publicado pela CCEE até ${"{pub}"}; os dias depois disso são calculados do deck pela regra da CCEE) e DECOMP vigente de cada semana operativa.</p>`;
const origem = extra => origemBase.replace("{pub}", D.estado ? dataBr(D.estado.ultimo_publicado) : "—") +
  `<p>Arquivos: <code>dados/risk_lab_dessem/dias_nivel.json</code>, <code>desvio_mensal.json</code>, <code>dias_blocos.json</code> (rodada de ${D.estado ? dh(D.estado.gerado_em) : "—"}, modelo ${D.estado ? esc(D.estado.modelo) : "—"}).</p>${extra || ""}`;

/* ---------------- simulador: regras de página em volta de ContaSimulador (sem alteração) ---------------- */
let CONTA = null;
const conta = () => CONTA || (CONTA = window.ContaSimulador.criar(8, 4));
function premPadrao(jan) {
  const J = D.premissas_janelas[jan];
  return Object.fromEntries(TIPOS.map(t => [t, { horas_piso: J[t].horas_piso, frac_fora: D.ref_fora && D.ref_fora[t] && D.ref_fora[t].valor != null ? D.ref_fora[t].valor : J[t].frac_fora, premio_ponta: J[t].premio_ponta }]));
}
function premioEf(t, k, Dm, prem) {
  const P90 = D.sensibilidade.preco;
  if (k === "sens" && t !== "útil") return premioEf(t, "ponta", Dm, prem);
  if (k === "sens" && P90 != null) return P90 - Dm;
  return k === "ponta" ? prem[t].premio_ponta : D.estresse[t][k];
}
const premios = (k, Dm, prem) => Object.fromEntries(TIPOS.map(t => [t, premioEf(t, k, Dm, prem)]));
const SIM = { mes: null, dec: null, jan: null };
function simular(mes, Dm, jan) {
  const c = D.calendario.find(x => x.mes === mes), prem = premPadrao(jan);
  const R = conta().resumo(D, c, Dm, prem, premios("ponta", Dm, prem), premios("sens", Dm, prem), D.sensibilidade.pct, false);
  const diasM = conta().diasMes(c, Dm, prem, premios("ponta", Dm, prem), premios("sens", Dm, prem), D.sensibilidade.pct);
  return { c, R, prem, diasM };
}
const mesPadrao = () => (D.calendario.find(x => !x.rv0_publicada) || D.calendario[0]).mes;
const decVigente = () => Math.round(D.referencia[0].decomp_vigente);

/* ---------------- detalhe de um dia e de um mês (paridade com o inspetor da 08: hora a hora, revisão, blocos) ---------------- */
const VALE_H = [8, 9, 10, 11, 12, 13, 14, 15], PONTA_H = [18, 19, 20, 21], HORAS = [...Array(24).keys()];
const DSEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"], diaSem = s => DSEM[new Date(s + "T12:00:00Z").getUTCDay()];
const inicioSemana = d => { const t = new Date(d + "T12:00:00Z"); const k = (t.getUTCDay() + 1) % 7; t.setUTCDate(t.getUTCDate() - k); return t.toISOString().slice(0, 10); };
const somaDias = (s, k) => { const t = new Date(s + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };
const rvDe = ini => { const r = (D.revisoes || []).find(x => x[0] === ini); return r ? { rv: r[1], pmo: r[2] } : null; };
const perfilDia = (sub, d) => (D.dias_perfil[sub] || {})[d.slice(0, 7)] ? D.dias_perfil[sub][d.slice(0, 7)].find(x => x.data === d) : null;
const mediaH = (pld, hs) => hs.reduce((a, h) => a + pld[h], 0) / hs.length;
function itemDia(sub, d) {
  const r = dias(sub).find(x => x.data === d); if (!r) return null;
  const b = (D.dias_blocos[sub] || []).find(x => x.data === d), hp = perfilDia(sub, d), sm = inicioSemana(d), rv = rvDe(sm), dv = r.med - r.dec;
  const demaisH = HORAS.filter(h => !VALE_H.includes(h) && !PONTA_H.includes(h)), cara = hp ? hp.pld.reduce((a, v, h) => (v > hp.pld[a] ? h : a), 0) : null;
  const emCurso = rv && D.estado && somaDias(sm, 6) >= D.estado.ultimo_deck;
  return { id: `risk:dia:${sub}:${d}`, titulo: `${dataBr(d)} (${diaSem(d)}) · ${SUBN[sub]}`, rota: "#risk/hoje",
    dica: `${dataBr(d)} ${SUBN[sub]}: R$ ${n(r.med, 1)} · desvio ${sn(dv, 1)}`,
    valor: `R$ ${n(r.med, 1)} <span class="stat-un">PLD médio do dia</span>`, quando: Q.frescor(d, 1, calculado(d) ? "Dia calculado do deck" : "Dia").html,
    chaves: [{ r: "Tipo de dia", v: r.tipo || "—" }, { r: "DESSEM médio", v: n(r.med, 1), forte: true }, { r: "DECOMP vigente", v: n(r.dec, 1) }, { r: "Desvio", v: `${seta(dv)} ${sn(dv, 1)}` },
      { r: "Vale no piso", v: `${r.hpiso} de 8 h`, d: `piso ${n(r.piso, 2)}` }, { r: "Mín. · máx.", v: `${n(r.min, 0)} · ${n(r.max, 0)}` }],
    resumo: `<p>${r.tipo ? r.tipo[0].toUpperCase() + r.tipo.slice(1) : "Dia"} ${diaSem(d)}: o PLD médio do DESSEM ficou ${n(Math.abs(dv), 1)} ${dv >= 0 ? "acima" : "abaixo"} do DECOMP vigente de R$ ${n(r.dec, 1)}${b ? ` (vale ${sn(b.vale, 1)}, ponta ${sn(b.ponta, 1)}, demais ${sn(b.demais, 1)})` : ""}; ${r.hpiso} das 8 horas do vale no piso.</p>
      <p>${rv ? `Semana operativa RV${rv.rv} (${ddmm(sm)}–${ddmm(somaDias(sm, 6))})${emCurso ? ", em curso" : ""}. ` : ""}${calculado(d) ? "PLD calculado do deck pela regra da CCEE (publicação oficial pendente)." : "PLD publicado pela CCEE."}</p>`,
    grafico: hp ? el => Q.grafico(el, { xs: HORAS, rotX: h => h % 6 === 0 ? `${h}h` : "", rotDica: h => `${h}h`, h: 150, titulo: "PLD hora a hora", legTitulo: "PLD hora a hora, R$/MWh",
      series: [{ nome: "DESSEM (vale, ponta, demais)", cor: "var(--s1)", tipo: "barra", v: hp.pld, corDe: (v, h) => VALE_H.includes(h) ? "var(--vale)" : PONTA_H.includes(h) ? "var(--ponta)" : "var(--demais)" }, { nome: "DECOMP", cor: "var(--ink-2)", v: HORAS.map(() => r.dec), tracejado: true }],
      refs: [{ v: r.piso, nome: "piso" }], casas: 1, fmtY: v => n(v, 0) }) : null,
    secoes: () => [
      ...(hp ? [{ titulo: "Por bloco de horas", tabela: { colunas: ["Bloco", "PLD médio", "Contribuição ao desvio"], casas: 1, linhas: [
          ["Vale 8h–15h", mediaH(hp.pld, VALE_H), b ? { h: sn(b.vale, 1) } : null], ["Ponta 18h–21h", mediaH(hp.pld, PONTA_H), b ? { h: sn(b.ponta, 1) } : null], ["Demais horas", mediaH(hp.pld, demaisH), b ? { h: sn(b.demais, 1) } : null]],
          total: ["Dia", r.med, b ? { h: sn(b.delta, 1) } : { h: sn(dv, 1) }] }, nota: `Hora mais cara: ${cara}h, R$ ${n(hp.pld[cara], 1)}. Contribuição = quanto as horas do bloco somam ao desvio do dia contra o DECOMP.` },
        { titulo: "Hora a hora", tabela: { colunas: ["Hora", "PLD", "− DECOMP", "Hora", "PLD", "− DECOMP"], casas: 1, linhas: HORAS.slice(0, 12).map(h => {
          const c = hh => [{ h: `${String(hh).padStart(2, "0")}h${VALE_H.includes(hh) ? tg("vale") : PONTA_H.includes(hh) ? tg("ponta") : ""}` }, hp.pld[hh], { h: sn(hp.pld[hh] - r.dec, 1) }];
          return [...c(h), ...c(h + 12)]; }), esq: [3] } }]
        : b ? [{ titulo: "Por bloco de horas", tabela: { colunas: ["Bloco", "Contribuição"], casas: 1, linhas: [["Vale 8h–15h", b.vale], ["Ponta 18h–21h", b.ponta], ["Demais horas", b.demais]], total: ["Desvio do dia", b.delta] }, nota: "Perfil horário deste dia fora da janela guardada (últimos meses)." }] : []),
    ],
    origem: origem(`<h4>Conta</h4><ol class="passos"><li>PLD do dia = média das 24 horas do DESSEM${calculado(d) ? " (calculado do CMO do deck pela regra da CCEE: entre o piso e o teto)" : " (publicado pela CCEE)"}.</li><li>Desvio = PLD do dia − DECOMP vigente na semana operativa (sábado a sexta): ${n(r.med, 1)} − ${n(r.dec, 1)} = <b>${sn(dv, 1)}</b>.</li><li>Contribuição de cada bloco = Σ(PLD da hora − DECOMP) das horas do bloco ÷ 24.</li></ol>
      <h4>Insumos</h4><dl class="det-dl"><dt>Submercado</dt><dd>${SUBN[sub]}</dd><dt>Semana operativa</dt><dd>${rv ? `RV${rv.rv} · ${dataBr(sm)} a ${dataBr(somaDias(sm, 6))}` : dataBr(sm)}</dd><dt>Piso do ano</dt><dd>${n(r.piso, 2)}</dd><dt>Situação</dt><dd>${calculado(d) ? "calculado do deck" : "publicado"}</dd></dl>`) };
}
function itemMes(sub, r) {
  const L = dias(sub).filter(x => x.data.slice(0, 7) === r.mes), B = Object.fromEntries((D.dias_blocos[sub] || []).filter(x => x.data.slice(0, 7) === r.mes).map(x => [x.data, x]));
  const pior = L.length ? L.reduce((a, x) => (Math.abs(x.med - x.dec) > Math.abs(a.med - a.dec) ? x : a)) : null;
  return { id: `risk:mes:${sub}:${r.mes}`, titulo: `Desvio de ${rot(r.mes)} · ${SUBN[sub]}`, rota: "#risk/hoje", dica: `${rot(r.mes)}: ${sn(r.delta, 1)}`,
    valor: `${seta(r.delta, 0.05)} ${sn(r.delta, 1)} <span class="stat-un">R$/MWh sobre o DECOMP</span>`, quando: frHtml(),
    chaves: [{ r: "DESSEM (PLD médio)", v: n(r.dessem, 1), forte: true }, { r: "DECOMP vigente", v: n(r.decomp, 1) }, { r: "Vale 8h–15h", v: sn(r.vale, 1) }, { r: "Ponta 18h–21h", v: sn(r.ponta, 1) }, { r: "Demais horas", v: sn(r.demais, 1) }, { r: "Dias", v: String(r.dias || L.length), d: r.parcial ? "mês em curso" : "mês fechado" }],
    resumo: `<p>DESSEM ${n(r.dessem, 1)} − DECOMP ${n(r.decomp, 1)} = <b>${sn(r.delta, 1)}</b>${r.parcial ? ` em ${r.dias} dias (realizado até o último deck)` : ""}. A ponta explica ${sn(r.ponta, 1)}, o vale ${sn(r.vale, 1)} e as demais horas ${sn(r.demais, 1)}.${pior ? ` Dia mais afastado: ${dataBr(pior.data)} (${sn(pior.med - pior.dec, 1)}).` : ""}</p>`,
    grafico: L.length > 1 ? el => Q.grafico(el, { xs: L.map(x => x.data), rotX: ddmm, h: 140, series: [{ nome: "Vale", cor: "var(--vale)", tipo: "pilha", v: L.map(x => B[x.data] ? B[x.data].vale : null) }, { nome: "Ponta", cor: "var(--ponta)", tipo: "pilha", v: L.map(x => B[x.data] ? B[x.data].ponta : null) }, { nome: "Demais", cor: "var(--demais)", tipo: "pilha", v: L.map(x => B[x.data] ? B[x.data].demais : null) }, { nome: "Desvio", cor: "var(--ink)", v: L.map(x => x.med - x.dec), larg: 1.4 }], casas: 1, fmtY: v => n(v, 0) }) : null,
    secoes: () => [{ titulo: "Dias do mês", tabela: { colunas: ["Dia", "Tipo", "PLD médio", "DECOMP", "Desvio", "Vale no piso"], esq: [1], casas: 1,
      linhas: L.slice().reverse().map(x => [{ h: `${ddmm(x.data)} ${diaSem(x.data)}${calculado(x.data) ? tg("calc.") : ""}` }, x.tipo || "—", x.med, x.dec, { h: sn(x.med - x.dec, 1) }, { h: `${x.hpiso} h` }]) },
      nota: "Desvio contra o DECOMP vigente na semana operativa de cada dia. Clique num dia no gráfico da tela para o hora a hora." }],
    origem: origem(`<h4>Conta</h4><ol class="passos"><li>Desvio do mês = PLD médio do DESSEM no mês − DECOMP vigente (média dos dias): ${n(r.dessem, 1)} − ${n(r.decomp, 1)} = <b>${sn(r.delta, 1)}</b>.</li><li>Cada bloco é a contribuição das suas horas para a média do mês: vale ${sn(r.vale, 1)} + ponta ${sn(r.ponta, 1)} + demais ${sn(r.demais, 1)} = ${sn(r.vale + r.ponta + r.demais, 1)}.</li></ol>`) };
}

/* ---------------- itens (o mesmo item na Mesa, na tela e na caixa de alertas) ---------------- */
function itemUltimo(sub) {
  const u = ultimo(sub), L = dias(sub).slice(-30), base = itemDia(sub, u.data);
  return { ...base, id: `risk:ultimo:${sub}`, titulo: `PLD médio do último dia · ${SUBN[sub]} · ${dataBr(u.data)}`,
    secoes: () => [...base.secoes(), { titulo: "Últimos 30 dias", tabela: { colunas: ["Dia", "PLD médio", "DECOMP", "Desvio", "Vale no piso", "Mín.", "Máx."], casas: 1,
      linhas: L.slice().reverse().map(r => [{ h: `${ddmm(r.data)} ${diaSem(r.data)}${calculado(r.data) ? tg("calc.") : ""}` }, r.med, r.dec, { h: sn(r.med - r.dec, 1) }, { h: `${r.hpiso} h` }, r.min, r.max]) } }],
    grafico: el => { const g1 = document.createElement("div"), g2 = document.createElement("div"); el.append(g1, g2); if (base.grafico) base.grafico(g1);
      Q.grafico(g2, { xs: L.map(r => r.data), rotX: ddmm, h: 120, series: [{ nome: "PLD médio (30 dias)", cor: "var(--s1)", v: L.map(r => r.med) }, { nome: "DECOMP", cor: "var(--ink-2)", tipo: "degrau", v: L.map(r => r.dec) }], casas: 1 }); } };
}
function itemDesvio(sub) {
  const ms = meses(sub), m = ms[ms.length - 1], ult = ms.slice(-12), base = itemMes(sub, m);
  return { ...base, id: `risk:desvio:${sub}`, dica: `${rot(m.mes)}${m.parcial ? ` até ${m.dias} dias` : ""}: ${sn(m.delta, 1)} (vale ${sn(m.vale, 1)}, ponta ${sn(m.ponta, 1)}, demais ${sn(m.demais, 1)})`,
    secoes: () => [{ titulo: "Últimos 12 meses", tabela: { colunas: ["Mês", "DECOMP", "DESSEM", "Desvio", "Vale", "Ponta", "Demais"], casas: 1,
        linhas: ult.slice().reverse().map(r => [{ h: `${rot(r.mes)}${r.parcial ? tg("parcial") : ""}` }, r.decomp, r.dessem, { h: sn(r.delta, 1) }, { h: sn(r.vale, 1) }, { h: sn(r.ponta, 1) }, { h: sn(r.demais, 1) }]) },
        grafico: el => Q.grafico(el, { xs: ult.map(r => r.mes), rotX: rot, h: 130, series: [{ nome: "Vale", cor: "var(--vale)", tipo: "pilha", v: ult.map(r => r.vale) }, { nome: "Ponta", cor: "var(--ponta)", tipo: "pilha", v: ult.map(r => r.ponta) }, { nome: "Demais", cor: "var(--demais)", tipo: "pilha", v: ult.map(r => r.demais) }, { nome: "Desvio", cor: "var(--ink)", v: ult.map(r => r.delta), pontos: true }], casas: 1 }) },
      ...base.secoes()] };
}
function itemSim(mes, Dm, jan) {
  const { c, R, prem, diasM } = simular(mes, Dm, jan), f = R.faixa_10_90, H = R.direcao_hist, E = R.erro_medio, ow = R.de_onde_vem;
  const an = `${c.h} ${c.h === 1 ? "mês" : "meses"} de antecedência`, nomeDir = DIR[R.direcao], N = diasM.length || 1;
  const pldMes = Math.max(diasM.reduce((a, x) => a + x.pld_dia, 0) / N, c.piso), confere = Math.abs(pldMes - R.pld_previsto) < 0.05;
  const estMes = Math.max(diasM.reduce((a, x) => a + x.pld_dia_esperado_com_pct, 0) / N, c.piso);
  const nU = diasM.filter(x => x._cod === "u").length, nS = diasM.filter(x => x._cod === "s").length;
  const pesos = [["vale no piso", ow.vpiso], ["outras horas", ow.fora], ["ponta", ow.ponta]].sort((a, b) => Math.abs(b[1].valor) - Math.abs(a[1].valor));
  const p12 = R.premio_ponta.media_12m, pj = R.premio_ponta.janela, hp = R.alertas.historico_no_piso;
  const alertasTxt = [R.alertas.decomp_perto_do_piso ? `DECOMP ${Dm - c.piso < 5 ? "no piso" : "perto do piso"}: só há espaço para prêmio; o desconto das outras horas não atua.${hp ? ` Nos ${hp.meses} meses no piso desde 2021: média ${sn(hp.media, 1)}, máx. ${sn(hp.max, 1)} (${rot(hp.mes_max)}).` : ""}` : null,
    R.alertas.ponta_afastada_da_media_12m ? `Prêmio da ponta útil na janela (${sn(pj["útil"], 0)}) longe da média de 12 meses (${sn(p12["útil"], 0)}): o resultado depende disso.` : null].filter(Boolean);
  return { id: `risk:sim:${mes}:${Dm}:${jan}`, titulo: `Simulador · PLD médio de ${rot(mes)} · SE/CO`, rota: "#risk/simulador",
    dica: `${rot(mes)} com DECOMP R$ ${n(Dm, 0)}: ${n(R.pld_previsto, 1)} (${nomeDir} de ${sn(R.desvio, 1)})`,
    valor: `R$ ${n(R.pld_previsto, 1)} <span class="stat-un">previsto · DECOMP ${n(Dm, Dm % 1 ? 2 : 0)}</span>`, quando: Q.frescor(D.estado.gerado_em, 7, "Premissas da rodada").html,
    chaves: [{ r: "Direção", v: `${nomeDir} ${sn(R.desvio, 1)}`, d: H.pouco_historico ? "pouco histórico" : `acertou ${H.acertos_desde_mar25} de ${H.previsoes_desde_mar25}`, forte: true },
      { r: "Faixa 10–90%", v: `${n(f[0], 0)}–${n(f[1], 0)}`, d: `erro médio ${n(E.antecedencia, 1)}` }, { r: "Com estresse", v: n(R.sensibilidade.pld, 1), d: `${n(R.sensibilidade.pct_dias_uteis, 0)}% dos úteis a ${n(R.sensibilidade.preco_ponta_util, 0)}` },
      { r: "Ponta de 12 meses", v: n(R.pld_ponta_na_media_12m, 1), d: "prêmio médio" }, { r: "Quando muda", v: c.rv0_publicada ? "RV0 publicada" : `RV0 ~${ddmm(c.rv0)}`, d: c.rv0_publicada ? `erro 1 mês ${n(E.um_mes, 0)}` : `erro ${n(E.antecedencia, 0)} → ${n(E.apos_rv0, 0)}` }],
    resumo: `<p><b>${nomeDir[0].toUpperCase() + nomeDir.slice(1)} de ${sn(R.desvio, 1)}</b> sobre o DECOMP de R$ ${n(Dm, 0)}, com ${an}: PLD médio previsto de R$ ${n(R.pld_previsto, 1)}, faixa provável de ${n(f[0], 1)} a ${n(f[1], 1)}. De onde vem: ${pesos.map(([nm, x]) => `${nm} ${sn(x.valor, 1)} (${pct(x.peso)})`).join(" · ")}.</p>${alertasTxt.map(t => `<p>${t}</p>`).join("")}`,
    grafico: el => Q.grafico(el, { xs: diasM.map(x => x.data), rotX: ddmm, h: 130, series: [{ nome: "PLD do dia", cor: "var(--s1)", tipo: "barra", v: diasM.map(x => x.pld_dia), corDe: (v, i) => diasM[i]._cod === "u" ? "var(--s1)" : "var(--ink-4)" }, { nome: "Com estresse", cor: "var(--ponta)", v: diasM.map(x => x.pld_dia_esperado_com_pct), tracejado: true }], refs: [{ v: Dm, nome: "DECOMP" }], casas: 1, fmtY: v => n(v, 0) }),
    secoes: () => [
      { titulo: "Resumo para a mesa", html: `<dl class="det-dl"><dt>Direção</dt><dd>${H.pouco_historico ? `${nomeDir} · pouco histórico (${H.previsoes_desde_jul24 || 0} previsões desde jul/24)` : `${nomeDir} · previu ${H.previsoes_desde_mar25}× com ${an}, veio ${nomeDir} em ${H.acertos_desde_mar25}`}</dd>
        <dt>Faixa provável 10–90%</dt><dd>${n(f[0], 1)} a ${n(f[1], 1)}${f[0] <= c.piso + 0.5 ? " (limite de baixo no piso)" : ""}</dd><dt>Erro médio</dt><dd>R$ ${n(E.antecedencia, 1)} com ${an}${c.h > 1 && E.um_mes != null ? ` · 1 mês: ${n(E.um_mes, 0)}` : ""}</dd>
        <dt>De onde vem</dt><dd>${pesos.map(([nm, x]) => `${nm} ${sn(x.valor, 1)}`).join(" · ")}</dd><dt>Estresse de ponta</dt><dd>ponta útil a ${n(R.sensibilidade.preco_ponta_util, 0)} em ${n(R.sensibilidade.pct_dias_uteis, 0)}% dos dias → ${n(R.sensibilidade.pld, 1)} (${sn(R.sensibilidade.pld - R.pld_previsto, 1)})</dd>
        <dt>Prêmio da ponta (útil/sáb./dom.)</dt><dd>janela ${TIPOS.map(t => sn(pj[t], 0)).join(" / ")} · 12 meses ${TIPOS.map(t => sn(p12[t], 0)).join(" / ")}</dd><dt>Quando muda</dt><dd>${c.rv0_publicada ? `RV0 publicada em ${dataBr(c.rv0)}` : `RV0 prevista ~${dataBr(c.rv0)}: depois dela o erro cai de ${n(E.antecedencia, 0)} para ${n(E.apos_rv0, 0)}`}</dd></dl>`,
        nota: "Direção pela zona neutra de ±5 R$/MWh sobre o DECOMP; contagem fora da amostra desde mar/2025 (regime atual). Faixa = do 10º ao 90º percentil dos erros dos meses encerrados com a mesma antecedência." },
      { titulo: "Premissas padrão por tipo de dia", tabela: { colunas: ["Tipo de dia", "Peso no mês", "Vale no piso (h)", "Outras horas", "Prêmio da ponta"], casas: 1, esq: [],
          linhas: TIPOS.map((t, i) => [t, { h: pct([c.parte_util, c.parte_sabado, c.parte_domingo][i]) }, prem[t].horas_piso, { h: `${sn(prem[t].frac_fora * 100, 1)}% do espaço` }, { h: sn(prem[t].premio_ponta, 1) }]) },
        nota: `Janela de ${jan} dias para o vale e a ponta; outras horas com o desconto único dos últimos 12 meses.` },
      { titulo: `Dias de ${Q.u.MESL[+mes.slice(5, 7) - 1]} de ${mes.slice(0, 4)}`, html: `<p class="det-nota">${nU} úteis · ${nS} sábados · ${diasM.length - nU - nS} domingos e feriados · média dos dias <b>${n(pldMes, 1)}</b>${confere ? " = PLD previsto ✓" : ""} · com estresse ${n(estMes, 1)}</p>`,
        tabela: { colunas: ["Dia", "Tipo", "Vale no piso", "Outras", "Ponta", "PLD do dia", `Estresse ${n(R.sensibilidade.pct_dias_uteis, 0)}%`], esq: [1], casas: 1,
          linhas: diasM.map(x => [`${ddmm(x.data)} ${x.dia}`, x.tipo, x.horas_piso, x.outras_horas, x.ponta, { v: x.pld_dia, cls: "forte" }, x.pld_dia_esperado_com_pct]),
          total: [`Média dos ${diasM.length} dias${confere ? " ✓" : ""}`, "", null, null, null, pldMes, estMes] },
        nota: `No modelo, todos os dias do mesmo tipo têm o mesmo preço: a tabela mostra como o PLD do mês se forma pelo calendário. PLD do dia = [horas do vale no piso × piso + (20 − horas no piso) × outras horas + 4 × ponta] ÷ 24.` },
    ],
    origem: `<h4>Conta</h4><ol class="passos"><li>Dia típico de cada tipo: [h<sub>piso</sub> × piso (${n(c.piso, 2)}) + (20 − h<sub>piso</sub>) × (DECOMP + fração × espaço) + 4 × (DECOMP + prêmio da ponta)] ÷ 24.</li>
        <li>PLD do mês = média dos dias pelo calendário (${pct(c.parte_util)} úteis, ${pct(c.parte_sabado)} sábados, ${pct(c.parte_domingo)} domingos/feriados), nunca abaixo do piso = <b>${n(R.pld_previsto, 2)}</b>.</li>
        <li>Desvio = previsto − DECOMP = ${n(R.pld_previsto, 1)} − ${n(Dm, 1)} = <b>${sn(R.desvio, 1)}</b> → ${nomeDir} (zona neutra ±5).</li>
        <li>Faixa 10–90% = previsto + percentis 10 e 90 do erro histórico com ${an} (<code>confianca.json</code>).</li>
        <li>Estresse: (1 − p) × previsto + p × cenário com a ponta útil a R$ ${n(R.sensibilidade.preco_ponta_util, 0)} (p90 das horas de ponta do mês corrente), p = ${n(R.sensibilidade.pct_dias_uteis, 0)}% = ${n(R.sensibilidade.pld, 1)}.</li></ol>
      <p><code>ContaSimulador.resumo</code> e <code>diasMes</code> do app (<code>app/risk_lab_dessem/simulador_conta.js</code>, sem alteração).</p>
      <h4>Insumos</h4><dl class="det-dl"><dt>Mês</dt><dd>${rot(mes)} · ${an}</dd><dt>DECOMP médio</dt><dd>${n(Dm, 2)}</dd><dt>Piso</dt><dd>${n(c.piso, 2)}</dd><dt>Janela das premissas</dt><dd>${jan} dias (<code>premissas_janelas.json</code>)</dd><dt>Desconto das outras horas</dt><dd>${n(D.ref_fora["útil"].valor * 100, 1)}% do espaço (12 meses)</dd><dt>Rodada</dt><dd>${dh(D.estado.gerado_em)}</dd></dl>` };
}

/* ---------------- abas ---------------- */
function abaHoje(el) {
  const wid = "risk:nivel", gp = "azul";
  const desenhar = () => {
    const sel = Q.selecao(wid, { sub: "SE" }, gp), sub = SUBN[sel.sub] ? sel.sub : "SE";
    const u = ultimo(sub), ms = meses(sub), m = ms[ms.length - 1], L = dias(sub).slice(-60);
    const B = (D.dias_blocos[sub] || []).filter(x => x.data >= L[0].data);
    const bIdx = Object.fromEntries(B.map(x => [x.data, x]));
    const d = u.med - u.dec, hoje = hojeIso(), temHoje = L.some(r => r.data === hoje);
    const iU = itemUltimo(sub), iD = itemDesvio(sub);
    el.innerHTML = `<div class="resposta">
        <div class="resp-it principal" ${Q.item(iU)}><span class="resp-rot">PLD médio · ${SUBN[sub]} · ${dataBr(u.data)}</span><span class="resp-val velho-v">R$ ${n(u.med, 1)}</span>
          <span class="resp-sub d-neutro">${seta(d)} ${n(Math.abs(d), 1)} ${d >= 0 ? "acima" : "abaixo"} do DECOMP · ${u.hpiso} h do vale no piso${calculado(u.data) ? " · calculado do deck" : ""}</span>${Q.frescor(u.data, 1, "Dia").html}</div>
        <div class="resp-it" ${Q.item({ id: `risk:hoje:${sub}`, titulo: `PLD de hoje · ${SUBN[sub]}`, valor: temHoje ? "" : Q.ausente("não publicado"), resumo: `<p>PLD de ${dataBr(hoje)} ${temHoje ? "" : "ainda não publicado"}: o último deck processado é de ${dataBr(D.estado.ultimo_deck)} e a CCEE publicou até ${dataBr(D.estado.ultimo_publicado)}.</p>`, origem: origem() })}>
          <span class="resp-rot">PLD de hoje · ${dataBr(hoje)}</span><span class="resp-val">${temHoje ? "" : Q.ausente(`PLD de ${dataBr(hoje)} não publicado: último deck de ${dataBr(D.estado.ultimo_deck)}`)}</span><span class="resp-sub">${temHoje ? "" : `Não publicado: último deck de ${dataBr(D.estado.ultimo_deck)}`}</span>${frHtml()}</div>
        <div class="resp-it" ${Q.item(iD)}><span class="resp-rot">Desvio de ${rot(m.mes)}${m.parcial ? ` (${m.dias} dias)` : ""}</span><span class="resp-val velho-v">${sn(m.delta, 1)}</span><span class="resp-sub">ponta ${sn(m.ponta, 1)} · vale ${sn(m.vale, 1)} · demais ${sn(m.demais, 1)}</span>${frHtml()}</div>
        <div class="resp-it" ${Q.item({ id: "risk:decomp", titulo: "DECOMP vigente", valor: `R$ ${n(D.referencia[0].decomp_vigente, 2)}`, resumo: `<p>DECOMP vigente na semana do último dia (${dataBr(D.referencia[0].ultimo_dia)}); piso de ${n(u.piso, 2)}: espaço de R$ ${n(D.referencia[0].decomp_vigente - u.piso, 2)} para desconto.</p>`, origem: origem(`<p><code>referencia.json</code></p>`), quando: frHtml() })}>
          <span class="resp-rot">DECOMP vigente</span><span class="resp-val velho-v">R$ ${n(D.referencia[0].decomp_vigente, 2)}</span><span class="resp-sub">piso ${n(u.piso, 2)} · espaço ${n(D.referencia[0].decomp_vigente - u.piso, 2)}</span>${frHtml()}</div>
      </div>
      <div class="cartao"><div class="cartao-cab"><h2>${Q.botaoGrupo(wid, gp)}PLD médio diário e DECOMP · últimos 60 dias</h2><div class="ctl">${Q.seletor(wid, "sub", SUBS, sub, "Submercado")}</div></div><div id="g-nivel"></div>
        <p class="cartao-nota">Faixa: PLD horário mínimo e máximo do dia. Dias de ${D.estado.calculados ? `${ddmm(D.estado.calculados[0])} a ${ddmm(D.estado.calculados[1])}` : "—"} calculados do deck (publicação oficial pendente). A mira é compartilhada com o gráfico de baixo. Clique num dia para o detalhe.</p></div>
      <div class="cartao"><div class="cartao-cab"><h2>Desvio por bloco de horas · mesmos dias</h2><span class="fraco">R$/MWh sobre o DECOMP</span></div><div id="g-blocos"></div></div>
      <div class="cartao"><div class="cartao-cab"><h2>Desvio por mês · ${SUBN[sub]}</h2><span class="fraco">clique numa linha para o detalhe; Espaço para a prévia</span></div>
        <div class="tab-rola"><table class="tab"><thead><tr><th>Mês</th><th class="num">DECOMP</th><th class="num">DESSEM</th><th class="num">Desvio</th><th class="num">Vale</th><th class="num">Ponta</th><th class="num">Demais</th></tr></thead>
        <tbody>${ms.slice(-12).reverse().map(r => `<tr ${Q.item(itemMes(sub, r))}>
          <td>${rot(r.mes)}${r.parcial ? ` <span class="fraco">parcial</span>` : ""}</td><td class="num">${n(r.decomp, 1)}</td><td class="num">${n(r.dessem, 1)}</td><td class="num forte">${seta(r.delta, 0.05)} ${sn(r.delta, 1)}</td><td class="num">${sn(r.vale, 1)}</td><td class="num">${sn(r.ponta, 1)}</td><td class="num">${sn(r.demais, 1)}</td></tr>`).join("")}</tbody></table></div></div>`;
    const clique = x => { const it = itemDia(sub, x); if (!it) return; Q.item(it);
      Q.abrirPainel(`risk:dia:${sub}:${x}`); };
    Q.grafico(document.getElementById("g-nivel"), { xs: L.map(r => r.data), rotX: ddmm, h: 230, eixo: "risk-dias", titulo: "PLD médio diário", clique,
      series: [{ nome: "Faixa horária", cor: "var(--s1)", tipo: "faixa", lo: L.map(r => r.min), hi: L.map(r => r.max), opac: 0.1, semLegenda: true },
        { nome: "PLD médio", cor: "var(--s1)", v: L.map(r => r.med), pontos: i => calculado(L[i].data) },
        { nome: "DECOMP", cor: "var(--ink-2)", tipo: "degrau", v: L.map(r => r.dec) }],
      refs: [{ v: u.piso, nome: "piso" }], sombras: D.estado.calculados ? [[D.estado.calculados[0], D.estado.calculados[1]]] : [], casas: 1, fmtY: v => n(v, 0) });
    Q.grafico(document.getElementById("g-blocos"), { xs: L.map(r => r.data), rotX: ddmm, h: 170, eixo: "risk-dias", titulo: "Desvio por bloco", clique,
      series: [{ nome: "Vale", cor: "var(--vale)", tipo: "pilha", v: L.map(r => bIdx[r.data] ? bIdx[r.data].vale : null) }, { nome: "Ponta", cor: "var(--ponta)", tipo: "pilha", v: L.map(r => bIdx[r.data] ? bIdx[r.data].ponta : null) },
        { nome: "Demais", cor: "var(--demais)", tipo: "pilha", v: L.map(r => bIdx[r.data] ? bIdx[r.data].demais : null) }, { nome: "Desvio", cor: "var(--ink)", v: L.map(r => bIdx[r.data] ? bIdx[r.data].delta : null), larg: 1.4 }], casas: 1, fmtY: v => n(v, 0) });
  };
  desenhar();
  Q.ouvirVinculo(wid, el, desenhar, gp);
}

function abaSimulador(el) {
  if (!SIM.mes) { SIM.mes = mesPadrao(); SIM.dec = decVigente(); SIM.jan = String(D.janela_padrao); }
  const desenhar = () => {
    const it = itemSim(SIM.mes, SIM.dec, SIM.jan), { c, R, prem } = simular(SIM.mes, SIM.dec, SIM.jan), f = R.faixa_10_90, ow = R.de_onde_vem;
    const tot = Math.abs(ow.vpiso.valor) + Math.abs(ow.fora.valor) + Math.abs(ow.ponta.valor) || 1;
    const barra = (nome, v, cor) => `<div class="sim-b"><span>${nome}</span><span class="sim-trilho"><i style="width:${(Math.abs(v) / tot * 100).toFixed(1)}%;background:${cor}"></i></span><b>${sn(v, 1)}</b></div>`;
    el.innerHTML = `<div class="cartao sim-ent"><div class="sim-linha"><span class="rot-seg">Mês</span><span class="seg">${D.calendario.map(x => `<button type="button" data-mes="${x.mes}" aria-pressed="${x.mes === SIM.mes}">${rot(x.mes)}</button>`).join("")}</span></div>
        <div class="sim-linha"><label class="rot-seg" for="sim-dec">DECOMP médio (R$/MWh)</label><input type="text" id="sim-dec" inputmode="decimal" value="${n(SIM.dec, 0)}" size="7" aria-describedby="sim-dec-n">
          <button type="button" class="btn mini" id="sim-vig">Vigente (${n(D.referencia[0].decomp_vigente, 2)})</button>
          <span class="rot-seg">Janela das premissas</span><span class="seg">${["7", "14", "30", "60"].map(j => `<button type="button" data-jan="${j}" aria-pressed="${j === SIM.jan}">${j} dias</button>`).join("")}</span></div>
        <p class="fraco" id="sim-dec-n">Digite o DECOMP e tecle Enter. As teclas de atalho ficam desligadas enquanto o campo está em foco.</p></div>
      <div class="resposta">
        <div class="resp-it principal" ${Q.item(it)}><span class="resp-rot">PLD médio previsto · ${rot(SIM.mes)} · SE/CO</span><span class="resp-val">R$ ${n(R.pld_previsto, 1)}</span>
          <span class="resp-sub d-neutro">${seta(R.desvio, 5)} ${DIR[R.direcao]} de ${sn(R.desvio, 1)} sobre o DECOMP de ${n(SIM.dec, 0)}</span>${Q.frescor(D.estado.gerado_em, 7, "Premissas").html}</div>
        <div class="resp-it" ${Q.item({ ...it, id: it.id + ":faixa", titulo: `Faixa provável · ${rot(SIM.mes)}`, valor: `${n(f[0], 0)} a ${n(f[1], 0)}` })}><span class="resp-rot">Faixa 10–90%</span><span class="resp-val">${n(f[0], 0)}–${n(f[1], 0)}</span><span class="resp-sub">erro histórico com ${c.h} ${c.h === 1 ? "mês" : "meses"} de antecedência</span></div>
        <div class="resp-it" ${Q.item({ ...it, id: it.id + ":sens", titulo: `Estresse da ponta · ${rot(SIM.mes)}`, valor: `R$ ${n(R.sensibilidade.pld, 1)}` })}><span class="resp-rot">Com estresse na ponta</span><span class="resp-val">R$ ${n(R.sensibilidade.pld, 1)}</span><span class="resp-sub">${n(R.sensibilidade.pct_dias_uteis, 0)}% dos dias úteis com a ponta a R$ ${n(R.sensibilidade.preco_ponta_util, 0)}</span></div>
        <div class="resp-it" ${Q.item({ ...it, id: it.id + ":dir", titulo: "Direção no histórico" })}><span class="resp-rot">Direção acertada desde mar/25</span><span class="resp-val">${R.direcao_hist.acertos_desde_mar25} de ${R.direcao_hist.previsoes_desde_mar25}</span><span class="resp-sub">${R.direcao_hist.pouco_historico ? "pouco histórico nesta direção" : `erro médio ${n(R.erro_medio.antecedencia, 1)}`}</span></div>
      </div>
      <div class="grade2"><div class="cartao"><div class="cartao-cab"><h2>De onde vem o desvio</h2><span class="fraco">R$/MWh na média do mês</span></div>
          ${barra("Vale no piso", ow.vpiso.valor, "var(--vale)")}${barra("Outras horas", ow.fora.valor, "var(--demais)")}${barra("Ponta 18h–21h", ow.ponta.valor, "var(--ponta)")}
          <p class="cartao-nota">${Object.entries(R.alertas).filter(([, v]) => v).map(([k]) => ({ decomp_perto_do_piso: "DECOMP perto do piso: só há espaço para prêmio.", historico_no_piso: "Histórico com o DECOMP no piso considerado.", ponta_afastada_da_media_12m: "Prêmio da ponta da janela longe da média de 12 meses.", premissas_editadas: "Premissas editadas." }[k])).join(" ") || "Sem alertas da conta para estas premissas."}</p></div>
        <div class="cartao"><div class="cartao-cab"><h2>Premissas padrão por tipo de dia</h2><span class="fraco">janela de ${SIM.jan} dias</span></div>
          <div class="tab-rola livre"><table class="tab"><thead><tr><th>Tipo de dia</th><th class="num">Peso no mês</th><th class="num">Horas do vale no piso</th><th class="num">Outras horas</th><th class="num">Prêmio da ponta</th></tr></thead>
          <tbody>${TIPOS.map((t, i) => `<tr><td>${t}</td><td class="num">${pct([c.parte_util, c.parte_sabado, c.parte_domingo][i])}</td><td class="num">${n(prem[t].horas_piso, 1)}</td><td class="num">${sn(prem[t].frac_fora * 100, 1)}% do espaço</td><td class="num">${n(prem[t].premio_ponta, 1)}</td></tr>`).join("")}</tbody></table></div>
          <p class="cartao-nota">Dias do mês, um por linha, na aba Dados do detalhe (clique no PLD previsto) com Exportar CSV.</p></div></div>`;
    el.querySelectorAll("[data-mes]").forEach(b => b.onclick = () => { SIM.mes = b.dataset.mes; desenhar(); });
    el.querySelectorAll("[data-jan]").forEach(b => b.onclick = () => { SIM.jan = b.dataset.jan; desenhar(); });
    const inp = el.querySelector("#sim-dec");
    const aplicar = () => { const v = Q.u.parseNum(inp.value); if (v == null || v <= 0) { inp.focus(); return; } SIM.dec = Math.round(v * 100) / 100; desenhar(); };
    inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); aplicar(); } });
    inp.addEventListener("change", aplicar);
    el.querySelector("#sim-vig").onclick = () => { SIM.dec = decVigente(); desenhar(); };
  };
  desenhar();
}

function itemDesemp(x) {
  const L = D.backtest.filter(b => b.h === x.h).sort((a, b) => (a.mes < b.mes ? -1 : 1)), ac = L.filter(b => b.direcao_prevista === b.direcao_real).length;
  return { id: `risk:desemp:${x.h}`, titulo: `Desempenho com ${x.h} ${x.h === 1 ? "mês" : "meses"} de antecedência (M+${x.h})`, rota: "#risk/desempenho", valor: `erro ${n(x.erro, 1)} <span class="stat-un">R$/MWh</span>`,
    chaves: [{ r: "Erro médio", v: n(x.erro, 1), forte: true }, { r: "Só o DECOMP", v: n(x.dec, 1), d: `ganho ${n(x.dec - x.erro, 1)}` }, { r: "Viés", v: sn(x.vies, 1) }, { r: "Direção certa", v: pct(x.dir), d: `${x.meses} meses` }],
    resumo: `<p>Com ${x.h} ${x.h === 1 ? "mês" : "meses"} de antecedência, o simulador errou em média R$ ${n(x.erro, 1)} contra R$ ${n(x.dec, 1)} de quem usa só o DECOMP; viés ${sn(x.vies, 1)} (${x.vies > 0 ? "previu acima" : "previu abaixo"} do oficial); acertou a direção em ${pct(x.dir)} dos ${x.meses} meses.</p>`,
    grafico: el => Q.grafico(el, { xs: L.map(b => b.mes), rotX: rot, h: 140, series: [{ nome: "Oficial", cor: "var(--ink)", v: L.map(b => b.real) }, { nome: "Previsto", cor: "var(--s1)", v: L.map(b => b.prev), tracejado: true }, { nome: "DECOMP", cor: "var(--ink-3)", tipo: "degrau", v: L.map(b => b.decomp) }], casas: 1 }),
    secoes: () => [{ titulo: `Mês a mês · M+${x.h}`, tabela: { colunas: ["Mês", "DECOMP", "Previsto", "Oficial", "Erro", "Direção"], esq: [5], casas: 1,
      linhas: L.slice().reverse().map(b => [rot(b.mes), b.decomp, b.prev, b.real, { h: sn(b.erro, 1), cls: Math.abs(b.erro) > 2 * x.erro ? "alto" : "" }, b.direcao_prevista === b.direcao_real ? `acertou (${b.direcao_real})` : `previu ${b.direcao_prevista}, veio ${b.direcao_real}`]) },
      nota: `${ac} de ${L.length} direções certas. Em vermelho, erro acima do dobro do erro médio. Backtest fora da amostra, com o DECOMP realizado do mês.` }],
    origem: `<h4>De onde vem</h4><p><code>desempenho.json</code> e <code>backtest.json</code> do Risk Lab DESSEM: o simulador refeito mês a mês só com as premissas disponíveis em cada data e o DECOMP realizado.</p><h4>Conta</h4><ol class="passos"><li>Erro = previsto − oficial; erro médio = média do erro absoluto.</li><li>Só o DECOMP = erro de quem prevê o PLD igual ao DECOMP.</li><li>Direção pela zona neutra de ±5 R$/MWh sobre o DECOMP.</li></ol>` };
}
function abaDesempenho(el) {
  const Dp = D.desempenho, bt = D.backtest.filter(x => x.h === 1).sort((a, b) => (a.mes < b.mes ? 1 : -1));
  el.innerHTML = `<div class="grade2"><div class="cartao"><div class="cartao-cab"><h2>Desempenho por antecedência · SE/CO</h2><span class="fraco">${Dp[0].meses} meses</span></div>
      <div class="tab-rola livre"><table class="tab"><thead><tr><th>Antecedência</th><th class="num">Erro médio</th><th class="num">Só o DECOMP</th><th class="num">Viés</th><th class="num">Direção certa</th></tr></thead>
      <tbody>${Dp.map(x => `<tr ${Q.item(itemDesemp(x))}><td>${x.h} ${x.h === 1 ? "mês" : "meses"}</td><td class="num">${n(x.erro, 1)}</td><td class="num">${n(x.dec, 1)}</td><td class="num">${sn(x.vies, 1)}</td><td class="num">${pct(x.dir)}</td></tr>`).join("")}</tbody></table></div></div>
    <div class="cartao"><div class="cartao-cab"><h2>Mês a mês · 1 mês de antecedência</h2></div><div id="g-bt"></div>
      <div class="tab-rola"><table class="tab"><thead><tr><th>Mês</th><th class="num">DECOMP</th><th class="num">Previsto</th><th class="num">Real</th><th class="num">Erro</th><th>Direção</th></tr></thead>
      <tbody>${bt.map(x => `<tr><td>${rot(x.mes)}</td><td class="num">${n(x.decomp, 1)}</td><td class="num">${n(x.prev, 1)}</td><td class="num">${n(x.real, 1)}</td><td class="num">${sn(x.erro, 1)}</td><td>${x.direcao_prevista === x.direcao_real ? "acertou" : `previu ${x.direcao_prevista}, veio ${x.direcao_real}`}</td></tr>`).join("")}</tbody></table></div></div></div>`;
  const B = bt.slice().reverse();
  Q.grafico(el.querySelector("#g-bt"), { xs: B.map(x => x.mes), rotX: rot, h: 180, series: [{ nome: "Real", cor: "var(--ink)", v: B.map(x => x.real) }, { nome: "Previsto", cor: "var(--s1)", v: B.map(x => x.prev), tracejado: true }, { nome: "DECOMP", cor: "var(--ink-3)", tipo: "degrau", v: B.map(x => x.decomp) }], casas: 1 });
}

/* ---------------- Mesa, alertas, comandos ---------------- */
/* ---------------- widget da Mesa: o último dia real × DECOMP, 14 dias e o simulador do mês (conta real) ---------------- */
function widgetPLD(corpo, ctx) {
  const sel = Q.selecao(ctx.wid, { sub: "SE" }, ctx.gp), sub = SUBN[sel.sub] ? sel.sub : "SE", u0 = ultimo("SE");
  if (!SIM.mes) { SIM.mes = mesPadrao(); SIM.dec = decVigente(); SIM.jan = String(D.janela_padrao); }
  const velho = Q.frescor(u0.data, 1).velho, fmtDec = v => n(v, v % 1 ? 2 : 0);
  corpo.innerHTML = `<table class="tab wpld"><thead><tr><th>${calculado(u0.data) ? "calc. " : ""}${dataBr(u0.data)}</th><th class="num">PLD</th><th class="num">DECOMP</th><th class="num">Desvio</th></tr></thead>
    <tbody>${SUBS.map(([s, nm]) => { const u = ultimo(s); if (!u) return ""; const d = u.med - u.dec, it = itemUltimo(s);
      return `<tr class="${s === sub ? "lin-sel" : ""}"><th scope="row"><button type="button" class="wmk-sub" data-wsub="${s}" aria-pressed="${s === sub}" data-dica="Ver ${nm} nos 14 dias (propaga para o grupo)">${nm}</button></th>
        <td class="num${velho ? " velho-v" : ""}" ${Q.item(it)}>${n(u.med, 1)}</td><td class="num${velho ? " velho-v" : ""}" ${Q.item({ ...it, id: it.id + ":dec" })}>${n(u.dec, 1)}</td><td class="num" ${Q.item({ ...it, id: it.id + ":d" })}>${seta(d)} ${sn(d, 1)}</td></tr>`; }).join("")}</tbody></table>
    <div class="wpld-g"></div>
    <div class="wpld-sim"><div class="wpld-lin"><span class="rot-seg" data-dica="Simulador do PLD diário, SE/CO: a conta do app (ContaSimulador)">Simulador</span><span class="seg mini" role="group" aria-label="Mês do simulador">${D.calendario.filter(c => c.mes >= mesPadrao()).slice(0, 4).map(c => `<button type="button" data-wmes="${c.mes}" aria-pressed="${c.mes === SIM.mes}">${rot(c.mes)}</button>`).join("")}</span></div>
      <div class="wpld-lin"><label class="rot-seg">DECOMP <input type="text" class="campo cel curto" data-wdec inputmode="decimal" value="${fmtDec(SIM.dec)}" aria-label="DECOMP médio de ${rot(SIM.mes)} (R$/MWh)"></label><span class="wpld-res"></span></div></div>`;
  const L = dias(sub).slice(-14);
  Q.grafico(corpo.querySelector(".wpld-g"), { xs: L.map(r => r.data), rotX: ddmm, h: 70, ml: 32, mr: 4, larguraRot: 52, titulo: `PLD ${SUBN[sub]} · 14 dias`, legTitulo: `${SUBN[sub]} · 14 dias`,
    series: [{ nome: "PLD", cor: "var(--s1)", v: L.map(r => r.med), pontos: i => calculado(L[i].data) }, { nome: "DECOMP", cor: "var(--ink-2)", tipo: "degrau", v: L.map(r => r.dec) }], casas: 0, nt: 2, fmtY: v => n(v, 0),
    clique: x => { const it = itemDia(sub, x); if (it) { Q.item(it); Q.abrirPainel(it.id); } } });
  const caixa = corpo.querySelector(".wpld-res"), inp = corpo.querySelector("[data-wdec]");
  const resSim = () => { const it = itemSim(SIM.mes, SIM.dec, SIM.jan), { R } = simular(SIM.mes, SIM.dec, SIM.jan), f = R.faixa_10_90;
    caixa.innerHTML = `<span class="wpld-v" ${Q.item(it)}>→ <b>R$ ${n(R.pld_previsto, 1)}</b></span><small>${DIR[R.direcao]} ${sn(R.desvio, 1)} · faixa ${n(f[0], 0)}–${n(f[1], 0)}</small>`; };
  const aplicar = () => { const v = Q.u.parseNum(inp.value); if (v == null || v <= 0) { inp.value = fmtDec(SIM.dec); return; } SIM.dec = Math.round(v * 100) / 100; resSim(); };
  inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); aplicar(); inp.select(); } else if (e.key === "Escape") inp.value = fmtDec(SIM.dec); });
  inp.addEventListener("change", aplicar);
  corpo.querySelectorAll("[data-wmes]").forEach(b => b.onclick = () => { SIM.mes = b.dataset.wmes; corpo.querySelectorAll("[data-wmes]").forEach(z => z.setAttribute("aria-pressed", String(z === b))); inp.setAttribute("aria-label", `DECOMP médio de ${rot(SIM.mes)} (R$/MWh)`); resSim(); });
  corpo.querySelectorAll("[data-wsub]").forEach(b => b.onclick = () => Q.selecionar(ctx.wid, { sub: b.dataset.wsub }, ctx.gp));
  resSim();
  const ms = meses(sub), m = ms[ms.length - 1];
  ctx.pe({ quando: quando(), estado: Math.abs(m.delta) > 20 ? "alerta" : Math.abs(m.delta) > 10 ? "atencao" : "ok", estadoTxt: "Faixa: |desvio do mês| acima de 10 = atenção; acima de 20 = alerta",
    nota: `desvio ${SUBN[sub]} ${rot(m.mes)} ${sn(m.delta, 1)}` });
}
const widgets = [{ id: "pld", nome: "PLD diário", tam: "P", ordem: 40, grupo: "azul", rota: "#risk/hoje", montar: widgetPLD }];
function alertas() {
  const L = [], E = D.estado, dd = diasEntre(E.ultimo_deck, hojeIso());
  if (dd > 2) L.push({ id: "risk:semdeck", estado: "semdados", titulo: `Sem deck novo do DESSEM há ${dd} dias`, desde: E.gerado_em, prazo: 1, valor: Q.ausente("sem dado"), regra: "Sem dados: último deck com mais de 2 dias",
    texto: `O último deck processado é de ${dataBr(E.ultimo_deck)} (rodada de ${dh(E.gerado_em)}). Os números do PLD diário estão parados nessa data; não é o mesmo que "normal".`, rota: "#risk/hoje" });
  if (E.calculados) L.push({ id: "risk:calc", estado: "pendente", titulo: `PLD de ${ddmm(E.calculados[0])} a ${ddmm(E.calculados[1])} calculado do deck`, desde: E.gerado_em, prazo: 1, regra: "Pendente até a publicação oficial da CCEE",
    texto: `A CCEE publicou até ${dataBr(E.ultimo_publicado)}; os dias seguintes saem do deck do DESSEM pela regra da CCEE e podem mudar na publicação.`, rota: "#risk/hoje",
    serie: (() => { const Lr = dias("SE").slice(-14); return { xs: Lr.map(r => r.data), rotX: ddmm, series: [{ nome: "PLD médio SE/CO", cor: "var(--s1)", v: Lr.map(r => r.med), pontos: i => calculado(Lr[i].data) }, { nome: "DECOMP", cor: "var(--ink-2)", tipo: "degrau", v: Lr.map(r => r.dec) }], casas: 1 }; })() });
  SUBS.forEach(([sub, nome]) => {
    const ms = meses(sub), m = ms[ms.length - 1], ant = ms[ms.length - 2]; if (!m) return;
    const serie = { xs: ms.slice(-12).map(r => r.mes), rotX: rot, series: [{ nome: "Desvio", cor: "var(--s1)", tipo: "barra", v: ms.slice(-12).map(r => r.delta) }], refs: [{ v: 20, nome: "limite +20" }, { v: -20 }], casas: 1 };
    if (Math.abs(m.delta) > 20) L.push({ id: `risk:desvio:${sub}:${m.mes}`, estado: "disparado", sub, titulo: `${nome}: PLD ${sn(m.delta, 1)} sobre o DECOMP em ${rot(m.mes)}`, desde: E.ultimo_deck, prazo: 1, valor: `${sn(m.delta, 1)} <span class="stat-un">R$/MWh</span>`,
      regra: "|desvio do mês| > R$ 20", texto: `DESSEM ${n(m.dessem, 1)} contra DECOMP ${n(m.decomp, 1)}${m.parcial ? ` em ${m.dias} dias` : ""}: ponta ${sn(m.ponta, 1)}, vale ${sn(m.vale, 1)}, demais ${sn(m.demais, 1)}.`, rota: "#risk/hoje", serie });
    else if (ant && Math.abs(ant.delta) > 20) L.push({ id: `risk:rec:${sub}:${m.mes}`, estado: "recuperando", sub, titulo: `${nome}: desvio voltou para ${sn(m.delta, 1)} em ${rot(m.mes)}`, desde: E.ultimo_deck, prazo: 1, valor: sn(m.delta, 1),
      regra: "|desvio do mês| > R$ 20 (mês anterior)", texto: `Em ${rot(ant.mes)} o desvio foi ${sn(ant.delta, 1)}; o mês atual está abaixo do limite, mas o mês não fechou.`, rota: "#risk/hoje", serie });
  });
  const c0 = D.calendario[0], esp = D.referencia[0].decomp_vigente - c0.piso;
  if (esp < 20) L.push({ id: "risk:piso", estado: "disparado", titulo: `DECOMP vigente de R$ ${n(D.referencia[0].decomp_vigente, 2)} ${esp < 5 ? "no piso" : "perto do piso"}`, desde: E.ultimo_deck, prazo: 1, valor: `R$ ${n(D.referencia[0].decomp_vigente, 2)}`,
    regra: "DECOMP − piso < R$ 20", texto: `Piso de ${n(c0.piso, 2)}: só há espaço para prêmio; o desconto das outras horas não atua no simulador.`, rota: "#risk/simulador" });
  return L;
}
function comandos() {
  return D.calendario.map(c => ({ titulo: `Simulador · ${rot(c.mes)}`, sub: `PLD médio previsto de ${rot(c.mes)} com o DECOMP vigente`, chaves: ["simulador", "sim", "pld", rot(c.mes), c.mes, c.mes.slice(0, 4), Q.u.MESL[+c.mes.slice(5, 7) - 1]], acao: () => { SIM.mes = c.mes; SIM.dec = SIM.dec || decVigente(); SIM.jan = SIM.jan || String(D.janela_padrao); Q.ir("#risk/simulador"); } }))
    .concat(SUBS.map(([s, nome]) => ({ titulo: `PLD diário · ${nome}`, sub: "nível e desvio do submercado", chaves: ["pld", "dessem", s, nome, nome === "SE/CO" ? "sudeste" : nome === "NE" ? "nordeste" : nome === "N" ? "norte" : "sul"], acao: () => { Q.selecionar("risk:nivel", { sub: s }, "azul"); Q.ir("#risk/hoje"); } })));
}

Q.registrar({
  id: "risk", codigo: "risk", tecla: 2, nome: "PLD diário", icone: "risk", sinonimos: ["dessem", "pld", "decomp", "simulador"],
  pergunta: "Onde está o PLD do dia contra o DECOMP, e o que esperar do mês?",
  carregar: () => Promise.all(K.map(k => Q.json(`risk_lab_dessem/${k}.json`).then(v => { D[k] = v; }))).then(() => { if (!window.ContaSimulador) throw new Error("Falta a conta do app: simulador_conta.js."); }),
  frescor: () => `<span class="fr-lbl">Último deck</span>${frHtml()}<span class="fr-lbl">rodada</span>${Q.frescor(D.estado.gerado_em, 7, "Rodada").html}`,
  abas: [{ id: "hoje", nome: "Hoje e mês", montar: abaHoje, chaves: ["nivel", "desvio"] }, { id: "simulador", nome: "Simulador", montar: abaSimulador, chaves: ["simular", "previsao"] }, { id: "desempenho", nome: "Desempenho", montar: abaDesempenho, chaves: ["backtest", "erro"] }],
  widgets, alertas, comandos,
});
})();
