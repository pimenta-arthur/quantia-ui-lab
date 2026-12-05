/* funcoes/band.js · Forecast Bandeiras no hub · variante 13
 *
 * Conteúdo e contas REAIS do app (quant-energia-app/web/forecast_bandeiras): index.html (painel, seleção de cenários,
 * composição do GSF, fundamentos, ábaco, rodadas, faixa desde 2015, adicional, desempenho), relato.html (bandeira pelo
 * relato do DECOMP, com a conta app/forecast_bandeiras/relato_conta.js → window.ContaRelato, sem alteração) e
 * metodologia.html. Dados: dados/forecast_bandeiras/produto_dados.js (window.DADOS), relato_dados.js
 * (window.RELATO_DADOS) e historico_projecoes.json. Nada é inventado: o que o app não tem, o hub não mostra.
 * DADOS REAIS: não commitar.
 */
(function (raiz) {
"use strict";
const Hub = raiz.Hub;
if (!Hub) return;
const U = Hub.u, { esc, n, pct, rot, rotLongo, dataBr, MES, MESL, parseNum, S } = U;

/* ---------------- constantes e utilidades ---------------- */
const ORD = ["Verde", "Amarela", "Vermelha 1", "Vermelha 2"];
const COR = { "Verde": "var(--vd)", "Amarela": "var(--am)", "Vermelha 1": "var(--v1)", "Vermelha 2": "var(--v2)", "Escassez hídrica": "var(--b-esc)" };
const AB = { "Verde": "Vd", "Amarela": "Am", "Vermelha 1": "V1", "Vermelha 2": "V2", "Escassez hídrica": "EH" };
const CLS = { "Verde": "vd", "Amarela": "am", "Vermelha 1": "v1", "Vermelha 2": "v2", "Escassez hídrica": "eh" };
const NIV = { "Verde": 0, "Amarela": 1, "Vermelha 1": 2, "Vermelha 2": 3, "Escassez hídrica": 4 };
const CEN = { esp: { nome: "Esperado", curto: "esperado", cor: "var(--b-esp)" }, li: { nome: "Seco (LI)", curto: "seco", cor: "var(--b-li)" }, ls: { nome: "Úmido (LS)", curto: "úmido", cor: "var(--b-ls)" } };
const chip = (c, curto) => `<span class="chip ${CLS[c] || ""}">${esc(curto ? AB[c] : c)}</span>`;
const dhBr = s => dataBr(s) + (s.length > 10 && s.slice(11, 16) !== "00:00" ? " " + s.slice(11, 16) : "");
const rs0 = v => "R$ " + n(v);
const sec = (num, titulo, id) => `<h2${id ? ` id="${id}"` : ""}><span class="sn">${num}</span>${titulo}</h2>`;
const niv = (grupo, ops, atual, r) => `<span class="niv" role="group" aria-label="${r}">${ops.map(([v, t]) => `<button type="button" data-nv="${grupo}" data-v="${v}" aria-pressed="${String(atual) === String(v)}">${t}</button>`).join("")}</span>`;
const filtro = (r, html) => `<div class="filtros"><span class="f-rot">${r}</span>${html}</div>`;
const setK = (el, alvo) => { const m = Hub.k(alvo).match(/"([^"]+)"/); el.setAttribute("data-k", m[1]); return el; };
const $id = id => document.getElementById(id);
const media = (a, i, j) => a.slice(i, j).reduce((t, v) => t + v, 0) / (j - i);
const marcas = (lo, hi, k) => { const s = []; for (let t = Math.ceil(lo / k) * k; t <= hi + 1e-9; t += k) s.push(+t.toFixed(4)); return s; };
const mesAtual = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
function tile(r, v, d, alvo, cls = "") { return `<div class="tile ${alvo ? "k" : ""} ${cls}" ${alvo ? Hub.k(alvo) + ' tabindex="0" role="button"' : ""}><span class="r">${r}</span><span class="v">${v}</span><span class="d">${d}</span></div>`; }

/* ---------------- dados ---------------- */
let D = null, R = null, HP = {}, CARGA = null, P = null;
function dados() {
  if (!CARGA) CARGA = Promise.all([
    Hub.carregarScript("forecast_bandeiras/produto_dados.js").then(() => { D = raiz.DADOS; if (!D || !D.projecoes) throw new Error("dados/forecast_bandeiras/produto_dados.js não definiu window.DADOS."); P = D.projecoes; }),
    Hub.carregarScript("forecast_bandeiras/relato_dados.js").then(() => { R = raiz.RELATO_DADOS; if (!R) throw new Error("dados/forecast_bandeiras/relato_dados.js não definiu window.RELATO_DADOS."); }),
    Hub.carregar("forecast_bandeiras/historico_projecoes.json").then(v => { HP = v || {}; }).catch(() => { HP = {}; }),
  ]).then(() => {
    if (!raiz.ContaRelato) throw new Error("Falta a conta do app: inclua app/forecast_bandeiras/relato_conta.js em index.html.");
    Hub.alertas();
  }).catch(e => { CARGA = null; throw e; });
  return CARGA;
}
const topo = p => ORD.reduce((a, c) => (p.prob[c] > p.prob[a] ? c : a), "Verde");
const oficial = m => D.historico.find(h => h.mes === m);
const insumoDe = m => D.insumos.realizado.find(r => r.mes === m) || D.insumos.projetado.find(q => q.mes === m);
const horiz = () => `${rotLongo(P[0].alvo)} a ${rotLongo(P[P.length - 1].alvo)}`;
const metaLinha = () => `<p class="meta"><span>Deck NEWAVE ${rot(D.deck)}${D.rodada ? ` (v ${esc(D.rodada.insumos.deck_versao)})` : ""}</span><span>ECMWF emissão ${D.rodada ? dataBr(D.rodada.insumos.ecmwf_emissao) : rot(D.rodada_ecmwf)}</span><span>Modelo ${esc(D.modelo.versao)} · ${D.modelo.k} séries · M+1 a M+${D.modelo.horizonte}</span><span>Rodada de ${D.rodada ? dhBr(D.rodada.publicada_em) : dataBr(D.gerado_em)}</span><span class="selo-real">dados reais</span></p>`;
// PLD que leva à próxima cor com o GSF fixo (limite ÷ (1 − GSF)), como as zonas das minis do app
function viraCor(gsf, pld) {
  const g = Math.round(gsf * 100) / 100, x = pld * Math.max(0, 1 - g), L = [D.limites_x.Verde, D.limites_x.Amarela, D.limites_x["Vermelha 1"]];
  const i = L.findIndex(l => x <= l);
  if (i < 0) return { prox: null, txt: "já na Vermelha 2" };
  if (g >= 1) return { prox: null, txt: "GSF ≥ 1: nenhum preço muda a cor" };
  const p = L[i] / (1 - g);
  return { prox: ORD[i + 1], pld: p, txt: p > D.pld_max ? `sem virada até o PLD máximo (R$ ${n(D.pld_max, 2)})` : `${ORD[i + 1]} com PLD acima de R$ ${n(p, 1)}` };
}

/* ---------------- detalhe de um mês projetado ---------------- */
function detalheMes(p) {
  const t = topo(p), v = viraCor(p.gsf_esp, p.pld_esp), of = oficial(p.alvo);
  Hub.detalhe(`${rotLongo(p.alvo)} · M+${p.h}`, `<p>${chip(p.cor_esp)} no cenário de referência; cor mais provável ${esc(t)} (${pct(p.prob[t])}).${p.anunciada ? ` Oficial anunciada: ${chip(p.anunciada)}.` : ""}</p>
    <div class="rolagem"><table><thead><tr><th>Cor</th><th class="n">Chance</th></tr></thead><tbody>${ORD.map(c => `<tr><th><i class="sq ${CLS[c]}"></i>${c}</th><td class="n">${pct(p.prob[c], 1)}</td></tr>`).join("")}</tbody></table></div>
    <div class="rolagem"><table><thead><tr><th>Cenário</th><th class="n">GSF</th><th class="n">PLD gatilho</th><th class="n">X</th><th>Cor</th></tr></thead><tbody>${["esp", "li", "ls"].map(k => `<tr><th>${CEN[k].nome}</th><td class="n">${n(p["gsf_" + k], 2)}</td><td class="n">${n(p["pld_" + k], 1)}</td><td class="n">${n(p["x_" + k], 1)}</td><td>${chip(p["cor_" + k], true)}</td></tr>`).join("")}</tbody></table></div>
    <dl><dt>Muda de cor (esperado)</dt><dd>${esc(v.txt)}</dd><dt>Adicional esperado</dt><dd>R$ ${n(p.adicional / 10, 3)} / 100 kWh</dd>${of ? `<dt>Oficial</dt><dd>${esc(of.cor)}</dd>` : ""}</dl>
    <p class="leg">GSF e PLD gatilho são a média das ${D.modelo.k} séries do NEWAVE escolhidas para o cenário; a chance vem do erro passado do X (σ por grupo de horizonte). X = PLD × (1 − GSF).</p>`);
}
function detalheInsumo(m) {
  const r = D.insumos.realizado.find(x => x.mes === m), q = D.insumos.projetado.find(x => x.mes === m), of = oficial(m);
  if (r) return Hub.detalhe(`${rotLongo(m)} · oficial`, { l: [["ENA do SIN", n(r.ena) + " MWmed"], ["MLT", n(r.mlt) + " MWmed"], ["ENA / MLT", pct(r.ena / r.mlt)], ["GSF", n(r.gsf, 2)], ["PLD gatilho", "R$ " + n(r.pld, 2)], ...(of ? [["Bandeira", of.cor]] : [])], n: "Oficial: ENA do PMO e GSF e PLD gatilho dos boletins InfoBandeira da CCEE." });
  if (q) return Hub.detalhe(`${rotLongo(m)} · projeção`, `<div class="rolagem"><table><thead><tr><th></th><th class="n">ENA (MWmed)</th><th class="n">GSF</th><th class="n">PLD</th></tr></thead><tbody>${["esp", "li", "ls"].map(k => `<tr><th>${CEN[k].nome}</th><td class="n">${n(q["ena_" + k])}</td><td class="n">${n(q["gsf_" + k], 2)}</td><td class="n">${n(q["pld_" + k], 1)}</td></tr>`).join("")}</tbody></table></div><dl><dt>MLT</dt><dd>${n(q.mlt)} MWmed</dd><dt>ENA esperada / MLT</dt><dd>${pct(q.ena_esp / q.mlt)}</dd></dl>`);
}

/* ---------------- ábaco (comum à Projeção e ao Relato) ---------------- */
function abacoBase(svg, pmax) {
  svg.replaceChildren();
  const w = 1040, h = 340, m = { l: 52, r: 14, t: 12, b: 34 }, g0 = 0.55, g1 = 1.12, p0 = 0, p1 = Math.min(pmax, 520);
  const x = g => m.l + (g - g0) / (g1 - g0) * (w - m.l - m.r), y = p => m.t + (1 - (p - p0) / (p1 - p0)) * (h - m.t - m.b);
  const L = [0, D.limites_x.Verde, D.limites_x.Amarela, D.limites_x["Vermelha 1"], 1e9];
  const curva = lim => { const pts = []; for (let g = g0; g <= g1 + 1e-9; g += 0.005) pts.push([g, g >= 1 ? p1 : Math.min(p1, lim / (1 - g))]); return pts; };
  for (let k = 3; k >= 0; k--) {
    const cima = k === 3 ? [[g0, p1], [g1, p1]] : curva(L[k + 1]), baixo = k === 0 ? [[g0, p0], [g1, p0]] : curva(L[k]);
    S(svg, "polygon", { points: [...cima, ...baixo.slice().reverse()].map(([g, pl]) => `${x(g).toFixed(1)},${y(Math.max(p0, pl)).toFixed(1)}`).join(" "), fill: COR[ORD[k]], opacity: 0.28 });
  }
  marcas(p0, p1, 100).forEach(t => { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), stroke: "var(--rule)", opacity: 0.6 }); S(svg, "text", { x: m.l - 6, y: y(t) + 3, "text-anchor": "end" }, "R$ " + n(t)); });
  marcas(0.6, 1.1, 0.05).forEach(t => S(svg, "text", { x: x(t), y: h - 12, "text-anchor": "middle" }, n(t, 2)));
  S(svg, "line", { x1: x(0.96), x2: x(0.96), y1: m.t, y2: h - m.b, stroke: "var(--ink-3)", "stroke-dasharray": "2 3" });
  S(svg, "text", { x: w - m.r, y: h, "text-anchor": "end" }, "GSF →");
  S(svg, "text", { x: m.l, y: m.t + 10 }, "PLD gatilho");
  [["Verde", 0.99, 380], ["Amarela", 0.84, 300], ["Vermelha 1", 0.72, 300], ["Vermelha 2", 0.62, 470]].forEach(([c, g, pl]) => S(svg, "text", { x: x(g), y: y(Math.min(pl, p1 - 20)), class: "forte halo", "text-anchor": "middle" }, c));
  return { x, y, g0, g1, p1 };
}
const marcaCen = (pai, cx, cy, letra, r = 7) => { const g = S(pai, "g", { class: "cen-m" }); S(g, "circle", { cx, cy, r }); S(g, "text", { x: cx, y: cy + 3, "text-anchor": "middle" }, letra); return g; };

/* ================= ABA 1 · PROJEÇÃO ================= */
const UI = { cen: "esp", vis: "traj", vr: "cor", nRod: 6, adic: "rec" };
function resposta() {
  const cores = P.map(p => p.cor_esp), todas = cores.every(c => c === cores[0]);
  const incerto = P.reduce((a, p) => (p.prob[topo(p)] < a.prob[topo(a)] ? p : a), P[0]), ti = topo(incerto);
  const segunda = ORD.filter(c => c !== ti).reduce((a, c) => (incerto.prob[c] > incerto.prob[a] ? c : a), ORD.find(c => c !== ti));
  const h1 = todas ? `${cores[0]} de ${rot(P[0].alvo)} a ${rot(P[P.length - 1].alvo)} no cenário de referência`
    : P.map(p => `${rot(p.alvo)} ${p.cor_esp.toLowerCase()}`).join(" · ");
  const secoDif = P.filter(p => p.cor_li !== p.cor_esp), umDif = P.filter(p => p.cor_ls !== p.cor_esp);
  const lead = `O mês menos certo é ${rot(incerto.alvo)}: ${pct(incerto.prob[ti])} ${ti.toLowerCase()} e ${pct(incerto.prob[segunda])} ${segunda.toLowerCase()} (GSF ${n(incerto.gsf_esp, 2)} · PLD gatilho R$ ${n(incerto.pld_esp)}). `
    + (secoDif.length ? `No cenário seco (P10), muda a cor em ${secoDif.map(p => `${rot(p.alvo)} (${p.cor_li.toLowerCase()})`).join(", ")}` : "No cenário seco (P10), nenhum mês muda de cor")
    + (umDif.length ? `; no úmido (P90), em ${umDif.map(p => `${rot(p.alvo)} (${p.cor_ls.toLowerCase()})`).join(", ")}.` : "; no úmido (P90), também não.");
  return { h1, lead };
}
function velho() { const m = mesAtual(); return P[0].alvo <= m ? m : null; }
async function abaProjecao(area) {
  await dados(); area.classList.add("band");
  const r = resposta(), p1 = P[0], p2 = P[1], t1 = topo(p1), t2 = topo(p2), De = D.desempenho, ac = De.acerto_por_h;
  const piorSeco = P.reduce((a, p) => (NIV[p.cor_li] > NIV[a.cor_li] ? p : a), P[0]);
  const v = velho();
  area.innerHTML = `<section class="cab"><p class="rotulo">Bandeiras · Projeção · ${horiz()}</p><h1>${esc(r.h1)}</h1><p class="lead">${esc(r.lead)}</p>${metaLinha()}
      ${v ? `<p class="nota-b">Esta é a última rodada publicada (${dhBr(D.rodada.publicada_em)}, deck ${rot(D.deck)}): ${rot(P[0].alvo)}, o M+1 dela, já não é futuro (hoje: ${rot(v)}). A bandeira oficial aparece quando anunciada.</p>` : ""}</section>
    <div class="tiles">
      ${tile(`${rot(p1.alvo)} · M+1`, `${chip(t1)} <span class="num">${pct(p1.prob[t1])}</span>`, `GSF ${n(p1.gsf_esp, 2)} · PLD R$ ${n(p1.pld_esp)}${p1.anunciada ? ` · oficial ${esc(p1.anunciada)}` : ""}`, () => detalheMes(p1))}
      ${tile(`${rot(p2.alvo)} · M+2`, `${chip(t2)} <span class="num">${pct(p2.prob[t2])}</span>`, `GSF ${n(p2.gsf_esp, 2)} · PLD R$ ${n(p2.pld_esp)}${p2.anunciada ? ` · oficial ${esc(p2.anunciada)}` : ""}`, () => detalheMes(p2))}
      ${tile("Cenário seco (P10), pior mês", `${chip(piorSeco.cor_li)}`, `${rot(piorSeco.alvo)}: GSF ${n(piorSeco.gsf_li, 2)} · PLD R$ ${n(piorSeco.pld_li)}`, () => detalheMes(piorSeco))}
      ${tile("Acerto da cor em M+1", `<span class="num">${pct(ac.modelo[0])}</span>`, `backtest: ${De.n_previsoes} previsões, ${De.n_decks} decks`, () => Hub.ir("#band/historico"))}
    </div>
    <section class="secao">${sec("1", "Chance de cada cor, mês a mês")}
      <div class="rolagem"><table class="painel-b" id="p-painel"></table></div>
      <p class="leg">Quanto mais forte a cor, maior a chance. GSF e PLD gatilho são médias das ${D.modelo.k} séries de cada cenário; com GSF acima de ${n(D.modelo.gsf_verde, 2)}, a bandeira é verde para qualquer preço. Seco e úmido: P10 e P90 dos membros do ECMWF. Clique num mês para o detalhe.</p></section>
    <section class="secao">${sec("2", "Por que essa cor: onde cada mês cai no ábaco")}
      <div class="graf"><div class="legenda"><span><i style="background:var(--b-esp);border-radius:50%"></i>Esperado</span><span><i class="cm">S</i>Seco (LI)</span><span><i class="cm">U</i>Úmido (LS)</span><span><i class="t" style="border-color:var(--ink-3)"></i>mesmo mês nos três cenários</span></div>
        <div class="rola-svg"><svg id="p-abaco" viewBox="0 0 1040 340" role="img" aria-label="Ábaco GSF por PLD com os meses projetados" style="min-width:620px"></svg></div></div>
      <div class="lado meio"><div class="rolagem"><table class="tab-b" id="p-vira"></table></div>
        <aside class="bloco porque"><h3>A regra da ANEEL</h3><ol>
          <li>X = PLD gatilho × (1 − GSF), com o GSF arredondado a 2 casas.</li>
          <li>Verde até X = ${n(D.limites_x.Verde, 2)}; amarela até ${n(D.limites_x.Amarela, 2)}; vermelha 1 até ${n(D.limites_x["Vermelha 1"], 2)}; acima, vermelha 2 (REH 3.306/2024).</li>
          <li>Com GSF ≥ ${n(D.modelo.gsf_verde, 2)} é verde para qualquer preço até o PLD máximo (R$ ${n(D.pld_max, 2)}); com GSF ≥ 1, X é zero.</li></ol></aside></div></section>
    <section class="secao">${sec("3", "Fundamentos: hidrologia, geração e preço")}
      <div class="legenda"><span><i class="l" style="border-color:var(--ink)"></i>Oficial (PMO/CCEE)</span><span><i class="l" style="border-color:var(--b-esp)"></i>Esperado</span><span><i style="background:var(--b-faixa)"></i>Faixa LI–LS</span><span><i class="t" style="border-color:var(--ink-3)"></i>Referência</span></div>
      <div class="g3">
        <div class="graf"><h3 class="ttl-g">ENA do SIN</h3><svg id="p-ena" viewBox="0 0 340 220" role="img" aria-label="ENA realizada e projetada"></svg><p class="leg">Mil MWmed. Tracejado: média histórica (MLT).</p></div>
        <div class="graf"><h3 class="ttl-g">GSF</h3><svg id="p-gsf" viewBox="0 0 340 220" role="img" aria-label="GSF oficial e projetado"></svg><p class="leg">Acima de ${n(D.modelo.gsf_verde, 2)} (tracejado), verde qualquer que seja o preço.</p></div>
        <div class="graf"><h3 class="ttl-g">PLD gatilho</h3><svg id="p-pld" viewBox="0 0 340 220" role="img" aria-label="PLD gatilho oficial e projetado"></svg><p class="leg">R$/MWh. Tracejado: PLD mínimo do ano.</p></div>
      </div>
      <p class="leg">A cor depende de dois números: o GSF (quanto as hidrelétricas geram frente à garantia física) e o PLD gatilho. Ambos seguem a chuva. Clique num mês para os valores.</p></section>
    <section class="secao" id="p-cenarios">${sec("4", "Os cenários: as 15 séries de cada mês e a composição do GSF")}
      <div class="barra-f">${filtro("Cenário", niv("cen", [["esp", "Esperado"], ["li", "Seco (LI)"], ["ls", "Úmido (LS)"]], UI.cen, "Cenário"))}${filtro("Visão", niv("vis", [["traj", "Trajetórias"], ["gsf", "Composição do GSF"]], UI.vis, "Visão"))}</div>
      <div class="legenda" id="p-leg6"></div>
      <div class="minis6" id="p-mini6"></div>
      <p class="leg" id="p-leg6b"></p></section>
    <p class="aviso-pe">Projeção estatística, não é anúncio oficial: a ANEEL define a bandeira de cada mês por volta do dia 25 do mês anterior. Fontes: deck do NEWAVE da CCEE (${rot(D.deck)}), ECMWF SEAS5, histórico de bandeiras da ANEEL, boletins InfoBandeira da CCEE e REH ANEEL 3.306/2024. Patamares de carga de 2027 aproximados pelos de 2026. Método na Metodologia (tecla M).</p>`;
  painel(); abacoProj(); tabelaVira();
  insumo($id("p-ena"), "ena", { esc: true, mlt: true, passo: 20, fmt: t => n(t), fmtD: x => n(x, 1) + " mil MWmed" });
  insumo($id("p-gsf"), "gsf", { ref: D.modelo.gsf_verde, passo: 0.1, fmt: t => n(t, 1), fmtD: x => n(x, 2) });
  insumo($id("p-pld"), "pld", { ref: D.pld_min, min: 0, passo: 100, fmt: t => n(t), fmtD: x => "R$ " + n(x) });
  cenarios();
  area.addEventListener("click", e => {
    const b = e.target.closest("[data-nv]"); if (!b) return;
    if (b.dataset.nv === "cen") UI.cen = b.dataset.v; else if (b.dataset.nv === "vis") UI.vis = b.dataset.v; else return;
    area.querySelectorAll(`[data-nv="${b.dataset.nv}"]`).forEach(x => x.setAttribute("aria-pressed", x === b));
    cenarios(); Hub.prepara($id("p-cenarios"));
  });
}
function painel() {
  const el = $id("p-painel");
  let h = `<colgroup><col style="width:150px">${P.map(() => "<col>").join("")}</colgroup><thead><tr><th>Cenário de referência</th>${P.map(p => `<th class="mc"><b>${rot(p.alvo)}</b><span>M+${p.h}${p.anunciada ? ` · oficial ${AB[p.anunciada]}${p.anunciada === p.cor_esp ? " ✓" : ""}` : ""}</span></th>`).join("")}</tr></thead><tbody>`;
  [...ORD].reverse().forEach(c => {
    h += `<tr><th><i class="sq ${CLS[c]}"></i>${c}</th>${P.map(p => { const v = p.prob[c], forte = v >= 0.5 && c !== "Amarela";
      return `<td class="k pc" ${Hub.k(() => detalheMes(p))} style="background:color-mix(in srgb, ${COR[c]} ${Math.round(Math.max(v, 0) * 100)}%, var(--vazio));color:${forte ? "var(--on-flag)" : "var(--ink)"}">${v >= 0.005 ? pct(v) : "·"}</td>`; }).join("")}</tr>`;
  });
  h += `<tr><th class="fraco">GSF · PLD (R$/MWh)</th>${P.map(p => `<td class="val">${n(p.gsf_esp, 2)} · ${n(p.pld_esp)}</td>`).join("")}</tr>`;
  h += `<tr class="grupo"><th colspan="${P.length + 1}">Cenários alternativos de chuva · cor projetada</th></tr>`;
  [["Seco (P10)", "li"], ["Úmido (P90)", "ls"]].forEach(([r, k]) => {
    h += `<tr><th><i class="pt" style="background:${CEN[k].cor}"></i>${r}</th>${P.map(p => `<td class="k cf" ${Hub.k(() => detalheMes(p))}>${chip(p["cor_" + k], true)}<span>${n(p["gsf_" + k], 2)} · ${n(p["pld_" + k])}</span></td>`).join("")}</tr>`;
  });
  el.innerHTML = h + "</tbody>";
}
function abacoProj() {
  const svg = $id("p-abaco"), A = abacoBase(svg, D.pld_max), rotulos = [];
  const cl = v => Math.max(A.g0, Math.min(A.g1, v)), cp = v => Math.min(A.p1, v);
  P.forEach(p => {
    const g = S(svg, "g", { class: "grp" }), pt = k => [A.x(cl(p["gsf_" + k])), A.y(cp(p["pld_" + k]))];
    S(g, "polyline", { points: ["ls", "esp", "li"].map(k => pt(k).map(v => v.toFixed(1)).join(",")).join(" "), fill: "none", stroke: "var(--ink-3)", "stroke-width": 1.2, "stroke-dasharray": "3 3" });
    [["ls", "U", "úmido"], ["li", "S", "seco"]].forEach(([k, l, nome]) => { const c = marcaCen(g, ...pt(k), l); Hub.dicaEm(c, `${rot(p.alvo)} · ${nome}: ${p["cor_" + k]}<br>GSF ${n(p["gsf_" + k], 2)} · PLD R$ ${n(p["pld_" + k])}`); setK(c, () => detalheMes(p)); });
    const [ex, ey] = pt("esp"), c = S(g, "circle", { cx: ex, cy: ey, r: 7, fill: "var(--b-esp)", stroke: "var(--surface)", "stroke-width": 2, style: "cursor:pointer" });
    rotulos.push({ el: S(g, "text", { x: ex, y: ey - 11, "text-anchor": "middle", class: "forte halo" }, rot(p.alvo)), x: ex, y: ey - 11 });
    Hub.dicaEm(c, `${rot(p.alvo)} · esperado ${p.cor_esp}<br>GSF ${n(p.gsf_esp, 2)} · PLD R$ ${n(p.pld_esp)}<br>seco: GSF ${n(p.gsf_li, 2)}, R$ ${n(p.pld_li)} (${p.cor_li})<br>úmido: GSF ${n(p.gsf_ls, 2)}, R$ ${n(p.pld_ls)} (${p.cor_ls})`);
    setK(c, () => detalheMes(p));
  });
  const postos = [];
  rotulos.forEach(r => { let yy = r.y; while (postos.some(q => Math.abs(q.x - r.x) < 46 && Math.abs(q.y - yy) < 12)) yy -= 12; r.el.setAttribute("y", yy); postos.push({ x: r.x, y: yy }); });
}
function tabelaVira() {
  $id("p-vira").innerHTML = `<thead><tr><th>Mês</th><th class="n">GSF</th><th class="n">PLD</th><th class="n">X</th><th>Cor</th><th>Muda de cor se…</th></tr></thead><tbody>${P.map(p => { const v = viraCor(p.gsf_esp, p.pld_esp);
    return `<tr><td class="k" ${Hub.k(() => detalheMes(p))}>${rot(p.alvo)}</td><td class="n">${n(p.gsf_esp, 2)}</td><td class="n">${n(p.pld_esp, 1)}</td><td class="n">${n(p.x_esp, 1)}</td><td>${chip(p.cor_esp, true)}</td><td class="fraco">${esc(v.txt)}</td></tr>`; }).join("")}</tbody>`;
}
function insumo(svg, campo, o) {
  const w = 340, h = 220, m = { l: 40, r: 8, t: 10, b: 26 }, Rr = D.insumos.realizado, Q = D.insumos.projetado;
  const meses = [...Rr.map(r => r.mes), ...Q.map(q => q.mes)], val = (ob, k) => (o.esc ? ob[k] / 1000 : ob[k]);
  const vals = [...Rr.map(r => val(r, campo)), ...Q.flatMap(q => [val(q, campo + "_li"), val(q, campo + "_ls"), val(q, campo + "_esp")]), ...(o.ref != null ? [o.ref] : []), ...(o.mlt ? [...Rr, ...Q].map(r => r.mlt / 1000) : [])];
  const lo = o.min ?? Math.min(...vals) * 0.92, hi = Math.max(...vals) * 1.05;
  const x = i => m.l + i * (w - m.l - m.r) / (meses.length - 1), y = v => m.t + (h - m.t - m.b) * (1 - (v - lo) / (hi - lo));
  marcas(lo, hi, o.passo).forEach(t => { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), stroke: "var(--rule)" }); S(svg, "text", { x: m.l - 5, y: y(t) + 3, "text-anchor": "end" }, o.fmt(t)); });
  const i0 = Rr.length - 1, ult = val(Rr[i0], campo), pts = a => a.map(([i, v]) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  S(svg, "line", { x1: x(i0), x2: x(i0), y1: m.t, y2: h - m.b, stroke: "var(--ink-3)", "stroke-dasharray": "2 3" });
  S(svg, "text", { x: x(i0) + 4, y: m.t + 9 }, "deck");
  const b1 = [[i0, ult], ...Q.map((q, j) => [i0 + 1 + j, Math.max(val(q, campo + "_li"), val(q, campo + "_ls"))])];
  const b2 = [...Q.map((q, j) => [i0 + 1 + j, Math.min(val(q, campo + "_li"), val(q, campo + "_ls"))]).reverse(), [i0, ult]];
  S(svg, "polygon", { points: pts([...b1, ...b2]), fill: "var(--b-faixa)" });
  if (o.mlt) S(svg, "polyline", { points: pts(meses.map((_, i) => [i, (i <= i0 ? Rr[i].mlt : Q[i - i0 - 1].mlt) / 1000])), fill: "none", stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
  if (o.ref != null) S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(o.ref), y2: y(o.ref), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
  S(svg, "polyline", { points: pts(Rr.map((r, i) => [i, val(r, campo)])), fill: "none", stroke: "var(--ink)", "stroke-width": 2 });
  S(svg, "polyline", { points: pts([[i0, ult], ...Q.map((q, j) => [i0 + 1 + j, val(q, campo + "_esp")])]), fill: "none", stroke: "var(--b-esp)", "stroke-width": 2.2 });
  const dx = (w - m.l - m.r) / (meses.length - 1);
  meses.forEach((mm, i) => {
    if (/-(01|07)$/.test(mm)) S(svg, "text", { x: x(i), y: h - 8, "text-anchor": "middle" }, rot(mm));
    const ob = i <= i0 ? Rr[i] : Q[i - i0 - 1], alvo = S(svg, "rect", { x: x(i) - dx / 2, y: m.t, width: dx, height: h - m.t - m.b, class: "hit" });
    Hub.dicaEm(alvo, i <= i0 ? `${rot(mm)} · oficial ${o.fmtD(val(ob, campo))}` : `${rot(mm)} · esperado ${o.fmtD(val(ob, campo + "_esp"))}<br>seco ${o.fmtD(val(ob, campo + "_li"))} · úmido ${o.fmtD(val(ob, campo + "_ls"))}`);
    setK(alvo, () => detalheInsumo(mm));
  });
}
function cenarios() {
  const traj = UI.vis === "traj", cor = CEN[UI.cen].cor;
  $id("p-leg6").innerHTML = traj
    ? `<span><i style="background:var(--vazio)"></i>2.000 séries (P10–P90)</span><span><i class="l" style="border-color:${cor}"></i>${D.modelo.k} escolhidas</span><span><i class="t" style="border-color:var(--ink)"></i>ECMWF (referência)</span><span><i style="width:3px;height:12px;background:var(--ink)"></i>média das ${D.modelo.k}</span>`
    : `<span><i style="background:var(--ink-2)"></i>Geração hidráulica (NEWAVE)</span><span><i style="background:var(--b-ded)"></i>Deduções</span><span><i style="background:var(--b-pch)"></i>PCH no MRE</span><span><i style="background:${cor}"></i>GH_band</span><span><i style="background:var(--ink-3)"></i>GF_band</span><span>Régua:</span><span><i style="background:var(--b-ls);border-radius:50%"></i>úmido</span><span><i style="background:var(--b-esp);border-radius:50%"></i>referência</span><span><i style="background:var(--b-li);border-radius:50%"></i>seco</span><span><i style="background:var(--ink-3);transform:rotate(45deg);width:9px;height:9px"></i>mesmo mês do ano anterior</span>`;
  const f = D.fatores, gf = D.calculo_gsf_cenarios.esp[0].gf_band, sens = 1000 * (1 - f.perda_bruta_conexao / 100) * (1 - f.perda_conexao_cg / 100) / gf;
  $id("p-leg6b").textContent = traj
    ? `O NEWAVE simula 2.000 futuros de chuva. Para cada mês, ficam os ${D.modelo.k} cuja trajetória de ENA, do deck até o mês, mais se parece com a do ECMWF (média no esperado, P10 dos membros no seco, P90 no úmido), com o mesmo peso. O GSF e o PLD do mês vêm dessas mesmas séries: embaixo de cada trajetória, os pontos são cada série e o traço é a média usada na projeção; no PLD, o fundo mostra a cor que cada preço daria com o GSF médio do mês. Escalas iguais nos seis meses. Passe o mouse numa série para o número dela.`
    : `Da geração hidráulica simulada ao GSF, com os fatores da CCEE (perdas de ${n(f.perda_bruta_conexao, 2)}% e ${n(f.perda_conexao_cg, 2)}%, ${n(f.part_pch_mre, 1)}% das PCH no MRE). Média das ${D.modelo.k} séries do cenário; ANDE, perdas, PCH e garantia física são as mesmas nos três. Na régua, o ponto contornado é o cenário selecionado; embaixo, a geração que falta (ou sobra) para o GSF chegar a ${n(D.modelo.gsf_verde, 2)}. Cada 1.000 MWmed a mais de geração hidráulica elevam o GSF em cerca de ${n(sens, 3)}.`;
  const box = $id("p-mini6"); box.replaceChildren();
  (traj ? miniTraj : miniGsf)(box);
}
function cartao(box, p, extra) {
  const card = document.createElement("div"); card.className = "mini-b";
  card.innerHTML = `<div class="ttl"><button type="button" class="lk" ${Hub.k(() => detalheMes(p))}>${rot(p.alvo)}</button><span>M+${p.h}${extra || ""}</span></div>`;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("viewBox", "0 0 320 250"); svg.setAttribute("role", "img");
  card.appendChild(svg); box.appendChild(card); return svg;
}
function miniTraj(box) {
  const sel = D.selecao, cen = UI.cen, cor = CEN[cen].cor;
  const enaT = [...sel.faixa.p10, ...sel.faixa.p90, ...P.flatMap(p => sel.alvos[p.alvo][cen].ena.flat())].map(v => v / 1000);
  const elo = Math.min(...enaT) * 0.95, ehi = Math.max(...enaT) * 1.03;
  const gsfT = P.flatMap(p => sel.alvos[p.alvo][cen].gsf), pldT = P.flatMap(p => sel.alvos[p.alvo][cen].pld);
  const glo = Math.min(...gsfT, D.modelo.gsf_verde) - 0.02, ghi = Math.max(...gsfT, D.modelo.gsf_verde) + 0.02, plo = Math.min(...pldT) * 0.9, phi = Math.max(...pldT) * 1.05;
  P.forEach(p => {
    const s = sel.alvos[p.alvo][cen], k = sel.periodos.indexOf(p.alvo), per = sel.periodos.slice(0, k + 1), cm = p["cor_" + cen];
    const svg = cartao(box, p, ` · ${chip(cm, true)}`);
    svg.setAttribute("aria-label", `Trajetórias de ENA, GSF e PLD das ${D.modelo.k} séries para ${rot(p.alvo)}`);
    const m = { l: 30, r: 6, t: 8 }, hE = 140, x = i => m.l + i * (320 - m.l - m.r) / Math.max(per.length - 1, 1), y = v => m.t + hE * (1 - (v / 1000 - elo) / (ehi - elo));
    marcas(elo, ehi, 20).forEach(t => { S(svg, "line", { x1: m.l, x2: 320 - m.r, y1: y(t * 1000), y2: y(t * 1000), stroke: "var(--rule)" }); S(svg, "text", { x: m.l - 4, y: y(t * 1000) + 3, "text-anchor": "end", style: "font-size:9px" }, n(t)); });
    const pts = a => a.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    const p10 = sel.faixa.p10.slice(0, k + 1), p90 = sel.faixa.p90.slice(0, k + 1);
    S(svg, "polygon", { points: pts(p90) + " " + p10.map((v, i) => [i, v]).reverse().map(([i, v]) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" "), fill: "var(--vazio)" });
    s.ena.forEach((tr, j) => { const l = S(svg, "polyline", { points: pts(tr), fill: "none", stroke: cor, "stroke-width": 1, opacity: 0.45 }); Hub.dicaEm(l, `Série ${s.series[j]} de 2.000<br>GSF ${n(s.gsf[j], 2)} · PLD R$ ${n(s.pld[j])}`); });
    S(svg, "polyline", { points: pts(sel.referencias[cen].slice(0, k + 1)), fill: "none", stroke: "var(--ink)", "stroke-width": 1.6, "stroke-dasharray": "5 3" });
    [0, k].forEach(i => S(svg, "text", { x: x(i), y: m.t + hE + 12, "text-anchor": i ? "end" : "start", style: "font-size:9px" }, rot(per[i])));
    const fila = (y0, rotulo, arr, a, b, fmt, zonas) => {
      const X = v => 62 + (v - a) / (b - a) * (320 - 62 - 40);
      S(svg, "text", { x: 0, y: y0 + 3, style: "font-size:9px" }, rotulo);
      zonas.forEach(([z0, z1, c]) => { const u0 = Math.max(a, z0), u1 = Math.min(b, z1); if (u1 > u0) S(svg, "rect", { x: X(u0), y: y0 - 9, width: X(u1) - X(u0), height: 18, fill: COR[c], opacity: 0.32 }); });
      [...new Set(zonas.flatMap(([z0, z1]) => [z0, z1]))].filter(v => v > a && v < b).forEach(v => S(svg, "text", { x: X(v), y: y0 - 12, "text-anchor": "middle", style: "font-size:8px" }, fmt(v)));
      const fora = zonas.slice(1).find(([z0]) => z0 >= b && z0 < 1e8);
      if (fora) S(svg, "text", { x: 280, y: y0 - 12, "text-anchor": "end", style: "font-size:8px" }, fora[0] > D.pld_max ? "sem virada até o PLD máximo" : `→ ${AB[fora[2]]} ${fmt(fora[0])}`);
      arr.forEach((v, j) => { const c = S(svg, "circle", { cx: X(v), cy: y0 + ((j % 3) - 1) * 4, r: 3.2, fill: cor, opacity: 0.55 }); Hub.dicaEm(c, `Série ${s.series[j]}: ${fmt(v)}`); });
      const med = arr.reduce((t, v) => t + v, 0) / arr.length;
      S(svg, "line", { x1: X(med), x2: X(med), y1: y0 - 10, y2: y0 + 10, stroke: "var(--ink)", "stroke-width": 2.5 });
      S(svg, "text", { x: 320, y: y0 + 3, "text-anchor": "end", class: "forte" }, fmt(med));
    };
    const L = [D.limites_x.Verde, D.limites_x.Amarela, D.limites_x["Vermelha 1"]], gMed = Math.round(p["gsf_" + cen] * 100) / 100;
    const bp = L.map(l => (gMed >= 1 ? 1e7 : l / (1 - gMed)));
    fila(186, "GSF", s.gsf, glo, ghi, v => n(v, 2), []);
    const xg = v => 62 + (v - glo) / (ghi - glo) * (320 - 62 - 40);
    S(svg, "line", { x1: xg(D.modelo.gsf_verde), x2: xg(D.modelo.gsf_verde), y1: 176, y2: 196, stroke: "var(--ink-3)", "stroke-dasharray": "2 2" });
    fila(222, "PLD R$", s.pld, plo, phi, v => n(v), [[-1e9, bp[0], "Verde"], [bp[0], bp[1], "Amarela"], [bp[1], bp[2], "Vermelha 1"], [bp[2], 1e9, "Vermelha 2"]]);
  });
}
function miniGsf(box) {
  const CG = D.calculo_gsf_cenarios, cen = UI.cen, f = D.fatores, vmax = Math.max(...CG[cen].flatMap(c => [c.gh_ons, c.gf_band])) * 1.02, gv = D.modelo.gsf_verde;
  P.forEach(p => {
    const c = CG[cen].find(z => z.alvo === p.alvo), svg = cartao(box, p, "");
    svg.setAttribute("aria-label", `Composição do GSF de ${rot(p.alvo)}`);
    const x0 = 104, x1 = 268, X = v => x0 + v / vmax * (x1 - x0), ghcg = c.gh_ons - c.ande - c.perdas;
    [["Geração hidráulica", 0, c.gh_ons, "var(--ink-2)", n(c.gh_ons), "Geração hidráulica do SIN, média das séries do NEWAVE"],
     ["− ANDE e Itaipu", c.gh_ons - c.ande, c.gh_ons, "var(--b-ded)", "−" + n(c.ande), "Parcela paraguaia de Itaipu e consumo interno, do deck"],
     ["− Perdas", ghcg, c.gh_ons - c.ande, "var(--b-ded)", "−" + n(c.perdas), `Perdas de ${n(f.perda_bruta_conexao, 2)}% e ${n(f.perda_conexao_cg, 2)}% até o centro de gravidade`],
     ["+ PCH no MRE", ghcg, ghcg + c.pch_mre, "var(--b-pch)", "+" + n(c.pch_mre), `${n(f.part_pch_mre, 1)}% das PCH (${n(c.pch)} MWmed) participam do MRE`],
     ["= GH_band", 0, c.gh_band, CEN[cen].cor, n(c.gh_band), "Geração hidráulica que conta para a bandeira"],
     ["GF_band", 0, c.gf_band, "var(--ink-3)", n(c.gf_band), "Garantia física das usinas do MRE no mês (boletim do mês do deck)"]].forEach(([r, a, b, cor, txt, dica], i) => {
      const y = 10 + i * 24;
      if (i === 4) S(svg, "line", { x1: 0, x2: 320, y1: y - 5, y2: y - 5, stroke: "var(--rule)" });
      S(svg, "text", { x: 0, y: y + 10, style: "font-size:9px" }, r);
      const ret = S(svg, "rect", { x: X(Math.min(a, b)), y, width: Math.max(1.5, Math.abs(X(b) - X(a))), height: 13, fill: cor, rx: 2 });
      S(svg, "text", { x: 320, y: y + 10, "text-anchor": "end", class: i === 4 ? "forte" : "" }, txt);
      Hub.dicaEm(ret, `${rot(p.alvo)} · ${r.replace(/^[−+=] /, "")}: ${txt} MWmed<br>${dica}`);
    });
    const g0 = 0.6, g1 = 1.15, XG = v => 62 + (Math.min(g1, Math.max(g0, v)) - g0) / (g1 - g0) * (280 - 62), yg = 186;
    S(svg, "text", { x: 0, y: yg + 3, style: "font-size:9px" }, "GSF");
    S(svg, "line", { x1: 62, x2: 280, y1: yg, y2: yg, stroke: "var(--rule)", "stroke-width": 2 });
    S(svg, "line", { x1: XG(gv), x2: XG(gv), y1: yg - 9, y2: yg + 9, stroke: "var(--ink-3)", "stroke-dasharray": "2 2" });
    S(svg, "text", { x: XG(gv), y: yg + 20, "text-anchor": "middle", style: "font-size:8px" }, n(gv, 2));
    [0.6, 0.7, 0.8, 0.9, 1.1].forEach(v => S(svg, "text", { x: XG(v), y: yg + 20, "text-anchor": "middle", style: "font-size:8px" }, n(v, 1)));
    const anoAnt = `${+p.alvo.slice(0, 4) - 1}${p.alvo.slice(4)}`, ref = D.insumos.realizado.find(r => r.mes === anoAnt);
    if (ref) { const xa = XG(ref.gsf), d = S(svg, "path", { d: `M${xa} ${yg - 6} L${xa + 5} ${yg} L${xa} ${yg + 6} L${xa - 5} ${yg} Z`, fill: "var(--ink-3)", stroke: "var(--surface)", "stroke-width": 1.2 }); Hub.dicaEm(d, `${rot(anoAnt)} · GSF oficial ${n(ref.gsf, 2)}`); }
    [["ls", "úmido"], ["esp", "referência"], ["li", "seco"]].forEach(([k, nome]) => {
      const g = CG[k].find(z => z.alvo === p.alvo).gsf;
      const ci = S(svg, "circle", { cx: XG(g), cy: yg, r: k === cen ? 6 : 4.5, fill: CEN[k].cor, stroke: k === cen ? "var(--ink)" : "var(--surface)", "stroke-width": k === cen ? 1.5 : 1.2 });
      Hub.dicaEm(ci, `${rot(p.alvo)} · GSF ${nome} ${n(g, 2)}`);
    });
    S(svg, "text", { x: 320, y: yg + 4, "text-anchor": "end", class: "forte", style: "font-size:13px" }, n(c.gsf, 2));
    const folga = c.gh_band - gv * c.gf_band;
    S(svg, "text", { x: 0, y: 232, style: "font-size:9px" }, folga < 0 ? `Faltam ${n(-folga / 1000, 1)} mil MWmed para GSF ${n(gv, 2)}` : `${n(folga / 1000, 1)} mil MWmed acima de GSF ${n(gv, 2)}`);
  });
}

/* ================= ABA 2 · RELATO DO DECOMP ================= */
// Estado da página relato.html do app (fica na memória da sessão; os arquivos não saem do navegador)
const RS = { ini: false, ano: null, mes: null, gf: "", pmin: "", pmax: "", nota: "", execs: [], prox: 1, conf: null, res: [], ent: {} };
const C = () => raiz.ContaRelato;
const novaExec = () => ({ id: RS.prox++, nome: "", ccee: null, ons: null, pld_manual: "" });
const numTxt = v => (v == null ? "" : String(v).replace(".", ","));
const mesesR = () => Object.keys(R.horas).sort().reverse();
function iniciaRelato() {
  if (RS.ini) return; RS.ini = true;
  const meses = mesesR(), ultimo = Object.keys(R.boletim).sort().pop();
  const proximo = (() => { const [a, m] = ultimo.split("-").map(Number), t = a * 12 + m; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, "0")}`; })();
  const anos = [...new Set(meses.map(m => m.slice(0, 4)))].sort(), anoC = String(new Date().getFullYear());
  RS.ano = anos.includes(anoC) ? anoC : anos.reduce((a, b) => (Math.abs(b - anoC) < Math.abs(a - anoC) ? b : a));
  RS.mes = meses.find(m => m === proximo && m.startsWith(RS.ano)) || meses.find(m => m.startsWith(RS.ano) && m.slice(5) === proximo.slice(5)) || meses.slice().reverse().find(m => m.startsWith(RS.ano));
  RS.execs.push(novaExec()); premissas(); calcularRelato();
}
function premissas() {
  const p = C().valoresPublicados(R.boletim, RS.mes);
  if (!p) { RS.nota = "sem boletim: informe"; RS.notaMax = RS.nota; return; }
  RS.gf = numTxt(p.gf_band); RS.pmin = numTxt(p.pld_min); RS.pmax = numTxt(p.pld_max);
  RS.nota = `boletim de ${rot(p.origem)}`; RS.notaMax = RS.nota + (p.origem.slice(0, 4) !== RS.mes.slice(0, 4) ? " · limites do ano anterior, confira" : "");
}
function calcularRelato() {
  const mes = RS.mes, base = { periodo: mes, horas: R.horas[mes], fatores: R.fatores, limites_x: R.limites_x, gf_band: parseNum(RS.gf), pld_min: parseNum(RS.pmin), pld_max: parseNum(RS.pmax) };
  RS.ent = {};
  RS.res = RS.execs.map((e, i) => {
    const nome = e.nome.trim() || `Execução ${i + 1}`, manual = String(e.pld_manual).trim() === "" ? null : parseNum(e.pld_manual);
    if (!e.ccee && !e.ons) return { i, id: e.id, nome, vazio: true };
    try {
      if ([base.gf_band, base.pld_min, base.pld_max].some(v => v == null || !isFinite(v))) throw new Error("informe GF_band e PLD mín/máx");
      const alertas = [];
      for (const [r, a] of [["da CCEE", e.ccee], ["do ONS", e.ons]]) { const mr = a && C().mesDoRelato(a.texto); if (mr && mr !== +mes.slice(5, 7)) alertas.push(`o relato ${r} indica ${MESL[mr - 1]} (rótulo da semana 1), e o mês selecionado é ${MESL[+mes.slice(5, 7) - 1]}`); }
      const ent = { ...base, ccee: e.ccee && e.ccee.texto, ons: e.ons && e.ons.texto, pld_gatilho_manual: manual };
      RS.ent[e.id] = ent;
      return { i, id: e.id, nome, alertas, r: C().calcular(ent) };
    } catch (err) { return { i, id: e.id, nome, erro: err.message }; }
  });
}
async function lerTexto(arq) {
  let buf = await arq.arrayBuffer(); const u = new Uint8Array(buf);
  if (u[0] === 0x1f && u[1] === 0x8b) {
    if (typeof DecompressionStream === "undefined") throw new Error("este navegador não abre .gz: descompacte o arquivo antes");
    buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  }
  return new TextDecoder("latin1").decode(buf);
}
const tam = b => (b >= 1e6 ? n(b / 1e6, 1) + " MB" : n(b / 1e3) + " KB");
const okR = () => RS.res.filter(x => x.r);

async function abaRelato(area) {
  await dados(); area.classList.add("band"); iniciaRelato();
  area.innerHTML = `<section class="cab" id="r-cab"></section>
    <div class="tiles" id="r-probs"></div>
    <section class="secao">${sec("1", "Entrada: o mês, as premissas do boletim e os relatos")}
      <div class="bloco" id="r-ent"></div></section>
    <section class="secao">${sec("2", "Resultado de cada execução")}
      <div class="rolagem"><table class="tab-b r-tab"><thead><tr><th></th><th>Execução</th><th class="n">GH_band</th><th class="n">GSF</th><th class="n">PLD gatilho</th><th class="n">X</th><th>Bandeira</th><th>Muda de cor se…</th></tr></thead><tbody id="r-tab"></tbody></table></div>
      <p class="leg">GH_band em MWmed; PLD gatilho em R$/MWh; X = PLD × (1 − GSF), em R$/MWh. Passe o mouse sobre o PLD para o preço de cada submercado; clique numa linha para o detalhe. A coluna da direita mostra o PLD (com o GSF da execução) e o GSF (com o PLD da execução) que levam à bandeira vizinha.</p>
      <p class="leg" id="r-oficial"></p></section>
    <section class="secao">${sec("3", "Posição no ábaco regulatório")}
      <div class="graf"><div class="rola-svg"><svg id="r-abaco" viewBox="0 0 1040 340" role="img" aria-label="Ábaco GSF por PLD com as execuções" style="min-width:620px"></svg></div>
      <p class="leg">Cada marcador numerado é uma execução. A cor de fundo é a bandeira para aquele par GSF e PLD gatilho (limites do Anexo I da REH 3.306/2024).</p></div></section>
    <details class="rec" id="r-conf-d"${RS.confAberta ? " open" : ""}><summary>Conferência das contas: refazer à mão, passo a passo</summary><div id="r-conf"></div></details>
    <ul class="avisos" id="r-avisos"></ul>`;
  pintaEntrada(); pintaRelato();
  const ent = $id("r-ent");
  area.addEventListener("click", e => {
    const t = e.target;
    const an = t.closest('[data-nv="rano"]'); if (an) { const ano = an.dataset.v, mm = RS.mes.slice(5, 7); RS.mes = R.horas[`${ano}-${mm}`] ? `${ano}-${mm}` : mesesR().slice().reverse().find(m => m.startsWith(ano)); RS.ano = ano; premissas(); calcularRelato(); pintaEntrada(); pintaRelato(); return; }
    const bm = t.closest("[data-rmes]"); if (bm && !bm.disabled) { RS.mes = bm.dataset.rmes; premissas(); calcularRelato(); pintaEntrada(); pintaRelato(); return; }
    if (t.closest("#r-add")) { RS.execs.push(novaExec()); pintaEntrada(); return; }
    const rm = t.closest("[data-rm]"); if (rm) { RS.execs.splice(RS.execs.findIndex(x => x.id === +rm.dataset.rm), 1); calcularRelato(); pintaEntrada(); pintaRelato(); return; }
    if (t.closest("#r-rest")) { premissas(); calcularRelato(); pintaEntrada(); pintaRelato(); return; }
    const bc = t.closest("[data-rconf]"); if (bc) { RS.conf = +bc.dataset.rconf; conferencia(); return; }
    if (t.closest("#r-csv")) { baixarCsv(); return; }
  });
  ent.addEventListener("change", async e => {
    const el = e.target, k = el.dataset.rk; if (!k) return;
    if (["gf", "pmin", "pmax"].includes(k)) { RS[k] = el.value; calcularRelato(); pintaRelato(); return; }
    const ex = RS.execs.find(x => x.id === +el.dataset.id); if (!ex) return;
    if (el.type === "file") {
      const f = el.files[0], alvo = $id(`r-nome-${k}-${ex.id}`);
      if (!f) ex[k] = null;
      else { alvo.textContent = "lendo…"; try { ex[k] = { nome: f.name, tam: f.size, texto: await lerTexto(f) }; } catch (err) { ex[k] = null; alvo.textContent = err.message; alvo.classList.remove("ok"); calcularRelato(); pintaRelato(); return; } }
      if (ex[k]) { alvo.textContent = `${ex[k].nome} · ${tam(ex[k].tam)}`; alvo.classList.add("ok"); }
    } else ex[k] = el.value;
    calcularRelato(); pintaRelato();
  });
  ent.addEventListener("input", e => { const el = e.target, ex = RS.execs.find(x => x.id === +el.dataset.id); if (ex && el.dataset.rk === "nome") ex.nome = el.value; });
  $id("r-conf-d").addEventListener("toggle", () => { RS.confAberta = $id("r-conf-d").open; if (RS.confAberta) conferencia(); });
}
function pintaEntrada() {
  const el = $id("r-ent"); if (!el) return;
  const anos = [...new Set(mesesR().map(m => m.slice(0, 4)))].sort(), mes = RS.mes, est = R.horas_estimadas.includes(mes), of = R.boletim[mes];
  const notaMes = (est ? "patamares do ano ainda não publicados: usa os do ano anterior" : "") + (est && of ? " · " : "") + (of ? `boletim publicado: ${of.cor}` : (!est ? "boletim ainda não publicado" : "")) + " · ponto = boletim já publicado; tracejado = horas estimadas";
  const campo = (k, rotulo, nota) => `<label class="campo"><span>${rotulo}</span><input data-rk="${k}" inputmode="decimal" autocomplete="off" value="${esc(RS[k])}"><small>${esc(nota)}</small></label>`;
  const arq = (e, i, k, titulo, dica) => `<div class="arq"><span>${titulo}</span><input type="file" accept=".rv0,.gz,.txt,.dat" data-rk="${k}" data-id="${e.id}" aria-label="${titulo} da execução ${i + 1}"><span class="nome${e[k] ? " ok" : ""}" id="r-nome-${k}-${e.id}">${e[k] ? esc(e[k].nome) + " · " + tam(e[k].tam) : dica}</span></div>`;
  el.innerHTML = `<div class="r-mes">
      <div class="barra-f">${filtro("Ano", niv("rano", anos.map(a => [a, a]), RS.ano, "Ano"))}<span>Mês da bandeira: <b>${rotLongo(mes)}</b></span></div>
      <div class="grade-mes" role="group" aria-label="Mês">${MES.map((nm, i) => { const m = `${RS.ano}-${String(i + 1).padStart(2, "0")}`, tem = !!R.horas[m];
        return `<button type="button" data-rmes="${m}" class="${R.boletim[m] ? "publicado" : ""} ${R.horas_estimadas.includes(m) ? "estimado" : ""}" aria-pressed="${m === mes}"${tem ? "" : " disabled"} title="${MESL[i]} de ${RS.ano}${R.boletim[m] ? " · boletim publicado" : ""}">${nm}</button>`; }).join("")}</div>
      <small class="leg">${esc(notaMes)}</small></div>
    <div class="campos">${campo("gf", "GF_band (MWmed)", RS.nota)}${campo("pmin", "PLD mínimo (R$/MWh)", RS.nota)}${campo("pmax", "PLD máximo (R$/MWh)", RS.notaMax || RS.nota)}</div>
    <h3>Execuções</h3>
    <div class="execs">${RS.execs.map((e, i) => `<div class="exec"><div class="exec-topo"><span class="idx">${i + 1}</span><input type="text" placeholder="Nome (ex.: Cenário seco)" value="${esc(e.nome)}" data-rk="nome" data-id="${e.id}" aria-label="Nome da execução ${i + 1}">${RS.execs.length > 1 ? `<button type="button" class="btn" data-rm="${e.id}">remover</button>` : ""}</div>
      <div class="arqs">${arq(e, i, "ccee", "Relato da CCEE (PLD gatilho)", "nenhum arquivo")}${arq(e, i, "ons", "Relato do ONS (GH_band, opcional)", "sem ele, o GH vem do relato da CCEE")}
        <label class="campo"><span>PLD gatilho manual (R$/MWh)</span><input data-rk="pld_manual" data-id="${e.id}" inputmode="decimal" value="${esc(e.pld_manual)}" placeholder="só se não houver relato da CCEE"></label></div></div>`).join("")}</div>
    <div class="barra-f"><button type="button" class="btn prim" id="r-add">+ Adicionar execução</button><button type="button" class="btn" id="r-rest">Restaurar premissas do boletim</button></div>
    <p class="leg">Cada execução é um relato da CCEE (deck do PLD) e, quando houver, o relato do ONS do mesmo mês. Aceita <code>relato.rv0</code> puro ou comprimido (<code>.gz</code>); os arquivos ficam no seu navegador. Mais de uma execução dá a probabilidade de cada cor.</p>`;
}
function pintaRelato() {
  const ok = okR(), mes = RS.mes, of = R.boletim[mes];
  const prob = ok.length ? C().probabilidadeCores(ok.map(x => x.r.cor), ORD) : null, maior = prob ? Math.max(...ORD.map(c => prob[c])) : 0;
  // resposta
  let h1, lead;
  if (!ok.length) { h1 = `Carregue o relato do DECOMP para calcular a bandeira de ${rotLongo(mes)}`; lead = `Cálculo direto, sem o NEWAVE: PLD gatilho do relato da CCEE; GH_band e GSF do relato do ONS (ou, sem ele, do da CCEE). GF_band e PLD mín./máx. vêm do ${RS.nota.startsWith("boletim") ? RS.nota : "boletim (informe-os)"} e podem ser editados.`; }
  else if (ok.length === 1) { const r = ok[0].r; h1 = `${rotLongo(mes)}: ${r.cor} pelo relato (X ${n(r.x, 1)})`; lead = `GSF ${n(r.gsf, 2)} e PLD gatilho R$ ${n(r.pld_gatilho, 2)} (${ok[0].nome}). ${muda(r).replace(/<[^>]+>/g, "")}.`; }
  else { const c = ORD.find(x => prob[x] === maior); h1 = `${rotLongo(mes)}: ${c} em ${pct(maior)} das ${ok.length} execuções`; lead = ORD.filter(x => prob[x] > 0).map(x => `${x} ${pct(prob[x])}`).join(" · ") + ". Peso igual para cada execução."; }
  $id("r-cab").innerHTML = `<p class="rotulo">Bandeiras · Relato do DECOMP · cálculo direto, sem o NEWAVE</p><h1>${esc(h1)}</h1><p class="lead">${esc(lead)}</p>
    <p class="meta"><span>PLD gatilho: relato da CCEE</span><span>GH_band e GSF: relato do ONS (ou da CCEE)</span><span>Conta: relato_conta.js do app</span>${of ? `<span>Boletim de ${rot(mes)}: ${esc(of.cor)}</span>` : ""}<span class="selo-real">dados reais</span></p>`;
  $id("r-probs").innerHTML = ORD.map(c => `<div class="tile ${prob && prob[c] === maior && maior > 0 ? "maior" : ""}"><span class="r"><i class="sq ${CLS[c]}"></i>${c}</span><span class="v"><span class="num">${prob ? pct(prob[c]) : "—"}</span></span><span class="barra-p"><i style="width:${prob ? prob[c] * 100 : 0}%;background:${COR[c]}"></i></span></div>`).join("");
  // tabela
  const tb = $id("r-tab");
  tb.innerHTML = RS.res.some(x => !x.vazio) ? RS.res.map(x => {
    const idx = `<td class="idx"><span class="idx-m">${x.i + 1}</span></td>`;
    if (x.vazio) return `<tr>${idx}<td>${esc(x.nome)}</td><td colspan="6" class="fraco">carregue o relato da CCEE (e, se houver, o do ONS)</td></tr>`;
    if (x.erro) return `<tr>${idx}<td>${esc(x.nome)}</td><td colspan="6" class="erro-m">${esc(x.erro)}</td></tr>`;
    const r = x.r, aprox = r.fontes.gh !== "ONS";
    return `<tr>${idx}<td class="k" ${Hub.k(() => detalheExec(x))}>${esc(x.nome)}<span class="fonte${aprox ? " aprox" : ""}">GH: ${esc(r.fontes.gh)} · PLD: ${esc(r.fontes.pld)}</span>${x.alertas.map(a => `<span class="alerta">⚠ ${esc(a)}</span>`).join("")}</td>
      <td class="n">${n(r.gh_band)}</td><td class="n">${n(r.gsf, 2)}</td><td class="n" data-sub="${x.id}">${n(r.pld_gatilho, 2)}</td><td class="n">${n(r.x, 1)}</td><td>${chip(r.cor)}</td><td><div class="muda">${muda(r).split(" · ").map(m => `<span>${m}</span>`).join("")}</div></td></tr>`;
  }).join("") : `<tr><td colspan="8" class="vazio-msg">Carregue ao menos um relato para calcular.</td></tr>`;
  tb.querySelectorAll("td[data-sub]").forEach(td => { const r = RS.res.find(x => x.id === +td.dataset.sub).r;
    Hub.dicaEm(td, Object.keys(r.pld_submercado).length ? Object.entries(r.pld_submercado).map(([s, v]) => `${s}: R$ ${n(v, 2)}`).join("<br>") : "PLD informado à mão"); });
  $id("r-oficial").innerHTML = of ? `Boletim publicado de ${rot(mes)}: GSF ${n(of.gsf, 2)} · PLD gatilho R$ ${n(of.pld_gatilho, 2)} · ${chip(of.cor)}` : "";
  // avisos (os do app)
  const av = [];
  if (RS.res.some(x => x.r && x.r.fontes.gh !== "ONS")) av.push("Sem o relato do ONS, o GH_band vem do relato da CCEE e pode diferir em até ~1% (cerca de 0,01 de GSF). Perto de um limite de cor, use o relato do ONS.");
  RS.res.forEach(x => x.r && x.r.avisos.forEach(a => av.push(`${x.nome}: ${a}`)));
  RS.res.forEach(x => x.alertas && x.alertas.forEach(a => av.push(`⚠ ${x.nome}: ${a}. Confira se é o relato certo; em estudo customizado a partir de um deck existente o rótulo pode continuar igual.`)));
  if (R.horas_estimadas.includes(mes)) av.push("Os patamares de carga deste ano ainda não foram publicados: as horas por patamar são as do mesmo mês do ano anterior (muda pouco o PLD).");
  av.push("Sem GFOM (despacho térmico fora da ordem de mérito): se o CMSE determinar, a cor final pode subir. Método completo na Metodologia (tecla M).");
  $id("r-avisos").innerHTML = av.map(a => `<li>${esc(a)}</li>`).join("");
  // ábaco
  const A = abacoBase($id("r-abaco"), parseNum(RS.pmax) || D.pld_max);
  ok.forEach(e => { const r = e.r, g = marcaCen($id("r-abaco"), A.x(Math.max(A.g0, Math.min(A.g1, r.gsf))), A.y(Math.min(A.p1, r.pld_gatilho)), String(e.i + 1), 9);
    Hub.dicaEm(g, `<b>${esc(e.nome)}</b> · ${r.cor}<br>GSF ${n(r.gsf, 2)} · PLD R$ ${n(r.pld_gatilho, 2)}<br>X = ${n(r.x, 1)}`); setK(g, () => detalheExec(e)); });
  $id("r-conf-d").hidden = !ok.length;
  if (RS.confAberta) conferencia();
  Hub.prepara($id("r-tab").closest("table")); Hub.alertas();
}
function muda(r) {
  const i = ORD.indexOf(r.cor), acima = ORD[i + 1], abaixo = ORD[i - 1], L = [];
  if (acima && r.gsf < 1) L.push(`${chip(acima, true)} se PLD &gt; R$ ${n(r.pld_cor_acima, 1)} ou GSF &lt; ${n(r.gsf_cor_acima, 2)}`);
  if (abaixo) { const gAb = 1 - r.x_limite_inferior / r.pld_gatilho, pAb = r.x_limite_inferior / (1 - r.gsf); L.push(`${chip(abaixo, true)} se PLD ≤ R$ ${n(pAb, 1)} ou GSF ≥ ${n(Math.min(gAb, 1), 2)}`); }
  return L.join(" · ") || "sem cor vizinha";
}
function detalheExec(x) {
  const r = x.r;
  Hub.detalhe(`${x.i + 1}. ${x.nome}`, `<p>${chip(r.cor)} em ${rotLongo(r.mes)}</p><dl><dt>GH_band</dt><dd>${n(r.gh_band, 1)} MWmed</dd><dt>GF_band</dt><dd>${n(r.gf_band, 0)} MWmed</dd><dt>GSF</dt><dd>${n(r.gsf, 2)}</dd><dt>PLD gatilho</dt><dd>R$ ${n(r.pld_gatilho, 2)}</dd>
    ${Object.entries(r.pld_submercado).map(([s, v]) => `<dt>PLD ${s}</dt><dd>R$ ${n(v, 2)}</dd>`).join("")}<dt>X</dt><dd>${n(r.x, 2)}</dd><dt>Faixa de X da cor</dt><dd>${n(r.x_limite_inferior, 2)} a ${isFinite(r.x_limite_superior) ? n(r.x_limite_superior, 2) : "—"}</dd>
    <dt>Folga até a cor acima</dt><dd>${isFinite(r.folga_para_cor_acima_x) ? n(r.folga_para_cor_acima_x, 2) : "—"}</dd><dt>Fontes</dt><dd>GH ${esc(r.fontes.gh)} · PLD ${esc(r.fontes.pld)}</dd></dl><p class="leg">${muda(r)}.</p>`);
}
const PAT = ["Pesado", "Médio", "Leve"];
const tabPS = (t, horas, c = 1, media_ = true) => `<div class="rolagem"><table class="tab-c"><thead><tr><th></th>${t[0].map((_, w) => `<th class="n">Sem ${w + 1}</th>`).join("")}${media_ ? '<th class="n med">Média do mês</th>' : ""}</tr></thead><tbody>` +
  t.map((l, p) => `<tr><th>${PAT[p]}</th>${l.map(v => `<td class="n">${n(v, c)}</td>`).join("")}${media_ ? `<td class="n med">${n(l.reduce((a, v, w) => a + v * horas[p][w], 0) / horas[p].reduce((a, v) => a + v, 0), c)}</td>` : ""}</tr>`).join("") + "</tbody></table></div>";
function conferencia() {
  const el = $id("r-conf"), ok = okR(); if (!el || !ok.length) return;
  if (!ok.some(x => x.id === RS.conf)) RS.conf = ok[0].id;
  const x = ok.find(o => o.id === RS.conf), m = C().memoria(RS.ent[x.id]), g = m.gh, f = g.fatores, h = m.horas.tab, B = m.bandeira;
  let html = `<div class="barra-f">${filtro("Execução", `<span class="niv">${ok.map(o => `<button type="button" data-rconf="${o.id}" aria-pressed="${o.id === RS.conf}">${o.i + 1}. ${esc(o.nome)}</button>`).join("")}</span>`)}<button type="button" class="btn" id="r-csv">Baixar memória de cálculo (CSV)</button></div>
    <p class="leg">Cada número do resultado, na ordem da conta, com os valores lidos do relato (memoria() de relato_conta.js). O CSV traz as mesmas tabelas.</p>
    <div class="conf-p"><h3>1. Horas do mês por patamar e semana</h3>${tabPS(h, h, 0, false)}<p class="leg">Só as horas dentro do mês (semana operativa de sábado a sexta). Total do mês: ${n(m.horas.total)} h. É o peso de toda média abaixo.</p></div>
    <div class="conf-p"><h3>2. GH_band e GSF <span class="etq">fonte: relato ${esc(g.fonte)}</span></h3>
      <p class="leg">Hidráulica = Σ Ghid dos 4 subsistemas + Itaipu 60 Hz (MWmed)</p>${tabPS(g.tab_gh_ons, h, 1)}<p class="leg">ANDE (MWmed)</p>${tabPS(g.tab_ande, h, 1)}<p class="leg">PCH, soma dos subsistemas (MWmed)</p>${tabPS(g.tab_pch, h, 1)}
      <p class="leg">Fatores da CCEE vigentes (desde ${esc(f.vigente_desde)}): perda bruta na conexão ${n(f.perda_bruta_conexao, 5)} · perda até o centro de gravidade ${n(f.perda_conexao_cg, 5)} · participação das PCH no MRE ${n(f.part_pch_mre, 5)} · perda das PCH ${n(f.perda_pch_cg, 5)}</p>
      <div class="eq">GH_cg = (GH ONS − ANDE) × (1 − perda bruta) × (1 − perda CG)<br>&nbsp;&nbsp;= (${n(g.gh_ons, 1)} − ${n(g.ande, 1)}) × ${n(1 - f.perda_bruta_conexao, 5)} × ${n(1 - f.perda_conexao_cg, 5)} = <b>${n(g.gh_cg, 1)}</b><br>PCH_cg = PCH × participação no MRE × (1 − perda PCH)<br>&nbsp;&nbsp;= ${n(g.pch, 1)} × ${n(f.part_pch_mre, 5)} × ${n(1 - f.perda_pch_cg, 5)} = <b>${n(g.pch_cg, 1)}</b><br>GH_band = GH_cg + PCH_cg = <b>${n(g.gh_band, 1)}</b> MWmed<br>GSF = GH_band ÷ GF_band = ${n(g.gh_band, 1)} ÷ ${n(g.gf_band, 0)} = ${n(g.gsf_bruto, 4)} → <b>${n(g.gsf, 2)}</b> (2 casas)</div></div>`;
  const Pp = m.pld;
  if (!Pp.submercados) html += `<div class="conf-p"><h3>3. PLD gatilho</h3><div class="eq">PLD gatilho informado à mão: <b>R$ ${n(Pp.pld_gatilho, 2)}</b>/MWh</div></div>`;
  else {
    const subs = Object.entries(Pp.submercados);
    html += `<div class="conf-p"><h3>3. PLD gatilho (relato da CCEE)</h3><p class="leg">Custo marginal (R$/MWh) por patamar e semana de cada submercado, limitado ao PLD mínimo (${n(Pp.pld_min, 2)}) e máximo (${n(Pp.pld_max, 2)}). Onde o limite agiu, aparece “original → limitado”. A média usa as horas do passo 1.</p>
      <div class="rolagem"><table class="tab-c"><thead><tr><th>Submercado</th><th>Patamar</th>${subs[0][1].cmo[0].map((_, w) => `<th class="n">Sem ${w + 1}</th>`).join("")}<th class="n med">Média do mês</th></tr></thead><tbody>${subs.map(([s, d]) => d.cmo.map((l, p) => `<tr><th>${p === 0 ? "<b>" + s + "</b>" : ""}</th><td>${PAT[p]}</td>${l.map((v, w) => { const lv = d.limitado[p][w]; return Math.abs(lv - v) > 1e-9 ? `<td class="n lim">${n(v, 2)} → ${n(lv, 2)}</td>` : `<td class="n">${n(v, 2)}</td>`; }).join("")}<td class="n med">${n(d.limitado[p].reduce((a, v, w) => a + v * h[p][w], 0) / h[p].reduce((a, v) => a + v, 0), 2)}</td></tr>`).join("")).join("")}</tbody></table></div>
      <p class="leg">Ponderação pela carga bruta média do mês de cada submercado (MWmed, relato ${esc(Pp.fonte_carga)})</p>
      <div class="rolagem"><table class="tab-c"><thead><tr><th>Submercado</th><th class="n">PLD médio</th><th class="n">Carga média</th><th class="n">Peso</th><th class="n">PLD × peso</th></tr></thead><tbody>${subs.map(([s, d]) => `<tr><th>${s}</th><td class="n">${n(d.medio, 2)}</td><td class="n">${n(d.carga, 0)}</td><td class="n">${n(d.peso * 100, 2)}%</td><td class="n">${n(d.contribuicao, 2)}</td></tr>`).join("")}<tr class="tot"><th><b>PLD gatilho</b></th><td></td><td class="n">${n(Pp.carga_total, 0)}</td><td class="n">100%</td><td class="n"><b>${n(Pp.pld_gatilho, 2)}</b></td></tr></tbody></table></div></div>`;
  }
  const Lm = [0, ...Object.values(B.limites)];
  html += `<div class="conf-p"><h3>4. Bandeira</h3><div class="eq">X = PLD gatilho × (1 − GSF) = ${n(B.pld_gatilho, 2)} × (1 − ${n(B.gsf, 2)}) = <b>${n(B.x, 2)}</b> R$/MWh</div>
    <div class="rolagem"><table class="tab-c"><thead><tr><th>Bandeira</th><th class="n">X acima de</th><th class="n">X até</th></tr></thead><tbody>${ORD.map((c, i) => `<tr class="${c === B.cor ? "atual" : ""}"><td>${chip(c)}</td><td class="n">${n(Lm[i], 2)}</td><td class="n">${i < 3 ? n(Lm[i + 1], 2) : "—"}</td></tr>`).join("")}</tbody></table></div>
    <p class="leg">Limites do Anexo I da REH 3.306/2024. Com GSF igual ou acima de 1, X é zero e a bandeira é verde.</p></div>`;
  el.innerHTML = html;
}
function baixarCsv() {
  const x = RS.execs.find(e => e.id === RS.conf), ent = RS.ent[RS.conf]; if (!ent) return;
  const csv = C().memoriaCsv(C().memoria(ent)), nome = ((x && x.nome.trim()) || "execucao").replace(/[^\w-]+/g, "_");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `memoria_${ent.periodo}_${nome}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ================= ABA 3 · HISTÓRICO E DESEMPENHO ================= */
const chaveR = r => r.rodada || r.deck;   // publicação (data e hora) ou mês reconstruído pelo backtest
const VAR = {
  gsf: { tit: "GSF", fmt: v => n(v, 2), erro: v => (v > 0 ? "+" : v < 0 ? "−" : "") + n(Math.abs(v), 2), escala: 0.15, limiar: 0.02, nome: "GSF" },
  pld: { tit: "PLD gatilho", fmt: v => n(v), erro: v => (v > 0 ? "+" : v < 0 ? "−" : "") + n(Math.abs(v)), escala: 100, limiar: 10, nome: "PLD gatilho R$" },
};
async function abaHistorico(area) {
  await dados(); area.classList.add("band");
  const De = D.desempenho, ac = De.acerto_por_h, m13 = media(ac.modelo, 0, 3), p13 = media(ac.persistencia, 0, 3);
  area.innerHTML = `<section class="cab"><p class="rotulo">Bandeiras · Histórico e desempenho · backtest ${rot(De.periodo[0])} a ${rot(De.periodo[1])}</p>
      <h1>O modelo acerta a cor de M+1 em ${pct(ac.modelo[0])} dos casos e, até M+3, em ${pct(m13)} (repetir a bandeira: ${pct(p13)})</h1>
      <p class="lead">Backtest com ${De.n_decks} decks e ${De.n_previsoes} previsões, feitas só com a informação disponível na data de cada deck. De M+4 a M+6 o acerto cai para ${pct(media(ac.modelo, 3, 6))}: use como cenário. ${pct(De.cobertura_li_ls)} das bandeiras reais ficaram entre os cenários úmido e seco.</p>${metaLinha()}</section>
    <div class="tiles">
      ${tile("Acerto em M+1", `<span class="num">${pct(ac.modelo[0])}</span>`, "da cor no mês seguinte", () => detalheH(0))}
      ${tile("Acerto até M+3", `<span class="num">${pct(m13)}</span>`, `contra ${pct(p13)} de repetir a bandeira atual`, () => detalheH(2))}
      ${tile("Dentro da faixa úmido–seco", `<span class="num">${pct(De.cobertura_li_ls)}</span>`, "das bandeiras reais", null)}
      ${tile("Acerto de M+4 a M+6", `<span class="num">${pct(media(ac.modelo, 3, 6))}</span>`, "use como cenário", () => detalheH(3))}
    </div>
    <section class="secao" id="h-rod-s">${sec("1", "Como a projeção de cada mês mudou de rodada em rodada")}
      <div class="barra-f">${filtro("Variável", niv("vr", [["cor", "Bandeira"], ["gsf", "GSF"], ["pld", "PLD gatilho"]], UI.vr, "Variável"))}${filtro("Rodadas", niv("nrod", [["6", "Últimas 6"], ["12", "Últimas 12"], ["99", "Todas"]], UI.nRod, "Rodadas"))}</div>
      <div class="rolagem" id="h-rod"></div><p class="leg" id="h-rod-leg"></p></section>
    <section class="secao">${sec("2", "Bandeiras oficiais desde 2015 e a projeção")}
      <div class="graf"><div class="rola-svg"><svg id="h-faixa" viewBox="0 0 1040 88" role="img" aria-label="Bandeiras oficiais por mês desde 2015 e projeção" style="min-width:620px"></svg></div>
      <div class="legenda">${["Verde", "Amarela", "Vermelha 1", "Vermelha 2", "Escassez hídrica"].map(c => `<span><i style="background:${COR[c]}"></i>${c}</span>`).join("")}<span><i style="background:var(--vazio);outline:1px dashed var(--ink)"></i>Projeção (contorno tracejado)</span></div></div></section>
    <section class="secao">${sec("3", "Adicional tarifário na conta de energia")}
      <div class="barra-f">${filtro("Período", niv("adic", [["rec", "Últimos 24 meses + projeção"], ["todo", "Desde 2015"]], UI.adic, "Período"))}</div>
      <div class="graf"><div class="legenda"><span><i class="l" style="border-color:var(--ink)"></i>Oficial</span><span><i class="t" style="border-color:var(--b-esp)"></i>Bandeira esperada</span><span><i style="background:var(--b-faixa)"></i>Úmido a seco</span></div>
        <div class="rola-svg"><svg id="h-adic" viewBox="0 0 1040 244" role="img" aria-label="Adicional tarifário por mês e projeção" style="min-width:620px"></svg></div></div>
      <p class="leg">R$ por 100 kWh cobrados na conta em cada bandeira. Na projeção, o tracejado é o adicional da bandeira esperada e a faixa vai do adicional no cenário úmido ao do seco, com os valores vigentes: amarela R$ ${n(D.adicional_vigente.Amarela / 10, 3)}, vermelha 1 R$ ${n(D.adicional_vigente["Vermelha 1"] / 10, 3)}, vermelha 2 R$ ${n(D.adicional_vigente["Vermelha 2"] / 10, 3)}.</p></section>
    <section class="secao">${sec("4", "Desempenho: acerto por horizonte e calibração")}
      <div class="g2"><div class="graf"><h3 class="ttl-g">Taxa de acerto por horizonte</h3>
          <div class="legenda"><span><i style="background:var(--b-esp)"></i>Modelo</span><span><i style="background:var(--ink-3)"></i>Mesmo mês do ano anterior</span><span><i style="background:var(--rule)"></i>Repetir a bandeira atual</span><span><i class="t" style="border-color:var(--ink)"></i>Teto (chuva real)</span></div>
          <svg id="h-acerto" viewBox="0 0 480 240" role="img" aria-label="Acerto por horizonte"></svg></div>
        <div class="graf"><h3 class="ttl-g">Calibração das probabilidades</h3><svg id="h-conf" viewBox="0 0 480 240" role="img" aria-label="Probabilidade prevista por frequência observada"></svg>
          <p class="leg">Quando o modelo diz X%, a cor acontece em quantos % dos casos? Na diagonal, perfeito. Tamanho do ponto: número de casos.</p></div></div>
      <details class="rec"><summary>Tabela do acerto por horizonte</summary><div class="rolagem"><table class="tab-b"><thead><tr><th>Horizonte</th><th class="n">Modelo</th><th class="n">Mesmo mês do ano anterior</th><th class="n">Repetir a bandeira</th><th class="n">Teto (chuva real)</th></tr></thead><tbody>${ac.modelo.map((v, i) => `<tr><td class="k" ${Hub.k(() => detalheH(i))}>M+${i + 1}</td><td class="n"><b>${pct(v)}</b></td><td class="n">${pct(ac.ano_anterior[i])}</td><td class="n">${pct(ac.persistencia[i])}</td><td class="n">${pct(ac.oraculo[i])}</td></tr>`).join("")}</tbody></table></div></details></section>
    <p class="aviso-pe">Rodadas marcadas como backtest foram reconstruídas só com a informação disponível em cada data; não há decks de set e out/2025 nem de jun a ago/2026. O teto usa a ENA real no lugar da prevista (oráculo).</p>`;
  rodadas(); faixa(); adicional(); acerto(); calibracao();
  area.addEventListener("click", e => {
    const b = e.target.closest("[data-nv]"); if (!b) return;
    const g = b.dataset.nv;
    if (g === "vr") UI.vr = b.dataset.v; else if (g === "nrod") UI.nRod = +b.dataset.v; else if (g === "adic") UI.adic = b.dataset.v; else return;
    area.querySelectorAll(`[data-nv="${g}"]`).forEach(x => x.setAttribute("aria-pressed", x === b));
    if (g === "adic") adicional(); else { rodadas(); Hub.prepara($id("h-rod")); }
  });
}
function detalheH(i) {
  const ac = D.desempenho.acerto_por_h;
  Hub.detalhe(`Acerto em M+${i + 1}`, { l: [["Modelo", pct(ac.modelo[i])], ["Mesmo mês do ano anterior", pct(ac.ano_anterior[i])], ["Repetir a bandeira atual", pct(ac.persistencia[i])], ["Teto (chuva real)", pct(ac.oraculo[i])]], n: `Backtest de ${rot(D.desempenho.periodo[0])} a ${rot(D.desempenho.periodo[1])}, ${D.desempenho.n_decks} decks, ${D.desempenho.n_previsoes} previsões no total.` });
}
function rodadas() {
  const RD = D.rodadas, H = D.historico, V = VAR[UI.vr], real = Object.fromEntries(H.map(h => [h.mes, h.cor]));
  const todos = [...new Set(RD.map(chaveR))].sort().reverse(), decks = todos.slice(0, UI.nRod), dd = RD.filter(r => decks.includes(chaveR(r)));
  const cols = [...new Set(dd.map(r => r.alvo))].sort(), curto = cols.length > 14;
  const ofNum = m => { const h = H.find(x => x.mes === m); return h && h.gsf != null ? (UI.vr === "gsf" ? h.gsf : h.pld) : null; };
  const probDe = r => { const m = (r.prob || "").match(new RegExp(AB[r.esp] + " (\\d+%)")); return m ? m[1] : ""; };
  const fundo = (e, es) => `color-mix(in srgb, ${e >= 0 ? "var(--accent)" : "var(--desce)"} ${Math.round(Math.min(1, Math.abs(e) / es) * 70)}%, var(--vazio))`;
  let h = `<table class="rod-t ${V ? "num" : ""}" style="min-width:${150 + cols.length * (curto ? 36 : 64)}px"><colgroup><col style="width:150px">${cols.map(() => "<col>").join("")}</colgroup>
    <thead><tr><th>Rodada</th>${cols.map(m => `<th class="${m.endsWith("-01") ? "ano" : ""}">${rot(m)}</th>`).join("")}</tr></thead><tbody>`;
  h += `<tr class="of"><th>Oficial CCEE</th>${cols.map(m => {
    if (V) { const v = ofNum(m); return v == null ? "<td></td>" : `<td class="k ofi" ${Hub.k({ t: `${rotLongo(m)} · oficial`, l: [[V.nome, V.fmt(v)], ...(real[m] ? [["Bandeira", real[m]]] : [])], n: "Boletim InfoBandeira (CCEE)." })}>${V.fmt(v)}</td>`; }
    if (!real[m]) return "<td></td>";
    const o = H.find(x => x.mes === m);
    return `<td class="k fl f-${CLS[real[m]]}" ${Hub.k({ t: `${rotLongo(m)} · oficial`, l: [["Bandeira", real[m]], ...(o.gsf != null ? [["GSF", n(o.gsf, 2)], ["PLD gatilho", "R$ " + n(o.pld, 2)]] : []), ["Adicional", `R$ ${n(o.adicional / 10, 3)} / 100 kWh`]], n: "Boletim InfoBandeira (CCEE) e histórico da ANEEL." })}>${AB[real[m]]}</td>`;
  }).join("")}</tr>`;
  decks.forEach((dk, i) => {
    const da = dd.filter(r => chaveR(r) === dk), por = Object.fromEntries(da.map(r => [r.alvo, r])), pub = da.some(r => r.publicada);
    const atual = D.rodada ? dk === D.rodada.id : dk === D.deck, r0 = da[0] || {};
    const antPub = todos.slice(todos.indexOf(dk) + 1).map(d => RD.find(x => chaveR(x) === d && x.publicada)).find(Boolean);
    let mud = "Backtest";
    if (pub && !antPub) mud = "1ª publicação";
    else if (pub) { const L = []; if (r0.deck !== antPub.deck) L.push(`deck ${rot(r0.deck)}`); else if (r0.deck_versao !== antPub.deck_versao) L.push("deck republicado");
      if (r0.ecmwf !== antPub.ecmwf) L.push(L.length ? "ECMWF" : `ECMWF ${dataBr(r0.ecmwf).slice(0, 5)}`); if (r0.modelo !== antPub.modelo) L.push(`modelo ${r0.modelo}`); mud = L.join(" + ") || "republicada"; }
    const quando = pub ? `${dataBr(dk)} <span class="hora">${dk.slice(11, 16)}</span>` : (r0.ecmwf ? dataBr(r0.ecmwf) : rot(dk));
    const titulo = pub ? `rodada de ${dataBr(dk)} ${dk.slice(11, 16)}` : `backtest de ${r0.ecmwf ? dataBr(r0.ecmwf) : rot(dk)}`;
    h += `<tr class="${atual ? "atual" : pub ? "" : "recon"}"><th class="k" ${Hub.k(() => detalheRodada(dk, da, pub, mud))}><b>${quando}</b><small>${esc(mud)}</small></th>${cols.map(m => {
      const r = por[m]; if (!r) return "<td></td>";
      const ant = decks.slice(i + 1).map(d => dd.find(x => chaveR(x) === d && x.alvo === m)).find(Boolean);
      if (V) {
        const v = r[UI.vr + "_esp"], of = ofNum(m); if (v == null) return "<td></td>";
        const e = of != null ? v - of : null, va = ant && ant[UI.vr + "_esp"];
        const seta = va != null && Math.abs(v - va) >= V.limiar ? (v > va ? "▲" : "▼") : "";
        return `<td class="k nm ${atual && of == null ? "proj" : ""}" style="${e != null ? `background:${fundo(e, V.escala)}` : ""}" ${Hub.k(() => detalheCel(r, m, titulo, ant, of))}>${V.fmt(v)}${seta}${e != null && !curto ? `<small>${V.erro(e)}</small>` : ""}</td>`;
      }
      const seta = ant && NIV[ant.esp] !== NIV[r.esp] ? (NIV[r.esp] > NIV[ant.esp] ? "▲" : "▼") : "";
      return `<td class="k fl f-${CLS[r.esp]} ${r.real && r.real !== r.esp ? "erro" : ""} ${atual && !r.real ? "proj" : ""}" ${Hub.k(() => detalheCel(r, m, titulo, ant, null))}>${AB[r.esp]}${probDe(r) && !curto ? " " + probDe(r) : ""}${seta ? `<span class="seta sb">${seta}</span>` : ""}</td>`;
    }).join("")}</tr>`;
  });
  $id("h-rod").innerHTML = h + "</tbody></table>";
  $id("h-rod-leg").textContent = V
    ? `Valor do cenário de referência; embaixo, o erro (projetado − oficial). Azul: projeção acima do oficial; vermelho: abaixo; quanto mais forte, maior o erro. ▲▼ mudança de pelo menos ${V.fmt(V.limiar)} contra a rodada anterior exibida. As rodadas publicadas até 09/10/26 guardaram só o cenário de referência, com o PLD em reais inteiros.`
    : "Cada linha é uma rodada, publicada quando um insumo muda (deck do NEWAVE ou emissão do ECMWF), com a cor do cenário de referência e a chance dela; lendo cada coluna de baixo para cima, vê-se como a projeção do mês mudou. ▲ cor mais cara e ▼ mais barata que na rodada anterior exibida; ✗ cor diferente da oficial; contorno tracejado: mês ainda sem bandeira oficial. Embaixo da data, o insumo que mudou. Clique numa célula ou rodada para o detalhe.";
}
function detalheCel(r, m, titulo, ant, of) {
  const L = [["Rodada", titulo], ["Horizonte", `M+${r.h}`], ["Esperado", r.esp], ...(r.prob ? [["Chance", r.prob]] : []), ["GSF · PLD", r.gp], ["Seco · úmido", `${r.li} · ${r.ls}`]];
  if (r.gsf_li != null) L.push(["GSF seco · úmido", `${n(r.gsf_li, 2)} · ${n(r.gsf_ls, 2)}`], ["PLD seco · úmido", `R$ ${n(r.pld_li)} · R$ ${n(r.pld_ls)}`]);
  if (ant) L.push(["Rodada anterior", `${ant.publicada ? dhBr(chaveR(ant)) : ant.ecmwf ? dataBr(ant.ecmwf) : rot(ant.deck)}: ${ant.esp}`]);
  if (r.real) L.push(["Oficial", r.real]);
  if (of != null) L.push(["Oficial (" + VAR[UI.vr].nome + ")", VAR[UI.vr].fmt(of)]);
  Hub.detalhe(`${rotLongo(m)} · ${titulo}`, { l: L, n: r.publicada ? "Rodada publicada." : "Rodada reconstruída pelo backtest, só com a informação disponível na data." });
}
function detalheRodada(dk, da, pub, mud) {
  const r0 = da[0] || {}, hp = HP[dk];
  Hub.detalhe(pub ? `Rodada de ${dhBr(dk)}` : `Backtest ${r0.ecmwf ? dataBr(r0.ecmwf) : rot(dk)}`, `<dl><dt>Tipo</dt><dd>${pub ? "publicada" : "backtest"}</dd><dt>Deck NEWAVE</dt><dd>${rot(r0.deck)}${r0.deck_versao ? " (v " + esc(r0.deck_versao) + ")" : ""}</dd><dt>ECMWF</dt><dd>${r0.ecmwf ? dataBr(r0.ecmwf) : "—"}</dd>${r0.modelo ? `<dt>Modelo</dt><dd>${esc(r0.modelo)}</dd>` : ""}<dt>O que mudou</dt><dd>${esc(mud)}</dd>${(hp && hp.motivo) || r0.motivo ? `<dt>Motivo</dt><dd>${esc((hp && hp.motivo) || r0.motivo)}</dd>` : ""}</dl>
    <div class="rolagem"><table><thead><tr><th>Mês</th><th>Esperado</th><th>Chance</th><th>Seco · úmido</th></tr></thead><tbody>${da.slice().sort((a, b) => a.alvo.localeCompare(b.alvo)).map(r => `<tr><td>${rot(r.alvo)} <span class="fraco">M+${r.h}</span></td><td>${chip(r.esp, true)}</td><td class="fraco">${esc(r.prob || "")}</td><td>${chip(r.li, true)} ${chip(r.ls, true)}</td></tr>`).join("")}</tbody></table></div>`);
}
function faixa() {
  const svg = $id("h-faixa"), H = D.historico, fut = P.filter(p => !p.anunciada);
  const todos = [...H.map(h => ({ mes: h.mes, cor: h.cor, proj: false, h })), ...fut.map(p => ({ mes: p.alvo, cor: p.cor_esp, proj: true, p }))];
  const W = 1040, cw = W / todos.length;
  todos.forEach((t, i) => {
    const r = S(svg, "rect", { x: i * cw, y: 6, width: Math.max(cw - 1, 1), height: 40, fill: COR[t.cor], opacity: t.proj ? 0.55 : 1, style: "cursor:pointer" });
    if (t.proj) S(svg, "rect", { x: i * cw + 0.5, y: 6.5, width: Math.max(cw - 2, 1), height: 39, fill: "none", stroke: "var(--ink)", "stroke-dasharray": "2 2", "stroke-width": 1 });
    Hub.dicaEm(r, `${rot(t.mes)} · ${t.cor}${t.proj ? " (projeção)" : ""}`);
    setK(r, t.proj ? () => detalheMes(t.p) : { t: `${rotLongo(t.mes)} · oficial`, l: [["Bandeira", t.cor], ...(t.h.gsf != null ? [["GSF", n(t.h.gsf, 2)], ["PLD gatilho", "R$ " + n(t.h.pld, 2)]] : []), ["Adicional", `R$ ${n(t.h.adicional / 10, 3)} / 100 kWh`]] });
    const mm = +t.mes.slice(5);
    S(svg, "text", { x: i * cw + cw / 2, y: 58, "text-anchor": "middle", style: "font-size:6.5px" }, "JFMAMJJASOND"[mm - 1]);
    if (mm === 1) { S(svg, "line", { x1: i * cw, x2: i * cw, y1: 47, y2: 76, stroke: "var(--ink-3)" }); S(svg, "text", { x: i * cw + 3, y: 76, class: "forte" }, t.mes.slice(0, 4)); }
  });
}
function adicional() {
  const svg = $id("h-adic"), w = 1040, h = 244, m = { l: 52, r: 12, t: 12, b: 40 }, H = D.historico, fut = P.filter(p => !p.anunciada), per = UI.adic;
  const todo = [...H.map(x => ({ mes: x.mes, v: x.adicional / 10, cor: x.cor })), ...fut.map(p => ({ mes: p.alvo, v: p.adicional / 10, cor: p.cor_esp, lo: D.adicional_vigente[p.cor_ls] / 10, hi: D.adicional_vigente[p.cor_li] / 10, proj: true, p }))];
  svg.replaceChildren();
  const nR = todo.filter(s => !s.proj).length, serie = per === "rec" ? todo.slice(nR - 24) : todo;
  const vmax = Math.max(5, ...serie.map(s => s.hi ?? s.v)) * 1.08, bw = (w - m.l - m.r) / serie.length, hw = bw / 2;
  const x = i => m.l + (i + 0.5) * bw, y = v => m.t + (h - m.t - m.b) * (1 - v / vmax);
  for (let v = 0; v <= vmax; v += vmax > 10 ? 5 : 2) { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(v), y2: y(v), stroke: "var(--rule)" }); S(svg, "text", { x: m.l - 6, y: y(v) + 3, "text-anchor": "end" }, "R$ " + n(v)); }
  const i0 = serie.findIndex(s => s.proj), ult = i0 - 1;
  serie.forEach((s, i) => { if (s.proj) S(svg, "rect", { x: x(i) - hw, y: y(s.hi), width: bw, height: Math.max(1, y(s.lo) - y(s.hi)), fill: "var(--b-faixa)" }); });
  S(svg, "path", { d: serie.slice(0, i0).map((s, i) => (i ? `V${y(s.v).toFixed(1)} H${(x(i) + hw).toFixed(1)}` : `M${(x(0) - hw).toFixed(1)},${y(s.v).toFixed(1)} H${(x(0) + hw).toFixed(1)}`)).join(" "), fill: "none", stroke: "var(--ink)", "stroke-width": 1.6 });
  S(svg, "path", { d: `M${(x(ult) + hw).toFixed(1)},${y(serie[ult].v).toFixed(1)} ` + serie.slice(i0).map((s, j) => `V${y(s.v).toFixed(1)} H${(x(i0 + j) + hw).toFixed(1)}`).join(" "), fill: "none", stroke: "var(--b-esp)", "stroke-width": 2, "stroke-dasharray": "5 3" });
  S(svg, "line", { x1: x(ult) + hw, x2: x(ult) + hw, y1: m.t, y2: h - m.b, stroke: "var(--ink-3)", "stroke-dasharray": "2 3" });
  S(svg, "text", { x: x(ult) + hw + 4, y: m.t + 9 }, "projeção");
  serie.forEach((s, i) => {
    const mq = +s.mes.slice(5);
    if (per === "rec") {
      S(svg, "text", { x: x(i), y: h - m.b + 13, "text-anchor": "middle", style: "font-size:8.5px" }, "JFMAMJJASOND"[mq - 1]);
      if (mq === 1 || i === 0) { S(svg, "line", { x1: x(i) - hw, x2: x(i) - hw, y1: h - m.b, y2: h - m.b + 26, stroke: "var(--ink-3)" }); S(svg, "text", { x: x(i) - hw + 3, y: h - 2, class: "forte" }, s.mes.slice(0, 4)); }
    } else if ((mq - 1) % 3 === 0) {
      S(svg, "line", { x1: x(i) - hw, x2: x(i) - hw, y1: h - m.b, y2: h - m.b + (mq === 1 ? 26 : 6), stroke: mq === 1 ? "var(--ink-3)" : "var(--rule)" });
      if (mq === 1) S(svg, "text", { x: x(i) - hw + 3, y: h - 2, class: "forte" }, s.mes.slice(0, 4));
    }
    const alvo = S(svg, "rect", { x: x(i) - hw, y: m.t, width: bw, height: h - m.t - m.b, class: "hit" });
    Hub.dicaEm(alvo, s.proj ? `${rot(s.mes)} · projeção<br>bandeira esperada ${s.cor}: R$ ${n(s.v, 3)} · úmido R$ ${n(s.lo, 3)} · seco R$ ${n(s.hi, 3)} por 100 kWh` : `${rot(s.mes)} · ${s.cor} · R$ ${n(s.v, 2)} por 100 kWh`);
    setK(alvo, s.proj ? () => detalheMes(s.p) : { t: `${rotLongo(s.mes)} · adicional`, l: [["Bandeira", s.cor], ["Adicional", `R$ ${n(s.v, 3)} / 100 kWh`]] });
  });
}
function acerto() {
  const svg = $id("h-acerto"), ac = D.desempenho.acerto_por_h, w = 480, h = 240, m = { l: 40, r: 6, t: 18, b: 24 }, y = v => m.t + (h - m.t - m.b) * (1 - v), gw = (w - m.l - m.r) / 6;
  [0, 0.25, 0.5, 0.75, 1].forEach(t => { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), stroke: "var(--rule)" }); S(svg, "text", { x: m.l - 5, y: y(t) + 3, "text-anchor": "end" }, pct(t)); });
  const S3 = [["modelo", "var(--b-esp)", "Modelo"], ["ano_anterior", "var(--ink-3)", "Mesmo mês do ano anterior"], ["persistencia", "var(--rule)", "Repetir a bandeira atual"]];
  for (let i = 0; i < 6; i++) {
    const bw = Math.min(18, (gw - 16) / 3);
    S3.forEach(([k, cor, nome], j) => {
      const x0 = m.l + i * gw + (gw - bw * 3 - 4) / 2 + j * (bw + 2), v = ac[k][i];
      const r = S(svg, "rect", { x: x0, y: y(v), width: bw, height: y(0) - y(v), fill: cor, rx: 2, style: "cursor:pointer" });
      if (j === 0) S(svg, "text", { x: x0 + bw / 2, y: y(v) - 4, "text-anchor": "middle", class: "forte" }, pct(v));
      Hub.dicaEm(r, `M+${i + 1} · ${nome}: ${pct(v)}`); setK(r, () => detalheH(i));
    });
    S(svg, "line", { x1: m.l + i * gw + 6, x2: m.l + (i + 1) * gw - 6, y1: y(ac.oraculo[i]), y2: y(ac.oraculo[i]), stroke: "var(--ink)", "stroke-width": 1.6, "stroke-dasharray": "4 3" });
    S(svg, "text", { x: m.l + i * gw + gw / 2, y: h - 6, "text-anchor": "middle" }, "M+" + (i + 1));
  }
}
function calibracao() {
  const svg = $id("h-conf"), De = D.desempenho, w = 480, h = 240, m = { l: 40, r: 10, t: 10, b: 28 };
  const x = v => m.l + v * (w - m.l - m.r), y = v => m.t + (1 - v) * (h - m.t - m.b);
  [0, 0.25, 0.5, 0.75, 1].forEach(t => { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), stroke: "var(--rule)" }); S(svg, "text", { x: m.l - 5, y: y(t) + 3, "text-anchor": "end" }, pct(t)); S(svg, "text", { x: x(t), y: h - 12, "text-anchor": "middle" }, pct(t)); });
  S(svg, "line", { x1: x(0), y1: y(0), x2: x(1), y2: y(1), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
  const nmax = Math.max(...De.confiabilidade.map(c => c.n));
  De.confiabilidade.forEach(c => {
    const ci = S(svg, "circle", { cx: x(c.prevista), cy: y(c.observada), r: 4 + 9 * Math.sqrt(c.n / nmax), fill: "var(--b-esp)", opacity: 0.75, stroke: "var(--surface)", "stroke-width": 1.5, style: "cursor:pointer" });
    Hub.dicaEm(ci, `Probabilidade dada ≈ ${pct(c.prevista)}<br>aconteceu em ${pct(c.observada)} · ${c.n} casos`);
    setK(ci, { t: `Calibração · ≈ ${pct(c.prevista)}`, l: [["Probabilidade dada (média)", pct(c.prevista, 1)], ["Frequência observada", pct(c.observada, 1)], ["Casos", String(c.n)]] });
  });
  S(svg, "text", { x: w - m.r, y: h, "text-anchor": "end" }, "probabilidade dada →");
}

/* ================= ABA 4 · METODOLOGIA ================= */
async function abaMetodologia(area) {
  await dados(); area.classList.add("band");
  const Lx = D.limites_x, De = D.desempenho;
  // exemplo da regra com o último boletim publicado (o app usa out/26)
  const mb = Object.keys(R.boletim).filter(k => R.boletim[k].gsf != null && R.boletim[k].pld_gatilho != null).sort().pop(), b = R.boletim[mb];
  const xb = b.pld_gatilho * Math.max(0, 1 - b.gsf), vb = viraCor(b.gsf, b.pld_gatilho);
  const li = (t, x) => `<li><strong>${t}.</strong> ${x}</li>`;
  const caps = [
    ["A regra da bandeira", `<p>Por volta do dia 25 de cada mês, a ANEEL anuncia a bandeira do mês seguinte. A decisão usa projeções do Programa Mensal da Operação (PMO) do ONS para aquele mês, não valores realizados. Dois números entram na conta.</p>
      <div class="eq">GSF_band = GH_band / GF_band &nbsp;(arredondado em 2 casas)<br>X = PLD_gatilho × max(0, 1 − GSF_band)</div>
      <ul class="lista">${li("GH_band", "Geração hidráulica que conta para o MRE: a geração hidráulica prevista pelo ONS, menos a parte da ANDE em Itaipu, descontadas as perdas até o centro de gravidade, mais a parcela das PCH que participa do MRE. Os fatores de perda e de participação são publicados pela CCEE e mudam uma vez por ano.")}
        ${li("GF_band", "Garantia física das usinas do MRE no mês, já sazonalizada e descontadas perdas e indisponibilidade. É praticamente conhecida no início do ano; toda a incerteza do GSF está na geração.")}
        ${li("PLD gatilho", "Preço médio do mês pelo deck do DECOMP da CCEE (não pelo custo marginal do ONS): custo marginal limitado ao PLD mínimo e máximo em cada patamar de carga, médio pelas horas de cada patamar, ponderado pela carga dos quatro submercados.")}</ul>
      <p>O índice X decide a cor (Anexo I da REH ANEEL 3.306/2024):</p>
      <div class="rolagem"><table class="tab-b"><thead><tr><th>Cor</th><th class="n">Faixa de X (R$/MWh)</th><th>Na prática</th></tr></thead><tbody>
        <tr><td>${chip("Verde")}</td><td class="n">X ≤ ${n(Lx.Verde, 2)}</td><td>GSF ≥ 0,96 é sempre verde, qualquer que seja o preço</td></tr>
        <tr><td>${chip("Amarela")}</td><td class="n">${n(Lx.Verde, 2)} &lt; X ≤ ${n(Lx.Amarela, 2)}</td><td>Com GSF ≥ 0,91, no máximo amarela</td></tr>
        <tr><td>${chip("Vermelha 1")}</td><td class="n">${n(Lx.Amarela, 2)} &lt; X ≤ ${n(Lx["Vermelha 1"], 2)}</td><td>Com GSF ≥ 0,875, vermelha 2 é impossível</td></tr>
        <tr><td>${chip("Vermelha 2")}</td><td class="n">X &gt; ${n(Lx["Vermelha 1"], 2)}</td><td>Abaixo disso, o preço decide entre todas as cores</td></tr></tbody></table></div>
      <p class="nota">Exemplo de ${rotLongo(mb)} (último boletim nos dados): GSF_band = ${n(b.gsf, 2)} e PLD gatilho = R$ ${n(b.pld_gatilho, 2)}. X = ${n(b.pld_gatilho, 2)} × ${n(1 - b.gsf, 2)} = ${n(xb, 1)}, logo ${b.cor.toLowerCase()}. Com esse GSF, ${vb.prox ? `a cor só passaria a ${vb.prox.toLowerCase()} com PLD acima de R$ ${n(vb.pld, 1)}` : vb.txt}. Quando o CMSE manda despachar térmicas fora da ordem de mérito (GFOM), a cor pode subir conforme o despacho térmico total (Anexo II da mesma resolução); o modelo não prevê esse caso, que não ocorreu no período testado.</p>
      <p>Para conferir a regra, o cálculo foi refeito com os dados brutos para os 46 meses de janeiro de 2023 a outubro de 2026 e reproduziu o GSF publicado nos boletins da CCEE em todos eles.</p>`],
    ["Dados usados", `<div class="rolagem"><table class="tab-b"><thead><tr><th>Fonte</th><th>O que fornece</th><th>Quando</th></tr></thead><tbody>
      <tr><td>Deck do NEWAVE da CCEE</td><td>2.000 séries hidrológicas simuladas por 5 anos: ENA, geração hidráulica e custo marginal por patamar e submercado; carga, PCH e ANDE projetadas</td><td>Início de cada mês</td></tr>
      <tr><td>ECMWF SEAS5</td><td>ENA prevista por subsistema até 6 meses à frente: a média da abordagem por precipitação e 51 membros do conjunto</td><td>Por volta do dia 5</td></tr>
      <tr><td>PMO do ONS (DECOMP rv0)</td><td>ENA do mês corrente e o balanço completo do mês (<code>relato.rv0</code>), usados para reconstruir o histórico</td><td>Fim do mês anterior</td></tr>
      <tr><td>Boletins InfoBandeira da CCEE</td><td>GF_band, PLD mínimo e máximo, fatores de perda; e a bandeira oficial, que é o gabarito</td><td>Por volta do dia 25 do mês anterior</td></tr>
      <tr><td>Patamares de carga da CCEE</td><td>Horas de cada patamar (leve, médio, pesado) em cada semana operativa</td><td>Publicados para o ano inteiro</td></tr>
      <tr><td>Curva forward da Dcide</td><td>Preço de mercado esperado para os próximos meses; usada só como comparação</td><td>Dois decks (jan e fev de 2026)</td></tr></tbody></table></div>`],
    ["Passo a passo da previsão", `<p>A previsão é feita no início de cada mês M, com o deck do NEWAVE e a rodada do ECMWF daquele mês, para os meses M+1 a M+${D.modelo.horizonte}.</p>
      <ul class="lista">${li("1 · Trajetória de ENA de referência", "Para o próprio mês M, a ENA do PMO, já publicada. De M+1 em diante, a média da abordagem por precipitação do ECMWF, somando os quatro subsistemas. Essa média erra entre 8% e 13% da ENA do SIN em todos os horizontes, contra 25% a 30% da média histórica (MLT).")}
        ${li("2 · Escolha das séries do NEWAVE", `Para cada mês-alvo, compara-se a trajetória de ENA de cada uma das 2.000 séries com a referência, do mês do deck até o alvo, e ficam as ${D.modelo.k} mais próximas. A trajetória importa, e não só o mês-alvo, porque o preço de um mês depende de quanta água ficou guardada nos meses anteriores.`)}</ul>
      <div class="eq">d(s) = média<sub>t = M…alvo</sub> [ (ENA<sub>s,t</sub> − ENA<sub>ref,t</sub>) / ENA<sub>ref,t</sub> ]²<br>séries escolhidas = as ${D.modelo.k} de menor d(s), com o mesmo peso para todos os meses</div>
      <ul class="lista">${li("3 · GSF de cada série", "A geração hidráulica de cada série vira GH_band com a mesma conta da CCEE. A ANDE e as PCH vêm do próprio deck. A GF_band e os fatores de perda vêm do boletim do mês do deck, porque o boletim do mês-alvo ainda não existe na data da previsão.")}</ul>
      <div class="eq">GH_band<sub>s</sub> = (GH<sub>s</sub> − ANDE) × (1 − perda<sub>1</sub>) × (1 − perda<sub>2</sub>) + PCH × participação<sub>MRE</sub> × (1 − perda<sub>PCH</sub>)<br>GSF<sub>s</sub> = GH_band<sub>s</sub> / GF_band</div>
      <ul class="lista">${li("4 · PLD gatilho de cada série", "O custo marginal de cada série, por patamar e submercado, é limitado ao PLD mínimo e máximo do ano. Depois vira uma média mensal pelas horas de cada patamar e uma média do país pela carga projetada de cada submercado.")}</ul>
      <div class="eq">PLD<sub>s</sub> = Σ<sub>sub</sub> [ Σ<sub>pat</sub> min(max(CMO<sub>s,sub,pat</sub>, PLD<sub>mín</sub>), PLD<sub>máx</sub>) × horas<sub>pat</sub> / horas<sub>mês</sub> ] × carga<sub>sub</sub> / carga<sub>total</sub></div>
      <ul class="lista">${li("5 · Cor esperada", `GSF e PLD de cada mês-alvo são a média das ${D.modelo.k} séries escolhidas, e sempre das mesmas séries. Isso mantém a coerência física: uma série seca tem GSF baixo e preço alto ao mesmo tempo. A cor sai da regra da ANEEL aplicada a essas médias.`)}</ul>
      <div class="eq">X<sub>médio</sub> = PLD<sub>médio</sub> × max(0, 1 − round(GSF<sub>médio</sub>, 2)) → cor esperada</div>`],
    ["Probabilidade de cada cor e cenários", `<p>A probabilidade mede o quanto o X médio costuma errar. Supõe-se que o X real fica em torno do X médio, com um desvio σ igual ao desvio dos erros passados do próprio modelo. A probabilidade de cada cor é a chance de o X real cair na faixa dela.</p>
      <div class="eq">X<sub>real</sub> ~ Normal(X<sub>médio</sub>, σ) &nbsp; P(cor) = P(limite inferior &lt; X<sub>real</sub> ≤ limite superior)</div>
      <ul class="lista">${li("Só o passado", "O σ usa apenas previsões cujo mês-alvo já tinha terminado na data do deck. Com menos de 8 erros disponíveis, a probabilidade não é calculada; por isso os primeiros decks de 2025 não têm probabilidade.")}
        ${li("Por horizonte", "Um σ para M+1 a M+3 (cerca de R$ 16) e outro para M+4 a M+6 (cerca de R$ 25), porque o erro cresce com o horizonte.")}
        ${li("Meses úmidos", "Com GSF médio ≥ 0,96 a cor é verde com 100%, porque o preço não muda a cor.")}
        ${li("Coerência", "A cor mais provável é sempre a cor esperada.")}</ul>
      <p><strong>Cenários seco (LI) e úmido (LS).</strong> Os 51 membros do ECMWF são recentrados na média por precipitação: cada membro é multiplicado pela razão entre essa média e a média dos membros, por subsistema e mês. Assim mantêm a dispersão, mas em torno do centro mais preciso. Nessa forma, 82% das ENAs realizadas caíram entre o P10 e o P90 dos membros.</p>
      <div class="eq">LI (seco) = P${Math.round(D.modelo.quantil_li * 100)} da ENA do SIN dos membros, mês a mês<br>LS (úmido) = P${Math.round(D.modelo.quantil_ls * 100)} da ENA do SIN dos membros, mês a mês<br>cada cenário repete os passos 2 a 5 com essa trajetória</div>
      <p>Outras duas formas de faixa foram testadas: o X de cada membro e o X médio ± 1,28σ. Ficaram estreitas demais de M+4 em diante (só 45% a 50% do X real dentro da faixa de 80%). A forma acima manteve 75%.</p>`],
    ["Como foi testado", `<p>O backtest simula alguém no início de cada mês, entre ${rotLongo(De.periodo[0])} e ${rotLongo(De.periodo[1])}, prevendo os seis meses seguintes. São ${De.n_decks} decks e ${De.n_previsoes} previsões já conferidas com a bandeira oficial. Toda informação usada tinha que existir naquela data:</p>
      <ul class="lista">${li("Erros e σ", "Só de meses-alvo já encerrados na data do deck. Nunca de meses posteriores, nem deixando só o próprio mês de fora.")}
        ${li("Insumos", "ANDE, PCH e carga do próprio deck; GF_band, fatores e PLD mínimo e máximo do boletim do mês do deck.")}
        ${li("Parâmetros", `O número de séries (${D.modelo.k}) e o peso igual na trajetória foram escolhidos com os alvos de 2025 e confirmados em 2026.`)}
        ${li("Oráculos", "Testes com a ENA real no lugar da prevista mostram o teto do método e aparecem sempre identificados assim.")}</ul>
      <div class="rolagem"><table class="tab-b"><thead><tr><th>Rótulo</th><th>Significado</th><th>Exemplo</th></tr></thead><tbody>
        <tr><td>Fora da amostra</td><td>Previsão feita só com o que existia na data</td><td>Acerto do esperado: 72% em M+1–3, 42% em M+4–6</td></tr>
        <tr><td>Dentro da amostra</td><td>Escolha feita e avaliada no mesmo período</td><td>Comparação entre as três formas de faixa LI/LS</td></tr>
        <tr><td>Oráculo</td><td>Usa um dado do futuro para medir um limite</td><td>ENA real no lugar do ECMWF: 70% e 75%</td></tr></tbody></table></div>
      <p class="leg">Os números por horizonte e a calibração estão na aba Histórico e desempenho.</p>`],
    ["Cálculo a partir do relato do DECOMP", `<p>Quando o relato do DECOMP já existe (por exemplo, nas execuções do mês seguinte), a bandeira pode ser calculada direto, sem o NEWAVE. A aba Relato do DECOMP faz a conta no próprio navegador (<code>relato_conta.js</code> do app): os arquivos não são enviados a nenhum servidor.</p>
      <ul class="lista">${li("PLD gatilho", "Do relato do DECOMP da CCEE: custo marginal por semana, patamar e submercado, limitado ao PLD mínimo e máximo, média do mês pelas horas de cada patamar e ponderação dos quatro submercados pela carga. Nunca o CMO do relato do ONS.")}
        ${li("GH_band e GSF", "Do relato do ONS, como no boletim. Sem ele, o relato da CCEE serve de aproximação e difere do GH do ONS em até cerca de 1% (0,01 de GSF); a página avisa qual fonte usou.")}
        ${li("Premissas", "GF_band e PLD mínimo e máximo, por padrão os do último boletim publicado; podem ser editados. O GF_band varia pouco ao longo do ano.")}
        ${li("Conferência", "A memória de cálculo de cada execução (horas, GH ONS, ANDE, PCH, fatores, custo marginal limitado por submercado, pesos e X), com as contas escritas com os números do relato, e o CSV com tudo.")}
        ${li("Execuções", "Com mais de uma execução, a probabilidade de cada cor é a fração das execuções (peso igual). Para cada uma, o PLD e o GSF que levariam à bandeira vizinha.")}</ul>
      <p class="nota">Conferência: a conta reproduziu o PLD gatilho dos boletins em todos os 45 meses de janeiro de 2023 a outubro de 2026 com deck da CCEE disponível, e o GSF e a cor nos quatro meses testados com o relato completo (out/26, mai/26, abr/25 e mar/25). Em set/24 e mar/25 o boletim usou a reedição do deck: é preciso carregar a publicação que a CCEE usou. GFOM não é calculado.</p>`],
    ["Decisões que definem o método", `<div class="rolagem"><table class="tab-b"><thead><tr><th>ID</th><th>Decisão</th><th>Motivo</th><th>Situação</th></tr></thead><tbody>
      ${[["D002", "Prever GSF e PLD e aplicar a regra, em vez de classificar a cor", "Histórico curto; a regra é conhecida", "Decidido"], ["D022", "Histórico reconstruído só com o relato.rv0 do PMO", "Reproduz o boletim em todos os meses de 2023 a 2026", "Decidido"], ["D025", "Saída principal: probabilidade de cada cor por mês", "Junta a incerteza do GSF e do preço", "Decidido"], ["D029", "15 séries, mesmo peso em toda a trajetória de ENA", "Acerto de 71% para 78% no teste com ENA real", "Decidido"], ["D030", "Centro = média por precipitação do ECMWF; incerteza = 51 membros recentrados", "Menor erro em todos os horizontes; faixa calibrada", "Em teste"], ["D031", "Deck do mês M com a rodada do ECMWF do mês M", "Viável na operação (rodada sai por volta do dia 5)", "Decidido"], ["—", "σ separado para M+1–3 e M+4–6", "Brier de 0,54 para 0,52", "Em teste"], ["—", "LI e LS pelo P10 e P90 mensal da ENA dos membros", "Única forma que manteve a cobertura em M+4–6", "Em teste"]].map(r => `<tr><td class="num">${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td><span class="etq">${r[3]}</span></td></tr>`).join("")}</tbody></table></div>
      <p class="leg">Modelo ${esc(D.modelo.versao)}: ${esc(D.modelo.decisoes)}.</p>`],
    ["Limitações conhecidas", `<ul class="lista">${li("Preço", "É o elo fraco. De M+4 a M+6, trocar o PLD previsto pelo real leva o acerto de 42% para 86%; trocar o GSF, só para 49%.")}
      ${li("Fora do deck", "Em alguns meses o preço real ficou acima de tudo o que o deck simulava (março de 2025 e março de 2026). Nenhuma escolha de hidrologia corrige isso.")}
      ${li("Hidrologia longa", "O ECMWF pode errar várias vezes para o mesmo lado, como no segundo semestre de 2026 (previsto seco, foi úmido).")}
      ${li("Transição", "Na passagem do período úmido para o seco (maio e junho), o GSF previsto tende a sair alto demais e a cor barata demais.")}
      ${li("Amostra", `${De.n_decks} decks em dois anos secos. A avaliação fica mais confiável a cada mês novo.`)}
      ${li("GFOM", "O despacho térmico fora da ordem de mérito não é previsto.")}</ul>`],
    ["Glossário", `<dl class="glos">${[["ENA", "Energia natural afluente: a água que chega aos reservatórios, convertida em energia (MWmed)."], ["MLT", "Média de longo termo da ENA para cada mês; referência do que é um mês normal."], ["GSF", "Razão entre a geração hidráulica e a garantia física das usinas do MRE. Abaixo de 1, as hidrelétricas geram menos do que venderam."], ["MRE", "Mecanismo de Realocação de Energia, que divide o risco hidrológico entre as hidrelétricas."], ["PLD", "Preço de Liquidação das Diferenças, calculado pela CCEE a partir do custo marginal de operação."], ["CMO", "Custo marginal de operação. O do ONS não é o PLD gatilho; o da bandeira vem do deck da CCEE."], ["NEWAVE", "Modelo de planejamento de médio prazo que simula 2.000 cenários hidrológicos por até 5 anos."], ["DECOMP", "Modelo de curto prazo usado no PMO e no cálculo do PLD; a revisão 0 é a base da bandeira."], ["PMO", "Programa Mensal da Operação do ONS."], ["Deck", "O conjunto de arquivos de entrada e saída de uma rodada oficial do NEWAVE ou do DECOMP."], ["ECMWF SEAS5", "Previsão sazonal do centro europeu de meteorologia, com 51 membros, convertida em ENA por subsistema."], ["Brier", "Erro de uma previsão probabilística: soma dos quadrados entre a probabilidade dada e o que aconteceu (0 é perfeito)."]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>`],
  ];
  area.innerHTML = `<section class="cab"><p class="rotulo">Bandeiras · Metodologia do modelo ${esc(D.modelo.versao)}</p><h1>Como a bandeira é prevista</h1>
      <p class="lead">O modelo não tenta adivinhar a cor diretamente. Ele prevê os dois números que a ANEEL usa para decidir a bandeira, o GSF e o PLD gatilho, e aplica a mesma regra que a ANEEL aplica. Cada passo, de onde vem cada dado e como o método foi testado (a metodologia do app, com os números da rodada atual).</p>${metaLinha()}</section>
    <div class="doc"><nav aria-label="Capítulos"><span class="rotulo">Capítulos</span>${caps.map((c, i) => `<a href="#band/metodologia" data-ircap="${i + 1}">${i + 1} · ${c[0]}</a>`).join("")}</nav>
      <article>${caps.map((c, i) => `<section class="cap" id="bcap-${i + 1}"><span class="n">${i + 1}</span><div><h2>${c[0]}</h2>${c[1]}</div></section>`).join("")}<div class="fim"></div></article></div>`;
  area.querySelectorAll("[data-ircap]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); $id("bcap-" + a.dataset.ircap).scrollIntoView({ behavior: "smooth", block: "start" }); }));
}

/* ================= MESA, ALERTAS E REGISTRO ================= */
function relatoAlertas() {
  const ok = RS.res.filter(x => x.r); if (!ok.length) return [];
  const prob = C().probabilidadeCores(ok.map(x => x.r.cor), ORD), c = ORD.reduce((a, b) => (prob[b] > prob[a] ? b : a));
  const L = [{ nivel: "info", texto: `Relato do DECOMP · ${rot(RS.mes)}: ${c} em ${ok.length > 1 ? `${pct(prob[c])} das ${ok.length} execuções` : `1 execução (GSF ${n(ok[0].r.gsf, 2)} · PLD R$ ${n(ok[0].r.pld_gatilho, 2)})`}.`, aba: "relato" }];
  const of = R.boletim[RS.mes]; if (of && ok.some(x => x.r.cor !== of.cor)) L.push({ nivel: "alto", texto: `Relato do DECOMP · ${rot(RS.mes)}: há execução com cor diferente do boletim publicado (${of.cor}).`, aba: "relato" });
  return L;
}
async function blocoMesa(el) {
  await dados();
  const p1 = P[0], p2 = P[1], t1 = topo(p1), t2 = topo(p2), ac = D.desempenho.acerto_por_h;
  const W = 360, H = 64, gw = W / P.length;
  const barras = P.map((p, i) => { let y0 = H - 14; return [...ORD].map(c => { const hh = p.prob[c] * (H - 18); y0 -= hh; return hh > 0.2 ? `<rect x="${(i * gw + 8).toFixed(1)}" y="${y0.toFixed(1)}" width="${(gw - 16).toFixed(1)}" height="${hh.toFixed(1)}" fill="${COR[c]}"/>` : ""; }).join("") + `<text x="${(i * gw + gw / 2).toFixed(1)}" y="${H}" text-anchor="middle">${rot(p.alvo)}</text>`; }).join("");
  el.innerHTML = `<p class="resp">${rot(p1.alvo)} ${chip(t1)} <span class="num">${pct(p1.prob[t1])}</span></p>
    <p class="det">${rot(p2.alvo)}: ${esc(t2)} ${pct(p2.prob[t2])}${p1.anunciada ? ` · oficial ${rot(p1.alvo)}: ${esc(p1.anunciada)}` : ""} · rodada de ${D.rodada ? dhBr(D.rodada.publicada_em) : dataBr(D.gerado_em)}</p>
    <div class="mini"><svg viewBox="0 0 ${W} ${H + 2}" role="img" aria-label="Chance de cada cor de M+1 a M+6">${barras}</svg>
      <div class="legenda">${ORD.map(c => `<span><i style="background:${COR[c]}"></i>${c}</span>`).join("")}</div></div>
    <dl class="apoio"><div><dt>GSF · PLD ${rot(p1.alvo)}</dt><dd>${n(p1.gsf_esp, 2)} · R$ ${n(p1.pld_esp)}</dd></div><div><dt>Acerto M+1 (backtest)</dt><dd>${pct(ac.modelo[0])} (${D.desempenho.n_previsoes} previsões)</dd></div></dl>`;
}
function alertasBand() {
  if (!D) return [];
  const L = [], quando = D.rodada ? dhBr(D.rodada.publicada_em) : dataBr(D.gerado_em), v = velho();
  if (v) L.push({ nivel: "alto", quando, texto: `Rodada de ${quando} (deck ${rot(D.deck)}): o horizonte começa em ${rot(P[0].alvo)}, que já não é futuro. Falta a rodada com um deck mais novo.`, aba: "projecao" });
  P.forEach(p => { const t = topo(p), pt = p.prob[t];
    if (pt < 0.7) L.push({ nivel: "alto", texto: `${rot(p.alvo)}: cor incerta, ${t} com só ${pct(pt)}.`, aba: "projecao" });
    else { const out = ORD.filter(c => c !== t && p.prob[c] >= 0.1); if (out.length) L.push({ nivel: "info", texto: `${rot(p.alvo)}: ${pct(pt)} ${t.toLowerCase()}, mas ${out.map(c => `${pct(p.prob[c])} ${c.toLowerCase()}`).join(" e ")}.`, aba: "projecao" }); }
    if (p.cor_li !== p.cor_esp) L.push({ nivel: "info", texto: `${rot(p.alvo)}: no cenário seco (P10) a cor vira ${p.cor_li.toLowerCase()} (GSF ${n(p.gsf_li, 2)} · PLD R$ ${n(p.pld_li)}).`, aba: "projecao" });
  });
  L.push(...relatoAlertas());
  const ac = D.desempenho.acerto_por_h;
  L.push({ nivel: "info", texto: `Acerto de M+4 a M+6 no backtest: ${pct(media(ac.modelo, 3, 6))}. Use esses meses como cenário.`, aba: "historico" });
  L.push({ nivel: "info", quando, texto: `Rodada das Bandeiras: deck ${rot(D.deck)}, ECMWF ${D.rodada ? dataBr(D.rodada.insumos.ecmwf_emissao) : ""}, modelo ${D.modelo.versao}, ${rot(P[0].alvo)} a ${rot(P[P.length - 1].alvo)}.`, aba: "projecao" });
  return L;
}
const ABAS = [
  { id: "projecao", nome: "Projeção", montar: abaProjecao },
  { id: "relato", nome: "Relato do DECOMP", montar: abaRelato },
  { id: "historico", nome: "Histórico e desempenho", montar: abaHistorico },
  { id: "metodologia", nome: "Metodologia", montar: abaMetodologia },
];
Hub.registrar({
  id: "band", nome: "Bandeiras", longo: "Forecast Bandeiras · bandeira tarifária M+1 a M+6",
  pergunta: "Qual a bandeira tarifária dos próximos meses?",
  abas: ABAS, bloco: blocoMesa, alertas: alertasBand, metodologia: "metodologia",
  comando(args) {
    if (!P) return false;
    const a = args[0], p = P.find(x => rot(x.alvo).startsWith(a) || x.alvo === a || `m+${x.h}` === a);
    if (!p) return false; detalheMes(p); return true;
  },
});
dados().catch(() => { });
})(this);
