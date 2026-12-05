/* funcoes/risk.js · Risk Lab DESSEM (PLD diário) no hub · variante 13
 *
 * Conteúdo e contas REAIS do app (quant-energia-app/web/risk_lab_dessem: index.html, simulador.html, app.js,
 * simulador_conta.js, metodologia.html). Os dados vêm de dados/risk_lab_dessem/ (cópia do que o app serve), lidos sob
 * demanda por aba; a conta do simulador é a do app, sem alteração (app/risk_lab_dessem/simulador_conta.js →
 * window.ContaSimulador: somar, resumo, diasMes). As regras de página do app que alimentam a conta (premissa padrão por
 * janela, desconto único de 12 meses, preço da ponta fixado ou DECOMP + prêmio, sensibilidade no p90) estão portadas
 * abaixo em SIM. O resto do acompanhamento vem pronto do Python, como no app.
 * Abas: Hoje e mês · Simulador · Perfis · Desempenho e metodologia.
 * DADOS REAIS: não commitar.
 */
(function (raiz) {
"use strict";
const Hub = raiz.Hub;
if (!Hub) return;
const U = Hub.u, { esc, n, sn, pct, rot, rotLongo, dataBr, MES, MESL, parseNum, eixo, S, ls } = U;

/* ---------------- constantes do app ---------------- */
const SUBN = { SIN: "SIN", SE: "SE/CO", S: "S", NE: "NE", N: "N" };
const SUBS = [["SE", "SE/CO"], ["S", "S"], ["NE", "NE"], ["N", "N"]];
const VALE_H = [8, 9, 10, 11, 12, 13, 14, 15], PONTA_H = [18, 19, 20, 21], NV = 8, NP = 4;
const HORAS = [...Array(24).keys()];
const hh2 = h => String(h).padStart(2, "0") + "h";
const BLOCOS = [["vale", "Vale 08h–15h", "var(--rk-vale)"], ["ponta", "Ponta 18h–21h", "var(--rk-ponta)"], ["demais", "Demais horas", "var(--rk-demais)"]];
const TIPOS = [["útil", "Dia útil", "var(--rk-util)"], ["sábado", "Sábado", "var(--rk-sab)"], ["domingo/feriado", "Domingo/feriado", "var(--rk-dom)"]];
const corT = t => (TIPOS.find(x => x[0] === t) || [, , "var(--ink-3)"])[2];
const DIR = { desconto: "Desconto", neutro: "Neutro", "prêmio": "Prêmio" };
const CORDIR = { desconto: "var(--rk-desc)", neutro: "var(--rk-neutro)", "prêmio": "var(--rk-prem)" };
const classe = d => (d < -5 ? "desconto" : d > 5 ? "prêmio" : "neutro");
const DSEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const diaSem = s => DSEM[new Date(s + "T12:00:00Z").getUTCDay()];
const corAno = a => `var(--rk-a${a}, var(--ink))`;
const VARS = [["pld", "PLD", "R$/MWh"], ["decomp", "DECOMP vigente", "R$/MWh"], ["carga_liquida", "Carga líquida", "MW"], ["demanda", "Demanda bruta", "MW"], ["demanda_sem_mmgd", "Demanda sem MMGD", "MW"],
  ["renov_com_mmgd", "Renovável com MMGD", "MW"], ["renov_sem_mmgd", "Renovável sem MMGD", "MW"], ["renov_saida", "Renovável gerada (saída)", "MW"]];
const ehPreco = v => v === "pld" || v === "decomp";
const subDe = (sub, v) => (sub === "SIN" && ehPreco(v) ? "SE" : sub);

/* ---------------- utilidades de página ---------------- */
const setK = (el, alvo) => { const m = Hub.k(alvo).match(/"([^"]+)"/); el.dataset.k = m[1]; return el; };
const sec = (num, titulo, id) => `<h2${id ? ` id="${id}"` : ""}><span class="sn">${num}</span>${titulo}</h2>`;
const niv = (grupo, ops, atual, rot_) => `<span class="niv" role="group" aria-label="${esc(rot_)}">${ops.map(([v, t]) => `<button type="button" data-nv="${grupo}" data-v="${esc(v)}" aria-pressed="${String(atual) === String(v)}">${t}</button>`).join("")}</span>`;
const filtro = (rot_, html) => `<div class="filtros"><span class="f-rot">${rot_}</span>${html}</div>`;
const marcaNiv = (box, g, v) => box.querySelectorAll(`[data-nv="${g}"]`).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === String(v))));
function tile(r, v, d, alvo) { return `<div class="tile ${alvo ? "k" : ""}" ${alvo ? Hub.k(alvo) : ""} ${alvo ? 'tabindex="0" role="button"' : ""}><span class="r">${r}</span><span class="v">${v}</span><span class="d">${d}</span></div>`; }
const seta = v => (v > 0.05 ? "▲ " : v < -0.05 ? "▼ " : "");
const sv = (v, c = 1) => `${seta(v)}${sn(v, c)}`;
const ante = h => (h === 1 ? "1 mês" : `${h} meses`);
const mesDe = s => s.slice(0, 7);

/* ---------------- dados (sob demanda) ---------------- */
const D = {};
const ler = ks => Promise.all(ks.map(k => (D[k] !== undefined ? D[k] : Hub.carregar(`risk_lab_dessem/${k}.json`).then(v => (D[k] = v))))).then(() => D);
const BASE = ["estado", "referencia"];
const K_HOJE = [...BASE, "dias_nivel", "dias_perfil", "revisoes", "desvio_mensal", "dias_blocos", "contribuicao", "semanas_perfil"];
const K_SIM = [...BASE, "calendario", "confianca", "backtest", "janela_padrao", "premissas_janelas", "premissas_mensal", "premissas_hist", "trajetoria", "ponta_janelas",
  "ponta_horas", "ponta_mensal", "ponta_dias", "ref_fora", "ref_fora_tipo", "piso_hist", "estresse", "desempenho", "sensibilidade", "media12", "ponta_quantis"];
const K_RES = [...BASE, "calendario", "confianca", "backtest", "janela_padrao", "premissas_janelas", "ref_fora", "ref_fora_tipo", "ponta_janelas", "ponta_dias", "piso_hist", "estresse", "desempenho", "sensibilidade"];
const ref = () => D.referencia[0];
const ultMes = () => mesDe(ref().ultimo_dia);
const metaLinha = extra => { const E = D.estado;
  return `<p class="meta"><span>Dados até ${dataBr(E.ultimo_deck)}</span><span>PLD publicado pela CCEE até ${dataBr(E.ultimo_publicado)}</span>${E.calculados ? `<span>${dataBr(E.calculados[0]).slice(0, 5)} a ${dataBr(E.calculados[1]).slice(0, 5)}: PLD calculado do deck</span>` : ""}<span>Modelo ${esc(E.modelo)} · vale ${hh2(E.vale[0])}–${hh2(E.vale[1])} · ponta ${hh2(E.ponta[0])}–${hh2(E.ponta[1])}</span><span>publicado em ${dataBr(E.gerado_em)} ${E.gerado_em.slice(11, 16)}</span>${extra || ""}<span class="selo-real">dados reais</span></p>`; };
const avisoPe = `<p class="aviso-pe">Análise estatística, não é PLD oficial: o PLD horário é publicado pela CCEE com os decks do DESSEM. Fontes: decks do DESSEM e do DECOMP da CCEE, PLD horário publicado pela CCEE e limites do PLD de cada ano. Metodologia e desempenho na aba 4 (tecla M).</p>`;

// semana operativa (sábado a sexta)
const inicioSemana = d => { const t = new Date(d + "T12:00:00Z"); const k = (t.getUTCDay() + 1) % 7; t.setUTCDate(t.getUTCDate() - k); return t.toISOString().slice(0, 10); };
const somaDias = (ini, k) => { const t = new Date(ini + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };

/* ---------------- estado da interface (submercado: uma escolha para a função toda) ---------------- */
const CH_SUB = "quantia-13.risk.sub";
const UI = { sub: ["SE", "S", "NE", "N", "SIN"].includes(ls.get(CH_SUB)) ? ls.get(CH_SUB) : "SE",
  perN: "mes", hist: "todo", mesDias: null, perC: "3m",
  varD: "carga_liquida", mesPD: null, dest: new Set(), autoDest: true, varP: "pld", visao: "hora", perI: "ano", medida: "piso", mesH: null,
  hpPer: "6m", pjT: "útil", pmT: "útil", pmMes: null, hF: null, hdT: "útil" };
const subPreco = () => (UI.sub === "SIN" ? "SE" : UI.sub);
const filtroSub = comSIN => filtro("Submercado", niv("sub", [...SUBS, ...(comSIN ? [["SIN", "SIN"]] : [])], UI.sub, "Submercado"));
const notaSIN = (v = "pld") => (UI.sub === "SIN" && ehPreco(v) ? `<span class="nota-sub">SIN não tem PLD nem DECOMP: mostrando o SE/CO.</span>` : "");

/* ---------------- gráfico de linhas genérico (portado de app.js) ---------------- */
function linhas(svg, o) {
  svg.replaceChildren();
  const w = o.w, h = o.h, m = { l: o.ml ?? 42, r: o.mr ?? 8, t: o.mt ?? 10, b: 24 };
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  const ys = o.series.flatMap(s => s.pts.map(p => p[1])).filter(v => v != null && isFinite(v)).concat((o.barras || []).map(b => b.v));
  if (!ys.length) { S(svg, "text", { x: w / 2, y: h / 2, "text-anchor": "middle" }, "sem dados no período"); return null; }
  const ax = eixo(o.y0 != null ? Math.min(o.y0, ...ys) : Math.min(...ys), o.y1 != null ? Math.max(o.y1, ...ys) : Math.max(...ys), o.nt || 5);
  const xs = o.xs, ix = new Map(xs.map((v, i) => [String(v), i]));
  const x = o.centro ? (v => m.l + (ix.get(String(v)) + 0.5) * (w - m.l - m.r) / xs.length) : (v => m.l + (xs.length === 1 ? 0.5 : ix.get(String(v)) / (xs.length - 1)) * (w - m.l - m.r));
  const y = v => m.t + (h - m.t - m.b) * (1 - (v - ax.a) / (ax.b - ax.a));
  (o.sombras || []).forEach(([a, b, cor]) => { if (ix.has(String(a)) && ix.has(String(b))) S(svg, "rect", { x: x(a) - 4, y: m.t, width: x(b) - x(a) + 8, height: h - m.t - m.b, fill: cor }); });
  ax.t.forEach(t => { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), stroke: t === 0 ? "var(--ink-3)" : "var(--rule)" }); S(svg, "text", { x: m.l - 6, y: y(t) + 3, "text-anchor": "end" }, (o.fmtY || n)(t)); });
  xs.forEach((v, i) => { const r = o.rotX(v, i); if (r) S(svg, "text", { x: x(v), y: h - 6, "text-anchor": "middle", class: r.forte ? "forte" : null }, r.t ?? r); });
  if (o.antes) o.antes({ x, y, m, w, h, ix, ax });
  (o.barras || []).forEach(b => S(svg, "rect", { x: x(b.x) - b.lw / 2, y: y(Math.max(0, b.v)), width: b.lw, height: Math.abs(y(b.v) - y(0)), fill: b.cor, rx: 2 }));
  o.series.forEach(s => {
    if (s.degrau) { const bw = (w - m.l - m.r) / xs.length; let d = "";
      s.pts.forEach(([xv, yv]) => { if (yv == null || !ix.has(String(xv))) return; d += `M${x(xv) - bw / 2},${y(yv)}L${x(xv) + bw / 2},${y(yv)}`; });
      if (d) S(svg, "path", { d, fill: "none", stroke: s.cor, "stroke-width": s.larg || 2, "stroke-dasharray": s.tracejado ? "4 3" : null });
      return; }
    let d = "", pen = false;
    s.pts.forEach(([xv, yv]) => { if (yv == null || !isFinite(yv) || !ix.has(String(xv))) { pen = false; return; } d += `${pen ? "L" : "M"}${x(xv).toFixed(1)},${y(yv).toFixed(1)}`; pen = true; });
    if (d) S(svg, "path", { d, fill: "none", stroke: s.cor, "stroke-width": s.larg || 2, "stroke-dasharray": s.tracejado ? "4 3" : null, opacity: s.opac ?? 1, "stroke-linejoin": "round", "stroke-linecap": "round" });
    if (s.pontos) s.pts.forEach(([xv, yv]) => { if (yv != null && ix.has(String(xv))) S(svg, "circle", { cx: x(xv), cy: y(yv), r: 2.6, fill: s.cor }); });
  });
  if (o.rotFim) {
    const fins = o.series.filter(s => s.rotFim).map(s => { const p = [...s.pts].reverse().find(q => q[1] != null && ix.has(String(q[0]))); return p ? { s, y: y(p[1]), x: x(p[0]) } : null; }).filter(Boolean).sort((a, b) => a.y - b.y);
    for (let i = 1; i < fins.length; i++) if (fins[i].y - fins[i - 1].y < 11) fins[i].y = fins[i - 1].y + 11;
    fins.forEach(f => S(svg, "text", { x: f.x + 6, y: f.y + 3, style: `fill:${f.s.cor}`, class: "forte" }, f.s.rotFim));
  }
  const bw = o.centro ? (w - m.l - m.r) / xs.length : (w - m.l - m.r) / Math.max(1, xs.length - 1);
  if (o.dica) xs.forEach(v => {
    const a = S(svg, "rect", { x: x(v) - bw / 2, y: m.t, width: bw, height: h - m.t - m.b, class: "hit" });
    Hub.dicaEm(a, () => o.dica(v));
    if (o.clique) setK(a, () => o.clique(v));
  });
  return { x, y, m, ax };
}
const SOMBRAS = [[8, 15, "var(--rk-sv)"], [18, 21, "var(--rk-sp)"]];

/* barras empilhadas por bloco (vale, ponta, demais) com o desvio total em ponto */
function empilhado(svg, rows, w, h, rotX, titulo, clique) {
  svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  if (!rows.length) { S(svg, "text", { x: w / 2, y: h / 2, "text-anchor": "middle" }, "sem dados"); return; }
  const m = { l: 40, r: 6, t: 10, b: 24 };
  const segs = rows.map(r => { let pos = 0, neg = 0; const s = BLOCOS.map(([k, , cor]) => { const v = r[k] || 0; let a, b; if (v >= 0) { a = pos; b = pos += v; } else { a = neg; b = neg += v; } return { a, b, cor }; }); return { r, s, pos, neg }; });
  const ax = eixo(Math.min(0, ...segs.map(d => Math.min(d.neg, d.r.delta))), Math.max(0, ...segs.map(d => Math.max(d.pos, d.r.delta))));
  const y = v => m.t + (h - m.t - m.b) * (1 - (v - ax.a) / (ax.b - ax.a)), bw = (w - m.l - m.r) / rows.length, x = i => m.l + i * bw;
  ax.t.forEach(t => { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), stroke: t === 0 ? "var(--ink-3)" : "var(--rule)" }); S(svg, "text", { x: m.l - 6, y: y(t) + 3, "text-anchor": "end" }, n(t)); });
  const larg = Math.max(1, bw * 0.72);
  segs.forEach((d, i) => {
    d.s.forEach(s => { if (s.a !== s.b) S(svg, "rect", { x: x(i) + (bw - larg) / 2, y: y(Math.max(s.a, s.b)), width: larg, height: Math.max(0.5, Math.abs(y(s.a) - y(s.b))), fill: s.cor, rx: Math.min(2, larg / 2), opacity: d.r.parcial ? 0.45 : null }); });
    if (d.r.parcial) { const topo = y(Math.max(d.pos, 0)), base = y(Math.min(d.neg, 0)); S(svg, "rect", { x: x(i) + (bw - larg) / 2, y: topo, width: larg, height: Math.max(1, base - topo), fill: "none", stroke: "var(--ink-2)", "stroke-dasharray": "3 2", rx: 2 }); }
    S(svg, "circle", { cx: x(i) + bw / 2, cy: y(d.r.delta), r: Math.max(1.6, Math.min(3, bw / 3)), fill: "var(--ink)", stroke: "var(--surface)", "stroke-width": 1 });
    const lab = rotX(d.r, i); if (lab) S(svg, "text", { x: x(i) + bw / 2, y: h - 6, "text-anchor": "middle", class: lab.forte ? "forte" : null }, lab.t);
    const alvo = S(svg, "rect", { x: x(i), y: m.t, width: bw, height: h - m.t - m.b, class: "hit" });
    Hub.dicaEm(alvo, `<b>${titulo(d.r)}</b><br>desvio ${sn(d.r.delta, 1)} R$/MWh<br>vale ${sn(d.r.vale, 1)} · ponta ${sn(d.r.ponta, 1)} · demais ${sn(d.r.demais, 1)}` + (d.r.extra || ""));
    if (clique) setK(alvo, () => clique(d.r));
  });
}
const legBlocos = () => `<div class="legenda">${BLOCOS.map(([, nome, cor]) => `<span><i style="background:${cor}"></i>${nome}</span>`).join("")}<span><i style="background:var(--ink);border-radius:50%;width:8px;height:8px"></i>Desvio total</span></div>`;
const detBlocos = (t, r, extra) => Hub.detalhe(t, `<dl><dt>DESSEM (PLD médio)</dt><dd>${n(r.dessem, 1)}</dd><dt>DECOMP vigente</dt><dd>${n(r.decomp, 1)}</dd><dt>Desvio</dt><dd>${sv(r.delta, 1)}</dd><dt>Vale 08h–15h</dt><dd>${sn(r.vale, 1)}</dd><dt>Ponta 18h–21h</dt><dd>${sn(r.ponta, 1)}</dd><dt>Demais horas</dt><dd>${sn(r.demais, 1)}</dd>${extra || ""}</dl>
  <p class="leg">Desvio = DESSEM − DECOMP vigente (R$/MWh); cada bloco é a contribuição das suas horas à média${r.parcial ? ". Mês em curso: realizado até o último deck" : ""}.</p>`);

/* =====================================================================================================================
   SIM · regras de página do simulador (app.js paginaSimulador), em volta de ContaSimulador (sem alteração)
   ===================================================================================================================== */
const TIPOS_SIM = [["útil", "parte_util", "Dia útil"], ["sábado", "parte_sabado", "Sábado"], ["domingo/feriado", "parte_domingo", "Domingo/feriado"]];
const CAMPOS = ["horas_piso", "frac_fora", "premio_ponta"];
const SIM = { pronto: false };
function simIniciar() {
  if (SIM.pronto) return SIM;
  if (!raiz.ContaSimulador) throw new Error("Falta a conta do app: inclua app/risk_lab_dessem/simulador_conta.js em index.html.");
  SIM.CONTA = raiz.ContaSimulador.criar(NV, NP);
  SIM.cal = [...D.calendario].sort((a, b) => (a.mes < b.mes ? -1 : 1));
  SIM.jan = String(D.janela_padrao);
  SIM.mesI = Math.max(0, SIM.cal.findIndex(c => !c.rv0_publicada));      // o próximo mês a ser decidido
  SIM.dec = Math.round(ref().decomp_vigente);
  SIM.prem = simCopiaJan(); SIM.fix = simFixVazio(); SIM.pct = D.sensibilidade.pct;
  SIM.estr = Object.fromEntries(TIPOS_SIM.map(([t]) => [t, { com: D.estresse[t].com, sem: D.estresse[t].sem }]));
  SIM.pronto = true; return SIM;
}
const simFixVazio = () => Object.fromEntries(TIPOS_SIM.map(([t]) => [t, { ponta: null, sens: null }]));
// desconto das outras horas = média dos 12 meses (D087), um número só; horas no piso e prêmio da janela
const simPadrao = (t, k, jan) => (k === "frac_fora" && D.ref_fora && D.ref_fora[t].valor != null ? D.ref_fora[t].valor : D.premissas_janelas[jan || SIM.jan][t][k]);
function simCopiaJan(jan) { return Object.fromEntries(TIPOS_SIM.map(([t]) => [t, Object.fromEntries(CAMPOS.map(k => [k, simPadrao(t, k, jan)]))])); }
const simEditou = () => TIPOS_SIM.some(([t]) => CAMPOS.some(k => Math.abs(SIM.prem[t][k] - simPadrao(t, k)) > 1e-6) || Object.values(SIM.fix[t]).some(v => v != null));
// preço da ponta: acompanha o DECOMP (DECOMP + prêmio) ou fica fixo quando digitado (D058); sensibilidade no p90 do mês (D073)
function simPremioEf(t, k, Dm, st = SIM) {
  const P90 = D.sensibilidade.preco;
  if (k === "sens" && t !== "útil") return simPremioEf(t, "ponta", Dm, st);
  if (k === "sens" && st.fix[t].sens == null && P90 != null) return P90 - Dm;
  if (st.fix[t][k] != null) return st.fix[t][k] - Dm;
  return k === "ponta" ? st.prem[t].premio_ponta : st.estr[t][k];
}
const simPrecoEf = (t, k, Dm, P, st = SIM) => Math.max(Dm + simPremioEf(t, k, Dm, st), P);
const simPremios = (k, Dm, st = SIM) => Object.fromEntries(TIPOS_SIM.map(([t]) => [t, simPremioEf(t, k, Dm, st)]));
function simPrever(c, Dm, cenario, st = SIM) {
  const r = SIM.CONTA.somar(c, Dm, t => st.prem[t], t => simPremioEf(t, cenario || "ponta", Dm, st));
  const delta = r.pld - Dm, dir = classe(delta);
  const conf = D.confianca.filter(x => x.h === c.h), k = conf.find(x => x.direcao_prevista === dir), e = conf[0];
  return { ...r, delta, dir, acerto: k ? k.acerto : null, meses: k ? k.meses : 0, lo: Math.max(r.pld - e.erro_p90, c.piso), hi: r.pld - e.erro_p10, e };
}
function simResumo(c, Dm, st = SIM) {
  return SIM.CONTA.resumo(D, c, Dm, st.prem, simPremios("ponta", Dm, st), simPremios("sens", Dm, st), st.pct, st === SIM ? simEditou() : false);
}
// resumo com as premissas padrão e o DECOMP vigente (Mesa e alertas)
function simPadraoResumo() {
  simIniciar();
  const st = { prem: simCopiaJan(String(D.janela_padrao)), fix: simFixVazio(), pct: D.sensibilidade.pct, estr: SIM.estr };
  const c = SIM.cal[Math.max(0, SIM.cal.findIndex(x => !x.rv0_publicada))], Dm = Math.round(ref().decomp_vigente);
  return { c, Dm, R: simResumo(c, Dm, st) };
}

/* =====================================================================================================================
   ABA 1 · HOJE E MÊS
   ===================================================================================================================== */
const linhaNivel = r => ({ data: r[0], med: r[1], dec: r[2], piso: r[3], hpiso: r[4], tipo: r[5], min: r[6], max: r[7] });
function ultimoDia(sub) { const rs = D.dias_nivel[sub] || []; return rs.length ? linhaNivel(rs[rs.length - 1]) : null; }
const mesParcial = sub => D.desvio_mensal.filter(r => r.sub === sub).sort((a, b) => (a.mes < b.mes ? -1 : 1)).at(-1);
function rvDe(ini) { const r = (D.revisoes || []).find(x => x[0] === ini); return r ? { rv: r[1], pmo: r[2] } : null; }
const calculado = d => D.estado.calculados && d >= D.estado.calculados[0] && d <= D.estado.calculados[1];

function detalheDia(sub, d) {
  const r = (D.dias_nivel[sub] || []).find(x => x[0] === d); if (!r) return;
  const L = linhaNivel(r), b = (D.dias_blocos[sub] || []).find(x => x.data === d);
  const hp = Object.values(D.dias_perfil[sub] || {}).flat().find(x => x.data === d), sm = inicioSemana(d), rv = rvDe(sm);
  Hub.detalhe(`${dataBr(d)} (${diaSem(d)}) · ${SUBN[sub]}`, el => {
    el.innerHTML = `<dl><dt>Tipo de dia</dt><dd>${esc(L.tipo || "—")}</dd><dt>PLD médio (DESSEM)</dt><dd>${n(L.med, 1)}</dd><dt>DECOMP vigente</dt><dd>${n(L.dec, 1)}</dd><dt>Desvio</dt><dd>${sv(L.med - L.dec, 1)}</dd>
      <dt>Piso do ano</dt><dd>${n(L.piso, 2)}</dd><dt>Horas do vale no piso</dt><dd>${L.hpiso} de 8</dd><dt>PLD horário mín. · máx.</dt><dd>${n(L.min, 1)} · ${n(L.max, 1)}</dd>
      ${rv ? `<dt>Revisão</dt><dd>RV${rv.rv} · ${dataBr(sm).slice(0, 5)}–${dataBr(somaDias(sm, 6)).slice(0, 5)}</dd>` : ""}
      ${b ? `<dt>Vale · ponta · demais</dt><dd>${sn(b.vale, 1)} · ${sn(b.ponta, 1)} · ${sn(b.demais, 1)}</dd>` : ""}</dl>
      ${hp ? `<div class="rolagem"><table><thead><tr><th>Hora</th><th class="n">PLD</th><th class="n">− DECOMP</th><th>Hora</th><th class="n">PLD</th><th class="n">− DECOMP</th></tr></thead><tbody>${HORAS.slice(0, 12).map(h => { const c = (hh) => { const v = hp.pld[hh]; return `<th>${hh2(hh)}${VALE_H.includes(hh) ? " v" : PONTA_H.includes(hh) ? " p" : ""}</th><td class="n">${n(v, 1)}</td><td class="n">${v == null ? "—" : sn(v - L.dec, 1)}</td>`; }; return `<tr>${c(h)}${c(h + 12)}</tr>`; }).join("")}</tbody></table></div>` : ""}
      <p class="leg">${calculado(d) ? "PLD calculado do CMO do deck pela regra da CCEE (publicação oficial pendente). " : ""}v = vale (08h–15h), p = ponta (18h–21h). Desvio contra o DECOMP vigente na semana operativa (sábado a sexta).</p>`;
  });
}

async function abaHoje(area, ctx) {
  await ler(K_HOJE); area.classList.add("risk");
  const sub = subPreco(), u = ultimoDia(sub), mp = mesParcial(sub);
  const sm = inicioSemana(u.data), rv = rvDe(sm), semDias = (D.dias_nivel[sub] || []).filter(r => inicioSemana(r[0]) === sm).map(linhaNivel);
  const semMed = semDias.reduce((a, r) => a + r.med, 0) / semDias.length, d = u.med - u.dec;
  area.innerHTML = `<section class="cab"><p class="rotulo">PLD diário · Hoje e mês · ${SUBN[sub]} · dados até ${dataBr(ref().ultimo_dia)}</p>
      <h1>${dataBr(u.data)} (${diaSem(u.data)}): PLD médio de R$ ${n(u.med, 1)} no ${SUBN[sub]}, ${seta(d)}${n(Math.abs(d), 1)} ${d >= 0 ? "acima" : "abaixo"} do DECOMP de ${n(u.dec, 1)}</h1>
      <p class="lead">Em ${rotLongo(mp.mes)}${mp.parcial ? ` até ${dataBr(ref().ultimo_dia)} (${mp.dias} dias)` : ""}, o PLD médio foi ${n(mp.dessem, 1)} contra o DECOMP de ${n(mp.decomp, 1)}: desvio de <b class="num">${sn(mp.delta, 1)}</b> R$/MWh, dos quais vale ${sn(mp.vale, 1)}, ponta ${sn(mp.ponta, 1)} e demais horas ${sn(mp.demais, 1)}.${calculado(u.data) ? " O último dia ainda não tem PLD publicado: é calculado do deck pela regra da CCEE." : ""}</p>${metaLinha()}</section>
    <div class="barra-f">${filtroSub(true)}${notaSIN()}</div>
    <div class="tiles">${tile(`Último dia · ${dataBr(u.data)}`, `<span class="num">${n(u.med, 1)}</span>`, `DECOMP ${n(u.dec, 1)} · ${sv(d, 1)} · ${u.hpiso} h do vale no piso`, () => detalheDia(sub, u.data))}
      ${tile(`Mês até agora · ${rot(mp.mes)}${mp.parcial ? "*" : ""}`, `<span class="num">${sv(mp.delta, 1)}</span>`, `PLD ${n(mp.dessem, 1)} contra DECOMP ${n(mp.decomp, 1)}`, () => detBlocos(`Desvio de ${rotLongo(mp.mes)} · ${SUBN[sub]}`, mp))}
      ${tile("De onde vem o desvio do mês", `<span class="num peq">${sn(mp.ponta, 1)} ponta</span>`, `vale ${sn(mp.vale, 1)} · demais ${sn(mp.demais, 1)}`, () => detBlocos(`Desvio de ${rotLongo(mp.mes)} · ${SUBN[sub]}`, mp))}
      ${tile(`Revisão vigente${rv ? " · RV" + rv.rv : ""}`, `<span class="num peq">DECOMP ${n(semDias[0] ? semDias.at(-1).dec : null, 1)}</span>`, `DESSEM médio ${n(semMed, 1)} em ${semDias.length} ${semDias.length === 1 ? "dia" : "dias"} da semana de ${dataBr(sm).slice(0, 5)}`, null)}</div>
    <section class="secao">${sec("1", "O PLD de cada dia contra o DECOMP vigente")}
      <div class="barra-f">${filtro("Período", niv("pern", [["rev", `Revisão atual${rv ? " (RV" + rv.rv + ")" : ""}`], ["mes", `Mês corrente (${rot(ultMes())})`], ["3m", "Últimos 3 meses"], ["ano", `No ano (${ultMes().slice(0, 4)})`], ["todo", "Todo o histórico"]], UI.perN, "Período do nível"))}</div>
      <div class="graf"><div class="legenda"><span><i class="l" style="border-color:var(--accent)"></i>DESSEM (PLD médio do dia)</span><span><i class="l" style="border-color:var(--ink-3)"></i>DECOMP vigente (degraus)</span><span><i class="t" style="border-color:var(--ink-3)"></i>Piso do PLD</span></div>
        <svg id="rk-nivel" viewBox="0 0 1040 320" role="img" aria-label="PLD médio diário do DESSEM e DECOMP vigente"></svg>
        <div class="ttl"><span>PLD horário do DESSEM, alinhado aos dias de cima</span></div>
        <svg id="rk-nivel-h" viewBox="0 0 1040 230" role="img" aria-label="PLD horário alinhado ao gráfico diário"></svg></div>
      <p class="leg" id="rk-leg-nivel"></p></section>
    <section class="secao">${sec("2", "De onde vem o desvio sobre o DECOMP: vale, ponta e demais horas", "rk-blocos")}
      <p class="sub">O coração da função: o desvio de cada mês e de cada dia separado nas horas do vale (08h–15h, onde o PLD vai ao piso), da ponta (18h–21h, onde aparecem os preços altos) e nas demais horas.</p>
      ${legBlocos()}
      <div class="lado meio"><div class="graf"><div class="ttl"><b>Histórico mensal</b>${niv("hist", [["ano", `No ano (${ultMes().slice(0, 4)})`], ["12m", "12 meses"], ["todo", "Todo"]], UI.hist, "Período do histórico")}</div>
          <svg id="rk-mes" viewBox="0 0 700 260" role="img" aria-label="Desvio mensal por bloco de horas"></svg></div>
        <div class="graf"><div class="ttl"><b id="rk-tt-dias"></b></div><div id="rk-mesdias" style="margin-bottom:6px"></div>
          <svg id="rk-dias" viewBox="0 0 350 260" role="img" aria-label="Desvio diário por bloco de horas"></svg></div></div>
      <p class="leg">DESSEM − DECOMP vigente, R$/MWh; contribuição de cada bloco à média do mês (à esquerda) ou do dia (à direita), escalas próprias. O mês em curso aparece claro e tracejado (*): média do realizado até o último deck. Mês civil; DECOMP = média das semanas vigentes ponderada pelos dias. Sem fev–mar/2023 (decks ausentes). Clique numa barra para o detalhe.</p>
      <details class="rec" id="rk-det-c"><summary>Por tipo de dia: contribuição e horas abaixo ou acima do DECOMP</summary>
        <div class="barra-f" style="margin-bottom:10px">${filtro("Período", niv("perc", [["corrente", `Mês corrente (${rot(ultMes())})`], ["ultimo", "Último mês fechado"], ["3m", "3 meses"], ["12m", "12 meses"], ...Object.keys(D.contribuicao.SE).filter(k => k.startsWith("a")).map(k => [k, k.slice(1)])], UI.perC, "Período da contribuição"))}</div>
        <div class="g2"><div class="graf"><div class="ttl"><b id="rk-tt-c">Contribuição ao desvio médio, R$/MWh</b><span id="rk-tot-c"></span></div><svg id="rk-contrib" viewBox="0 0 520 330" role="img" aria-label="Contribuição ao desvio por faixa e tipo de dia"></svg></div>
          <div class="graf"><div class="ttl"><b>Horas por dia abaixo e acima do DECOMP</b></div><svg id="rk-cont" viewBox="0 0 520 330" role="img" aria-label="Horas por dia abaixo e acima do DECOMP"></svg></div></div>
        <div class="legenda" style="margin-top:8px">${TIPOS.map(([, nm, cor]) => `<span><i style="background:${cor}"></i>${nm}</span>`).join("")}<span>À direita: barra cheia = horas abaixo do DECOMP, parte escura = no piso; barra vazada = horas acima do DECOMP</span></div>
        <p class="leg">Contribuição = desvio médio da célula × peso das suas horas no período; a soma das células dá o desvio médio do período. Feriado = dia de semana sem patamar pesado no deck.</p></details></section>
    ${avisoPe}`;
  const pinta = () => { nivel(); mensal(); contrib(); Hub.prepara(area); };
  pinta();
  area.addEventListener("click", e => {
    const b = e.target.closest("[data-nv]"); if (!b) return;
    const g = b.dataset.nv, v = b.dataset.v;
    if (g === "sub") { UI.sub = v; ls.set(CH_SUB, v); Hub.atualizarBloco("risk"); return ctx.remontar(); }
    if (g === "pern") { UI.perN = v; marcaNiv(area, g, v); nivel(); }
    else if (g === "hist") { UI.hist = v; marcaNiv(area, g, v); mensal(); }
    else if (g === "mesd") { UI.mesDias = v; mensal(); }
    else if (g === "perc") { UI.perC = v; marcaNiv(area, g, v); contrib(); }
    Hub.prepara(area);
  });
}

function nivel() {
  const svg = document.getElementById("rk-nivel"); if (!svg) return;
  const sub = subPreco(); let rs = (D.dias_nivel[sub] || []).map(linhaNivel);
  const ult = rs.length ? rs.at(-1).data : ref().ultimo_dia, P = UI.perN;
  if (P === "rev") { const sa = inicioSemana(ult); rs = rs.filter(r => inicioSemana(r.data) === sa); }
  else if (P === "mes") rs = rs.filter(r => r.data.startsWith(ult.slice(0, 7)));
  else if (P === "ano") rs = rs.filter(r => r.data.startsWith(ult.slice(0, 4)));
  else if (P === "3m") { const d = new Date(ult + "T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() - 3); const c = d.toISOString().slice(0, 10); rs = rs.filter(r => r.data > c); }
  const xs = rs.map(r => r.data), u = rs.at(-1) || {};
  const grupos = [];
  rs.forEach((r, i) => { const ini = inicioSemana(r.data); let g = grupos.at(-1); if (!g || g.ini !== ini) { g = { ini, i0: i, i1: i, dias: [] }; grupos.push(g); } g.i1 = i; g.dias.push(r); });
  grupos.forEach(g => { const rv = rvDe(g.ini); g.rv = rv ? rv.rv : null; g.pmo = rv ? rv.pmo : null; g.fim = somaDias(g.ini, 6);
    g.decomp = g.dias.reduce((a, r) => a + r.dec, 0) / g.dias.length; g.dessem = g.dias.reduce((a, r) => a + r.med, 0) / g.dias.length; g.emCurso = g.fim > ult; g.nome = g.rv == null ? "RV ?" : `RV${g.rv}`; });
  const porDia = new Map(); grupos.forEach(g => g.dias.forEach(r => porDia.set(r.data, g)));
  const modo = P === "mes" || P === "rev" ? "completo" : P === "3m" ? "compacto" : "nenhum", longo = xs.length > 400, passoX = Math.max(1, Math.ceil(xs.length / 12));
  const rotX = (d, i) => (longo ? (d.slice(5, 10) === "01-01" || i === 0 ? { t: d.slice(0, 4), forte: true } : null)
    : modo === "nenhum" ? (i % passoX === 0 ? dataBr(d).slice(0, 5) : null) : modo === "compacto" ? (d.endsWith("-01") || i === 0 ? { t: rot(d.slice(0, 7)), forte: true } : null) : d.slice(8, 10));
  const descr = g => `${g.nome} · ${dataBr(g.ini).slice(0, 5)}–${dataBr(g.fim).slice(0, 5)}${g.emCurso ? ` · em curso (${g.dias.length} ${g.dias.length === 1 ? "dia" : "dias"})` : ""}`;
  const h = modo === "nenhum" ? 270 : 320;
  linhas(svg, { w: 1040, h, mt: modo === "nenhum" ? 10 : 58, mr: 96, xs, y0: 0, centro: true, rotX, rotFim: true,
    antes: ({ x, m, w, h }) => {
      if (modo === "nenhum") return;
      const meio = xs.length > 1 ? (x(xs[1]) - x(xs[0])) / 2 : 20; const niveis = [-1e9, -1e9];
      grupos.forEach((g, k) => {
        const xa = Math.max(m.l, x(xs[g.i0]) - meio), xb = Math.min(w - m.r, x(xs[g.i1]) + meio);
        if (k % 2 === 0) S(svg, "rect", { x: xa, y: m.t, width: xb - xa, height: h - m.t - m.b, fill: "var(--vazio)", opacity: 0.55 });
        S(svg, "line", { x1: xa, x2: xa, y1: 4, y2: h - m.b, stroke: "var(--ink-3)", opacity: 0.7 });
        const l1 = modo === "completo" ? descr(g) : g.nome + ((k === 0 || grupos[k - 1].pmo !== g.pmo) && g.pmo ? " " + MES[+g.pmo.slice(5, 7) - 1] : "");
        const l2 = modo === "completo" ? `DECOMP ${n(g.decomp, 0)} · DESSEM ${n(g.dessem, 0)}` : `${n(g.decomp, 0)}·${n(g.dessem, 0)}`;
        const larg = Math.max(l1.length, l2.length) * (modo === "completo" ? 6.3 : 5.9);
        let xt = xa + 3, anc = null; if (xt + larg > w - m.r) { xt = w - m.r; anc = "end"; }
        const ini = anc ? xt - larg : xt, nv = ini > niveis[0] + 6 ? 0 : 1; niveis[nv] = anc ? xt : xt + larg;
        S(svg, "text", { x: xt, y: 12 + nv * 24, class: "forte", "text-anchor": anc }, l1); S(svg, "text", { x: xt, y: 23 + nv * 24, "text-anchor": anc }, l2);
      });
    },
    series: [{ cor: "var(--ink-3)", larg: 1, tracejado: true, pts: rs.map(r => [r.data, r.piso]) },
      { cor: "var(--ink-3)", larg: longo ? 1.2 : 2, pts: rs.map(r => [r.data, r.dec]), degrau: !longo },
      { cor: "var(--ink-3)", larg: 0, pts: rs.length ? [[u.data, u.dec]] : [], rotFim: "DECOMP " + n(u.dec) },
      { cor: "var(--accent)", larg: longo ? 1.2 : 2, pts: rs.map(r => [r.data, r.med]), rotFim: "DESSEM " + n(u.med) }],
    dica: d => { const r = rs.find(x => x.data === d), g = porDia.get(d);
      return `<b>${dataBr(d)} ${diaSem(d)}</b>${r.tipo ? " · " + r.tipo : ""}<br>DESSEM ${n(r.med, 1)} · DECOMP ${n(r.dec, 1)}<br>desvio ${sn(r.med - r.dec, 1)} · ${r.hpiso} h do vale no piso` + (g ? `<br><b>${descr(g)}</b><br>média da revisão: DECOMP ${n(g.decomp, 1)} · DESSEM ${n(g.dessem, 1)}` : "") + (calculado(d) ? "<br><i>PLD calculado do deck</i>" : ""); },
    clique: d => detalheDia(sub, d) });
  nivelHora(rs, grupos, modo, rotX, descr, porDia, sub);
  document.getElementById("rk-leg-nivel").textContent = `R$/MWh. Em cima, a média das 24 horas de cada dia e o DECOMP (PLD semanal da revisão vigente, com limites); embaixo, o PLD hora a hora no mesmo eixo de dias (no ano e no histórico, faixa do mínimo ao máximo horário de cada dia e a média). ` +
    (modo === "completo" ? "Rótulo de cada revisão: datas de sábado a sexta, DECOMP e DESSEM médio dos dias mostrados; faixas alternadas = uma revisão." : modo === "compacto" ? "Rótulo de cada revisão: RV (e o mês do PMO quando muda) e DECOMP · DESSEM médios; detalhes na dica." : "Revisão de cada dia na dica.") + " Clique num dia para o detalhe hora a hora.";
}
function nivelHora(rs, grupos, modo, rotX, descr, porDia, sub) {
  const svg = document.getElementById("rk-nivel-h"); svg.replaceChildren();
  const w = 1040, h = 230, m = { l: 42, r: 96, t: 10, b: 24 }, N = rs.length;
  if (!N) { S(svg, "text", { x: w / 2, y: h / 2, "text-anchor": "middle" }, "sem dados no período"); return; }
  const curto = modo !== "nenhum", dw = (w - m.l - m.r) / N, xd = i => m.l + i * dw, xc = i => xd(i) + dw / 2, xh = (i, hh) => xd(i) + (hh + 0.5) * dw / 24;
  const horas = new Map(); Object.values(D.dias_perfil[sub] || {}).flat().forEach(d => horas.set(d.data, d.pld));
  let vals = []; if (curto) rs.forEach(r => { const v = horas.get(r.data); if (v) vals.push(...v); }); else rs.forEach(r => vals.push(r.min, r.max));
  vals = vals.filter(v => v != null);
  const ax = eixo(0, Math.max(100, ...vals)), y = v => m.t + (h - m.t - m.b) * (1 - (v - ax.a) / (ax.b - ax.a));
  if (curto) grupos.forEach((g, k) => { const xa = xd(g.i0), xb = xd(g.i1 + 1); if (k % 2 === 0) S(svg, "rect", { x: xa, y: m.t, width: xb - xa, height: h - m.t - m.b, fill: "var(--vazio)", opacity: 0.55 }); S(svg, "line", { x1: xa, x2: xa, y1: m.t, y2: h - m.b, stroke: "var(--ink-3)", opacity: 0.7 }); });
  ax.t.forEach(t => { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), stroke: t === 0 ? "var(--ink-3)" : "var(--rule)" }); S(svg, "text", { x: m.l - 6, y: y(t) + 3, "text-anchor": "end" }, n(t)); });
  S(svg, "path", { d: rs.map((r, i) => `${i ? "L" : "M"}${xd(i)},${y(r.piso)}L${xd(i + 1)},${y(r.piso)}`).join(""), fill: "none", stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
  let fim = null;
  if (curto) { let d = "", pen = false;
    rs.forEach((r, i) => { const v = horas.get(r.data); if (!v) { pen = false; return; } v.forEach((z, hh) => { if (z == null) { pen = false; return; } d += `${pen ? "L" : "M"}${xh(i, hh).toFixed(1)},${y(z).toFixed(1)}`; pen = true; fim = z; }); });
    S(svg, "path", { d, fill: "none", stroke: "var(--accent)", "stroke-width": N > 40 ? 0.9 : 1.3, "stroke-linejoin": "round" });
  } else {
    S(svg, "path", { d: rs.map((r, i) => `${i ? "L" : "M"}${xc(i)},${y(r.max)}`).join("") + [...rs].reverse().map((r, k) => `L${xc(N - 1 - k)},${y(r.min)}`).join("") + "Z", fill: "color-mix(in srgb, var(--accent) 22%, transparent)" });
    S(svg, "path", { d: rs.map((r, i) => `${i ? "L" : "M"}${xc(i)},${y(r.med)}`).join(""), fill: "none", stroke: "var(--accent)", "stroke-width": 1.2 });
    fim = rs[N - 1].med;
  }
  if (fim != null) S(svg, "text", { x: w - m.r + 6, y: y(fim) + 3, class: "forte", style: "fill:var(--accent)" }, (curto ? "última hora " : "DESSEM ") + n(fim));
  rs.forEach((r, i) => { const lab = rotX(r.data, i); if (lab) S(svg, "text", { x: xc(i), y: h - 6, "text-anchor": "middle", class: lab.forte ? "forte" : null }, lab.t ?? lab); });
  rs.forEach((r, i) => {
    const a = S(svg, "rect", { x: xd(i), y: m.t, width: dw, height: h - m.t - m.b, class: "hit" }), g = porDia.get(r.data);
    const horaDe = e => { const b = svg.getBoundingClientRect(); const px = (e.clientX - b.left) / b.width * w; return Math.max(0, Math.min(23, Math.floor((px - xd(i)) / dw * 24))); };
    Hub.dicaEm(a, e => {
      if (!curto) return `<b>${dataBr(r.data)} ${diaSem(r.data)}</b><br>PLD horário: mínimo ${n(r.min, 1)} · média ${n(r.med, 1)} · máximo ${n(r.max, 1)}`;
      const hh = horaDe(e), v = (horas.get(r.data) || [])[hh];
      return `<b>${dataBr(r.data)} ${diaSem(r.data)} · ${hh2(hh)}</b>${VALE_H.includes(hh) ? " · vale" : PONTA_H.includes(hh) ? " · ponta" : ""}<br>PLD ${v == null ? "—" : "R$ " + n(v, 1)}${v != null && v <= r.piso + 0.005 ? " (piso)" : ""}` + (g ? `<br>${descr(g)}` : "");
    });
    setK(a, () => detalheDia(sub, r.data));
  });
}
function mensal() {
  const svg = document.getElementById("rk-mes"); if (!svg) return;
  const sub = subPreco(), um = ultMes();
  let dm = D.desvio_mensal.filter(r => r.sub === sub).sort((a, b) => (a.mes < b.mes ? -1 : 1));
  if (UI.hist === "ano") dm = dm.filter(r => r.mes.startsWith(um.slice(0, 4))); if (UI.hist === "12m") dm = dm.slice(-12);
  const curto = UI.hist !== "todo";
  empilhado(svg, dm.map(r => ({ ...r, extra: `<br>DECOMP ${n(r.decomp, 1)} · DESSEM ${n(r.dessem, 1)}` + (r.parcial ? `<br>mês em curso: ${r.dias} dias, até ${dataBr(ref().ultimo_dia)}` : "") })), 700, 260,
    r => (curto ? { t: rot(r.mes) + (r.parcial ? "*" : ""), forte: r.mes.endsWith("-01") } : r.mes.endsWith("-01") ? { t: r.mes.slice(0, 4), forte: true } : null), r => rotLongo(r.mes) + (r.parcial ? " (parcial)" : ""),
    r => { UI.mesDias = r.mes; mensal(); detBlocos(`Desvio de ${rotLongo(r.mes)} · ${SUBN[sub]}`, r, `<dt>Dias</dt><dd>${r.dias}</dd>`); });
  const todos = D.dias_blocos[sub] || [], meses = [...new Set(todos.map(r => r.data.slice(0, 7)))].sort();
  if (!meses.includes(UI.mesDias)) UI.mesDias = meses.at(-1) || um;
  document.getElementById("rk-mesdias").innerHTML = niv("mesd", meses.map(m => [m, rot(m)]), UI.mesDias, "Mês do gráfico por dia");
  const dd = todos.filter(r => r.data.startsWith(UI.mesDias)).sort((a, b) => (a.data < b.data ? -1 : 1));
  document.getElementById("rk-tt-dias").textContent = `${MESL[+UI.mesDias.slice(5, 7) - 1]} de ${UI.mesDias.slice(0, 4)}, por dia` + (UI.mesDias === um ? ` · até ${dataBr(ref().ultimo_dia)}` : "");
  empilhado(document.getElementById("rk-dias"), dd.map(r => ({ ...r, extra: `<br>DECOMP ${n(r.decomp, 1)} · DESSEM ${n(r.dessem, 1)}` })), 350, 260,
    (r, i) => (i % Math.max(1, Math.ceil(dd.length / 8)) === 0 ? { t: r.data.slice(8, 10) } : null), r => `${dataBr(r.data)} · ${diaSem(r.data)}`, r => detalheDia(sub, r.data));
}
function contrib() {
  const g1 = document.getElementById("rk-contrib"); if (!g1) return;
  const sub = subPreco(), C = D.contribuicao[sub][UI.perC], ms = C.meses;
  const per = ms.length ? (ms.length === 1 ? rotLongo(ms[0]) : `${rot(ms[0])} a ${rot(ms.at(-1))}`) : "—";
  document.getElementById("rk-tt-c").textContent = `Contribuição ao desvio médio · ${SUBN[sub]} · ${per}`;
  document.getElementById("rk-tot-c").textContent = `total ${sn(C.total, 1)}`;
  const L = C.linhas.map(r => ({ ...r, nomeT: (TIPOS.find(t => t[0] === r.tipo) || [])[1], cor: corT(r.tipo), f: r.faixa.replace(/(\d+)–(\d+)h/, (_, a, b) => `${hh2(+a)}–${hh2(+b)}`) }));
  g1.replaceChildren(); const w = 520, h = 330, m = { l: 200, r: 46, t: 6, b: 18 }, rh = (h - m.t - m.b) / L.length;
  const ax = eixo(Math.min(0, ...L.map(r => r.contrib)), Math.max(0, ...L.map(r => r.contrib)), 4), xC = v => m.l + (w - m.l - m.r) * (v - ax.a) / (ax.b - ax.a);
  ax.t.forEach(t => { S(g1, "line", { x1: xC(t), x2: xC(t), y1: m.t, y2: h - m.b, stroke: t === 0 ? "var(--ink-3)" : "var(--rule)" }); S(g1, "text", { x: xC(t), y: h - 4, "text-anchor": "middle" }, n(t)); });
  const nf = 3;
  L.forEach((r, i) => { const yy = m.t + i * rh;
    if (i % nf === 0) S(g1, "text", { x: 0, y: yy + rh * 0.7, class: "forte" }, r.nomeT.replace("Domingo/feriado", "Dom./feriado"));
    S(g1, "text", { x: m.l - 6, y: yy + rh * 0.7, "text-anchor": "end" }, r.f);
    S(g1, "rect", { x: Math.min(xC(0), xC(r.contrib)), y: yy + rh * 0.18, width: Math.max(0.5, Math.abs(xC(r.contrib) - xC(0))), height: rh * 0.64, fill: r.cor, rx: 2 });
    S(g1, "text", { x: r.contrib >= 0 ? xC(r.contrib) + 4 : xC(r.contrib) - 4, y: yy + rh * 0.7, "text-anchor": r.contrib >= 0 ? "start" : "end", class: "forte" }, sn(r.contrib, 1));
    Hub.dicaEm(S(g1, "rect", { x: 0, y: yy, width: w, height: rh, class: "hit" }), `<b>${r.nomeT} · ${r.f}</b><br>contribuição ${sn(r.contrib, 1)} R$/MWh<br>desvio médio da célula ${sn(r.medio, 1)} R$/MWh<br>${n(r.dias)} dias`); });
  const g2 = document.getElementById("rk-cont"); g2.replaceChildren();
  const m2 = { l: 200, r: 30, t: 6, b: 18 }, maxH = 12, xH = v => m2.l + (w - m2.l - m2.r) * v / maxH;
  for (let t = 0; t <= maxH; t += 2) { S(g2, "line", { x1: xH(t), x2: xH(t), y1: m2.t, y2: h - m2.b, stroke: "var(--rule)" }); S(g2, "text", { x: xH(t), y: h - 4, "text-anchor": "middle" }, t + " h"); }
  L.forEach((r, i) => { const yy = m2.t + i * rh;
    if (i % nf === 0) S(g2, "text", { x: 0, y: yy + rh * 0.7, class: "forte" }, r.nomeT.replace("Domingo/feriado", "Dom./feriado"));
    S(g2, "text", { x: m2.l - 6, y: yy + rh * 0.7, "text-anchor": "end" }, r.f);
    S(g2, "rect", { x: xH(0), y: yy + rh * 0.12, width: xH(r.nh) - xH(0), height: rh * 0.76, fill: "var(--vazio)", rx: 2 });
    S(g2, "rect", { x: xH(0), y: yy + rh * 0.12, width: xH(r.abaixo) - xH(0), height: rh * 0.36, fill: `color-mix(in srgb, ${r.cor} 45%, transparent)`, rx: 2 });
    S(g2, "rect", { x: xH(0), y: yy + rh * 0.12, width: xH(r.piso) - xH(0), height: rh * 0.36, fill: r.cor, rx: 2 });
    S(g2, "rect", { x: xH(0), y: yy + rh * 0.52, width: xH(r.acima) - xH(0), height: rh * 0.36, fill: "none", stroke: r.cor, "stroke-width": 1.2, rx: 2 });
    Hub.dicaEm(S(g2, "rect", { x: 0, y: yy, width: w, height: rh, class: "hit" }), `<b>${r.nomeT} · ${r.f}</b> (${r.nh} h por dia)<br>abaixo do DECOMP: ${n(r.abaixo, 1)} h/dia<br>no piso: ${n(r.piso, 1)} h/dia<br>acima do DECOMP: ${n(r.acima, 1)} h/dia`); });
}

/* =====================================================================================================================
   ABAS 2–4 (preenchidas abaixo)
   ===================================================================================================================== */
/* =====================================================================================================================
   ABA 2 · SIMULADOR (simulador.html): mês, DECOMP digitável, premissas por tipo de dia, sensibilidade, resumo para a mesa
   ===================================================================================================================== */
const curtoT = { "útil": "útil", "sábado": "sáb.", "domingo/feriado": "dom." };
const LINHAS_PREM = [
  { k: "horas_piso", rot: "Vale no piso", un: "h/dia, de 8", dica: "Horas do vale (08h–15h) no piso por dia: média dos dias da janela, por tipo de dia.", casas: 1, de: v => v, para: v => Math.min(Math.max(v, 0), NV), g: "vpiso" },
  { k: "frac_fora", rot: "Outras horas", un: "% do espaço DECOMP − piso · todos os dias", unico: true, dica: "Desconto das horas fora do piso e da ponta sobre o DECOMP, em % do espaço DECOMP − piso, um número só para os três tipos de dia. Padrão: média dos 12 meses encerrados com DECOMP acima do piso (D087).", casas: 1, de: v => v * 100, para: v => v / 100, g: "fora" },
  { k: "ponta", rot: "Preço da ponta", un: "R$/MWh, 18h–21h", dica: "Preço médio da ponta = DECOMP digitado + prêmio da janela (preço − DECOMP dos mesmos dias). Digite um preço para fixá-lo.", casas: 0, preco: true, g: "ponta" },
];
const GRUPOS = [["vpiso", "Vale no piso"], ["fora", "Outras horas"], ["ponta", "Ponta"]];
let SIMV = null;   // referências da aba montada

async function abaSimulador(area) {
  await ler(K_SIM); area.classList.add("risk"); simIniciar();
  const cal = SIM.cal, JANS = D.premissas_janelas;
  area.innerHTML = `<section class="cab"><p class="rotulo">PLD diário · Simulador do PLD médio do mês · SE/CO · rodada de ${dataBr(D.estado.rodada)} ${D.estado.rodada.slice(11, 16)}</p>
      <h1 id="rk-s-h1"></h1><p class="lead" id="rk-s-ver"></p>${metaLinha()}</section>
    <section class="secao">${sec("1", "Escolha o mês e o DECOMP médio que a mesa espera")}
      <div class="bloco"><div class="sim-ent">
        <div class="campo"><span>Mês (antecedência pela RV0)</span>${niv("smes", cal.map((c, i) => [i, `${rot(c.mes)} · ${ante(c.h)}`]), SIM.mesI, "Mês simulado")}</div>
        <div class="campo"><label for="rk-dec">DECOMP médio · R$/MWh</label><span class="lin"><input id="rk-dec" class="rk-in" inputmode="decimal" autocomplete="off" value="${n(SIM.dec, 0)}"><button type="button" class="btn" id="rk-vig">vigente (${n(ref().decomp_vigente, 2)})</button></span></div>
        <div class="campo"><span id="rk-jan-rot">Janela das premissas</span>${niv("jan", Object.keys(JANS).filter(x => /^\d+$/.test(x)).map(x => [x, `${x} dias${+x === D.janela_padrao ? " (padrão)" : ""}`]), SIM.jan, "Janela das premissas")}</div>
        <button type="button" class="btn" id="rk-padrao">↺ Premissas padrão</button></div>
        <p class="leg" id="rk-s-leg"></p></div></section>
    <section class="secao">${sec("2", "As premissas por tipo de dia e o que elas dão no mês")}
      <div class="lado meio"><div class="pilha-s">
          <div class="rolagem"><table class="prem" id="rk-prem"></table></div>
          <div class="bloco"><div class="sens"><b>Sensibilidade da ponta</b><label for="rk-sens">preço da ponta do dia útil no cenário, R$/MWh</label><input id="rk-sens" class="rk-in" inputmode="decimal" autocomplete="off"><span class="sm" id="rk-sens-x" style="display:inline"></span></div>
            <div class="sens"><span>% dos dias úteis com essa ponta</span><span class="regua" id="rk-regua"></span></div>
            <p class="leg" id="rk-sens-leg"></p></div>
          <details class="rec" id="rk-dias-d"><summary>Ver os dias do mês (e baixar em CSV)</summary>
            <div class="barra-f" style="margin-bottom:8px"><span id="rk-dias-txt" class="leg"></span><button type="button" class="btn" id="rk-csv">Baixar CSV</button></div>
            <div class="rolagem rola-alta"><table class="tab" id="rk-dias-t"></table></div><p class="leg" id="rk-dias-leg" style="margin-top:8px"></p></details>
          <p class="leg">Campos com borda azul = editados. Clique num item do resumo para ver como é calculado. A conta é a do app (<code>simulador_conta.js</code>, com teste de paridade contra o Python): vale no piso, outras horas e ponta por tipo de dia, ponderados pelo calendário; nenhuma hora abaixo do piso.</p></div>
        <aside class="bloco resumo" id="rk-resumo" aria-live="polite"></aside></div></section>
    <section class="secao">${sec("3", "De onde vêm as premissas: as últimas semanas", "rk-hp")}
      <div class="barra-f">${filtro("Período dos gráficos", niv("hp", [["6m", "6 meses"], ["12m", "12 meses"], ["todo", "Desde jan/2025"]], UI.hpPer, "Período"))}</div>
      <div class="graf"><div class="ttl"><b id="rk-tt-pj">Preço da ponta: médias móveis</b>${niv("pjt", TIPOS.map(([t, nm]) => [t, nm]), UI.pjT, "Tipo de dia da ponta")}</div>
        <div class="chips-p" id="rk-chips"></div>
        <svg id="rk-pj" viewBox="0 0 1040 230" role="img" aria-label="Preço médio da ponta em janelas móveis"></svg>
        <div class="ttl"><span id="rk-tt-trp"></span><span>traço = DECOMP</span></div>
        <svg id="rk-tr-ponta" viewBox="0 0 1040 110" role="img" aria-label="Preço da ponta em cada dia"></svg>
        <p class="leg" id="rk-leg-pj"></p></div>
      <div class="legenda">${TIPOS.map(([, nm, cor]) => `<span><i class="l" style="border-color:${cor}"></i>${nm}</span>`).join("")}<span><i class="t" style="border-color:var(--ink-2)"></i>Média de 12 meses (padrão do desconto)</span></div>
      <div class="g2"><div class="graf"><div class="ttl"><b>Horas do vale no piso</b><span>de 8</span></div><svg id="rk-hp-piso" viewBox="0 0 520 210" role="img" aria-label="Horas do vale no piso, janela móvel"></svg>
          <div class="ttl"><span class="rk-tt-tr"></span></div><svg id="rk-tr-piso" viewBox="0 0 520 96" role="img" aria-label="Horas do vale no piso em cada dia da janela"></svg></div>
        <div class="graf"><div class="ttl"><b>Desconto das outras horas</b><span>% do espaço</span></div><p class="ref12" id="rk-ref12"></p><svg id="rk-hp-fora" viewBox="0 0 520 210" role="img" aria-label="Desconto das outras horas, janela móvel"></svg>
          <div class="ttl"><span class="rk-tt-tr"></span></div><svg id="rk-tr-fora" viewBox="0 0 520 96" role="img" aria-label="Desconto das outras horas em cada dia da janela"></svg></div></div>
      <p class="leg" id="rk-leg-hp"></p>
      <details class="rec"><summary>Premissas mês a mês: o que aconteceu</summary><div class="rolagem rola-alta"><table class="tab" id="rk-hm"></table></div><p class="leg" id="rk-leg-hm" style="margin-top:8px"></p></details></section>
    <section class="secao">${sec("4", "Preço da ponta por mês e a dispersão das horas")}
      <div class="graf"><div class="ttl"><b>Preço médio da ponta (18h–21h) por mês</b>${niv("pmt", TIPOS.map(([t, nm]) => [t, nm]), UI.pmT, "Tipo de dia")}</div>
        <div class="legenda"><span><i class="l" style="border-color:var(--accent)"></i>Média do mês</span><span><i style="background:color-mix(in srgb, var(--accent) 22%, transparent)"></i>Menor a maior dia</span><span><i class="t" style="border-color:var(--ink-3)"></i>DECOMP médio</span><span>clique num mês para a dispersão</span></div>
        <svg id="rk-pm" viewBox="0 0 1040 230" role="img" aria-label="Preço médio mensal da ponta"></svg>
        <div class="ttl"><b id="rk-tt-disp">Dispersão das horas de ponta</b><span>bolha = faixa de preço; tamanho = número de horas</span></div>
        <svg id="rk-disp" viewBox="0 0 1040 170" role="img" aria-label="Dispersão das horas de ponta"></svg><p class="leg" id="rk-leg-pm"></p></div></section>
    ${avisoPe}`;
  SIMV = { area };
  montarPrem();
  const dec = area.querySelector("#rk-dec");
  dec.addEventListener("input", () => { const v = parseNum(dec.value); if (v != null && v >= 0) { SIM.dec = v; atualizarSim(); } });
  dec.addEventListener("blur", () => { dec.value = n(SIM.dec, SIM.dec % 1 ? 2 : 0); });
  area.querySelector("#rk-vig").addEventListener("click", () => { SIM.dec = Math.round(ref().decomp_vigente); dec.value = n(SIM.dec, 0); atualizarSim(); });
  area.querySelector("#rk-padrao").addEventListener("click", () => { SIM.jan = String(D.janela_padrao); marcaNiv(area, "jan", SIM.jan); voltarPadrao(); });
  const sens = area.querySelector("#rk-sens");
  sens.addEventListener("input", () => { const v = parseNum(sens.value); if (v != null) { SIM.fix["útil"].sens = Math.max(v, 0); atualizarSim(); } });
  sens.addEventListener("blur", () => { sens.value = n(simPrecoEf("útil", "sens", SIM.dec, cal[SIM.mesI].piso), 0); });
  area.querySelector("#rk-csv").addEventListener("click", baixarCsv);
  area.addEventListener("click", e => {
    const q = e.target.closest("[data-q]"); if (q) { SIM.pct = +q.dataset.q; atualizarSim(); return; }
    const ch = e.target.closest("button[data-premio]"); if (ch) { SIM.prem[UI.pjT].premio_ponta = +ch.dataset.premio; SIM.fix[UI.pjT].ponta = null; atualizarSim(); return; }
    const b = e.target.closest("[data-nv]"); if (!b) return;
    const g = b.dataset.nv, v = b.dataset.v;
    if (g === "smes") { SIM.mesI = +v; marcaNiv(area, g, v); UI.hF = cal[SIM.mesI].h; atualizarSim(); }
    else if (g === "jan") { SIM.jan = v; marcaNiv(area, g, v); SIM.prem = simCopiaJan(); TIPOS_SIM.forEach(([t]) => { SIM.fix[t].ponta = null; }); atualizarSim(); desenharTraj(); }
    else if (g === "hp") { UI.hpPer = v; marcaNiv(area, g, v); desenharHP(); desenharPJ(); }
    else if (g === "pjt") { UI.pjT = v; marcaNiv(area, g, v); desenharPJ(); }
    else if (g === "pmt") { UI.pmT = v; marcaNiv(area, g, v); desenharPM(); }
    Hub.prepara(area);
  });
  atualizarSim(); desenharHP(); desenharPJ(); desenharTraj(); desenharPM();
}
function voltarPadrao() { SIM.prem = simCopiaJan(); SIM.fix = simFixVazio(); SIM.pct = D.sensibilidade.pct; atualizarSim(); desenharTraj(); }
function montarPrem() {
  const t = document.getElementById("rk-prem"); if (!t) return;
  t.innerHTML = `<colgroup><col class="c0"><col><col><col><col style="width:12%"><col style="width:9%"></colgroup><thead><tr><th>Premissa</th>${TIPOS_SIM.map(([tp, , nm]) => `<th class="n" data-th="${tp}">${nm}</th>`).join("")}<th class="n col-m">No mês<span class="sm">R$/MWh</span></th><th class="n col-m">Peso</th></tr></thead><tbody>
    ${LINHAS_PREM.map(L => `<tr><th><span title="${esc(L.dica)}">${L.rot}</span><span class="sm" style="text-align:left">${L.un}</span></th>${L.unico
      ? `<td class="c3" colspan="3"><input data-pk="${L.k}|útil" inputmode="decimal" aria-label="${L.rot}, todos os dias"><span class="sm" style="text-align:center" data-x="${L.k}|útil"></span></td>`
      : TIPOS_SIM.map(([tp]) => `<td class="n"><input data-pk="${L.k}|${tp}" inputmode="decimal" aria-label="${L.rot}, ${tp}"><span class="sm" data-x="${L.k}|${tp}"></span></td>`).join("")}
      <td class="n col-m" data-m="${L.g}"></td><td class="n col-m" data-p="${L.g}"></td></tr>`).join("")}
    <tr class="tot"><th>Desvio do mês</th>${TIPOS_SIM.map(([tp]) => `<td class="n" data-dt="${tp}"></td>`).join("")}<td class="n col-m" data-m="tot"></td><td class="n col-m">100%</td></tr></tbody>`;
  t.querySelectorAll("input[data-pk]").forEach(inp => {
    const [k, tp] = inp.dataset.pk.split("|"), L = LINHAS_PREM.find(x => x.k === k);
    inp.addEventListener("input", () => { const v = parseNum(inp.value); if (v == null) return;
      if (L.preco) SIM.fix[tp].ponta = Math.max(v, 0); else if (L.unico) TIPOS_SIM.forEach(([u]) => { SIM.prem[u][k] = L.para(v); }); else SIM.prem[tp][k] = L.para(v);
      atualizarSim(); });
    inp.addEventListener("blur", () => { inp.value = valorPrem(L, tp); });
  });
}
const valorPrem = (L, tp) => L.preco ? n(simPrecoEf(tp, "ponta", SIM.dec, SIM.cal[SIM.mesI].piso), 0) : n(L.de(SIM.prem[tp][L.k]), L.casas);

function atualizarSim() {
  const area = SIMV && SIMV.area; if (!area || !document.body.contains(area)) return;
  const cal = SIM.cal, c = cal[SIM.mesI], DEC = SIM.dec, j = D.premissas_janelas[SIM.jan], editado = simEditou();
  const r = simPrever(c, DEC), cen = simPrever(c, DEC, "sens"), mix = q => Math.max((1 - q) * r.tot + q * cen.tot, c.piso), sens = mix(SIM.pct / 100);
  const pu = simPrecoEf("útil", "sens", DEC, c.piso), an = ante(c.h);
  // título e veredito (app.js atualizar)
  const R = simResumo(c, DEC);
  document.getElementById("rk-s-h1").innerHTML = `${rotLongo(c.mes)} com DECOMP de R$ ${n(DEC, DEC % 1 ? 2 : 0)}: PLD previsto de R$ ${n(R.pld_previsto, 1)}, ${R.direcao === "neutro" ? `neutro (${sn(R.desvio, 1)})` : `${DIR[R.direcao].toLowerCase()} de ${seta(R.desvio)}${n(Math.abs(R.desvio), 1)}`} sobre o DECOMP`;
  document.getElementById("rk-s-ver").innerHTML = (r.acerto === null
    ? `O modelo indica <strong>${DIR[r.dir].toLowerCase()}</strong> de ${sn(r.delta, 1)} R$/MWh, sem histórico de acerto para essa direção com ${an} de antecedência.`
    : `O modelo indica <strong>${DIR[r.dir].toLowerCase()} de ${sn(r.delta, 1)} R$/MWh</strong>; no backtest, essa direção se confirmou em ${pct(r.acerto)} ${r.meses === 1 ? "do único mês" : `dos ${r.meses} meses`} em que foi prevista com ${an} de antecedência.`) +
    ` Faixa 10–90% pelo erro do backtest: ${n(r.lo)} a ${n(r.hi)}.` + (SIM.pct > 0 ? ` Com a ponta do dia útil em R$ ${n(pu)} em ${n(SIM.pct)}% dos dias úteis, ${n(sens, 1)}.` : "");
  document.getElementById("rk-jan-rot").textContent = `Janela das premissas · ${dataBr(j.inicio).slice(0, 5)} a ${dataBr(j.fim).slice(0, 5)}`;
  document.getElementById("rk-s-leg").innerHTML = `${rotLongo(c.mes)}: ${pct(c.parte_util)} dias úteis, ${pct(c.parte_sabado)} sábados, ${pct(c.parte_domingo)} domingos e feriados; piso R$ ${n(c.piso, 2)}${c.piso_estimado ? " (piso do ano ainda não publicado: usado o último)" : ""}. Premissas de ${SIM.jan} dias, ${dataBr(j.inicio)} a ${dataBr(j.fim)}${editado ? " (editadas)" : ""}. ` +
    (c.rv0_publicada ? `A RV0 do mês saiu em ${dataBr(c.rv0)}: confiança medida como previsão de 1 mês.` : `RV0 do mês ainda não publicada (prevista para ~${dataBr(c.rv0)}): confiança medida como previsão de ${an}, o lado conservador; passa a ${ante(c.h - 1)} quando a RV0 ${c.h === 2 ? "do mês" : "anterior"} sair.`) +
    (SIM.mesI === 0 && c.rv0_publicada ? " O mês já está em curso: parte dele já foi realizada e não entra na conta." : "");
  // tabela de premissas: valores, edição, efeitos e pesos (D090)
  const t = document.getElementById("rk-prem"), q = s => t.querySelector(s);
  TIPOS_SIM.forEach(([tp, col, nm]) => { q(`[data-th="${tp}"]`).innerHTML = `${nm.replace("Domingo/feriado", "Dom./feriado")}<span class="sm">${pct(c[col])} do mês · ${n(j[tp].dias)} dias na janela</span>`; });
  LINHAS_PREM.forEach(L => (L.unico ? [["útil"]] : TIPOS_SIM).forEach(([tp]) => {
    const inp = q(`input[data-pk="${L.k}|${tp}"]`), x = q(`[data-x="${L.k}|${tp}"]`);
    if (document.activeElement !== inp) inp.value = valorPrem(L, tp);
    if (L.preco) {
      const outro = Math.abs(SIM.prem[tp].premio_ponta - simPadrao(tp, "premio_ponta")) > 0.05, pr = simPremioEf(tp, "ponta", DEC);
      inp.classList.toggle("ed", SIM.fix[tp].ponta != null || outro);
      const jt = j[tp]; inp.title = `Na janela: média ${n(jt.ponta_media)} · menor dia ${n(jt.ponta_min_dia)} · maior dia ${n(jt.ponta_max_dia)} · hora mais cara ${n(jt.ponta_max_hora)}`;
      x.textContent = (SIM.fix[tp].ponta != null ? `fixado · prêmio ${sn(pr, 0)}` : `${n(DEC)} ${pr < 0 ? "−" : "+"} ${n(Math.abs(pr), 0)}${outro ? " (gráfico)" : ""}`) + (r.porTipo[tp] ? ` · efeito ${sn(r.porTipo[tp].s * r.porTipo[tp].ponta, 1)}` : "");
    } else if (L.unico) {
      inp.classList.toggle("ed", Math.abs(simPadrao("útil", L.k) - SIM.prem["útil"][L.k]) > 1e-6);
      const esp = Math.max(DEC - c.piso, 0), v = SIM.prem["útil"].frac_fora * esp, jt = j.todos, rt = D.ref_fora_tipo;
      const jan = jt.espaco_fora != null && jt.espaco_fora < 20 ? `janela ${SIM.jan}d no piso: ${sn(jt.desvio_fora, 0)} R$/h` : `janela ${SIM.jan}d ${sn(jt.frac_fora * 100, 0)}%`;
      x.textContent = `${esp > 0 ? `${sn(v, 1)} R$/h sobre o DECOMP` : "DECOMP no piso: sem efeito"} · ${jan} · 12 meses por tipo: útil ${sn(rt["útil"].valor * 100, 0)}%, sáb. ${sn(rt["sábado"].valor * 100, 0)}%, dom. ${sn(rt["domingo/feriado"].valor * 100, 0)}% · efeito ${TIPOS_SIM.filter(([u]) => r.porTipo[u]).map(([u]) => `${curtoT[u]} ${sn(r.porTipo[u].s * r.porTipo[u].fora, 1)}`).join(", ")}`;
    } else {
      inp.classList.toggle("ed", Math.abs(simPadrao(tp, L.k) - SIM.prem[tp][L.k]) > 1e-6);
      x.textContent = r.porTipo[tp] ? `efeito ${sn(r.porTipo[tp].s * r.porTipo[tp].vpiso, 1)}` : "—";
    }
  }));
  const absTot = GRUPOS.reduce((a, [g]) => a + Math.abs(r[g]), 0) || 1;
  GRUPOS.forEach(([g]) => { q(`[data-m="${g}"]`).innerHTML = `<b>${sn(r[g], 1)}</b>`; q(`[data-p="${g}"]`).textContent = pct(Math.abs(r[g]) / absTot); });
  TIPOS_SIM.forEach(([tp]) => { const d = r.porTipo[tp]; q(`[data-dt="${tp}"]`).textContent = d ? sn(d.s * (d.vpiso + d.fora + d.ponta), 1) : "—"; });
  q('[data-m="tot"]').innerHTML = `<b>${sn(r.delta, 1)}</b>`;
  // sensibilidade (D062, D073)
  const si = document.getElementById("rk-sens"); if (document.activeElement !== si) si.value = n(pu, 0);
  si.classList.toggle("ed", SIM.fix["útil"].sens != null);
  const prS = simPremioEf("útil", "sens", DEC);
  document.getElementById("rk-sens-x").textContent = SIM.fix["útil"].sens == null && D.sensibilidade.preco != null ? `p90 das horas de ponta de ${rot(D.sensibilidade.mes)}` : `fixado · prêmio ${sn(prS, 0)}`;
  document.getElementById("rk-regua").innerHTML = [5, 25, 50, 75, 100].map(p => `<button type="button" data-q="${p}" aria-pressed="${p === SIM.pct}"><b>${p}%</b>${n(mix(p / 100), 1)}</button>`).join("");
  const dias = D.ponta_dias["útil"] || [], kk = dias.filter(v => v >= pu).length;
  const legSens = `PLD do mês por % dos dias úteis com a ponta em R$ ${n(pu)}. Nos últimos 12 meses, a ponta ficou em R$ ${n(pu)} ou mais em ${pct(dias.length ? kk / dias.length : null)} dos dias úteis (${kk} de ${dias.length}).`;
  document.getElementById("rk-sens-leg").textContent = legSens + " Conta: (1 − p) × previsto + p × cenário com a ponta no preço escolhido; sábados, domingos e feriados não mudam.";
  resumoMesa(R, c, an, legSens, pu);
  diasDoMes(r, c, sens, pu);
  chipsPJ(); tabelaHM();
  Hub.alertas();
}

// resumo para a mesa (D091): CONTA.resumo, cada item com o método no inspetor
function resumoMesa(R, c, an, legSens, pu) {
  const el = document.getElementById("rk-resumo"), H = R.direcao_hist, h = c.h, nomeDir = DIR[R.direcao].toLowerCase(), E = R.erro_medio, A = R.alertas;
  const inicioBt = rot((D.backtest.filter(x => x.h === h).map(x => x.mes).sort()[0]) || "2024-07"), [lo, hi] = R.faixa_10_90, sens = R.sensibilidade.pld;
  const pesos = GRUPOS.map(([k, nm]) => [nm.toLowerCase(), R.de_onde_vem[k].valor, R.de_onde_vem[k].peso]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const p12 = R.premio_ponta.media_12m, p12t = TIPOS_SIM.map(([t]) => sn(p12[t], 0)).join(" / "), pjt = TIPOS_SIM.map(([t]) => sn(SIM.prem[t].premio_ponta, 0)).join(" / ");
  const itens = [
    { l: "Direção", v: H.pouco_historico ? `${DIR[R.direcao]} · pouco histórico` : `${DIR[R.direcao]} · acertou ${pct(H.acertos_desde_mar25 / H.previsoes_desde_mar25)}`,
      c: H.pouco_historico ? (H.previsoes_desde_jul24 ? `Previu ${nomeDir} ${H.previsoes_desde_jul24}× com ${an}; acertou ${H.acertos_desde_jul24}.` : `O modelo nunca previu ${nomeDir} com ${an}.`) + ` ${DIR[R.direcao]} ocorreu em ${H.meses_com_a_direcao.length} de ${H.meses_total} meses desde ${inicioBt}.` : `Previu ${nomeDir} ${H.previsoes_desde_mar25}× com ${an}; veio ${nomeDir} em ${H.acertos_desde_mar25}.`,
      d: (H.pouco_historico ? `Pouco histórico = menos de 5 previsões da mesma direção desde mar/2025, poucas para medir a confiança. ${H.meses_com_a_direcao.length ? `Meses com ${nomeDir}: ${H.meses_com_a_direcao.map(rot).join(", ")}. ` : ""}Contagem desde ${inicioBt}, com ${an} de antecedência.` : `Previsões de ${nomeDir} com ${an} desde mar/2025 (regime atual).`) + " Backtest fora da amostra com o DECOMP realizado; direção pela zona neutra de ±5 R$/MWh sobre o DECOMP." },
    { l: "Faixa provável 10–90%", v: `${n(lo)} a ${n(hi)}`, c: `Erro médio com ${an}: R$ ${n(E.antecedencia, 1)}.`,
      d: `Do 10º ao 90º percentil dos erros (previsto − oficial) dos meses já encerrados com ${an} de antecedência, somados ao previsto${lo <= c.piso + 0.5 ? `; o limite de baixo é o piso (${n(c.piso, 2)})` : ""}. Erro médio = média do erro absoluto desde mar/2025${h > 1 && E.um_mes != null ? ` (com 1 mês de antecedência: R$ ${n(E.um_mes, 0)})` : ""}.` },
    { l: "De onde vem", leve: true, v: pesos.map(([nm, v, p]) => `${nm} ${sn(v, 1)} (${pct(p)})`).join(" · "), c: `Com o prêmio da ponta de 12 meses: ${n(R.pld_ponta_na_media_12m, 1)}.`,
      d: `Contribuição de cada grupo de horas ao desvio do mês (R$/MWh), já ponderada pelo calendário. Comparação: mesma conta trocando só o prêmio da ponta de cada tipo de dia pela média dos 12 meses encerrados (útil / sáb. / dom.: ${p12t} em vez de ${pjt}) dá ${n(R.pld_ponta_na_media_12m, 1)}.` },
    { l: "Estresse de ponta", leve: true, v: SIM.pct > 0 ? `ponta útil a R$ ${n(pu)} em ${n(SIM.pct)}% dos dias → ${n(sens, 1)} (${sn(sens - R.pld_previsto, 1)})` : "escolha o % na régua", c: "",
      d: (SIM.fix["útil"].sens == null && D.sensibilidade.preco != null ? `R$ ${n(pu)} = p90 das horas de ponta (18h–21h) dos dias úteis do mês corrente. ` : "") + legSens + " Conta: (1 − p) × previsto + p × cenário com a ponta no preço escolhido." },
    { l: "Quando muda", v: c.rv0_publicada ? `RV0 publicada em ${dataBr(c.rv0).slice(0, 5)}` : `RV0 ~${dataBr(c.rv0).slice(0, 5)}`,
      c: c.rv0_publicada ? `Erro médio de 1 mês: R$ ${n(E.um_mes, 0)}.` : `Erro médio R$ ${n(E.antecedencia, 0)} → R$ ${n(E.apos_rv0, 0)} após a RV0.`,
      d: (c.rv0_publicada ? "" : `Até a RV0 de ${rot(c.mes)} sair, vale a precisão de ${an}; depois, a de ${ante(h - 1)}. `) + "Antecedência contada pela RV0: 1 mês se a RV0 do mês já saiu; senão, 1 + as RV0 ainda não publicadas até a do mês (D057). Data da RV0 futura estimada como a sexta antes do sábado que abre a semana operativa do dia 1º." },
  ];
  const al = [], hp = A.historico_no_piso, esp = SIM.dec - c.piso;
  if (A.decomp_perto_do_piso) al.push(`DECOMP ${esp < 5 ? "no piso" : "perto do piso"}: só há espaço para prêmio; o desconto das outras horas não atua.` + (hp ? ` Nos ${hp.meses} meses no piso desde 2021: média ${sn(hp.media, 1)}, máx. ${sn(hp.max, 1)} (${rot(hp.mes_max)})${hp.previsao_acima_de_todos ? `; ${sn(R.desvio, 1)} fica acima de todos` : ""}.` : ""));
  if (A.ponta_afastada_da_media_12m) { const pju = R.premio_ponta.janela["útil"], p12u = p12["útil"]; al.push(`Prêmio da ponta útil na janela (${sn(pju, 0)}) ${pju > p12u ? "bem acima" : "bem abaixo"} da média de 12 meses (${sn(p12u, 0)}): o resultado depende disso.`); }
  if (A.premissas_editadas) al.push("Premissas editadas: o histórico e a faixa valem para as premissas padrão.");
  const cls = R.direcao === "prêmio" ? "premio" : R.direcao;
  el.innerHTML = `<span class="rk">Resumo para a mesa · ${rot(c.mes)} · ${an}</span>
    <div class="rn"><b>${n(R.pld_previsto, 1)}</b><span>R$/MWh previsto · DECOMP ${n(SIM.dec, SIM.dec % 1 ? 2 : 0)}</span></div>
    <div class="rd ${cls}">${R.direcao === "neutro" ? `Neutro: ${sn(R.desvio, 1)} R$/MWh sobre o DECOMP` : `${DIR[R.direcao]} de ${seta(R.desvio)}${n(Math.abs(R.desvio), 1)} R$/MWh`}</div>
    <dl>${itens.map(it => `<div ${Hub.k({ t: it.l, l: [], n: it.d })} tabindex="0" role="button"><dt>${it.l}</dt><dd class="${it.leve ? "leve" : ""}">${it.v}</dd>${it.c ? `<dd class="rc">${it.c}</dd>` : ""}</div>`).join("")}</dl>
    ${al.length ? `<ul>${al.map(a => `<li>${a}</li>`).join("")}</ul>` : ""}`;
}
// dias do mês (D095) e CSV
let DIAS_CSV = null;
function diasDoMes(r, c, sensMes, pu) {
  const L = SIM.CONTA.diasMes(c, SIM.dec, SIM.prem, simPremios("ponta", SIM.dec), simPremios("sens", SIM.dec), SIM.pct), N = L.length || 1;
  const pldMes = Math.max(L.reduce((a, x) => a + x.pld_dia, 0) / N, c.piso), confere = Math.abs(pldMes - r.pld) < 0.05, P = SIM.pct;
  document.getElementById("rk-dias-t").innerHTML = `<thead><tr><th>Data</th><th>Tipo</th><th class="n">Vale no piso<span class="sm">h/dia</span></th><th class="n">Outras<span class="sm">R$</span></th><th class="n">Ponta<span class="sm">R$</span></th><th class="n">PLD do dia<span class="sm">R$/MWh</span></th><th class="n">Estresse ${n(P)}%<span class="sm">ponta ${n(pu)}</span></th></tr></thead><tbody>` +
    L.map(x => `<tr class="${x._cod === "u" ? "" : "fds"}"><th>${dataBr(x.data).slice(0, 5)} ${x.dia}</th><td>${x.tipo}</td><td class="n">${n(x.horas_piso, 1)}</td><td class="n">${n(x.outras_horas, 1)}</td><td class="n">${n(x.ponta, 1)}</td><td class="n"><b>${n(x.pld_dia, 1)}</b></td><td class="n">${n(x.pld_dia_esperado_com_pct, 1)}</td></tr>`).join("") +
    `<tr class="dest"><th colspan="5">Média dos ${L.length} dias${confere ? " = PLD previsto ✓" : ""}</th><td class="n"><b>${n(pldMes, 1)}</b></td><td class="n">${n(Math.max(L.reduce((a, x) => a + x.pld_dia_esperado_com_pct, 0) / N, c.piso), 1)}</td></tr></tbody>`;
  const nU = L.filter(x => x._cod === "u").length, nS = L.filter(x => x._cod === "s").length;
  document.getElementById("rk-dias-txt").innerHTML = `${nU} úteis, ${nS} sábados, ${L.length - nU - nS} domingos e feriados · média dos dias <b>${n(pldMes, 1)}</b>${confere ? " = PLD previsto ✓" : ""}`;
  document.getElementById("rk-dias-leg").textContent = `No modelo, todos os dias do mesmo tipo têm o mesmo preço: a tabela mostra como o PLD do mês se forma pelo calendário, não uma previsão de cada dia. PLD do dia = [horas do vale no piso × piso + (20 − horas no piso) × outras horas + 4 × ponta] / 24. A última coluna é o PLD esperado de cada dia útil com a ponta em R$ ${n(pu)} em ${n(P)}% dos dias úteis.`;
  DIAS_CSV = { c, L, pldMes, sensMes, pu };
}
function baixarCsv() {
  if (!DIAS_CSV) return;
  const { c, L, pldMes, sensMes, pu } = DIAS_CSV, j = D.premissas_janelas[SIM.jan], f = (v, k = 2) => (v == null || !isFinite(v) ? "" : v.toFixed(k).replace(".", ","));
  const meta = [["Simulação do PLD médio do mês (SE/CO)", ""], ["Mês", c.mes], ["DECOMP médio digitado (R$/MWh)", f(SIM.dec)], ["Piso (R$/MWh)", f(c.piso)],
    ["Premissas", `janela de ${SIM.jan} dias (${dataBr(j.inicio)} a ${dataBr(j.fim)})${simEditou() ? ", editadas" : ""}`], ["Desconto das outras horas (% do espaço)", f(SIM.prem["útil"].frac_fora * 100, 1)], ["PLD previsto do mês (R$/MWh)", f(pldMes)],
    ["Sensibilidade", `ponta útil a R$ ${f(pu, 0)} em ${SIM.pct}% dos dias úteis: ${f(sensMes)} R$/MWh`]];
  const cab = ["Data", "Dia", "Tipo", "Vale no piso (h/dia)", "Outras horas (R$/MWh)", "Ponta 18h-21h (R$/MWh)", "PLD do dia (R$/MWh)", `PLD do dia com a ponta útil a R$ ${f(pu, 0)} o dia todo (R$/MWh)`, `PLD esperado do dia com a ponta útil a R$ ${f(pu, 0)} em ${SIM.pct}% dos dias úteis (R$/MWh)`];
  const lin = L.map(x => [`${x.data.slice(8, 10)}/${x.data.slice(5, 7)}/${x.data.slice(0, 4)}`, x.dia, x.tipo, f(x.horas_piso, 1), f(x.outras_horas), f(x.ponta), f(x.pld_dia), x._cod === "u" ? f(x.pld_dia_ponta_estressada) : "", f(x.pld_dia_esperado_com_pct)]);
  const csv = "﻿" + [...meta.map(m => m.join(";")), "", cab.join(";"), ...lin.map(l => l.join(";")), ["Média", "", "", "", "", "", f(pldMes), "", f(sensMes)].join(";")].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `simulacao_pld_${c.mes}_decomp${Math.round(SIM.dec)}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
// histórico das premissas (janela móvel padrão)
const rotXd = (d, i) => (d.endsWith("-01") && (d.slice(5, 7) === "01" || i === 0) ? { t: rot(d.slice(0, 7)), forte: true } : d.endsWith("-01") && (UI.hpPer === "6m" || +d.slice(5, 7) % 3 === 1) ? MES[+d.slice(5, 7) - 1] : null);
function desenharHP() {
  const HP = D.premissas_hist, iC = Object.fromEntries(HP.colunas.map((c, i) => [c, i])), todas = HP.tipos["útil"].map(r => r[0]);
  const ini = UI.hpPer === "todo" ? "2025-01-01" : (() => { const d = new Date(todas.at(-1) + "T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() - (UI.hpPer === "6m" ? 6 : 12)); return d.toISOString().slice(0, 10); })();
  const xs = todas.filter(d => d >= ini), porT = Object.fromEntries([...TIPOS.map(([t]) => t), "todos"].map(t => [t, new Map((HP.tipos[t] || []).map(r => [r[0], r]))]));
  const fmtH = v => n(v, 1);
  linhas(document.getElementById("rk-hp-piso"), { w: 520, h: 210, ml: 40, mr: 44, xs, y0: 0, y1: 8, nt: 4, fmtY: fmtH, rotX: rotXd, rotFim: true,
    series: TIPOS.map(([t, nm, cor]) => { const pts = xs.map(d => { const r = porT[t].get(d); return [d, r ? r[iC.horas_piso] : null]; }), u = [...pts].reverse().find(p => p[1] != null); return { cor, larg: t === "útil" ? 1.8 : 1.1, pts, rotFim: u ? fmtH(u[1]) : null }; }),
    dica: d => `<b>${dataBr(d)}</b> · ${HP.janela} dias antes<br>` + TIPOS.map(([t, nm]) => { const r = porT[t].get(d); return r ? `${nm}: ${fmtH(r[iC.horas_piso])} h · espaço ${n(r[iC.espaco])}` : ""; }).join("<br>") });
  const fmtF = v => sn(v * 100, 0) + "%", val = d => { const r = porT.todos.get(d); return r ? r[iC.frac_fora] : null; };
  const baixo = d => { const r = porT.todos.get(d); return r != null && (r[iC.espaco] < 20 || (r[iC.frac_dias_piso] ?? 0) >= 0.25); };
  const u = [...xs].reverse().find(d => val(d) != null);
  linhas(document.getElementById("rk-hp-fora"), { w: 520, h: 210, ml: 40, mr: 52, xs, y0: -0.5, y1: 0.2, nt: 4, fmtY: fmtF, rotX: rotXd, rotFim: true,
    series: [{ cor: "var(--ink-2)", larg: 1.2, tracejado: true, pts: xs.map(d => [d, D.ref_fora.todos.valor]), rotFim: "12m" },
      { cor: TIPOS[0][2], larg: 1.4, tracejado: true, opac: 0.35, pts: xs.map((d, i) => [d, baixo(d) || (i > 0 && baixo(xs[i - 1])) || (i + 1 < xs.length && baixo(xs[i + 1])) ? Math.min(val(d), 0.5) : null]), rotFim: u && baixo(u) ? "no piso" : null },
      { cor: TIPOS[0][2], larg: 1.8, pts: xs.map(d => [d, baixo(d) ? null : val(d)]), rotFim: u && !baixo(u) ? fmtF(val(u)) : null }],
    dica: d => { const r = porT.todos.get(d); if (!r) return `<b>${dataBr(d)}</b>`; const cab = `<b>${dataBr(d)}</b> · ${HP.janela} dias antes · espaço ${n(r[iC.espaco])}<br>`;
      if (baixo(d)) return cab + `${Math.round((r[iC.frac_dias_piso] ?? 0) * HP.janela)} de ${HP.janela} dias com DECOMP no piso: ${fmtF(r[iC.frac_fora])} não é comparável` + (r[iC.espaco] < 20 ? `<br>desvio de ${sn(r[iC.frac_fora] * 20, 1)} R$/h sobre o DECOMP` : "");
      return cab + `todos os dias: ${fmtF(r[iC.frac_fora])}<br>` + TIPOS.map(([t, nm]) => { const x = porT[t].get(d); return x ? `${nm}: ${fmtF(x[iC.frac_fora])}` : ""; }).join(" · "); } });
  const rt = D.ref_fora_tipo;
  document.getElementById("rk-ref12").innerHTML = `<b>Padrão do simulador = ${sn(D.ref_fora.todos.valor * 100, 1)}%</b>, média de 12 meses (${rot(D.ref_fora.todos.de)}–${rot(D.ref_fora.todos.ate)}, meses com DECOMP acima do piso), um número para todos os dias. Por tipo, só para leitura: ${TIPOS.map(([t, , cor]) => `<span style="color:${cor}">${curtoT[t]} ${sn(rt[t].valor * 100, 0)}%</span>`).join(" · ")}`;
  document.getElementById("rk-leg-hp").textContent = `Linhas: média dos ${HP.janela} dias anteriores a cada data, por tipo de dia (o último ponto é hoje); embaixo, cada dia da janela. As horas no piso são premissa do simulador; o desconto das outras horas aparece numa curva só (trecho tracejado claro = janela com DECOMP no piso, espaço médio abaixo de R$ 20 ou ao menos um quarto dos dias no piso, em que o % não é comparável) e é só informativo: o simulador usa a média de 12 meses (tracejado), que acertou mais no backtest.`;
}
// preço da ponta: médias móveis de 7/14/30/60 dias e referência de 12 meses (D064, D065); etiqueta usa o prêmio
const JN = [["7", "7 dias", "var(--rk-dom)", 1.2], ["14", "14 dias · premissa", "var(--accent)", 2.4], ["30", "30 dias", "var(--rk-sab)", 1.4], ["60", "60 dias", "var(--ink-2)", 1.4]];
function chipsPJ() {
  const box = document.getElementById("rk-chips"); if (!box) return;
  const T = UI.pjT, PJ = D.ponta_janelas[T], ult = k => PJ[k].at(-1), c = SIM.cal[SIM.mesI], livre = SIM.fix[T].ponta == null, pr = SIM.prem[T].premio_ponta;
  box.innerHTML = JN.map(([k, nm, cor]) => { const p = ult(k + "p");
    return `<button type="button" style="--c:${cor}" data-premio="${p}" aria-pressed="${livre && Math.abs(pr - p) < 0.05}" title="Média R$ ${n(ult(k))} com DECOMP médio ${n(ult(k + "d"))}; usar este prêmio no simulador"><small>${nm}</small>R$ ${n(ult(k))}<small>prêmio ${sn(p)} → ${n(Math.max(SIM.dec + p, c.piso))}</small></button>`; }).join("");
}
function desenharPJ() {
  const T = UI.pjT, PJ = D.ponta_janelas[T], R = PJ.ref12, ult = k => PJ[k].at(-1), nomeT = TIPOS.find(x => x[0] === T)[1];
  const N = PJ.datas.length, ini = UI.hpPer === "todo" ? 0 : Math.max(0, N - (UI.hpPer === "6m" ? 183 : 365)), xs = PJ.datas.slice(ini), serie = k => xs.map((d, i) => [d, PJ[k][ini + i]]);
  document.getElementById("rk-tt-pj").textContent = `Preço da ponta (${nomeT.toLowerCase()}): médias móveis de 7, 14, 30 e 60 dias`;
  linhas(document.getElementById("rk-pj"), { w: 1040, h: 230, ml: 46, mr: 86, xs, y0: 0, nt: 5, rotX: rotXd, rotFim: true,
    series: [{ cor: "var(--ink-3)", larg: 1.2, tracejado: true, pts: serie("14d"), rotFim: "DEC " + n(ult("14d")) }, { cor: "var(--ink-2)", larg: 1.6, tracejado: true, pts: xs.map(d => [d, R.valor]), rotFim: "12m " + n(R.valor) },
      ...JN.map(([k, nm, cor, larg]) => ({ cor, larg, pts: serie(k), rotFim: `${k}d ${n(ult(k))}` }))],
    dica: d => { const i = PJ.datas.indexOf(d); return `<b>${dataBr(d)}</b> · ${nomeT.toLowerCase()}, dias anteriores<br>` + JN.map(([k, nm]) => `${nm}: R$ ${n(PJ[k][i])} (prêmio ${sn(PJ[k + "p"][i])} sobre DECOMP ${n(PJ[k + "d"][i])})`).join("<br>"); } });
  document.getElementById("rk-leg-pj").textContent = `${nomeT}: preço médio das horas de 18h a 21h, R$/MWh; cada ponto usa só os dias anteriores à data. O simulador usa o prêmio sobre o DECOMP (preço − DECOMP médio dos mesmos dias) e soma ao DECOMP digitado: a média de 14 dias é R$ ${n(ult("14"))} com DECOMP médio ${n(ult("14d"))}, prêmio de ${sn(ult("14p"))}. Tracejado escuro: média dos 12 meses encerrados (${rot(R.de)} a ${rot(R.ate)}), com DECOMP médio de R$ ${n(R.decomp)}. Clique numa etiqueta para usar aquele prêmio no simulador.`;
  chipsPJ();
}
// os dias da janela (trajetória compacta, D075)
function desenharTraj() {
  const TR = D.trajetoria, iT = Object.fromEntries(TR.colunas.map((c, i) => [c, i])), j = D.premissas_janelas[SIM.jan], dias = TR.dias.filter(r => r[0] >= j.inicio && r[0] <= j.fim);
  const jan_ = `${dias.length} dias da janela (${dataBr(j.inicio).slice(0, 5)} a ${dataBr(j.fim).slice(0, 5)}), cor = tipo de dia`;
  document.getElementById("rk-tt-trp").textContent = `Preço da ponta em cada dia, últimos ${Math.min(60, TR.dias.length)} dias · em destaque, os ${jan_}`;
  document.querySelectorAll(".rk-tt-tr").forEach(e => { e.textContent = `Cada um dos ${jan_}`; });
  const mini = (id, col, fmt, y0, y1, barras, ref2, estendido) => {
    const svg = document.getElementById(id); svg.replaceChildren();
    const naJan = r => r[0] >= j.inicio && r[0] <= j.fim, ds = estendido ? TR.dias.slice(-60) : dias;
    const w = +svg.getAttribute("viewBox").split(" ")[2], h = +svg.getAttribute("viewBox").split(" ")[3], m = { l: 34, r: 6, t: estendido ? 18 : 8, b: 16 }, N = ds.length; if (!N) return;
    const fr = col === "frac_fora", vals = ds.filter(r => !fr || r[iT.espaco] >= 20).flatMap(r => [r[iT[col]], ref2 ? r[iT[ref2]] : null]).filter(v => v != null);
    const ax = eixo(Math.min(y0 ?? Infinity, ...vals), Math.max(y1 ?? -Infinity, ...vals), 2), bw = (w - m.l - m.r) / N, x = i => m.l + (i + 0.5) * bw, y = v => m.t + (h - m.t - m.b) * (1 - (v - ax.a) / (ax.b - ax.a));
    ax.t.forEach(t => { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), stroke: t === 0 ? "var(--ink-3)" : "var(--rule)" }); S(svg, "text", { x: m.l - 4, y: y(t) + 3, "text-anchor": "end" }, fmt(t)); });
    const base = y(Math.max(ax.a, Math.min(0, ax.b)));
    if (estendido) { const i0 = ds.findIndex(naJan); if (i0 > 0) { const xs_ = x(i0) - bw / 2; S(svg, "line", { x1: xs_, x2: xs_, y1: m.t - 12, y2: h - m.b, stroke: "var(--accent)", "stroke-width": 1.2, "stroke-dasharray": "3 3" }); S(svg, "text", { x: xs_ + 4, y: m.t - 4, class: "forte", style: "fill:var(--accent)" }, `janela de ${dias.length} dias →`); } }
    ds.forEach((r, i) => {
      const v0 = r[iT[col]], cor = corT(r[1]), piso = fr && r[iT.espaco] < 20, v = piso && v0 != null ? Math.max(Math.min(v0, ax.b), ax.a) : v0;
      if (v != null) {
        if (barras) S(svg, "rect", { x: x(i) - Math.min(bw * 0.35, 7), y: Math.min(y(v), base), width: Math.min(bw * 0.7, 14), height: Math.max(1, Math.abs(y(v) - base)), fill: cor, rx: 1.5, opacity: estendido && !naJan(r) ? 0.4 : 1 });
        else S(svg, "circle", { cx: x(i), cy: y(v), r: N > 45 ? 2 : 3.2, fill: piso ? "none" : cor, stroke: cor, "stroke-width": 1.2, opacity: piso ? 0.5 : 1 });
      }
      if (i === 0 || i === N - 1) S(svg, "text", { x: x(i), y: h - 4, "text-anchor": i === 0 ? "start" : "end" }, dataBr(r[0]).slice(0, 5));
      Hub.dicaEm(S(svg, "rect", { x: x(i) - bw / 2, y: m.t, width: bw, height: h - m.t - m.b, class: "hit" }), `<b>${dataBr(r[0])} ${diaSem(r[0])}</b> · ${r[1] || "—"}<br>vale no piso ${n(r[iT.horas_piso], 0)} de 8 h · outras horas ${r[iT.espaco] < 20 ? `${sn(r[iT.frac_fora] * 20, 1)} R$/h sobre o DECOMP (no piso)` : `${sn(r[iT.frac_fora] * 100, 0)}% do espaço`}<br>ponta média R$ ${n(r[iT.ponta_media], 0)} (prêmio ${sn(r[iT.premio_ponta], 0)}) · hora mais cara ${n(r[iT.ponta_max_hora], 0)}<br>DECOMP ${n(r[iT.decomp], 1)} · espaço ${n(r[iT.espaco], 1)}`);
    });
    if (ref2) S(svg, "path", { d: ds.map((r, i) => `${i ? "L" : "M"}${x(i) - bw / 2},${y(r[iT[ref2]])}L${x(i) + bw / 2},${y(r[iT[ref2]])}`).join(""), fill: "none", stroke: "var(--ink)", "stroke-width": 1.4, "stroke-dasharray": "3 2" });
  };
  mini("rk-tr-piso", "horas_piso", v => n(v), 0, 8, true);
  mini("rk-tr-fora", "frac_fora", v => sn(v * 100) + "%", -1, 0, false);
  mini("rk-tr-ponta", "ponta_media", v => n(v), 0, null, true, "decomp", true);
}
// premissas mês a mês (tabela, D071): o simulador agora, a média de 12 meses e cada mês
function tabelaHM() {
  const el = document.getElementById("rk-hm"); if (!el) return;
  const pm = ultMes(), R = Object.fromEntries(TIPOS.map(([t]) => [t, Object.fromEntries((D.premissas_mensal[t] || []).map(r => [r.mes, r]))]));
  const xs = Object.keys(R["útil"]).sort(), ult = xs.at(-1), parcial = ult === pm, c = SIM.cal[SIM.mesI], DEC = SIM.dec;
  const atual = t => ({ horas_piso: SIM.prem[t].horas_piso, frac_fora: SIM.prem[t].frac_fora, ponta_media: simPrecoEf(t, "ponta", DEC, c.piso) });
  const M12 = D.media12, fF = v => (v == null ? "—" : sn(v * 100, 0) + "%");
  const lin = (r_, f, cls) => `<tr class="${cls || ""}"><th>${r_}</th><td class="n">${n(f.dec, 0)}</td>` + TIPOS.map(([t]) => `<td class="n">${n(f(t, "horas_piso"), 1)}</td>`).join("") + TIPOS.map(([t]) => `<td class="n">${fF(f(t, "frac_fora"))}</td>`).join("") + TIPOS.map(([t]) => `<td class="n">${n(f(t, "ponta_media"), 0)}</td>`).join("") + "</tr>";
  const fA = (t, k) => atual(t)[k]; fA.dec = DEC;
  const f12 = (t, k) => (k === "frac_fora" ? D.ref_fora[t].valor : k === "ponta_media" ? Math.max(DEC + M12[t].premio_ponta, c.piso) : M12[t][k]); f12.dec = DEC;
  el.innerHTML = `<thead><tr><th rowspan="2">Mês</th><th rowspan="2" class="n">DECOMP</th><th colspan="3" class="n">Horas do vale no piso</th><th colspan="3" class="n">Outras horas, % do espaço</th><th colspan="3" class="n">Ponta, R$/MWh</th></tr><tr>${[0, 1, 2].map(() => `<th class="n">Útil</th><th class="n">Sáb.</th><th class="n">Dom.</th>`).join("")}</tr></thead><tbody>` +
    lin("Simulador agora", fA, "dest") + lin(`Média 12 meses (${rot(M12.de)}–${rot(M12.ate)})`, f12, "dest") +
    xs.slice().reverse().map(mm => { const f = (t, k) => (R[t][mm] ? R[t][mm][k] : null); f.dec = R["útil"][mm] && R["útil"][mm].decomp; return lin(`${rot(mm)}${mm === ult && parcial ? " (parcial)" : ""}`, f); }).join("") + "</tbody>";
  document.getElementById("rk-leg-hm").textContent = `Média dos dias de cada mês civil, por tipo de dia${parcial ? `; ${rot(ult)} é parcial, até ${dataBr(ref().ultimo_dia)}` : ""}. No topo: a premissa no simulador agora e a média dos 12 meses encerrados (na ponta, o prêmio médio de 12 meses aplicado ao DECOMP de ${n(DEC)}). No backtest, a média de 12 meses acertou mais no desconto das outras horas (é o padrão) e na ponta a partir de 2 meses de antecedência; nas horas no piso e na ponta em 1 mês, a janela de 14 dias acertou mais.`;
}
// ponta por mês e dispersão das horas do mês escolhido
const rotM3 = (mm, i) => (mm.endsWith("-01") || i === 0 ? { t: rot(mm), forte: true } : +mm.slice(5, 7) % 3 === 1 ? MES[+mm.slice(5, 7) - 1] : null);
function desenharPM() {
  const T = UI.pmT, rows = D.ponta_mensal[T], xs = rows.map(r => r.mes), nomeT = TIPOS.find(x => x[0] === T)[1];
  if (!UI.pmMes || !xs.includes(UI.pmMes)) UI.pmMes = xs.at(-1);
  linhas(document.getElementById("rk-pm"), { w: 1040, h: 230, ml: 46, mr: 8, xs, y0: 0, nt: 5, centro: true, rotX: rotM3,
    antes: ({ x, y, m, w, h }) => { const svg = document.getElementById("rk-pm"), meio = (w - m.l - m.r) / xs.length / 2;
      S(svg, "rect", { x: x(UI.pmMes) - meio, y: m.t, width: 2 * meio, height: h - m.t - m.b, fill: "var(--vazio)", stroke: "var(--accent)", "stroke-width": 1 });
      S(svg, "path", { d: rows.map((r, i) => `${i ? "L" : "M"}${x(r.mes)},${y(r.ponta_max_dia)}`).join("") + [...rows].reverse().map(r => `L${x(r.mes)},${y(r.ponta_min_dia)}`).join("") + "Z", fill: "color-mix(in srgb, var(--accent) 22%, transparent)" }); },
    series: [{ cor: "transparent", pts: rows.map(r => [r.mes, r.ponta_max_dia]) }, { cor: "var(--ink-3)", larg: 1.4, tracejado: true, pts: rows.map(r => [r.mes, r.decomp]) }, { cor: "var(--accent)", pts: rows.map(r => [r.mes, r.ponta]), pontos: true }],
    dica: mm => { const r = rows.find(x => x.mes === mm); return `<b>${rotLongo(mm)}</b> · ${nomeT} (${r.dias} dias)<br>ponta média R$ ${n(r.ponta, 0)} · DECOMP ${n(r.decomp, 0)} · prêmio ${sn(r.premio, 0)}<br>menor dia ${n(r.ponta_min_dia, 0)} · maior dia ${n(r.ponta_max_dia, 0)} · hora mais cara ${n(r.ponta_max_hora, 0)}<br><i>clique para ver a dispersão</i>`; },
    clique: mm => { UI.pmMes = mm; desenharPM(); } });
  const svg = document.getElementById("rk-disp"); svg.replaceChildren();
  const r = rows.find(x => x.mes === UI.pmMes), vs = ((D.ponta_horas || {})[UI.pmMes] || {})[T] || [], w = 1040, h = 170, m = { l: 20, r: 20, t: 34, b: 26 };
  document.getElementById("rk-tt-disp").textContent = `Dispersão das horas de ponta · ${rotLongo(UI.pmMes)}${UI.pmMes === ultMes() ? " (parcial)" : ""} · ${nomeT.toLowerCase()} · ${vs.length} horas`;
  document.getElementById("rk-leg-pm").textContent = `${nomeT}. Em cima, a média das horas de 18h a 21h de cada mês, com a faixa do menor ao maior dia e o DECOMP médio. Embaixo, cada hora de ponta do mês selecionado: as bolhas juntam horas de preço parecido (o tamanho é o número de horas) e as linhas marcam os percentis 10, 50 e 90 e o DECOMP médio. O mês corrente é parcial.`;
  if (!vs.length) { S(svg, "text", { x: w / 2, y: h / 2, "text-anchor": "middle" }, "sem horas de ponta para esse tipo de dia no mês"); return; }
  const ord = [...vs].sort((a, b) => a - b), Q = D.ponta_quantis[UI.pmMes][T], amp = ord.at(-1) - ord[0], passoB = amp > 600 ? 25 : amp > 250 ? 10 : 5;
  const ax = eixo(Math.min(ord[0], r ? r.decomp : ord[0]), Math.max(ord.at(-1), r ? r.decomp : ord[0]), 10), x = v => m.l + (w - m.l - m.r) * (v - ax.a) / (ax.b - ax.a), yc = (m.t + h - m.b) / 2 + 6;
  ax.t.forEach(t => { S(svg, "line", { x1: x(t), x2: x(t), y1: m.t - 4, y2: h - m.b, stroke: "var(--rule)" }); S(svg, "text", { x: x(t), y: h - 8, "text-anchor": "middle" }, n(t)); });
  const marcas = [[Q[0], "p10", "var(--ink-2)"], [Q[1], "p50", "var(--accent)"], [Q[2], "p90", "var(--ink-2)"]]; if (r) marcas.push([r.decomp, "DECOMP", "var(--ink-3)"]);
  const usados = [];
  marcas.forEach(([v, t, cor]) => { const xx = x(v); S(svg, "line", { x1: xx, x2: xx, y1: m.t - 6, y2: h - m.b, stroke: cor, "stroke-width": t === "DECOMP" ? 1.2 : 1.6, "stroke-dasharray": t === "DECOMP" ? "4 3" : null });
    const nv = usados.filter(u => Math.abs(u - xx) < 70).length; usados.push(xx); S(svg, "text", { x: xx, y: m.t - 10 - nv * 11, "text-anchor": "middle", class: "forte", style: `fill:${cor}` }, `${t} ${n(v)}`); });
  const bins = new Map(); vs.forEach(v => { const k = Math.floor(v / passoB) * passoB; bins.set(k, (bins.get(k) || 0) + 1); });
  const maxC = Math.max(...bins.values());
  [...bins.entries()].sort((a, b) => a[0] - b[0]).forEach(([k, c]) => { const bol = S(svg, "circle", { cx: x(k + passoB / 2), cy: yc, r: 3 + 13 * Math.sqrt(c / maxC), fill: "color-mix(in srgb, var(--accent) 55%, transparent)", stroke: "var(--accent)", "stroke-width": 1 });
    Hub.dicaEm(bol, `<b>R$ ${n(k)} a ${n(k + passoB)}</b><br>${c} ${c === 1 ? "hora" : "horas"} (${pct(c / vs.length)} das horas de ponta do mês)`); });
}
/* =====================================================================================================================
   ABA 3 · PERFIS (acompanhamento): perfil dia a dia, mapa de calor, perfil por mês do ano, indicadores, horas no piso, mecanismos
   ===================================================================================================================== */
const K_PERF = [...BASE, "perfis_dia", "calor", "indicadores"];
const nomeVar = v => VARS.find(x => x[0] === v);
const fmtVar = un => v => (v == null ? "—" : un === "MW" ? n(v / 1000, 1) + " GW" : "R$ " + n(v, 1));
const fmtEixo = un => (un === "MW" ? (v => n(v / 1000, v % 1000 ? 1 : 0)) : n);
const subLbl = v => (UI.sub === "SIN" && ehPreco(v) ? "SE/CO (SIN não tem PLD)" : SUBN[UI.sub]);
async function abaPerfis(area, ctx) {
  await ler(K_PERF); area.classList.add("risk");
  const sub = UI.sub, I = D.indicadores[sub].ano, a = I.at(-1), b = I.at(-2), sp = subPreco();
  const G = v => n(v / 1000, 1), dl = (x, y, k) => (x == null || y == null ? "" : ` · ${sv((x - y) / k, 1)} GW contra ${b.ano}`);
  area.innerHTML = `<section class="cab"><p class="rotulo">PLD diário · Perfis · ${SUBN[sub]} · dados até ${dataBr(ref().ultimo_dia)}</p>
      <h1>${a.ano} até ${rot(ultMes())}: carga líquida de ${G(a.cl_vale)} GW no vale e ${G(a.cl_ponta)} GW na ponta no ${SUBN[sub]}, com o PLD do vale a ${n(a.pld_vale, 1)} e o da ponta a ${n(a.pld_ponta, 1)}</h1>
      <p class="lead">O formato do dia explica o desvio: a renovável derruba a carga líquida no vale (08h–15h), onde o PLD vai ao piso, e a rampa até as 19h leva a ponta (18h–21h) aos preços altos. Rampa 12h→19h em ${a.ano}: ${sn(a.rampa / 1000, 1)} GW${b ? ` (${b.ano}: ${sn(b.rampa / 1000, 1)})` : ""}.${sub === "SIN" ? " No SIN, PLD e DECOMP são os do SE/CO." : ""}</p>${metaLinha()}</section>
    <div class="barra-f">${filtroSub(true)}</div>
    <div class="tiles">${tile(`Carga líquida no vale · ${a.ano}`, `<span class="num">${G(a.cl_vale)} GW</span>`, `${a.meses} meses${dl(a.cl_vale, b.cl_vale, 1000)}`, null)}
      ${tile(`Carga líquida na ponta · ${a.ano}`, `<span class="num">${G(a.cl_ponta)} GW</span>`, `rampa 12h→19h ${sn(a.rampa / 1000, 1)} GW${dl(a.rampa, b.rampa, 1000)}`, null)}
      ${tile(`PLD vale · ponta · ${a.ano}`, `<span class="num peq">${n(a.pld_vale, 0)} · ${n(a.pld_ponta, 0)}</span>`, `${SUBN[sp]} · médio ${n(a.pld, 1)}${b ? ` (${b.ano}: ${n(b.pld, 1)})` : ""}`, null)}
      ${tile(`Renovável com MMGD no vale · ${a.ano}`, `<span class="num">${G(a.renov_vale)} GW</span>`, `demanda sem MMGD ${G(a.demanda)} GW`, null)}</div>
    <section class="secao">${sec("1", "O formato do dia, dia a dia")}
      <div class="barra-f">${filtro("Variável", niv("vard", VARS.map(v => [v[0], v[1]]), UI.varD, "Variável"))}</div>
      <div class="barra-f"><span id="rk-pd-meses"></span></div>
      <div class="graf"><div class="ttl"><b id="rk-tt-pd"></b><span>clique num dia para destacar</span></div><div class="dias-b" id="rk-pd-dias" role="group" aria-label="Dias do mês"></div>
        <svg id="rk-pd" viewBox="0 0 1040 320" role="img" aria-label="Perfil horário de cada dia do mês"></svg><p class="leg" id="rk-leg-pd"></p></div>
      <details class="rec" id="rk-det-calor"><summary id="rk-tt-calor">Mapa de calor: dia × hora</summary><div class="rola-svg"><svg id="rk-calor" viewBox="0 0 1040 560" role="img" aria-label="Mapa de calor do mês, por dia e hora" style="width:100%;min-width:760px;height:auto"></svg></div><p class="leg" id="rk-leg-calor"></p></details></section>
    <section class="secao">${sec("2", "Indicadores por ano: carga líquida, rampa, renovável e PLD")}
      <div class="barra-f">${filtro("Período", niv("peri", [["ano", "Ano inteiro"], ["Q1", "Q1 jan–mar"], ["Q2", "Q2 abr–jun"], ["Q3", "Q3 jul–set"], ["Q4", "Q4 out–dez"]], UI.perI, "Período dos indicadores"))}</div>
      <div class="rolagem" id="rk-ind"></div>
      <p class="leg">GW médios e PLD médio no período escolhido (ano inteiro ou trimestre; cada mês pesa igual). Vale 08h–15h, ponta 18h–21h; rampa = carga líquida às 19h − às 12h. O ano corrente é acumulado até o último deck. Demanda e renovável com MMGD não se comparam antes de 29/04/2023 (a MMGD passou a entrar como usina).${sub === "SIN" ? " PLD do SE/CO." : ""}</p></section>
    <details class="rec" id="rk-det-perfil"><summary>Perfil horário por mês do ano, todos os anos</summary>
      <div class="barra-f" style="margin-bottom:8px">${filtro("Visão", niv("visao", [["hora", "Por hora do dia"], ["mes", "Média do mês por ano"]], UI.visao, "Visão"))}${filtro("Variável", niv("varp", VARS.map(v => [v[0], v[1]]), UI.varP, "Variável do perfil"))}</div>
      <div class="legenda" id="rk-leg-anos"></div><div class="grade12" id="rk-perfil"><p class="carregando">Carregando…</p></div><p class="leg" id="rk-leg-perfil" style="margin-top:8px"></p></details>
    <details class="rec" id="rk-det-horas"><summary>Horas no piso por hora e tipo de dia</summary>
      <div class="barra-f" style="margin-bottom:8px">${filtro("Medida", niv("medida", [["piso", "No piso"], ["abaixo", "Abaixo do DECOMP"], ["acima", "Acima do DECOMP"]], UI.medida, "Medida"))}</div>
      <div class="barra-f" style="margin-bottom:8px"><span id="rk-h-meses"></span></div>
      <div class="legenda">${TIPOS.map(([, nm, cor]) => `<span><i class="l" style="border-color:${cor}"></i>${nm}</span>`).join("")}</div>
      <div class="graf"><div class="ttl"><b id="rk-tt-h"></b></div><svg id="rk-hora" viewBox="0 0 1040 240" role="img" aria-label="Percentual das horas por hora do dia"><rect width="0" height="0"/><text x="520" y="120" text-anchor="middle">Carregando…</text></svg></div>
      <div class="ttl" style="margin:10px 0 6px"><b id="rk-tt-sem"></b></div><div class="grade12" id="rk-semanas"></div>
      <p class="leg" style="margin-top:8px">% das horas de cada hora do dia em que o PLD ficou no piso (ou abaixo/acima do DECOMP vigente), por tipo de dia. Semana operativa de sábado a sexta; RV = revisão do DECOMP vigente na semana. ${UI.sub === "SIN" ? "SIN: mostrando o SE/CO." : ""}</p></details>
    <details class="rec" id="rk-det-mec"><summary>Mecanismos do vale · SE/CO</summary>
      <p class="sub" style="margin-bottom:10px">Por que o vale vai ao piso: quando a hidráulica necessária encosta na mínima, ou quando o SE se acopla ao Norte na cheia de Belo Monte.</p>
      <div class="g2"><div class="graf"><div class="ttl"><b>Folga hidráulica no vale do dia útil (SIN)</b><span>GW</span></div>
          <div class="legenda"><span><i class="l" style="border-color:var(--accent)"></i>Hidráulica necessária</span><span><i class="l" style="border-color:var(--rk-ponta)"></i>Hidráulica mínima revelada</span><span><i style="background:color-mix(in srgb, var(--ink-3) 45%, transparent)"></i>Renovável cortada</span></div>
          <svg id="rk-folga" viewBox="0 0 520 240" role="img" aria-label="Hidráulica necessária e mínima revelada"><rect width="0" height="0"/><text x="260" y="120" text-anchor="middle">Carregando…</text></svg>
          <p class="leg">GW médios, 08h–15h. Necessária = demanda − renovável prevista − térmica mínima. Mínima revelada = hidráulica do DESSEM nos dias com o vale todo no piso. Quando as linhas se encostam, o vale vai ao piso e sobra renovável cortada.</p></div>
        <div class="graf"><div class="ttl"><b>Acoplamento SE–Norte e Belo Monte</b></div>
          <div class="legenda"><span><i style="background:color-mix(in srgb, var(--accent) 30%, transparent)"></i>% dos dias úteis com SE acoplado ao N no vale</span><span><i class="l" style="border-color:var(--rk-ponta)"></i>Valor da água de Belo Monte</span></div>
          <svg id="rk-acopl" viewBox="0 0 520 240" role="img" aria-label="Acoplamento SE-Norte e valor da água de Belo Monte"><rect width="0" height="0"/><text x="260" y="120" text-anchor="middle">Carregando…</text></svg>
          <p class="leg">Na cheia do Xingu a água de Belo Monte perde valor; se o SE está acoplado ao Norte, o vale do SE vai ao piso (mar/2026). Valor da água a partir de abr/2025 (formato anterior do deck não lido).</p></div></div></details>
    ${avisoPe}`;
  perfilDia(); indicadores();
  const quando = (id, ks, fn) => { const d = area.querySelector(id); d.addEventListener("toggle", () => { if (d.open) ler(ks).then(() => { fn(); Hub.prepara(area); }).catch(e => { d.insertAdjacentHTML("beforeend", `<p class="erro-dados">${esc(e.message)}</p>`); }); }); };
  quando("#rk-det-perfil", ["perfis", "media_mes"], perfilMes);
  quando("#rk-det-horas", ["horas"], horasPiso);
  quando("#rk-det-mec", ["mecanismos_se"], mecanismos);
  area.addEventListener("click", e => {
    const dd = e.target.closest("button[data-dia]"); if (dd) { const i = +dd.dataset.dia; if (i < 0) UI.dest.clear(); else UI.dest.has(i) ? UI.dest.delete(i) : UI.dest.add(i); perfilDia(); return; }
    const b = e.target.closest("[data-nv]"); if (!b) return;
    const g = b.dataset.nv, v = b.dataset.v;
    if (g === "sub") { UI.sub = v; ls.set(CH_SUB, v); return ctx.remontar(); }
    if (g === "vard") { UI.varD = v; marcaNiv(area, g, v); perfilDia(); }
    else if (g === "mpd") { UI.mesPD = v; UI.dest.clear(); UI.autoDest = true; perfilDia(); }
    else if (g === "peri") { UI.perI = v; marcaNiv(area, g, v); indicadores(); }
    else if (g === "visao" || g === "varp") { UI[g === "visao" ? "visao" : "varP"] = v; marcaNiv(area, g, v); if (D.perfis && D.media_mes) perfilMes(); }
    else if (g === "medida" || g === "mh") { if (g === "medida") { UI.medida = v; marcaNiv(area, g, v); } else UI.mesH = v; if (D.horas) horasPiso(); }
    Hub.prepara(area);
  });
}
function perfilDia() {
  const svg = document.getElementById("rk-pd"); if (!svg) return;
  const [, nomeV, un] = nomeVar(UI.varD), sb = subDe(UI.sub, UI.varD), porMes = (D.perfis_dia[UI.varD] || {})[sb] || {};
  const meses = Object.keys(porMes).sort(); if (!meses.length) return;
  if (!UI.mesPD || !meses.includes(UI.mesPD)) UI.mesPD = meses.at(-1);
  document.getElementById("rk-pd-meses").innerHTML = filtro("Mês", niv("mpd", meses.map(m => [m, rot(m) + (m === ultMes() ? " (corrente)" : "")]), UI.mesPD, "Mês do perfil"));
  const M = porMes[UI.mesPD], ND = M.dias.length, C = D.calor[UI.varD][sb][UI.mesPD], media = C.hora;
  if (UI.autoDest) { UI.dest.clear(); UI.dest.add(ND - 1); UI.autoDest = false; }
  [...UI.dest].forEach(i => { if (i >= ND) UI.dest.delete(i); });
  const temD = UI.dest.size > 0, fV = fmtVar(un);
  const series = M.dias.map((d, i) => ({ cor: corT(M.tipos[i]), larg: UI.dest.has(i) ? 2.6 : 1.1, opac: temD ? (UI.dest.has(i) ? 1 : 0.15) : 0.55, pts: HORAS.map(h => [h, M.v[i][h]]), rotFim: UI.dest.has(i) ? d.slice(8, 10) : null }));
  series.push({ cor: "var(--ink)", larg: 2.4, tracejado: true, pts: HORAS.map(h => [h, media[h]]), rotFim: "média" });
  document.getElementById("rk-tt-pd").textContent = `${nomeV} (${un === "MW" ? "GW" : un}) · ${subLbl(UI.varD)} · ${rotLongo(UI.mesPD)}`;
  linhas(svg, { w: 1040, h: 320, ml: 44, mr: 52, xs: HORAS, series, sombras: SOMBRAS, fmtY: fmtEixo(un), y0: ehPreco(UI.varD) ? 0 : null, nt: 5, rotFim: true, rotX: h => (h % 3 === 0 ? hh2(h) : null),
    dica: h => { const vs = M.v.map((r, i) => [r[h], i]).filter(([v]) => v != null); if (!vs.length) return `<b>${hh2(h)}</b>`;
      const mx = vs.reduce((a, b) => (b[0] > a[0] ? b : a)), mn = vs.reduce((a, b) => (b[0] < a[0] ? b : a));
      return `<b>${rot(UI.mesPD)} · ${hh2(h)}</b><br>média ${fV(media[h])}<br>maior: ${fV(mx[0])} (dia ${M.dias[mx[1]].slice(8, 10)}) · menor: ${fV(mn[0])} (dia ${M.dias[mn[1]].slice(8, 10)})` + [...UI.dest].map(i => `<br>dia ${M.dias[i].slice(8, 10)} ${diaSem(M.dias[i])}: ${fV(M.v[i][h])}`).join(""); } });
  document.getElementById("rk-pd-dias").innerHTML = M.dias.map((d, i) => `<button type="button" data-dia="${i}" style="--c:${corT(M.tipos[i])}" aria-pressed="${UI.dest.has(i)}" title="${dataBr(d)} ${diaSem(d)} · ${M.tipos[i] || ""}">${d.slice(8, 10)}</button>`).join("") + (temD ? `<button type="button" class="limpa" data-dia="-1">limpar</button>` : "");
  document.getElementById("rk-leg-pd").innerHTML = `Uma linha por dia, na cor do tipo: <span style="color:var(--rk-util)">dia útil</span> · <span style="color:var(--rk-sab)">sábado</span> · <span style="color:var(--rk-dom)">domingo/feriado</span>; tracejado = média dos ${ND} dias. Faixas: vale 08h–15h e ponta 18h–21h.${UI.mesPD === ultMes() ? ` Mês corrente até ${dataBr(ref().ultimo_dia)}.` : ""} Últimos 6 meses disponíveis.`;
  calor(M, C, un, fV, nomeV);
}
function calor(M, C, un, fV, nomeV) {
  const svg = document.getElementById("rk-calor"); svg.replaceChildren();
  const ND = M.dias.length, w = 1040, m = { l: 62, r: 6, t: 30, b: 6 }, ch = 17, h = m.t + (ND + 1) * ch + 8 + m.b;
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  const vao = 10, cwM = 56, cw = (w - m.l - m.r - vao - cwM) / 24, xM = w - m.r - cwM, lo = C.lo, hi = C.hi, tt = v => Math.max(0, Math.min(1, (v - lo) / ((hi - lo) || 1)));
  const cor = v => `color-mix(in srgb, var(--rk-ponta) ${Math.round(8 + 80 * tt(v))}%, var(--surface))`, txt = v => (un === "MW" ? n(v / 1000, 1) : n(v, 0));
  HORAS.forEach(hh => { const va = VALE_H.includes(hh), po = PONTA_H.includes(hh); S(svg, "text", { x: m.l + (hh + 0.5) * cw, y: m.t - 8, "text-anchor": "middle", class: va || po ? "forte" : null, style: po ? "fill:var(--rk-ponta)" : va ? "fill:var(--accent)" : null }, hh2(hh)); });
  S(svg, "text", { x: xM + cwM / 2, y: m.t - 8, "text-anchor": "middle", class: "forte" }, "média");
  S(svg, "line", { x1: xM - vao / 2, x2: xM - vao / 2, y1: m.t - 4, y2: h - m.b, stroke: "var(--ink-3)" });
  const cel = (x, yy, lg, v, dica) => { const r = S(svg, "rect", { x: x + 0.5, y: yy + 0.5, width: lg - 1, height: ch - 1, fill: cor(v) }); S(svg, "text", { x: x + lg / 2, y: yy + ch * 0.7, "text-anchor": "middle", style: `font-size:9.5px;fill:${tt(v) > 0.6 ? "#fff" : "var(--ink)"}` }, txt(v)); Hub.dicaEm(r, dica); };
  const linha = (rotulo, corRot, vals, yy, dica, forte, dM, vm) => { S(svg, "text", { x: m.l - 6, y: yy + ch * 0.68, "text-anchor": "end", class: forte ? "forte" : null, style: corRot ? `fill:${corRot}` : null }, rotulo);
    vals.forEach((v, hh) => { if (v != null) cel(m.l + hh * cw, yy, cw, v, dica(hh, v)); }); if (vm != null) cel(xM, yy, cwM, vm, dM); };
  M.dias.forEach((d, i) => linha(`${d.slice(8, 10)} ${diaSem(d)}`, corT(M.tipos[i]), M.v[i], m.t + i * ch, (hh, v) => `<b>${dataBr(d)} ${diaSem(d)} · ${hh2(hh)}</b> · ${M.tipos[i] || ""}<br>${nomeV}: ${fV(v)}`, UI.dest.has(i),
    `<b>${dataBr(d)} ${diaSem(d)} · média do dia</b><br>${nomeV}: ${fV(C.dia[i])}${C.nh[i] < 24 ? ` (${C.nh[i]} horas)` : ""}`, C.dia[i]));
  const ym = m.t + ND * ch + 8, nTot = C.nh.reduce((a, b) => a + b, 0);
  S(svg, "line", { x1: m.l, x2: w - m.r, y1: ym - 4, y2: ym - 4, stroke: "var(--ink-3)" });
  linha("média", "var(--ink)", C.hora, ym, (hh, v) => `<b>Média do mês · ${hh2(hh)}</b><br>${nomeV}: ${fV(v)}`, true, `<b>Média do mês</b> · todas as horas<br>${nomeV}: ${fV(C.mes)} (${nTot} horas)`, C.mes);
  [...UI.dest].forEach(i => { if (i < ND) S(svg, "rect", { x: m.l, y: m.t + i * ch, width: w - m.l - m.r, height: ch, fill: "none", stroke: "var(--ink)", "stroke-width": 1.4 }); });
  document.getElementById("rk-tt-calor").textContent = `Mapa de calor: dia × hora · ${nomeV} · ${rotLongo(UI.mesPD)}`;
  document.getElementById("rk-leg-calor").textContent = `${un === "MW" ? "GW" : "R$/MWh"}. Cor de um só tom, do claro (≤ ${txt(lo)}) ao forte (≥ ${txt(hi)}): a escala vai do percentil 5 ao 95 do mês, para um pico isolado não apagar o resto. Dia da semana na cor do tipo de dia; o dia destacado aparece contornado. Horas do vale em azul e da ponta em laranja no cabeçalho. À direita, a média das horas de cada dia; na última linha, a média de cada hora no mês.`;
}
function indicadores() {
  const el = document.getElementById("rk-ind"); if (!el) return;
  const G = v => (v == null ? "—" : n(v / 1000, 1)), P = v => (v == null ? "—" : n(v, 1)), rs = D.indicadores[UI.sub][UI.perI], ua = rs.at(-1).ano;
  el.innerHTML = `<table class="tab"><thead><tr><th>Ano</th><th class="n">Meses</th><th class="n">Carga líq. vale<span class="sm">GW</span></th><th class="n">Carga líq. ponta<span class="sm">GW</span></th><th class="n">Rampa 12h→19h<span class="sm">GW</span></th><th class="n">Demanda s/ MMGD<span class="sm">GW</span></th><th class="n">Renov. c/ MMGD vale<span class="sm">GW</span></th><th class="n">PLD médio<span class="sm">R$/MWh</span></th><th class="n">PLD ponta 18h–21h<span class="sm">R$/MWh</span></th><th class="n">PLD vale 08h–15h<span class="sm">R$/MWh</span></th></tr></thead><tbody>` +
    rs.map(r => `<tr class="${r.ano === ua ? "dest" : ""}"><th>${r.ano}${r.ano === ua ? " (acumulado)" : ""}</th><td class="n">${r.meses}</td><td class="n">${G(r.cl_vale)}</td><td class="n">${G(r.cl_ponta)}</td><td class="n">${r.rampa == null ? "—" : sn(r.rampa / 1000, 1)}</td><td class="n">${G(r.demanda)}</td><td class="n">${G(r.renov_vale)}</td><td class="n">${P(r.pld)}</td><td class="n">${P(r.pld_ponta)}</td><td class="n">${P(r.pld_vale)}</td></tr>`).join("") + "</tbody></table>";
}
function perfilMes() {
  const box = document.getElementById("rk-perfil"); if (!box) return; box.replaceChildren();
  const V = UI.varP, [, nomeV, un] = nomeVar(V), sb = subDe(UI.sub, V), dd = D.perfis[V][sb] || {}, mm_ = D.media_mes[V][sb] || {};
  const anos = [...new Set(Object.keys(dd).map(k => +k.slice(0, 4)))].sort(), um = ultMes();
  const todos = Object.values(dd).flat().filter(v => v != null), y0 = ehPreco(V) ? 0 : Math.min(...todos), y1 = Math.max(...todos);
  const ms = Object.values(mm_).filter(v => v != null), z0 = ehPreco(V) ? 0 : Math.min(...ms) * 0.9, z1 = Math.max(...ms), fV = fmtVar(un);
  for (let mm = 1; mm <= 12; mm++) {
    const card = document.createElement("div"); card.className = "graf"; card.innerHTML = `<div class="ttl"><b>${MES[mm - 1]}</b></div>`;
    const svg = S(card, "svg", { viewBox: "0 0 260 170", role: "img", "aria-label": `${nomeV} em ${MESL[mm - 1]}` }); box.appendChild(card);
    if (UI.visao === "mes") {
      const w = 260, h = 170, m = { l: 34, r: 6, t: 14, b: 20 }, ax = eixo(z0, z1, 3), y = v => m.t + (h - m.t - m.b) * (1 - (v - ax.a) / (ax.b - ax.a));
      ax.t.forEach(t => { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), stroke: "var(--rule)" }); S(svg, "text", { x: m.l - 4, y: y(t) + 3, "text-anchor": "end" }, fmtEixo(un)(t)); });
      const bw = (w - m.l - m.r) / anos.length, base = y(Math.max(ax.a, Math.min(0, ax.b)));
      anos.forEach((a, i) => { const k = `${a}-${String(mm).padStart(2, "0")}`, v = mm_[k], xc = m.l + (i + 0.5) * bw; S(svg, "text", { x: xc, y: h - 6, "text-anchor": "middle" }, String(a).slice(2)); if (v == null) return;
        const parc = k === um, r = S(svg, "rect", { x: xc - bw * 0.32, y: Math.min(y(v), base), width: bw * 0.64, height: Math.max(1, Math.abs(y(v) - base)), fill: corAno(a), rx: 2, opacity: parc ? 0.5 : 0.9, stroke: parc ? corAno(a) : null, "stroke-dasharray": parc ? "3 2" : null });
        S(svg, "text", { x: xc, y: Math.min(y(v), base) - 3, "text-anchor": "middle", style: "font-size:9px;fill:var(--ink-2)" }, un === "MW" ? n(v / 1000, 1) : n(v, 0));
        Hub.dicaEm(r, `<b>${MES[mm - 1]} de ${a}</b>${parc ? " (parcial)" : ""}<br>média do mês: ${fV(v)}`); });
    } else {
      const ss = anos.map(a => { const v = dd[`${a}-${String(mm).padStart(2, "0")}`]; return v ? { nome: String(a), cor: corAno(a), pts: HORAS.map(h => [h, v[h]]), larg: 1.6 } : null; }).filter(Boolean);
      linhas(svg, { w: 260, h: 170, ml: 34, mr: 6, xs: HORAS, series: ss, sombras: SOMBRAS, fmtY: fmtEixo(un), y0, y1, nt: 3, rotX: h => (h % 6 === 0 ? hh2(h) : null),
        dica: h => `<b>${MES[mm - 1]} · ${hh2(h)}</b><br>` + [...ss].reverse().map(s => `${s.nome}: ${fV(s.pts[h][1])}`).join("<br>") });
    }
  }
  document.getElementById("rk-leg-anos").innerHTML = anos.map(a => `<span><i class="l" style="border-color:${corAno(a)}"></i>${a}</span>`).join("") + `<span><i style="background:var(--rk-sv);outline:1px solid var(--rule)"></i>Vale 08h–15h</span><span><i style="background:var(--rk-sp);outline:1px solid var(--rule)"></i>Ponta 18h–21h</span>`;
  const av = [`${nomeV} (${un === "MW" ? "GW" : un}) · ${subLbl(V)}. ${UI.visao === "mes" ? "Um painel por mês, uma barra por ano com a média do mês (todas as horas); barra clara e tracejada = mês parcial." : "Um painel por mês, uma linha por ano (média dos dias do mês por hora do dia)"}; escala comum a todos os painéis. ${rot(um)} parcial: dados até ${dataBr(ref().ultimo_dia)}.`];
  if (["demanda", "renov_com_mmgd"].includes(V)) av.push("Quebra em 29/04/2023: antes, a MMGD vinha descontada da demanda e não aparecia na renovável. Compare só de 2024 em diante.");
  if (V === "renov_saida") av.push("Renovável gerada é saída do DESSEM, já com cortes; a prevista é entrada do modelo.");
  document.getElementById("rk-leg-perfil").textContent = av.join(" ");
}
function horasPiso() {
  const svg = document.getElementById("rk-hora"); if (!svg) return;
  const sb = subPreco(), idx = { piso: 1, abaixo: 2, acima: 3 }[UI.medida], nomeM = { piso: "no piso", abaixo: "abaixo do DECOMP", acima: "acima do DECOMP" }[UI.medida];
  const H = D.horas.mensal[sb] || {}, ms = Object.keys(H).sort(); if (!H[UI.mesH]) UI.mesH = ms.at(-1);
  document.getElementById("rk-h-meses").innerHTML = filtro("Mês", niv("mh", ms.slice(-13).map(m => [m, rot(m)]), UI.mesH, "Mês"));
  const serie = (a) => HORAS.map(h => [h, a && a[h] && a[h][0] ? 100 * a[h][idx] / a[h][0] : null]);
  document.getElementById("rk-tt-h").textContent = `Horas ${nomeM} por hora e tipo de dia · ${SUBN[sb]} · ${rotLongo(UI.mesH)}`;
  linhas(svg, { w: 1040, h: 240, xs: HORAS, series: TIPOS.map(([t, , cor]) => ({ cor, pts: serie(H[UI.mesH] && H[UI.mesH][t]), pontos: true })), sombras: SOMBRAS, y0: 0, y1: 100, fmtY: v => v + "%", rotX: h => hh2(h),
    dica: h => `<b>${hh2(h)} · ${rot(UI.mesH)}</b><br>` + TIPOS.map(([t, nm]) => { const a = H[UI.mesH] && H[UI.mesH][t] && H[UI.mesH][t][h]; return `${nm}: ${a && a[0] ? n(100 * a[idx] / a[0]) + "% de " + a[0] + " h" : "—"}`; }).join("<br>") });
  const Ws = (D.horas.semanal[sb] || {})[UI.mesH] || {}, sems = Object.keys(Ws).sort(), box = document.getElementById("rk-semanas"); box.replaceChildren();
  document.getElementById("rk-tt-sem").textContent = `${rotLongo(UI.mesH)} por semana operativa (revisão do DECOMP) · só os dias de cada semana que caem no mês`;
  if (!sems.length) box.innerHTML = `<p class="leg">Sem revisões disponíveis para este mês.</p>`;
  sems.forEach(sm => { const W = Ws[sm], card = document.createElement("div"); card.className = "graf";
    card.innerHTML = `<div class="ttl"><b>RV${W.rv} · ${dataBr(sm).slice(0, 5)}</b><span>${W.dias} ${W.dias === 1 ? "dia" : "dias"}</span></div>`;
    const s = S(card, "svg", { viewBox: "0 0 300 150", role: "img", "aria-label": `Semana de ${dataBr(sm)}` }); box.appendChild(card);
    linhas(s, { w: 300, h: 150, ml: 34, xs: HORAS, series: TIPOS.map(([t, , cor]) => ({ cor, pts: serie(W[t]), larg: 1.8 })), sombras: SOMBRAS, y0: 0, y1: 100, nt: 2, fmtY: v => v + "%", rotX: h => (h % 6 === 0 ? hh2(h) : null),
      dica: h => `<b>RV${W.rv} · semana de ${dataBr(sm)} · ${hh2(h)}</b><br>` + TIPOS.map(([t, nm]) => { const a = W[t] && W[t][h]; return `${nm}: ${a && a[0] ? n(100 * a[idx] / a[0]) + "% de " + a[0] + " h" : "—"}`; }).join("<br>") }); });
}
function mecanismos() {
  const MC = [...D.mecanismos_se].sort((a, b) => (a.mes < b.mes ? -1 : 1)).filter(r => r.mes >= "2024-07"), xs = MC.map(r => r.mes);
  linhas(document.getElementById("rk-folga"), { w: 520, h: 240, xs, y0: 0, rotX: rotM3, centro: true,
    barras: MC.filter(r => r.corte != null).map(r => ({ x: r.mes, v: r.corte, lw: 10, cor: "color-mix(in srgb, var(--ink-3) 45%, transparent)" })),
    series: [{ cor: "var(--accent)", pts: MC.map(r => [r.mes, r.hid_nec]), pontos: true }, { cor: "var(--rk-ponta)", pts: MC.map(r => [r.mes, r.gh_min]), pontos: true }],
    dica: mm => { const r = MC.find(x => x.mes === mm); return `<b>${rotLongo(mm)}</b><br>necessária ${n(r.hid_nec, 1)} GW · mínima revelada ${n(r.gh_min, 1)} GW<br>folga ${r.hid_nec != null && r.gh_min != null ? sn(r.hid_nec - r.gh_min, 1) + " GW" : "—"} · renovável cortada ${n(r.corte, 1)} GW<br>dia útil: ${n(r.piso_util, 1)} h do vale no piso`; } });
  const vmax = Math.max(400, ...MC.map(r => r.bm_vagua || 0));
  linhas(document.getElementById("rk-acopl"), { w: 520, h: 240, xs, y0: 0, y1: 100, fmtY: v => v + "%", rotX: rotM3, centro: true,
    barras: MC.filter(r => r.acopl != null).map(r => ({ x: r.mes, v: 100 * r.acopl, lw: 10, cor: "color-mix(in srgb, var(--accent) 30%, transparent)" })),
    series: [{ cor: "var(--rk-ponta)", pts: MC.map(r => [r.mes, r.bm_vagua == null ? null : 100 * Math.max(0, r.bm_vagua) / vmax]), pontos: true }],
    dica: mm => { const r = MC.find(x => x.mes === mm); return `<b>${rotLongo(mm)}</b><br>SE acoplado ao N em ${pct(r.acopl)} dos dias úteis (vale)<br>Belo Monte: valor da água ${r.bm_vagua == null ? "—" : "R$ " + n(r.bm_vagua, 1)} · geração ${n(r.bm_ger, 1)} GW<br>vertimento em Pimental ${r.pim_ver == null ? "—" : n(r.pim_ver) + " m³/s"}`; } });
  S(document.getElementById("rk-acopl"), "text", { x: 514, y: 14, "text-anchor": "end", style: "fill:var(--rk-ponta)" }, `valor da água: 100% = R$ ${n(vmax)}`);
}
/* =====================================================================================================================
   ABA 4 · DESEMPENHO E METODOLOGIA (simulador.html #desempenho + metodologia.html)
   ===================================================================================================================== */
async function abaDesempenho(area) {
  await ler([...K_RES, "premissas_mensal"]); area.classList.add("risk"); simIniciar();
  const metr = D.desempenho, m1 = metr.find(r => r.h === 1), conf1 = D.confianca.find(r => r.h === 1 && r.direcao_prevista === "desconto");
  const bt = D.backtest, reg = bt.filter(r => r.h === 1 && r.mes >= "2025-03"), h1 = bt.filter(r => r.h === 1).sort((a, b) => (a.mes < b.mes ? -1 : 1));
  const pr = h1.filter(r => r.direcao_real === "prêmio"), acP = pr.filter(r => r.direcao_prevista === "prêmio").length, desP = pr.filter(r => r.direcao_prevista === "desconto").length;
  if (UI.hF == null) UI.hF = 1;
  area.innerHTML = `<section class="cab"><p class="rotulo">PLD diário · Desempenho e metodologia · simulador ${esc(D.estado.modelo)} · SE/CO</p>
      <h1>Com 1 mês de antecedência, o simulador erra R$ ${n(m1.erro, 1)} em média no PLD do mês, contra ${n(m1.dec, 1)} de supor PLD = DECOMP</h1>
      <p class="lead">Teste fora da amostra de ${rot(reg[0].mes)} a ${rot(reg.at(-1).mes)} (${m1.meses} meses): em cada mês, o simulador foi rodado como se estivesse na data da previsão, só com o que existia naquele dia, e comparado com o PLD oficial. Direção certa em ${pct(m1.dir)} dos meses; viés de ${sn(m1.vies, 1)} (previu acima). Abaixo, o método completo.</p>${metaLinha()}</section>
    <div class="tiles">${tile("Erro médio · 1 mês", `<span class="num">${n(m1.erro, 1)}</span>`, `R$/MWh no PLD do mês, contra ${n(m1.dec, 1)} supondo PLD = DECOMP`, () => { UI.hF = 1; pintaBt(); })}
      ${tile("Direção certa · 1 mês", `<span class="num">${pct(m1.dir)}</span>`, "dos meses com a direção certa (desconto, neutro ou prêmio)", null)}
      ${tile("Previu desconto → veio desconto", `<span class="num">${conf1 ? pct(conf1.acerto) : "—"}</span>`, conf1 ? `${conf1.meses} meses com 1 mês de antecedência` : "", null)}
      ${tile("Meses de prêmio previstos como prêmio", `<span class="num">${acP} de ${pr.length}</span>`, `desde ${rot(h1[0].mes)}; nos outros, previu neutro${desP ? ` (${desP} como desconto)` : ", nunca desconto"}. Amostra pequena: todos em 2024`, null)}</div>
    <section class="secao">${sec("1", "Com quais premissas o erro foi medido")}
      <div class="bloco"><ul class="lista-t">
        <li><span class="tag">Data</span>Rodada da RV0 do mês-alvo (1 mês de antecedência) ou de meses antes (2 a 6 meses).</li>
        <li><span class="tag">Vale e ponta</span>Horas do vale no piso e prêmio da ponta: média dos 14 dias antes da data, por tipo de dia — o padrão do simulador.</li>
        <li><span class="tag">Outras horas</span>Desconto: média dos 12 meses encerrados antes da data (meses com DECOMP acima do piso).</li>
        <li><span class="tag">DECOMP</span>O DECOMP médio realizado do mês. O simulador mede o desvio do PLD sobre o DECOMP; o erro de prever o DECOMP não entra.</li>
        <li><span class="tag">Sem ajuste</span>Nenhuma edição manual e sensibilidade de ponta em 0%.</li></ul></div></section>
    <section class="secao">${sec("2", "Mês a mês: o que o simulador disse e o que aconteceu", "rk-bt-s")}
      <div class="barra-f">${filtro("Antecedência", niv("hf", [1, 2, 3, 4, 5, 6].map(h => [h, ante(h)]), UI.hF, "Antecedência"))}</div>
      <div class="lado meio"><div class="graf"><div class="legenda"><span><i style="background:var(--rk-desc)"></i>Veio desconto</span><span><i style="background:var(--rk-neutro)"></i>Veio neutro</span><span><i style="background:var(--rk-prem)"></i>Veio prêmio</span><span><i style="width:9px;height:9px;transform:rotate(45deg);background:var(--ink)"></i>Previsto</span><span><i style="background:var(--vazio);outline:1px solid var(--rule)"></i>Faixa neutra (±5)</span><span>✓ / ✗ direção certa / errada</span></div>
          <svg id="rk-bt" viewBox="0 0 760 300" role="img" aria-label="Desvio previsto e realizado, mês a mês"></svg></div>
        <div class="pilha-s"><div class="rolagem"><table class="tab mat" id="rk-mat"></table></div><p class="leg" id="rk-leg-mat"></p></div></div>
      <p class="leg">Desvio = PLD médio do mês − DECOMP médio, R$/MWh. Barra: o que aconteceu, na cor da direção (abaixo de −5 desconto, acima de +5 prêmio, entre os dois neutro). Losango: o que o simulador previu com as premissas do quadro acima. Desde mar/2025 todos os meses foram de desconto ou neutro; os meses de prêmio são de 2024. Clique num mês para o detalhe.</p>
      <details class="rec"><summary id="rk-tt-faixa">Como a faixa 10–90% é calculada</summary><svg id="rk-faixa" viewBox="0 0 1040 150" role="img" aria-label="Erros do backtest usados na faixa" style="width:100%;height:auto"></svg><p class="leg" id="rk-leg-faixa"></p></details></section>
    <section class="secao">${sec("3", "Resultado por antecedência")}
      <div class="rolagem"><table class="tab" id="rk-metr"></table></div>
      <p class="leg">“Só DECOMP” é o erro de supor PLD = DECOMP: o ganho do simulador é a diferença. Não houve mês de prêmio no período, então ainda não há como medir o acerto quando o simulador prevê prêmio. Clique numa linha para ver os meses dessa antecedência.</p>
      <details class="rec"><summary>Onde errou: premissas na RV0 × o que aconteceu</summary>
        <div class="barra-f" style="margin-bottom:8px">${filtro("Tipo de dia", niv("hdt", TIPOS.map(([t, nm]) => [t, nm]), UI.hdT, "Tipo de dia"))}</div>
        <div class="legenda"><span><i class="l" style="border-color:var(--accent)"></i>Realizado no mês</span><span><i style="background:transparent;border:2px solid var(--rk-ponta);border-radius:50%;width:9px;height:9px"></i>Premissa na RV0 do mês (janela de 14 dias)</span><span><i class="t" style="border-color:var(--ink-3)"></i>DECOMP médio do mês</span></div>
        <div class="g3"><div class="graf"><div class="ttl"><b>Horas do vale no piso</b><span>de 8</span></div><svg id="rk-hd-piso" viewBox="0 0 360 190" role="img" aria-label="Horas do vale no piso por mês"></svg></div>
          <div class="graf"><div class="ttl"><b>Desconto das outras horas</b><span>% do espaço</span></div><svg id="rk-hd-fora" viewBox="0 0 360 190" role="img" aria-label="Desconto das outras horas por mês"></svg></div>
          <div class="graf"><div class="ttl"><b>Preço da ponta</b><span>R$/MWh</span></div><svg id="rk-hd-ponta" viewBox="0 0 360 190" role="img" aria-label="Preço da ponta por mês"></svg></div></div>
        <div class="rolagem rola-alta" style="margin-top:10px"><table class="tab" id="rk-hd-t"></table></div><p class="leg" id="rk-leg-hd" style="margin-top:8px"></p></details></section>
    <section class="secao">${sec("4", "Metodologia: como o PLD médio do mês é simulado a partir do DECOMP", "rk-met")}
      <p class="sub">Modelo ${esc(D.estado.modelo)} (v1 simplificada, desconto único), em uso desde 19/10/2026: o desconto das outras horas passou a ser um número só para os três tipos de dia (D087). O simulador não tenta prever o DESSEM do zero: parte do DECOMP médio que a mesa espera e estima quanto o PLD horário vai se afastar dele, olhando o que o DESSEM fez nas últimas semanas.</p>
      <div class="doc" id="rk-doc"></div></section>
    ${avisoPe}`;
  pintaBt(); tabMetr(); onde(); metodologia();
  area.addEventListener("click", e => {
    const tr = e.target.closest("tr[data-h]"); if (tr) { UI.hF = +tr.dataset.h; marcaNiv(area, "hf", UI.hF); pintaBt(); document.getElementById("rk-bt-s").scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    const b = e.target.closest("[data-nv]"); if (!b) return;
    const g = b.dataset.nv, v = b.dataset.v;
    if (g === "hf") { UI.hF = +v; marcaNiv(area, g, v); pintaBt(); } else if (g === "hdt") { UI.hdT = v; marcaNiv(area, g, v); onde(); }
    Hub.prepara(area);
  });
  area.querySelectorAll("[data-ircap]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); document.getElementById("rk-cap-" + a.dataset.ircap).scrollIntoView({ behavior: "smooth", block: "start" }); }));
}
function pintaBt() {
  const svg = document.getElementById("rk-bt"); if (!svg) return; svg.replaceChildren();
  marcaNiv(document, "hf", UI.hF);
  const hS = UI.hF, rows = D.backtest.filter(r => r.h === hS).sort((a, b) => (a.mes < b.mes ? -1 : 1)), an = ante(hS);
  const w = 760, h = 300, m = { l: 40, r: 8, t: 14, b: 44 }, vals = rows.flatMap(r => [r.delta_real, r.delta_prev]);
  const ax = eixo(Math.min(-10, ...vals), Math.max(10, ...vals), 6), y = v => m.t + (h - m.t - m.b) * (1 - (v - ax.a) / (ax.b - ax.a)), bw = (w - m.l - m.r) / rows.length, x = i => m.l + (i + 0.5) * bw;
  const i0 = rows.findIndex(r => r.mes >= "2025-03");
  if (i0 > 0) { S(svg, "rect", { x: x(i0) - bw / 2, y: m.t, width: w - m.r - (x(i0) - bw / 2), height: h - m.t - m.b, fill: "var(--vazio)", opacity: 0.35 }); S(svg, "text", { x: x(i0) - bw / 2 + 4, y: m.t + 10 }, "regime atual (desde mar/25)"); }
  S(svg, "rect", { x: m.l, y: y(5), width: w - m.l - m.r, height: y(-5) - y(5), fill: "var(--vazio)", opacity: 0.9 });
  ax.t.forEach(t => { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), stroke: t === 0 ? "var(--ink-3)" : "var(--rule)" }); S(svg, "text", { x: m.l - 6, y: y(t) + 3, "text-anchor": "end" }, sn(t)); });
  rows.forEach((r, i) => {
    S(svg, "rect", { x: x(i) - bw * 0.32, y: y(Math.max(0, r.delta_real)), width: bw * 0.64, height: Math.max(1, Math.abs(y(r.delta_real) - y(0))), fill: CORDIR[r.direcao_real], rx: 2, opacity: 0.85 });
    const yp = y(r.delta_prev); S(svg, "rect", { x: x(i) - 4, y: yp - 4, width: 8, height: 8, fill: "var(--ink)", stroke: "var(--surface)", "stroke-width": 1.2, transform: `rotate(45 ${x(i)} ${yp})` });
    const ok = r.direcao_prevista === r.direcao_real;
    S(svg, "text", { x: x(i), y: h - m.b + 14, "text-anchor": "middle", class: "forte", style: `fill:${ok ? "var(--accent)" : "var(--desce)"}` }, ok ? "✓" : "✗");
    const mm = +r.mes.slice(5, 7); if (mm === 1 || i === 0) S(svg, "text", { x: x(i), y: h - 6, "text-anchor": "middle", class: "forte" }, rot(r.mes)); else if (mm % 3 === 1) S(svg, "text", { x: x(i), y: h - 6, "text-anchor": "middle" }, MES[mm - 1]);
    const txt = `<b>${rotLongo(r.mes)}</b> · previsão com ${an} de antecedência<br>DECOMP ${n(r.decomp, 1)} · PLD oficial ${n(r.real, 1)} · previsto ${n(r.prev, 1)}<br>desvio que aconteceu ${sn(r.delta_real, 1)} (${DIR[r.direcao_real].toLowerCase()}) · previsto ${sn(r.delta_prev, 1)} (${DIR[r.direcao_prevista].toLowerCase()})<br>${ok ? "direção certa" : "direção errada"} · erro no PLD ${sn(r.erro, 1)}`;
    const a = S(svg, "rect", { x: x(i) - bw / 2, y: m.t, width: bw, height: h - m.t - m.b + 18, class: "hit" });
    Hub.dicaEm(a, txt); setK(a, () => Hub.detalhe(`${rotLongo(r.mes)} · ${an}`, `<dl><dt>DECOMP médio</dt><dd>${n(r.decomp, 1)}</dd><dt>PLD oficial</dt><dd>${n(r.real, 1)}</dd><dt>Previsto</dt><dd>${n(r.prev, 1)}</dd><dt>Erro (previsto − oficial)</dt><dd>${sn(r.erro, 1)}</dd><dt>Desvio real · previsto</dt><dd>${sn(r.delta_real, 1)} · ${sn(r.delta_prev, 1)}</dd><dt>Direção real · prevista</dt><dd>${DIR[r.direcao_real]} · ${DIR[r.direcao_prevista]}</dd></dl><p class="leg">${ok ? "Direção certa." : "Direção errada."} Backtest fora da amostra, com o DECOMP realizado do mês.</p>`));
  });
  const cls = ["desconto", "neutro", "prêmio"];
  document.getElementById("rk-mat").innerHTML = `<thead><tr><th>Previu ↓ · veio →</th>${cls.map(c => `<th class="n">${DIR[c]}</th>`).join("")}</tr></thead><tbody>` + cls.map(p => { const lin = rows.filter(r => r.direcao_prevista === p), tot = lin.length;
    return `<tr><th>${DIR[p]}<span class="sm" style="text-align:left">${tot} ${tot === 1 ? "vez" : "vezes"}</span></th>` + cls.map(v => { const k = lin.filter(r => r.direcao_real === v).length; return `<td class="n${p === v && k ? " ok" : ""}"><b>${k}</b><span class="sm">${tot ? pct(k / tot) : "—"}</span></td>`; }).join("") + "</tr>"; }).join("") + "</tbody>";
  const certos = rows.filter(r => r.direcao_prevista === r.direcao_real).length, prs = rows.filter(r => r.direcao_real === "prêmio");
  document.getElementById("rk-leg-mat").textContent = `${rot(rows[0].mes)}–${rot(rows.at(-1).mes)}, ${rows.length} meses, ${an} de antecedência. Linhas: o que o simulador previu; colunas: o que veio. Na diagonal, os acertos (${certos} de ${rows.length}). Meses em que veio prêmio: ${prs.length}${prs.length ? ` (${prs.map(r => rot(r.mes)).join(", ")}), dos quais o simulador previu prêmio em ${prs.filter(r => r.direcao_prevista === "prêmio").length}` : ""}.`;
  document.querySelectorAll("#rk-metr tbody tr").forEach(tr => tr.classList.toggle("dest", +tr.dataset.h === hS));
  faixa();
}
function faixa() {
  const svg = document.getElementById("rk-faixa"); if (!svg) return; svg.replaceChildren();
  const HF = UI.hF, rs = D.backtest.filter(r => r.h === HF && r.mes >= "2025-03").sort((a, b) => a.erro - b.erro), e = D.confianca.find(r => r.h === HF);
  const w = 1040, h = 150, m = { l: 20, r: 20, t: 34, b: 30 }, ax = eixo(Math.min(...rs.map(r => r.erro), e.erro_p10), Math.max(...rs.map(r => r.erro), e.erro_p90), 10);
  const x = v => m.l + (w - m.l - m.r) * (v - ax.a) / (ax.b - ax.a), yb = h - m.b;
  S(svg, "rect", { x: x(e.erro_p10), y: m.t - 6, width: x(e.erro_p90) - x(e.erro_p10), height: yb - m.t + 6, fill: "var(--faixa)" });
  ax.t.forEach(t => { S(svg, "line", { x1: x(t), x2: x(t), y1: m.t - 6, y2: yb, stroke: t === 0 ? "var(--ink-3)" : "var(--rule)" }); S(svg, "text", { x: x(t), y: h - 10, "text-anchor": "middle" }, sn(t)); });
  [[e.erro_p10, "p10 " + sn(e.erro_p10, 1)], [e.erro_p90, "p90 " + sn(e.erro_p90, 1)]].forEach(([v, t]) => { S(svg, "line", { x1: x(v), x2: x(v), y1: m.t - 10, y2: yb, stroke: "var(--accent)", "stroke-width": 1.6 }); S(svg, "text", { x: x(v), y: m.t - 14, "text-anchor": "middle", class: "forte" }, t); });
  const nv = {}; rs.forEach(r => { const k = Math.round(x(r.erro) / 9); nv[k] = (nv[k] || 0) + 1; const yy = yb - 10 - (nv[k] - 1) * 11;
    Hub.dicaEm(S(svg, "circle", { cx: x(r.erro), cy: yy, r: 4.5, fill: "var(--ink)", stroke: "var(--surface)", "stroke-width": 1.5 }), `<b>${rotLongo(r.mes)}</b> · ${ante(HF)}<br>DECOMP ${n(r.decomp, 1)} → previsto ${n(r.prev, 1)}<br>oficial ${n(r.real, 1)} · erro ${sn(r.erro, 1)}`); });
  document.getElementById("rk-tt-faixa").textContent = `Como a faixa 10–90% é calculada (${ante(HF)} de antecedência)`;
  document.getElementById("rk-leg-faixa").textContent = `Cada ponto é um mês do backtest fora da amostra (mar/2025–set/2026, ${rs.length} meses): erro = previsto − PLD oficial, em R$/MWh, na mesma antecedência. A faixa do simulador vai de PLD previsto − p90 (${sn(e.erro_p90, 1)}) a PLD previsto − p10 (${sn(e.erro_p10, 1)}): se o erro do mês repetir o histórico, o oficial cai nela 8 em 10 vezes. Com ${rs.length} meses, p10 e p90 são quase o 2º menor e o 2º maior erro. É em R$ fixos: tem o mesmo tamanho com o DECOMP a 60 ou a 380, e não depende da direção prevista.`;
}
function tabMetr() {
  document.getElementById("rk-metr").innerHTML = `<thead><tr><th>Antecedência</th><th class="n">Erro médio<span class="sm">R$/MWh</span></th><th class="n">Só DECOMP<span class="sm">erro, R$/MWh</span></th><th class="n">Viés<span class="sm">+ = previu acima</span></th><th class="n">Direção certa</th><th class="n">Previu desconto → veio desconto</th><th class="n">Faixa 10–90%<span class="sm">erro p10 a p90</span></th></tr></thead><tbody>` +
    D.desempenho.map(r => { const k = D.confianca.find(x => x.h === r.h && x.direcao_prevista === "desconto"), e = D.confianca.find(x => x.h === r.h);
      return `<tr data-h="${r.h}" class="${r.h === UI.hF ? "dest" : ""}" style="cursor:pointer"><th>${ante(r.h)}</th><td class="n"><b>${n(r.erro, 1)}</b></td><td class="n">${n(r.dec, 1)}</td><td class="n">${sn(r.vies, 1)}</td><td class="n">${pct(r.dir)}</td><td class="n">${k ? `${pct(k.acerto)} (${k.meses})` : "—"}</td><td class="n">${sn(e.erro_p10, 1)} a ${sn(e.erro_p90, 1)}</td></tr>`; }).join("") + "</tbody>";
}
function onde() {
  const T = UI.hdT, pm = ultMes(), nomeT = TIPOS.find(x => x[0] === T)[1];
  const rows = (D.premissas_mensal[T] || []).slice().sort((a, b) => (a.mes < b.mes ? -1 : 1)).filter(r => r.mes < pm && r.rv0_horas_piso != null), xs = rows.map(r => r.mes);
  const dica = mm => { const r = rows.find(x => x.mes === mm); return `<b>${rotLongo(mm)}</b> · ${nomeT}, ${r.dias} dias<br>DECOMP médio ${n(r.decomp, 0)} · espaço ${n(r.espaco, 0)}<br>horas do vale no piso: RV0 ${n(r.rv0_horas_piso, 1)} → real ${n(r.horas_piso, 1)}<br>outras horas: RV0 ${sn(r.rv0_frac_fora * 100, 0)}% → real ${sn(r.frac_fora * 100, 0)}%<br>ponta: RV0 R$ ${n(r.rv0_ponta, 0)} → real R$ ${n(r.ponta_media, 0)}<br><small>RV0 rodada em ${dataBr(r.rv0)}</small>`; };
  const graf = (suf, colR, colV, fmt, y0, y1, comD) => {
    const g = linhas(document.getElementById(`rk-hd-${suf}`), { w: 360, h: 190, ml: 40, mr: 8, xs, y0, y1, nt: 4, fmtY: fmt, centro: true, rotX: rotM3, dica,
      series: [...(comD ? [{ cor: "var(--ink-3)", larg: 1.3, tracejado: true, pts: rows.map(r => [r.mes, r.decomp]) }] : []), { cor: "var(--accent)", larg: 2, pts: rows.map(r => [r.mes, r[colR]]) }, { cor: "transparent", larg: 0, pts: rows.map(r => [r.mes, r[colV]]) }] });
    if (!g) return; const svg = document.getElementById(`rk-hd-${suf}`);
    rows.forEach(r => { if (r[colV] != null) S(svg, "circle", { cx: g.x(r.mes), cy: g.y(r[colV]), r: 3.2, fill: "none", stroke: "var(--rk-ponta)", "stroke-width": 1.6, "pointer-events": "none" });
      if (r[colR] != null) S(svg, "circle", { cx: g.x(r.mes), cy: g.y(r[colR]), r: 2.4, fill: "var(--accent)", "pointer-events": "none" }); });
  };
  graf("piso", "horas_piso", "rv0_horas_piso", v => n(v, 1), 0, 8);
  graf("fora", "frac_fora", "rv0_frac_fora", v => sn(v * 100, 0) + "%", -0.5, 0.2);
  graf("ponta", "ponta_media", "rv0_ponta", v => n(v, 0), 0, null, true);
  document.getElementById("rk-hd-t").innerHTML = `<thead><tr><th>Mês</th><th class="n">Dias</th><th class="n">DECOMP</th><th class="n">Horas no piso<span class="sm">RV0 → real</span></th><th class="n">Outras horas<span class="sm">RV0 → real</span></th><th class="n">Ponta R$<span class="sm">RV0 → real</span></th></tr></thead><tbody>` +
    rows.slice().reverse().map(r => `<tr><th>${rot(r.mes)}</th><td class="n">${r.dias}</td><td class="n">${n(r.decomp, 0)}</td><td class="n">${n(r.rv0_horas_piso, 1)} → ${n(r.horas_piso, 1)}</td><td class="n">${sn(r.rv0_frac_fora * 100, 0)}% → ${sn(r.frac_fora * 100, 0)}%</td><td class="n">${n(r.rv0_ponta, 0)} → ${n(r.ponta_media, 0)}</td></tr>`).join("") + "</tbody>";
  document.getElementById("rk-leg-hd").textContent = `${nomeT}. Linha: o que aconteceu no mês. Anel: o que o simulador usaria na rodada da RV0 do mês (média dos ${D.janela_padrao} dias anteriores), ou seja, a premissa da previsão de 1 mês. Na ponta, o anel é o DECOMP realizado do mês mais o prêmio da janela: separa o erro da premissa do erro do DECOMP. Só meses encerrados.`;
}
function metodologia() {
  const el = document.getElementById("rk-doc"); if (!el) return;
  // exemplo recalculado agora com a conta do app: novembro de 2026 (ou o mês padrão) com DECOMP 150 e as premissas padrão
  const c = SIM.cal.find(x => x.mes === "2026-11") || SIM.cal[SIM.mesI], Dm = 150, jan = String(D.janela_padrao), j = D.premissas_janelas[jan];
  const st = { prem: simCopiaJan(jan), fix: simFixVazio(), pct: 0, estr: SIM.estr }, pr = simPremios("ponta", Dm, st);
  const r = SIM.CONTA.somar(c, Dm, t => st.prem[t], t => pr[t]), f = st.prem["útil"].frac_fora, outras = Math.max(Dm + f * (Dm - c.piso), c.piso);
  const exT = `<div class="rolagem"><table class="tab"><thead><tr><th>Tipo de dia</th><th class="n">Parte do mês</th><th class="n">n (vale no piso)</th><th class="n">f</th><th class="n">Outras horas</th><th class="n">Prêmio da ponta</th><th class="n">Ponta</th><th class="n">PLD do dia</th></tr></thead><tbody>${TIPOS_SIM.map(([t, col, nm]) => { const d = r.porTipo[t]; return `<tr><th>${nm}</th><td class="n">${pct(c[col])}</td><td class="n">${n(st.prem[t].horas_piso, 1)}</td><td class="n">${sn(f * 100, 1)}%</td><td class="n">${n(d.outras_horas, 1)}</td><td class="n">${sn(pr[t], 0)}</td><td class="n">${n(d.preco_ponta, 1)}</td><td class="n"><b>${n(d.pld, 1)}</b></td></tr>`; }).join("")}
    <tr class="dest"><th>Mês</th><td colspan="6" class="n">${TIPOS_SIM.map(([t, col]) => `${n(c[col], 3)} × ${n(r.porTipo[t].pld, 1)}`).join(" + ")}</td><td class="n"><b>${n(r.pld, 1)}</b></td></tr></tbody></table></div>`;
  const caps = [
    ["A pergunta", `<p>Dado o DECOMP médio de um mês, o PLD médio desse mês, formado hora a hora pelo DESSEM, vai sair abaixo (desconto), perto (neutro) ou acima (prêmio) do DECOMP, e quanto? O desvio do mês é a diferença entre as duas médias no mês civil:</p>
      <div class="eq">Δ = PLD DESSEM médio do mês civil − DECOMP médio do mês civil<br>DECOMP médio = PLD semanal da revisão vigente em cada dia (com limites), ponderado pelos dias<br>direção: desconto se Δ &lt; −5 · neutro de −5 a +5 · prêmio se Δ &gt; +5 (R$/MWh)</div>
      <p>O foco é o mês seguinte (M+1). Mais longe que isso, o que move o desvio (piso no vale, preço da ponta) muda mais rápido do que qualquer janela consegue acompanhar. O hub permite simular os outros meses do calendário, com a confiança medida na antecedência correspondente.</p>`],
    ["Dados", `<div class="rolagem"><table class="tab"><thead><tr><th>Dado</th><th>Fonte</th><th>Uso</th></tr></thead><tbody>
      <tr><th>PLD horário</th><td style="white-space:normal">CCEE, publicado. Dias com deck e ainda sem publicação: calculado do CMO do deck do DESSEM pela regra oficial (D048; diferença máxima de R$ 0,01 em 960 horas conferidas)</td><td>Realizado e premissas</td></tr>
      <tr><th>DECOMP</th><td style="white-space:normal">Decks da CCEE: PLD semanal de cada revisão, com o piso e o teto do ano</td><td style="white-space:normal">DECOMP vigente de cada dia e média do mês</td></tr>
      <tr><th>Decks do DESSEM</th><td style="white-space:normal">CCEE (resultados e entradas)</td><td style="white-space:normal">Tipo de dia (feriado = dia de semana sem patamar pesado), demanda e renovável</td></tr>
      <tr><th>Limites do PLD</th><td>CCEE, por ano</td><td style="white-space:normal">Piso de cada mês (2027 ainda sem publicação: usa o último)</td></tr></tbody></table></div>
      <p class="leg">O CMO e o balanço do ONS não entram: o PLD é calculado pela CCEE com os próprios decks, e é isso que o simulador reproduz.</p>`],
    ["Definições", `<dl class="glos"><dt>Vale</dt><dd>Horas de 08h a 15h (8 horas por dia; D054). É onde o PLD vai ao piso quando sobra água e sol.</dd><dt>Ponta</dt><dd>Horas de 18h a 21h (4 horas). É onde aparecem os preços altos.</dd>
      <dt>Outras horas</dt><dd>As 20 horas fora da ponta que não estão no piso: o vale fora do piso e as demais horas (00h–07h, 16h–17h, 22h–23h).</dd><dt>Tipo de dia</dt><dd>Útil, sábado, domingo/feriado. Tudo é calculado por tipo de dia e recombinado pelo calendário do mês.</dd>
      <dt>Espaço</dt><dd>DECOMP − piso: o máximo que uma hora pode cair abaixo do DECOMP. Com o DECOMP no piso, o espaço é zero e não há desconto possível.</dd><dt>Janela</dt><dd>Os 14 dias antes da data da previsão (padrão; o hub permite ${Object.keys(D.premissas_janelas).filter(x => /^\d+$/.test(x)).join(", ")} dias).</dd></dl>`],
    ["Passo a passo", `<p>Três premissas por tipo de dia, um dia típico para cada tipo e a média pelo calendário do mês.</p>
      <p><b>1 · Horas do vale no piso (n).</b> Média, nos dias da janela, de quantas das 8 horas do vale ficaram no piso. É conjuntural: segue a hidrologia e o acoplamento entre submercados das últimas semanas.</p><div class="eq">n<sub>tipo</sub> = horas do vale no piso / dias do tipo, na janela de 14 dias</div>
      <p><b>2 · Desconto das outras horas (f).</b> Quanto as outras horas ficam abaixo do DECOMP, em fração do espaço. É estrutural, por isso vem da média dos 12 meses encerrados, não da janela. É um número só para os três tipos de dia (D087): por tipo, o desconto é diferente (hoje útil ${sn(D.ref_fora_tipo ? D.ref_fora_tipo["útil"].valor * 100 : null, 0)}%, sábado ${sn(D.ref_fora_tipo ? D.ref_fora_tipo["sábado"].valor * 100 : null, 0)}%, domingo/feriado ${sn(D.ref_fora_tipo ? D.ref_fora_tipo["domingo/feriado"].valor * 100 : null, 0)}%), mas o número único acertou igual ou melhor no backtest. Meses com o DECOMP no piso ficam de fora.</p>
      <div class="eq">f<sub>mês</sub> = média(PLD − DECOMP) / máx(média(DECOMP − piso), 20) nas outras horas do mês<br>f = média de f<sub>mês</sub> nos 12 meses encerrados com espaço ≥ R$ 20 (hoje ${sn(D.ref_fora.todos.valor * 100, 1)}%, ${rot(D.ref_fora.todos.de)}–${rot(D.ref_fora.todos.ate)})</div>
      <p><b>3 · Preço da ponta.</b> A conta usa o prêmio da ponta sobre o DECOMP, medido na janela; o usuário vê e pode editar o preço (DECOMP + prêmio). O prêmio é o que persiste: o preço da ponta sobe e desce com o DECOMP (ponta ≈ 1,02 × DECOMP + 67 nos dias úteis desde 2025, correlação 0,62), enquanto o prêmio quase não depende dele (correlação 0,02). Usar o preço da janela direto piorou o erro do mês de 15,8 para 19,7 R$/MWh (D058).</p>
      <div class="eq">prêmio<sub>tipo</sub> = média(PLD − DECOMP do dia) nas horas de 18h a 21h da janela<br>ponta<sub>tipo</sub> = máx(D + prêmio<sub>tipo</sub>, piso)</div>
      <p><b>4 · Dia típico e mês.</b> Com o DECOMP médio D informado e o piso P do ano, cada tipo de dia vira um dia típico; o mês é a média pelo calendário, com os feriados nacionais. Nenhuma hora fica abaixo do piso. A contribuição de cada grupo (vale no piso, outras horas, ponta) é a mesma conta separada por parcela: são as colunas “No mês” e “Peso” do simulador.</p>
      <div class="eq">outras = máx(D + f × (D − P), P)<br>PLD do dia<sub>tipo</sub> = [ n<sub>tipo</sub> × P + (20 − n<sub>tipo</sub>) × outras + 4 × ponta<sub>tipo</sub> ] / 24<br>PLD do mês = máx( Σ<sub>tipo</sub> parte do mês<sub>tipo</sub> × PLD do dia<sub>tipo</sub> , P )</div>`],
    [`Exemplo: ${rotLongo(c.mes)} com DECOMP ${Dm}`, `<p>Recalculado agora com a conta do app e as premissas padrão (janela de ${jan} dias, ${dataBr(j.inicio)} a ${dataBr(j.fim)}), piso R$ ${n(c.piso, 2)}. Desconto das outras horas f = ${sn(f * 100, 1)}%, o mesmo nos três tipos.</p>${exT}
      <div class="eq">Outras horas: ${Dm} ${f < 0 ? "−" : "+"} ${n(Math.abs(f), 3)} × (${Dm} − ${n(c.piso, 2)}) = ${n(outras, 1)}<br>Mês: ${n(r.pld, 1)} → ${DIR[classe(r.pld - Dm)].toLowerCase()} de ${sn(r.pld - Dm, 1)} R$/MWh<br>Peso: vale no piso ${sn(r.vpiso, 1)} · outras horas ${sn(r.fora, 1)} · ponta ${sn(r.ponta, 1)}</div>
      <p class="leg">Na metodologia do app (premissas de 13/10/2026, janela de 30/09 a 13/10), o mesmo mês dava 132,0 (desconto de −18,0). A diferença vem só das premissas da janela, que andaram.</p>`],
    ["Sensibilidade de ponta", `<p>Para responder “e se a ponta dos dias úteis ficar em R$ X durante p% do mês?”. Nos outros dias úteis a ponta fica na premissa; sábados, domingos e feriados não mudam. Como o PLD do dia é linear no preço da ponta, a mistura é exata:</p>
      <div class="eq">PLD com sensibilidade = máx( (1 − p) × PLD previsto + p × PLD com a ponta do dia útil em X, P )<br>efeito ≈ p × 4/24 × parte de dias úteis × (X − ponta da premissa)</div>
      <p>O padrão é ${D.sensibilidade.pct}% dos dias úteis com a ponta no percentil 90 das horas de ponta do mês corrente (hoje R$ ${n(D.sensibilidade.preco, 0)}, ${rot(D.sensibilidade.mes)}). O hub mostra, para calibrar o p, em quantos dias úteis dos últimos 12 meses a ponta ficou nesse preço ou acima, e as médias móveis de 7, 14, 30 e 60 dias do preço da ponta com a média dos 12 meses.</p>`],
    ["Antecedência, confiança e faixa", `<dl class="glos"><dt>Antecedência</dt><dd>1 mês se a RV0 do mês já saiu; senão 1 + as RV0 ainda não publicadas até a do mês. É o lado conservador (D057).</dd>
      <dt>Confirmou</dt><dd>Das vezes em que o backtest previu essa direção nessa antecedência, quantas aconteceram.</dd>
      <dt>Faixa 10–90%</dt><dd>PLD previsto − p90 do erro até PLD previsto − p10 do erro, com os erros do backtest de mar/2025 a set/2026 na mesma antecedência. Em M+1: erro de ${sn(D.confianca.find(x => x.h === 1).erro_p10, 1)} a ${sn(D.confianca.find(x => x.h === 1).erro_p90, 1)}. É em R$ fixos e não depende da direção.</dd></dl>`],
    ["Como foi testado", `<p>O backtest simula alguém na rodada da RV0 do mês-alvo (M+1) ou de meses anteriores (M+2 a M+6), de julho de 2024 a setembro de 2026. Do mês-alvo só entram o DECOMP médio realizado e o calendário. Toda premissa vem de dias ou meses anteriores à data. A janela de 14 dias e a forma de cada premissa foram escolhidas comparando alternativas nos mesmos meses: essa comparação é dentro da amostra.</p>
      <div class="rolagem"><table class="tab"><thead><tr><th>Erro médio do PLD do mês (R$/MWh)</th><th class="n">M+1</th><th class="n">M+2</th><th class="n">M+3</th></tr></thead><tbody>
        <tr><th>mar/2025–set/2026 (19 meses)</th>${[1, 2, 3].map(h => `<td class="n">${n(D.desempenho.find(x => x.h === h).erro, 1)}</td>`).join("")}</tr>
        <tr><th>jul/2024–set/2026 (27 meses)</th><td class="n">12,4</td><td class="n">17,7</td><td class="n">24,0</td></tr>
        <tr><th>Referência: PLD = DECOMP</th>${[1, 2, 3].map(h => `<td class="n">${n(D.desempenho.find(x => x.h === h).dec, 1)}</td>`).join("")}</tr>
        <tr><th>Direção certa (mar/2025–set/2026)</th>${[1, 2, 3].map(h => `<td class="n">${pct(D.desempenho.find(x => x.h === h).dir)}</td>`).join("")}</tr></tbody></table></div>
      <div class="rolagem"><table class="tab"><thead><tr><th>Pergunta</th><th>Resultado (erro médio do mês, mar/2025–set/2026)</th><th>Tipo</th></tr></thead><tbody>
        ${[["Quatro premissas ou três?", "Empatam em todos os horizontes (M+1 15,8 × 15,8); ficou com três (R45)", "Fora da amostra"],
          ["Horas no piso numa conta só (20 horas)?", "Pior a partir de M+2 (24,1 → 30,6): fora do vale o piso é raro e não persiste (R44, R45)", "Fora da amostra"],
          ["Desconto das outras horas: janela ou média longa?", "Média dos 12 meses melhor em todos os horizontes (M+1 15,8 → 14,5; M+2 24,1 → 20,8) (R46)", "Fora da amostra"],
          ["Desconto: um número ou um por tipo de dia?", "Um número igual ou melhor em todos os horizontes (M+1 14,5 → 13,7; M+2 20,8 → 20,0; M+3 25,3 → 24,4) (R51)", "Fora da amostra"],
          ["Horas no piso: janela ou média longa?", "Janela de 14 dias a melhor em M+1 (14,5); médias longas erram para cima (R47)", "Fora da amostra"],
          ["Ponta: preço ou prêmio?", "Prêmio (15,8) melhor que o preço da janela (19,7) (D058)", "Fora da amostra"],
          ["Ponta: qual janela?", "Isolando a ponta: 14 dias a melhor em M+1 (5,5), média de 12 meses a melhor em M+2 (6,3); mantida a de 14 dias (R48)", "Oráculo / dentro da amostra"],
          ["Qual janela de dias?", "M+1: 7 dias 16,0 · 14 dias 15,8 · 30 dias 19,4 · 60 dias 18,8", "Dentro da amostra"]].map(([a, b, t]) => `<tr><th style="white-space:normal">${a}</th><td style="white-space:normal">${b}</td><td>${t}</td></tr>`).join("")}</tbody></table></div>`],
    ["Decisões", `<div class="rolagem"><table class="tab"><thead><tr><th>ID</th><th>Decisão</th><th>Motivo</th><th>Situação</th></tr></thead><tbody>${[
      ["D017", "Desvio = PLD DESSEM médio − DECOMP médio do mês civil, com limites", "É o que a mesa compara", "Decidido"], ["D031", "Simulador v1: premissas recentes por tipo de dia aplicadas ao DECOMP informado", "Simples e melhor que as alternativas testadas", "Decidido"],
      ["D048", "Dias sem PLD publicado: calculado do deck pela regra oficial", "Diferença máxima de R$ 0,01", "Decidido"], ["D054", "Vale de 08h a 15h", "08h no piso com mais frequência que 15h", "Decidido"],
      ["D055", "Horas no piso numa conta só", "Pior fora da amostra", "Rejeitada"], ["D057", "Três premissas, janela de 14 dias, um mês por vez, antecedência pela RV0", "Mesma qualidade, mais simples", "Decidido"],
      ["D058", "Ponta em preço para o usuário, prêmio na conta", "Intuitivo sem perder qualidade", "Decidido"], ["D061", "Desconto das outras horas pela média dos 12 meses", "Estrutural; erro menor em todos os horizontes", "Decidido"],
      ["D087", "Desconto das outras horas: um número só para os três tipos de dia", "Uma curva para acompanhar; backtest igual ou melhor", "Decidido"], ["D063", "Sensibilidade de ponta só no dia útil, régua de 5% a 100% (padrão: 5% dos dias no p90 da ponta do mês, D073)", "É onde a ponta pesa", "Decidido"],
      ["D064", "Ponta na janela de 14 dias, com acompanhamento das janelas de 7, 30, 60 dias e 12 meses", "14 dias é o melhor em M+1", "Decidido"], ["—", "Janela de 14 dias", "Escolhida na mesma amostra do backtest", "Em teste"],
      ["Hub", "Submercado escolhido uma vez para a função toda; filtros em botões; resumo com o método no inspetor", "Mais simples de ler; a conta é a mesma", "No hub"]].map(r => `<tr><th>${r[0]}</th><td style="white-space:normal">${r[1]}</td><td style="white-space:normal">${r[2]}</td><td>${r[3]}</td></tr>`).join("")}</tbody></table></div>`],
    ["Limitações", `<ul class="lista"><li><strong>Viradas:</strong> o simulador repete o que aconteceu nas últimas semanas; viradas de regime não são antecipadas (março de 2026: cheia de Belo Monte com o SE acoplado ao Norte, erro de +69).</li>
      <li><strong>Viés:</strong> em M+1 o simulador ficou, em média, ${n(D.desempenho[0].vies, 0)} R$/MWh acima do realizado: com o piso no vale crescendo em 2026, a janela fica atrasada. A ponta, ao contrário, tem sido subestimada.</li>
      <li><strong>DECOMP no piso:</strong> com espaço quase zero, os descontos em % ficam instáveis; por isso o das outras horas vem da média de 12 meses e o hub mostra o efeito em R$.</li>
      <li><strong>Prêmio:</strong> no período testado não houve mês de prêmio: quando o simulador prevê prêmio, ainda não há acerto para mostrar.</li>
      <li><strong>Amostra:</strong> 19 meses no regime atual (27 desde jul/2024). As margens de acerto são de uns ±10 pontos.</li>
      <li><strong>Calendário:</strong> feriados nacionais dos meses ainda sem deck a conferir com o calendário de patamares da CCEE; piso de 2027 ainda não publicado.</li>
      <li><strong>Submercados:</strong> o simulador é só SE/CO; o acompanhamento mostra os quatro.</li></ul>`],
    ["Glossário", `<dl class="glos"><dt>PLD</dt><dd>Preço de Liquidação das Diferenças, calculado pela CCEE a partir do custo marginal dos seus próprios decks, limitado ao piso e ao teto do ano.</dd><dt>DESSEM</dt><dd>Modelo de programação diária, semi-horário; a CCEE usa o DESSEM para o PLD horário.</dd>
      <dt>DECOMP</dt><dd>Modelo semanal, por patamar de carga; a CCEE publica o PLD semanal de cada revisão.</dd><dt>RV0, revisão</dt><dd>Rodadas semanais do DECOMP dentro do mês operativo; a RV0 é a primeira e sai na sexta antes da semana que contém o dia 1º.</dd>
      <dt>Semana operativa</dt><dd>De sábado a sexta.</dd><dt>Piso</dt><dd>PLD mínimo do ano (R$ ${n(SIM.cal[0].piso, 2)} em ${SIM.cal[0].mes.slice(0, 4)}).</dd><dt>Espaço</dt><dd>DECOMP − piso: quanto o preço ainda pode cair.</dd>
      <dt>Prêmio da ponta</dt><dd>Média de PLD − DECOMP do dia nas horas de 18h a 21h.</dd><dt>M+1, M+2</dt><dd>Antecedência da previsão: 1 mês se a RV0 do mês já saiu, e assim por diante.</dd><dt>Deck</dt><dd>Conjunto de arquivos de entrada e saída de uma rodada oficial.</dd></dl>`],
  ];
  el.innerHTML = `<nav aria-label="Capítulos"><span class="rotulo">Capítulos</span>${caps.map((cp, i) => `<a href="#risk/metodologia" data-ircap="${i + 1}">${i + 1} · ${cp[0]}</a>`).join("")}</nav>
    <article>${caps.map((cp, i) => `<section class="cap" id="rk-cap-${i + 1}"><span class="n">${i + 1}</span><div><h2>${cp[0]}</h2>${cp[1]}</div></section>`).join("")}</article>`;
}

/* =====================================================================================================================
   MESA, ALERTAS E REGISTRO
   ===================================================================================================================== */
async function blocoMesa(el) {
  await ler([...K_RES, "dias_nivel", "desvio_mensal"]);
  const u = ultimoDia("SE"), mp = mesParcial("SE"), d = u.med - u.dec;
  const rs = D.dias_nivel.SE.slice(-14).map(linhaNivel), W = 360, H = 92, m = { l: 4, r: 4, t: 6, b: 14 };
  const vmax = Math.max(...rs.flatMap(r => [r.med, r.dec])), vmin = 0, bw = (W - m.l - m.r) / rs.length;
  const x = i => m.l + (i + 0.5) * bw, y = v => m.t + (H - m.t - m.b) * (1 - (v - vmin) / ((vmax - vmin) || 1));
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="PLD médio dos últimos 14 dias e DECOMP vigente">
    ${rs.map((r, i) => `<rect x="${(x(i) - bw * 0.3).toFixed(1)}" y="${y(r.med).toFixed(1)}" width="${(bw * 0.6).toFixed(1)}" height="${Math.max(0.5, y(0) - y(r.med)).toFixed(1)}" rx="1.5" fill="var(--accent)" opacity="${i === rs.length - 1 ? 1 : 0.55}"/>`).join("")}
    <path d="${rs.map((r, i) => `M${(x(i) - bw / 2).toFixed(1)},${y(r.dec).toFixed(1)}L${(x(i) + bw / 2).toFixed(1)},${y(r.dec).toFixed(1)}`).join("")}" stroke="var(--ink)" stroke-width="2" fill="none"/>
    <text x="${m.l}" y="${H - 2}">${dataBr(rs[0].data).slice(0, 5)}</text><text x="${W - m.r}" y="${H - 2}" text-anchor="end">${dataBr(rs.at(-1).data).slice(0, 5)}</text></svg>`;
  let prevT = "Simulador", prev = "—", prevL = "";
  try { const { c, Dm, R } = simPadraoResumo(); prevT = `Simulador ${rot(c.mes)} · DECOMP ${n(Dm)}`; prev = `${n(R.pld_previsto, 1)} · ${DIR[R.direcao].toLowerCase()}`;
    prevL = `${rot(c.mes)}: ${n(R.pld_previsto, 1)}, ${DIR[R.direcao].toLowerCase()} de ${sn(R.desvio, 1)}, faixa 10–90% ${n(R.faixa_10_90[0], 0)} a ${n(R.faixa_10_90[1], 0)}, premissas padrão e DECOMP vigente ${n(Dm)}`; } catch (e) { console.warn(e); }
  el.innerHTML = `<p class="resp">SE/CO ${dataBr(u.data).slice(0, 5)} <span class="num">R$ ${n(u.med, 1)}</span></p>
    <p class="det">${seta(d)}${n(Math.abs(d), 1)} ${d >= 0 ? "acima" : "abaixo"} do DECOMP de ${n(u.dec, 1)} · ${u.hpiso} h do vale no piso${calculado(u.data) ? " · PLD calculado do deck" : ""}</p>
    <div class="mini rk-mini">${svg}<div class="legenda"><span><i style="background:var(--accent)"></i>PLD médio do dia</span><span><i class="l" style="border-color:var(--ink)"></i>DECOMP vigente</span><span>últimos 14 dias</span></div></div>
    <dl class="apoio"><div title="vale ${sn(mp.vale, 1)} · ponta ${sn(mp.ponta, 1)} · demais ${sn(mp.demais, 1)}"><dt>Desvio ${rot(mp.mes)}${mp.parcial ? " até agora" : ""}</dt><dd>${sn(mp.delta, 1)} · ponta ${sn(mp.ponta, 1)}</dd></div><div title="${esc(prevL)}"><dt>${esc(prevT)}</dt><dd>${esc(prev)}</dd></div></dl>`;
}
function alertasRisk() {
  if (!D.referencia || !D.estado) return [];
  const L = [], r0 = ref();
  if (D.calendario) {
    const c0 = D.calendario[0], esp = r0.decomp_vigente - c0.piso;
    if (esp < 20) L.push({ nivel: "alto", texto: `DECOMP vigente de R$ ${n(r0.decomp_vigente, 2)} ${esp < 5 ? "no piso" : "perto do piso"} (${n(c0.piso, 2)}): só há espaço para prêmio; o desconto das outras horas não atua.`, aba: "simulador" });
  }
  if (D.desvio_mensal) { const mp = mesParcial("SE"); if (mp) L.push({ nivel: Math.abs(mp.delta) > 20 ? "alto" : "info", texto: `SE/CO em ${rot(mp.mes)}${mp.parcial ? " até " + dataBr(r0.ultimo_dia).slice(0, 5) : ""}: PLD ${sn(mp.delta, 1)} sobre o DECOMP (vale ${sn(mp.vale, 1)}, ponta ${sn(mp.ponta, 1)}, demais ${sn(mp.demais, 1)}).`, aba: "hoje" }); }
  if (K_RES.every(k => D[k] !== undefined)) {
    try { const { c, R } = simPadraoResumo();
      if (R.alertas.ponta_afastada_da_media_12m) L.push({ nivel: "alto", texto: `Prêmio da ponta útil na janela (${sn(R.premio_ponta.janela["útil"], 0)}) longe da média de 12 meses (${sn(R.premio_ponta.media_12m["útil"], 0)}): a previsão de ${rot(c.mes)} depende disso.`, aba: "simulador" });
      if (SIM.pronto && simEditou()) L.push({ nivel: "alto", texto: "Premissas do simulador editadas: o histórico e a faixa valem para as premissas padrão.", aba: "simulador" });
    } catch (e) { }
  }
  const E = D.estado;
  if (E.calculados) L.push({ nivel: "info", texto: `PLD de ${dataBr(E.calculados[0]).slice(0, 5)} a ${dataBr(E.calculados[1]).slice(0, 5)} calculado do deck do DESSEM pela regra da CCEE: publicação oficial pendente (publicado até ${dataBr(E.ultimo_publicado)}).`, aba: "hoje" });
  L.push({ nivel: "info", quando: `${dataBr(E.gerado_em)} ${E.gerado_em.slice(11, 16)}`, texto: `Rodada do Risk Lab DESSEM: modelo ${E.modelo}, dados até ${dataBr(E.ultimo_deck)}.`, aba: "hoje" });
  return L;
}
Hub.registrar({
  id: "risk", nome: "PLD diário", longo: "Risk Lab DESSEM · PLD diário contra o DECOMP",
  pergunta: "Onde está o PLD do dia contra o DECOMP, e o que esperar do mês?",
  chip: () => { if (!D.desvio_mensal) return ""; const mp = mesParcial("SE"); return mp ? sn(mp.delta, 0) : ""; },
  abas: [
    { id: "hoje", nome: "Hoje e mês", montar: abaHoje },
    { id: "simulador", nome: "Simulador", montar: abaSimulador },
    { id: "perfis", nome: "Perfis", montar: abaPerfis },
    { id: "metodologia", nome: "Desempenho e metodologia", montar: abaDesempenho },
  ],
  bloco: blocoMesa, alertas: alertasRisk, metodologia: "metodologia",
  comando(args) {
    const v = parseNum(args[0]); if (v == null) return false;
    if (Hub.rota().aba !== "simulador") Hub.ir("#risk/simulador");
    setTimeout(() => { const i = document.getElementById("rk-dec"); if (i) { i.value = n(v, 0); i.dispatchEvent(new Event("input", { bubbles: true })); } }, 400);
    return true;
  },
});
ler(K_HOJE).then(() => Hub.alertas()).catch(() => { });
})(this);
