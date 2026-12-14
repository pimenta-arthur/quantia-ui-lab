/* funcoes/band.js · Bandeiras (Forecast Bandeiras) · variante 14
 * Dados reais de ../13-classica-hub-app/dados/forecast_bandeiras/produto_dados.js (window.DADOS do app): projeções M+1 a
 * M+6 com a chance de cada cor, GSF e PLD gatilho esperados, cenários seco (P10) e úmido (P90), insumos realizados e
 * projetados, histórico desde 2015 e desempenho do modelo. Nada é recalculado (o app também não recalcula esta página).
 * Abas: Projeção · Histórico e desempenho. */
(function () {
"use strict";
const { n, sn, pct, esc, rot, dataBr, dh, hojeIso } = Q.u;
let D = null, P = null;
const ORD = ["Verde", "Amarela", "Vermelha 1", "Vermelha 2"];
const COR = { "Verde": "var(--vd)", "Amarela": "var(--am)", "Vermelha 1": "var(--v1)", "Vermelha 2": "var(--v2)", "Escassez hídrica": "var(--v2)" };
const topo = p => ORD.reduce((a, b) => (p.prob[b] > p.prob[a] ? b : a));
const M0 = () => hojeIso().slice(0, 7);
const atual = () => P.find(p => p.alvo >= M0()) || P[P.length - 1];
const quando = () => ({ data: D.rodada.publicada_em, prazo: 35, rotulo: `Rodada das Bandeiras (deck ${rot(D.deck)})` });
const frHtml = () => Q.frescor(D.rodada.publicada_em, 35, `Rodada das Bandeiras (deck ${rot(D.deck)})`).html;
const chip = c => `<span class="bchip" style="--bc:${COR[c] || "var(--ink-3)"}"><i></i>${esc(c)}</span>`;
const origem = () => `<h4>De onde vem</h4><p>Forecast Bandeiras do app (<code>dados/forecast_bandeiras/produto_dados.js</code>): rodada de ${dh(D.rodada.publicada_em)} (${esc(D.rodada.motivo)}), deck ${rot(D.deck)}, ECMWF de ${dataBr(D.rodada.insumos.ecmwf_emissao)}, modelo ${esc(D.modelo.versao)}.</p>
  <h4>Conta</h4><p>O modelo prevê o GSF e o PLD gatilho de ${D.modelo.k} séries do NEWAVE escolhidas pela semelhança com o ECMWF e aplica a regra da ANEEL: X = PLD × máx(0, 1 − GSF), com limites Verde ${n(D.limites_x.Verde, 2)}, Amarela ${n(D.limites_x.Amarela, 2)}, Vermelha 1 ${n(D.limites_x["Vermelha 1"], 2)}. A chance de cada cor é a fração das séries que cai em cada faixa.</p>`;

// quando o esperado muda de cor (viraCor da 13): o PLD que leva o X ao limite seguinte, com o GSF esperado
function viraCor(gsf, pld) {
  const g = Math.round(gsf * 100) / 100, x = pld * Math.max(0, 1 - g), L = [D.limites_x.Verde, D.limites_x.Amarela, D.limites_x["Vermelha 1"]], i = L.findIndex(l => x <= l);
  if (i < 0) return "já na Vermelha 2"; if (g >= 1) return "GSF ≥ 1: nenhum preço muda a cor";
  const pl = L[i] / (1 - g), gl = 1 - L[i] / pld;
  return pl > D.pld_max ? `sem virada até o PLD máximo (R$ ${n(D.pld_max, 2)})` : `sobe para ${ORD[i + 1]} se o PLD passar de R$ ${n(pl, 0)}${gl > 0 && gl < 1 ? ` ou o GSF cair abaixo de ${n(gl, 2)}` : ""}`;
}
const CENS = [["esp", "Esperado"], ["li", "Seco (P10)"], ["ls", "Úmido (P90)"]];
const curta = c => c === "Verde" ? "Vd" : c === "Amarela" ? "Am" : c === "Vermelha 1" ? "V1" : c === "Vermelha 2" ? "V2" : c || "—";
function itemMes(p) {
  const t = topo(p), pj = D.insumos.projetado.find(x => x.mes === p.alvo), cg = (D.calculo_gsf_cenarios.esp || D.calculo_gsf || []).find(x => x.alvo === p.alvo);
  const rods = (D.rodadas || []).filter(r => r.alvo === p.alvo).sort((a, b) => (a.rodada < b.rodada ? -1 : 1)), antM = `${+p.alvo.slice(0, 4) - 1}${p.alvo.slice(4)}`, ant = D.historico.find(h => h.mes === antM);
  const falta = cg ? D.modelo.gsf_verde * cg.gf_band - cg.gh_band : null;
  return { id: `band:mes:${p.alvo}`, titulo: `Bandeira de ${rot(p.alvo)} (M+${p.h})`, rota: "#band/projecao",
    dica: `${rot(p.alvo)}: ${t} ${pct(p.prob[t])} · GSF ${n(p.gsf_esp, 2)} · PLD R$ ${n(p.pld_esp, 0)}${p.anunciada ? ` · oficial ${p.anunciada}` : ""}`,
    valor: `${chip(t)} <span class="velho-v">${pct(p.prob[t])}</span>`, quando: frHtml(),
    chaves: [...ORD.map(c => ({ r: c, v: pct(p.prob[c], p.prob[c] > 0 && p.prob[c] < 0.1 ? 1 : 0), forte: c === t })), { r: "Adicional esperado", v: `R$ ${n(p.adicional / 10, 3)}`, d: "/ 100 kWh" }],
    resumo: `<p>${chip(p.cor_esp)} no cenário esperado (GSF ${n(p.gsf_esp, 2)}, PLD gatilho R$ ${n(p.pld_esp, 2)}, X ${n(p.x_esp, 1)}); cor mais provável ${esc(t)} com ${pct(p.prob[t])}. Seco (P10): ${esc(p.cor_li)}; úmido (P90): ${esc(p.cor_ls)}.${p.anunciada ? ` Oficial anunciada: ${esc(p.anunciada)}.` : " A ANEEL ainda não anunciou."}</p><p>${esc(viraCor(p.gsf_esp, p.pld_esp))}.${ant ? ` Mesmo mês do ano anterior (${rot(antM)}): ${esc(ant.cor)}${ant.gsf != null ? ` · GSF ${n(ant.gsf, 2)} · PLD R$ ${n(ant.pld, 0)}` : ""}.` : ""}</p>`,
    grafico: el => { el.innerHTML = `<div class="bbarra">${ORD.map(c => p.prob[c] > 0.004 ? `<i style="width:${(p.prob[c] * 100).toFixed(1)}%;background:${COR[c]}" title="${c} ${pct(p.prob[c])}"></i>` : "").join("")}</div>`;
      if (pj) { const g = document.createElement("div"); el.append(g); Q.grafico(g, { xs: CENS.map(c => c[1]), rotX: String, h: 120, series: [{ nome: "ENA (mil MWmed)", cor: "var(--s1)", tipo: "barra", v: CENS.map(([k]) => pj["ena_" + k] / 1000) }], refs: [{ v: pj.mlt / 1000, nome: "MLT" }], casas: 1, fmtY: v => n(v, 0) }); } },
    secoes: () => [
      { titulo: "Cenários", tabela: { colunas: ["Cenário", "ENA (% MLT)", "GSF", "PLD gatilho", "X", "Cor"], casas: 2, casasCol: [null, 0, 2, 1, 1],
          linhas: CENS.map(([k, nm]) => [nm, pj ? pj["ena_" + k] / pj.mlt * 100 : null, p["gsf_" + k], p["pld_" + k], p["x_" + k], { h: chip(p["cor_" + k]) }]) },
        nota: `X = PLD × máx(0, 1 − GSF). Limites: Verde até ${n(D.limites_x.Verde, 2)}, Amarela até ${n(D.limites_x.Amarela, 2)}, Vermelha 1 até ${n(D.limites_x["Vermelha 1"], 2)}. A chance vem do erro passado do X (σ por grupo de horizonte).` },
      ...(cg ? [{ titulo: "Composição do GSF esperado (MWmed)", html: `<dl class="det-dl"><dt>Geração hidráulica (ONS)</dt><dd>${n(cg.gh_ons, 0)}</dd><dt>− ANDE e Itaipu</dt><dd>${n(-cg.ande, 0)}</dd><dt>− Perdas</dt><dd>${n(-cg.perdas, 0)}</dd><dt>+ PCH no MRE</dt><dd>${sn(cg.pch_mre, 0)} (de ${n(cg.pch, 0)})</dd><dt><b>= GH_band</b></dt><dd><b>${n(cg.gh_band, 0)}</b></dd><dt>GF_band</dt><dd>${n(cg.gf_band, 0)}</dd><dt><b>GSF</b></dt><dd><b>${n(cg.gsf, 3)}</b></dd>${falta != null && falta > 0 ? `<dt>Falta para GSF ${n(D.modelo.gsf_verde, 2)}</dt><dd>${n(falta, 0)}</dd>` : ""}</dl>` }] : []),
      ...(rods.length ? [{ titulo: `Rodadas para ${rot(p.alvo)}`, tabela: { colunas: ["Rodada", "M+", "Esperado", "Chance", "GSF", "PLD"], casas: 2, casasCol: [null, 0, null, null, 2, 0],
          linhas: rods.map(r => [{ h: `${r.tipo === "backtest" ? "bt " + rot(r.deck) : dh(r.rodada)}`, cls: r.rodada === D.rodada.id ? "forte" : "" }, { v: r.h, c: 0 }, { h: chip(r.esp) }, r.prob || "—", r.gsf_esp, r.pld_esp]), classe: l => (l[0].cls ? "destaque" : "") },
        nota: "Como a projeção deste mês mudou de rodada em rodada (a última em destaque)." }] : []),
    ],
    origem: () => origem() + `<h4>Conta deste mês</h4><ol class="passos"><li>GSF esperado = GH_band ÷ GF_band${cg ? ` = ${n(cg.gh_band, 0)} ÷ ${n(cg.gf_band, 0)} = <b>${n(cg.gsf, 3)}</b>` : ""} (média das ${D.modelo.k} séries do NEWAVE).</li><li>X = PLD gatilho × máx(0, 1 − GSF) = ${n(p.pld_esp, 2)} × ${n(Math.max(0, 1 - p.gsf_esp), 2)} = <b>${n(p.x_esp, 2)}</b> → ${esc(p.cor_esp)}.</li><li>Chance de cada cor: distribuição do X com o erro passado do modelo no horizonte M+${p.h}.</li></ol>` };
}
function itemOficial(h) {
  return { id: `band:of:${h.mes}`, titulo: `${rot(h.mes)} · oficial`, rota: "#band/historico", valor: `${chip(h.cor)}`,
    chaves: [{ r: "Cor", v: esc(h.cor), forte: true }, { r: "GSF", v: h.gsf != null ? n(h.gsf, 2) : "—" }, { r: "PLD gatilho", v: h.pld != null ? `R$ ${n(h.pld, 2)}` : "—" }, { r: "X", v: h.gsf != null ? n(h.pld * Math.max(0, 1 - h.gsf), 1) : "—" }, { r: "Adicional", v: `R$ ${n(h.adicional / 10, 3)}`, d: "/ 100 kWh" }],
    resumo: `<p>Bandeira oficial de ${Q.u.rotLongo(h.mes)}: ${esc(h.cor)}.${h.gsf == null ? " Antes de 2023 o laboratório guarda só a cor e o adicional; GSF e PLD gatilho mensais começam em jan/23." : ""}</p>`,
    origem: `<p>Boletim InfoBandeira (CCEE) e ANEEL; <code>historico</code> de <code>produto_dados.js</code>.</p>` };
}

function abaProjecao(el) {
  const a = atual(), t = topo(a), ac = D.desempenho.acerto_por_h, R = D.insumos.realizado.slice(-12), Pj = D.insumos.projetado;
  const xs = [...R.map(r => r.mes), ...Pj.map(r => r.mes)], idx = m => xs.indexOf(m);
  const velho = P[0].alvo < M0();
  el.innerHTML = `<div class="resposta">
      <div class="resp-it principal" ${Q.item(itemMes(a))}><span class="resp-rot">Bandeira mais provável · ${rot(a.alvo)} (M+${a.h} da rodada)</span><span class="resp-val">${chip(t)} <span class="velho-v">${pct(a.prob[t])}</span></span>
        <span class="resp-sub">${ORD.filter(c => c !== t && a.prob[c] >= 0.01).map(c => `${c.toLowerCase()} ${pct(a.prob[c])}`).join(" · ") || "sem outra cor relevante"}${a.anunciada ? ` · oficial: ${esc(a.anunciada)}` : ""}</span>${frHtml()}</div>
      ${P.filter(p => p !== a).slice(0, 2).map(p => { const tp = topo(p); return `<div class="resp-it" ${Q.item(itemMes(p))}><span class="resp-rot">${rot(p.alvo)} · M+${p.h}</span><span class="resp-val">${chip(tp)} <span class="velho-v">${pct(p.prob[tp])}</span></span><span class="resp-sub">GSF ${n(p.gsf_esp, 2)} · PLD ${n(p.pld_esp, 0)}</span></div>`; }).join("")}
      <div class="resp-it" ${Q.item({ id: "band:acerto", titulo: "Acerto do modelo no backtest", valor: pct(ac.modelo[0]), chaves: [{ r: "Modelo M+1", v: pct(ac.modelo[0]), forte: true }, { r: "Ano anterior", v: pct(ac.ano_anterior[0]) }, { r: "Repetir a atual", v: pct(ac.persistencia[0]) }, { r: "Teto (chuva real)", v: pct(ac.oraculo[0]) }, { r: "Ganho s/ repetir", v: `${sn((ac.modelo[0] - ac.persistencia[0]) * 100, 0)} p.p.` }],
        grafico: g => Q.grafico(g, { xs: ac.modelo.map((_, i) => `M+${i + 1}`), rotX: String, h: 130, series: [{ nome: "Teto", cor: "var(--ink-4)", v: ac.oraculo.map(v => v * 100), tracejado: true }, { nome: "Modelo", cor: "var(--s1)", v: ac.modelo.map(v => v * 100), pontos: true }, { nome: "Repetir", cor: "var(--s3)", v: ac.persistencia.map(v => v * 100) }], y0: 0, y1: 100, casas: 0 }), resumo: `<p>Acerto da cor em M+1: ${pct(ac.modelo[0])} contra ${pct(ac.persistencia[0])} de repetir a bandeira e ${pct(ac.oraculo[0])} do teto (chuva real); ${D.desempenho.n_previsoes} previsões.</p>`, dados: () => ({ colunas: ["Horizonte", "Modelo", "Repetir", "Ano anterior", "Teto"], linhas: ac.modelo.map((v, i) => [`M+${i + 1}`, v * 100, ac.persistencia[i] * 100, ac.ano_anterior[i] * 100, ac.oraculo[i] * 100]), casas: 0, nota: "% de acerto" }), origem: origem() })}>
        <span class="resp-rot">Acerto em M+1 (backtest)</span><span class="resp-val">${pct(ac.modelo[0])}</span><span class="resp-sub">${D.desempenho.n_previsoes} previsões · repetir a bandeira: ${pct(ac.persistencia[0])}</span></div>
    </div>
    ${velho ? `<p class="aviso-faixa">${Q.ausente("rodada nova não publicada")} A rodada é de ${dataBr(D.rodada.publicada_em.slice(0, 10))}: o horizonte começa em ${rot(P[0].alvo)}, que já passou. Os meses passados aparecem em cinza.</p>` : ""}
    <div class="cartao"><div class="cartao-cab"><h2>Chance de cada cor · ${rot(P[0].alvo)} a ${rot(P[P.length - 1].alvo)}</h2><span class="fraco">fundo proporcional à chance; o texto diz o número</span></div>
      <div class="tab-rola livre"><table class="tab bgrade"><thead><tr><th>Cor</th>${P.map(p => `<th class="num${p.alvo < M0() ? " passado" : ""}" ${Q.item(itemMes(p))}>${rot(p.alvo)}<small>M+${p.h}</small></th>`).join("")}</tr></thead>
      <tbody>${ORD.map(c => `<tr><th scope="row">${chip(c)}</th>${P.map(p => `<td class="num${p.alvo < M0() ? " passado" : ""}" style="--bc:${COR[c]};--a:${p.prob[c].toFixed(3)}"><span>${p.prob[c] >= 0.005 ? pct(p.prob[c]) : "·"}</span></td>`).join("")}</tr>`).join("")}
        <tr class="sep"><td colspan="${P.length + 1}">Esperado e cenários</td></tr>
        <tr><th scope="row">GSF · PLD gatilho</th>${P.map(p => `<td class="num">${n(p.gsf_esp, 2)} · ${n(p.pld_esp, 0)}</td>`).join("")}</tr>
        <tr><th scope="row">Seco (P10)</th>${P.map(p => `<td class="num">${chip(p.cor_li)}</td>`).join("")}</tr>
        <tr><th scope="row">Úmido (P90)</th>${P.map(p => `<td class="num">${chip(p.cor_ls)}</td>`).join("")}</tr></tbody></table></div></div>
    <div class="grade2"><div class="cartao"><div class="cartao-cab"><h2>ENA do SIN · realizado e projetado</h2><span class="fraco">mil MWmed · mira compartilhada</span></div><div id="g-ena"></div></div>
      <div class="cartao"><div class="cartao-cab"><h2>GSF · realizado e projetado</h2><span class="fraco">faixa entre seco e úmido</span></div><div id="g-gsf"></div></div></div>`;
  const vals = (k, src) => xs.map(m => { const r = src.find(x => x.mes === m); return r && r[k] != null ? r[k] : null; });
  Q.grafico(el.querySelector("#g-ena"), { xs, rotX: rot, h: 200, eixo: "band-meses", titulo: "ENA do SIN", series: [
    { nome: "Faixa seco–úmido", cor: "var(--s1)", tipo: "faixa", lo: vals("ena_li", Pj).map(v => v && v / 1000), hi: vals("ena_ls", Pj).map(v => v && v / 1000) },
    { nome: "MLT", cor: "var(--ink-3)", v: xs.map(m => { const r = R.find(x => x.mes === m) || Pj.find(x => x.mes === m); return r ? r.mlt / 1000 : null; }), tracejado: true },
    { nome: "Realizado", cor: "var(--ink)", v: vals("ena", R).map(v => v && v / 1000), pontos: true },
    { nome: "Esperado", cor: "var(--s1)", v: vals("ena_esp", Pj).map(v => v && v / 1000) }], casas: 1, fmtY: v => n(v, 0) });
  Q.grafico(el.querySelector("#g-gsf"), { xs, rotX: rot, h: 200, eixo: "band-meses", titulo: "GSF", series: [
    { nome: "Faixa seco–úmido", cor: "var(--s1)", tipo: "faixa", lo: vals("gsf_li", Pj), hi: vals("gsf_ls", Pj) },
    { nome: "Realizado", cor: "var(--ink)", v: vals("gsf", R), pontos: true }, { nome: "Esperado", cor: "var(--s1)", v: vals("gsf_esp", Pj) }], refs: [{ v: D.modelo.gsf_verde, nome: "GSF verde" }], casas: 2, fmtY: v => n(v, 2) });
}

function abaHistorico(el) {
  const H = D.historico, ac = D.desempenho.acerto_por_h;
  const anos = [...new Set(H.map(h => h.mes.slice(0, 4)))];
  el.innerHTML = `<div class="cartao"><div class="cartao-cab"><h2>Bandeira de cada mês desde ${anos[0]}</h2><span class="fraco">passe o mouse para o adicional, o GSF e o PLD</span></div>
      <div class="bfaixa">${anos.map(y => `<div class="bano"><span>${y}</span>${Array.from({ length: 12 }, (_, i) => { const m = `${y}-${String(i + 1).padStart(2, "0")}`, h = H.find(x => x.mes === m);
        return h ? `<i ${Q.item(itemOficial(h))} style="--bc:${COR[h.cor] || "var(--ink-4)"}" data-dica="${esc(`${rot(m)}: ${h.cor} · adicional R$ ${n(h.adicional / 10, 3)}/100 kWh${h.gsf != null ? ` · GSF ${n(h.gsf, 2)} · PLD ${n(h.pld, 0)}` : ""}`)}">${h.cor === "Verde" ? "" : h.cor[0] + (h.cor.match(/\d/) || [""])[0]}</i>` : `<i class="vazio"></i>`; }).join("")}</div>`).join("")}</div>
      <div class="legenda-b">${ORD.map(chip).join("")}</div></div>
    <div class="cartao"><div class="cartao-cab"><h2>Acerto da cor por horizonte</h2><span class="fraco">${D.desempenho.n_previsoes} previsões, ${D.desempenho.n_decks} decks (${esc(D.desempenho.periodo || "")})</span></div><div id="g-ac"></div></div>`;
  Q.grafico(el.querySelector("#g-ac"), { xs: ac.modelo.map((_, i) => `M+${i + 1}`), rotX: String, h: 200, series: [
    { nome: "Teto (chuva real)", cor: "var(--ink-4)", v: ac.oraculo.map(v => v * 100), tracejado: true }, { nome: "Modelo", cor: "var(--s1)", v: ac.modelo.map(v => v * 100), pontos: true },
    { nome: "Repetir a bandeira", cor: "var(--s3)", v: ac.persistencia.map(v => v * 100) }, { nome: "Ano anterior", cor: "var(--s4)", v: ac.ano_anterior.map(v => v * 100) }], y0: 0, y1: 100, casas: 0, fmtY: v => n(v, 0) + "%" });
}

/* ---------------- widget da Mesa: próximos 6 meses em barras empilhadas, o último mês oficial marcado ---------------- */
const UIW = { cen: "esp" };
const TXT_B = { "Verde": "oklch(0.22 0.03 150)", "Amarela": "oklch(0.25 0.04 90)", "Vermelha 1": "oklch(0.99 0 0)", "Vermelha 2": "oklch(0.99 0 0)" };
const seg = (c, f) => `<i style="--bc:${COR[c] || "var(--ink-4)"};--bt:${TXT_B[c] || "var(--ink)"};flex:${f}" title="${esc(c)}${f < 1 ? " " + pct(f) : ""}">${f >= 0.12 ? curta(c) : ""}</i>`;
function widgetBandeiras(corpo, ctx) {
  const cen = UIW.cen, m0 = M0(), H = D.historico, of = P.map(p => p.anunciada ? { mes: p.alvo, cor: p.anunciada } : H.find(h => h.mes === p.alvo)).filter(Boolean), ult = H[H.length - 1];
  ctx.acoes(`<span class="seg mini" role="group" aria-label="Cenário">${[["esp", "Esperado"], ["li", "Seco"], ["ls", "Úmido"]].map(([k, t]) => `<button type="button" data-wcen="${k}" aria-pressed="${cen === k}" data-dica="${CENS.find(c => c[0] === k)[1]}">${t}</button>`).join("")}</span>`);
  const colOf = ult && !P.some(p => p.alvo === ult.mes) ? `<div class="bw-mes oficial ref" role="listitem" ${Q.item(itemOficial(ult))}><span class="bw-top">${curta(ult.cor)}</span><span class="bw-barra">${seg(ult.cor, 1)}</span><span class="bw-rot">${rot(ult.mes)}</span><span class="bw-of">◆ oficial</span></div>` : "";
  corpo.innerHTML = `<div class="bw" role="list" style="--n:${P.length + (colOf ? 1 : 0)}">${colOf}${P.map(p => { const t = topo(p), anunc = of.find(o => o.mes === p.alvo);
    const barra = cen === "esp" ? ORD.filter(c => p.prob[c] > 0.004).map(c => seg(c, +p.prob[c].toFixed(3))).join("") : seg(p["cor_" + cen], 1);
    return `<div class="bw-mes${p.alvo < m0 ? " passado" : ""}${anunc ? " oficial" : ""}" role="listitem" ${Q.item(itemMes(p))}>
      <span class="bw-top">${cen === "esp" ? `${pct(p.prob[t])}` : `GSF ${n(p["gsf_" + cen], 2)}`}</span><span class="bw-barra">${barra}</span><span class="bw-rot">${rot(p.alvo)}</span><span class="bw-of">${anunc ? `◆ oficial ${curta(anunc.cor)}` : p.alvo < m0 ? "passou" : `M+${p.h}`}</span></div>`; }).join("")}</div>
    <p class="wg-dica">${cen === "esp" ? "Chance de cada cor no esperado (a da mais provável no topo)" : `Cor no cenário ${cen === "li" ? "seco (P10)" : "úmido (P90)"}, com o GSF`} · Vd verde, Am amarela, V1 e V2 vermelhas · ◆ bandeira oficial. Clique num mês para o detalhe.</p>`;
  ctx.el.querySelectorAll("[data-wcen]").forEach(b => b.onclick = () => { UIW.cen = b.dataset.wcen; ctx.remontar(); });
  const a = atual(), t = topo(a);
  ctx.pe({ quando: quando(), estado: a.prob[t] < 0.7 ? "atencao" : "ok", estadoTxt: "Faixa: chance da cor mais provável abaixo de 70% = atenção",
    nota: `${rot(a.alvo)}: ${t.toLowerCase()} ${pct(a.prob[t])}${ult ? ` · oficial ${rot(ult.mes)} ${ult.cor.toLowerCase()}` : ""}` });
}
const widgets = [{ id: "proj", nome: "Bandeiras · 6 meses", tam: "M", ordem: 20, rota: "#band/projecao", montar: widgetBandeiras }];
function alertas() {
  const L = [], q = D.rodada.publicada_em;
  if (P[0].alvo < M0()) L.push({ id: `band:velha:${D.rodada.id}`, estado: "semdados", titulo: `Rodada das Bandeiras de ${dataBr(q.slice(0, 10))}: horizonte já começou`, desde: q, prazo: 35, valor: Q.ausente("rodada nova não publicada"), regra: "Sem dados: o primeiro mês do horizonte já passou",
    texto: `O horizonte da rodada começa em ${rot(P[0].alvo)}, que já não é futuro. Falta a rodada com um deck mais novo (deck atual ${rot(D.deck)}).`, rota: "#band/projecao" });
  P.forEach(p => { const nv = 1 - p.prob.Verde;
    if (nv >= 0.15) L.push({ id: `band:incerta:${p.alvo}:${D.rodada.id}`, estado: "pendente", titulo: `${rot(p.alvo)}: ${pct(nv)} de chance de bandeira não verde`, desde: q, prazo: 35, valor: `${pct(p.prob.Amarela)} amarela`, regra: "Chance de não verde ≥ 15% (até o anúncio da ANEEL)",
      texto: `Verde ${pct(p.prob.Verde)}, amarela ${pct(p.prob.Amarela)}, vermelha 1 ${pct(p.prob["Vermelha 1"], 1)}. GSF esperado ${n(p.gsf_esp, 2)}, PLD gatilho R$ ${n(p.pld_esp, 2)}.`, rota: "#band/projecao",
      serie: { xs: P.map(x => x.alvo), rotX: rot, series: [{ nome: "Chance de não verde", cor: "var(--am)", tipo: "barra", v: P.map(x => (1 - x.prob.Verde) * 100) }], refs: [{ v: 15, nome: "15%" }], casas: 0 } }); });
  const H = D.historico, u = H[H.length - 1], ant = H.slice(-4, -1);
  if (u && u.cor === "Verde" && ant.length && ant.every(h => h.cor !== "Verde")) L.push({ id: `band:rec:${u.mes}`, estado: "recuperando", titulo: `Bandeira voltou a verde em ${rot(u.mes)}`, desde: q, prazo: 35, valor: chip("Verde"),
    regra: "Bandeira não verde nos 3 meses anteriores", texto: `${ant.map(h => `${rot(h.mes)} ${h.cor.toLowerCase()}`).join(", ")}; ${rot(u.mes)} verde (GSF ${n(u.gsf, 2)}, PLD ${n(u.pld, 0)}).`, rota: "#band/historico",
    serie: { xs: H.slice(-12).map(h => h.mes), rotX: rot, series: [{ nome: "Adicional (R$/MWh)", cor: "var(--am)", tipo: "barra", v: H.slice(-12).map(h => h.adicional) }], casas: 2 } });
  return L;
}
function comandos() {
  return P.map(p => ({ titulo: `Bandeiras · ${rot(p.alvo)}`, sub: `chance de cada cor em ${rot(p.alvo)} (M+${p.h})`, chaves: ["bandeira", rot(p.alvo), p.alvo, p.alvo.slice(0, 4), `m+${p.h}`, Q.u.MESL[+p.alvo.slice(5, 7) - 1]], acao: () => { Q.aposMontar = () => { Q.item(itemMes(p)); Q.abrirPainel(itemMes(p).id); }; Q.ir("#band/projecao"); } }));
}
Q.registrar({
  id: "band", codigo: "band", tecla: 1, nome: "Bandeiras", icone: "band", sinonimos: ["bandeira", "tarifa", "gsf", "aneel"],
  pergunta: "Qual a bandeira tarifária dos próximos meses?",
  carregar: () => Q.script("forecast_bandeiras/produto_dados.js").then(() => { D = window.DADOS; if (!D || !D.projecoes) throw new Error("produto_dados.js não definiu window.DADOS."); P = D.projecoes; }),
  frescor: () => `<span class="fr-lbl">Rodada</span>${frHtml()}`,
  abas: [{ id: "projecao", nome: "Projeção", montar: abaProjecao, chaves: ["chance", "cor"] }, { id: "historico", nome: "Histórico e desempenho", montar: abaHistorico, chaves: ["acerto", "desempenho"] }],
  widgets, alertas, comandos,
});
})();
