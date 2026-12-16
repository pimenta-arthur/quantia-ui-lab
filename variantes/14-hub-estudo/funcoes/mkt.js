/* funcoes/mkt.js · Mercado (BBCE) · variante 14 · DADOS FICTÍCIOS
 * Não existe no app: gerador com semente fixa (como o da variante 13: aleatório mulberry32, Poisson de negócios por dia,
 * passeio aleatório do preço justo, um negócio novo a cada 1 a 4 s), reorganizado como a marketsheet do Trayport Joule:
 * colunas = submercados, linhas = produtos em blocos (curto prazo, meses, trimestres, semestres, anos) com divisórias
 * recolhíveis; último em cinza quando não é de hoje; Enter abre profundidade e negócios; Espaço mostra a composição dos
 * preços derivados; spreads entre submercados como colunas opcionais. Estado da cotação (firme, indicativa, curva) no
 * fundo da célula; variação só com ▲▼ e sinal, sem verde/vermelho na mesma grade. Nada daqui entra nas contas reais. */
(function () {
"use strict";
const { n, sn, pct, esc, rot, dataBr, ddmm, ls, ok, isoDia, MESC } = Q.u;

/* ---------------- aleatório com semente ---------------- */
function semente(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const RND = semente(20261209);
const gauss = (r = RND) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
const poisson = (lam, r = RND) => { if (lam <= 0) return 0; const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= r(); } while (p > L && k < 200); return k - 1; };
const p2 = v => String(v).padStart(2, "0");
const arred = v => Math.round(v * 20) / 20;

/* ---------------- calendário: hoje real do navegador, 20 dias úteis antes ---------------- */
const HOJE = isoDia(Q.u.HOJE), FERIADOS = new Set(["2026-11-02", "2026-11-20", "2026-12-25", "2027-01-01"]);
const somaDias = (s, k) => { const t = new Date(s + "T12:00:00"); t.setDate(t.getDate() + k); return isoDia(t); };
const util = s => { const w = new Date(s + "T12:00:00").getDay(); return w !== 0 && w !== 6 && !FERIADOS.has(s); };
const DIAS = []; for (let t = HOJE; DIAS.length < 20;) { t = somaDias(t, -1); if (util(t)) DIAS.unshift(t); }
DIAS.push(HOJE);
const T = DIAS.length - 1, ABRE = 9 * 3600, FECHA = 18 * 3600;
const agoraReal = () => { const d = new Date(); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(); };
const T0 = performance.now(), INI = (() => { const s = agoraReal(); return s > ABRE + 1800 && s < FECHA ? s : 14 * 3600 + 30 * 60; })();
const agoraS = () => Math.min(FECHA, INI + (performance.now() - T0) / 1000);
const hms = s => `${p2(Math.floor(s / 3600))}:${p2(Math.floor(s / 60) % 60)}:${p2(Math.floor(s) % 60)}`;
const hm = s => hms(s).slice(0, 5);

/* ---------------- produtos relativos ao mês corrente ---------------- */
const M0 = HOJE.slice(0, 7), Y0 = +M0.slice(0, 4), mesN = p => +p.slice(5, 7);
const somaMes = Q.u.somaMes, diasMes = p => new Date(+p.slice(0, 4), mesN(p), 0).getDate(), rotM = p => `${MESC[mesN(p) - 1]}/${p.slice(2, 4)}`;
const PRODS = [];
const add = (id, rot_, grupo, meses, extra = {}) => PRODS.push({ id, rot: rot_, grupo, meses, h: meses.reduce((a, p) => a + diasMes(p) * 24, 0), ...extra });
const segSemana = (() => { let t = somaDias(HOJE, 1); while (new Date(t + "T12:00:00").getDay() !== 1) t = somaDias(t, 1); return t; })();
add("BAL", `Balanço ${rotM(M0)}`, "curto", [M0], { lam: 5, nota: `de ${ddmm(somaDias(HOJE, 1))} ao fim do mês` });
add("SEM", `Semana ${ddmm(segSemana)}–${ddmm(somaDias(segSemana, 4))}`, "curto", [segSemana.slice(0, 7)], { lam: 2.5, h: 5 * 24 });
for (let k = 1; k <= 6; k++) { const p = somaMes(M0, k); add("M" + k, rotM(p), "meses", [p], { lam: [14, 6, 3, 1.4, 1, 0.8][k - 1], h_: k }); }
const triIni = (() => { const m = mesN(M0), y = Y0, q = Math.ceil(m / 3); return q === 4 ? `${y + 1}-01` : `${y}-${p2(q * 3 + 1)}`; })();
for (let k = 0; k < 4; k++) { const p = somaMes(triIni, 3 * k); add("T" + (k + 1), `${Math.ceil(mesN(p) / 3)}T${p.slice(2, 4)}`, "tri", [p, somaMes(p, 1), somaMes(p, 2)], { lam: [2.4, 1.2, 0.6, 0.45][k] }); }
const semIni = (() => { const m = mesN(M0); return m <= 6 ? `${Y0}-07` : `${Y0 + 1}-01`; })();
for (let k = 0; k < 2; k++) { const p = somaMes(semIni, 6 * k); add("S" + (k + 1), `${mesN(p) <= 6 ? 1 : 2}S${p.slice(2, 4)}`, "sem", Array.from({ length: 6 }, (_, i) => somaMes(p, i)), { lam: [0.8, 0.5][k] }); }
for (let k = 1; k <= 5; k++) { const y = Y0 + k; add("A" + k, `Cal ${String(y).slice(2)}`, "ano", Array.from({ length: 12 }, (_, i) => `${y}-${p2(i + 1)}`), { lam: [9, 1.3, 0.35, 0.12, 0.05][k - 1] }); }
const PROD = Object.fromEntries(PRODS.map(p => [p.id, p]));
const GRUPOS = [["curto", "Curto prazo"], ["meses", "Meses"], ["tri", "Trimestres"], ["sem", "Semestres"], ["ano", "Anos"]];
// composição de preços derivados: o produto pelos componentes que estão na grade
function componentes(p) {
  const em = ids => ids.every(Boolean) ? ids : null;
  if (p.grupo === "tri") return em(p.meses.map(m => PRODS.find(q => q.grupo === "meses" && q.meses[0] === m)));
  if (p.grupo === "sem") return em(PRODS.filter(q => q.grupo === "tri" && q.meses.every(m => p.meses.includes(m))).length === 2 ? PRODS.filter(q => q.grupo === "tri" && q.meses.every(m => p.meses.includes(m))) : [null]);
  if (p.grupo === "ano") { const s = PRODS.filter(q => q.grupo === "sem" && q.meses.every(m => p.meses.includes(m))); return s.length === 2 ? s : null; }
  return null;
}
const SUBS = [["SE", "SE/CO"], ["S", "S"], ["NE", "NE"], ["N", "N"]];
const SUBN = Object.fromEntries(SUBS);
const MULT = { SE: 1, S: 0.26, NE: 0.15, N: 0.09 };
const SAZ = [0.8, 0.74, 0.77, 0.84, 0.95, 1.06, 1.18, 1.3, 1.36, 1.26, 1.02, 0.88], UMIDO = [1, 1, 1, 0.9, 0.6, 0.3, 0.2, 0.15, 0.15, 0.3, 0.6, 0.9];
function justoMes(p, sub) {
  const m = mesN(p) - 1, y = +p.slice(0, 4), nivel = 212 * Math.pow(0.965, Math.max(0, y - Y0 - 1)), se = nivel * SAZ[m];
  return se + ({ SE: 0, S: -3 - 2 * (1 - UMIDO[m]), NE: -(5 + 44 * UMIDO[m]), N: -(3 + 36 * UMIDO[m]) })[sub];
}
const justo0 = (p, sub) => p.meses.reduce((a, m) => a + justoMes(m, sub) * diasMes(m), 0) / p.meses.reduce((a, m) => a + diasMes(m), 0);

/* ---------------- histórico fictício e livro de ofertas ---------------- */
const NEG = [], POR = {}, LIVRO = {};
let SEQ = 0, VER = 0;
const chave = (sub, pid) => sub + "|" + pid;
function addNeg(q) { const L = POR[chave(q.sub, q.prod)] || (POR[chave(q.sub, q.prod)] = []); q.dp = L.length ? q.p - L[L.length - 1].p : 0; q.id = ++SEQ; NEG.push(q); L.push(q); VER++; return q; }
const FATOR = {};
(function gerar() {
  const C = DIAS.map(() => gauss()), brutos = [];
  PRODS.forEach(p => { const f = [1]; for (let d = 1; d <= T; d++) f[d] = f[d - 1] * Math.exp(0.008 * (0.7 * C[d] + 0.7 * gauss())); FATOR[p.id] = f.map(v => v / f[T]); });
  PRODS.forEach(p => SUBS.forEach(([sub]) => {
    const j0 = justo0(p, sub), lam = p.lam * MULT[sub];
    for (let d = 0; d <= T; d++) {
      let l = lam * (0.5 + RND()); if (d === T) l *= (agoraS() - ABRE) / (FECHA - ABRE);
      const k = poisson(l), fim = d === T ? agoraS() : FECHA;
      for (let i = 0; i < k; i++) brutos.push({ d, s: Math.floor(ABRE + RND() * (fim - ABRE)), prod: p.id, sub, p: arred(j0 * FATOR[p.id][d] * (1 + 0.003 * gauss())), v: [1, 2, 3, 5, 5, 10, 10, 15, 20, 25][Math.floor(RND() * 10)] * (p.grupo === "ano" ? 0.5 : 1) });
    }
    // livro: firme se líquido, indicativo se pouco, vazio se nada
    const liq = lam * (0.6 + 0.8 * RND()), estado = liq > 1.6 ? "firme" : liq > 0.25 ? "indic" : "vazio";
    LIVRO[chave(sub, p.id)] = { estado, j: j0, larg: Math.max(0.4, j0 * (0.003 + 0.01 / Math.max(0.3, liq))) };
  }));
  brutos.sort((a, b) => a.d - b.d || a.s - b.s).forEach(addNeg);
})();
const CACHE = {};
function est(sub, pid) {
  const k = chave(sub, pid), c = CACHE[k]; if (c && c.ver === VER) return c;
  const L = POR[k] || [], r = { ver: VER, ult: L[L.length - 1] || null, hoje: [], ant: null };
  for (let i = L.length - 1; i >= 0; i--) { if (L[i].d === T) r.hoje.push(L[i]); else { r.ant = L[i]; break; } }
  r.hoje.reverse();
  r.mw = r.hoje.reduce((a, q) => a + q.v, 0);
  r.var = r.hoje.length && r.ant ? r.ult.p - r.ant.p : null;
  r.velho = !r.ult || r.ult.d !== T;
  const porDia = {}; L.forEach(q => { porDia[q.d] = q.p; }); r.fech = Object.keys(porDia).map(Number).sort((a, b) => a - b).map(d => porDia[d]);
  const lv = LIVRO[k], ref = r.ult ? r.ult.p : lv.j;
  r.estado = lv.estado;
  if (lv.estado !== "vazio") { r.compra = arred(ref - lv.larg / 2); r.venda = arred(ref + lv.larg / 2); r.prof = [0, 1, 2].map(i => ({ c: arred(r.compra - i * lv.larg * 0.6), qc: [5, 10, 15, 20, 25][(SEQ + i * 3 + pid.length) % 5], v: arred(r.venda + i * lv.larg * 0.6), qv: [5, 10, 15, 20, 25][(SEQ + i * 7 + sub.length) % 5] })); }
  CACHE[k] = r; return r;
}
// preço de referência de um produto num submercado: último de hoje > meio do livro > último antigo > composição
function preco(sub, p, prof = 0) {
  const r = est(sub, p.id);
  if (r.ult && !r.velho) return { v: r.ult.p, fonte: "último de hoje" };
  if (r.compra != null && r.estado === "firme") return { v: (r.compra + r.venda) / 2, fonte: "meio do livro firme" };
  const cs = prof < 3 ? componentes(p) : null;
  if (cs) { const ps = cs.map(c => preco(sub, c, prof + 1)); if (ps.every(x => ok(x.v))) return { v: ps.reduce((a, x, i) => a + x.v * cs[i].h, 0) / cs.reduce((a, c) => a + c.h, 0), fonte: "composição", cs, ps }; }
  if (r.ult) return { v: r.ult.p, fonte: `último de ${ddmm(DIAS[r.ult.d])}` };
  return { v: null, fonte: "sem negócio nem oferta" };
}
function composicao(sub, p) {
  const cs = componentes(p); if (!cs) return null;
  const ps = cs.map(c => preco(sub, c)); if (!ps.every(x => ok(x.v))) return null;
  const H = cs.reduce((a, c) => a + c.h, 0);
  return { cs, ps, H, v: ps.reduce((a, x, i) => a + x.v * cs[i].h, 0) / H };
}

/* ---------------- tempo real simulado ---------------- */
const OUV = new Set(), RV = Math.random;
const PESOS = PRODS.flatMap(p => SUBS.map(([sub]) => ({ sub, prod: p.id, w: p.lam * MULT[sub] }))), PT = PESOS.reduce((a, x) => a + x.w, 0);
let encerrado = false;
function novoNegocio() {
  const s = Math.floor(agoraS()); if (s >= FECHA) { encerrado = true; return null; }
  let a = RV() * PT, e = PESOS[0]; for (const x of PESOS) { a -= x.w; if (a <= 0) { e = x; break; } }
  const p = PROD[e.prod], L = POR[chave(e.sub, e.prod)] || [], ref = L.length ? L[L.length - 1].p : LIVRO[chave(e.sub, e.prod)].j;
  return addNeg({ d: T, s, prod: e.prod, sub: e.sub, p: arred(ref * (1 + 0.0025 * gauss(RV))), v: [1, 2, 3, 5, 5, 10, 15][Math.floor(RV() * 7)] * (p.grupo === "ano" ? 0.5 : 1), vivo: true });
}
function tique() {
  const q = novoNegocio();
  if (q) OUV.forEach(o => { if (!o.el.isConnected) { OUV.delete(o); return; } try { o.fn(q); } catch (err) { console.error("Mercado", err); } });
  if (!encerrado) setTimeout(tique, 1000 + RV() * 3000);
}
setTimeout(tique, 1500);
const ouvir = (el, fn) => OUV.add({ el, fn });
let NALE = 0;
function alertaVivo() {
  const hoje = NEG.filter(q => q.d === T); if (!hoje.length) return null;
  const q = hoje[Math.floor(RV() * Math.min(hoje.length, 40)) + Math.max(0, hoje.length - 40)] || hoje[hoje.length - 1];
  const p = PROD[q.prod], r = est(q.sub, q.prod), ant = r.ant ? r.ant.p : null, vr = ant ? (r.ult.p - ant) / ant : 0, lim = 0.012;
  const estado = Math.abs(vr) >= lim ? "disparado" : Math.abs(vr) >= lim * 0.6 ? "pendente" : "recuperando";
  const L = r.hoje.slice(-30);
  NALE++;
  return { id: `mkt:vivo:${NALE}:${q.id}`, estado, sub: q.sub, desde: `${HOJE}T${hm(agoraS())}`, titulo: `${SUBN[q.sub]} ${p.rot}: ${Q.u.seta(vr)} ${sn(vr * 100, 1)}% no dia (R$ ${n(r.ult.p, 2)})`,
    valor: `R$ ${n(r.ult.p, 2)}`, regra: `|variação do dia| ≥ ${n(lim * 100, 1)}% (pendente a partir de ${n(lim * 60, 1)}%)`, rota: "#mkt/grade",
    texto: `Último negócio às ${hms(r.ult.s)}; fechamento anterior R$ ${ant ? n(ant, 2) : "—"} em ${r.ant ? ddmm(DIAS[r.ant.d]) : "—"}. ${r.hoje.length} negócios hoje (${n(r.mw, 0)} MWm). Exemplo fictício.`,
    serie: L.length > 1 ? { xs: L.map(x => x.id), rotX: id => { const x = NEG.find(z => z.id === id); return x ? hm(x.s) : ""; }, series: [{ nome: "Negócios de hoje", cor: "var(--s1)", v: L.map(x => x.p), pontos: true }], refs: ant ? [{ v: ant, nome: "fech. anterior" }] : [], casas: 2 } : null };
}

/* ---------------- preferências ---------------- */
const CH = "quantia-14.mkt";
const PREF = (() => { const s = ls.json(CH) || {}; return { spreads: !!s.spreads, fechados: Array.isArray(s.fechados) ? s.fechados : [], abertos: [] }; })();
const guardar = () => ls.setJson(CH, { spreads: PREF.spreads, fechados: PREF.fechados });
const WID = "mkt:grade", GP = "azul";
const selAtual = () => { const s = Q.selecao(WID, { sub: "SE", prod: "M1" }, GP); return { sub: SUBN[s.sub] ? s.sub : "SE", prod: PROD[s.prod] ? s.prod : "M1" }; };
const ORIG = `<h4>De onde vem</h4><p><b>Dados fictícios.</b> O Mercado não existe no app: negócios gerados no navegador com semente fixa (Poisson por dia e passeio aleatório do preço justo), um negócio novo a cada 1 a 4 s. A fonte prevista é a BBCE.</p>`;

/* ---------------- itens ---------------- */
// velas diárias (abertura, máxima, mínima, fechamento, volume, médio ponderado) de um produto num submercado
function velasDia(sub, pid) {
  const V = {}; (POR[chave(sub, pid)] || []).forEach(q => { const v = V[q.d] || (V[q.d] = { d: q.d, o: q.p, h: q.p, l: q.p, c: q.p, v: 0, pv: 0, qt: 0 }); v.h = Math.max(v.h, q.p); v.l = Math.min(v.l, q.p); v.c = q.p; v.v += q.v; v.pv += q.p * q.v; v.qt++; });
  return DIAS.map((_, d) => V[d] || null);
}
const NOMEG = { curto: "Curto prazo", meses: "Mês", tri: "Trimestre", sem: "Semestre", ano: "Ano" };
const entrega = p => p.id === "SEM" ? p.rot.replace("Semana ", "") : p.id === "BAL" ? p.nota : `${rotM(p.meses[0])}${p.meses.length > 1 ? ` a ${rotM(p.meses[p.meses.length - 1])}` : ""}`;
function itemCel(p, sub) {
  const r = est(sub, p.id), pr = preco(sub, p), comp = composicao(sub, p), Vd = velasDia(sub, p.id), vh = Vd[T];
  const ult = r.ult ? `R$ ${n(r.ult.p, 2)} ${r.velho ? `em ${dataBr(DIAS[r.ult.d])}` : `às ${hms(r.ult.s)}`}` : "nenhum nos últimos 20 dias úteis";
  const n20 = Vd.filter(Boolean).reduce((a, v) => a + v.qt, 0), vwap = vh && vh.v ? vh.pv / vh.v : null, ref = r.ant ? r.ant.p : null;
  return { id: `mkt:cel:${p.id}:${sub}`, titulo: `${SUBN[sub]} · ${p.rot}`, rota: "#mkt/grade",
    dica: `${SUBN[sub]} ${p.rot} · último ${ult}${r.estado !== "vazio" ? ` · compra ${n(r.compra, 2)} / venda ${n(r.venda, 2)} (${r.estado === "firme" ? "firme" : "indicativa"})` : " · sem oferta"}`,
    valor: ok(pr.v) ? `<span class="${r.velho ? "velho-v" : ""}">R$ ${n(pr.v, 2)}</span> <span class="stat-un">${esc(pr.fonte)}</span>` : Q.ausente("sem negócio nem oferta"),
    quando: r.ult ? Q.frescor(r.velho ? DIAS[r.ult.d] : `${HOJE}T${hm(r.ult.s)}`, 0, "Último negócio").html : `<span class="fr sem">sem negócio</span>`,
    chaves: [{ r: "Último", v: r.ult ? n(r.ult.p, 2) : "—", d: r.ult ? (r.velho ? ddmm(DIAS[r.ult.d]) : hms(r.ult.s)) : "", forte: true }, { r: "Fech. anterior", v: ref != null ? n(ref, 2) : "—", d: r.ant ? ddmm(DIAS[r.ant.d]) : "" },
      { r: "Variação do dia", v: r.var != null ? `${Q.u.seta(r.var)} ${sn(r.var, 2)}` : "—", d: r.var != null && ref ? `${sn(r.var / ref * 100, 1)}%` : "sem negócio hoje" }, { r: "Faixa de hoje", v: vh ? n(vh.l, 2) : "—", d: vh ? `a ${n(vh.h, 2)}` : "" },
      { r: "Médio ponderado hoje", v: vwap != null ? n(vwap, 2) : "—" }, { r: "Negócios hoje", v: String(r.hoje.length), d: `${n(r.mw, 0)} MWm` }, { r: "Negócios em 20 dias", v: String(n20), d: `${n(n20 / DIAS.length, 1)} por dia` },
      { r: "Livro · compra", v: r.estado !== "vazio" ? n(r.compra, 2) : "—", d: r.estado !== "vazio" ? `venda ${n(r.venda, 2)} · ${r.estado === "firme" ? "firme" : "indicativa"}` : "sem oferta" }],
    resumo: `<p>Último ${ult}${r.var != null ? ` (${Q.u.seta(r.var)} ${sn(r.var, 2)} sobre o fechamento anterior de ${n(r.ant.p, 2)})` : ""}; ${r.hoje.length} negócios hoje, ${n(r.mw, 0)} MWm. Referência da célula: ${esc(pr.fonte)}.</p>`,
    grafico: el => { const ix = Vd.map((v, d) => v ? d : null).filter(d => d != null); if (ix.length < 2) return;
      Q.grafico(el, { xs: ix.map(d => DIAS[d]), rotX: ddmm, h: 140, legTitulo: "Candles diários · 20 dias", series: [{ nome: "Mín.–máx.", cor: "var(--s1)", tipo: "faixa", lo: ix.map(d => Vd[d].l), hi: ix.map(d => Vd[d].h) }, { nome: "Fechamento", cor: "var(--s1)", v: ix.map(d => Vd[d].c), pontos: true }], casas: 2, fmtY: v => n(v, 0) }); },
    secoes: () => [
      { titulo: "Produto", html: `<dl class="det-dl"><dt>Tipo</dt><dd>${NOMEG[p.grupo]}${p.h_ ? ` · M+${p.h_}` : ""}</dd><dt>Entrega</dt><dd>${esc(entrega(p))}</dd><dt>Horas</dt><dd>${n(p.h, 0)}</dd><dt>Submercado</dt><dd>${SUBN[sub]}</dd></dl>` },
      { titulo: "Por submercado", tabela: { colunas: ["Sub.", "Último", "− SE/CO", "Neg. hoje", "Compra / venda"], casas: 2, esq: [],
          linhas: SUBS.map(([z, nm]) => { const rz = est(z, p.id), pz = preco(z, p), pse = preco("SE", p); return [{ h: z === sub ? `<b>${nm}</b>` : nm }, rz.ult ? { v: rz.ult.p, cls: rz.velho ? "ref" : "" } : null, z === "SE" || !ok(pz.v) || !ok(pse.v) ? null : { h: sn(pz.v - pse.v, 2) }, { v: rz.hoje.length, c: 0 }, { h: rz.estado !== "vazio" ? `${n(rz.compra, 2)} / ${n(rz.venda, 2)}` : "—" }]; }) }, nota: "Em cinza, último de outro dia." },
      ...(r.prof ? [{ titulo: `Profundidade do livro (${r.estado === "firme" ? "firme" : "indicativa"})`, tabela: { colunas: ["MWm", "Compra", "Venda", "MWm"], casas: 2, casasCol: [0, 2, 2, 0], linhas: r.prof.map(x => [{ v: x.qc, c: 0 }, x.c, x.v, x.qv]) } }] : []),
      ...(comp ? [{ titulo: "Composição pela curva", tabela: { colunas: ["Componente", "Preço", "Horas", "Fonte"], esq: [3], casas: 2, linhas: comp.cs.map((c, i) => [c.rot, comp.ps[i].v, { h: pct(c.h / comp.H) }, comp.ps[i].fonte]), total: ["Média por horas", comp.v, { h: "100%" }, ""] },
        nota: "Preço derivado: média ponderada por horas dos componentes que estão na grade." }] : []),
      { titulo: "Velas por dia", tabela: { colunas: ["Dia", "Abertura", "Máx.", "Mín.", "Fech.", "MWm", "Neg."], casas: 2, casasCol: [null, 2, 2, 2, 2, 0, 0],
          linhas: Vd.map((v, d) => v ? [ddmm(DIAS[d]), v.o, v.h, v.l, v.c, v.v, v.qt] : null).filter(Boolean).reverse() } },
    ],
    dados: () => ({ titulo: "Últimos negócios", colunas: ["Dia", "Hora", "Preço", "MWm", "Δ"], casasCol: [null, null, 2, 0, 2], linhas: (POR[chave(sub, p.id)] || []).slice(-60).reverse().map(q => [dataBr(DIAS[q.d]), hms(q.s), q.p, { v: q.v, c: q.v % 1 ? 1 : 0 }, { h: q.dp ? `${Q.u.seta(q.dp)} ${sn(q.dp, 2)}` : "=" }]), nota: "últimos 60 negócios" }),
    origem: ORIG + `<h4>Célula</h4><p>Compra e venda: melhor oferta do livro (${r.estado === "firme" ? "firme" : r.estado === "indic" ? "indicativa" : "sem oferta"}). Último: preço do último negócio; em cinza quando não foi hoje (Trayport). Referência: último de hoje → meio do livro firme → composição → último antigo.</p>` };
}
function itemSpread(p, sub) {
  const a = preco("SE", p), b = preco(sub, p), v = ok(a.v) && ok(b.v) ? a.v - b.v : null;
  return { id: `mkt:spr:${p.id}:${sub}`, titulo: `Spread SE/CO − ${SUBN[sub]} · ${p.rot}`, rota: "#mkt/grade", dica: `SE/CO − ${SUBN[sub]} ${p.rot}: ${n(v, 2)}`,
    valor: ok(v) ? n(v, 2) : Q.ausente("falta preço de uma das pernas"),
    resumo: `<p>Coluna derivada: SE/CO ${n(a.v, 2)} (${a.fonte}) − ${SUBN[sub]} ${n(b.v, 2)} (${b.fonte}) = <b>${n(v, 2)}</b>.</p>`,
    dados: () => ({ colunas: ["Perna", "Preço", "Fonte"], linhas: [["SE/CO", a.v, a.fonte], [SUBN[sub], b.v, b.fonte], ["Spread", v, "SE/CO − " + SUBN[sub]]], casas: 2 }), origem: ORIG + `<p>Spread de submercado = referência do SE/CO − referência do outro submercado, no mesmo produto.</p>` };
}

/* ---------------- grade produto × período ---------------- */
function celulas(p, sub, sel, ri, ci) {
  const r = est(sub, p.id), pr = preco(sub, p), it = itemCel(p, sub), selC = sel.sub === sub ? " col-sel" : "";
  const temC = r.estado !== "vazio";
  const ultHtml = r.ult && !r.velho ? `${n(r.ult.p, 2)}${r.var != null ? `<small class="var">${Q.u.seta(r.var)}${n(Math.abs(r.var), 2)}</small>` : ""}`
    : pr.fonte === "composição" ? `<i class="deriv-v">≈ ${n(pr.v, 2)}</i>` : r.ult ? `<span class="velho-v">${n(r.ult.p, 2)}</span><small class="dia">${ddmm(DIAS[r.ult.d])}</small>` : `<span class="ausente">—</span>`;
  return `<td class="c ${temC ? r.estado : "vazio"}${selC} ini" data-mc="${ri},${ci}" ${Q.item({ ...it, id: it.id + ":c" })}>${temC ? n(r.compra, 2) : `<span class="ausente">—</span>`}</td>
    <td class="c ${temC ? r.estado : "vazio"}${selC}" data-mc="${ri},${ci + 1}" ${Q.item({ ...it, id: it.id + ":v" })}>${temC ? n(r.venda, 2) : `<span class="ausente">—</span>`}</td>
    <td class="c u${r.velho ? " velho" : ""}${selC}" data-mc="${ri},${ci + 2}" ${Q.item(it)}>${ultHtml}</td>`;
}
function linhaProd(p, ri, sel) {
  const ab = PREF.abertos.includes(p.id);
  let h = `<tr class="lp${sel.prod === p.id ? " lin-sel" : ""}" data-prod="${p.id}"><th scope="row"><button type="button" class="ico-btn mini-btn" data-exp="${p.id}" aria-expanded="${ab}" data-dica="Profundidade e negócios · Enter">${ab ? "▾" : "▸"}</button><span class="p-rot">${esc(p.rot)}</span>${componentes(p) ? `<span class="deriv" data-dica="Tem preço derivado da curva: Espaço mostra a composição">∑</span>` : ""}</th>`;
  SUBS.forEach(([sub], j) => { h += celulas(p, sub, sel, ri, j * 3); });
  if (PREF.spreads) ["S", "NE", "N"].forEach((sub, j) => { const it = itemSpread(p, sub), a = preco("SE", p), b = preco(sub, p); h += `<td class="c spr${j === 0 ? " ini" : ""}" data-mc="${ri},${12 + j}" ${Q.item(it)}>${ok(a.v) && ok(b.v) ? n(a.v - b.v, 2) : `<span class="ausente">—</span>`}</td>`; });
  h += `</tr>`;
  if (ab) {
    h += `<tr class="exp" data-expde="${p.id}"><th scope="row"><span class="fraco">${p.nota ? esc(p.nota) : `${p.meses.length > 1 ? `${rotM(p.meses[0])} a ${rotM(p.meses[p.meses.length - 1])}` : rotM(p.meses[0])} · ${n(p.h, 0)} h`}</span></th>${SUBS.map(([sub]) => { const r = est(sub, p.id);
      return `<td colspan="3" class="ini"><div class="prof">${r.prof ? `<table><thead><tr><th>MWm</th><th class="num">Compra</th><th class="num">Venda</th><th>MWm</th></tr></thead><tbody>${r.prof.map(x => `<tr><td>${x.qc}</td><td class="num">${n(x.c, 2)}</td><td class="num">${n(x.v, 2)}</td><td>${x.qv}</td></tr>`).join("")}</tbody></table>` : `<p class="fraco">Sem oferta no livro.</p>`}
        <ul class="negs">${(POR[chave(sub, p.id)] || []).slice(-4).reverse().map(q => `<li><span>${q.d === T ? hm(q.s) : ddmm(DIAS[q.d])}</span><b>${n(q.p, 2)}</b><span>${q.v} MWm</span></li>`).join("") || `<li class="fraco">sem negócios</li>`}</ul></div></td>`; }).join("")}${PREF.spreads ? `<td colspan="3" class="ini"></td>` : ""}</tr>`;
  }
  return h;
}
function htmlGrade(sel) {
  let ri = 0, corpo = "";
  GRUPOS.forEach(([g, nome]) => {
    const ps = PRODS.filter(p => p.grupo === g), fechado = PREF.fechados.includes(g);
    corpo += `<tr class="divisoria"><th colspan="${PREF.spreads ? 16 : 13}"><button type="button" data-grupo-mkt="${g}" aria-expanded="${!fechado}"><span>${fechado ? "▸" : "▾"}</span>${nome}<small>${ps.length} ${ps.length === 1 ? "produto" : "produtos"}</small></button></th></tr>`;
    if (!fechado) ps.forEach(p => { corpo += linhaProd(p, ri++, sel); });
  });
  return `<table class="mgrade${PREF.spreads ? " com-spr" : ""}" aria-label="Grade produto por período e submercado">
    <thead><tr><th rowspan="2" class="canto">Produto</th>${SUBS.map(([s, nome]) => `<th colspan="3" class="ini sub-cab${sel.sub === s ? " col-sel" : ""}"><button type="button" data-subcol="${s}" data-dica="Escolher ${nome} (propaga para o grupo de vínculo)">${nome}</button></th>`).join("")}${PREF.spreads ? `<th colspan="3" class="ini sub-cab">Spreads</th>` : ""}</tr>
    <tr>${SUBS.map(() => `<th class="num ini">Compra</th><th class="num">Venda</th><th class="num">Último</th>`).join("")}${PREF.spreads ? `<th class="num ini">SE−S</th><th class="num">SE−NE</th><th class="num">SE−N</th>` : ""}</tr></thead>
    <tbody>${corpo}</tbody></table>`;
}
const selHtml = r => `<div><span class="resp-rot">Último</span><b class="${r.velho ? "velho-v" : ""}">${r.ult ? n(r.ult.p, 2) : "—"}</b>${r.ult ? Q.frescor(r.velho ? DIAS[r.ult.d] : `${HOJE}T${hm(r.ult.s)}`, 0, "Último negócio").html : ""}</div>
    <div><span class="resp-rot">Variação do dia</span><b>${r.var != null ? `${Q.u.seta(r.var)} ${sn(r.var, 2)}` : Q.ausente("sem negócio hoje")}</b></div><div><span class="resp-rot">Hoje</span><b>${r.hoje.length}</b><span class="fraco">${n(r.mw, 0)} MWm</span></div>`;
function abaGrade(el) {
  const desenhar = () => {
    const sel = selAtual(), p = PROD[sel.prod], r = est(sel.sub, p.id);
    el.innerHTML = `<div class="cartao mk-cartao"><div class="cartao-cab"><h2>${Q.botaoGrupo(WID, GP)}Grade produto × período</h2>
        <div class="ctl"><span class="mk-vivo"><i></i>${encerrado ? "pregão encerrado" : `ao vivo · último <b data-hora>${hms((NEG[NEG.length - 1] || { s: agoraS() }).s)}</b>`}</span><button type="button" class="chip" id="mk-spr" aria-pressed="${PREF.spreads}">Spreads entre submercados</button></div></div>
        <div class="mk-leg"><span><i class="sw firme"></i>firme</span><span><i class="sw indic"></i>indicativa</span><span><i class="deriv-v">≈</i> derivado da curva</span><span><span class="velho-v">cinza</span> último de outro dia</span><span>▲▼ variação do dia, sem cor</span><span class="fraco">Setas movem · Enter abre profundidade · Espaço mostra a composição · clique abre o detalhe</span></div>
        <div class="tab-rola livre mk-rola" id="mk-rola">${htmlGrade(sel)}</div></div>
      <div class="grade2">
        <div class="cartao" id="mk-selc"><div class="cartao-cab"><h2>${Q.botaoGrupo(WID, GP)}<span data-mk-tit>${SUBN[sel.sub]} · ${esc(p.rot)}</span></h2><div class="ctl">${Q.seletor(WID, "sub", SUBS, sel.sub, "Submercado")}</div></div>
          <div class="mk-sel">${selHtml(r)}</div>
          <div id="mk-graf"></div></div>
        <div class="cartao"><div class="cartao-cab"><h2>Mapa de atividade de hoje</h2><span class="fraco">intensidade pelo volume (MWm)</span></div><div id="mk-mapa">${mapa()}</div></div>
      </div>`;
    grafSel();
    el.querySelector("#mk-spr").onclick = e => { PREF.spreads = !PREF.spreads; guardar(); e.currentTarget.setAttribute("aria-pressed", String(PREF.spreads)); repintar(); };
  };
  const grafSel = () => { const g = el.querySelector("#mk-graf"); if (!g) return; const sel = selAtual(), r = est(sel.sub, sel.prod), L = r.hoje;
    if (L.length < 2) { g.innerHTML = `<p class="fraco">Menos de dois negócios hoje: ${r.ult ? `último em ${dataBr(DIAS[r.ult.d])} a ${n(r.ult.p, 2)}` : "sem negócios"}.</p>`; return; }
    Q.grafico(g, { xs: L.map(q => q.id), rotX: id => { const q = NEG[id - 1]; return q ? hm(q.s) : ""; }, h: 170, titulo: "Negócios de hoje", series: [{ nome: "Preço", cor: "var(--s1)", v: L.map(q => q.p), pontos: true }], refs: r.ant ? [{ v: r.ant.p, nome: "fechamento anterior" }] : [], casas: 2, fmtY: v => n(v, 1) }); };
  // trocar o submercado ou o produto atualiza no lugar: a grade (seleção), o título, os números e o gráfico; nada é recriado
  const atualizar = () => { const sel = selAtual(), p = PROD[sel.prod], r = est(sel.sub, p.id), c = el.querySelector("#mk-selc"); if (!c) { desenhar(); return; }
    c.querySelector("[data-mk-tit]").textContent = `${SUBN[sel.sub]} · ${p.rot}`; c.querySelector(".mk-sel").innerHTML = selHtml(r);
    c.querySelectorAll(`[data-sel="${WID}"]`).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === sel.sub)));
    el.querySelectorAll(`[data-grupo="${WID}"]`).forEach(b => { b.outerHTML = Q.botaoGrupo(WID, GP); });
    repintar(); grafSel(); };
  desenhar();
  Q.ouvirVinculo(WID, el, atualizar, GP);
  el.addEventListener("click", e => {
    const g = e.target.closest("[data-grupo-mkt]"); if (g) { const k = g.dataset.grupoMkt; PREF.fechados = PREF.fechados.includes(k) ? PREF.fechados.filter(x => x !== k) : [...PREF.fechados, k]; guardar(); repintar(); return; }
    const x = e.target.closest("[data-exp]"); if (x) { alternarExp(x.dataset.exp); return; }
    const s = e.target.closest("[data-subcol]"); if (s) { Q.selecionar(WID, { sub: s.dataset.subcol }, GP); return; }
    const c = e.target.closest("td.c[data-mc]"); if (c) { const tr = c.closest("tr[data-prod]"), ci = +c.dataset.mc.split(",")[1]; if (tr && ci < 12) { const sub = SUBS[Math.floor(ci / 3)][0]; const s0 = selAtual(); if (s0.sub !== sub || s0.prod !== tr.dataset.prod) setTimeout(() => Q.selecionar(WID, { sub, prod: tr.dataset.prod }, GP), 0); } }
  });
  function repintar(foco) {
    const rola = el.querySelector("#mk-rola"); if (!rola) return;
    const f = foco || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.mc), top = rola.scrollTop, left = rola.scrollLeft;
    rola.innerHTML = htmlGrade(selAtual()); rola.scrollTop = top; rola.scrollLeft = left;
    if (f) { const c = rola.querySelector(`[data-mc="${f}"]`); if (c) c.focus({ preventScroll: true }); }
  }
  function alternarExp(pid) { PREF.abertos = PREF.abertos.includes(pid) ? PREF.abertos.filter(x => x !== pid) : [...PREF.abertos, pid]; repintar(); }
  // ao vivo: atualiza a linha do produto e pisca a célula (neutro, sem verde/vermelho)
  ouvir(el, q => {
    const h = el.querySelector("[data-hora]"); if (h) h.textContent = hms(q.s);
    const tr = el.querySelector(`tr[data-prod="${q.prod}"]`);
    if (tr) { const foco = document.activeElement && tr.contains(document.activeElement) ? document.activeElement.dataset.mc : null;
      const ri = +tr.querySelector("[data-mc]").dataset.mc.split(",")[0], tmp = document.createElement("tbody"); tmp.innerHTML = linhaProd(PROD[q.prod], ri, selAtual());
      const exp = el.querySelector(`tr[data-expde="${q.prod}"]`); if (exp) exp.remove();
      tr.replaceWith(...tmp.children);
      const nt = el.querySelector(`tr[data-prod="${q.prod}"]`), ci = SUBS.findIndex(s => s[0] === q.sub) * 3 + 2, cel = nt && nt.querySelector(`[data-mc$=",${ci}"]`);
      if (cel) { cel.classList.add("pisca"); setTimeout(() => cel.classList.remove("pisca"), 900); }
      if (foco) { const c = el.querySelector(`[data-mc="${foco}"]`); if (c) c.focus({ preventScroll: true }); } }
    const m = el.querySelector("#mk-mapa"); if (m) m.innerHTML = mapa();
    const s = selAtual(); if (s.sub === q.sub && s.prod === q.prod) grafSel();
  });
  // teclado na grade: setas movem, Enter abre profundidade (Trayport: o teclado age na célula selecionada)
  Q.teclaTela = e => {
    const c = document.activeElement && document.activeElement.closest && document.activeElement.closest(".mgrade td[data-mc]"); if (!c) return false;
    const [ri, ci] = c.dataset.mc.split(",").map(Number), mx = PREF.spreads ? 14 : 11;
    const ir = (r2, c2) => { const t = el.querySelector(`.mgrade [data-mc="${r2},${c2}"]`); if (t) { t.focus(); t.scrollIntoView({ block: "nearest", inline: "nearest" }); } return true; };
    if (e.key === "ArrowRight") return ir(ri, Math.min(mx, ci + 1));
    if (e.key === "ArrowLeft") return ir(ri, Math.max(0, ci - 1));
    if (e.key === "ArrowDown") return ir(ri + 1, ci);
    if (e.key === "ArrowUp") return ir(Math.max(0, ri - 1), ci);
    if (e.key === "Enter") { const tr = c.closest("tr[data-prod]"); if (tr) { const f = c.dataset.mc; PREF.abertos = PREF.abertos.includes(tr.dataset.prod) ? PREF.abertos.filter(x => x !== tr.dataset.prod) : [...PREF.abertos, tr.dataset.prod]; repintar(f); } return true; }
    return false;
  };
}
function mapa() {
  const ps = PRODS.filter(p => p.grupo !== "curto"), mx = Math.max(1, ...ps.flatMap(p => SUBS.map(([s]) => est(s, p.id).mw)));
  return `<div class="mapa" style="--n:${ps.length}"><span></span>${ps.map(p => `<span class="mapa-p">${esc(p.rot.replace("Cal ", "’"))}</span>`).join("")}
    ${SUBS.map(([s, nome]) => `<span class="mapa-s">${nome}</span>${ps.map(p => { const r = est(s, p.id), a = r.mw / mx; return `<span class="mapa-c" style="--a:${a.toFixed(3)}" data-dica="${esc(`${nome} ${p.rot}: ${r.hoje.length} negócios, ${n(r.mw, 0)} MWm hoje`)}">${r.hoje.length || ""}</span>`; }).join("")}`).join("")}</div>`;
}

function abaNegocios(el) {
  const wid = "mkt:neg";
  const desenhar = () => {
    const sel = Q.selecao(wid, { sub: "todos" }, GP), sub = SUBN[sel.sub] ? sel.sub : "todos";
    const L = NEG.filter(q => q.d === T && (sub === "todos" || q.sub === sub)).slice(-80).reverse();
    const tb0 = el.querySelector("#mk-neg tbody");
    if (tb0) { tb0.innerHTML = L.map(linhaNeg).join(""); el.querySelectorAll(`[data-sel="${wid}"]`).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === sub))); return; }
    el.innerHTML = `<div class="cartao"><div class="cartao-cab"><h2>${Q.botaoGrupo(wid, GP)}Negócios de hoje</h2><div class="ctl">${Q.seletor(wid, "sub", [["todos", "Todos"], ...SUBS], sub, "Submercado")}<span class="mk-vivo"><i></i>ao vivo</span></div></div>
      <div class="tab-rola alto"><table class="tab fixa" id="mk-neg"><colgroup><col style="width:15%"><col style="width:25%"><col style="width:16%"><col style="width:13%"><col style="width:11%"><col style="width:20%"></colgroup><thead><tr><th>Hora</th><th>Produto</th><th>Submercado</th><th class="num">Preço</th><th class="num">MWm</th><th class="num">Δ sobre o anterior</th></tr></thead>
      <tbody>${L.map(linhaNeg).join("")}</tbody></table></div><p class="cartao-nota">Variação com ▲▼ e sinal, sem cor: aqui a cor fica para o estado da cotação.</p></div>`;
  };
  desenhar();
  Q.ouvirVinculo(wid, el, desenhar, GP);
  ouvir(el, q => { const s = Q.selecao(wid, { sub: "todos" }, GP).sub; if (s !== "todos" && s !== q.sub && SUBN[s]) return; const tb = el.querySelector("#mk-neg tbody"); if (!tb) return; tb.insertAdjacentHTML("afterbegin", linhaNeg(q)); const tr = tb.firstElementChild; tr.classList.add("pisca"); setTimeout(() => tr.classList.remove("pisca"), 900); while (tb.children.length > 80) tb.lastElementChild.remove(); });
}
const linhaNeg = q => `<tr ${Q.item(itemCel(PROD[q.prod], q.sub))}><td>${hms(q.s)}</td><td>${esc(PROD[q.prod].rot)}</td><td>${SUBN[q.sub]}</td><td class="num">${n(q.p, 2)}</td><td class="num">${n(q.v, q.v % 1 ? 1 : 0)}</td><td class="num">${q.dp ? `${Q.u.seta(q.dp)} ${sn(q.dp, 2)}` : "="}</td></tr>`;

/* ---------------- Mesa, alertas, comandos ---------------- */
/* ---------------- widget da Mesa: mini grade produto × submercado (M+1, M+2, M+3, T+1, Cal+1) ---------------- */
const UIW = { modo: "ult" };
const LINHAS_W = [["M1", "M+1"], ["M2", "M+2"], ["M3", "M+3"], ["T1", "T+1"], ["A1", "Cal+1"]];
function celW(p, s, modo, sel) {
  const r = est(s, p.id), pr = preco(s, p), it = itemCel(p, s), cs = sel ? " col-sel" : "";
  if (modo === "cv") return `<td class="num c ${r.estado}${cs}" data-wmc="${p.id}|${s}" ${Q.item({ ...it, id: it.id + ":c" })}>${r.estado !== "vazio" ? `${n(r.compra, 2)}<small>${n(r.venda, 2)}</small>` : `<span class="ausente">—</span>`}</td>`;
  const h = r.ult && !r.velho ? `${n(r.ult.p, 2)}${r.var != null ? `<small>${Q.u.seta(r.var)} ${n(Math.abs(r.var), 2)}</small>` : "<small>hoje</small>"}`
    : pr.fonte === "composição" ? `<i class="deriv-v">≈ ${n(pr.v, 2)}</i><small>derivado</small>` : r.ult ? `<span class="velho-v">${n(r.ult.p, 2)}</span><small class="dia">${ddmm(DIAS[r.ult.d])}</small>` : `<span class="ausente">—</span>`;
  return `<td class="num u${r.velho ? " velho" : ""}${cs}" data-wmc="${p.id}|${s}" ${Q.item(it)}>${h}</td>`;
}
function widgetMercado(corpo, ctx) {
  const sel = Q.selecao(ctx.wid, { sub: "SE" }, ctx.gp), sub = SUBN[sel.sub] ? sel.sub : "SE", modo = UIW.modo;
  ctx.acoes(`<span class="seg mini" role="group" aria-label="O que mostrar">${[["ult", "Último"], ["cv", "Compra · venda"]].map(([k, t]) => `<button type="button" data-wmodo="${k}" aria-pressed="${modo === k}">${t}</button>`).join("")}</span>`);
  corpo.innerHTML = `<div class="wg-rola"><table class="tab wmk"><thead><tr><th>Produto</th>${SUBS.map(([s, nm]) => `<th class="num${s === sub ? " col-sel" : ""}"><button type="button" class="wmk-sub" data-wsub="${s}" aria-pressed="${s === sub}" data-dica="Escolher ${nm} (propaga para o grupo de vínculo)">${nm}</button></th>`).join("")}</tr></thead>
    <tbody>${LINHAS_W.map(([id, r]) => { const p = PROD[id]; return `<tr><th scope="row">${r} <span class="fraco">${esc(p.rot)}</span></th>${SUBS.map(([s]) => celW(p, s, modo, s === sub)).join("")}</tr>`; }).join("")}</tbody></table></div>
    <p class="wg-dica">${modo === "ult" ? "Último negócio, com ▲▼ do dia; em cinza com o dia quando não é de hoje; ≈ derivado da curva" : "Melhor compra (em cima) e venda do livro; fundo azul = firme, âmbar = indicativa"}. Clique abre o produto.</p>`;
  const rodape = () => { const hoje = NEG.filter(q => q.d === T).length;
    ctx.pe({ quando: { data: `${HOJE}T${hm(agoraS())}`, prazo: 0, rotulo: "Último negócio (simulado)" }, estado: "ok", estadoTxt: "Normal · exemplo fictício", nota: `${encerrado ? "pregão encerrado" : "ao vivo"} · ${hoje} negócios hoje` }); };
  rodape();
  ctx.el.querySelectorAll("[data-wmodo]").forEach(b => b.onclick = () => { UIW.modo = b.dataset.wmodo; ctx.remontar(); });
  corpo.querySelectorAll("[data-wsub]").forEach(b => b.onclick = () => Q.selecionar(ctx.wid, { sub: b.dataset.wsub }, ctx.gp));
  // ao vivo: troca só a célula do negócio novo e pisca (sem verde/vermelho)
  ouvir(corpo, q => { const td = corpo.querySelector(`[data-wmc="${q.prod}|${q.sub}"]`);
    if (td && document.activeElement !== td) { const tr = document.createElement("tr"); tr.innerHTML = celW(PROD[q.prod], q.sub, modo, q.sub === sub); const novo = tr.firstElementChild; td.replaceWith(novo); novo.classList.add("pisca"); setTimeout(() => novo.classList.remove("pisca"), 900); }
    rodape(); });
}
const widgets = [{ id: "grade", nome: "Mercado · produto × submercado", tam: "G", ordem: 30, grupo: "azul", rota: "#mkt/grade", montar: widgetMercado }];
// preço de referência de um mês na grade (usado pelo widget do Research para comparar com o esperado)
function precoMes(sub, mes) {
  const p = PRODS.find(q => q.meses.length === 1 && q.meses[0] === mes && q.id !== "SEM"); if (!p) return null;
  const pr = preco(sub, p); return ok(pr.v) ? { v: pr.v, rot: p.rot, fonte: pr.fonte, id: p.id } : null;
}
function comandos() {
  return PRODS.flatMap(p => SUBS.map(([s, nome]) => ({ titulo: `Mercado · ${nome} ${p.rot}`, sub: `${GRUPOS.find(g => g[0] === p.grupo)[1].toLowerCase()} · grade produto × período`, chaves: [s, nome, p.rot, ...p.rot.split(/\s+/), p.id, "bbce", "preco", ...p.meses.slice(0, 1).map(m => m.slice(0, 4))],
    acao: () => { Q.selecionar(WID, { sub: s, prod: p.id }, GP); Q.aposMontar = () => { const c = document.querySelector(`tr[data-prod="${p.id}"] td[data-mc$=",${SUBS.findIndex(x => x[0] === s) * 3 + 2}"]`); if (c) { c.focus(); c.scrollIntoView({ block: "center", inline: "nearest" }); } }; Q.ir("#mkt/grade"); } })));
}

Q.registrar({
  id: "mkt", codigo: "mkt", tecla: 5, nome: "Mercado", icone: "mkt", ficticio: true, sinonimos: ["bbce", "preco", "negocios", "curva", "spread"],
  pergunta: "A que preço o mercado negocia cada produto em cada submercado, agora?",
  frescor: () => `<span class="fr-lbl">BBCE · simulado</span>${Q.frescor(`${HOJE}T${hm(agoraS())}`, 0, "Último negócio").html}`,
  abas: [{ id: "grade", nome: "Grade", montar: abaGrade, chaves: ["marketsheet", "produto", "periodo", "spreads"] }, { id: "negocios", nome: "Negócios", montar: abaNegocios, chaves: ["trades", "fita"] }],
  widgets, comandos, alertaVivo, precoMes,
  alertas: () => [],
});
})();
