/* funcoes/mkt.js · Mercado (BBCE) no hub · variante 13
 *
 * NÃO EXISTE NO APP: é um EXEMPLO com DADOS FICTÍCIOS, construído a partir das variantes 08/11 (funcoes/mkt.js: mesmo
 * gerador com semente fixa 20261115, 60 dias úteis de histórico, o pregão de hoje até 14:30 e, depois de carregar, um
 * negócio novo a cada 1 a 4 segundos) e da 12 (produtos do dia, intradiário, onde o último está na faixa do dia,
 * negócios por hora). Nada aqui entra nas contas das outras funções. Preferências em localStorage "quantia-13.mkt".
 */
(function (raiz) {
"use strict";
const Hub = raiz.Hub;
if (!Hub) return;
const U = Hub.u, { esc, n, sn, rs, dataBr, eixo, S, ls } = U;

/* ---------------- aleatório com semente e datas (como na 08/11) ---------------- */
function semente(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const RND = semente(20261115);
const gauss = (r = RND) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
const poisson = (lam, r = RND) => { if (lam <= 0) return 0; if (lam > 30) return Math.max(0, Math.round(lam + Math.sqrt(lam) * gauss(r))); const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; };
const escolher = (lista, r = RND) => lista[Math.floor(r() * lista.length)];
const HOJE = "2026-11-15", FERIADOS = new Set(["2026-09-07", "2026-10-12", "2026-11-02"]);
const somaDias = (s, k) => { const t = new Date(s + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };
const ddmm = s => dataBr(s).slice(0, 5);
const DIAS = [];
for (let t = HOJE; DIAS.length < 60;) { t = somaDias(t, -1); const w = new Date(t + "T12:00:00Z").getUTCDay(); if (w !== 0 && w !== 6 && !FERIADOS.has(t)) DIAS.unshift(t); }
DIAS.push(HOJE);
const T = DIAS.length - 1, ABRE = 9 * 3600, FECHA = 18 * 3600, SIM0 = 14 * 3600 + 30 * 60, t0 = performance.now();
const agoraS = () => Math.min(FECHA, SIM0 + (performance.now() - t0) / 1000);
const p2 = v => String(v).padStart(2, "0");
const hms = s => `${p2(Math.floor(s / 3600))}:${p2(Math.floor(s / 60) % 60)}:${p2(Math.floor(s) % 60)}`;
const hm = s => hms(s).slice(0, 5), hh = s => `${p2(Math.floor(s / 3600))}h`;

/* ---------------- produtos e submercados (fictícios) ---------------- */
const PRODS = [
  { id: "M1", rot: "dez/26", h: "M+1", tipo: "Mês", grupo: 0, ent: "01/12/26 a 31/12/26", base: 214, lam: 220, vol: 0.018 },
  { id: "M2", rot: "jan/27", h: "M+2", tipo: "Mês", grupo: 0, ent: "01/01/27 a 31/01/27", base: 222, lam: 45, vol: 0.016 },
  { id: "M3", rot: "fev/27", h: "M+3", tipo: "Mês", grupo: 0, ent: "01/02/27 a 28/02/27", base: 205, lam: 20, vol: 0.015 },
  { id: "T1", rot: "1T27", h: "T+1", tipo: "Trimestre", grupo: 1, ent: "jan/27 a mar/27", base: 212, lam: 24, vol: 0.013 },
  { id: "T2", rot: "2T27", h: "T+2", tipo: "Trimestre", grupo: 1, ent: "abr/27 a jun/27", base: 188, lam: 12, vol: 0.012 },
  { id: "S2", rot: "2S27", h: "S+2", tipo: "Semestre", grupo: 1, ent: "jul/27 a dez/27", base: 248, lam: 6, vol: 0.011 },
  { id: "A1", rot: "Cal 27", h: "A+1", tipo: "Ano", grupo: 2, ent: "jan/27 a dez/27", base: 225, lam: 140, vol: 0.009 },
  { id: "A2", rot: "Cal 28", h: "A+2", tipo: "Ano", grupo: 2, ent: "jan/28 a dez/28", base: 203, lam: 9, vol: 0.007 },
  { id: "A3", rot: "Cal 29", h: "A+3", tipo: "Ano", grupo: 2, ent: "jan/29 a dez/29", base: 192, lam: 1.2, vol: 0.006 },
  { id: "A4", rot: "Cal 30", h: "A+4", tipo: "Ano", grupo: 2, ent: "jan/30 a dez/30", base: 181, lam: 0.35, vol: 0.006 },
  { id: "A5", rot: "Cal 31", h: "A+5", tipo: "Ano", grupo: 2, ent: "jan/31 a dez/31", base: 173, lam: 0.15, vol: 0.005 },
];
const GRUPOS = ["Meses", "Trimestres e semestre", "Anos"];
const PROD = Object.fromEntries(PRODS.map(p => [p.id, p]));
const SUBS = [
  { id: "SE", nome: "Sudeste/Centro-Oeste", mult: 1, spr: 0, cor: "var(--m-se)", prods: PRODS.map(p => p.id) },
  { id: "S", nome: "Sul", mult: 0.22, spr: -4.5, cor: "var(--m-s)", prods: ["M1", "M2", "M3", "T1", "T2", "S2", "A1", "A2", "A3"] },
  { id: "NE", nome: "Nordeste", mult: 0.12, spr: -27, cor: "var(--m-ne)", prods: ["M1", "M2", "T1", "A1", "A2"] },
  { id: "N", nome: "Norte", mult: 0.07, spr: -21, cor: "var(--m-n)", prods: ["M1", "M2", "A1"] },
];
const SUB = Object.fromEntries(SUBS.map(s => [s.id, s]));
const nomeP = (sub, prod) => `${sub} ${PROD[prod].rot}`;
const LOTES = { curto: [1, 2, 3, 5, 5, 5, 10, 10, 10, 15, 20, 25, 30], medio: [1, 2, 3, 5, 5, 10], longo: [0.5, 1, 1, 2, 3, 5] };
const lote = (prod, r) => escolher(["M1", "M2", "T1", "A1"].includes(prod) ? LOTES.curto : ["A3", "A4", "A5"].includes(prod) ? LOTES.longo : LOTES.medio, r);
const arred = v => Math.round(v * 20) / 20;
const fmtMW = v => n(v, Math.abs(v % 1) > 1e-9 ? 1 : 0);
const seta = d => d > 1e-9 ? "▲" : d < -1e-9 ? "▼" : "■";

/* ---------------- histórico fictício ---------------- */
const C = DIAS.map(() => gauss()), JUSTO = {};
PRODS.forEach(p => { const f = [1]; for (let d = 1; d <= T; d++) f[d] = f[d - 1] * Math.exp(p.vol * (0.75 * C[d] + 0.65 * gauss()));
  if (p.id === "M2") f[T] = f[T - 1] * 1.062; const k = p.base / f[T - 1]; JUSTO[p.id] = f.map(v => v * k); });
const NEG = [], POR = {};
let SEQ = 0, VER = 0;
function addNeg(q) { const L = POR[q.sub + "|" + q.prod] || (POR[q.sub + "|" + q.prod] = []); q.dp = L.length ? q.p - L[L.length - 1].p : 0; q.id = ++SEQ; NEG.push(q); L.push(q); VER++; return q; }
(function gerarHistorico() {
  const brutos = [];
  PRODS.forEach(p => SUBS.forEach(s => { if (!s.prods.includes(p.id)) return;
    for (let d = 0; d <= T; d++) {
      let lam = p.lam * s.mult * (0.55 + 0.9 * RND()); if (d === T) lam *= (SIM0 - ABRE) / (FECHA - ABRE); if (p.id === "A5" && d > T - 13) lam = 0;
      const qt = poisson(lam), fim = d === T ? SIM0 : FECHA;
      for (let j = 0; j < qt; j++) { const sec = Math.floor(ABRE + RND() * (fim - ABRE)), fr = (sec - ABRE) / (FECHA - ABRE);
        const justo = JUSTO[p.id][Math.max(0, d - 1)] * (1 - fr) + JUSTO[p.id][d] * fr + s.spr;
        brutos.push({ d, s: sec, prod: p.id, sub: s.id, p: arred(justo * (1 + 0.0028 * gauss())), v: lote(p.id, RND) }); }
    } }));
  brutos.sort((a, b) => a.d - b.d || a.s - b.s).forEach(addNeg);
})();
const CACHE = {};
function est(sub, prod) {
  const k = sub + "|" + prod, c = CACHE[k]; if (c && c.ver === VER) return c;
  const L = POR[k] || [], r = { ver: VER, sub, prod, ult: L[L.length - 1] || null, hoje: [], ant: null, n20: 0, mw20: 0, diasCom: 0, closes: [] };
  let dPrev = -1;
  for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if (q.d === T) { r.hoje.push(q); continue; } if (!r.ant) r.ant = q; if (q.d >= T - 20) { r.n20++; r.mw20 += q.v; } if (q.d !== dPrev) { r.diasCom++; dPrev = q.d; } }
  r.hoje.reverse(); const H = r.hoje;
  r.nHoje = H.length; r.mwHoje = H.reduce((a, q) => a + q.v, 0);
  r.vwap = H.length ? H.reduce((a, q) => a + q.p * q.v, 0) / r.mwHoje : null;
  r.max = H.length ? Math.max(...H.map(q => q.p)) : null; r.min = H.length ? Math.min(...H.map(q => q.p)) : null; r.abre = H.length ? H[0].p : null;
  r.fech = r.ant ? r.ant.p : null; r.var = H.length && r.fech != null ? r.ult.p - r.fech : null; r.varPct = r.var != null ? r.var / r.fech : null;
  r.diasSem = r.ult ? T - r.ult.d : null; if (r.ult && r.ult.d === T) r.diasCom++;
  const porDia = {}; for (let i = L.length - 1; i >= 0 && L[i].d > T - 20; i--) if (porDia[L[i].d] == null) porDia[L[i].d] = L[i].p;
  r.closes = Object.keys(porDia).map(Number).sort((a, b) => a - b).map(d => porDia[d]);
  CACHE[k] = r; return r;
}
const negHoje = () => { const r = []; for (let i = NEG.length - 1; i >= 0 && NEG[i].d === T; i--) r.push(NEG[i]); return r; };
const ultimoNeg = () => NEG[NEG.length - 1];
const fmtVar = (r, curto) => r.var == null ? "■ sem negócio hoje" : `${seta(r.var)} ${sn(r.var, 2)}${curto ? "" : ` (${sn(r.varPct * 100, 1)}%)`}`;
const fmtVarPct = r => r.var == null ? "■ —" : `${seta(r.var)} ${sn(r.varPct * 100, 1)}%`;
const quandoUlt = r => !r.ult ? "nunca" : r.ult.d === T ? hms(r.ult.s) : `${ddmm(DIAS[r.ult.d])} (há ${r.diasSem} ${r.diasSem === 1 ? "dia útil" : "dias úteis"})`;

/* ---------------- tempo real simulado: um gerador; as vistas se inscrevem e saem quando somem da tela ---------------- */
const OUV = new Set(), RVIVO = Math.random, JUSTO_VIVO = {};
SUBS.forEach(s => s.prods.forEach(id => { JUSTO_VIVO[s.id + "|" + id] = JUSTO[id][T] + s.spr; }));
const PESOS = SUBS.flatMap(s => s.prods.map(id => ({ sub: s.id, prod: id, w: PROD[id].lam * s.mult * (id === "A5" ? 0 : 1) }))), PESO_TOT = PESOS.reduce((a, x) => a + x.w, 0);
let encerrado = false;
function novoNegocio() {
  const sec = Math.floor(agoraS()); if (sec >= FECHA) { encerrado = true; return null; }
  let alvo = RVIVO() * PESO_TOT, e = PESOS[0]; for (const x of PESOS) { alvo -= x.w; if (alvo <= 0) { e = x; break; } }
  const k = e.sub + "|" + e.prod, pr = PROD[e.prod]; JUSTO_VIVO[k] *= Math.exp(pr.vol * 0.05 * gauss(RVIVO));
  const L = POR[k] || [], ult = L.length ? L[L.length - 1].p : JUSTO_VIVO[k], u = ultimoNeg();
  return addNeg({ d: T, s: Math.max(sec, u && u.d === T ? u.s : 0), prod: e.prod, sub: e.sub, p: arred(ult + 0.3 * (JUSTO_VIVO[k] - ult) + JUSTO_VIVO[k] * 0.0016 * gauss(RVIVO)), v: lote(e.prod, RVIVO), vivo: true });
}
const ouvir = (el, fn) => OUV.add({ el, fn });
function tique() {
  const q = novoNegocio();
  if (q) OUV.forEach(o => { if (!o.el.isConnected) { OUV.delete(o); return; } try { o.fn(q); } catch (err) { console.error("Mercado", err); } });
  if (!encerrado) setTimeout(tique, 1000 + RVIVO() * 3000);
}
setTimeout(tique, 1500);

/* ---------------- preferências e peças ---------------- */
const INT = { "5m": { seg: 300, rot: "5 min", jan: [["1", "Hoje"], ["2", "2 dias"]] }, "15m": { seg: 900, rot: "15 min", jan: [["1", "Hoje"], ["3", "3 dias"]] },
  "1h": { seg: 3600, rot: "1 h", jan: [["5", "5 dias"], ["10", "10 dias"]] }, "D": { seg: null, rot: "dia", jan: [["20", "20 dias"], ["60", "60 dias"]] } };
const PAD = { sub: "SE", prod: "M1", int: "5m", jan: "1", curSubs: "todos", curTab: "SE", negProd: "todos", negSub: "todos" };
const EST = { ...PAD, ...(ls.json("quantia-13.mkt") || {}) };
const guardar = () => ls.setJson("quantia-13.mkt", EST);
function validar() {
  if (!SUB[EST.sub]) EST.sub = "SE"; if (!SUB[EST.sub].prods.includes(EST.prod)) EST.prod = "M1"; if (!INT[EST.int]) EST.int = "5m";
  if (!INT[EST.int].jan.some(j => j[0] === EST.jan)) EST.jan = INT[EST.int].jan[0][0]; if (!["todos", "SE"].includes(EST.curSubs)) EST.curSubs = "todos";
  if (!SUB[EST.curTab]) EST.curTab = "SE"; if (EST.negProd !== "todos" && !PROD[EST.negProd]) EST.negProd = "todos"; if (EST.negSub !== "todos" && !SUB[EST.negSub]) EST.negSub = "todos";
}
validar();
const sec = (num, t) => `<h2><span class="sn">${num}</span>${t}</h2>`;
const niv = (g, ops, atual, r) => `<span class="niv" role="group" aria-label="${r}">${ops.map(([v, t]) => `<button type="button" data-nv="${g}" data-v="${v}" aria-pressed="${String(atual) === String(v)}">${t}</button>`).join("")}</span>`;
const filtro = (r, html) => `<div class="filtros"><span class="f-rot">${r}</span>${html}</div>`;
const setK = (el, alvo) => { const m = Hub.k(alvo).match(/"([^"]+)"/); el.dataset.k = m[1]; return el; };
const FICT = `<span class="selo-fict">dados fictícios · exemplo</span>`;
const aoVivo = () => `<span class="m-vivo" title="Negócios simulados neste navegador; a fonte prevista é a BBCE"><i class="m-pulso" aria-hidden="true"></i>BBCE · simulado · último <b class="num" data-m-hora>${encerrado ? "pregão encerrado" : hms(ultimoNeg().s)}</b></span>`;
const meta = () => `<p class="meta"><span>Pregão de ${dataBr(HOJE)} (9h às 18h)</span><span>histórico: 60 dias úteis desde ${dataBr(DIAS[0])}</span><span>SE/CO, S, NE e N · R$/MWh · MWm</span>${FICT}</p>`;
function tile(r, v, d, alvo) { return `<div class="tile ${alvo ? "k" : ""}" ${alvo ? Hub.k(alvo) + ' tabindex="0" role="button"' : ""}><span class="r">${r}</span><span class="v">${v}</span><span class="d">${d}</span></div>`; }
function ligaNiv(area, mapa) { area.addEventListener("click", e => { const b = e.target.closest("[data-nv]"); if (!b || !mapa[b.dataset.nv]) return;
  area.querySelectorAll(`[data-nv="${b.dataset.nv}"]`).forEach(x => x.setAttribute("aria-pressed", x.dataset.v === b.dataset.v)); mapa[b.dataset.nv](b.dataset.v); }); }
function spark(vals, w = 70, h = 18) {
  if (vals.length < 2) return `<span class="fraco" style="font-size:0.75rem">${vals.length ? "1 dia" : "sem neg."}</span>`;
  const lo = Math.min(...vals), hi = Math.max(...vals), x = i => 1 + i * (w - 2) / (vals.length - 1), y = v => h - 2 - (h - 4) * (v - lo) / ((hi - lo) || 1);
  return `<svg class="m-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}" fill="none" stroke="var(--ink-2)" stroke-width="1.2"/></svg>`;
}
function pintaHora() { document.querySelectorAll("[data-m-hora]").forEach(h => { h.textContent = encerrado ? "pregão encerrado" : hms(ultimoNeg().s); }); }

/* ---------------- inspetor: produto, candle e negócio ---------------- */
function detProd(sub, prod) {
  const p = PROD[prod], r = est(sub, prod);
  Hub.detalhe(`${nomeP(sub, prod)} · ${p.tipo} ${p.h}`, el => {
    const L = [["Entrega", p.ent], ["Submercado", SUB[sub].nome], ["Último", r.ult ? `${rs(r.ult.p)} · ${quandoUlt(r)}` : "—"], ["Fechamento anterior", r.ant ? `${rs(r.fech)} · ${ddmm(DIAS[r.ant.d])}` : "—"], ["Variação do dia", fmtVar(r)],
      ...(r.nHoje ? [["Faixa de hoje", `${n(r.min, 2)} a ${n(r.max, 2)}`], ["Médio ponderado hoje", rs(r.vwap)]] : []), ["Negócios hoje", `${n(r.nHoje)} · ${fmtMW(r.mwHoje)} MWm`], ["Negócios em 20 dias", `${n(r.n20)} · ${n(r.n20 / 20, 1)} por dia`], ["Dias com negócio (61)", n(r.diasCom)]];
    el.innerHTML = `<dl>${L.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>${r.n20 < 20 ? `<p class="leg"><b>Pouco líquido:</b> ${r.n20} negócios nos 20 dias úteis anteriores; o último preço pode estar velho.</p>` : ""}<h4 style="margin:0;font-size:0.9rem">Candles diários · 20 dias</h4><svg viewBox="0 0 400 150" role="img" aria-label="Candles diários"></svg>`;
    desenharVelas(el.querySelector("svg"), 400, 150, { sub, prod, int: "D", ndias: 20, compacto: true });
    const outros = SUBS.filter(s => s.prods.includes(prod));
    if (outros.length > 1) { const rse = est("SE", prod);
      el.insertAdjacentHTML("beforeend", `<h4 style="margin:0;font-size:0.9rem">Por submercado</h4><div class="rolagem"><table><thead><tr><th>Sub.</th><th class="n">Último</th><th class="n">− SE</th><th class="n">Neg. hoje</th></tr></thead><tbody>${outros.map(s => { const x = est(s.id, prod);
        return `<tr><th>${s.id}</th><td class="n">${x.ult ? n(x.ult.p, 2) : "—"}</td><td class="n">${s.id === "SE" || !x.ult || !rse.ult ? "—" : sn(x.ult.p - rse.ult.p, 2)}</td><td class="n">${n(x.nHoje)}</td></tr>`; }).join("")}</tbody></table></div>`); }
    el.insertAdjacentHTML("beforeend", `<p class="leg">BBCE · simulado: negócios fictícios, instantâneo às ${hms(ultimoNeg().s)}.</p>`);
    Hub.prepara(el);
  });
}
function detVela(sub, prod, int, c, rt) {
  const vw = c.negs.reduce((a, q) => a + q.p * q.v, 0) / c.v;
  Hub.detalhe(`${nomeP(sub, prod)} · ${INT[int].rot} · ${rt}`, `<dl><dt>Abertura</dt><dd>${rs(c.o)}</dd><dt>Máxima</dt><dd>${rs(c.h)}</dd><dt>Mínima</dt><dd>${rs(c.l)}</dd><dt>Fechamento</dt><dd>${rs(c.c)}</dd><dt>Variação no candle</dt><dd>${seta(c.c - c.o)} ${sn(c.c - c.o, 2)}</dd><dt>Volume</dt><dd>${fmtMW(c.v)} MWm</dd><dt>Negócios</dt><dd>${n(c.qt)}</dd><dt>Médio ponderado</dt><dd>${rs(vw)}</dd></dl>
    <div class="rolagem"><table><thead><tr><th>Data e hora</th><th class="n">Preço</th><th class="n">MWm</th></tr></thead><tbody>${c.negs.slice(-40).reverse().map(q => `<tr><td>${ddmm(DIAS[q.d])} ${hms(q.s)}</td><td class="n">${n(q.p, 2)}</td><td class="n">${fmtMW(q.v)}</td></tr>`).join("")}</tbody></table></div>
    <p class="leg">${c.negs.length > 40 ? `Os 40 mais recentes de ${c.negs.length}. ` : ""}BBCE · simulado: negócios fictícios.</p>`);
}

/* ---------------- candles ---------------- */
function velas(sub, prod, int, ndias) {
  const seg = INT[int].seg, porDia = seg ? (FECHA - ABRE) / seg : 1, d0 = Math.max(0, T - ndias + 1), slots = [], vs = [];
  for (let d = d0; d <= T; d++) for (let k = 0; k < porDia; k++) { slots.push({ d, k }); vs.push(null); }
  const L = POR[sub + "|" + prod] || [];
  for (let i = L.length - 1; i >= 0 && L[i].d >= d0; i--) { const q = L[i], k = seg ? Math.min(porDia - 1, Math.floor((q.s - ABRE) / seg)) : 0, ix = (q.d - d0) * porDia + k;
    let c = vs[ix]; if (!c) c = vs[ix] = { o: q.p, h: q.p, l: q.p, c: q.p, v: 0, qt: 0, negs: [], d: q.d, k };
    c.o = q.p; c.h = Math.max(c.h, q.p); c.l = Math.min(c.l, q.p); c.v += q.v; c.qt++; c.negs.push(q); }
  vs.forEach(c => { if (c) { c.c = c.negs[0].p; c.negs.reverse(); } });
  return { slots, vs, porDia, d0, seg };
}
const rotSlot = (V, i) => { const sl = V.slots[i]; if (!V.seg) return dataBr(DIAS[sl.d]); const a = ABRE + sl.k * V.seg; return `${ddmm(DIAS[sl.d])} ${hm(a)}–${hm(a + V.seg)}`; };
function desenharVelas(svg, W, H, o) {
  svg.replaceChildren();
  const V = velas(o.sub, o.prod, o.int, o.ndias), r = est(o.sub, o.prod), cpt = !!o.compacto, m = { l: cpt ? 4 : 8, r: cpt ? 48 : 62, t: 8, b: 18 };
  const hv = Math.round((H - m.t - m.b) * 0.2), yV1 = H - m.b, yV0 = yV1 - hv, yP1 = yV0 - 8, N = V.slots.length, bw = (W - m.l - m.r) / N, xc = i => m.l + (i + 0.5) * bw, cs = V.vs.filter(Boolean);
  if (V.seg) { const iNow = (T - V.d0) * V.porDia + Math.floor((agoraS() - ABRE) / V.seg) + 1;
    if (iNow < N) { const x0 = m.l + iNow * bw; S(svg, "rect", { x: x0, y: m.t, width: W - m.r - x0, height: yV1 - m.t, fill: "var(--m-futuro)" });
      if (W - m.r - x0 > 70 && !cpt) S(svg, "text", { x: (x0 + W - m.r) / 2, y: m.t + 12, "text-anchor": "middle" }, encerrado ? "pregão encerrado" : "pregão até 18h"); } }
  const postos = [], rotular = (x, t, forte) => { const lg = t.length * 6.4 + 8; if (postos.some(px => Math.abs(px - x) < lg)) return; postos.push(x); S(svg, "text", { x, y: H - 5, "text-anchor": "middle", class: forte ? "forte" : null }, t); };
  if (!V.seg) { const passo = Math.max(1, Math.ceil(52 / bw)); V.slots.forEach((sl, i) => { if ((N - 1 - i) % passo === 0) rotular(xc(i), ddmm(DIAS[sl.d])); }); }
  else { const multi = V.slots[0].d !== T;
    V.slots.forEach((sl, i) => { if (sl.k !== 0 || !multi) return; if (i > 0) S(svg, "line", { x1: m.l + i * bw, x2: m.l + i * bw, y1: m.t, y2: yV1, stroke: "var(--ink-3)", "stroke-dasharray": "2 3", opacity: 0.7 }); rotular(m.l + i * bw + 18, ddmm(DIAS[sl.d]), true); });
    V.slots.forEach((sl, i) => { const a = ABRE + sl.k * V.seg; if (a % 3600 === 0 && (sl.k || !multi)) rotular(m.l + i * bw, hh(a)); }); }
  if (!cs.length) { S(svg, "text", { x: (W - m.r + m.l) / 2, y: (m.t + yP1) / 2, "text-anchor": "middle", class: "forte" }, "Sem negócios nesta janela");
    if (r.ult) S(svg, "text", { x: (W - m.r + m.l) / 2, y: (m.t + yP1) / 2 + 16, "text-anchor": "middle" }, `último: ${rs(r.ult.p)} em ${ddmm(DIAS[r.ult.d])}`); return; }
  const vals = cs.flatMap(c => [c.h, c.l]); if (r.ult) vals.push(r.ult.p);
  const lo = Math.min(...vals), hi = Math.max(...vals), pad = Math.max((hi - lo) * 0.08, hi * 0.003), e = eixo(lo - pad, hi + pad, cpt ? 3 : 5);
  const y = v => m.t + (yP1 - m.t) * (1 - (v - e.a) / (e.b - e.a)), casas = Math.max(0, Math.ceil(-Math.log10((e.t[1] - e.t[0]) || 1) - 1e-9)), yUlt = r.ult ? y(r.ult.p) : -1e9;
  e.t.forEach(t => { if (y(t) < m.t - 1 || y(t) > yP1 + 1) return; S(svg, "line", { x1: m.l, x2: W - m.r, y1: y(t), y2: y(t), stroke: "var(--rule)" }); if (Math.abs(y(t) - yUlt) > 13) S(svg, "text", { x: W - m.r + 6, y: y(t) + 3.5 }, n(t, casas)); });
  if (o.sel) { const i = V.slots.findIndex(sl => sl.d === o.sel.d && sl.k === o.sel.k); if (i >= 0) S(svg, "rect", { x: m.l + i * bw, y: m.t, width: Math.max(2, bw), height: yV1 - m.t, fill: "var(--m-sel)" }); }
  const maxV = Math.max(...cs.map(c => c.v)), yv = v => yV1 - hv * v / maxV, bwB = Math.max(1, Math.min(14, bw * 0.68));
  S(svg, "line", { x1: m.l, x2: W - m.r, y1: yV1, y2: yV1, stroke: "var(--rule)" });
  if (!cpt) S(svg, "text", { x: W - m.r + 6, y: yV0 + 14 }, `${n(maxV)} MWm`);
  V.vs.forEach((c, i) => { if (c) S(svg, "rect", { x: xc(i) - bwB / 2, y: yv(c.v), width: bwB, height: Math.max(1, yV1 - yv(c.v)), fill: "var(--m-vol)" }); });
  V.vs.forEach((c, i) => { if (!c) return; const x = xc(i), cor = c.c > c.o ? "var(--sobe)" : c.c < c.o ? "var(--desce)" : "var(--ink-2)";
    S(svg, "line", { x1: x, x2: x, y1: y(c.h), y2: y(c.l), stroke: cor, "stroke-width": 1 });
    if (c.c === c.o) { S(svg, "line", { x1: x - bwB / 2, x2: x + bwB / 2, y1: y(c.c), y2: y(c.c), stroke: cor, "stroke-width": 1.6 }); return; }
    const yt = y(Math.max(c.o, c.c)), hb = Math.max(1, Math.abs(y(c.o) - y(c.c)));
    if (c.c > c.o && bwB >= 3) S(svg, "rect", { x: x - bwB / 2 + 0.5, y: yt, width: bwB - 1, height: hb, fill: "var(--surface)", stroke: cor, "stroke-width": 1 });
    else S(svg, "rect", { x: x - bwB / 2, y: yt, width: bwB, height: hb, fill: cor }); });
  if (r.ult) { const yu = y(r.ult.p), cor = r.ult.d === T ? "var(--accent)" : "var(--ink-3)";
    S(svg, "line", { x1: m.l, x2: W - m.r, y1: yu, y2: yu, stroke: cor, "stroke-dasharray": "3 3" });
    S(svg, "rect", { x: W - m.r + 1, y: yu - 8, width: m.r - 1, height: 16, fill: cor });
    S(svg, "text", { x: W - m.r + 5, y: yu + 3.5, style: "fill:var(--surface);font-weight:600" }, n(r.ult.p, 2)); }
  V.vs.forEach((c, i) => { if (!c) return;
    const a = S(svg, "rect", { x: m.l + i * bw, y: m.t, width: Math.max(2, bw), height: yV1 - m.t, class: "hit" }), rt = rotSlot(V, i);
    Hub.dicaEm(a, `<b>${nomeP(o.sub, o.prod)} · ${rt}</b><br>Abertura ${n(c.o, 2)} · Máxima ${n(c.h, 2)}<br>Mínima ${n(c.l, 2)} · Fechamento ${n(c.c, 2)}<br>${seta(c.c - c.o)} ${sn(c.c - c.o, 2)} · ${fmtMW(c.v)} MWm · ${c.qt} ${c.qt === 1 ? "negócio" : "negócios"}`);
    if (o.aoClicar) setK(a, () => o.aoClicar(c, rt)); });
}

/* =====================================================================================================================
   ABA 1 · PRODUTOS E CANDLES
   ===================================================================================================================== */
function cabCandles() {
  const a = est("SE", "M1"), b = est("SE", "A1"), m2 = est("SE", "M2"), t1 = est("SE", "T1");
  const t = (id, r) => tile(`SE ${PROD[id].rot} · ${PROD[id].h}`, `<span class="num">${r.ult ? rs(r.ult.p) : "—"}</span>`, `${fmtVar(r)} · ${n(r.nHoje)} negócios hoje`, () => detProd("SE", id));
  return { h1: a.ult ? `SE dez/26 negociado a ${rs(a.ult.p)}${a.var != null ? `, ${seta(a.var)} ${sn(a.var, 2)} no dia (${sn(a.varPct * 100, 1)}%)` : ", sem negócio hoje"}` : "SE dez/26 sem negócio",
    tiles: t("M1", a) + t("M2", m2) + t("T1", t1) + t("A1", b) };
}
function abaCandles(area) {
  validar(); area.classList.add("mkt");
  const c0 = cabCandles();
  area.innerHTML = `<section class="cab"><p class="rotulo">Mercado · BBCE · produtos e candles · até <span data-m-hora>${hms(ultimoNeg().s)}</span></p><h1 id="m-h1">${c0.h1}</h1>
      <p class="lead">Exemplo com <b>dados fictícios</b>: o app ainda não recebe negócios da BBCE. O histórico e o pregão de hoje são gerados com semente fixa e, com a página aberta, entra um negócio novo a cada 1 a 4 segundos.</p>${meta()}</section>
    <div class="tiles" id="m-tiles">${c0.tiles}</div>
    <section class="secao">${sec("1", "Como o preço andou: candles do produto escolhido")}
      <div class="barra-f">${filtro("Intervalo", niv("int", Object.entries(INT).map(([k, v]) => [k, v.rot]), EST.int, "Intervalo do candle"))}<span id="m-jan">${filtro("Janela", niv("jan", INT[EST.int].jan, EST.jan, "Janela"))}</span>${aoVivo()}</div>
      <div class="graf"><div class="m-info" id="m-info"></div><svg id="m-velas" viewBox="0 0 1040 400" role="img" aria-label="Candles"></svg></div>
      <p class="leg">Candle vazado: fechou acima da abertura (▲); cheio: abaixo (▼); traço: abertura igual ao fechamento (ou um negócio só). Intervalo sem negócio fica sem candle, para o vazio mostrar a falta de liquidez. Faixa clara: parte do pregão que ainda não aconteceu. Linha azul: último preço (cinza se for de outro dia). Clique num candle para o detalhe.</p></section>
    <section class="secao">${sec("2", "Os produtos do dia: onde está o último entre a mínima e a máxima")}
      <div class="barra-f">${filtro("Submercado", niv("sub", SUBS.map(s => [s.id, s.id]), EST.sub, "Submercado"))}</div>
      <div class="rolagem" id="m-lista"></div>
      <p class="leg">Var.: último de hoje contra o fechamento do dia útil anterior com negócio. Faixa: mínima e máxima de hoje, com o último marcado. 20 d: fechamentos dos dias com negócio. Clique num produto para trocar o gráfico e ver o detalhe.</p></section>
    <p class="aviso-pe">Fonte prevista: BBCE (negócios fechados na plataforma). Aqui, dados fictícios e simulados, só para visualizar; não servem para decisão e não entram nas contas das outras funções.</p>`;
  let sel = null;
  const pintaVelas = () => desenharVelas(area.querySelector("#m-velas"), 1040, 400, { sub: EST.sub, prod: EST.prod, int: EST.int, ndias: +EST.jan, sel,
    aoClicar: (c, rt) => { sel = { d: c.d, k: c.k }; pintaVelas(); detVela(EST.sub, EST.prod, EST.int, c, rt); } });
  const pintaInfo = () => { const r = est(EST.sub, EST.prod), p = PROD[EST.prod];
    area.querySelector("#m-info").innerHTML = `<b>${nomeP(EST.sub, EST.prod)}</b> · ${p.tipo} ${p.h} · candles de ${INT[EST.int].rot} · ` + (r.nHoje ? `hoje: abertura <b>${n(r.abre, 2)}</b> · máx. <b>${n(r.max, 2)}</b> · mín. <b>${n(r.min, 2)}</b> · último <b>${n(r.ult.p, 2)}</b> ${fmtVar(r)} · ${fmtMW(r.mwHoje)} MWm · ${r.nHoje} negócios`
      : `sem negócio hoje · último ${r.ult ? `${rs(r.ult.p)} em ${quandoUlt(r)}` : "—"} · ${r.n20} negócios em 20 dias úteis`); };
  const pintaLista = () => {
    let g = -1;
    area.querySelector("#m-lista").innerHTML = `<table class="m-tab"><thead><tr><th>Produto</th><th>Tipo</th><th class="n">Último</th><th class="n">Var.</th><th class="n">Mín–máx do dia</th><th>Onde está</th><th class="n">Negócios</th><th class="n">MWm</th><th>20 d</th></tr></thead><tbody>${SUB[EST.sub].prods.map(id => {
      const q = PROD[id], r = est(EST.sub, id), grp = q.grupo !== g ? (g = q.grupo, `<tr class="grupo"><th colspan="9">${GRUPOS[q.grupo]}</th></tr>`) : "";
      const x = r.nHoje > 1 ? (r.ult.p - r.min) / ((r.max - r.min) || 1) * 100 : null;
      return grp + `<tr class="${id === EST.prod ? "m-sel-l" : ""}"><td class="k" data-prod="${id}" ${Hub.k(() => { EST.prod = id; guardar(); sel = null; pintaVelas(); pintaInfo(); pintaLista(); detProd(EST.sub, id); })}><b>${q.rot}</b> <span class="fraco">${q.h}</span></td><td class="fraco">${q.tipo}</td>
        <td class="n"><b>${r.ult ? n(r.ult.p, 2) : "—"}</b>${r.ult && r.ult.d !== T ? `<span class="m-velho">${ddmm(DIAS[r.ult.d])}</span>` : ""}</td><td class="n">${fmtVarPct(r)}</td><td class="n fraco">${r.nHoje ? `${n(r.min, 2)}–${n(r.max, 2)}` : "—"}</td>
        <td>${x == null ? '<span class="fraco">—</span>' : `<svg viewBox="0 0 100 12" class="m-onde" data-dica="${q.rot}: último a ${n(x, 0)}% entre a mínima e a máxima"><line x1="2" x2="98" y1="6" y2="6" stroke="var(--rule)" stroke-width="4" stroke-linecap="round"/><circle cx="${2 + x * 0.96}" cy="6" r="4.5" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/></svg>`}</td>
        <td class="n">${n(r.nHoje)}</td><td class="n">${r.nHoje ? fmtMW(r.mwHoje) : "—"}</td><td>${spark(r.closes)}</td></tr>`; }).join("")}</tbody></table>`;
    Hub.prepara(area.querySelector("#m-lista"));
  };
  pintaVelas(); pintaInfo(); pintaLista();
  ligaNiv(area, { int: v => { EST.int = v; EST.jan = INT[v].jan[0][0]; guardar(); area.querySelector("#m-jan").innerHTML = filtro("Janela", niv("jan", INT[EST.int].jan, EST.jan, "Janela")); sel = null; pintaVelas(); pintaInfo(); },
    jan: v => { EST.jan = v; guardar(); pintaVelas(); }, sub: v => { EST.sub = v; validar(); guardar(); sel = null; pintaVelas(); pintaInfo(); pintaLista(); } });
  ouvir(area, q => { const c = cabCandles(); area.querySelector("#m-h1").textContent = c.h1; area.querySelector("#m-tiles").innerHTML = c.tiles;
    pintaInfo(); pintaLista(); if (q.sub === EST.sub && q.prod === EST.prod) pintaVelas(); pintaHora(); Hub.prepara(area.querySelector("#m-tiles")); });
}

/* =====================================================================================================================
   ABA 2 · CURVA
   ===================================================================================================================== */
function desenharCurva(svg, W, H, subs) {
  svg.replaceChildren();
  const m = { l: 46, r: 12, t: 22, b: 40 }, N = PRODS.length, cw = (W - m.l - m.r) / N, xc = i => m.l + (i + 0.5) * cw, DX = { SE: 0, S: -0.26, NE: 0.22, N: 0.36 }, vals = [];
  subs.forEach(s => PRODS.forEach(p => { const r = est(s, p.id); if (r.ult) vals.push(r.ult.p); if (r.fech != null) vals.push(r.fech); if (r.nHoje) vals.push(r.max, r.min); }));
  const e = eixo(Math.min(...vals) - 4, Math.max(...vals) + 4, 5), y = v => m.t + (H - m.t - m.b) * (1 - (v - e.a) / (e.b - e.a));
  e.t.forEach(t => { S(svg, "line", { x1: m.l, x2: W - m.r, y1: y(t), y2: y(t), stroke: "var(--rule)" }); S(svg, "text", { x: m.l - 6, y: y(t) + 3, "text-anchor": "end" }, n(t)); });
  [0, 1, 2].forEach(gk => { const is = PRODS.map((p, i) => p.grupo === gk ? i : -1).filter(i => i >= 0), x0 = m.l + is[0] * cw;
    if (gk) S(svg, "line", { x1: x0, x2: x0, y1: m.t - 14, y2: H - m.b, stroke: "var(--ink-3)", "stroke-dasharray": "2 3" }); S(svg, "text", { x: x0 + 4, y: m.t - 8, class: "forte" }, GRUPOS[gk]); });
  PRODS.forEach((p, i) => { S(svg, "text", { x: xc(i), y: H - 22, "text-anchor": "middle", class: "forte" }, p.rot); S(svg, "text", { x: xc(i), y: H - 9, "text-anchor": "middle" }, p.h); });
  subs.slice().reverse().forEach(sid => { const s = SUB[sid], dx = DX[sid] * cw * (subs.length > 1 ? 1 : 0), ehSE = sid === "SE";
    if (ehSE) [0, 1, 2].forEach(gk => { const pts = PRODS.map((p, i) => ({ p, i, r: est(sid, p.id) })).filter(x => x.p.grupo === gk && x.r.ult).map(x => `${xc(x.i)},${y(x.r.ult.p)}`); if (pts.length > 1) S(svg, "polyline", { points: pts.join(" "), fill: "none", stroke: s.cor, "stroke-width": 1.6, opacity: 0.8 }); });
    PRODS.forEach((p, i) => { if (!s.prods.includes(p.id)) return; const r = est(sid, p.id); if (!r.ult) return; const x = xc(i) + dx;
      if (r.nHoje > 1) S(svg, "line", { x1: x, x2: x, y1: y(r.max), y2: y(r.min), stroke: s.cor, "stroke-width": ehSE ? 2 : 1.4, opacity: 0.55 });
      if (r.fech != null) S(svg, "line", { x1: x - 6, x2: x + 6, y1: y(r.fech), y2: y(r.fech), stroke: "var(--ink-2)", "stroke-width": 1.4 });
      S(svg, "circle", { cx: x, cy: y(r.ult.p), r: ehSE ? 4.5 : 3.5, fill: r.ult.d === T ? s.cor : "var(--surface)", stroke: s.cor, "stroke-width": 1.6 }); }); });
  PRODS.forEach((p, i) => { const a = S(svg, "rect", { x: m.l + i * cw, y: m.t - 14, width: cw, height: H - m.b - m.t + 14, class: "hit" });
    Hub.dicaEm(a, () => `<b>${p.rot} · ${p.tipo} ${p.h}</b>` + subs.filter(sid => SUB[sid].prods.includes(p.id)).map(sid => { const r = est(sid, p.id);
      return `<br>${sid}: <b>${r.ult ? n(r.ult.p, 2) : "—"}</b> ${r.var != null ? `${seta(r.var)} ${sn(r.var, 2)}` : `· ${quandoUlt(r)}`} · ${r.nHoje} hoje · ${r.n20} em 20 d`; }).join(""));
    setK(a, () => detProd("SE", p.id)); });
}
function abaCurva(area) {
  validar(); area.classList.add("mkt");
  const topo = () => { const a1 = est("SE", "A1"), a2 = est("SE", "A2"), m1 = est("SE", "M1"), ne = est("NE", "M1"), sem = PRODS.filter(p => !est("SE", p.id).nHoje).length;
    return { h1: `Curva do SE pelo último negócio: Cal 27 a ${a1.ult ? rs(a1.ult.p) : "—"} e Cal 28 a ${a2.ult ? rs(a2.ult.p) : "—"}`,
      tiles: tile("SE Cal 27 · A+1", `<span class="num">${a1.ult ? rs(a1.ult.p) : "—"}</span>`, `${fmtVar(a1)} · ${n(a1.n20)} negócios em 20 d`, () => detProd("SE", "A1")) +
        tile("Cal 28 − Cal 27 · SE", `<span class="num">${a1.ult && a2.ult ? sn(a2.ult.p - a1.ult.p, 2) : "—"}</span>`, `inclinação da curva · Cal 28 ${quandoUlt(a2)}`, () => detProd("SE", "A2")) +
        tile("Spread NE − SE · dez/26", `<span class="num">${m1.ult && ne.ult ? sn(ne.ult.p - m1.ult.p, 2) : "—"}</span>`, `NE ${ne.ult ? n(ne.ult.p, 2) : "—"} · ${n(ne.nHoje)} negócios hoje`, () => detProd("NE", "M1")) +
        tile("Produtos SE sem negócio hoje", `<span class="num">${sem}</span> de ${PRODS.length}`, "o último negócio mostra a data", null) }; };
  const t0_ = topo();
  area.innerHTML = `<section class="cab"><p class="rotulo">Mercado · BBCE · curva forward</p><h1 id="m-h1">${t0_.h1}</h1>
      <p class="lead">Quanto o mercado (fictício) paga hoje por energia entregue em cada período, do mês mais próximo ao Cal 31, no SE e nos outros submercados. Prazos longos têm poucos negócios: o último preço pode ter semanas.</p>${meta()}</section>
    <div class="tiles" id="m-tiles">${t0_.tiles}</div>
    <section class="secao">${sec("1", "Quanto vale cada vencimento")}
      <div class="barra-f">${filtro("Submercados", niv("cursubs", [["todos", "Todos"], ["SE", "Só SE"]], EST.curSubs, "Submercados no gráfico"))}<span class="legenda" id="m-cleg" style="margin:0"></span>${aoVivo()}</div>
      <div class="lado"><div class="graf"><svg id="m-curva" viewBox="0 0 1040 330" role="img" aria-label="Curva forward por produto"></svg></div>
      <div class="bloco"><h3>Liquidez por produto · SE</h3><div id="m-liq"></div><p class="leg">Barra: negócios nos 20 dias úteis anteriores (escala raiz). Número à direita: negócios hoje. Cinza: menos de 1 negócio por dia, preço indicativo.</p></div></div>
      <p class="leg">Ponto cheio: negociado hoje; vazado: o último negócio é de outro dia. Traço cinza: fechamento anterior. Barra vertical: faixa de hoje. Meses, trimestres e anos são produtos diferentes e se sobrepõem na entrega: a linha só liga produtos do mesmo grupo. Clique num produto para o detalhe.</p></section>
    <section class="secao">${sec("2", "Produtos por submercado, com os outros ao lado")}
      <div class="barra-f">${filtro("Submercado da tabela", niv("curtab", SUBS.map(s => [s.id, s.id]), EST.curTab, "Submercado da tabela"))}</div>
      <div class="rolagem" id="m-ctab"></div>
      <p class="leg">Fech. ant.: último negócio do dia útil anterior com negócio. Outros submercados: último e diferença para o submercado escolhido no mesmo produto.</p></section>
    <p class="aviso-pe">Dados fictícios e simulados (BBCE como fonte prevista). Para uma curva mensal contínua seria preciso decompor trimestres e anos em meses, o que esta tela não faz.</p>`;
  const pinta = () => { const subs = EST.curSubs === "SE" ? ["SE"] : SUBS.map(s => s.id);
    area.querySelector("#m-cleg").innerHTML = subs.map(s => `<span><i style="background:${SUB[s].cor};border-radius:50%"></i>${s}</span>`).join("");
    desenharCurva(area.querySelector("#m-curva"), 1040, 330, subs);
    const mx = Math.sqrt(Math.max(...PRODS.map(p => est("SE", p.id).n20)) || 1);
    area.querySelector("#m-liq").innerHTML = PRODS.map(p => { const r = est("SE", p.id); return `<div class="m-liq-l${r.n20 < 20 ? " pouco" : ""} k" ${Hub.k(() => detProd("SE", p.id))}><span>${p.rot}</span><span class="m-liq-b"><i style="width:${(Math.sqrt(r.n20) / mx * 100).toFixed(1)}%"></i><b class="num">${n(r.n20)}</b></span><span class="num">${n(r.nHoje)}</span></div>`; }).join("");
    const sid = EST.curTab, outros = SUBS.filter(s => s.id !== sid);
    area.querySelector("#m-ctab").innerHTML = `<table class="m-tab"><thead><tr><th>Produto</th><th class="n">Último</th><th class="n">Fech. ant.</th><th class="n">Var.</th><th class="n">Neg. hoje</th><th class="n">Neg. 20 d</th><th class="n">MWm 20 d</th><th>Último negócio</th>${outros.map(s => `<th class="n">${s.id} (− ${sid})</th>`).join("")}</tr></thead><tbody>${SUB[sid].prods.map(id => { const q = PROD[id], r = est(sid, id);
      return `<tr><td class="k" ${Hub.k(() => detProd(sid, id))}><b>${q.rot}</b> <span class="fraco">${q.tipo} ${q.h}</span></td><td class="n">${r.ult ? n(r.ult.p, 2) : "—"}</td><td class="n">${r.fech != null ? n(r.fech, 2) : "—"}</td><td class="n">${r.var == null ? "■ —" : `${seta(r.var)} ${sn(r.var, 2)}`}</td><td class="n">${n(r.nHoje)}</td><td class="n">${n(r.n20)}</td><td class="n">${fmtMW(r.mw20)}</td><td>${quandoUlt(r)}</td>` +
        outros.map(s => { if (!s.prods.includes(id)) return '<td class="n fraco">não negocia</td>'; const x = est(s.id, id); return `<td class="n">${x.ult ? `${n(x.ult.p, 2)} <span class="fraco">${r.ult ? sn(x.ult.p - r.ult.p, 2) : ""}</span>` : "—"}</td>`; }).join("") + "</tr>"; }).join("")}</tbody></table>`;
    Hub.prepara(area); };
  pinta();
  ligaNiv(area, { cursubs: v => { EST.curSubs = v; guardar(); pinta(); }, curtab: v => { EST.curTab = v; guardar(); pinta(); } });
  ouvir(area, () => { const t = topo(); area.querySelector("#m-h1").textContent = t.h1; area.querySelector("#m-tiles").innerHTML = t.tiles; pinta(); pintaHora(); });
}

/* =====================================================================================================================
   ABA 3 · NEGÓCIOS
   ===================================================================================================================== */
function abaNegocios(area) {
  validar(); area.classList.add("mkt");
  const passa = q => (EST.negProd === "todos" || q.prod === EST.negProd) && (EST.negSub === "todos" || q.sub === EST.negSub);
  const topo = () => { const H = negHoje(), u = ultimoNeg(), cont = {}; H.forEach(q => { const k = q.sub + "|" + q.prod; cont[k] = (cont[k] || 0) + 1; });
    const top = Object.entries(cont).sort((a, b) => b[1] - a[1])[0] || ["SE|M1", 0], [ts, tp] = top[0].split("|");
    return { h1: `${n(H.length)} negócios hoje até ${hms(u.s)}, ${n(H.reduce((a, q) => a + q.v, 0))} MWm; o mais negociado é ${nomeP(ts, tp)}`,
      tiles: tile("Negócios hoje · todos", `<span class="num">${n(H.length)}</span>`, `${n(H.reduce((a, q) => a + q.v, 0))} MWm · desde 09:00`, null) +
        tile("Último negócio", `<span class="num">${hms(u.s)}</span>`, `${nomeP(u.sub, u.prod)} · ${rs(u.p)} · ${fmtMW(u.v)} MWm`, () => detNeg(u)) +
        tile("Mais negociado hoje", `<span class="num peq">${nomeP(ts, tp)}</span>`, `${top[1]} negócios`, () => detProd(ts, tp)) +
        tile("Fora do SE hoje", `<span class="num">${n(H.filter(q => q.sub !== "SE").length)}</span>`, SUBS.filter(s => s.id !== "SE").map(s => `${s.id} ${H.filter(q => q.sub === s.id).length}`).join(" · "), null) }; };
  const t0_ = topo();
  area.innerHTML = `<section class="cab"><p class="rotulo">Mercado · BBCE · negócios de hoje</p><h1 id="m-h1">${t0_.h1}</h1>
      <p class="lead">A fita de negócios ao vivo (simulada), o resumo por produto e os negócios por hora. Tique: contra o negócio anterior do mesmo produto e submercado; Var. do dia: contra o fechamento anterior.</p>${meta()}</section>
    <div class="tiles" id="m-tiles">${t0_.tiles}</div>
    <section class="secao">${sec("1", "O que está sendo negociado agora")}
      <div class="barra-f">${filtro("Produto", niv("negprod", [["todos", "Todos"], ...PRODS.map(p => [p.id, p.rot])], EST.negProd, "Produto"))}${filtro("Submercado", niv("negsub", [["todos", "Todos"], ...SUBS.map(s => [s.id, s.id])], EST.negSub, "Submercado"))}${aoVivo()}</div>
      <p class="leg" id="m-cont"></p>
      <div class="rolagem rola-alta m-fita"><table class="m-tab"><thead><tr><th>Hora</th><th>Produto</th><th>Sub.</th><th class="n">Preço</th><th class="n">Tique</th><th class="n">MWm</th><th class="n">Var. do dia</th></tr></thead><tbody id="m-fita"></tbody></table></div>
      <p class="leg">Mais novo em cima; os que acabam de entrar piscam. Mostra até 300 linhas. Clique numa linha para o detalhe.</p></section>
    <section class="secao">${sec("2", "O dia de cada produto do SE e os negócios por hora")}
      <div class="g2"><div class="rolagem" id="m-hoje"></div><div class="graf"><div class="legenda"><span><i style="background:var(--m-barra)"></i>negócios por hora (todos os produtos e submercados)</span></div><svg id="m-horas" viewBox="0 0 520 220" role="img" aria-label="Negócios por hora"></svg></div></div>
      <p class="leg">Médio: preço médio ponderado pelo volume. Pregão das 9h às 18h.</p></section>
    <p class="aviso-pe">Dados fictícios e simulados; a fonte prevista é a BBCE. Recarregar a página volta o pregão às 14:30 com o mesmo histórico.</p>`;
  const linha = (q, novo) => { const r = est(q.sub, q.prod), vd = r.fech != null ? q.p - r.fech : null;
    return `<tr class="${novo ? "m-novo" : ""}"><td class="num k" ${Hub.k(() => detNeg(q))}>${hms(q.s)}</td><td><b>${PROD[q.prod].rot}</b> <span class="fraco">${PROD[q.prod].h}</span></td><td><span class="m-sub" style="--c:${SUB[q.sub].cor}">${q.sub}</span></td><td class="n"><b>${n(q.p, 2)}</b></td><td class="n">${seta(q.dp)} ${q.dp ? sn(q.dp, 2) : ""}</td><td class="n">${fmtMW(q.v)}</td><td class="n">${vd == null ? "—" : `${seta(vd)} ${sn(vd / r.fech * 100, 1)}%`}</td></tr>`; };
  const contar = () => { const H = negHoje(), f = H.filter(passa); area.querySelector("#m-cont").textContent = `${n(f.length)} de ${n(H.length)} negócios de hoje no filtro · ${n(f.reduce((a, q) => a + q.v, 0))} MWm`; };
  const pintaFita = () => { area.querySelector("#m-fita").innerHTML = negHoje().filter(passa).slice(0, 300).map(q => linha(q, false)).join(""); contar(); Hub.prepara(area.querySelector("#m-fita").closest("table")); };
  const pintaHoje = () => {
    area.querySelector("#m-hoje").innerHTML = `<table class="m-tab"><thead><tr><th>SE · produto</th><th class="n">Neg.</th><th class="n">MWm</th><th class="n">Médio</th><th class="n">Último</th></tr></thead><tbody>${PRODS.map(p => { const r = est("SE", p.id);
      return `<tr><td class="k" ${Hub.k(() => detProd("SE", p.id))}><b>${p.rot}</b></td><td class="n">${n(r.nHoje)}</td><td class="n">${r.nHoje ? fmtMW(r.mwHoje) : "—"}</td><td class="n">${r.vwap != null ? n(r.vwap, 2) : "—"}</td><td class="n">${r.ult ? n(r.ult.p, 2) : "—"}</td></tr>`; }).join("")}</tbody></table>`;
    const svg = area.querySelector("#m-horas"), w = 520, h = 220, m = { l: 34, r: 8, t: 10, b: 24 }, horas = [9, 10, 11, 12, 13, 14, 15, 16, 17], Hj = negHoje();
    const v = horas.map(x => Hj.filter(q => Math.floor(q.s / 3600) === x).length), e = eixo(0, Math.max(1, ...v), 4), bw = (w - m.l - m.r) / horas.length, y = q => m.t + (h - m.t - m.b) * (1 - q / e.b);
    svg.replaceChildren();
    e.t.forEach(t => { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), stroke: "var(--rule)" }); S(svg, "text", { x: m.l - 6, y: y(t) + 3, "text-anchor": "end" }, n(t)); });
    horas.forEach((x, i) => { const r = S(svg, "rect", { x: m.l + i * bw + bw * 0.15, y: y(v[i]), width: bw * 0.7, height: Math.max(0.5, y(0) - y(v[i])), fill: "var(--m-barra)", rx: 2 });
      const X = Hj.filter(q => Math.floor(q.s / 3600) === x);
      Hub.dicaEm(r, `<b>${p2(x)}h–${p2(x + 1)}h</b><br>${v[i]} negócios · ${n(X.reduce((a, q) => a + q.v, 0))} MWm`);
      S(svg, "text", { x: m.l + (i + 0.5) * bw, y: h - 6, "text-anchor": "middle" }, `${p2(x)}h`); });
    Hub.prepara(area.querySelector("#m-hoje")); };
  pintaFita(); pintaHoje();
  ligaNiv(area, { negprod: v => { EST.negProd = v; guardar(); pintaFita(); }, negsub: v => { EST.negSub = v; guardar(); pintaFita(); } });
  ouvir(area, q => { const t = topo(); area.querySelector("#m-h1").textContent = t.h1; area.querySelector("#m-tiles").innerHTML = t.tiles;
    if (passa(q)) { const tb = area.querySelector("#m-fita"); tb.insertAdjacentHTML("afterbegin", linha(q, true)); while (tb.children.length > 300) tb.lastChild.remove(); Hub.prepara(tb.closest("table")); }
    contar(); pintaHoje(); pintaHora(); Hub.prepara(area.querySelector("#m-tiles")); });
}
function detNeg(q) {
  const r = est(q.sub, q.prod), vd = r.fech != null ? q.p - r.fech : null, p = PROD[q.prod];
  Hub.detalhe(`${nomeP(q.sub, q.prod)} · negócio das ${hms(q.s)}`, { l: [["Hora", `${dataBr(DIAS[q.d])} ${hms(q.s)}`], ["Produto", `${p.tipo} ${p.h} · ${p.ent}`], ["Submercado", SUB[q.sub].nome], ["Preço", rs(q.p)], ["Volume", `${fmtMW(q.v)} MWm`], ["Tique", `${seta(q.dp)} ${sn(q.dp, 2)}`], ["Contra o fech. anterior", vd == null ? "—" : `${seta(vd)} ${sn(vd, 2)}`]], n: "BBCE · simulado: negócio fictício." });
}

/* =====================================================================================================================
   ABA 4 · FONTE E MÉTODO
   ===================================================================================================================== */
function abaMetodo(area) {
  area.classList.add("mkt");
  const caps = [
    ["Dados simulados", `<p><b>Ainda não há dados de mercado no app.</b> Tudo o que esta função mostra é fictício: o histórico (60 dias úteis, de ${dataBr(DIAS[0])} a ${dataBr(DIAS[T - 1])}, e o pregão de ${dataBr(HOJE)} até 14:30) é gerado com semente fixa, e um gerador cria um negócio novo a cada 1 a 4 segundos enquanto a página está aberta, com o relógio do pregão andando a partir das 14:30. Os preços não são cotações e não servem para decisão.</p><p>Nada daqui entra nas contas das outras funções do hub, que usam dados reais do app.</p>`],
    ["Produtos", `<p>O mercado livre negocia energia por <b>produto</b>: um período de entrega (mês, trimestre, semestre ou ano), num submercado, em MWm, a um preço em R$/MWh.</p><ul class="lista"><li><b>Mês</b> (M+1 a M+3): dez/26, jan/27, fev/27. O M+1 do SE é o mais líquido e a referência de preço da mesa.</li><li><b>Trimestre</b> (1T27, 2T27) e <b>semestre</b> (2S27): blocos de meses que se sobrepõem aos meses.</li><li><b>Ano</b> (Cal 27 a Cal 31): do A+2 em diante há poucos negócios e, nos anos mais longos, dias e semanas sem nenhum.</li></ul><p>O <b>SE</b> é o submercado de referência; S, NE e N negociam alguns prazos, com bem menos negócios.</p>`],
    ["De onde viria o preço", `<p>A fonte prevista é a <b>BBCE</b>: cada negócio fechado tem hora, produto, submercado, preço e volume. As telas usam só negócios fechados, não ofertas.</p><p>Pendências para o dado real: formato e frequência da integração, nomes dos produtos, horário do pregão e qual referência de fechamento usar (último negócio, médio ponderado ou curva de referência da plataforma).</p>`],
    ["Como os candles são montados", `<p>Cada candle junta os negócios de um intervalo (5 min, 15 min, 1 h ou o dia): <b>abertura</b> é o primeiro negócio, <b>fechamento</b> o último, <b>máxima</b> e <b>mínima</b> os extremos; o volume é a soma dos MWm. Intervalo sem negócio fica vazio: não se repete o preço anterior. <b>Vazado</b> fechou acima da abertura (▲), <b>cheio</b> abaixo (▼), <b>traço</b> igual. A linha azul é o último preço; cinza quando é de outro dia.</p>`],
    ["Variação, curva e liquidez", `<ul class="lista"><li><b>Variação do dia</b> = último de hoje − fechamento anterior (o último negócio do dia útil anterior com negócio). Sem negócio hoje, não há variação (■).</li><li><b>Curva forward</b>: o último preço de cada produto; meses, trimestres e anos se sobrepõem, por isso a linha só liga produtos do mesmo grupo.</li><li><b>Pouco líquido</b>: menos de 20 negócios em 20 dias úteis; o último preço é indicativo.</li></ul>`],
    ["Na Mesa e nos alertas", `<p>O bloco da Mesa mostra o último do SE dez/26 com a variação, o intradiário de hoje e os produtos de referência (jan/27, 1T27, Cal 27). Alertas (fictícios): maior variação do dia no SE acima de 2,5% com pelo menos 3 negócios; produto anual sem negócio há 5 dias úteis ou mais; spread NE − SE do M+1 maior que R$ 25.</p>`],
  ];
  area.innerHTML = `<section class="cab"><p class="rotulo">Mercado · fonte e método</p><h1>Um exemplo com dados fictícios, pronto para receber os negócios da BBCE</h1>
      <p class="lead">O Mercado não existe no app original. Esta função mostra como os negócios seriam lidos no hub; os números são simulados.</p>${meta()}</section>
    <div class="doc"><nav aria-label="Capítulos"><span class="rotulo">Capítulos</span>${caps.map((c, i) => `<a href="#mkt/metodo" data-ircap="${i + 1}">${i + 1} · ${c[0]}</a>`).join("")}</nav>
      <article>${caps.map((c, i) => `<section class="cap" id="m-cap-${i + 1}"><span class="n">${i + 1}</span><div><h2>${c[0]}</h2>${c[1]}</div></section>`).join("")}<div class="fim"></div></article></div>`;
  area.querySelectorAll("[data-ircap]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); document.getElementById("m-cap-" + a.dataset.ircap).scrollIntoView({ behavior: "smooth", block: "start" }); }));
}

/* =====================================================================================================================
   MESA, ALERTAS E REGISTRO
   ===================================================================================================================== */
function blocoMesa(el) {
  const pinta = () => {
    const a = est("SE", "M1"), H = a.hoje, W = 360, Hh = 62;
    let s = "";
    if (H.length > 1) { const lo = Math.min(...H.map(q => q.p)), hi = Math.max(...H.map(q => q.p)), x = sec_ => 4 + (W - 60) * (sec_ - ABRE) / (FECHA - ABRE), y = v => Hh - 12 - (Hh - 20) * (v - lo) / ((hi - lo) || 1);
      s = `<polyline points="${H.map(q => `${x(q.s).toFixed(1)},${y(q.p).toFixed(1)}`).join(" ")}" fill="none" stroke="var(--accent)" stroke-width="1.6"/>` +
        `<circle cx="${x(H.at(-1).s)}" cy="${y(H.at(-1).p)}" r="3.5" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/><text x="${x(H.at(-1).s) + 6}" y="${y(H.at(-1).p) + 4}" class="forte">${n(H.at(-1).p, 2)}</text>` +
        `<text x="4" y="${Hh}">9h</text><text x="${W - 56}" y="${Hh}" text-anchor="end">18h</text><text x="${x(H.find(q => q.p === hi).s)}" y="${y(hi) - 4}" text-anchor="middle">máx. ${n(hi, 2)}</text>`; }
    el.innerHTML = `<p class="resp">SE dez/26 <span class="num">${a.ult ? rs(a.ult.p) : "—"}</span></p>
      <p class="det">${fmtVar(a)} no dia · ${n(a.nHoje)} negócios · último às <span data-m-hora>${hms(ultimoNeg().s)}</span> ${FICT}</p>
      <div class="mini"><svg viewBox="0 0 ${W} ${Hh + 2}" role="img" aria-label="Intradiário SE dez/26 (fictício)">${s}</svg>
      <table class="mini-t" style="margin-top:6px"><tbody>${["M2", "T1", "A1"].map(id => { const r = est("SE", id); return `<tr><th>SE ${PROD[id].rot}</th><td class="n"><strong>${r.ult ? n(r.ult.p, 2) : "—"}</strong></td><td class="n">${fmtVarPct(r)}</td><td class="n fraco">${r.nHoje} neg.</td></tr>`; }).join("")}</tbody></table></div>`;
    Hub.prepara(el);
  };
  pinta(); ouvir(el, q => { if (q.sub === "SE") pinta(); else pintaHora(); });
}
function alertasMkt() {
  const u = ultimoNeg(), quando = `${ddmm(HOJE)} ${hm(u.s)}`, L = [];
  const fortes = PRODS.map(p => est("SE", p.id)).filter(r => r.nHoje >= 3 && r.varPct != null && Math.abs(r.varPct) >= 0.025).sort((a, b) => Math.abs(b.varPct) - Math.abs(a.varPct));
  if (fortes.length) { const r = fortes[0]; L.push({ nivel: "info", quando, texto: `[fictício] SE ${PROD[r.prod].rot} ${seta(r.var)} ${sn(r.varPct * 100, 1)}% no dia (${rs(r.ult.p)}, ${r.nHoje} negócios).`, aba: "candles" }); }
  const velhos = PRODS.filter(p => p.grupo === 2).map(p => est("SE", p.id)).filter(r => r.ult && r.diasSem >= 5).sort((a, b) => b.diasSem - a.diasSem);
  if (velhos.length) { const r = velhos[0]; L.push({ nivel: "info", quando, texto: `[fictício] SE ${PROD[r.prod].rot} sem negócio há ${r.diasSem} dias úteis (último ${rs(r.ult.p)} em ${ddmm(DIAS[r.ult.d])}).`, aba: "curva" }); }
  const m1 = est("SE", "M1"), ne = est("NE", "M1");
  if (m1.ult && ne.ult && Math.abs(ne.ult.p - m1.ult.p) > 25) L.push({ nivel: "info", quando, texto: `[fictício] Spread NE − SE dez/26 em ${sn(ne.ult.p - m1.ult.p, 2)} R$/MWh.`, aba: "curva" });
  return L;
}
Hub.registrar({
  id: "mkt", nome: "Mercado", longo: "Mercado · BBCE (exemplo, dados fictícios)",
  pergunta: "Onde o mercado negocia o SE hoje? (exemplo fictício)",
  abas: [
    { id: "candles", nome: "Produtos e candles", montar: abaCandles },
    { id: "curva", nome: "Curva", montar: abaCurva },
    { id: "negocios", nome: "Negócios", montar: abaNegocios },
    { id: "metodo", nome: "Fonte e método", montar: abaMetodo },
  ],
  bloco: blocoMesa, alertas: alertasMkt, metodologia: "metodo",
});
})(this);
