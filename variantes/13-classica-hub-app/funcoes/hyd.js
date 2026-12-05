/* funcoes/hyd.js · Hydro Inflow Similarity (ENA) no hub · variante 13
 *
 * Conteúdo REAL do app (quant-energia-app/web/hydro_inflow_similarity: index, clima, fundamentos e metodologia),
 * recontado para o hub. O app não faz conta no navegador ("contas no Python, desenho no JS"): aqui também só se
 * escolhe a atualização com o mês em curso (atualizacao.previsoes, h = 0) quando existe, senão a rodada mensal,
 * com horizonte até M+12. O número é o modelo-v1 (persistência ajustada; o clima não entra nele); os anos similares
 * são uma recomposição à parte, tracejada, nunca a previsão. Não há chuva por bacia no app.
 * Dados: dados/hydro_inflow_similarity/ (produto.json; clima.json, fundamentos.json, metodologia.json e
 * historico_rodadas.json sob demanda). DADOS REAIS: não commitar.
 */
(function (raiz) {
"use strict";
const Hub = raiz.Hub;
if (!Hub) return;
const U = Hub.u, { esc, n, sn, rot, dataBr, dataHoraBr, MES, MESL, eixo, S } = U;
const DIR = "hydro_inflow_similarity/";
const H_MAX = 12;
const NOME = { SE: "SE agregado", "SE-sul": "SE-sul", "SE-resto": "SE-resto", S: "Sul", NE: "Nordeste", N: "Norte" };
const NOME4 = { SE: "Sudeste", S: "Sul", NE: "Nordeste", N: "Norte", "SE-sul": "SE-sul", "SE-resto": "SE-resto" };
const SUBS4 = ["SE", "S", "NE", "N"];
const somaMes = (p, k) => { const d = new Date(+p.slice(0, 4), +p.slice(5, 7) - 1 + k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const sec = (num, titulo, id) => `<h2${id ? ` id="${id}"` : ""}><span class="sn">${num}</span>${titulo}</h2>`;
const niv = (grupo, ops, atual, r) => `<span class="niv" role="group" aria-label="${r}">${ops.map(([v, t]) => `<button type="button" data-nv="${grupo}" data-v="${v}" aria-pressed="${Array.isArray(atual) ? atual.includes(v) : String(atual) === String(v)}">${t}</button>`).join("")}</span>`;
const filtro = (r, html) => `<div class="filtros"><span class="f-rot">${r}</span>${html}</div>`;
const chave = (id, r, on) => `<label class="h-chave"><input type="checkbox" id="${id}" ${on ? "checked" : ""}><span class="trilho"></span>${r}</label>`;
const setK = (el, alvo) => { const m = Hub.k(alvo).match(/"([^"]+)"/); el.dataset.k = m[1]; return el; };
function tile(r, v, d, alvo) { return `<div class="tile ${alvo ? "k" : ""}" ${alvo ? Hub.k(alvo) + ' tabindex="0" role="button"' : ""}><span class="r">${r}</span><span class="v">${v}</span><span class="d">${d}</span></div>`; }
const pctv = (v, c = 0) => v == null ? "—" : n(v, c) + "%";
/** afasta para cima rótulos de texto que se encostam (como empilharRotulos do padrão do app) */
function empilhar(rotulos, largura = 46, altura = 12) {
  const postos = [];
  rotulos.forEach(r => { let y = r.y; while (postos.some(q => Math.abs(q.x - r.x) < largura && Math.abs(q.y - y) < altura)) y -= altura; r.el.setAttribute("y", y); postos.push({ x: r.x, y }); });
}
const grade = (svg, e, y, m, w, fmt = v => n(v)) => e.t.forEach(t => {
  S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), stroke: Math.abs(t) < 1e-9 ? "var(--ink-3)" : "var(--rule)" });
  S(svg, "text", { x: m.l - 6, y: y(t) + 3, "text-anchor": "end" }, fmt(t)); });
function ligaNiv(area, mapa) {   // botões de filtro: data-nv → função(v, botão)
  area.addEventListener("click", e => {
    const b = e.target.closest("[data-nv]"); if (!b || !mapa[b.dataset.nv]) return;
    const g = b.dataset.nv;
    if (mapa[g].multi) { mapa[g](b.dataset.v, b); return; }
    area.querySelectorAll(`[data-nv="${g}"]`).forEach(x => x.setAttribute("aria-pressed", x.dataset.v === b.dataset.v));
    mapa[g](b.dataset.v, b);
  });
}

/* ---------------- dados ---------------- */
let P = null, CARGA = null;
const X = {};   // derivados do produto
function dados() {
  if (!CARGA) CARGA = Hub.carregar(DIR + "produto.json").then(d => {
    P = d;
    const R = d.rodada, A = d.atualizacao, O = d.observado;
    X.R = R; X.A = A; X.O = O; X.I = R.insumos; X.PREV = A ? A.previsoes : R.previsoes;
    X.ultimoAlvo = somaMes(R.emissao, H_MAX);
    X.MESES = [...O.meses];
    for (let k = 1; somaMes(O.meses.at(-1), k) <= X.ultimoAlvo; k++) X.MESES.push(somaMes(O.meses.at(-1), k));
    X.iEmissao = X.MESES.indexOf(R.emissao);
    X.ANOS_SIM = (d.similares.anos || []).map(a => a.ano);
    Hub.alertas();
    return d;
  }).catch(e => { CARGA = null; throw e; });
  return CARGA;
}
const prev = nome => X.PREV.filter(p => p.nome === nome && p.alvo <= X.ultimoAlvo).sort((a, b) => a.alvo < b.alvo ? -1 : 1);
const simDe = nome => ((P.similares.por_nome || {})[nome] || []).filter(p => p.h <= H_MAX);
const rodadaDe = (nome, alvo) => X.R.previsoes.find(q => q.nome === nome && q.alvo === alvo);
const mltDe = (nome, mm) => P.mlt_sub[nome][+mm.slice(5, 7) - 1];
const obsDe = (nome, mm) => { const io = X.O.meses.indexOf(mm); return io >= 0 && X.O.pct[nome][io] != null ? { v: X.O.pct[nome][io], parcial: X.O.parcial[io] } : null; };
const emCurso = nome => prev(nome)[0];
const curtoMes = p => X.A && p.h === 0 ? `${rot(p.alvo)} (${X.A.dias} dias)` : rot(p.alvo);
const extra = k => Hub.carregar(DIR + k + ".json");
function metaLinha() {
  const I = X.I, R = X.R, A = X.A;
  return `<p class="meta"><span>ENA ONS até ${rot(I.ultimo_mes_ena)}</span><span>ERSST v6 até ${rot(I.ultimo_mes_ersst)}</span><span>Niño 3.4 rel. ${n(I.nino34_rel_3m, 2)} (${esc(I.regime_enso.toLowerCase())})</span><span>${esc(R.versao)}</span>${A ? `<span>Atualização com ${rot(A.mes)} parcial (${A.dias} dias, até ${dataBr(A.ate)})</span>` : ""}<span>Rodada de ${rot(R.emissao)} · registrada ${dataHoraBr(R.registrada_em)}</span><span class="selo-real">dados reais</span></p>`;
}

/* ---------------- detalhe de um mês (inspetor) ---------------- */
function detalheMes(nome, mm) {
  const p = prev(nome).find(q => q.alvo === mm), o = obsDe(nome, mm), ps = simDe(nome).find(q => q.alvo === mm), pr = rodadaDe(nome, mm);
  const L = [];
  if (o) L.push([`Realizado${o.parcial ? " (parcial)" : ""}`, `${n(o.v, 1)}% · ${n(o.v / 100 * mltDe(nome, mm))} MWmed`]);
  if (p) { L.push(["Modelo-v1 (média)", `${n(p.media, 1)}% · ${n(p.media / 100 * mltDe(nome, mm))} MWmed`]); L.push(["Faixa p10–p90", `${n(p.p10, 1)}–${n(p.p90, 1)}%`]); L.push(["Mediana (p50)", `${n(p.p50, 1)}%`]);
    if (p.anomalia_gw != null) L.push(["Anomalia", `${sn(p.anomalia_gw, 2)} GWmed`]); }
  if (pr && X.A) L.push([`Rodada de ${rot(X.R.emissao)}`, `${n(pr.media, 1)}% (${n(pr.p10, 1)}–${n(pr.p90, 1)})`]);
  if (ps) L.push(["Anos similares (recomposição)", `${n(ps.media, 1)}% (mín.–máx. ${n(ps.minimo, 1)}–${n(ps.maximo, 1)})`]);
  L.push(["MLT do mês", `${n(mltDe(nome, mm))} MWmed`]);
  const anos = ps ? Object.entries(ps.anos).map(([a, v]) => `<tr><th>${a}</th><td class="n">${n(v, 1)}%</td></tr>`).join("") : "";
  Hub.detalhe(`${NOME[nome]} · ${rot(mm)}`, `<dl>${L.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>
    ${anos ? `<h4 style="margin:0;font-size:0.9rem">Cada ano similar, sobre o normal de hoje</h4><div class="rolagem"><table><tbody>${anos}</tbody></table></div>` : ""}
    <p class="leg">${p && p.h === 0 && X.A ? `Mês em curso: estimado pelos ${X.A.dias} dias observados até ${dataBr(X.A.ate)}, corrigidos pelo padrão do mesmo mês nos anos anteriores. ` : ""}O número é o modelo-v1 (persistência ajustada); a recomposição pelos similares é um cenário ao lado, não a previsão.</p>`);
}

/* =====================================================================================================================
   ABA 1 · ENA
   ===================================================================================================================== */
const UI = { se: "SE", tab: "geral", gwSub: "SE", gwModo: "blocos", traj: "SE", trajG: "sim", disp: false, arm: false, hist: ["sim"], ensoSim: true, cgrupo: "pacifico" };
const M4 = { l: 38, r: 10, t: 14, b: 24 }, rotX = mm => /-(01|07)$/.test(mm);
function serie(svg, nome, w, h, m) {
  svg.replaceChildren();
  const Pv = prev(nome), obs = X.O.pct[nome], O = X.O, MESES = X.MESES, iE = X.iEmissao;
  const hi = Math.max(...obs.filter(v => v != null), ...Pv.map(p => p.p90)) * 1.05, e = eixo(0, hi, 5);
  const x = i => m.l + i * (w - m.l - m.r) / (MESES.length - 1), y = v => m.t + (h - m.t - m.b) * (1 - (v - e.a) / (e.b - e.a));
  grade(svg, e, y, m, w);
  const ix = p => MESES.indexOf(p.alvo), v0 = obs[O.meses.indexOf(X.R.emissao)];
  const banda = [[x(iE), y(v0)], ...Pv.map(p => [x(ix(p)), y(p.p90)]), ...Pv.slice().reverse().map(p => [x(ix(p)), y(p.p10)])];
  S(svg, "polygon", { points: banda.map(q => q.join(",")).join(" "), fill: "var(--faixa)" });
  S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(100), y2: y(100), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
  S(svg, "line", { x1: x(iE), x2: x(iE), y1: m.t, y2: h - m.b, stroke: "var(--ink-3)", "stroke-dasharray": "2 3" });
  S(svg, "text", { x: x(iE) - 4, y: m.t + 2, "text-anchor": "end" }, "último mês fechado");
  const cheios = obs.map((v, i) => [i, v]).filter(([i, v]) => v != null && !O.parcial[i]);
  S(svg, "polyline", { points: cheios.map(([i, v]) => `${x(i)},${y(v)}`).join(" "), fill: "none", stroke: "var(--ink)", "stroke-width": 2 });
  O.parcial.forEach((p, i) => { if (p) S(svg, "circle", { cx: x(i), cy: y(obs[i]), r: 4.5, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 1.5 }); });
  S(svg, "polyline", { points: [[x(iE), y(v0)], ...Pv.map(p => [x(ix(p)), y(p.media)])].map(q => q.join(",")).join(" "), fill: "none", stroke: "var(--accent)", "stroke-width": 2.2 });
  const PS = simDe(nome);
  if (PS.length) S(svg, "polyline", { points: [[x(iE), y(v0)], ...PS.map(p => [x(ix(p)), y(p.media)])].map(q => q.join(",")).join(" "), fill: "none", stroke: "var(--h-sim)", "stroke-width": 2, "stroke-dasharray": "5 3" });
  const dx = (w - m.l - m.r) / (MESES.length - 1);
  MESES.forEach((mm, i) => {
    if (rotX(mm)) S(svg, "text", { x: x(i), y: h - 8, "text-anchor": "middle" }, rot(mm));
    const io = O.meses.indexOf(mm), p = Pv.find(q => q.alvo === mm), ps = PS.find(q => q.alvo === mm), pr = X.A ? rodadaDe(nome, mm) : null;
    const partes = [`<b>${rot(mm)}</b> · ${NOME[nome]}`];
    if (io >= 0 && obs[io] != null) partes.push(`realizado ${n(obs[io])}%${O.parcial[io] ? " (parcial)" : ""}`);
    if (p) partes.push(`modelo-v1 ${n(p.media)}% (p10–p90 ${n(p.p10)}–${n(p.p90)}%)${X.A && p.h === 0 ? " · mês em curso" : ""}`);
    if (pr) partes.push(`rodada de ${rot(X.R.emissao)}: ${n(pr.media)}%`);
    if (ps) partes.push(`anos similares ${n(ps.media)}% (${Object.entries(ps.anos).map(([a, v]) => `${a}: ${n(v)}`).join(" · ")})`);
    if (nome === "SE" && io >= 0) partes.push(`SE-sul ${n(O.pct["SE-sul"][io])}% · SE-resto ${n(O.pct["SE-resto"][io])}%`);
    if (nome === "SE-sul" && io >= 0) partes.push(`Paranapanema ${n(O.bacias.PARANAPANEMA[io])}% · Paraná incr. ${n(O.bacias.PARANA[io])}%`);
    if (nome === "SE-resto" && io >= 0) partes.push(`Grande ${n(O.bacias.GRANDE[io])}% · Paranaíba ${n(O.bacias.PARANAIBA[io])}%`);
    const alvo = S(svg, "rect", { x: x(i) - dx / 2, y: m.t, width: dx, height: h - m.t - m.b, class: "hit" });
    Hub.dicaEm(alvo, partes.join("<br>"));
    if (p || io >= 0) setK(alvo, () => detalheMes(nome, mm));
  });
}
function resumoTxt(nome) {
  const p = emCurso(nome), io = X.O.meses.length - 1, ps = simDe(nome).find(q => q.alvo === p.alvo);
  return `${curtoMes(p)}: <b>${n(p.media)}%</b> (${n(p.p10)}–${n(p.p90)})` + (ps ? ` · <span class="h-simc">similares ${n(ps.media)}%</span>` : "") + (X.O.parcial[io] ? ` · realizado parcial ${n(X.O.pct[nome][io])}%` : "");
}
function painelEna(nome, svgId, resId) {
  const svg = document.getElementById(svgId); if (!svg) return;
  document.getElementById(resId).innerHTML = resumoTxt(nome);
  serie(svg, nome, 520, 250, M4);
}
function tabelaMes() {
  const el = document.getElementById("h-tab"); if (!el) return;
  const v = UI.tab, alvos = prev("SE").map(p => p.alvo);
  const cel = (pc, nome, mm, cls = "") => pc == null ? `<td class="n ${cls}">—</td>` : `<td class="n k ${cls}" ${Hub.k(() => detalheMes(nome, mm))}>${n(pc)}%<span class="mw">${n(pc / 100 * mltDe(nome, mm))}</span></td>`;
  const linha = (r, vals, ini) => `<tr${ini ? ' class="ini"' : ""}><th>${r}</th>${vals.join("")}</tr>`;
  let corpo, leg;
  if (v === "geral") {
    corpo = ["SE-sul", "SE-resto", "SE", "S", "NE", "N"].map(k => linha(`<b>${NOME[k]}</b> · modelo-v1`, alvos.map(mm => cel(prev(k).find(q => q.alvo === mm)?.media, k, mm)), true) +
      linha(`<span class="h-simc">anos similares</span>`, alvos.map(mm => cel(simDe(k).find(q => q.alvo === mm)?.media, k, mm, "h-simc")))).join("");
    leg = "Média do modelo-v1 e da recomposição pelos anos similares, mês a mês. Embaixo de cada %, em cinza, o valor em MWmed (% × MLT do mês).";
  } else {
    const Pm = mm => prev(v).find(q => q.alvo === mm), PS = mm => simDe(v).find(q => q.alvo === mm);
    corpo = linha("MLT (MWmed)", alvos.map(mm => `<td class="n fraco">${n(mltDe(v, mm))}</td>`)) +
      linha("Realizado", alvos.map(mm => { const o = obsDe(v, mm); return o ? `<td class="n">${n(o.v)}%${o.parcial ? '<span class="mw">parcial</span>' : ""}<span class="mw">${n(o.v / 100 * mltDe(v, mm))}</span></td>` : '<td class="n">—</td>'; }), true) +
      linha("<b>Modelo-v1</b>", alvos.map(mm => cel(Pm(mm)?.media, v, mm)), true) +
      linha("faixa p10–p90", alvos.map(mm => `<td class="n fraco">${Pm(mm) ? `${n(Pm(mm).p10)}–${n(Pm(mm).p90)}%` : "—"}</td>`)) +
      linha('<b class="h-simc">Anos similares</b>', alvos.map(mm => cel(PS(mm)?.media, v, mm, "h-simc")), true) +
      X.ANOS_SIM.map(String).map(a => linha(a, alvos.map(mm => cel(PS(mm)?.anos?.[a], v, mm)))).join("");
    leg = "Modelo-v1: média e faixa p10–p90. Anos similares: média da recomposição e cada ano (a ENA daquele ano sobre o normal de hoje). Embaixo de cada %, em cinza, o valor em MWmed.";
  }
  el.innerHTML = `<table class="h-tmes"><thead><tr><th>% da MLT</th>${alvos.map(mm => `<th class="n">${rot(mm)}</th>`).join("")}</tr></thead><tbody>${corpo}</tbody></table>`;
  document.getElementById("h-tab-leg").textContent = leg;
  Hub.prepara(el);
}
function copiarTab(msg) {
  const alvos = prev("SE").map(p => p.alvo), c = v => v == null ? "" : v.toFixed(1).replace(".", ",");
  const L = [["subsistema", "serie", ...alvos].join("\t")];
  ["SE-sul", "SE-resto", "SE", "S", "NE", "N"].forEach(k => {
    L.push([k, "modelo-v1", ...alvos.map(mm => c(prev(k).find(q => q.alvo === mm)?.media))].join("\t"));
    L.push([k, "p10", ...alvos.map(mm => c(prev(k).find(q => q.alvo === mm)?.p10))].join("\t"));
    L.push([k, "p90", ...alvos.map(mm => c(prev(k).find(q => q.alvo === mm)?.p90))].join("\t"));
    L.push([k, "similares", ...alvos.map(mm => c(simDe(k).find(q => q.alvo === mm)?.media))].join("\t"));
  });
  U.copiar(L.join("\n")).then(m => { msg.textContent = m; setTimeout(() => { msg.textContent = ""; }, 4000); });
}
/* contribuição de cada bacia, em GWmed acima ou abaixo da MLT */
const NOME_B = { PARANAPANEMA: "Paranapanema", TIETE: "Tietê", PARANA: "Paraná incr.", GRANDE: "Grande", PARANAIBA: "Paranaíba", IGUACU: "Iguaçu", URUGUAI: "Uruguai", JACUI: "Jacuí", "SAO FRANCISCO": "São Francisco", demais: "Demais" };
const CORES_G = ["var(--h-g1)", "var(--h-g2)", "var(--h-g3)", "var(--h-g4)", "var(--h-g5)"];
function gruposGW() {
  const C = P.contribuicao, O = X.O, NM = { S: "Sul", NE: "Nordeste", N: "Norte" }, sub = UI.gwSub;
  if (sub === "SE" && UI.gwModo === "blocos") return [["SE-sul", "SE-sul", "var(--h-sul)", O.gw["SE-sul"]], ["SE-resto", "SE-resto", "var(--h-resto)", O.gw["SE-resto"]]];
  if (sub !== "SE" && (UI.gwModo === "blocos" || sub === "N")) return [[sub, `${NM[sub]} (subsistema)`, "var(--h-g1)", O.gw[sub]]];
  const G = C[sub];
  return Object.keys(G).map((k, j) => [k, sub === "N" ? "Norte (total)" : k === "demais" ? (sub === "SE" ? "Demais do SE" : sub === "S" ? "Demais do Sul" : "Demais do NE") : NOME_B[k],
    k === "demais" ? "var(--h-demais)" : CORES_G[j % CORES_G.length], G[k]]);
}
function graficoGW() {
  const svg = document.getElementById("h-gw"); if (!svg) return;
  const sub = UI.gwSub; if (sub === "N") UI.gwModo = "blocos";
  document.querySelectorAll('[data-nv="gwmodo"]').forEach(b => { b.setAttribute("aria-pressed", b.dataset.v === UI.gwModo); if (b.dataset.v === "blocos") b.textContent = sub === "SE" ? "Blocos" : "Subsistema"; if (b.dataset.v === "bacias") { b.disabled = sub === "N"; b.title = sub === "N" ? "Tocantins e Amazonas são divididos entre Norte e Sudeste; o ONS não publica a parte de cada um." : ""; } });
  const grupos = gruposGW(), w = 1040, h = 260, m = { l: 44, r: 12, t: 12, b: 28 }, O = X.O, MESES = X.MESES;
  svg.replaceChildren();
  document.getElementById("h-gw-leg").innerHTML = grupos.map(([, t, cor]) => `<span><i style="background:${cor}"></i>${t}</span>`).join("") +
    `<span><i style="background:var(--ink);border-radius:50%;width:8px;height:8px"></i>Total do subsistema</span><span><i style="background:transparent;border:1.5px dashed var(--ink-3)"></i>Projetado (modelo-v1)</span>`;
  const totalSub = sub !== "SE" && UI.gwModo === "blocos";
  document.getElementById("h-gw-nota").textContent = totalSub && sub !== "N" ? "Subsistema fechado: anomalia total em GWmed, com a projeção do modelo-v1. Em “Bacias”, a mesma anomalia aberta pelas principais bacias." : {
    SE: UI.gwModo === "blocos" ? "SE-sul: Paranapanema, Tietê e Paraná incremental; SE-resto: o restante. Os dois blocos somam exatamente o SE, e o modelo-v1 projeta cada um." :
      "Bacias inteiramente no SE; “demais” fecha a soma (Paraíba do Sul, Doce, Paraguai e as partes do SE no Amazonas, Tocantins e São Francisco). Projeção só no total.",
    S: "Iguaçu, Uruguai e Jacuí ficam inteiras no Sul; “demais” (Capivari, Itajaí e parte do Paranapanema) fecha a soma. Projeção só no total.",
    NE: "São Francisco como bacia inteira (inclui Três Marias, que fica no SE); “demais” fecha a soma com o NE e pode ser negativo por isso. Projeção só no total.",
    N: "O Norte não é aberto por bacia: Tocantins e Amazonas são divididos entre Norte e Sudeste, e o ONS não publica a parte de cada um. Barras = total do subsistema, com a projeção do modelo-v1." }[sub];
  const projTot = mm => { const p = prev(sub).find(q => q.alvo === mm); if (!p) return null; return p.anomalia_gw ?? (p.media / 100 - 1) * P.mlt_sub[sub][+mm.slice(5, 7) - 1] / 1000; };
  const projBloco = (k, mm) => { const p = prev(k).find(q => q.alvo === mm); return p ? p.anomalia_gw : null; };
  const proj = UI.gwModo === "blocos", pB = (k, mm) => sub === "SE" ? projBloco(k, mm) : projTot(mm);
  let lo = 0, hi = 0;
  MESES.forEach(mm => { const io = O.meses.indexOf(mm), vals = io >= 0 ? grupos.map(g => g[3][io] ?? 0) : proj ? grupos.map(g => pB(g[0], mm) ?? 0) : [], t = io >= 0 ? null : projTot(mm);
    hi = Math.max(hi, vals.filter(v => v > 0).reduce((a, b) => a + b, 0), t ?? 0); lo = Math.min(lo, vals.filter(v => v < 0).reduce((a, b) => a + b, 0), t ?? 0); });
  const e = eixo(lo, hi, 5), bw = (w - m.l - m.r) / MESES.length, x = i => m.l + (i + 0.5) * bw, y = v => m.t + (h - m.t - m.b) * (1 - (v - e.a) / (e.b - e.a));
  grade(svg, e, y, m, w);
  MESES.forEach((mm, i) => {
    const io = O.meses.indexOf(mm), obs = io >= 0, parcial = obs && O.parcial[io];
    const partes = obs ? grupos.map(g => [g, g[3][io]]) : proj ? grupos.map(g => [g, pB(g[0], mm)]) : [];
    let topo = 0, base = 0;
    partes.forEach(([g, v]) => { if (v == null) return; const y0 = v >= 0 ? topo : base, y1 = y0 + v; if (v >= 0) topo = y1; else base = y1;
      S(svg, "rect", { x: x(i) - bw * 0.36, y: Math.min(y(y0), y(y1)), width: bw * 0.72, height: Math.max(Math.abs(y(y1) - y(y0)) - 1, 0.5), fill: g[2], opacity: obs ? (parcial ? 0.6 : 1) : 0.35, stroke: obs ? null : g[2], "stroke-dasharray": obs ? null : "3 2" }); });
    const tot = obs ? (sub === "SE" ? O.gw.SE[io] : O.gw[sub][io]) : projTot(mm);
    if (tot != null) S(svg, "circle", { cx: x(i), cy: y(tot), r: 3.2, fill: obs ? "var(--ink)" : "var(--surface)", stroke: obs ? "var(--surface)" : "var(--ink)", "stroke-width": 1.5 });
    if (/-(01|04|07|10)$/.test(mm)) S(svg, "text", { x: x(i), y: h - 8, "text-anchor": "middle" }, rot(mm));
    const alvo = S(svg, "rect", { x: x(i) - bw / 2, y: m.t, width: bw, height: h - m.t - m.b, class: "hit" });
    const txt = `<b>${rot(mm)}</b>${!obs ? " · projetado (modelo-v1)" : parcial ? " · parcial" : ""}<br>` + partes.filter(([, v]) => v != null).map(([g, v]) => `${g[1]} ${sn(v, 1)}`).join("<br>") + (tot != null ? `<br><b>Total ${sn(tot, 1)} GWmed</b>` : "");
    Hub.dicaEm(alvo, txt);
    setK(alvo, { t: `${NOME4[sub]} · ${rot(mm)} · GWmed contra a MLT`, l: [...partes.filter(([, v]) => v != null).map(([g, v]) => [g[1], `${sn(v, 2)} GWmed`]), ...(tot != null ? [["Total", `${sn(tot, 2)} GWmed`]] : [])], n: !obs ? "Projetado pelo modelo-v1." : parcial ? "Mês parcial." : "Realizado (ONS)." });
  });
  S(svg, "line", { x1: x(X.iEmissao) + bw / 2, x2: x(X.iEmissao) + bw / 2, y1: m.t, y2: h - m.b, stroke: "var(--ink-3)", "stroke-dasharray": "2 3" });
}
async function abaEna(area) {
  await dados(); area.classList.add("hyd");
  const R = X.R, A = X.A, pc = Object.fromEntries(["SE", "S", "NE", "N", "SE-sul", "SE-resto"].map(k => [k, emCurso(k)]));
  const p1 = k => prev(k)[1], rSE = rodadaDe("SE", pc.SE.alvo);
  const h1 = `${curtoMes(pc.SE)}: SE em ${n(pc.SE.media)}% da MLT, Sul ${n(pc.S.media)}%, Nordeste ${n(pc.NE.media)}% e Norte ${n(pc.N.media)}%`;
  const lead = `Modelo-v1 (persistência ajustada; o clima não entra no número) a partir do mês em curso${A ? `, com ${A.dias} dias observados até ${dataBr(A.ate)}` : ""}. No SE, o SE-sul está em <b>${n(pc["SE-sul"].media)}%</b> e o SE-resto em <b>${n(pc["SE-resto"].media)}%</b>. ${A && rSE ? `A rodada de ${rot(R.emissao)}, feita antes desses dias, previa ${n(rSE.media)}% para o SE: a projeção já parte do mês em curso.` : ""}`;
  const tl = k => { const a = pc[k], b = p1(k), r = rodadaDe(k, a.alvo);
    return tile(`${NOME4[k]} · ${curtoMes(a)}`, `<span class="num">${n(a.media)}%</span>`, `${rot(b.alvo)} ${n(b.media)}% (${n(b.p10)}–${n(b.p90)})${A && r ? ` · rodada previa ${n(r.media)}%` : ""}`, () => detalheMes(k, a.alvo)); };
  area.innerHTML = `<section class="cab"><p class="rotulo">Hidrologia · ENA · horizonte ${rot(somaMes(R.emissao, 1))} a ${rot(X.ultimoAlvo)}</p><h1>${h1}</h1><p class="lead">${lead}</p>${metaLinha()}</section>
    <div class="tiles">${SUBS4.map(tl).join("")}</div>
    <section class="secao">${sec("1", "Quanta água vai chegar, do mês em curso a M+12")}
      <div class="legenda"><span><i class="l" style="border-color:var(--ink)"></i>Realizado</span><span><i style="background:transparent;border:1.5px solid var(--ink);border-radius:50%;width:10px;height:10px"></i>Mês em curso (parcial)</span><span><i class="l" style="border-color:var(--accent)"></i>Modelo-v1 com o mês em curso (média)</span><span><i style="background:var(--faixa)"></i>Faixa p10–p90</span><span><i class="t" style="border-color:var(--h-sim)"></i>Anos similares (recomposição)</span><span><i class="t" style="border-color:var(--ink-3)"></i>100% da MLT</span></div>
      <div class="h-g4">
        <div class="graf"><div class="h-ttl"><span id="h-tt-se">Sudeste, % da MLT</span>${niv("se", [["SE", "Agregado"], ["SE-sul", "SE-sul"], ["SE-resto", "SE-resto"]], UI.se, "Recorte do Sudeste")}</div><div class="h-res" id="h-res-SE"></div><svg id="h-g-SE" viewBox="0 0 520 250" role="img" aria-label="ENA do Sudeste realizada e projetada"></svg></div>
        ${["S", "NE", "N"].map(k => `<div class="graf"><div class="h-ttl"><span>${NOME4[k]}, % da MLT</span></div><div class="h-res" id="h-res-${k}"></div><svg id="h-g-${k}" viewBox="0 0 520 250" role="img" aria-label="ENA do ${NOME4[k]} realizada e projetada"></svg></div>`).join("")}
      </div>
      <p class="leg">A projeção parte do mês em curso: o mês parcial é estimado pelos dias já observados (corrigidos pelo padrão do mesmo mês nos anos anteriores) e o modelo-v1 segue dali; com 20 dias, isso reduz o erro do mês em ~60% e o do mês seguinte em 4% a 11% em relação à rodada do fim do mês anterior. A rodada mensal fica registrada e aparece na dica. Escala própria em cada painel; a linha de 100% da MLT é a referência comum. SE-sul: Paranapanema, Tietê e Paraná incremental (43% da MLT do SE); SE-resto: Grande, Paranaíba e demais. A faixa larga do Sul reflete a habilidade baixa da persistência nesse subsistema. Clique num mês para o detalhe. Fonte: ONS; projeção do modelo-v1.</p>
      <details class="rec"><summary>Tabela mês a mês: modelo-v1, faixa e anos similares</summary>
        <div class="barra-f" style="margin-bottom:10px">${filtro("Recorte", niv("tab", [["geral", "Visão geral"], ["SE-sul", "SE-sul"], ["SE-resto", "SE-resto"], ["SE", "SE"], ["S", "Sul"], ["NE", "Nordeste"], ["N", "Norte"]], UI.tab, "Recorte da tabela"))}<button type="button" class="btn" id="h-copiar">Copiar tabela</button><span class="leg" id="h-copiado" aria-live="polite"></span></div>
        <div class="rolagem" id="h-tab"></div><p class="leg" id="h-tab-leg" style="margin-top:8px"></p></details>
    </section>
    <section class="secao">${sec("2", "De onde vem a água: cada bloco e cada bacia, em GWmed")}
      <div class="barra-f">${filtro("Subsistema", niv("gwsub", [["SE", "Sudeste"], ["S", "Sul"], ["NE", "Nordeste"], ["N", "Norte"]], UI.gwSub, "Subsistema"))}${filtro("Detalhe", niv("gwmodo", [["blocos", "Blocos"], ["bacias", "Bacias"]], UI.gwModo, "Detalhe"))}</div>
      <div class="lado"><div class="graf"><div class="legenda" id="h-gw-leg"></div><svg id="h-gw" viewBox="0 0 1040 260" role="img" aria-label="Anomalia de ENA por bacia em GWmed"></svg><p class="leg" id="h-gw-nota"></p></div>
      <aside class="bloco porque"><h3>Por que o número é esse</h3><ol>
        <li>O modelo-v1 é a <strong>persistência ajustada</strong>: leva adiante a anomalia atual de cada subsistema com a memória medida em 1931–2025; o clima não entra no número.</li>
        <li>O SE é a soma de dois blocos: o <strong>SE-sul</strong> (${n(pc["SE-sul"].media)}% no mês em curso) puxa para cima e o <strong>SE-resto</strong> (${n(pc["SE-resto"].media)}%) fica perto do normal.</li>
        <li>A faixa p10–p90 vem dos erros que a mesma regra cometeu no passado; no Sul ela é larga (${rot(p1("S").alvo)}: ${n(p1("S").p10)}–${n(p1("S").p90)}%) porque a persistência ali tem pouca habilidade.</li>
        <li>Os anos similares (tracejado) são um cenário ao lado, recomposto sobre o normal de hoje: estão na aba 2.</li></ol></aside></div>
    </section>
    <p class="aviso-pe">Projeção em % da MLT vigente (ONS, 28/03/2026). O modelo-v1 é a persistência ajustada: carrega a anomalia atual de cada subsistema com a memória medida em 1931–2025; o clima não entra no número. Uma rodada publicada nunca é recalculada. Método, testes e limitações na aba 4 (tecla M).</p>`;
  const pintaSE = () => { document.getElementById("h-tt-se").textContent = UI.se === "SE" ? "Sudeste, % da MLT" : `Sudeste · ${NOME[UI.se]}, % da MLT`; painelEna(UI.se, "h-g-SE", "h-res-SE"); };
  pintaSE(); ["S", "NE", "N"].forEach(k => painelEna(k, "h-g-" + k, "h-res-" + k));
  tabelaMes(); graficoGW();
  ligaNiv(area, { se: v => { UI.se = v; pintaSE(); }, tab: v => { UI.tab = v; tabelaMes(); }, gwsub: v => { UI.gwSub = v; graficoGW(); }, gwmodo: v => { UI.gwModo = v; graficoGW(); } });
  area.querySelector("#h-copiar").addEventListener("click", () => copiarTab(area.querySelector("#h-copiado")));
}

/* =====================================================================================================================
   ABAS 2–4 (preenchidas abaixo)
   ===================================================================================================================== */
const MESES_T = ["jul", "ago", "set", "out", "nov", "dez", "jan", "fev", "mar", "abr", "mai", "jun"];
function trajetoria() {
  const svg = document.getElementById("h-traj"); if (!svg) return;
  const T = P.trajetorias, Y = T.ano_atual, nome = UI.traj, pos = mm => (+mm.slice(0, 4) - Y) * 12 + (+mm.slice(5, 7) - 7);
  const serieT = (a, k) => T.anos[a][k], armT = (a, k) => (T.anos[a].armazenavel || {})[k] || null;
  document.getElementById("h-tt-traj").textContent = `${NOME[nome]}: ENA mensal de julho a junho de dois anos depois, % da MLT`;
  ["h-nota-arm", "h-leg-arm"].forEach(i => { document.getElementById(i).hidden = !UI.arm; });
  ["h-nota-disp", "h-leg-disp"].forEach(i => { document.getElementById(i).hidden = !UI.disp; });
  const anos = (UI.trajG === "sim" ? X.ANOS_SIM : T.fortes).map(String), atual = T.anos[String(Y)];
  const Pv = prev(nome), PS = simDe(nome);
  const armAnos = UI.arm ? [...anos, String(Y)].filter(a => armT(a, nome)) : [];
  const w = 1040, h = 300, m = { l: 40, r: 76, t: 12, b: 28 };
  svg.replaceChildren();
  const vals = [...anos.flatMap(a => serieT(a, nome)), ...serieT(String(Y), nome), ...armAnos.flatMap(a => armT(a, nome)), ...Pv.map(p => p.media), ...PS.map(p => p.media), ...(UI.disp ? PS.map(p => p.maximo) : [])].filter(v => v != null);
  const e = eixo(0, Math.max(...vals), 5), x = i => m.l + i * (w - m.l - m.r) / 23, y = v => m.t + (h - m.t - m.b) * (1 - (v - e.a) / (e.b - e.a));
  [[4, 9], [16, 21]].forEach(([a, b]) => S(svg, "rect", { x: x(a) - 4, y: m.t, width: x(b) - x(a) + 8, height: h - m.t - m.b, fill: "var(--vazio)" }));
  grade(svg, e, y, m, w);
  S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(100), y2: y(100), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
  for (let i = 0; i < 24; i += 3) S(svg, "text", { x: x(i), y: h - 8, "text-anchor": "middle" }, `${MESES_T[i % 12]}${i >= 12 ? "/+1" : ""}`);
  const fins = [];
  anos.forEach(a => { const pts = serieT(a, nome).map((q, i) => q == null ? null : [x(i), y(q)]).filter(Boolean); if (!pts.length) return;
    S(svg, "polyline", { points: pts.map(p => p.join(",")).join(" "), fill: "none", stroke: "var(--h-pers)", "stroke-width": 1.6 });
    const u = pts.at(-1); fins.push({ t: a, x: u[0], y: u[1] }); });
  armAnos.forEach(a => { const at = a === String(Y), pa = armT(a, nome).map((q, i) => q == null ? null : [x(i), y(q)]).filter(Boolean); if (!pa.length) return;
    S(svg, "polyline", { points: pa.map(p => p.join(",")).join(" "), fill: "none", stroke: at ? "var(--h-s)" : "var(--h-pers)", "stroke-width": at ? 2 : 1.3, "stroke-dasharray": "2 3" });
    const u = pa.at(-1); fins.push({ t: `${a} armaz.`, x: u[0], y: u[1], cor: at ? "var(--h-s)" : null }); });
  const v = serieT(String(Y), nome), iR = pos(X.R.emissao), vR = v[iR];
  if (UI.disp && PS.length) S(svg, "polygon", { points: [[x(iR), y(vR)], ...PS.map(p => [x(pos(p.alvo)), y(p.maximo)]), ...PS.slice().reverse().map(p => [x(pos(p.alvo)), y(p.minimo)])].map(q => q.join(",")).join(" "), fill: "var(--h-sim)", "fill-opacity": 0.14 });
  const linhaProj = (L, cor, tr) => { const L2 = L.filter(p => pos(p.alvo) <= 23); if (!L2.length) return;
    S(svg, "polyline", { points: [[x(iR), y(vR)], ...L2.map(p => [x(pos(p.alvo)), y(p.media)])].map(q => q.join(",")).join(" "), fill: "none", stroke: cor, "stroke-width": 1.8, "stroke-dasharray": tr ? "5 3" : null });
    const u = L2.at(-1); fins.push({ t: tr ? "similares" : "modelo-v1", x: x(pos(u.alvo)), y: y(u.media), cor }); };
  linhaProj(Pv, "var(--accent)", false); linhaProj(PS, "var(--h-sim)", true);
  const pts = v.map((q, i) => q == null ? null : [x(i), y(q), i]).filter(Boolean), iP = v.findIndex((_, i) => atual.parcial[i]);
  const cheios = iP > 0 ? pts.filter(p => p[2] < iP) : pts;
  S(svg, "polyline", { points: cheios.map(p => `${p[0]},${p[1]}`).join(" "), fill: "none", stroke: "var(--h-s)", "stroke-width": 3 });
  if (iP > 0 && v[iP] != null) { const a = pts.find(p => p[2] === iP - 1), b = pts.find(p => p[2] === iP);
    S(svg, "line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "var(--h-s)", "stroke-width": 2, "stroke-dasharray": "3 3" });
    S(svg, "circle", { cx: b[0], cy: b[1], r: 4.5, fill: "var(--surface)", stroke: "var(--h-s)", "stroke-width": 2 }); }
  const ult = cheios.at(-1);
  S(svg, "text", { x: ult[0] - 6, y: ult[1] - 8, "text-anchor": "end", class: "forte halo", style: "fill:var(--h-s)" }, String(Y));
  empilhar(fins.map(f => ({ el: S(svg, "text", { x: f.x + 6, y: f.y + 3, style: f.cor ? `fill:${f.cor}` : null }, f.t), x: f.x + 6, y: f.y + 3 })), 40, 11);
  const dx = (w - m.l - m.r) / 23;
  for (let i = 0; i < 24; i++) {
    const mm = `${Y + Math.floor((i + 6) / 12)}-${String((i + 6) % 12 + 1).padStart(2, "0")}`;
    const r = S(svg, "rect", { x: x(i) - dx / 2, y: m.t, width: dx, height: h - m.t - m.b, class: "hit" });
    Hub.dicaEm(r, () => {
      const L = [`<b>${MESES_T[i % 12]}/${mm.slice(2, 4)}</b> · ${NOME[nome]}, % da MLT`];
      if (v[i] != null) L.push(`${Y}: <b>${n(v[i])}%</b>${atual.parcial[i] ? " (parcial)" : ""}${UI.arm && armT(String(Y), nome) && armT(String(Y), nome)[i] != null ? ` · armaz. ${n(armT(String(Y), nome)[i])}%` : ""}`);
      const pv = Pv.find(p => p.alvo === mm), ps = PS.find(p => p.alvo === mm);
      if (pv) L.push(`Modelo-v1: <b>${n(pv.media)}%</b> (p10–p90 ${n(pv.p10)}–${n(pv.p90)})`);
      if (ps) L.push(`Similares: <b>${n(ps.media)}%</b>${UI.disp ? ` (mín.–máx. ${n(ps.minimo)}–${n(ps.maximo)})` : ""}`);
      const comp = anos.map(a => [a, serieT(a, nome)[i]]).filter(([, q]) => q != null).sort((a, b) => b[1] - a[1]);
      if (comp.length) L.push(comp.map(([a, q]) => `${a} ${n(q)}`).join(" · "));
      return L.join("<br>"); });
    if (prev(nome).some(p => p.alvo === mm) || X.O.meses.includes(mm)) setK(r, () => detalheMes(nome, mm));
  }
}
function umidoPainel(caixa, nome, titulo) {
  const Um = P.umido, d = document.createElement("div"); d.className = "graf"; caixa.appendChild(d);
  d.innerHTML = `<div class="h-ttl"><span>${titulo}</span></div>`;
  const w = 500, h = 210, m = { l: 34, r: 8, t: 20, b: 22 }, svg = S(d, "svg", { viewBox: `0 0 ${w} ${h}`, role: "img", "aria-label": `ENA de cada período úmido: ${titulo}` });
  const todos = ["SE", "S", "NE", "N", "SE-sul", "SE-resto"].flatMap(k => Um[k]).filter(v => v != null), e = eixo(0, Math.max(...todos), 4), v = Um[nome];
  const bw = (w - m.l - m.r) / Um.anos.length, x = i => m.l + (i + 0.5) * bw, y = q => m.t + (h - m.t - m.b) * (1 - (q - e.a) / (e.b - e.a));
  grade(svg, e, y, m, w);
  const destaque = i => { const ano = Um.anos[i];
    if (UI.hist.includes("sim") && X.ANOS_SIM.includes(ano)) return "var(--h-sim)";
    if (UI.hist.includes("enf") && Um.fase[i] === "El Niño forte") return "var(--accent)";
    if (UI.hist.includes("lnf") && Um.fase[i] === "La Niña forte") return "var(--h-resto)";
    return null; };
  const rot_ = [];
  Um.anos.forEach((ano, i) => { const q = v[i]; if (q == null) return; const cor = destaque(i);
    const r = S(svg, "rect", { x: x(i) - bw * 0.4, y: y(q), width: bw * 0.8, height: y(0) - y(q), fill: cor || "var(--h-pers)", opacity: cor ? 1 : 0.75 });
    Hub.dicaEm(r, `<b>Úmido ${ano}/${String(ano + 1).slice(2)}</b>${X.ANOS_SIM.includes(ano) ? " · ano similar" : ""}${Um.fase[i] && Um.fase[i] !== "outro" ? ` · ${Um.fase[i]}` : ""}<br>${titulo}: ${n(q)}% da MLT<br>Niño 3.4 rel. out–dez: ${n(Um.enso[i], 2)}`);
    if (cor) rot_.push({ el: S(svg, "text", { x: x(i), y: y(q) - 3, "text-anchor": "middle", class: "ano", style: `fill:${cor}` }, ano), x: x(i), y: y(q) - 3 });
    if (ano % 20 === 0) S(svg, "text", { x: x(i), y: h - 6, "text-anchor": "middle" }, ano); });
  S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(100), y2: y(100), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
  empilhar(rot_, 26, 10);
}
function desenharHist() {
  const a = document.getElementById("h-hist"), b = document.getElementById("h-hist-se"); if (!a) return;
  a.replaceChildren(); b.replaceChildren();
  [["SE", "Sudeste (agregado)"], ["S", "Sul"], ["NE", "Nordeste"], ["N", "Norte"]].forEach(([k, t]) => umidoPainel(a, k, t));
  [["SE-sul", "SE-sul (Paranapanema, Tietê, Paraná incr.)"], ["SE-resto", "SE-resto (Grande, Paranaíba e demais)"]].forEach(([k, t]) => umidoPainel(b, k, t));
}
function graficoEnso() {
  const svg = document.getElementById("h-enso"); if (!svg) return;
  document.getElementById("h-leg-enso-sim").hidden = !UI.ensoSim;
  const E = P.enso, ES = P.enso_similares, w = 520, h = 260, m = { l: 34, r: UI.ensoSim ? 36 : 8, t: 10, b: 22 };
  svg.replaceChildren();
  const meses = UI.ensoSim ? ES.meses : E.meses, ix = mm => meses.indexOf(mm), extras = UI.ensoSim ? Object.values(ES.anos).flat() : [];
  const vals = [...E.mensal, ...E.tres_meses, ...extras].filter(q => q != null), e = eixo(Math.min(0, ...vals), Math.max(1.6, ...vals), 5);
  const x = i => m.l + i * (w - m.l - m.r) / (meses.length - 1), y = q => m.t + (h - m.t - m.b) * (1 - (q - e.a) / (e.b - e.a));
  grade(svg, e, y, m, w, t => n(t, 1));
  S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(1.5), y2: y(1.5), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
  if (UI.ensoSim) {
    const fins = [];
    Object.entries(ES.anos).forEach(([a, v]) => { const pts = v.map((q, i) => q == null ? null : [x(i), y(q), i, q]).filter(Boolean);
      S(svg, "polyline", { points: pts.map(p => `${p[0]},${p[1]}`).join(" "), fill: "none", stroke: "var(--h-pers)", "stroke-width": 1.3 });
      const u = pts.at(-1); fins.push({ el: S(svg, "text", { x: u[0] + 4, y: u[1] + 3 }, a), x: u[0] + 4, y: u[1] + 3 }); });
    empilhar(fins, 30, 10);
  }
  const pts = arr => E.meses.map((mm, i) => arr[i] == null ? null : `${x(ix(mm))},${y(arr[i])}`).filter(Boolean).join(" ");
  S(svg, "polyline", { points: pts(E.mensal), fill: "none", stroke: "var(--accent)", "stroke-width": 1.8 });
  S(svg, "polyline", { points: pts(E.tres_meses), fill: "none", stroke: "var(--ink)", "stroke-width": 2 });
  const dx = (w - m.l - m.r) / (meses.length - 1);
  meses.forEach((mm, i) => {
    if (rotX(mm)) S(svg, "text", { x: x(i), y: h - 6, "text-anchor": "middle" }, rot(mm));
    const k = E.meses.indexOf(mm);
    const a = S(svg, "rect", { x: x(i) - dx / 2, y: m.t, width: dx, height: h - m.t - m.b, class: "hit" });
    Hub.dicaEm(a, () => { const L = [`<b>${rot(mm)}</b>`];
      if (k >= 0) L.push(`mensal ${n(E.mensal[k], 2)} · 3 meses ${n(E.tres_meses[k], 2)}${E.oni[k] != null ? `<br>ONI oficial (CPC) ${n(E.oni[k], 2)}` : ""}`);
      if (UI.ensoSim) L.push(Object.entries(ES.anos).map(([an, v]) => v[i] == null ? "" : `${an}: ${n(v[i], 2)}`).filter(Boolean).join(" · "));
      return L.join("<br>"); });
  });
}
async function abaSimilares(area) {
  await dados(); area.classList.add("hyd");
  const SIM = P.similares, I = X.I, v = P.rodada.vies_el_nino_forte, n34 = P.enso.mensal.at(-1), dn3 = I.nino34_rel_3m - (P.enso.tres_meses.at(-4) ?? NaN);
  const D = P.similares_desempenho, achar = (k, rec) => D.find(d => d.nome === k && d.recorte === rec && d.ref === "PER");
  const ganhaF = ["S", "N", "SE-sul", "SE", "SE-resto", "NE"].filter(k => { const d = achar(k, "El Niño forte"); return d && d.ic05 > 0; });
  const s1 = k => simDe(k)[0];
  area.innerHTML = `<section class="cab"><p class="rotulo">Hidrologia · Similares e El Niño · rodada de ${rot(X.R.emissao)}</p>
      <h1>Anos similares ao ENSO de hoje: ${SIM.anos.map(a => a.ano).join(" · ")}. Um cenário ao lado do modelo-v1, não a previsão</h1>
      <p class="lead">Niño 3.4 relativo de <b>${n(I.nino34_rel_3m, 2)}</b> na média de 3 meses (${esc(I.regime_enso.toLowerCase())}), subindo ${sn(dn3, 2)} em 3 meses; o último mês publicado já marca ${n(n34, 2)}. A camada de El Niño forte está <b>${v.ativa ? "ativa" : "inativa"}</b> pela média de 3 meses (limiar 1,50) e, quando ativa, não altera o número do modelo.</p>${metaLinha()}</section>
    <div class="tiles">
      ${tile("Ano mais parecido", `<span class="num">${SIM.anos[0].ano}</span>`, `Niño 3.4 ${n(SIM.anos[0].n, 2)} · ${sn(SIM.anos[0].dn, 2)} em 3 meses · distância ${n(SIM.anos[0].distancia, 2)}`, { t: "Anos similares", l: SIM.anos.map(a => [String(a.ano), `Niño 3.4 ${n(a.n, 2)} · ${sn(a.dn, 2)} em 3 meses · distância ${n(a.distancia, 2)}`]), n: "Os 5 anos na mesma fase do ENSO com nível e subida do Niño 3.4 mais próximos na mesma época do ano." })}
      ${tile(`Sul · ${rot(s1("S").alvo)}`, `<span class="num">${n(s1("S").media)}%</span>`, `similares (mín.–máx. ${n(s1("S").minimo)}–${n(s1("S").maximo)}) · modelo-v1 ${n(prev("S").find(p => p.alvo === s1("S").alvo).media)}%`, () => detalheMes("S", s1("S").alvo))}
      ${tile("Onde os similares merecem peso", `<span class="num peq">${ganhaF.length ? ganhaF.map(k => NOME[k]).join(" e ") : "nenhum"}</span>`, `ganham do modelo-v1 com folga em El Niño forte (CRPSS, 1 a 6 meses)`, null)}
      ${tile("Camada de El Niño forte", `<span class="num peq">${v.ativa ? "Ativa" : "Inativa"}</span>`, `3 meses ${n(I.nino34_rel_3m, 2)} · último mês ${n(n34, 2)} · limiar 1,50`, () => document.getElementById("h-s4")?.scrollIntoView({ behavior: "smooth", block: "start" }))}
    </div>
    <section class="secao">${sec("1", "Os 5 anos mais parecidos com o ENSO de hoje e onde eles merecem peso")}
      <div class="g2"><div class="bloco"><h3>Os anos similares</h3><div class="h-chips">${SIM.anos.map(a => `<div class="h-chip" ${Hub.k({ t: `Ano similar ${a.ano}`, l: [["Mês de referência", rot(a.mes)], ["Niño 3.4 relativo (3 meses)", n(a.n, 2)], ["Variação em 3 meses", sn(a.dn, 2)], ["Distância", n(a.distancia, 2)]] })}><b>${a.ano}</b><span>Niño 3.4 ${n(a.n, 2)} · ${sn(a.dn, 2)} em 3 meses</span></div>`).join("")}</div>
        <p class="leg">Critério: os 5 anos, na mesma fase do ENSO, com nível e subida do Niño 3.4 mais próximos na mesma época do ano. A linha tracejada verde nos gráficos repete a ENA desses anos sobre o normal dos últimos 30 anos, inclusive no mês em curso: no começo do mês, com poucos dias observados, ela é uma referência independente do dado parcial. É um cenário ao lado do modelo-v1, não o substitui.${SIM.calculado_depois ? ` Calculado em ${dataBr(P.gerado_em)} com dados até ${rot(X.R.emissao)} (a rodada foi registrada antes desta camada).` : ""}</p></div>
      <div class="bloco"><h3>Onde a recomposição merece mais peso</h3><div class="rolagem"><table><thead><tr><th></th><th class="n">Em El Niño forte</th><th class="n">Em todos os anos</th></tr></thead><tbody>${["S", "N", "SE-sul", "SE", "SE-resto", "NE"].map(k => { const c = d => !d ? '<td class="n">—</td>' : `<td class="n k ${d.ic05 > 0 ? "bom" : d.ic95 < 0 ? "ruim" : ""}" ${Hub.k({ t: `${NOME[k]} · recomposição contra o modelo-v1`, l: [["CRPSS", sn(d.crpss * 100, 1) + "%"], ["IC 90%", `${sn(d.ic05 * 100, 1)} a ${sn(d.ic95 * 100, 1)}%`], ["Recorte", d.recorte]] })}>${sn(d.crpss * 100, 0)}%</td>`; return `<tr><th>${NOME[k]}</th>${c(achar(k, "El Niño forte"))}${c(achar(k, "todos"))}</tr>`; }).join("")}</tbody></table></div>
        <p class="leg">Ganho da recomposição sobre o modelo-v1 (CRPSS, 1 a 6 meses, previsões de 1961 a 2025 feitas só com o que existia em cada data). Azul: ganha com folga estatística; laranja: perde.</p></div></div>
    </section>
    <section class="secao">${sec("2", "2026 ao lado dos anos similares")}
      <div class="barra-f">${filtro("Subsistema", niv("traj", [["SE-sul", "SE-sul"], ["SE-resto", "SE-resto"], ["SE", "SE"], ["S", "Sul"], ["NE", "Nordeste"], ["N", "Norte"]], UI.traj, "Subsistema ou bloco"))}${filtro("Comparar com", niv("trajg", [["sim", "Anos similares"], ["fortes", "El Niños fortes"]], UI.trajG, "Anos de comparação"))}${chave("h-disp", "Dispersão", UI.disp)}${chave("h-arm", "ENA armazenável", UI.arm)}</div>
      <div class="graf"><div class="h-ttl"><span id="h-tt-traj"></span></div><svg id="h-traj" viewBox="0 0 1040 300" role="img" aria-label="Trajetória de 2026 e dos anos de comparação"></svg>
        <div class="legenda"><span><i class="l" style="border-color:var(--h-pers)"></i>Anos de comparação</span><span><i class="l" style="border-color:var(--h-s);border-top-width:3px"></i>2026 (último mês parcial)</span><span><i class="l" style="border-color:var(--accent)"></i>Modelo-v1</span><span><i class="t" style="border-color:var(--h-sim)"></i>Recomposição pelos similares</span><span id="h-leg-disp" hidden><i style="background:var(--h-sim);opacity:.18"></i>Faixa dos similares (mín.–máx.)</span><span id="h-leg-arm" hidden><i class="t" style="border-color:var(--h-s)"></i>ENA armazenável</span><span><i style="background:var(--vazio)"></i>Períodos úmidos</span></div></div>
      <p class="leg" id="h-nota-disp" hidden>Faixa dos similares: do menor ao maior valor entre os 5 anos similares, cada um recomposto sobre o normal de hoje (a média deles é a linha tracejada). Com 5 anos, mínimo e máximo dizem mais que percentis; não é uma faixa de probabilidade como a p10–p90 do modelo-v1.</p>
      <p class="leg" id="h-nota-arm" hidden>ENA armazenável (pontilhado fino): a parte da ENA que os reservatórios conseguem guardar; o resto passa pelas usinas a fio d'água ou é vertido. Só existe na ENA diária do ONS, de 2000 em diante. As projeções são de ENA bruta.</p>
      <p class="leg">Cada linha cinza é um ano de comparação, de julho do ano do evento a junho de dois anos depois, com o ano escrito no fim. 2026 segue com o realizado e, a partir da rodada, com as duas projeções. A recomposição é a média dessas mesmas linhas sobre o normal de hoje (por isso não coincide com a média das linhas cinza, que estão em % da MLT da época).</p>
    </section>
    <section class="secao">${sec("3", "Os anos similares no histórico: cada período úmido (nov–abr)")}
      <div class="barra-f">${filtro("Em destaque (mais de um)", niv("hist", [["sim", "Anos similares"], ["enf", "El Niño forte"], ["lnf", "La Niña forte"]], UI.hist, "Anos em destaque"))}</div>
      <div class="h-mini4" id="h-hist"></div>
      <details class="rec"><summary>O Sudeste por bloco (SE-sul e SE-resto)</summary><div class="h-mini4" id="h-hist-se"></div></details>
      <div class="legenda"><span><i style="background:var(--h-sim)"></i>Anos similares</span><span><i style="background:var(--accent)"></i>El Niño forte</span><span><i style="background:var(--h-resto)"></i>La Niña forte (≤ −1,0)</span><span><i class="t" style="border-color:var(--ink-3)"></i>100% da MLT</span></div>
      <p class="leg">Cada barra é o período úmido que começa em novembro do ano indicado, em % da MLT. Fase pelo Niño 3.4 relativo médio de out–dez.</p>
    </section>
    <section class="secao" id="h-s4">${sec("4", "Camada de El Niño forte: para que lado a persistência errou nos eventos fortes")}
      <div class="h-linha"><span class="h-estado ${v.ativa ? "ativo" : ""}">${v.ativa ? "Ativa" : "Inativa"} pela média de 3 meses</span>${v.ativa_mes != null ? `<span class="h-estado ${v.ativa_mes ? "ativo" : ""}">${v.ativa_mes ? "Ativa" : "Inativa"} pelo último mês</span>` : ""}<span>Niño 3.4 relativo na rodada: ${n(I.nino34_rel_3m, 2)} (média de 3 meses); último mês publicado ${n(n34, 2)}. Limiar do regime forte: 1,50.</span></div>
      <div class="g2"><div class="bloco"><h3>Desvio histórico da persistência nos El Niños fortes</h3><div class="rolagem"><table><thead><tr><th>Subsistema</th><th>Direção</th><th class="n">Média (p.p.)</th><th class="n">Faixa (p.p.)</th><th class="n">Eventos</th></tr></thead><tbody>${["S", "SE-sul", "SE-resto", "SE", "N", "NE"].map(k => {
        const r = v.por_nome[k], dir = { "para cima": ["cima", "▲ acima"], "para baixo": ["baixo", "▼ abaixo"], "sem direção": ["sem", "—"] }[r.direcao], na = r.direcao === "para cima" ? r.positivos : r.direcao === "para baixo" ? r.eventos - r.positivos : null;
        return `<tr><th>${NOME[k]}</th><td><span class="h-dir ${dir[0]}">${dir[1]}</span></td><td class="n">${sn(r.media)}</td><td class="n">${sn(r.minimo)} a ${sn(r.maximo)}</td><td class="n ${na == null ? "fraco" : ""}">${na == null ? `${r.positivos}+ ${r.eventos - r.positivos}−` : `${na}/${r.eventos}`}</td></tr>`; }).join("")}</tbody></table></div>
        <p class="leg">Realizado menos previsto pela persistência, em p.p. de % MLT, média de 1 a 6 meses, nas emissões com Niño 3.4 relativo ≥ 1,5 (1965, 1972, 1982, 1991, 1997, 2015). Direção quando 5 ou 6 dos 6 eventos têm o mesmo sinal. A camada não altera o número do modelo.</p></div>
      <div class="graf"><div class="h-ttl"><span>Niño 3.4 relativo (°C)</span>${niv("ensosim", [["nao", "Só 2026"], ["sim", "Com anos similares"]], UI.ensoSim ? "sim" : "nao", "Anos similares no gráfico")}</div>
        <svg id="h-enso" viewBox="0 0 520 260" role="img" aria-label="Niño 3.4 relativo mensal e média de 3 meses"></svg>
        <div class="legenda"><span><i class="l" style="border-color:var(--accent)"></i>Mensal</span><span><i class="l" style="border-color:var(--ink)"></i>Média de 3 meses</span><span id="h-leg-enso-sim"><i class="l" style="border-color:var(--h-pers)"></i>Anos similares (mensal, mesmo calendário)</span><span><i class="t" style="border-color:var(--ink-3)"></i>Limiar 1,5</span></div>
        <p class="leg">Calculado da ERSST v6 (NOAA), tipo RONI: desconta o aquecimento médio dos trópicos. Com anos similares: o Niño 3.4 de cada ano no mesmo calendário (1997 no lugar de 2026…) e mais 9 meses, para ver o que o ENSO deles fez depois.</p></div></div>
    </section>
    <section class="secao">${sec("5", `Modelos-sombra 2026/27: as variantes em teste ao vivo`)}
      <p class="sub">Variantes registradas na rodada de ${rot(X.R.emissao)} (sem os dias de ${X.A ? rot(X.A.mes) : "o mês seguinte"}), para comparar com o realizado ao longo deste El Niño. Não são a projeção oficial.</p>
      <div class="rolagem" id="h-sombra"></div>
      <p class="leg">T2: persistência ajustada pelos anos de ENSO mais parecidos, só em regime forte (no Sul ganhou 9% sobre a persistência nos eventos fortes, 1961–2025). T7: persistência + ENSO e gradiente do Atlântico (no Norte ganhou 1,9% em todos os anos e 9,5% nos eventos fortes). Fora do regime forte, o T2 é igual ao modelo-v1.</p>
    </section>`;
  // modelos-sombra
  const sh = X.R.sombra, hs = [1, 2, 3, 4, 5, 6], gkey = s => `${s.nome}|${s.modelo}|${s.gatilho ?? ""}`, grupos = [...new Set(sh.map(gkey))], L = [];
  ["S", "SE-sul", "SE", "N"].forEach(nome => {
    if (!grupos.some(g => g.startsWith(nome + "|"))) return;
    const v1 = X.R.previsoes.filter(p => p.nome === nome);
    L.push(`<tr class="ini"><th>${NOME[nome]} · modelo-v1</th>${hs.map(h => { const p = v1.find(q => q.h === h); return `<td class="n">${p ? n(p.media) + "%" : "—"}</td>`; }).join("")}</tr>`);
    grupos.filter(g => g.startsWith(nome + "|")).forEach(g => { const [, mod, gat] = g.split("|");
      L.push(`<tr><th>${NOME[nome]} · <b>${mod}</b>${gat ? ` (gatilho ${gat === "mes" ? "último mês" : "3 meses"})` : ""}</th>${hs.map(h => { const s = sh.find(q => gkey(q) === g && q.h === h);
        return s ? `<td class="n k" ${Hub.k({ t: `${NOME[nome]} · ${mod} · ${rot(somaMes(X.R.emissao, h))}`, l: [["Média", n(s.media, 1) + "%"], ["p10–p90", `${n(s.p10, 1)}–${n(s.p90, 1)}%`], ["Modelo-v1", (v1.find(q => q.h === h) ? n(v1.find(q => q.h === h).media, 1) + "%" : "—")]], n: "Modelo-sombra: não é a projeção oficial." })}>${n(s.media)}%</td>` : '<td class="n">—</td>'; }).join("")}</tr>`); });
  });
  area.querySelector("#h-sombra").innerHTML = `<table class="h-tmes"><thead><tr><th>Subsistema · modelo</th>${hs.map(h => `<th class="n">${rot(somaMes(X.R.emissao, h))}</th>`).join("")}</tr></thead><tbody>${L.join("")}</tbody></table>`;
  trajetoria(); desenharHist(); graficoEnso();
  const hm = v => { const i = UI.hist.indexOf(v); if (i >= 0) UI.hist.splice(i, 1); else UI.hist.push(v); area.querySelectorAll('[data-nv="hist"]').forEach(x => x.setAttribute("aria-pressed", UI.hist.includes(x.dataset.v))); desenharHist(); };
  hm.multi = true;
  ligaNiv(area, { traj: v2 => { UI.traj = v2; trajetoria(); }, trajg: v2 => { UI.trajG = v2; trajetoria(); }, hist: hm, ensosim: v2 => { UI.ensoSim = v2 === "sim"; graficoEnso(); } });
  area.querySelector("#h-disp").addEventListener("change", e => { UI.disp = e.target.checked; trajetoria(); });
  area.querySelector("#h-arm").addEventListener("change", e => { UI.arm = e.target.checked; trajetoria(); });
}
/* ---------------- clima (clima.html do app) ---------------- */
const SELO = { cenario: ["cenario", "Entra no cenário"], teste: ["teste", "Em teste (modelo-sombra)"], contexto: ["", "Só contexto"], referencia: ["", "Referência oficial"] };
const F = {
  cptec: ["CPTEC/INPE, Painel El Niño (boletim mensal)", "https://clima.cptec.inpe.br/gpc/pdf/painel_el_nino_boletim_mensal_no_02.pdf"],
  ana: ["ANA, Painel El Niño (jun/2026)", "https://www.gov.br/ana/pt-br/assuntos/noticias-e-eventos/noticias/ana-reforca-monitoramento-de-rios-e-reservatorios-diante-da-chegada-do-el-nino/painel-el-nino-junho-26.pdf"],
  epcp: ["Frontiers in Earth Science (2024): El Niño do leste × do centro e a chuva na América do Sul", "https://frontiersin.org/journals/earth-science/articles/10.3389/feart.2024.1134782/full"],
  dipolo: ["Repositório UFPA: gradiente de TSM do Atlântico e chuva no Nordeste", "https://www.repositorio.ufpa.br/bitstream/2011/6310/1/Artigo_ModelosAcopladosIPCCAR4.pdf"],
  zcas: ["Annales Geophysicae (2008): TSM do Atlântico Sul subtropical e a chuva na América do Sul", "https://angeo.copernicus.org/articles/26/3457/2008"],
  iod: ["Atmosphere/MDPI (2021): Dipolo do Índico e a chuva na América do Sul", "https://www.mdpi.com/2073-4433/12/11/1437"],
  aao: ["Repositório UFSC: Oscilação Antártica e a chuva no Sul do Brasil (2001–2020)", "https://repositorio.ufsc.br/handle/123456789/233966"],
  pdo: ["International Journal of Climatology: a PDO modula as teleconexões do ENSO na América do Sul", "https://openpolar.no/Record/crwiley:10.1002%2Fjoc.1824"],
  amo: ["Water Resources Research (2024): AMO, PDO e as vazões no Brasil", "https://cris.unibo.it/bitstream/11585/1012402/1/2024_Chagas_WaterResourcesResearch_2.pdf"],
  cpc_oni: ["CPC/NOAA: ONI e RONI", "https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso/roni/"],
  cpc_prob: ["CPC/NOAA: probabilidades oficiais do ENSO", "https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso/roni/probabilities/"],
  psl: ["NOAA PSL: séries de índices climáticos", "https://psl.noaa.gov/data/timeseries/month/"],
  ersst: ["NOAA ERSST v6 (temperatura da superfície do mar)", "https://psl.noaa.gov/data/gridded/data.noaa.ersst.v6.html"],
};
const cita = (...ks) => ks.map(k => `<a href="${F[k][1]}" target="_blank" rel="noopener">${F[k][0]}</a>`).join("; ");
const MESES_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const emitida = t => { if (!t) return "—"; const [mes, ano] = t.split(" "), i = MESES_EN.indexOf(mes); return i < 0 ? t : `${MESL[i]} de ${ano}`; };
const faseEnso = v => v >= 1.5 ? "El Niño forte" : v >= 1.0 ? "El Niño moderado" : v >= 0.5 ? "El Niño fraco" : v > -0.5 ? "Neutro" : v > -1.0 ? "La Niña fraca" : "La Niña forte";
const faixa = (v, lim, alto, baixo, meio = "Perto do normal") => v >= lim ? alto : v <= -lim ? baixo : meio;
const INFO = [
  { k: "nino34_rel", nome: "Niño 3.4 relativo", unid: "°C", fase: faseEnso, lims: [0.5, 1.5, -0.5, -1.0],
    oque: "Anomalia da temperatura da superfície do mar no Pacífico equatorial central (5°S–5°N, 170°W–120°W) menos a anomalia média de todos os trópicos. Descontar o aquecimento comum dos trópicos é a ideia do RONI, que o CPC passou a usar para a força dos eventos. Calculado na ERSST v6 desde 1850; reproduz o RONI oficial com correlação de 0,999.",
    lit: () => `El Niño traz chuva acima do normal no Sul do Brasil e em parte de MS, SP e sul de MG, e chuva abaixo no Norte e no Nordeste (${cita("cptec", "ana")}).`,
    papel: "É o índice central do estudo: define os anos similares, a camada de El Niño forte e o regime do modelo-sombra. No número do modelo-v1 não entra (o número é a persistência)." },
  { k: "roni", nome: "RONI (oficial)", unid: "°C", fase: faseEnso, lims: [0.5, 1.5, -0.5, -1.0],
    oque: "Índice oficial do CPC para a força do ENSO: a média de 3 meses do Niño 3.4 relativo (ERSST v6). O valor mostrado é o do trimestre centrado no mês indicado.",
    lit: () => `Mesma leitura do Niño 3.4 relativo (${cita("cpc_oni")}).`, papel: "Referência oficial para conferir o nosso cálculo e para a previsão do CPC, que é verificada pelo RONI." },
  { k: "oni", nome: "ONI (oficial)", unid: "°C", fase: faseEnso, lims: [0.5, 1.5, -0.5, -1.0],
    oque: "Índice tradicional do CPC: média de 3 meses da anomalia do Niño 3.4, sem descontar os trópicos. Com o aquecimento dos oceanos, o ONI tende a mostrar eventos mais fortes que o RONI (2026: ONI 2,16 contra RONI 1,69 em jul–set).",
    lit: () => `É o índice mais citado no noticiário e nos boletins (${cita("cpc_oni")}).`, papel: "Referência. Pelo ONI, 2023 seria El Niño forte; pelo índice relativo, moderado. O estudo usa o relativo." },
  { k: "nino12", nome: "Niño 1+2", unid: "°C", fase: v => faixa(v, 0.5, v >= 2 ? "Pacífico leste muito quente" : "Pacífico leste quente", "Pacífico leste frio"), lims: [0.5, -0.5],
    oque: "Anomalia de temperatura do mar junto à costa do Peru e do Equador (10°S–0, 90°W–80°W). Mostra se o El Niño está concentrado no leste do Pacífico (“El Niño costeiro”) ou no centro.",
    lit: () => `O El Niño do leste do Pacífico tem o padrão clássico mais marcado (chuva no sudeste da América do Sul); o do centro tem efeito mais fraco e às vezes oposto nessa região (${cita("epcp")}).`,
    papel: "Só contexto: entrou nas correlações, mas não nos modelos. Em 2026 está no maior valor desde 1950, o que indica um evento do tipo leste." },
  { k: "soi", nome: "SOI (Oscilação Sul)", unid: "padronizado", fase: v => v <= -1 ? "Atmosfera em modo El Niño" : v <= -0.5 ? "Tendendo a El Niño" : v >= 1 ? "Atmosfera em modo La Niña" : v >= 0.5 ? "Tendendo a La Niña" : "Neutro", lims: [0.5, -0.5],
    oque: "Diferença padronizada de pressão ao nível do mar entre Taiti e Darwin: a parte atmosférica do ENSO. Negativo = El Niño (alísios enfraquecidos).",
    lit: () => `Confirma se a atmosfera está acoplada ao aquecimento do oceano; um El Niño com SOI muito negativo costuma ter impactos mais consistentes (${cita("cpc_oni")}).`, papel: "Só contexto: é redundante com o Niño 3.4 nos testes." },
  { k: "tna", nome: "Atlântico Norte tropical (TNA)", unid: "°C", fase: v => faixa(v, 0.25, "Mais quente que o normal", "Mais frio que o normal"), lims: [0.25, -0.25],
    oque: "Anomalia de temperatura do mar no Atlântico tropical norte (5,5°N–23,5°N, 57,5°W–15°W). Calculado na ERSST v6; reproduz o índice da NOAA (PSL) com correlação de 0,96.",
    lit: () => `Junto com o Atlântico Sul, define o gradiente que posiciona a ZCIT, a faixa de chuva tropical do Atlântico (${cita("dipolo")}).`, papel: "Só contexto: isolado, não teve relação significativa com a ENA. O que importa é o gradiente." },
  { k: "tsa", nome: "Atlântico Sul tropical (TSA)", unid: "°C", fase: v => faixa(v, 0.25, "Mais quente que o normal", "Mais frio que o normal"), lims: [0.25, -0.25],
    oque: "Anomalia de temperatura do mar no Atlântico tropical sul (20°S–0, 30°W–10°E). Calculado na ERSST v6.",
    lit: () => `Atlântico Sul mais quente puxa a ZCIT para o sul e favorece chuva no norte do Nordeste em fev–mai (${cita("dipolo")}).`, papel: "Só contexto, pelo mesmo motivo do TNA." },
  { k: "grad_atl", nome: "Gradiente do Atlântico (TNA − TSA)", unid: "°C", fase: v => v > 0.25 ? "Norte mais quente: ZCIT ao norte" : v < -0.25 ? "Sul mais quente: ZCIT ao sul" : "Sem gradiente marcado", lims: [0.25, -0.25],
    oque: "Diferença entre o Atlântico tropical norte e o sul (o “dipolo do Atlântico”). Positivo: norte mais quente.",
    lit: () => `Gradiente positivo afasta a ZCIT do Brasil e reduz a chuva no norte do Nordeste e na Amazônia oriental; negativo faz o contrário (${cita("dipolo")}).`,
    papel: "Em teste: é a segunda variável de maior peso no modelo do Norte (T7), que está no modelo-sombra de 2026/27. Positivo reduz a ENA do Norte." },
  { k: "atl_sul_se", nome: "Atlântico Sul na costa do Sudeste", unid: "°C", fase: v => faixa(v, 0.25, "Mais quente que o normal", "Mais frio que o normal"), lims: [0.25, -0.25],
    oque: "Anomalia de temperatura do mar entre 30°S–20°S e 50°W–40°W, em frente ao Sudeste. Definição própria do estudo (não é um índice oficial), calculada na ERSST v6.",
    lit: () => `A temperatura do Atlântico Sul subtropical influencia a posição da ZCAS, a faixa de chuva de verão do Sudeste, e pode pesar mais que o ENSO nesse ponto (${cita("zcas")}).`, papel: "Só contexto: o teste multivariado deu peso perto de zero em todos os subsistemas." },
  { k: "dmi", nome: "Dipolo do Índico (DMI/IOD)", unid: "°C", fase: v => v >= 0.4 ? "IOD positivo" : v <= -0.4 ? "IOD negativo" : "Neutro", lims: [0.4, -0.4],
    oque: "Diferença de temperatura do mar entre o oeste (50°E–70°E, 10°S–10°N) e o sudeste do Índico (90°E–110°E, 10°S–0). Positivo acima de 0,4. Calculado na ERSST v6.",
    lit: () => `IOD positivo foi associado a déficit de chuva na primavera em grande parte do Brasil (2019) e altera a umidade que chega ao Sudeste; o negativo tende ao oposto. Costuma ocorrer junto com o ENSO (${cita("iod")}).`,
    papel: "Só contexto: peso pequeno no teste multivariado. Em 2026 está positivo e subindo (percentil 98), junto com o El Niño, como em 1997." },
  { k: "aao", nome: "Oscilação Antártica (AAO/SAM)", unid: "padronizado", fase: v => v >= 1 ? "Positiva forte" : v >= 0.5 ? "Positiva" : v <= -1 ? "Negativa forte" : v <= -0.5 ? "Negativa" : "Neutra", lims: [0.5, -0.5],
    oque: "Padrão de pressão entre as latitudes médias e a Antártica (CPC, desde 1979). Muda a trajetória das frentes frias no Sul.",
    lit: () => `Fase negativa associada a chuva acima do normal no Sul do Brasil no verão e no outono (${cita("aao")}).`, papel: "Só contexto: sem relação significativa com a ENA nos testes. A série começa em 1979, o que limita a amostra." },
  { k: "pdo", nome: "Oscilação Decenal do Pacífico (PDO)", unid: "padronizado", fase: v => v >= 0.5 ? "Positiva (fase quente)" : v <= -0.5 ? "Negativa (fase fria)" : "Neutra", lims: [0.5, -0.5],
    oque: "Padrão de temperatura do mar no Pacífico Norte que muda de fase a cada 20 a 30 anos (NCEI, ERSST v5).",
    lit: () => `Quando PDO e ENSO estão na mesma fase, as teleconexões do ENSO com a chuva na América do Sul ficam mais fortes; em fases opostas, mais fracas (${cita("pdo")}).`,
    papel: "Só contexto. Em 2026 a PDO está negativa (−1,55) com um El Niño forte: fases opostas, o que pela literatura atenuaria os impactos. O filtro por PDO ainda não foi testado." },
  { k: "amo_rel", nome: "Oscilação Multidecenal do Atlântico (AMO, relativa)", unid: "°C", fase: v => faixa(v, 0.1, "Fase quente", "Fase fria"), lims: [0.1, -0.1],
    oque: "Temperatura do Atlântico Norte (0–60°N) menos a média global de 60°S a 60°N: remove o aquecimento global e deixa a oscilação de 60 a 80 anos. Calculada na ERSST v6.",
    lit: () => `AMO quente associada a menos chuva no norte do Nordeste em mar–mai; secas e cheias longas nos rios brasileiros acompanham a AMO e a PDO (${cita("amo")}).`,
    papel: "Só contexto: teve correlação negativa com o Nordeste e o Sudeste, mas pode ser coincidência com a queda de ENA desde os anos 1990. Não usada." },
  { k: "amo_ncei", nome: "AMO (NCEI, sem remover tendência)", unid: "°C", fase: v => faixa(v, 0.2, "Atlântico Norte quente", "Atlântico Norte frio"), lims: [0.2, -0.2],
    oque: "Anomalia de temperatura do Atlântico Norte (0–60°N) publicada pela NCEI, sem descontar o aquecimento global. Por isso fica em recordes nos anos recentes.",
    lit: () => `Mesma leitura da AMO relativa, mas misturada com a tendência de aquecimento (${cita("amo")}).`, papel: "Referência. Para comparar anos, o estudo usa a versão relativa." },
];
const GRUPOS = [
  { id: "pacifico", nome: "Pacífico", desc: "El Niño e La Niña (ENSO): o principal sinal climático para a ENA, sobretudo no Sul, no SE-sul e no Norte.", ks: ["nino34_rel", "roni", "oni", "nino12", "soi"] },
  { id: "atlantico", nome: "Atlântico", desc: "Temperatura do Atlântico tropical e subtropical: posiciona a ZCIT (Norte e Nordeste) e influencia a ZCAS (Sudeste).", ks: ["tna", "tsa", "grad_atl", "atl_sul_se"] },
  { id: "indico", nome: "Índico", desc: "Dipolo do Índico (IOD): efeito remoto sobre a América do Sul, muitas vezes junto com o ENSO.", ks: ["dmi"] },
  { id: "hemisferio", nome: "Hemisfério Sul", desc: "Oscilação Antártica (AAO): trajetória das frentes frias no Sul.", ks: ["aao"] },
  { id: "decadas", nome: "Décadas", desc: "PDO e AMO: oscilações lentas, de décadas, que podem reforçar ou atenuar o ENSO.", ks: ["pdo", "amo_rel", "amo_ncei"] },
];
const info = k => INFO.find(x => x.k === k), grupoDe = k => GRUPOS.find(g => g.ks.includes(k)).id;
const NOTA_TAB = {
  cpc: "Média de 3 meses, com 1 casa como publica o CPC. A cor marca os episódios pelo critério oficial: ±0,5 °C por pelo menos 5 trimestres seguidos; o tom é a intensidade do trimestre. Fonte: CPC/NOAA (ERSST v6).",
  icen: "Média de 3 meses centrada no mês. Cor pelo critério do Índice Costeiro El Niño (ICEN) do ENFEN, do Peru, aplicado à nossa série (ERSST v6, base 1991–2020): não é o ICEN oficial.",
  intensidade: "Valor mensal. Sem critério oficial de episódio: a cor só mostra o tamanho do desvio, para ver o histórico de relance.",
};
let CLIMA = null;
function leituraHoje() {
  const I = CLIMA.indices, n34 = I.nino34_rel, fEn = faseEnso(n34.valor), sobe = n34.variacao_3m > 0.1 ? "subindo" : n34.variacao_3m < -0.1 ? "caindo" : "estável";
  const prox = CLIMA.cpc_forca.linhas[1] ?? CLIMA.cpc_forca.linhas[0], ultEN = CLIMA.cpc_fases.linhas.filter(l => l.valores[2] >= 50).pop();
  const forteEN = n34.valor >= 1.5 || (prox && prox.valores[7] + prox.valores[8] >= 50);
  const g = I.grad_atl, tn = I.tna, ts = I.tsa, d = I.dmi, a = I.aao, p = I.pdo, am = I.amo_rel;
  const oposta = (p.valor <= -0.5 && n34.valor >= 0.5) || (p.valor >= 0.5 && n34.valor <= -0.5);
  return { fEn, sobe, prox, ultEN, forteEN, linhas: [
    ["pacifico", { estado: `<b>${fEn}</b> e ${sobe}: Niño 3.4 relativo ${sn(n34.valor, 2)} em ${rot(n34.ultimo_mes)}, maior que ${n(n34.percentil)}% dos meses desde 1950. ` + (prox ? `CPC: ${prox.valores[8]}% de chance de passar de 2,0 em ${prox.trimestre}` : "") + (ultEN ? `; El Niño provável até ${ultEN.trimestre}.` : "."),
      implica: forteEN ? "Nos 6 El Niños fortes desde 1961, a ENA do <b>Sul</b> e do <b>SE-sul</b> veio acima do que a persistência previa e a do <b>Norte</b>, abaixo. A direção é confiável, o tamanho não. Os anos similares ganham peso no Sul e no Norte." :
        n34.valor >= 0.5 ? "El Niño mais fraco: o Sul tende a ficar acima do normal, mas o sinal é menor e menos consistente." : n34.valor <= -0.5 ? "La Niña: efeito fraco e disperso na ENA; no histórico, só o Nordeste ficou abaixo do normal na La Niña fraca." : "ENSO neutro: sem sinal climático relevante; vale a persistência.", forte: forteEN }],
    ["atlantico", { estado: `<b>${info("grad_atl").fase(g.valor)}</b> (gradiente ${sn(g.valor, 2)}). Os dois lados do Atlântico tropical estão ${tn.valor > 0.25 && ts.valor > 0.25 ? "quentes" : "perto do normal"} (norte ${sn(tn.valor, 2)}, sul ${sn(ts.valor, 2)}).`,
      implica: g.valor > 0.25 ? "Tende a reduzir a chuva no norte do Nordeste e a ENA do <b>Norte</b> (é a segunda variável do modelo do Norte em teste)." : g.valor < -0.25 ? "Tende a favorecer a chuva no norte do Nordeste e a ENA do <b>Norte</b>." : "Sem sinal do Atlântico para o Norte e o Nordeste: nada a acrescentar ao ENSO.", forte: Math.abs(g.valor) > 0.25 }],
    ["indico", { estado: `<b>${info("dmi").fase(d.valor)}</b> (${sn(d.valor, 2)}, ${d.variacao_3m > 0.1 ? "subindo" : d.variacao_3m < -0.1 ? "caindo" : "estável"}; percentil ${n(d.percentil)}).`,
      implica: d.valor >= 0.4 ? "A literatura associa o IOD positivo a menos chuva na primavera em grande parte do Brasil; nos nossos testes o peso foi pequeno. Costuma andar junto com o El Niño (como em 1997)." : d.valor <= -0.4 ? "A literatura associa o IOD negativo a mais chuva no norte do Brasil; nos nossos testes o peso foi pequeno." : "Sem sinal relevante.", forte: false }],
    ["hemisferio", { estado: `<b>${info("aao").fase(a.valor)}</b> (${sn(a.valor, 2)}).`, implica: "Varia muito de um mês para outro e não teve efeito medido na ENA. Fase negativa persistente favoreceria chuva no Sul no verão (literatura).", forte: false }],
    ["decadas", { estado: `PDO <b>${info("pdo").fase(p.valor).toLowerCase()}</b> (${sn(p.valor, 2)}); AMO ${info("amo_rel").fase(am.valor).toLowerCase()} (${sn(am.valor, 2)}).`,
      implica: oposta ? "PDO em fase oposta ao ENSO: pela literatura, isso tende a <b>atenuar</b> os impactos do evento. Ainda não testado nos nossos dados." : "Sem combinação que mude a leitura do ENSO.", forte: oposta }],
  ] };
}
function graficoCpc() {
  const svg = document.getElementById("h-cpc"); if (!svg) return;
  const FZ = CLIMA.cpc_forca, cores = ["var(--h-frio-3)", "var(--h-frio-3)", "var(--h-frio-2)", "var(--h-frio-1)", "var(--h-neutro)", "var(--h-q1)", "var(--h-q2)", "var(--h-q3)", "var(--h-q4)"];
  const nomes = ["La Niña muito forte (≤ −2,0)", "La Niña muito forte", "La Niña forte (−1,5 a −1,0)", "La Niña fraca/moderada (−1,0 a −0,5)", "Neutro", "El Niño fraco (0,5 a 1,0)", "El Niño moderado (1,0 a 1,5)", "El Niño forte (1,5 a 2,0)", "El Niño muito forte (≥ 2,0)"];
  const w = 640, h = 300, m = { l: 38, r: 10, t: 10, b: 30 }, bw = (w - m.l - m.r) / FZ.linhas.length, y = v => m.t + (h - m.t - m.b) * (1 - v / 100);
  [0, 25, 50, 75, 100].forEach(t => { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), stroke: "var(--rule)" }); S(svg, "text", { x: m.l - 6, y: y(t) + 3, "text-anchor": "end" }, `${t}%`); });
  FZ.linhas.forEach((l, i) => { let base = 0; const x0 = m.l + i * bw + bw * 0.15;
    l.valores.forEach((v, j) => { if (!v) return; const r = S(svg, "rect", { x: x0, y: y(base + v), width: bw * 0.7, height: Math.max(0.5, y(base) - y(base + v) - 1), fill: cores[j], rx: 2 });
      Hub.dicaEm(r, `<b>${l.trimestre}</b><br>${nomes[j]}: ${v}%`); base += v; });
    S(svg, "text", { x: x0 + bw * 0.35, y: h - 10, "text-anchor": "middle", class: "forte" }, l.trimestre); });
  document.getElementById("h-cpc-leg").innerHTML = [[3, "La Niña"], [4, "Neutro"], [5, "El Niño fraco"], [6, "moderado"], [7, "forte"], [8, "muito forte (≥ 2,0)"]].map(([j, t]) => `<span><i style="background:${cores[j]}"></i>${t}</span>`).join("");
}
function fichas() {
  const box = document.getElementById("h-fichas"); if (!box) return;
  const G = GRUPOS.find(g => g.id === UI.cgrupo), I = CLIMA.indices, SUBN = { SE: "Sudeste", S: "Sul", NE: "Nordeste", N: "Norte" };
  document.getElementById("h-grupo-desc").textContent = G.desc;
  box.replaceChildren();
  G.ks.forEach(k => {
    const x = info(k), d = I[k], [cls, txt] = SELO[d.peso];
    const med = Object.keys(d.medido).length ? SUBS4.map(s => { const r = d.medido[s]; if (!r) return ""; return `<tr><th>${SUBN[s]}</th><td class="n">${sn(r.r, 2)}</td><td>${r.mes_indice} → ${r.mes_alvo}</td><td>${r.significativo ? `sim (${r.n_sig})` : "não"}</td></tr>`; }).join("") : "";
    const pes = d.pesos_t7 ? SUBS4.map(s => `${SUBN[s]} ${Object.values(d.pesos_t7[s]).map(v => sn(v, 3)).join(" / ")}`).join(" · ") : null;
    const par = d.parecidos.map(p => `<tr><th>${p.ano}</th><td class="n">${sn(p.valor, 2)}</td>${SUBS4.map(s => `<td class="n">${p.umido[s] != null ? n(p.umido[s]) + "%" : "—"}</td>`).join("")}</tr>`).join("");
    const f = document.createElement("article"); f.className = "h-ficha"; f.id = `h-f-${k}`;
    f.innerHTML = `<div class="t"><h3>${x.nome}<span class="h-selo ${cls}">${txt}</span></h3>
        <p><b>Hoje (${rot(d.ultimo_mes)}):</b> ${sn(d.valor, 2)} ${x.unid} · ${x.fase(d.valor)} · percentil ${n(d.percentil)} desde 1950.</p>
        <h4>O que é</h4><p>${x.oque}</p><h4>O que a literatura associa ao Brasil</h4><p>${x.lit()}</p><h4>Papel no estudo</h4><p>${x.papel}</p>
        ${med ? `<h4>O que medimos</h4><div class="rolagem"><table class="h-mt"><thead><tr><th>Subsistema</th><th class="n">Correlação mais forte</th><th>Índice → ENA</th><th>Significativa (casos)</th></tr></thead><tbody>${med}</tbody></table></div>` : ""}
        ${pes ? `<p class="leg">Peso no teste multivariado (T7, efeito em log da ENA por desvio-padrão): ${pes}.</p>` : ""}</div>
      <div class="g"><svg viewBox="0 0 560 230" role="img" aria-label="Histórico de ${x.nome}"></svg><p class="leg">Mensal desde ${rot(d.serie.inicio)}; tracejado: limiares de fase; ponto: último valor; em destaque, os últimos 24 meses.</p>
        ${par ? `<h4>Anos com valor parecido em ${MES[+d.ultimo_mes.slice(5, 7) - 1]} e o período úmido seguinte</h4><div class="rolagem"><table class="h-mt"><thead><tr><th>Ano</th><th class="n">Valor</th><th class="n">SE</th><th class="n">Sul</th><th class="n">NE</th><th class="n">Norte</th></tr></thead><tbody>${par}</tbody></table></div>
        <p class="leg">Média de 3 meses até ${MES[+d.ultimo_mes.slice(5, 7) - 1]} mais próxima da de hoje (${sn(d.tres_meses, 2)}); ENA de nov a abr seguinte, em % da MLT. É leitura, não previsão.</p>` : ""}</div>
      ${d.tabela ? `<details class="rec hist"><summary>Histórico completo em tabela (${d.tabela.anos.at(-1)}–${d.tabela.anos[0]})</summary><div class="h-corpo-hist"></div></details>` : ""}`;
    box.appendChild(f);
    if (d.tabela) f.querySelector("details").addEventListener("toggle", ev => { const c = ev.target.querySelector(".h-corpo-hist"); if (ev.target.open && !c.childElementCount) tabelaHistorica(c, x, d.tabela); });
    const svg = f.querySelector("svg"), w = 560, h = 230, m = { l: 36, r: 10, t: 10, b: 22 }, v = d.serie.valores, a0 = +d.serie.inicio.slice(0, 4), m0 = +d.serie.inicio.slice(5, 7) - 1;
    const vals = v.filter(q => q != null), e = eixo(Math.min(...vals, ...x.lims), Math.max(...vals, ...x.lims), 5);
    const xx = i => m.l + i * (w - m.l - m.r) / (v.length - 1), yy = q => m.t + (h - m.t - m.b) * (1 - (q - e.a) / (e.b - e.a));
    grade(svg, e, yy, m, w, t => n(t, Math.abs(e.b - e.a) < 4 ? 1 : 0));
    x.lims.forEach(l => S(svg, "line", { x1: m.l, x2: w - m.r, y1: yy(l), y2: yy(l), stroke: "var(--ink-3)", "stroke-dasharray": "3 3", opacity: 0.7 }));
    for (let ano = Math.ceil(a0 / 10) * 10; ano <= a0 + v.length / 12; ano += 10) { const i = (ano - a0) * 12 - m0; if (i >= 0) S(svg, "text", { x: xx(i), y: h - 6, "text-anchor": "middle" }, ano); }
    S(svg, "polyline", { points: v.map((q, i) => q == null ? null : `${xx(i)},${yy(q)}`).filter(Boolean).join(" "), fill: "none", stroke: "var(--ink-3)", "stroke-width": 0.9 });
    S(svg, "polyline", { points: v.map((q, i) => q == null || i < v.length - 24 ? null : `${xx(i)},${yy(q)}`).filter(Boolean).join(" "), fill: "none", stroke: "var(--accent)", "stroke-width": 2 });
    S(svg, "circle", { cx: xx(v.length - 1), cy: yy(v.at(-1)), r: 4, fill: "var(--accent)", stroke: "var(--surface)", "stroke-width": 1.5 });
    const alvo = S(svg, "rect", { x: m.l, y: m.t, width: w - m.l - m.r, height: h - m.t - m.b, fill: "transparent" });
    Hub.dicaEm(alvo, ev => { const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * w;
      const i = Math.max(0, Math.min(v.length - 1, Math.round((px - m.l) / (w - m.l - m.r) * (v.length - 1)))), mm = m0 + i;
      return `<b>${MES[mm % 12]}/${a0 + Math.floor(mm / 12)}</b><br>${x.nome}: ${v[i] == null ? "—" : sn(v[i], 2)}`; });
  });
}
function tabelaHistorica(caixa, x, t) {
  const sim = new Set(CLIMA.anos_similares || []), cls = c => c > 0 ? `q${c}` : c < 0 ? `f${-c}` : "";
  const nomeClasse = new Map(t.legenda.map(([c, , r]) => [c, r]));
  caixa.innerHTML = `<div class="h-legtab">${t.legenda.map(([c, r]) => `<span><i class="${cls(c)}"></i>${r}</span>`).join("")}${sim.size ? `<span><b style="color:var(--accent)">◆</b> ano similar ao regime atual</span>` : ""}</div>
    <div class="h-thist-c"><table class="h-thist"><thead><tr><th class="ano">Ano</th>${t.colunas.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${t.anos.map((a, i) => `<tr><th class="ano${sim.has(a) ? " sim" : ""}">${sim.has(a) ? "◆ " : ""}${a}</th>` +
      t.linhas[i].map(([v, c], j) => `<td class="${cls(c)}" data-i="${i}" data-j="${j}">${v == null ? "" : sn(v, t.casas)}</td>`).join("") + "</tr>").join("")}</tbody></table></div>
    <p class="leg">${NOTA_TAB[t.criterio]}${x.k === "soi" ? " SOI negativo é o lado do El Niño, por isso a cor quente fica nos valores negativos." : ""}${x.k === "nino34_rel" ? " Limiares fixos de 0,5, 1,0, 1,5 e 2,0 °C, os mesmos do ONI." : ""} Ano mais recente no topo.</p>`;
  Hub.dicaEm(caixa.querySelector("tbody"), ev => { const td = ev.target.closest("td[data-i]"); if (!td) return "";
    const [v, c] = t.linhas[+td.dataset.i][+td.dataset.j], a = t.anos[+td.dataset.i];
    return v == null ? `<b>${t.colunas[+td.dataset.j]} ${a}</b><br>sem dado` : `<b>${t.colunas[+td.dataset.j]} ${a}</b>${sim.has(a) ? " · ano similar" : ""}<br>${x.nome}: ${sn(v, t.casas)} ${x.unid}<br>${c ? nomeClasse.get(c) : t.criterio === "intensidade" ? "perto do normal" : "sem episódio"}`; });
}
async function abaClima(area) {
  await dados(); area.classList.add("hyd");
  area.innerHTML = `<p class="carregando">Carregando os índices climáticos (clima.json)…</p>`;
  CLIMA = await extra("clima");
  const I = CLIMA.indices, L = leituraHoje(), n34 = I.nino34_rel, P0 = CLIMA.cpc_fases, FZ = CLIMA.cpc_forca, prox = L.prox;
  const irGrupo = (g, k) => { UI.cgrupo = g; area.querySelectorAll('[data-nv="cgrupo"]').forEach(b => b.setAttribute("aria-pressed", b.dataset.v === g)); fichas(); Hub.prepara(area);
    (document.getElementById(k ? `h-f-${k}` : "h-s3") || document.getElementById("h-s3")).scrollIntoView({ behavior: "smooth", block: "start" }); };
  area.innerHTML = `<section class="cab"><p class="rotulo">Hidrologia · Clima · Pacífico, Atlântico, Índico e Hemisfério Sul (NOAA)</p>
      <h1>${L.fEn} e ${L.sobe}: Niño 3.4 relativo ${sn(n34.valor, 2)} em ${rot(n34.ultimo_mes)}, maior que ${n(n34.percentil)}% dos meses desde 1950</h1>
      <p class="lead">${prox ? `O CPC/NOAA dá <b>${prox.valores[8]}%</b> de chance de o RONI passar de 2,0 em ${prox.trimestre}${L.ultEN ? ` e El Niño provável até ${L.ultEN.trimestre}` : ""}. ` : ""}O clima não entra no número do modelo-v1: ele define os anos similares, a camada de El Niño forte e os modelos-sombra.</p>
      <p class="meta"><span>Valores até ${rot(n34.ultimo_mes)}</span><span>Previsão do CPC emitida em ${emitida(P0.emitida)}</span><span>Fontes: NOAA (CPC, PSL, NCEI)</span><span class="selo-real">dados reais</span></p></section>
    <div class="tiles">
      ${tile("Niño 3.4 relativo", `<span class="num">${sn(n34.valor, 2)}</span>`, `${sn(n34.variacao_3m, 2)} em 3 meses · média de 3 meses ${sn(n34.tres_meses, 2)}`, () => irGrupo("pacifico", "nino34_rel"))}
      ${tile(`CPC · RONI ≥ 2,0 em ${prox ? prox.trimestre : "—"}`, `<span class="num">${prox ? prox.valores[8] + "%" : "—"}</span>`, `El Niño em ${P0.linhas[1] ? P0.linhas[1].valores[2] : "—"}% · emitida em ${emitida(P0.emitida)}`, () => document.getElementById("h-s2").scrollIntoView({ behavior: "smooth", block: "start" }))}
      ${tile("Gradiente do Atlântico", `<span class="num">${sn(I.grad_atl.valor, 2)}</span>`, info("grad_atl").fase(I.grad_atl.valor), () => irGrupo("atlantico", "grad_atl"))}
      ${tile("PDO", `<span class="num">${sn(I.pdo.valor, 2)}</span>`, info("pdo").fase(I.pdo.valor), () => irGrupo("decadas", "pdo"))}
    </div>
    <section class="secao">${sec("1", "Leitura de hoje: como estão os oceanos e o que isso significa para a ENA")}
      <div class="h-leit">${L.linhas.map(([id, l]) => { const G = GRUPOS.find(g => g.id === id);
        return `<div class="it"><div class="grp">${G.nome}<button type="button" data-irg="${id}">ver índices →</button></div><div class="est"><span class="rt">Como está</span>${l.estado}</div><div class="imp ${l.forte ? "forte" : ""}"><span class="rt">O que significa para a ENA</span>${l.implica}</div></div>`; }).join("")}</div>
      <details class="rec"><summary>Os 14 índices numa tabela</summary><div class="rolagem"><table class="h-mt"><thead><tr><th>Índice</th><th class="n">Hoje</th><th>Fase</th><th class="n">3 meses</th><th class="n">Percentil desde 1950</th><th>Papel no estudo</th></tr></thead><tbody>${INFO.map(x => { const d = I[x.k];
        return `<tr><td class="k" data-irk="${x.k}">${x.nome}</td><td class="n">${sn(d.valor, 2)}</td><td>${x.fase(d.valor)}</td><td class="n">${sn(d.variacao_3m, 2)}</td><td class="n">${n(d.percentil)}</td><td>${SELO[d.peso][1]}</td></tr>`; }).join("")}</tbody></table></div></details>
    </section>
    <section class="secao" id="h-s2">${sec("2", "Previsão oficial do ENSO (CPC/NOAA)")}
      <div class="lado meio"><div class="graf"><div class="h-ttl"><span>Chance de cada fase e intensidade, por trimestre</span></div><svg id="h-cpc" viewBox="0 0 640 300" role="img" aria-label="Probabilidades oficiais do ENSO por trimestre"></svg><div class="legenda" id="h-cpc-leg"></div>
        <p class="leg">Emitida em ${emitida(P0.emitida)} pelo CPC/NOAA. Trimestres móveis: SON = set–out–nov, e assim por diante. Atualizada na segunda quinta-feira de cada mês.</p></div>
      <div class="bloco"><h3>Em números</h3><div class="rolagem"><table class="h-mt"><thead><tr><th>Trimestre</th><th class="n">La Niña</th><th class="n">Neutro</th><th class="n">El Niño</th><th class="n">RONI ≥ 2,0</th></tr></thead><tbody>${P0.linhas.map((l, i) => { const f = FZ.linhas[i] && FZ.linhas[i].valores;
        return `<tr><th>${l.trimestre}</th><td class="n">${l.valores[0]}%</td><td class="n">${l.valores[1]}%</td><td class="n"><b>${l.valores[2]}%</b></td><td class="n">${f ? f[8] + "%" : "—"}</td></tr>`; }).join("")}</tbody></table></div>
        <p class="leg">O CPC verifica as previsões pelo RONI (Niño 3.4 relativo). Um RONI acima de 2,0 seria o maior desde 1950: o máximo de 1950–2025 foi 1,92 (fev/1983).</p></div></div>
    </section>
    <section class="secao" id="h-s3">${sec("3", "Os índices, um a um")}
      <div class="barra-f">${filtro("Grupo", niv("cgrupo", GRUPOS.map(g => [g.id, g.nome]), UI.cgrupo, "Grupo de índices"))}</div>
      <p class="sub" id="h-grupo-desc"></p><div class="pilha-s" id="h-fichas"></div>
    </section>
    <section class="secao">${sec("4", "Fontes")}<ul class="h-fontes">${Object.values(F).map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join("")}</ul></section>
    <p class="aviso-pe">O que a literatura associa a cada índice é resumido de estudos publicados e não foi verificado pelo estudo, exceto onde dito “o que medimos”. As medições usam 1931–2026 (ou desde o início de cada série), correlações de Spearman entre o índice dos 3 meses até um mês e a ENA de 1 a 6 meses depois, com correção para os milhares de testes do estudo.</p>`;
  graficoCpc(); fichas();
  ligaNiv(area, { cgrupo: v => { UI.cgrupo = v; fichas(); Hub.prepara(area); } });
  area.addEventListener("click", e => { const g = e.target.closest("[data-irg]"); if (g) return irGrupo(g.dataset.irg);
    const k = e.target.closest("[data-irk]"); if (k) irGrupo(grupoDe(k.dataset.irk), k.dataset.irk); });
}
/* ---------------- desempenho, rodadas, metodologia e fundamentos ---------------- */
const CORS = { SE: "var(--accent)", S: "var(--h-s)", NE: "var(--h-ne)", N: "var(--h-n)", "SE-sul": "var(--h-sul)", "SE-resto": "var(--h-resto)" };
function graficoHab(svg, H, comIC) {
  const w = 1040, h = 250, m = { l: 44, r: 90, t: 12, b: 30 };
  const vals = Object.values(H).flatMap(d => comIC ? [...d.crpss, ...d.ic05, ...d.ic95] : d.crpss), e = eixo(Math.min(-0.05, ...vals), Math.max(...vals), 5);
  const x = hh => m.l + (hh - 1) * (w - m.l - m.r) / 17, y = v => m.t + (h - m.t - m.b) * (1 - (v - e.a) / (e.b - e.a));
  grade(svg, e, y, m, w, t => n(t, 2));
  [1, 3, 6, 9, 12, 15, 18].forEach(hh => S(svg, "text", { x: x(hh), y: h - 14, "text-anchor": "middle" }, `${hh}`));
  S(svg, "text", { x: (m.l + w - m.r) / 2, y: h, "text-anchor": "middle" }, "antecedência (meses)");
  const rr = [];
  Object.entries(H).forEach(([k, d]) => {
    if (comIC) S(svg, "polygon", { points: [...d.h.map((hh, i) => `${x(hh)},${y(d.ic95[i])}`), ...d.h.slice().reverse().map((hh, i) => `${x(hh)},${y(d.ic05[d.h.length - 1 - i])}`)].join(" "), fill: CORS[k], opacity: 0.09 });
    S(svg, "polyline", { points: d.h.map((hh, i) => `${x(hh)},${y(d.crpss[i])}`).join(" "), fill: "none", stroke: CORS[k], "stroke-width": 2 });
    d.h.forEach((hh, i) => { const c = S(svg, "circle", { cx: x(hh), cy: y(d.crpss[i]), r: 6, fill: "transparent", style: "cursor:pointer" });
      const t = `<b>${NOME4[k]}</b> · ${hh} ${hh === 1 ? "mês" : "meses"}<br>CRPSS ${n(d.crpss[i], 3)} (IC 90% ${n(d.ic05[i], 3)} a ${n(d.ic95[i], 3)})`;
      Hub.dicaEm(c, t); setK(c, { t: `${NOME4[k]} · ${hh} ${hh === 1 ? "mês" : "meses"} de antecedência`, l: [["CRPSS", n(d.crpss[i], 3)], ["Ganho sobre a climatologia", sn(d.crpss[i] * 100, 1) + "%"], ["IC 90%", `${n(d.ic05[i], 3)} a ${n(d.ic95[i], 3)}`]], n: "Fora da amostra: cada previsão de 1961 a 2025 usou só o que existia na data." }); });
    rr.push({ el: S(svg, "text", { x: x(18) + 8, y: y(d.crpss.at(-1)) + 3, class: "forte", style: `fill:${CORS[k]}` }, NOME4[k]), x: x(18) + 8, y: y(d.crpss.at(-1)) + 3 });
  });
  empilhar(rr, 80, 12);
}
const corCrp = d => d.ic05 > 0 ? "bom" : d.ic95 < 0 ? "ruim" : "";
function capsMetodologia(MET) {
  const E = MET.exemplo, D = MET.desempenho, S2 = MET.similares_desempenho;
  const ex = [
    ["1", "ENA do SE-sul nos 3 meses até a emissão", E.meses.map((m, i) => `${rot(m)} ${n(E.pct[i], 1)}%`).join(" · ")],
    ["2", "Normal de 30 anos desses meses", E.normal.map(v => n(v, 1) + "%").join(" · ")],
    ["3", "Anomalia inicial x = log(média ÷ normal)", `log(${n(E.pct.reduce((a, b) => a + b, 0) / 3, 1)} ÷ ${n(E.normal.reduce((a, b) => a + b, 0) / 3, 1)}) = ${n(E.x, 3)}`],
    ["4", `Memória ajustada para emissões de ${MESL[+E.emissao.slice(5, 7) - 1]}, 1 mês à frente (${E.n_pares} pares, 1931–2025)`, `a = ${sn(E.a, 3)} · b = ${n(E.b, 3)}`],
    ["5", "Ponto em log: a + b · x", `${sn(E.a, 3)} + ${n(E.b, 3)} × ${n(E.x, 3)} = ${n(E.ponto_log, 3)}`],
    ["6", `Normal de 30 anos de ${rot(E.alvo)}`, `${n(E.normal_alvo, 1)}% da MLT`],
    ["7", "Mediana: normal × e^ponto", `${n(E.normal_alvo, 1)} × e^${n(E.ponto_log, 3)} = ${n(E.mediana, 1)}%`],
    ["8", `Membros = mediana × e^(erros históricos; desvio ${n(E.dp_residuos, 3)})`, `média <b>${n(E.media, 1)}%</b> · p10–p90 ${n(E.p10)}–${n(E.p90)}% · ${n(E.media / 100 * E.mlt_alvo)} MWmed`],
    ["9", `Anos similares (Niño 3.4 de ${n(E.n3, 2)}, subindo ${sn(E.dn3, 2)} em 3 meses)`, `${E.anos.map(a => a.ano).join(", ")} → recomposição <b>${n(E.media_similares, 1)}%</b>`],
  ];
  if (E.realizado != null) ex.push(["10", `Realizado em ${rot(E.alvo)}${E.realizado_parcial ? " (parcial)" : ""}`, `<b>${n(E.realizado, 1)}%</b>`]);
  const rotM = { CH: "Climatologia histórica (desde 1931)", PER: "<b>Modelo-v1 (persistência ajustada)</b>", SIM: "Anos similares (recomposição)" };
  const passo = (num, t, txt, eq, tec) => `<div class="bloco"><h3>${num} · ${t}</h3><p>${txt}</p>${eq ? `<div class="eq">${eq}</div>` : ""}${tec ? `<details class="rec"><summary>Detalhe técnico</summary><ul class="lista">${tec.map(x => `<li>${x}</li>`).join("")}</ul></details>` : ""}</div>`;
  return [
    ["Em uma tela", `<p>O modelo projeta a ENA de cada subsistema para os próximos 12 meses a partir do estado atual dos rios. Ao lado dele, os anos com ENSO mais parecido com o de hoje dão um segundo cenário, que pesa mais no Sul e no Norte quando o El Niño é forte.</p>
      <div class="h-fluxo"><div><span class="n">1 · Normal</span><b>Média dos últimos 30 anos</b>Cada mês é comparado com a média do mesmo mês nos 30 anos anteriores, e não com a MLT de 1931–2024: o normal mudou.</div>
      <div><span class="n">2 · Modelo-v1</span><b>Persistência ajustada</b>A anomalia dos últimos 3 meses é levada adiante com a memória medida em 95 anos, para cada mês do ano e cada antecedência.</div>
      <div><span class="n">3 · Sudeste</span><b>Dois blocos</b>SE-sul (Paranapanema, Tietê, Paraná) e SE-resto são projetados separados e somados em MWmed.</div>
      <div><span class="n">4 · Cenário</span><b>Anos similares</b>Os 5 anos com ENSO mais parecido repetem sua ENA sobre o normal de hoje. Ao lado do modelo, sem alterá-lo.</div></div>
      <div class="eq">ENA projetada = normal de 30 anos do mês × e<sup>a + b · log(ENA dos últimos 3 meses ÷ normal desses meses)</sup> × e<sup>erro histórico</sup></div>`],
    ["Passo a passo", [
      passo(1, "Dados e corte de informação", "A série de ENA vem do ONS: a série oficial de 1931 a 2024, que aplica o parque de hoje a todo o histórico, emendada com a ENA diária de 2025 em diante. O clima vem da NOAA. Cada rodada só usa o que estava publicado no fim do mês da emissão.", null,
        ["<strong>ENA:</strong> planilhas “Histórico de ENAS” do ONS (subsistema e 23 bacias, 1931–2024) e ENA bruta diária agregada no mês desde 2025. % da MLT sobre a MLT vigente (ONS, 28/03/2026).", "<strong>Conferências:</strong> MLT do PDF = média 1931–2024 da planilha (diferença ≤ 0,01%). Planilha × diária em 2023–2024: erro médio de 0,3% a 2%. O estudo usa o Paraná incremental, e assim as 23 bacias somam o SIN.", "<strong>Clima:</strong> ERSST v6 (a mesma base do ONI do CPC): Niño 3.4 relativo (tipo RONI), Atlântico, Índico; PDO da NCEI. O Niño 3.4 calculado reproduz o ONI com correlação de 0,98 e o RONI com 0,999.", "<strong>Corte:</strong> testes automáticos confirmam que a previsão de uma emissão não muda quando se alteram dados posteriores a ela, e que uma rodada publicada nunca é recalculada."]),
      passo(2, "O normal: média dos 30 anos anteriores", "A MLT é a média de 94 anos, mas o patamar mudou: o normal do Nordeste caiu de 112% da MLT (até 1990) para 73% (1995–2024), e o do Sul subiu de 83% para 114%. Por isso o modelo mede tudo contra a média do mesmo mês nos 30 anos anteriores à emissão. Nos testes, essa troca sozinha melhora o Nordeste em 10%.", "normal<sub>m</sub> = média da ENA (% MLT) do mês m nos 30 últimos anos disponíveis na emissão"),
      passo(3, "Modelo-v1: persistência ajustada", "Um período úmido forte deixa a seca seguinte alta (correlação de 0,85 no Nordeste e 0,67 no Sudeste). O modelo mede quanto da anomalia de hoje sobrevive em cada antecedência, separadamente para cada mês do ano, e a leva adiante. A faixa vem dos erros que essa mesma regra cometeu no passado.", "log(ENA<sub>t+h</sub> ÷ normal) = a + b · log(ENA dos 3 meses até t ÷ normal desses meses) + erro",
        ["<strong>Ajuste:</strong> a e b por mínimos quadrados, um par por mês de emissão e antecedência h (1 a 18), com todas as emissões anteriores do mesmo mês cujo alvo já é conhecido (~90 pares). Refeito a cada rodada.", "<strong>Faixa:</strong> os membros são o ponto mais cada resíduo histórico do ajuste; a média dos membros é o número publicado, e p10–p90 a faixa. Cobertura medida da faixa p10–p90: 70% a 78% (o ideal seria 80%).", "<strong>Código:</strong> modelo_v1.py; versão congelada, verificada por testes."]),
      passo(4, "O Sudeste em dois blocos", "No El Niño, as bacias do sul do Sudeste (Paranapanema, Tietê e Paraná) enchem junto com o Sul, e as do norte (Grande, Paranaíba) não respondem. No agregado, uma metade anula a outra. O modelo aplica a persistência a cada bloco e soma em MWmed.", "SE = SE-sul + SE-resto (em MWmed) · SE-sul = Paranapanema + Tietê + Paraná incremental (17,8 GWmed de MLT)"),
      passo(5, "Anos similares e recomposição", "Os anos similares são os 5 anos, na mesma fase do ENSO, cujo Niño 3.4 estava mais perto do de hoje em nível e em subida, na mesma época do ano. A recomposição pega a ENA que cada um teve em relação ao normal da época e aplica sobre o normal de hoje. Ela não usa o estado atual dos rios: responde a “e se este ano repetir os parecidos?”.", "recomposição<sub>t+h</sub> = normal de hoje × média, nos 5 anos, de (ENA do ano no mês-alvo ÷ normal daquela época)",
        ["<strong>Estado:</strong> N = Niño 3.4 relativo médio dos 3 meses até a emissão; ΔN = variação de N em 3 meses. Distância euclidiana em (N, ΔN) padronizados pelos candidatos.", "<strong>Candidatos:</strong> anos anteriores com os 18 meses seguintes conhecidos e na mesma fase: N ≥ 0,5 se hoje é El Niño; N ≤ −0,5 se La Niña."]),
      passo(6, "Camada de El Niño forte", "Quando o Niño 3.4 relativo passa de 1,5, o hub mostra para que lado a persistência errou nos El Niños fortes anteriores: baixa no Sul em 6 de 6 eventos e no SE-sul em 5 de 6, e alta no Norte em 6 de 6. A direção é confiável, o tamanho não (no Sul, de +15 a +166 pontos), e por isso a camada não altera o número."),
      passo(7, "Atualização com o mês em curso", "A rodada é emitida no fim do mês, mas os dias do mês seguinte chegam todo dia. Com 20 dias observados, a média parcial já erra o mês inteiro em só 6% no Sudeste. O hub usa esses dias: estima o mês em curso pela média parcial, corrigida pelo padrão do mesmo mês nos anos anteriores, e reemite o modelo-v1 a partir dele. Em 2000–2025, isso reduziu o erro do mês em curso em 63% a 71% e o do mês seguinte em 4% a 11%. A rodada continua registrada como estava.", "mês em curso = média dos dias observados ÷ (média dos mesmos dias ÷ mês inteiro, no mesmo mês dos anos anteriores)"),
      passo(8, "Rodadas e modelo-sombra", "Cada rodada fica registrada com a previsão, os insumos e as variantes em teste, e nunca é recalculada. Como desde 1950 só houve 5 El Niños fortes, os ajustes com clima que mostraram ganho em parte dos subsistemas ficam em teste ao vivo: o ajuste por anos parecidos no Sul (T2) e no SE-sul (T3), o modelo com ENSO e Atlântico no Norte (T7) e a recomposição pelos anos similares."),
    ].join("")],
    [`Exemplo com números: SE-sul, rodada de ${rot(E.emissao)}, previsão para ${rot(E.alvo)}`, `<div class="rolagem"><table><tbody>${ex.map(([k, t, v]) => `<tr><td class="fraco" style="width:2.5rem">${k}</td><td>${t}</td><td class="n">${v}</td></tr>`).join("")}</tbody></table></div>
      <h3 style="font-size:1rem">Os anos similares para o mesmo mês</h3>
      <div class="rolagem"><table><thead><tr><th>Ano</th><th class="n">ENA em ${MESL[+E.alvo.slice(5, 7) - 1]} (% MLT)</th><th class="n">Normal da época</th><th class="n">Razão</th><th class="n">Sobre o normal de hoje</th></tr></thead><tbody>${E.anos.map(a => `<tr><th>${a.ano}</th><td class="n">${n(a.pct, 1)}%</td><td class="n">${n(a.normal_epoca, 1)}%</td><td class="n">${n(a.razao, 3)}</td><td class="n">${n(a.hoje, 1)}%</td></tr>`).join("")}<tr class="dest"><th>Média</th><td></td><td></td><td></td><td class="n"><b>${n(E.media_similares, 1)}%</b></td></tr></tbody></table></div>
      ${E.realizado != null ? `<p class="nota">Em ${rot(E.alvo)}${E.realizado_parcial ? " (parcial)" : ""}, o SE-sul está em ${n(E.realizado, 1)}%: acima do modelo-v1 (${n(E.media, 1)}%) e da recomposição (${n(E.media_similares, 1)}%), na direção que a camada de El Niño forte aponta para o SE-sul. Em ${rot(E.emissao)} o Niño 3.4 relativo de 3 meses ainda estava em ${n(E.n3, 2)}, abaixo de 1,5, e a camada não estava ativa.</p>` : ""}`],
    ["Desempenho", `<p>Cada previsão de 1961 a 2025 foi refeita como se fosse feita na época, só com os dados que existiam. A régua é a climatologia dos últimos 30 anos; o CRPSS mede quanto o erro probabilístico cai em relação a ela (acima de 0, ganha).</p>
      <div class="rolagem"><table><thead><tr><th>Ganho sobre a climatologia de 30 anos, 1 a 6 meses</th>${SUBS4.map(k => `<th class="n">${NOME4[k]}</th>`).join("")}<th class="n">Cobertura p10–p90</th></tr></thead><tbody>${["PER", "SIM", "CH"].map(mt => `<tr${mt === "PER" ? ' class="dest"' : ""}><th>${rotM[mt]}</th>${SUBS4.map(k => { const d = D.find(q => q.metodo === mt && q.nome === k); return `<td class="n ${corCrp(d)}">${sn(d.crpss * 100, 1)}%</td>`; }).join("")}<td class="n fraco">${SUBS4.map(k => D.find(q => q.metodo === mt && q.nome === k).cobertura).join(" · ")}%</td></tr>`).join("")}</tbody></table></div>
      <p class="leg">Azul: intervalo de 90% acima de zero (reamostrando anos). Climatologia histórica = média de todos os anos desde 1931. Cobertura na ordem SE · S · NE · N.</p>
      <h3 style="font-size:1rem">Onde os anos similares merecem mais peso</h3>
      <div class="rolagem"><table><thead><tr><th>Recomposição contra o modelo-v1, 1 a 6 meses</th>${["S", "N", "SE-sul", "SE", "SE-resto", "NE"].map(k => `<th class="n">${NOME[k]}</th>`).join("")}</tr></thead><tbody>${[["El Niño forte", "Em El Niño forte"], ["El Niño (N≥0,5)", "Em El Niño (Niño 3.4 ≥ 0,5)"], ["todos", "Em todos os anos"]].map(([rec, t]) => `<tr><th>${t}</th>${["S", "N", "SE-sul", "SE", "SE-resto", "NE"].map(k => { const d = S2.find(q => q.nome === k && q.recorte === rec && q.ref === "PER"); return d ? `<td class="n ${corCrp(d)}">${sn(d.crpss * 100, 0)}%</td>` : '<td class="n">—</td>'; }).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="leg">Em El Niño forte, intervalo reamostrando os 8 eventos (|N| ≥ 1,5 desde 1961). No Sul e no Norte, a recomposição ganha do modelo-v1; no Sudeste e no Nordeste, o estado atual dos rios pesa mais. O ganho por antecedência está no gráfico do topo desta aba.</p>`],
    ["O que foi testado e não entrou", `<p>Cada ideia foi testada contra a persistência, uma de cada vez, com o critério de aceite escrito antes de rodar. O padrão foi o mesmo: o clima ajuda no Sul e no Norte nos eventos fortes, e atrapalha no Sudeste e no Nordeste.</p>
      <div class="rolagem"><table><thead><tr><th>Teste</th><th>O que mudou</th><th>Resultado (1 a 6 meses)</th><th>Decisão</th></tr></thead><tbody>
      <tr><th>B1</th><td>Análogos (7 anos parecidos em ENSO e estado dos rios) no lugar da persistência</td><td>Sul +2,8%; Sudeste −5,5%, Nordeste −4,1%</td><td>não entrou</td></tr>
      <tr><th>T1</th><td>Persistência corrigida pela média dos erros dela em 7 anos de ENSO parecido</td><td>piora os 4 subsistemas (−2% a −5%)</td><td>não entrou</td></tr>
      <tr><th>T1b</th><td>Persistência + termo linear de ENSO</td><td>Sul em out–dez +6,7%; resto ≈ 0 ou negativo</td><td>não entrou</td></tr>
      <tr><th>T2</th><td>Correção do T1 só com El Niño forte (limiar 1,5)</td><td>Sul +9,0%; Sudeste −6,7%</td><td>modelo-sombra no Sul</td></tr>
      <tr><th>T3</th><td>Sudeste em dois blocos, correção só no SE-sul</td><td>dividir: +0,5%; corrigir o SE-sul: −4,0%</td><td>blocos adotados; correção no modelo-sombra</td></tr>
      <tr><th>T7</th><td>Persistência + ENSO, Atlântico, PDO e Índico com encolhimento</td><td>Norte +1,9% (+9,5% em El Niño forte); demais ≈ 0</td><td>modelo-sombra no Norte</td></tr>
      <tr><th>T8</th><td>T7 nos dois blocos do Sudeste</td><td>−1,2%</td><td>não entrou</td></tr>
      <tr><th>Similares</th><td>Recomposição pelos 5 anos na mesma fase do ENSO</td><td>El Niño forte: Sul +15%, Norte +15%; SE e NE perdem</td><td>cenário ao lado do modelo</td></tr>
      <tr><th>Similares ancorada</th><td>Recomposição partindo do mês em curso e seguindo a variação de cada ano similar</td><td>pior que a recomposição pura no SE (−17%), no Sul (−38%) e no Norte (−20%)</td><td>não entrou</td></tr>
      <tr><th>Mês em curso</th><td>Modelo-v1 reemitido com o mês parcial estimado pelos dias observados</td><td>mês em curso +63% a +71%; mês seguinte +4% a +11%</td><td>adotado: é o número principal</td></tr></tbody></table></div>`],
    ["Limitações", `<ul class="lista"><li><strong>Poucos eventos.</strong> Só 5 El Niños fortes desde 1950 pelo índice relativo (1965, 1972, 1982, 1997, 2015). 2026 pode passar do máximo histórico (1,92), fora do que o histórico viu.</li>
      <li><strong>Faixa estreita.</strong> A faixa p10–p90 do modelo-v1 cobre 70% a 78% dos casos, um pouco abaixo dos 80% esperados.</li>
      <li><strong>Norte por bacia.</strong> Tocantins e Amazonas são divididos entre Norte e Sudeste, e o ONS não publica a parte de cada um: o Norte não é aberto por bacia.</li>
      <li><strong>Revisões.</strong> O ONI e a ENA são revisados depois de publicados; o histórico usa os valores revisados, uma aproximação do que se sabia em cada data.</li>
      <li><strong>Patamar.</strong> A queda do Nordeste e do Sudeste desde os anos 1990 não está explicada no estudo; o normal de 30 anos acompanha a mudança com atraso.</li>
      <li><strong>Índice.</strong> A fase do ENSO usa o Niño 3.4 relativo (tipo RONI). Pelo ONI tradicional, 2023 seria El Niño forte; pelo relativo, moderado.</li>
      <li><strong>Sem chuva.</strong> O app não tem precipitação por bacia: tudo aqui é ENA (ONS) e temperatura do mar (NOAA).</li></ul>`],
    ["Versões e glossário", `<div class="rolagem"><table><thead><tr><th>Versão</th><th>Data</th><th>O que é</th><th>Por quê</th></tr></thead><tbody>
      <tr class="dest"><th>modelo-v1 (vigente)</th><td>21/10/26</td><td>Persistência ajustada em N, NE e S; Sudeste em dois blocos somados.</td><td>Única estrutura que ganhou da climatologia fora da amostra nos 4 subsistemas.</td></tr>
      <tr><th>anos similares</th><td>22/10/26</td><td>Cenário de recomposição pelos 5 anos na mesma fase do ENSO, ao lado do modelo.</td><td>Ganha do modelo-v1 no Sul e no Norte em El Niño forte.</td></tr>
      <tr><th>atualização diária</th><td>22/10/26</td><td>Modelo-v1 reemitido com o mês em curso estimado pelos dias observados.</td><td>Mês em curso 63% a 71% melhor e mês seguinte 4% a 11% melhor que a rodada do fim do mês anterior.</td></tr></tbody></table></div>
      <dl class="glos"><dt>ENA</dt><dd>Energia natural afluente: a energia que a vazão natural dos rios produziria nas usinas, em MWmed.</dd><dt>MLT</dt><dd>Média de longo termo: média da ENA de cada mês de 1931 a 2024, na configuração atual do parque (ONS, 28/03/2026).</dd>
      <dt>Normal de 30 anos</dt><dd>Média do mesmo mês nos 30 anos anteriores à emissão; a referência do modelo.</dd><dt>Persistência ajustada</dt><dd>O modelo-v1: leva a anomalia atual adiante com a memória medida no histórico, por mês e antecedência.</dd>
      <dt>Niño 3.4 relativo</dt><dd>Anomalia de temperatura do mar no Pacífico central menos a média dos trópicos (a ideia do RONI). Forte ≥ 1,5; moderado 1,0–1,5; fraco 0,5–1,0; La Niña ≤ −0,5.</dd>
      <dt>Anos similares</dt><dd>Os 5 anos na mesma fase do ENSO com Niño 3.4 mais parecido em nível e subida, na mesma época do ano.</dd><dt>Recomposição</dt><dd>A ENA dos anos similares aplicada sobre o normal de hoje.</dd>
      <dt>SE-sul / SE-resto</dt><dd>Paranapanema, Tietê e Paraná incremental / o restante do Sudeste.</dd><dt>CRPS / CRPSS</dt><dd>Erro de uma previsão com faixa, que pune errar o centro e a largura. CRPSS = 1 − CRPS ÷ CRPS da referência.</dd>
      <dt>Fora da amostra</dt><dd>Previsão feita só com dados anteriores à data prevista.</dd><dt>Modelo-sombra</dt><dd>Variante registrada a cada rodada para comparar com o realizado, sem ser a projeção oficial.</dd></dl>`],
  ];
}
function capsFundamentos(FU) {
  return [
    ["O normal mudou", `<p class="sub">A MLT é a média de 1931 a 2024. O “normal” de uma época é a média dos 30 anos anteriores: é contra ele que o modelo compara cada mês.</p><div class="h-mini4" id="f-normal"></div>
      <div class="legenda"><span><i style="background:var(--h-pers)"></i>ENA do ano (jan–dez)</span><span><i class="l" style="border-color:var(--accent)"></i>Normal: média dos 30 anos até o ano</span><span><i class="t" style="border-color:var(--ink-3)"></i>100% da MLT</span></div>
      <div class="rolagem"><table><thead><tr><th>Normal (média do período)</th>${SUBS4.map(k => `<th class="n">${NOME4[k]}</th>`).join("")}</tr></thead><tbody>${Object.keys(FU.normais).map(p => `<tr${p.startsWith("1995") ? ' class="dest"' : ""}><th>${p}${p.startsWith("1995") ? " (normal de hoje)" : p.startsWith("2015") ? " (última década)" : ""}</th>${SUBS4.map(k => `<td class="n">${n(FU.normais[p][k], 1)}%</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="conclusao">O <strong>Nordeste</strong> tinha normal de 112% da MLT até 1990; hoje (1995–2024) é <strong>73%</strong>, e a última década ficou em 57%. O <strong>Sul</strong> fez o caminho inverso: de 82% (1931–1960) para <strong>114%</strong>. O <strong>Sudeste</strong> oscilou entre 96% e 105%, mas a última década ficou em 85%; o <strong>Norte</strong> caiu para 84% na última década.</p>
      <p class="leg">O que pode explicar (citado pelo ONS e pela literatura, não medido no estudo): no Nordeste, a seca no São Francisco desde 2012 e o aumento do uso consuntivo; no Sul, a tendência de mais chuva desde os anos 1970; no Sudeste e no Norte, a sequência de anos secos depois de 2014.</p>`],
    ["O El Niño forte separa o Sul do Norte", `<div class="barra-f">${filtro("Sudeste", niv("fse", [["SE", "Agregado"], ["SE-sul", "SE-sul"], ["SE-resto", "SE-resto"]], "SE", "Recorte do Sudeste"))}</div><div class="h-mini4" id="f-umido"></div>
      <div class="legenda"><span><i style="background:var(--accent)"></i>El Niño forte</span><span><i style="background:var(--h-resto)"></i>La Niña forte (≤ −1,0)</span><span><i style="background:var(--h-pers)"></i>Demais anos</span><span><i class="l" style="border-color:var(--ink)"></i>Média móvel de 10 anos</span></div>
      <div class="barra-f">${filtro("Período úmido", niv("fcomp", [["evento", "Úmido do evento"], ["seguinte", "Úmido seguinte"]], "evento", "Período úmido"))}</div><div class="h-mini4" id="f-comp"></div>
      <p class="leg">Cada ponto é um ano; traço = mediana. Forte ≥ 1,5; moderado 1,0–1,5; fraco 0,5–1,0; La Niña ≤ −0,5. Úmido do evento: nov/Y–abr/Y+1; seguinte: nov/Y+1–abr/Y+2.</p>
      <p class="conclusao">Nos 5 El Niños fortes (1965, 1972, 1982, 1997, 2015), o <strong>Sul ficou acima de 100% em todos</strong> (mediana 200%) e o <strong>Norte abaixo em todos</strong> (mediana 79%). Sudeste e Nordeste não mostram padrão, e a La Niña forte não tem efeito claro. <strong>No úmido seguinte, o efeito do El Niño desaparece</strong> nos quatro.</p>`],
    ["O sinal é geográfico, não do subsistema", `<div class="barra-f">${filtro("Fase", niv("fbac", Object.keys(FU.bacias_fase).map(c => [c, c]), "El Niño forte", "Fase do ENSO"))}</div>
      <div class="graf"><svg id="f-bac" viewBox="0 0 1040 560" role="img" aria-label="ENA por bacia na fase do ENSO escolhida"></svg><p class="leg" id="f-bac-leg"></p></div>
      <p class="conclusao">No El Niño forte, as bacias do Sul chegam perto de 200%, e o <strong>Paranapanema (186%), o Paraná (124%) e o Tietê (115%) respondem junto com elas</strong>; Grande, Paranaíba e São Francisco não respondem; Amazonas e Araguari ficam abaixo. <strong>Na La Niña forte, só o Araguari se afasta dos anos neutros</strong>. O efeito do ENSO na ENA é assimétrico: forte no El Niño, fraco e disperso na La Niña.</p>`],
    ["O Sudeste tem duas metades", `<div class="graf"><svg id="f-blocos" viewBox="0 0 1040 260" role="img" aria-label="SE-sul e SE-resto nos El Niños fortes"></svg></div>
      <p class="leg">SE-sul: Paranapanema, Tietê e Paraná incremental (43% da MLT do SE). SE-resto: o restante. Última coluna: mediana dos anos neutros.</p>
      <p class="conclusao">O <strong>SE-sul encheu nos 5 eventos</strong> (111% a 191%). O SE-resto foi de 70% a 144%, e em 1997 e 2015 ficou seco. Somados, um compensa o outro. <strong>Por isso o modelo trata o SE em dois blocos.</strong></p>`],
    ["2026 ao lado dos El Niños fortes", `<div class="barra-f">${filtro("Subsistema", niv("ftraj", [["SE-sul", "SE-sul"], ["SE-resto", "SE-resto"], ["SE", "SE"], ["S", "Sul"], ["NE", "Nordeste"], ["N", "Norte"]], "SE-sul", "Subsistema"))}</div>
      <div class="graf"><svg id="f-traj" viewBox="0 0 1040 300" role="img" aria-label="Trajetórias nos El Niños fortes e em 2026"></svg>
      <div class="legenda"><span><i class="l" style="border-color:var(--h-pers)"></i>El Niños fortes</span><span><i class="l" style="border-color:var(--accent)"></i>2023 (moderado pelo índice relativo)</span><span><i class="l" style="border-color:var(--h-s);border-top-width:3px"></i>2026 (último mês parcial)</span></div></div>
      <p class="conclusao">Em setembro e outubro de 2026, o SE-sul (cerca de 200%) e o Sul (230% a 266%) estão na faixa alta dos eventos fortes, e o Norte (45%) no ponto mais baixo entre eles para a época. <strong>Até aqui, 2026 segue o padrão dos El Niños fortes.</strong></p>`],
    ["Quando o sinal aparece e quanto dura", `<div class="g2"><div class="graf"><div class="h-ttl"><span>Correlação do Niño 3.4 de jul–set com a ENA de cada mês seguinte</span></div><svg id="f-corr" viewBox="0 0 520 280" role="img" aria-label="Correlação por mês-alvo"></svg><p class="leg">Spearman, 1931–2026. Ponto cheio: significativo após corrigir para os 11 mil testes (q &lt; 0,10).</p></div>
      <div class="graf"><div class="h-ttl"><span>ONI no pico de cada El Niño forte e no úmido seguinte</span></div><svg id="f-oni" viewBox="0 0 520 280" role="img" aria-label="ONI no pico e no úmido seguinte"></svg><p class="leg">ONI oficial (CPC). Pico: máximo de jun/Y a abr/Y+1. Seguinte: média de out/Y+1 a fev/Y+2. Abaixo de −0,5 é La Niña.</p></div></div>
      <p class="conclusao">No Sul, o ENSO de julho a setembro explica bem a ENA de <strong>novembro e dezembro</strong> e quase nada de janeiro em diante. E <strong>nenhum El Niño forte continuou</strong> no período úmido seguinte. O sinal útil fica no úmido corrente.</p>`],
    ["A memória dos rios", `<div class="graf"><svg id="f-mem" viewBox="0 0 1040 240" role="img" aria-label="Memória entre estações"></svg></div><p class="leg">Spearman entre a ENA de uma estação e a da seguinte, 1931–2025. Úmido = nov–abr; seca = mai–out.</p>
      <p class="conclusao">Um período úmido forte deixa a seca seguinte alta: <strong>0,85 no Nordeste e 0,67 no Sudeste</strong>. Por isso a persistência é a base do modelo: nos primeiros meses, o estado atual dos rios pesa mais que o clima.</p>`],
    ["As outras variáveis", `<div class="graf"><svg id="f-pesos" viewBox="0 0 1040 230" role="img" aria-label="Peso das variáveis climáticas por subsistema"></svg></div>
      <p class="leg">Coeficiente médio escolhido pelo teste multivariado (efeito em log da ENA por 1 desvio-padrão), emissões de 1993 a 2025. N·|N|: intensidade do ENSO. Azul: mais ENA; laranja: menos.</p>
      <p class="conclusao">Com todas as variáveis juntas, <strong>o Sul responde só ao ENSO</strong>, e o <strong>Norte ao ENSO forte e ao gradiente do Atlântico</strong>. PDO, Atlântico Sul e Índico não pesam em nenhum subsistema, e Sudeste e Nordeste ficam com a persistência.</p>`],
    ["Do diagnóstico ao modelo", `<div class="h-fluxo"><div><span class="n">Capítulos 1 e 7</span><b>Persistência como base</b>O número carrega a anomalia atual sobre a média dos últimos 30 anos, com a memória medida em 95 anos.</div>
      <div><span class="n">Capítulos 3 e 4</span><b>Sudeste em dois blocos</b>SE-sul e SE-resto previstos separados e somados.</div>
      <div><span class="n">Capítulos 2, 5 e 6</span><b>Camada de El Niño forte</b>A direção histórica do desvio aparece ao lado do número, sem alterá-lo.</div>
      <div><span class="n">Capítulo 8 e limites</span><b>Modelos-sombra</b>Só 5 El Niños fortes desde 1950: os ajustes com clima ficam em teste ao vivo em 2026/27.</div></div>
      <p class="leg">Fatos descritivos calculados com a amostra inteira (dentro da amostra): mostram o que aconteceu, não quanto o modelo acerta.</p>`],
  ];
}
function desenhaFund(FU, est) {
  const svgEm = (box, vb, rotulo) => S(box, "svg", { viewBox: vb, role: "img", "aria-label": rotulo });
  // 1 normal
  const A = FU.anual, bn = document.getElementById("f-normal"); bn.replaceChildren();
  const eA = eixo(0, Math.max(...SUBS4.flatMap(k => A[k].filter(v => v != null))), 4);
  SUBS4.forEach(k => { const d = document.createElement("div"); d.className = "graf"; bn.appendChild(d);
    d.innerHTML = `<div class="ttl">${NOME4[k]}<span>normal ${n(FU.normais["1961–1990"][k])}% → ${n(FU.normais["1995–2024"][k])}%</span></div>`;
    const w = 500, h = 200, m = { l: 34, r: 8, t: 8, b: 22 }, svg = svgEm(d, `0 0 ${w} ${h}`, `ENA anual do ${NOME4[k]}`);
    const bw = (w - m.l - m.r) / A.anos.length, x = i => m.l + (i + 0.5) * bw, y = v => m.t + (h - m.t - m.b) * (1 - (v - eA.a) / (eA.b - eA.a));
    grade(svg, eA, y, m, w);
    A.anos.forEach((ano, i) => { const v = A[k][i]; if (v == null) return; const r = S(svg, "rect", { x: x(i) - bw * 0.4, y: y(v), width: bw * 0.8, height: y(0) - y(v), fill: "var(--h-pers)" });
      Hub.dicaEm(r, `<b>${ano}</b> · ${NOME4[k]}<br>ENA do ano ${n(v)}% da MLT${A.normal[k][i] != null ? `<br>normal (${ano - 29}–${ano}) ${n(A.normal[k][i])}%` : ""}`);
      if (ano % 20 === 0) S(svg, "text", { x: x(i), y: h - 6, "text-anchor": "middle" }, ano); });
    S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(100), y2: y(100), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
    S(svg, "polyline", { points: A.normal[k].map((v, i) => v == null ? null : `${x(i)},${y(v)}`).filter(Boolean).join(" "), fill: "none", stroke: "var(--accent)", "stroke-width": 2.4 }); });
  // 2a úmido
  const Um = FU.umido_anual, bu = document.getElementById("f-umido"); bu.replaceChildren();
  const todos = [...SUBS4.flatMap(k => Um[k]), ...FU.umido_blocos["SE-sul"], ...FU.umido_blocos["SE-resto"]].filter(v => v != null), eU = eixo(0, Math.max(...todos), 4);
  SUBS4.forEach(k => { const d = document.createElement("div"); d.className = "graf"; bu.appendChild(d);
    const serieU = k === "SE" ? (est.fse === "SE" ? Um.SE : FU.umido_blocos[est.fse]) : Um[k];
    d.innerHTML = `<div class="ttl">${k === "SE" ? (est.fse === "SE" ? "Sudeste" : `Sudeste · ${est.fse}`) : NOME4[k]}</div>`;
    const w = 500, h = 220, m = { l: 34, r: 8, t: 22, b: 22 }, svg = svgEm(d, `0 0 ${w} ${h}`, `ENA de cada período úmido do ${NOME4[k]}`);
    const bw = (w - m.l - m.r) / Um.anos.length, x = i => m.l + (i + 0.5) * bw, y = q => m.t + (h - m.t - m.b) * (1 - (q - eU.a) / (eU.b - eU.a)), cor = c => c === "El Niño forte" ? "var(--accent)" : c === "La Niña forte" ? "var(--h-resto)" : "var(--h-pers)";
    grade(svg, eU, y, m, w);
    const rr = [];
    Um.anos.forEach((ano, i) => { const q = serieU[i]; if (q == null) return; const c = Um.classe[i];
      const r = S(svg, "rect", { x: x(i) - bw * 0.4, y: y(q), width: bw * 0.8, height: y(0) - y(q), fill: cor(c) }); Hub.dicaEm(r, `<b>Úmido ${ano}/${String(ano + 1).slice(2)}</b> · ${c ?? "—"}<br>${n(q)}% da MLT`);
      if (c === "El Niño forte" || c === "La Niña forte") rr.push({ el: S(svg, "text", { x: x(i), y: y(q) - 3, "text-anchor": "middle", class: "ano", style: `fill:${cor(c)}` }, ano), x: x(i), y: y(q) - 3, f: c === "El Niño forte" });
      if (ano % 20 === 0) S(svg, "text", { x: x(i), y: h - 6, "text-anchor": "middle" }, ano); });
    S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(100), y2: y(100), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
    const mm = serieU.map((_, i) => { const j = serieU.slice(Math.max(0, i - 5), i + 5).filter(q => q != null); return j.length >= 6 ? j.reduce((a, b) => a + b, 0) / j.length : null; });
    S(svg, "polyline", { points: mm.map((q, i) => q == null ? null : `${x(i)},${y(q)}`).filter(Boolean).join(" "), fill: "none", stroke: "var(--ink)", "stroke-width": 1.8 });
    empilhar([...rr.filter(r => r.f), ...rr.filter(r => !r.f)], 24, 10); });
  // 2b compostos
  const CL = ["El Niño forte", "El Niño moderado", "El Niño fraco", "Neutro", "La Niña"], CT = { "El Niño forte": "EN forte", "El Niño moderado": "EN mod.", "El Niño fraco": "EN fraco", Neutro: "Neutro", "La Niña": "La Niña" };
  const bc = document.getElementById("f-comp"); bc.replaceChildren(); const Pc = FU.compostos[est.fcomp];
  SUBS4.forEach(k => { const d = document.createElement("div"); d.className = "graf"; bc.appendChild(d); d.innerHTML = `<div class="ttl">${NOME4[k]}</div>`;
    const w = 500, h = 230, m = { l: 34, r: 6, t: 8, b: 32 }, svg = svgEm(d, `0 0 ${w} ${h}`, `${NOME4[k]} por fase do ENSO`);
    const vals = Pc[k].map(p => p.v), e = eixo(Math.min(...vals, 40), Math.max(...vals), 4), bw = (w - m.l - m.r) / CL.length, x = i => m.l + (i + 0.5) * bw, y = v => m.t + (h - m.t - m.b) * (1 - (v - e.a) / (e.b - e.a));
    grade(svg, e, y, m, w); S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(100), y2: y(100), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
    CL.forEach((c, i) => { S(svg, "text", { x: x(i), y: h - 16, "text-anchor": "middle" }, CT[c]);
      const pts = Pc[k].filter(p => p.classe === c).sort((a, b) => a.v - b.v);
      pts.forEach((p, j) => { const jit = ((j * 7919) % 11 - 5) / 5 * bw * 0.22, f = c === "El Niño forte";
        const ci = S(svg, "circle", { cx: x(i) + jit, cy: y(p.v), r: f ? 4.5 : 3.2, fill: f ? "var(--accent)" : "var(--h-pers)", stroke: "var(--surface)", "stroke-width": 1 });
        Hub.dicaEm(ci, `<b>${p.ano}${est.fcomp === "seguinte" ? ` → úmido ${p.ano + 1}/${String(p.ano + 2).slice(2)}` : `/${String(p.ano + 1).slice(2)}`}</b> · ${c}<br>${NOME4[k]}: ${n(p.v)}% da MLT`); });
      if (pts.length) { const mi = pts.length / 2, med = pts.length % 2 ? pts[Math.floor(mi)].v : (pts[mi - 1].v + pts[mi].v) / 2;
        S(svg, "line", { x1: x(i) - bw * 0.32, x2: x(i) + bw * 0.32, y1: y(med), y2: y(med), stroke: "var(--ink)", "stroke-width": 2.2 }); S(svg, "text", { x: x(i), y: h - 4, "text-anchor": "middle" }, `n=${pts.length}`); } }); });
  // 3 bacias
  const NB = b => b === "PARANA" ? "Paraná (incremental)" : b.toLowerCase().replace(/(^|\s)\S/g, s => s.toUpperCase()).replace("Sao", "São").replace("Paraiba", "Paraíba").replace("Paranaiba", "Paranaíba").replace("Iguacu", "Iguaçu").replace("Jacui", "Jacuí").replace("Itajai", "Itajaí").replace("Parnaiba", "Parnaíba").replace("Paraguacu", "Paraguaçu").replace("Tiete", "Tietê");
  { const cls = est.fbac, B = FU.bacias_fase[cls].slice().sort((a, b) => b.mediana - a.mediana), svg = document.getElementById("f-bac"), w = 1040, h = 560, m = { l: 150, r: 20, t: 8, b: 26 }; svg.replaceChildren();
    const anos = FU.anos_fase[cls];
    document.getElementById("f-bac-leg").textContent = `Ponto: mediana dos ${anos.length} anos de ${cls} (${anos.join(", ")}); barra: p10–p90; traço vertical: mediana dos anos neutros. Ponto azul: diferença com p < 0,05 (Mann-Whitney). La Niña forte: Niño 3.4 relativo ≤ −1,0.`;
    const tds = Object.values(FU.bacias_fase).flat(), e = eixo(Math.min(...tds.map(b => b.p10), 40), Math.max(...tds.map(b => b.p90)), 6);
    const x = v => m.l + (w - m.l - m.r) * (v - e.a) / (e.b - e.a), dy = (h - m.t - m.b) / B.length, y = i => m.t + (i + 0.5) * dy;
    e.t.forEach(t => { S(svg, "line", { x1: x(t), x2: x(t), y1: m.t, y2: h - m.b, stroke: "var(--rule)" }); S(svg, "text", { x: x(t), y: h - 8, "text-anchor": "middle" }, `${n(t)}%`); });
    S(svg, "line", { x1: x(100), x2: x(100), y1: m.t, y2: h - m.b, stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
    B.forEach((b, i) => { S(svg, "text", { x: m.l - 8, y: y(i) + 3, "text-anchor": "end" }, NB(b.nome));
      S(svg, "line", { x1: x(b.p10), x2: x(b.p90), y1: y(i), y2: y(i), stroke: "var(--h-pers)", "stroke-width": 4, "stroke-linecap": "round" });
      S(svg, "line", { x1: x(b.neutro), x2: x(b.neutro), y1: y(i) - 7, y2: y(i) + 7, stroke: "var(--ink-3)", "stroke-width": 2 });
      S(svg, "circle", { cx: x(b.mediana), cy: y(i), r: 5.5, fill: b.p < 0.05 ? "var(--accent)" : "var(--ink-2)", stroke: "var(--surface)", "stroke-width": 1.5 });
      Hub.dicaEm(S(svg, "rect", { x: m.l, y: y(i) - dy / 2, width: w - m.l - m.r, height: dy, fill: "transparent" }), `<b>${NB(b.nome)}</b> · ${cls}<br>mediana ${n(b.mediana)}% (p10–p90 ${n(b.p10)}–${n(b.p90)}%), ${b.n} anos<br>anos neutros: ${n(b.neutro)}% · p = ${n(b.p, 3)}`); }); }
  // 4 blocos
  { const E = FU.blocos_eventos, N0 = FU.blocos_neutros, svg = document.getElementById("f-blocos"), w = 1040, h = 260, m = { l: 40, r: 12, t: 12, b: 28 }; svg.replaceChildren();
    const gr = [...FU.fortes.map(String), "neutros"], se = [["SE-sul", "var(--h-sul)"], ["SE-resto", "var(--h-resto)"], ["SE", "var(--ink-2)"]], val = (g, k) => g === "neutros" ? N0[k] : E[g][k];
    const e = eixo(0, Math.max(...gr.flatMap(g => se.map(([k]) => val(g, k)))), 5), gw = (w - m.l - m.r) / gr.length, bw = gw * 0.22, y = v => m.t + (h - m.t - m.b) * (1 - (v - e.a) / (e.b - e.a));
    grade(svg, e, y, m, w); S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(100), y2: y(100), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
    gr.forEach((g, i) => { const x0 = m.l + i * gw + gw / 2; S(svg, "text", { x: x0, y: h - 8, "text-anchor": "middle", class: g === "neutros" ? null : "forte" }, g === "neutros" ? "anos neutros" : `${g}/${String(+g + 1).slice(2)}`);
      se.forEach(([k, cor], j) => { const v = val(g, k), r = S(svg, "rect", { x: x0 + (j - 1) * (bw + 2) - bw / 2, y: y(v), width: bw, height: y(0) - y(v), fill: cor, rx: 2, opacity: g === "neutros" ? 0.55 : 1 });
        Hub.dicaEm(r, `<b>${g === "neutros" ? "Anos neutros (mediana)" : `Úmido ${g}/${String(+g + 1).slice(2)}`}</b><br>${k === "SE" ? "SE agregado" : k}: ${n(v)}% da MLT`); }); });
    se.forEach(([k, cor], j) => { S(svg, "rect", { x: m.l + 10 + j * 110, y: m.t, width: 10, height: 10, fill: cor, rx: 2 }); S(svg, "text", { x: m.l + 24 + j * 110, y: m.t + 9 }, k === "SE" ? "SE agregado" : k); }); }
  // 5 trajetórias
  { const T = FU.trajetorias, nome = est.ftraj, svg = document.getElementById("f-traj"), w = 1040, h = 300, m = { l: 40, r: 50, t: 12, b: 28 }; svg.replaceChildren();
    const e = eixo(0, Math.max(...Object.values(T).flatMap(t => t[nome].filter(v => v != null))), 5), x = i => m.l + i * (w - m.l - m.r) / 23, y = v => m.t + (h - m.t - m.b) * (1 - (v - e.a) / (e.b - e.a));
    [[4, 9], [16, 21]].forEach(([a, b]) => S(svg, "rect", { x: x(a) - 4, y: m.t, width: x(b) - x(a) + 8, height: h - m.t - m.b, fill: "var(--vazio)" }));
    grade(svg, e, y, m, w); S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(100), y2: y(100), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
    for (let i = 0; i < 24; i += 3) S(svg, "text", { x: x(i), y: h - 8, "text-anchor": "middle" }, `${MESES_T[i % 12]}${i >= 12 ? "/+1" : ""}`);
    const fins = [];
    Object.entries(T).forEach(([ano, t]) => { const v = t[nome], at = ano === "2026", cor = at ? "var(--h-s)" : ano === "2023" ? "var(--accent)" : "var(--h-pers)";
      const pts = v.map((q, i) => q == null ? null : [x(i), y(q)]).filter(Boolean), uc = at ? v.findIndex((_, i) => t.parcial[i]) : -1, lin = at && uc > 0 ? pts.slice(0, uc) : pts;
      S(svg, "polyline", { points: lin.map(p => p.join(",")).join(" "), fill: "none", stroke: cor, "stroke-width": at ? 3 : ano === "2023" ? 2 : 1.6 });
      if (at && uc > 0) { S(svg, "line", { x1: pts[uc - 1][0], y1: pts[uc - 1][1], x2: pts[uc][0], y2: pts[uc][1], stroke: cor, "stroke-width": 2, "stroke-dasharray": "3 3" }); S(svg, "circle", { cx: pts[uc][0], cy: pts[uc][1], r: 4.5, fill: "var(--surface)", stroke: cor, "stroke-width": 2 }); }
      v.forEach((q, i) => { if (q == null) return; Hub.dicaEm(S(svg, "circle", { cx: x(i), cy: y(q), r: 6, fill: "transparent" }), `<b>${ano}</b> · ${MESES_T[i % 12]}/${String(+ano + Math.floor((i + 6) / 12)).slice(2)}${t.parcial[i] ? " (parcial)" : ""}<br>${NOME4[nome]}: ${n(q)}% da MLT`); });
      const u = pts.at(-1); fins.push({ el: S(svg, "text", { x: u[0] + 6, y: u[1] + 3, class: at ? "forte" : null }, ano), x: u[0] + 6, y: u[1] + 3 }); });
    empilhar(fins, 40, 11); }
  // 6a correlação
  { const C = FU.correlacao_set, svg = document.getElementById("f-corr"), w = 520, h = 280, m = { l: 38, r: 70, t: 12, b: 28 }; svg.replaceChildren();
    const e = eixo(-0.4, 0.7, 5), ms = C.S.mes_alvo, x = i => m.l + i * (w - m.l - m.r) / (ms.length - 1), y = v => m.t + (h - m.t - m.b) * (1 - (v - e.a) / (e.b - e.a));
    grade(svg, e, y, m, w, v => n(v, 1)); ms.forEach((mm, i) => { if (i % 2 === 0) S(svg, "text", { x: x(i), y: h - 8, "text-anchor": "middle" }, MES[mm - 1]); });
    const fins = [];
    SUBS4.forEach(k => { const d = C[k];
      S(svg, "polyline", { points: d.r.map((v, i) => `${x(i)},${y(v)}`).join(" "), fill: "none", stroke: CORS[k], "stroke-width": 2 });
      d.r.forEach((v, i) => { const sig = d.q[i] < 0.1; Hub.dicaEm(S(svg, "circle", { cx: x(i), cy: y(v), r: sig ? 4.5 : 3, fill: sig ? CORS[k] : "var(--surface)", stroke: CORS[k], "stroke-width": 1.5 }), `<b>${NOME4[k]}</b> · ENA de ${MESL[ms[i] - 1]}<br>r = ${n(v, 2)}${sig ? " (significativo)" : ""}`); });
      fins.push({ el: S(svg, "text", { x: x(ms.length - 1) + 8, y: y(d.r.at(-1)) + 3, class: "forte", style: `fill:${CORS[k]}` }, NOME4[k]), x: x(ms.length - 1) + 8, y: y(d.r.at(-1)) + 3 }); });
    empilhar(fins.sort((a, b) => a.y - b.y), 200, 12); }
  // 6b ONI
  { const O = FU.oni_seguinte, svg = document.getElementById("f-oni"), w = 520, h = 280, m = { l: 38, r: 10, t: 22, b: 28 }; svg.replaceChildren();
    const e = eixo(-2, 2.7, 5), gw = (w - m.l - m.r) / O.length, bw = gw * 0.32, y = v => m.t + (h - m.t - m.b) * (1 - (v - e.a) / (e.b - e.a));
    grade(svg, e, y, m, w, v => n(v, 1)); S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(-0.5), y2: y(-0.5), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" }); S(svg, "text", { x: w - m.r, y: y(-0.5) - 4, "text-anchor": "end" }, "La Niña");
    O.forEach((o, i) => { const x0 = m.l + i * gw + gw / 2;
      [[o.pico, "var(--h-s)", -1], [o.seguinte, "var(--accent)", 1]].forEach(([v, cor, l]) => Hub.dicaEm(S(svg, "rect", { x: x0 + (l < 0 ? -bw - 1 : 1), y: Math.min(y(v), y(0)), width: bw, height: Math.max(0.5, Math.abs(y(v) - y(0))), fill: cor, rx: 1.5 }), `<b>El Niño de ${o.ano}</b><br>pico ${n(o.pico, 2)} · úmido seguinte ${n(o.seguinte, 2)}`));
      S(svg, "text", { x: x0, y: h - 8, "text-anchor": "middle" }, `${String(o.ano).slice(2)}`); });
    [["Pico", "var(--h-s)"], ["Úmido seguinte", "var(--accent)"]].forEach(([t, cor], j) => { S(svg, "rect", { x: m.l + 6 + j * 80, y: 4, width: 10, height: 10, fill: cor, rx: 2 }); S(svg, "text", { x: m.l + 20 + j * 80, y: 13 }, t); }); }
  // 7 memória
  { const M = FU.memoria, pares = ["úmido Y → seca Y+1", "seca Y → úmido Y", "úmido Y → úmido Y+1"], svg = document.getElementById("f-mem"), w = 1040, h = 240, m = { l: 40, r: 12, t: 22, b: 28 }; svg.replaceChildren();
    const e = eixo(-0.1, 0.9, 5), gw = (w - m.l - m.r) / pares.length, bw = gw * 0.17, y = v => m.t + (h - m.t - m.b) * (1 - (v - e.a) / (e.b - e.a));
    grade(svg, e, y, m, w, v => n(v, 1));
    pares.forEach((p, i) => { const x0 = m.l + i * gw + gw / 2; S(svg, "text", { x: x0, y: h - 8, "text-anchor": "middle", class: "forte" }, p.replace("úmido", "Úmido").replace("seca Y", "Seca Y"));
      SUBS4.forEach((k, j) => { const v = M[p][k], xb = x0 + (j - 2) * (bw + 3) + 1.5;
        Hub.dicaEm(S(svg, "rect", { x: xb, y: Math.min(y(v), y(0)), width: bw, height: Math.max(0.5, Math.abs(y(v) - y(0))), fill: CORS[k], rx: 2 }), `<b>${NOME4[k]}</b> · ${p}<br>correlação ${n(v, 2)}`);
        S(svg, "text", { x: xb + bw / 2, y: v >= 0 ? y(v) - 4 : y(v) + 11, "text-anchor": "middle" }, n(v, 2)); }); });
    SUBS4.forEach((k, j) => { S(svg, "rect", { x: m.l + 6 + j * 95, y: 4, width: 10, height: 10, fill: CORS[k], rx: 2 }); S(svg, "text", { x: m.l + 20 + j * 95, y: 13 }, NOME4[k]); }); }
  // 8 pesos
  { const Pp = FU.pesos_t7, vars = ["N", "N·|N|", "ΔN", "grad_atl", "atl_sul_se", "pdo", "dmi"], rv = { N: "ENSO (N)", "N·|N|": "Intensidade", "ΔN": "Tendência", grad_atl: "Grad. Atlântico", atl_sul_se: "Atl. Sul (SE)", pdo: "PDO", dmi: "Índico (DMI)" };
    const svg = document.getElementById("f-pesos"), w = 1040, h = 230, m = { l: 90, r: 10, t: 34, b: 6 }, cw = (w - m.l - m.r) / vars.length, ch = (h - m.t - m.b) / 4, lim = 0.035; svg.replaceChildren();
    vars.forEach((v, j) => S(svg, "text", { x: m.l + (j + 0.5) * cw, y: m.t - 10, "text-anchor": "middle", class: "forte" }, rv[v]));
    SUBS4.forEach((k, i) => { S(svg, "text", { x: m.l - 10, y: m.t + (i + 0.5) * ch + 3, "text-anchor": "end", class: "forte" }, NOME4[k]);
      vars.forEach((v, j) => { const val = Pp[k][v], f = Math.min(1, Math.abs(val) / lim);
        const r = S(svg, "rect", { x: m.l + j * cw + 2, y: m.t + i * ch + 2, width: cw - 4, height: ch - 4, rx: 3, fill: `color-mix(in srgb, ${val >= 0 ? "var(--accent)" : "var(--h-resto)"} ${Math.round(f * 85)}%, var(--vazio))` });
        S(svg, "text", { x: m.l + (j + 0.5) * cw, y: m.t + (i + 0.5) * ch + 4, "text-anchor": "middle", class: f > 0.55 ? "forte" : null }, sn(val, 3));
        Hub.dicaEm(r, `<b>${NOME4[k]}</b> · ${rv[v]}<br>peso médio ${sn(val, 3)}`); }); }); }
}
async function abaMetodo(area) {
  await dados(); area.classList.add("hyd");
  area.innerHTML = `<p class="carregando">Carregando metodologia, fundamentos e rodadas…</p>`;
  const [MET, FU, HR] = await Promise.all(["metodologia", "fundamentos", "historico_rodadas"].map(extra));
  const D = MET.desempenho, per = k => D.find(q => q.metodo === "PER" && q.nome === k), H = P.habilidade;
  const caps = [...capsMetodologia(MET).map(c => [...c, "met"]), ...capsFundamentos(FU).map(c => [...c, "fund"])];
  const ultima = MET.rodadas.at(-1);
  area.innerHTML = `<section class="cab"><p class="rotulo">Hidrologia · Desempenho e método · ${esc(X.R.versao)}</p>
      <h1>O modelo-v1 ganha da climatologia de 30 anos de 1 a 6 meses: SE ${sn(per("SE").crpss * 100, 1)}%, Sul ${sn(per("S").crpss * 100, 1)}%, NE ${sn(per("NE").crpss * 100, 1)}%, Norte ${sn(per("N").crpss * 100, 1)}%</h1>
      <p class="lead">Ganho probabilístico (CRPSS) fora da amostra, previsões de 1961 a 2025 feitas só com o que existia em cada data. O horizonte útil é de cerca de 5 meses no Sudeste, 9 a 12 no Norte e 1 a 2 no Sul; o próximo período úmido (13 a 18 meses) não tem habilidade, exceto no Nordeste. Abaixo, as rodadas, a metodologia e os fundamentos, como documento.</p>
      <p class="meta"><span>Última rodada: ${rot(ultima.emissao)} (${dataBr(ultima.registrada_em)})</span><span>ENA: ONS 1931–hoje</span><span>Clima: NOAA ERSST v6</span><span class="selo-real">dados reais</span></p></section>
    <div class="tiles">${SUBS4.map(k => { const d = per(k); return tile(`${NOME4[k]} · 1 a 6 meses`, `<span class="num">${sn(d.crpss * 100, 1)}%</span>`, `IC 90% ${sn(d.ic05 * 100, 1)} a ${sn(d.ic95 * 100, 1)}% · 1 mês ${sn(H[k].crpss[0] * 100, 1)}% · cobertura p10–p90 ${d.cobertura}%`,
      { t: `${NOME4[k]} · ganho do modelo-v1`, l: [["CRPSS 1 a 6 meses", sn(d.crpss * 100, 1) + "%"], ["IC 90%", `${sn(d.ic05 * 100, 1)} a ${sn(d.ic95 * 100, 1)}%`], ["Cobertura p10–p90", d.cobertura + "%"], ...H[k].h.filter(h => [1, 3, 6, 12, 18].includes(h)).map(h => [`${h} ${h === 1 ? "mês" : "meses"}`, n(H[k].crpss[h - 1], 3)])], n: "Ideal da cobertura: 80%." }); }).join("")}</div>
    <section class="secao">${sec("1", "Quanto o modelo-v1 ganha da climatologia, por antecedência")}
      <div class="graf"><div class="legenda">${SUBS4.map(k => `<span><i class="l" style="border-color:${CORS[k]}"></i>${NOME4[k]}</span>`).join("")}<span><i style="background:var(--ink-3);opacity:.2"></i>IC 90%</span></div><svg id="h-hab" viewBox="0 0 1040 250" role="img" aria-label="CRPSS do modelo-v1 por antecedência"></svg></div>
      <p class="leg">CRPSS = 1 − erro probabilístico do modelo ÷ erro da climatologia dos últimos 30 anos; acima de 0, o modelo ganha. No Sudeste, a persistência no subsistema inteiro; a versão em blocos soma +0,005. Clique num ponto para o detalhe.</p></section>
    <section class="secao">${sec("2", "Rodadas registradas")}
      <div class="rolagem"><table><thead><tr><th>Emissão</th><th>Registrada em</th><th>Versão</th><th>Tipo</th><th class="n">Niño 3.4 rel. (3 meses)</th><th>Regime</th><th>Insumos</th></tr></thead><tbody>${P.rodadas.slice().reverse().map(r => { const hr = HR.find(x => x.id === r.id);
        return `<tr><th>${rot(r.emissao)}</th><td>${dataHoraBr(r.registrada_em)}</td><td>${esc(r.versao)}</td><td>${esc(r.tipo)}</td><td class="n">${n(r.nino3m, 2)}</td><td>${esc(r.regime)}</td><td class="k" ${Hub.k({ t: `Rodada de ${rot(r.emissao)}`, l: hr ? [["ENA ONS até", rot(hr.insumos.ultimo_mes_ena)], ["ERSST até", rot(hr.insumos.ultimo_mes_ersst)], ["Previsões", String(hr.previsoes.length)], ["Modelos-sombra", String(hr.sombra.length)], ...Object.entries(hr.insumos.hashes).map(([a, b]) => [a.split("/").pop(), b])] : [], n: "Uma rodada publicada nunca é recalculada; a de um mês é registrada depois do fechamento, quando a ENA e a temperatura do mar daquele mês estão publicadas (por volta do dia 5)." })}>ver ›</td></tr>`; }).join("")}</tbody></table></div>
      <p class="leg">O app não compara rodadas em número: cada uma fica registrada com a previsão, os insumos (com o hash de cada arquivo) e as variantes em teste.${X.A ? ` Entre rodadas, a atualização diária com o mês em curso (${rot(X.A.mes)}, ${X.A.dias} dias) é o número principal.` : ""}</p></section>
    <section class="secao">${sec("3", "Metodologia e fundamentos")}
      <div class="doc"><nav aria-label="Capítulos"><span class="rotulo">Metodologia</span>${caps.map((c, i) => c[2] === "met" ? `<a href="#hyd/metodo" data-ircap="${i + 1}">${i + 1} · ${c[0].replace(/:.*/, "")}</a>` : "").join("")}
        <span class="rotulo g2">Fundamentos</span>${caps.map((c, i) => c[2] === "fund" ? `<a href="#hyd/metodo" data-ircap="${i + 1}">${i + 1} · ${c[0]}</a>` : "").join("")}</nav>
      <article>${caps.map((c, i) => `<section class="cap" id="h-cap-${i + 1}"><span class="n">${i + 1}</span><div>${i === capsMetodologia(MET).length ? '<p class="rotulo">Fundamentos: o que o clima diz sobre a afluência (ENA de 1931 a 2026)</p>' : ""}<h2>${c[0]}</h2>${c[1]}</div></section>`).join("")}<div class="fim"></div></article></div></section>`;
  graficoHab(area.querySelector("#h-hab"), H, true);
  const est = { fse: "SE", fcomp: "evento", fbac: "El Niño forte", ftraj: "SE-sul" };
  desenhaFund(FU, est);
  ligaNiv(area, { fse: v => { est.fse = v; desenhaFund(FU, est); }, fcomp: v => { est.fcomp = v; desenhaFund(FU, est); }, fbac: v => { est.fbac = v; desenhaFund(FU, est); }, ftraj: v => { est.ftraj = v; desenhaFund(FU, est); } });
  area.querySelectorAll("[data-ircap]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); document.getElementById("h-cap-" + a.dataset.ircap).scrollIntoView({ behavior: "smooth", block: "start" }); }));
}

/* =====================================================================================================================
   MESA, ALERTAS E REGISTRO
   ===================================================================================================================== */
async function blocoMesa(el) {
  await dados();
  const A = X.A, I = X.I, v = P.rodada.vies_el_nino_forte;
  const linhas = SUBS4.map(k => ({ k, a: emCurso(k), b: prev(k)[1] }));
  const W = 360, H = 112, mx = Math.max(160, ...linhas.flatMap(l => [l.a.media, l.b.p90])), xs = v2 => 52 + (W - 60) * v2 / mx, rh = H / 4;
  let s = `<line x1="${xs(100)}" x2="${xs(100)}" y1="0" y2="${H - 2}" stroke="var(--ink-3)" stroke-dasharray="3 3"/><text x="${xs(100)}" y="${H + 10}" text-anchor="middle">100% MLT</text>`;
  linhas.forEach((l, i) => { const y0 = i * rh;
    s += `<text x="0" y="${y0 + rh / 2 + 4}" class="forte">${l.k}</text>`;
    s += `<rect x="${xs(0)}" y="${y0 + 4}" width="${xs(l.a.media) - xs(0)}" height="${rh * 0.34}" rx="2" fill="var(--accent)"/>`;
    s += `<line x1="${xs(l.b.p10)}" x2="${xs(l.b.p90)}" y1="${y0 + rh * 0.72}" y2="${y0 + rh * 0.72}" stroke="var(--h-sim-b)" stroke-width="5" stroke-linecap="round" opacity="0.45"/><circle cx="${xs(l.b.media)}" cy="${y0 + rh * 0.72}" r="3.5" fill="var(--ink)"/>`;
    s += `<text x="${Math.min(W - 2, xs(l.a.media) + 4)}" y="${y0 + rh * 0.34 + 2}" text-anchor="${xs(l.a.media) + 40 > W ? "end" : "start"}" class="halo">${n(l.a.media)}</text>`; });
  const n34 = P.enso.mensal.at(-1);
  el.innerHTML = `<p class="resp">SE ${curtoMes(linhas[0].a).replace(/ \(.*/, "")} <span class="num">${n(linhas[0].a.media)}%</span> da MLT</p>
    <p class="det">${A ? `Mês em curso com ${A.dias} dias observados` : "Rodada mensal"} · ${rot(linhas[0].b.alvo)}: SE ${n(linhas[0].b.media)}% (${n(linhas[0].b.p10)}–${n(linhas[0].b.p90)})</p>
    <div class="mini"><svg viewBox="0 0 ${W} ${H + 12}" role="img" aria-label="ENA do mês em curso e do mês seguinte por subsistema">${s}</svg>
      <div class="legenda"><span><i style="background:var(--accent)"></i>${rot(linhas[0].a.alvo)} (mês em curso)</span><span><i style="background:var(--h-sim-b);opacity:.45"></i>${rot(linhas[0].b.alvo)}: p10–p90 e média</span></div></div>
    <dl class="apoio"><div><dt>Niño 3.4 rel. (3 meses)</dt><dd>${n(I.nino34_rel_3m, 2)} · ${esc(I.regime_enso.replace("El Niño ", "EN "))}</dd></div>
      <div><dt>Camada El Niño forte</dt><dd>${v.ativa ? "ativa · S ▲ N ▼" : `inativa · mês ${n(n34, 2)}`}</dd></div></dl>`;
  Hub.prepara(el);
}
function alertasHyd() {
  if (!P) return [];
  const L = [], A = X.A, I = X.I, v = P.rodada.vies_el_nino_forte, n34 = P.enso.mensal.at(-1), quando = A ? dataBr(A.ate) : rot(X.R.emissao);
  if (v.ativa) L.push({ nivel: "alto", quando, texto: `Camada de El Niño forte ativa: nos eventos fortes a persistência ficou baixa no Sul e no SE-sul e alta no Norte.`, aba: "similares" });
  else if (n34 >= 1.5) L.push({ nivel: "alto", quando, texto: `Niño 3.4 relativo de ${MESL[+P.enso.meses.at(-1).slice(5, 7) - 1]} em ${n(n34, 2)}, acima do limiar 1,50; a média de 3 meses da rodada (${n(I.nino34_rel_3m, 2)}) ainda não ativa a camada de El Niño forte.`, aba: "similares" });
  if (A) { const a = emCurso("SE"), r = rodadaDe("SE", a.alvo);
    if (r && Math.abs(a.media - r.media) >= 10) L.push({ nivel: "info", quando, texto: `Atualização com ${A.dias} dias de ${rot(A.mes)}: SE em ${n(a.media, 1)}% da MLT, contra ${n(r.media, 1)}% da rodada de ${rot(X.R.emissao)}.`, aba: "ena" }); }
  SUBS4.concat(["SE-sul"]).forEach(k => { const a = emCurso(k);
    if (a.media < 60) L.push({ nivel: "info", quando, texto: `${NOME[k]} em ${n(a.media, 1)}% da MLT no mês em curso (${rot(a.alvo)}).`, aba: "ena" });
    else if (a.media > 180) L.push({ nivel: "info", quando, texto: `${NOME[k]} em ${n(a.media, 1)}% da MLT no mês em curso (${rot(a.alvo)}).`, aba: "ena" }); });
  return L;
}
Hub.registrar({
  id: "hyd", nome: "Hidrologia", longo: "Hydro Inflow Similarity · ENA por subsistema",
  pergunta: "Quanta água vai chegar nos próximos meses?",
  chip: () => P ? `SE ${n(emCurso("SE").media)}%` : "",
  abas: [
    { id: "ena", nome: "ENA", montar: abaEna },
    { id: "similares", nome: "Similares e El Niño", montar: abaSimilares },
    { id: "clima", nome: "Clima", montar: abaClima },
    { id: "metodo", nome: "Desempenho e método", montar: abaMetodo },
  ],
  bloco: blocoMesa, alertas: alertasHyd, metodologia: "metodo",
  comando(args) {
    const a = args.join(" ").toLowerCase(), mapa = { "se-sul": "SE-sul", "se-resto": "SE-resto", se: "SE" };
    if (!mapa[a]) return false;
    const b = document.querySelector(`[data-nv="se"][data-v="${mapa[a]}"]`); if (!b) return false;
    b.click(); b.scrollIntoView({ block: "center" }); return true;
  },
});
dados().catch(() => { });
})(this);
