/* funcoes/nen.js · Pricing Descolamento (NE e N contra o SE) · variante 14
 * Dados reais de ../13-classica-hub-app/dados/pricing_descolamento/ e as contas do app, sem alteração:
 * ContaDescolamento (resolver a curva do ano ao mês, calcular o modelo por mês e ano climático, agregar, porAno) e
 * CVC (precificar, cotarLado, vendaProduto). As funções de página que montam a cotação (valoresPorAno, histMes,
 * mesesDoProduto, cotarProduto) seguem a lógica do app portada na variante 13. A curva abre vazia, como no app.
 * Abas (4 de trabalho + Metodologia): Descolamento · Compra e venda · Realizado e deck · Física e desempenho · Metodologia.
 * Paridade com o app (MAPA-APP.md, seção 2): index.html + app.js, compra_venda.html + compra_venda.js, fundamentos.html,
 * metodologia.html e compra_venda_metodologia.html. Uma curva do SE só (a da mesa); o Swap fica fora (no app está oculto). */
(function () {
"use strict";
const { n, sn, pct, esc, rot, dataBr, dh, seta, ok, parseNum, ls, csv, eixo } = Q.u;
const CHAVES = ["meta", "sazonal_se", "meses", "historico_periodos", "cv_historico", "cv_backtest", "fund_periodos",
  "fundamentos", "desempenho", "historico_rodadas", "hidr_ne", "hist_marcos", "cv_exemplo"];
const D = {};
const CONSERVADOR = { compra: { p: 0.3, alfa: 0.1, lam: 1 }, venda: { p: 0.3, alfa: 0.1, lam: 1 }, ancora: true };
const CH_CURVA = "quantia-14.nen.curva", CH_POL = "quantia-14.nen.politica";
const ST = (() => { const s = ls.json(CH_CURVA); return s && typeof s.ent === "object" ? { ent: s.ent, saz: s.saz === "hist" ? "hist" : "plana" } : { ent: {}, saz: "plana" }; })();
const copia = o => JSON.parse(JSON.stringify(o));
let POL = (() => { const s = ls.json(CH_POL); return s && s.compra && s.venda && typeof s.ancora === "boolean" ? s : copia(CONSERVADOR); })();
const salvar = () => { ls.setJson(CH_CURVA, ST); ls.setJson(CH_POL, POL); };
const MESC = Q.u.MESC, mesN = p => +p.slice(5, 7), rotM = p => `${MESC[mesN(p) - 1]}/${p.slice(2, 4)}`;
const SUBS = [["NE", "NE"], ["N", "N"]];
let C = null, XC = null;

/* ---------------- linguagem das telas: seções numeradas, recolhidos, seletores locais, copiar tabela ---------------- */
// cabeçalho de seção numerada (o número em destaque antes do título; controles à direita)
const cab = (num, titulo, ctl = "", grupo = "") => `<div class="cartao-cab"><h2>${grupo}${num != null ? `<span class="sn">${num}</span>` : ""}${titulo}</h2>${ctl ? `<div class="ctl">${ctl}</div>` : ""}</div>`;
// seção recolhida (details): o resumo é o cabeçalho; o estado aberto fica guardado em ABERTO[id] entre redesenhos
const ABERTO = {};
const recolhido = (id, num, titulo, corpo, dicaFechado = "abrir") => `<details class="cartao rec" data-rec="${id}"${ABERTO[id] ? " open" : ""}><summary><span class="rec-tit">${num != null ? `<span class="sn">${num}</span>` : ""}${titulo}</span><span class="rec-seta fraco">${dicaFechado}</span></summary><div class="rec-corpo">${corpo}</div></details>`;
const ligarRecolhidos = el => el.querySelectorAll("details[data-rec]").forEach(d => d.addEventListener("toggle", () => { ABERTO[d.dataset.rec] = d.open; }));
// seletor local (estado da própria seção, como no app); o de submercado usa Q.seletor com o vínculo por cor
const segL = (grupo, ops, atual, rotulo) => `<span class="seg mini" role="group" aria-label="${esc(rotulo)}">${ops.map(([v, t]) => `<button type="button" data-nv="${grupo}" data-v="${v}" aria-pressed="${String(atual) === String(v)}">${t}</button>`).join("")}</span>`;
const chaveL = (id, rotulo, marcado, dica = "") => `<label class="chave"${dica ? ` data-dica="${esc(dica)}"` : ""}><input type="checkbox" data-ck2="${id}" ${marcado ? "checked" : ""}><span>${rotulo}</span></label>`;
const subDe = wid => Q.selecao(wid, { sub: "NE" }).sub === "N" ? "N" : "NE";
const PRODS = [["mes", "Mês"], ["tri", "Trimestre"], ["sem", "Semestre"], ["ano", "Ano"]];
// copia no formato do Excel (tabulação, vírgula decimal), como o "Copiar tabela" do app
function copiarTabela(txt, oque) {
  const ok_ = () => Q.aviso("Tabela copiada", `${oque}: cole no Excel`), falhou = () => Q.aviso("Não consegui copiar", "selecione a tabela e copie manualmente");
  const plano = () => { const t = document.createElement("textarea"); t.value = txt; t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select();
    try { document.execCommand("copy") ? ok_() : falhou(); } catch (e) { falhou(); } t.remove(); };
  try { navigator.clipboard.writeText(txt).then(ok_, plano); } catch (e) { plano(); }
}
const xl = (v, c = 2) => (v == null || !isFinite(v) ? "" : v.toFixed(c).replace(".", ","));
// as três políticas do backtest da metodologia de compra e venda (compra_venda_metodologia.html, D056)
const POLS = { A: { p: 0.30, alfa: 0.10, lam: 0.50 }, B: { p: 0.30, alfa: 0.10, lam: 1 } };
const NOMES_POL = { A: "Antes · v1 (λ 0,50)", B: "λ = 1, sem âncora", C: "Conservador" };

function criar() {
  const M = D.meses, CONTA = window.ContaDescolamento.criar(M, D.sazonal_se.fator), IDX = CONTA.IDX, horas = CONTA.horas;
  const PER = CONTA.PER.map(a => { const yy = String(a.y).slice(2);
    return { ...a, rot: a.meses.length === 12 ? String(a.y) : `${rotM(a.meses[0]).slice(0, 3)}–${rotM(a.meses[a.meses.length - 1])}`, parcial: a.meses.length < 12,
      S: a.S.map(s => ({ ...s, rot: `${s.s}º sem/${yy}` })), T: a.T.map(t => ({ ...t, rot: `T${t.t}/${yy}` })) }; });
  const ids = new Set(); M.forEach(m => m.cen.forEach(c => ids.add(c.id)));
  C = { M, CONTA, IDX, horas, PER, nCen: ids.size };
}
function produtos(tipo) {
  const L = [];
  C.PER.forEach(a => {
    if (tipo === "ano") L.push({ rot: a.rot, meses: a.meses, parcial: a.parcial, tipo, k: a.k });
    if (tipo === "sem") a.S.forEach(s => s.meses.length && L.push({ rot: s.rot, meses: s.meses, parcial: s.meses.length < 6, tipo, k: s.k }));
    if (tipo === "tri") a.T.forEach(t => t.meses.length && L.push({ rot: t.rot, meses: t.meses, parcial: t.meses.length < 3, tipo, k: t.k }));
    if (tipo === "mes") a.meses.forEach(p => L.push({ rot: rotM(p), meses: [p], tipo, k: "M" + p }));
  });
  return L;
}
const rotChave = k => k[0] === "A" ? k.slice(1) : k[0] === "M" ? rotM(k.slice(1)) : k[0] === "S" ? `${k.slice(6)}º sem/${k.slice(3, 5)}` : `T${k.slice(6)}/${k.slice(3, 5)}`;
function histMes(p, sub) { const arr = (D.cv_historico[sub] || {})[mesN(p)]; if (!arr || !arr.length) return null; const b = arr.reduce((a, x) => (x[1] > a[1] ? x : a)); return { f: b[1], ano: b[0], se: b[2], d: b[3] }; }
function avaliar() {
  if (XC) return XC;
  const M = C.M, IDX = C.IDX, horas = C.horas;
  const r = C.CONTA.resolver(ST.ent || {}, ST.saz), RES = C.CONTA.calcular(r.se), vazio = !Object.keys(RES).length;
  const agregar = ms => C.CONTA.agregar(RES, ms);
  function valoresPorAno(ms, sub) {
    const H = horas(ms), wm = p => M[IDX[p]].horas / H;
    const ids = RES[ms[0]].cen.map(c => c.id).filter(id => ms.every(p => RES[p].cen.some(c => c.id === id)));
    return ids.map(id => ({ ano: id.split("|")[0], v: ms.reduce((a, p) => a + RES[p].cen.find(x => x.id === id)[sub] * wm(p), 0) }));
  }
  function mesesDoProduto(ms, sub) {
    return ms.map(p => { const h = histMes(p, sub), folga = Math.max(RES[p].se - M[IDX[p]].piso, 0);
      return { mes: p, h: M[IDX[p]].horas, se: RES[p].se, anos: RES[p].cen.map(c => c[sub]), hist: h ? h.f * folga : null, info: h }; });
  }
  function cotarProduto(ms, sub) {
    if (!ms.length || ms.some(p => !RES[p])) return null;
    const g = agregar(ms); if (!g) return null;
    const anos = valoresPorAno(ms, sub), amostra = anos.map(a => a.v), justo = g[sub]; if (!amostra.length) return null;
    const meses = mesesDoProduto(ms, sub);
    let compra = window.CVC.cotarLado(amostra, "compra", POL.compra), limitada = false;
    let venda = POL.ancora ? window.CVC.vendaProduto(meses, POL.venda, true) : window.CVC.cotarLado(amostra, "venda", POL.venda);
    if (compra > justo) { compra = justo; limitada = true; }
    if (venda < justo) { venda = justo; limitada = true; }
    return { se: g.se, justo, compra, venda, anos, meses, ms, n: amostra.length, limitada, sub, trava: g.trava };
  }
  // composição do ano ("Fechar o ano", compra_venda.js calcComp) e compra do ano pelos trimestres (D074), como na 13
  const MEMO = {};
  function calcComp(a, sub) {
    const ch = a.y + "|" + sub; if (ch in MEMO) return MEMO[ch];
    const c = a && !vazio ? cotarProduto(a.meses, sub) : null; if (!c) return (MEMO[ch] = null);
    const H = horas(a.meses), vA = valoresPorAno(a.meses, sub); if (!vA.length) return (MEMO[ch] = null);
    const pior = vA.reduce((x, y) => (y.v < x.v ? y : x)), melhor = vA.reduce((x, y) => (y.v > x.v ? y : x));
    const usa = m => { const mod = window.CVC.precificar(m.anos, POL.venda).venda; return m.hist != null ? Math.max(mod, m.hist) : mod; };
    const porMes = {}; c.meses.forEach(m => { porMes[m.mes] = usa(m); });
    const doAno = (ms, ref) => (valoresPorAno(ms, sub).find(x => x.ano === ref.ano) || { v: NaN }).v;
    const venda0 = ms => POL.ancora ? ms.reduce((t, p) => t + porMes[p] * M[IDX[p]].horas, 0) / horas(ms) : doAno(ms, melhor);
    const compra0 = ms => doAno(ms, pior);
    const dC = c.compra - compra0(a.meses), dV = c.venda - venda0(a.meses);
    const lin = (ms) => { const g = agregar(ms); return { w: horas(ms) / H, se: g.se, compra: compra0(ms) + dC, justo: g[sub], venda: venda0(ms) + dV }; };
    return (MEMO[ch] = { c, pior, melhor, lin });
  }
  function compraAnoPelosTri(ms, sub) {
    const a = C.PER.find(x => x.meses.length === 12 && x.meses.length === ms.length && x.meses.every(p => ms.includes(p))); if (!a) return null;
    const cs = a.T.map(t => cotarProduto(t.meses, sub)); if (cs.some(x => !x)) return null;
    return a.T.reduce((t, x, i) => t + cs[i].compra * horas(x.meses), 0) / horas(a.meses);
  }
  return (XC = { r, RES, vazio, agregar, valoresPorAno, cotarProduto, calcComp, compraAnoPelosTri });
}
const mudou = () => { XC = null; salvar(); Q.atualizarContador(); };
const vazio = () => !Object.keys(ST.ent).length;
const anoP = () => C.PER.find(a => !a.parcial) || C.PER[0];
const mesmosPar = () => JSON.stringify([POL.compra, POL.venda]) === JSON.stringify([CONSERVADOR.compra, CONSERVADOR.venda]);
const nomePol = () => !mesmosPar() ? "Personalizada" : POL.ancora ? "Conservador" : "Conservador, sem âncora";
const quando = () => ({ data: D.meta.rodada, prazo: 35, rotulo: `Rodada do Pricing (deck ${rot(D.meta.deck)})` });
const frHtml = () => Q.frescor(D.meta.rodada, 35, `Rodada do Pricing (deck ${rot(D.meta.deck)})`).html;
const horiz = () => `${rot(D.meta.horizonte[0])} a ${rot(D.meta.horizonte[1])}`;
const motivoVazio = () => `Curva do SE não informada: o descolamento sai dela (horizonte do deck ${horiz()}). ${location.hash.startsWith("#nen") ? "Informe-a na curva do Sudeste, acima." : "Informe-a no Pricing (tecla 3) ou no widget da Mesa."}`;
const fmtV = (v, pld, se) => pld ? n(v + se, 1) : n(v, 1);
const ORIGEM = () => `<h4>De onde vem</h4><p>Pricing Descolamento do app: deck NEWAVE ${rot(D.meta.deck)}, modelo ${esc(D.meta.versao)}, dados horários até ${dataBr(D.meta.dados_ate)}, ${C.nCen} anos climáticos (<code>dados/pricing_descolamento/meses.json</code>, rodada de ${dh(D.meta.rodada)}).</p>
  <h4>Conta</h4><p><code>ContaDescolamento.resolver</code> leva a curva digitada ao mês (o nível mais específico vale; os outros fecham a média ponderada por horas, ${ST.saz === "hist" ? "com a sazonalidade histórica do SE" : "plana"}); <code>calcular</code> aplica, por mês e ano climático, d = −Σ<sub>h</sub> c<sub>h</sub> · máx(SE · perfil<sub>h</sub> − piso, 0); <code>agregar</code> dá o justo (média por horas) e a faixa (mín.–máx. dos anos climáticos). Contas do app sem alteração (<code>app/pricing_descolamento/descolamento_conta.js</code>).</p>`;
const ORIGEM_CV = () => `<h4>Política</h4><p>${nomePol()}: compra p ${n(POL.compra.p, 2)}, α ${n(POL.compra.alfa, 2)}, λ ${n(POL.compra.lam, 2)}; venda p ${n(POL.venda.p, 2)}, α ${n(POL.venda.alfa, 2)}, λ ${n(POL.venda.lam, 2)}; âncora no realizado ${POL.ancora ? "ligada" : "desligada"}.</p>
  <h4>Conta</h4><p><code>CVC.cotarLado</code> (método combinado: o mais conservador entre o quantil p e a cauda α, λ) sobre os valores do produto em cada ano climático; com a âncora, a venda de cada mês é máx(venda do modelo, maior descolamento realizado no mês × folga do SE) e o produto é a média por horas (<code>CVC.vendaProduto</code>). A compra nunca fica acima do justo, nem a venda abaixo. Contas do app sem alteração (<code>compra_venda_conta.js</code>); histórico em <code>cv_historico.json</code> (até ${rot(D.cv_historico.ate)}).</p>`;

/* ---------------- itens: o detalhe de cada número (paridade com o inspetor da 08 e o descritivo do app) ---------------- */
const dn = v => n(v, 1);
const tg = (t, acc) => ` <span class="tag${acc ? " acc" : ""}">${t}</span>`;
const FUND_CAMPOS = [["renov_NE", "Renovável NE", "GW"], ["carga_NE", "Carga NE", "GW"], ["carga_N", "Carga N", "GW"], ["hidr_N", "Hidráulica N", "GW"], ["hidr_NE", "Hidráulica NE", "GW"],
  ["sobra", "Sobra NE", "GW"], ["lim_NE", "Limite de exportação NE", "GW"], ["folga", "Folga até o limite", "GW"], ["trava", "Horas travadas NE", ""], ["k", "Intensidade k", ""]];
const fmtFund = (v, f) => (v == null || !isFinite(v) ? "—" : f === "trava" ? pct(v) : f === "k" ? n(v, 2) : n(v, 1));
const fundMes = p => (D.fund_periodos.serie.find(s => s.mes === p) || {});
// SE e descolamento realizados do MESMO produto num ano, ponderados por horas (compra_venda.js realizadoProduto)
function realizadoProduto(ms, ano, sub) {
  let h = 0, se = 0, d = 0;
  for (const p of ms) { const mm = p.slice(5, 7), r = D.cv_historico.real[`${ano}-${mm}`]; if (!r) return null;
    const hh = new Date(ano, +mm, 0).getDate() * 24; h += hh; se += r[0] * hh; d += r[sub === "NE" ? 1 : 2] * hh; }
  return { se: se / h, d: d / h };
}
const anoRefVenda = (mes, sub) => { const arr = (D.cv_historico[sub] || {})[String(+mes.slice(5, 7))]; return arr && arr.length ? arr.reduce((a, x) => (x[1] > a[1] ? x : a))[0] : null; };
const anosReal = () => [...new Set(Object.keys(D.cv_historico.real).map(k => +k.slice(0, 4)))].sort();
const insumosDl = (extra = []) => `<dl class="det-dl"><dt>Deck NEWAVE</dt><dd>${rot(D.meta.deck)} · modelo ${esc(D.meta.versao)}</dd><dt>Rodada</dt><dd>${dh(D.meta.rodada)}</dd><dt>Dados horários até</dt><dd>${dataBr(D.meta.dados_ate)}</dd>
  <dt>Anos climáticos</dt><dd>${C.nCen}</dd><dt>Piso · teto do PLD</dt><dd>${n(D.meta.piso, 2)} · ${n(D.meta.teto, 2)}</dd><dt>Curva do SE</dt><dd>${Object.keys(ST.ent).length} valores digitados · ${ST.saz === "hist" ? "sazonalidade histórica" : "plana"}</dd>${extra.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>`;

function itemProduto(p, sub, pld) {
  const x = avaliar(), g = x.agregar(p.meses), id = `nen:prod:${p.k}:${sub}${pld ? ":pld" : ""}`;
  if (!g) return { id, titulo: `${sub} · ${p.rot}`, valor: Q.ausente(motivoVazio()), resumo: `<p>${motivoVazio()}</p>`, origem: ORIGEM(), rota: "#nen/compra" };
  const outro = sub === "NE" ? "N" : "NE", mes = p.meses.length === 1 ? p.meses[0] : null, f = (v, se = g.se) => fmtV(v, pld, se);
  const L = { NE: C.CONTA.porAno(x.RES, p.meses, "NE", false), N: C.CONTA.porAno(x.RES, p.meses, "N", false) };
  const ext = s => { const vs = L[s].filter(l => !l.parcial).map(l => l.v); return { mais: Math.min(...vs), menos: Math.max(...vs), k: vs.length }; };
  const E = { NE: ext("NE"), N: ext("N") };
  const nota = (l, s) => l.parcial ? tg("parcial") : E[s].k > 1 && l.v === E[s].mais ? tg("mais descolado", s === sub) : E[s].k > 1 && l.v === E[s].menos ? tg("menos", s === sub) : "";
  const maisA = L[sub].find(l => !l.parcial && l.v === E[sub].mais), menosA = L[sub].find(l => !l.parcial && l.v === E[sub].menos);
  const r = mes ? x.RES[mes] : null, fm = mes ? fundMes(mes) : {}, mo = fm.mod || {}, ra = fm.rea || {}, re = mes ? C.M[C.IDX[mes]].real : null;
  const sem1 = mes && mesN(mes) <= 6, aP = C.PER.find(a => a.k === p.k), s1 = aP && aP.S[0].meses.length ? x.agregar(aP.S[0].meses) : null, s2 = aP && aP.S[1].meses.length ? x.agregar(aP.S[1].meses) : null;
  const realz = anosReal().map(y => ({ y, ne: realizadoProduto(p.meses, y, "NE"), nn: realizadoProduto(p.meses, y, "N") })).filter(z => z.ne);
  const mecanismo = mes ? (sem1 ? "1º semestre: trava o tronco N/NE→SE (sobra do N+NE)" : "2º semestre: trava o limite de exportação do NE") : null;
  return { id, titulo: `${pld ? "PLD implícito" : "Descolamento"} ${sub} · ${p.rot}`, rota: "#nen/compra",
    dica: `${sub} ${p.rot}: justo ${f(g[sub])} (faixa ${f(g[sub + "min"])} a ${f(g[sub + "max"])}) · SE R$ ${n(g.se, 1)}`,
    valor: `${f(g[sub])} <span class="stat-un">R$/MWh${pld ? "" : " de descolamento"}</span>`, quando: frHtml(),
    chaves: [{ r: "SE", v: n(g.se, 1) }, { r: `NE justo${pld ? " (PLD)" : ""}`, v: f(g.NE), d: `${f(g.NEmin)} a ${f(g.NEmax)}`, forte: sub === "NE" }, { r: `N justo${pld ? " (PLD)" : ""}`, v: f(g.N), d: `${f(g.Nmin)} a ${f(g.Nmax)}`, forte: sub === "N" },
      { r: "PLD implícito", v: n(g.se + g[sub], 1), d: `${outro} ${n(g.se + g[outro], 1)}` }, { r: "Horas travadas NE", v: pct(g.trava), d: mes ? `k ${n(mo.k, 2)}` : s1 && s2 ? `1º sem ${pct(s1.trava)} · 2º ${pct(s2.trava)}` : "" }].filter(Boolean),
    resumo: `<p><b>${sub} ${esc(p.rot)}: justo ${f(g[sub])}</b> com o SE a R$ ${n(g.se, 1)}; entre os anos climáticos, de ${f(g[sub + "min"])}${maisA ? ` (${maisA.ano}, o mais descolado)` : ""} a ${f(g[sub + "max"])}${menosA ? ` (${menosA.ano})` : ""}. PLD implícito ${n(g.se + g.NE, 1)} no NE e ${n(g.se + g.N, 1)} no N; o NE trava em ${pct(g.trava)} das horas.</p>${mecanismo ? `<p>${mecanismo}.${re && re.se != null ? ` Realizado em ${rot(re.mes)}: SE ${n(re.se, 1)}, NE ${dn(re.d_NE)}, N ${dn(re.d_N)}.` : ""}</p>` : ""}`,
    grafico: el => Q.regua(el, { titulo: `Anos climáticos de ${sub} ${p.rot}`, cor: "var(--s1)", fmt: v => n(v, 0), pontos: L[sub].filter(l => !l.parcial).map(l => ({ v: l.v + (pld ? g.se : 0), rot: `Ano climático ${l.ano}` })),
      marcas: [{ rot: "J", v: g[sub] + (pld ? g.se : 0), nome: "Justo", forte: true, cor: "var(--acc)" }], legenda: `Cada ponto é um ano climático de ${sub} ${esc(p.rot)}; J = justo (média).` }),
    secoes: () => [
      mes ? { titulo: "Cenários (anos climáticos) do mês", tabela: { colunas: ["Ano", "NE", "N", "Trava", "k"], casas: 1,
          linhas: [...r.cen].sort((a, b) => a.id.localeCompare(b.id)).map(c => { const ano = c.id.split("|")[0], ln = L[sub].find(l => l.ano === c.id);
            return [{ h: `${ano}${ln ? nota(ln, sub) : ""}` }, c.NE + (pld ? r.se : 0), c.N + (pld ? r.se : 0), { h: pct(c.trava) }, { v: c.k, c: 2 }]; }),
          total: ["justo", r.NE + (pld ? r.se : 0), r.N + (pld ? r.se : 0), { h: pct(r.trava) }, { v: mo.k, c: 2 }] }, nota: `${mecanismo} · NE trava em ${pct(r.trava)} das horas. Cada ano traz vento, sol, hidrologia e o k observado nele.` }
        : { titulo: "Por ano climático", tabela: { colunas: ["Ano", "NE", "N"], casas: 1,
          linhas: L.NE.map(l => { const z = L.N.find(q => q.ano === l.ano); return [{ h: `${l.ano}${l.parcial ? tg("parcial") : ""}` }, { h: f(l.v) + nota(l, "NE") }, z ? { h: f(z.v) + nota(z, "N") } : null]; }),
          total: ["preço justo", { h: f(g.NE) }, { h: f(g.N) }] }, nota: `Cada ano traz vento, sol, hidrologia e o k observado nele. O justo é calculado mês a mês (média dos cenários) e depois por horas; o ano parcial entra só nos meses que tem.` },
      ...(mes ? [{ titulo: `Fundamentos do deck × realizado${ra.mes ? " " + rot(ra.mes) : ""}`, tabela: { colunas: ["", "Modelo", "Realizado"], linhas: FUND_CAMPOS.map(([k, t, u]) => [`${t}${u ? ` (${u})` : ""}`, { h: fmtFund(mo[k], k) }, { h: fmtFund(ra[k], k), cls: "ref" }]) },
          nota: `Sobra NE = renovável − carga do NE; folga = limite de exportação − sobra: quanto menor, mais o NE trava. k = fração de (SE − piso) perdida nas horas travadas. Realizado = mesmo mês do calendário no último ano com dado.` }] : []),
      ...(realz.length ? [{ titulo: "O mesmo produto realizado", tabela: { colunas: ["Ano", "SE", "NE", "N", "NE % da folga"], casas: 1,
          linhas: realz.map(z => [String(z.y), z.ne.se, z.ne.d, z.nn.d, { h: z.ne.se > D.meta.piso + 20 ? pct(z.ne.d / (z.ne.se - D.meta.piso)) : "—" }]) },
          nota: `PLD da CCEE até ${rot(D.cv_historico.ate)}. O SE de cada ano era outro: compare pelo % da folga (descolamento ÷ (SE − piso), só com o SE ao menos R$ 20 acima do piso), não pelo valor em R$.` }] : []),
      secaoMeses(p, sub, pld),
    ].filter(Boolean),
    origem: () => ORIGEM() + `<h4>Conta deste número</h4><ol class="passos">
        <li>SE do produto: a curva resolvida, média por horas de ${p.meses.length} ${p.meses.length === 1 ? "mês" : "meses"} (${n(C.horas(p.meses), 0)} h) = <b>R$ ${n(g.se, 2)}</b>; folga sobre o piso = ${n(g.se, 2)} − ${n(D.meta.piso, 2)} = <b>${n(g.se - D.meta.piso, 2)}</b>.</li>
        <li>Por mês e ano climático: <span class="eq">d = −Σ<sub>h</sub> c<sub>h</sub> · máx(SE · perfil<sub>h</sub> − piso, 0)</span>, com c<sub>h</sub> (fração perdida quando trava) e o perfil horário do deck.</li>
        <li>Justo do mês = média dos ${C.nCen} anos climáticos; justo do produto = média por horas dos meses: <b>${sub} ${dn(g[sub])}</b>.</li>
        <li>Faixa = cada ano climático agregado no período: de ${dn(g[sub + "min"])} a ${dn(g[sub + "max"])}.</li>
        <li>PLD implícito = SE + descolamento = ${n(g.se, 1)} + (${dn(g[sub])}) = <b>${n(g.se + g[sub], 1)}</b>.</li></ol>
      <h4>Insumos</h4>${insumosDl([["Produto", `${esc(p.rot)} · ${p.meses.map(rotM).join(", ")}`]])}` };
}

const NOME_LADO = { compra: "Compra", venda: "Venda" };
function itemCotacao(p, sub, lado = "compra") {
  const x = avaliar(), c = x.cotarProduto(p.meses, sub), id = `nen:cot:${p.k}:${sub}:${lado}`;
  if (!c) return { id, titulo: `${NOME_LADO[lado]} ${sub} · ${p.rot}`, valor: Q.ausente(motivoVazio()), resumo: `<p>${motivoVazio()}</p>`, origem: ORIGEM_CV(), rota: "#nen/compra" };
  const CVC = window.CVC, am = c.anos.map(a => a.v), mn = Math.min(...am), mx = Math.max(...am), media = am.reduce((s, v) => s + v, 0) / am.length;
  const q = l => CVC.viaQuantil(am, POL[l].p)[l], ca = l => CVC.viaCauda(am, POL[l].alfa, POL[l].lam)[l];
  const a = C.PER.find(z => z.meses.includes(p.meses[0])), k = a ? x.calcComp(a, sub) : null;
  const contrib = k && p.meses.length < a.meses.length ? k.lin(p.meses)[lado] : null, dif = contrib != null && Math.abs(contrib - c[lado]) > 0.05;
  const pt = lado === "compra" ? x.compraAnoPelosTri(p.meses, sub) : null;
  const mod = m => CVC.precificar(m.anos, POL.venda).venda, usa = m => (m.hist != null ? Math.max(mod(m), m.hist) : mod(m));
  const H = c.meses.reduce((t, m) => t + m.h, 0), med = fn => c.meses.reduce((t, m) => t + m.h * fn(m), 0) / H;
  const nAnc = c.meses.filter(m => m.hist != null && m.hist > mod(m) + 1e-9).length, semAnc = CVC.cotarLado(am, "venda", POL.venda);
  const pior = c.anos.find(z => z.v === mn), melhor = c.anos.find(z => z.v === mx);
  const qC = q("compra"), cC = ca("compra"), qV = q("venda"), cV = ca("venda");
  return { id, titulo: `${NOME_LADO[lado]} ${sub} · ${p.rot}`, rota: "#nen/compra",
    dica: `${sub} ${p.rot}: comprar até ${dn(c.compra)}, vender a partir de ${dn(c.venda)} (justo ${dn(c.justo)})`,
    valor: `${dn(c[lado])} <span class="stat-un">R$/MWh · ${lado === "compra" ? "comprar até" : "vender a partir de"}</span>`, quando: frHtml(),
    chaves: [{ r: "Compra", v: dn(c.compra), d: `PLD ${n(c.se + c.compra, 1)}`, forte: lado === "compra" }, { r: "Justo", v: dn(c.justo), d: `PLD ${n(c.se + c.justo, 1)}` }, { r: "Venda", v: dn(c.venda), d: `PLD ${n(c.se + c.venda, 1)}`, forte: lado === "venda" },
      { r: "Largura", v: n(c.venda - c.compra, 1), d: `${c.n} anos climáticos` }, { r: "SE", v: n(c.se, 1), d: nomePol() }],
    resumo: `<p><b>${NOME_LADO[lado]} de ${sub} ${esc(p.rot)}</b>: sozinho <b>${dn(c[lado])}</b>${dif ? ` · fechando o ano ${dn(contrib)}` : ""}${pt != null ? ` · pelos trimestres ${dn(pt)}` : ""} · SE ${n(c.se, 1)} · política ${nomePol()}.</p>
      <p>${lado === "compra" ? `A compra segue o pior ano climático do produto (${pior ? pior.ano : "—"}, ${dn(mn)}): comprar o descolamento a ${dn(c.compra)} só perde se o realizado vier ainda mais negativo.`
        : POL.ancora ? `A venda ficou no maior entre o melhor ano do modelo (${melhor ? melhor.ano : "—"}, ${dn(mx)}) e o realizado ancorado: ${nAnc} de ${c.meses.length} ${c.meses.length === 1 ? "mês ancorado" : "meses ancorados"}; sem a âncora seria ${dn(semAnc)}.`
        : `Sem âncora, a venda fica no melhor ano climático do modelo (${melhor ? melhor.ano : "—"}, ${dn(mx)}).`}${c.limitada ? " Um dos lados foi limitado ao justo." : ""}</p>`,
    grafico: el => Q.regua(el, { titulo: `Anos climáticos e cotação de ${sub} ${p.rot}`, cor: "var(--s1)", fmt: v => n(v, 0), pontos: c.anos.map(z => ({ v: z.v, rot: `Ano climático ${z.ano}` })),
      marcas: [{ rot: "C", v: c.compra, nome: "Compra", forte: lado === "compra" }, { rot: "J", v: c.justo, nome: "Justo", cor: "var(--acc)", forte: true }, { rot: "V", v: c.venda, nome: "Venda", forte: lado === "venda" }],
      legenda: "Pontos: anos climáticos do produto. C = compra, J = justo, V = venda." }),
    secoes: () => [
      { titulo: "Anos climáticos do produto", tabela: { colunas: ["Ano", "Modelo", "SE real", sub === "NE" ? "NE real" : "N real"], casas: 1,
          linhas: [...c.anos].sort((u, v) => u.ano.localeCompare(v.ano)).map(z => { const rr = realizadoProduto(c.ms, +z.ano, sub);
            return [{ h: `${z.ano}${am.length > 1 && z.v === mn ? tg("mais descolado", lado === "compra") : am.length > 1 && z.v === mx ? tg("menos", lado === "venda") : ""}` }, z.v, rr ? { v: rr.se, c: 0, cls: "ref" } : null, rr ? { v: rr.d, cls: "ref" } : null]; }),
          total: ["média (justo)", media, null, null] },
        nota: `Em cinza, o SE e o descolamento que de fato ocorreram nesse mesmo produto em cada ano (até ${rot(D.cv_historico.ate)}); “—” quando o período não fechou.` },
      { titulo: "Critério", tabela: { colunas: ["Critério", "Compra", "Venda"], casas: 1, linhas: [
          [`Quantil (p ${n(POL.compra.p * 100, 0)}% / ${n(POL.venda.p * 100, 0)}%)`, { v: qC, cls: qC <= cC ? "forte" : "" }, POL.ancora ? qV : { v: qV, cls: qV >= cV ? "forte" : "" }],
          [`Cauda (α ${n(POL.compra.alfa * 100, 0)}% / ${n(POL.venda.alfa * 100, 0)}% · λ ${n(POL.compra.lam, 2)} / ${n(POL.venda.lam, 2)})`, { v: cC, cls: cC < qC ? "forte" : "" }, POL.ancora ? cV : { v: cV, cls: cV > qV ? "forte" : "" }]],
          total: [`Cotação${POL.ancora ? " (venda ancorada)" : " (o mais conservador)"}`, c.compra, c.venda] },
        nota: `Cada lado usa o mais conservador dos dois critérios (a compra, o menor; a venda, o maior)${POL.ancora ? "; com a âncora, a venda sai do mês a mês abaixo" : ""}. A compra nunca fica acima do justo, nem a venda abaixo.` },
      ...(POL.ancora ? [{ titulo: "Venda mês a mês (âncora no realizado)", tabela: { colunas: ["Mês", "Modelo", "Histórico", "Usada"], casas: 1,
          linhas: c.meses.map(m => [{ h: rotM(m.mes), sub: `SE ${n(m.se, 0)}` }, mod(m), m.hist != null ? { v: m.hist, sub: `${m.info.ano} · ${n(m.info.f * 100, 1)}% da folga` } : null,
            { v: usa(m), sub: m.hist != null && m.hist > mod(m) ? "histórico" : "modelo", cls: "forte" }]),
          total: ["média", med(mod), c.meses.every(m => m.hist != null) ? med(m => m.hist) : null, med(usa)] },
        nota: `Venda do mês = o maior entre o melhor ano do modelo no mês e o maior descolamento já realizado naquele mês do calendário (fração da folga, de 2021 até ${rot(D.cv_historico.ate)}) × a folga do SE informado (SE − piso). Média por horas. A compra segue o pior ano do produto.` }] : []),
      ...(k && a && p.meses.length < a.meses.length ? [{ titulo: `Contribuição para ${esc(a.rot)}`, html: `<dl class="det-dl"><dt>Sozinho (o que se negocia)</dt><dd>${dn(c.compra)} / ${dn(c.venda)}</dd><dt>Fechando o ano</dt><dd>${dn(k.lin(p.meses).compra)} / ${dn(k.lin(p.meses).venda)}</dd><dt>Peso nas horas do ano</dt><dd>${pct(k.lin(p.meses).w)}</dd></dl>`,
        nota: "“Fechando o ano” = a contribuição deste pedaço para a cotação do ano (o pior e o melhor ano do ano inteiro, não do pedaço)." }] : []),
      ...(c.n <= 6 ? [{ nota: `Só ${c.n} anos climáticos neste produto: com α = 10%, a cauda é o pior ano e o quantil interpola entre dois anos.` }] : []),
      secaoMeses(p, sub, false),
    ].filter(Boolean),
    origem: () => ORIGEM_CV() + `<h4>Conta deste número</h4><ol class="passos">
        <li>Amostra: o valor de ${sub} ${esc(p.rot)} em cada ano climático (média por horas dos meses): ${c.anos.map(z => `${z.ano} ${dn(z.v)}`).join(" · ")}; média ${dn(media)}.</li>
        <li>Quantil: compra = mín(quantil ${n(POL.compra.p * 100, 0)}%, média) = <b>${dn(qC)}</b>; venda = máx(quantil ${n(100 - POL.venda.p * 100, 0)}%, média) = ${dn(qV)}.</li>
        <li>Cauda: compra = média − λ · (média − média dos ${n(POL.compra.alfa * 100, 0)}% piores) = <b>${dn(cC)}</b>; venda = ${dn(cV)}.</li>
        <li>Compra = o menor dos dois = <b>${dn(c.compra)}</b>${c.compra === c.justo && c.limitada ? " (limitada ao justo)" : ""}.</li>
        <li>Venda = ${POL.ancora ? `média por horas de máx(venda do modelo, histórico × folga) mês a mês = <b>${dn(c.venda)}</b> (sem âncora: ${dn(semAnc)})` : `o maior dos dois = <b>${dn(c.venda)}</b>`}.</li></ol>
      <h4>Insumos</h4>${insumosDl([["Produto", `${esc(p.rot)} · ${c.meses.length} ${c.meses.length === 1 ? "mês" : "meses"}, ${n(H, 0)} h`], ["Histórico da âncora", `cv_historico.json até ${rot(D.cv_historico.ate)}`]])}`,
  };
}
// realizado de um período (histDetalhe da 08): comparação com a média dos anos e posição
function itemReal(c, ano, sub = "NE") {
  const fmt = (v, t) => v == null ? "—" : t === "rs" ? dn(v) : t === "pct" ? pct(v) : t === "k" ? n(v, 2) : n(v, 1);
  const ref = c.meses.length === 1 && anoRefVenda(c.meses[0], sub) === +c.meses[0].slice(0, 4);
  return { id: `nen:real:${ano}:${c.rot}`, titulo: `Realizado · ${c.rot}`, rota: "#nen/realizado",
    valor: `NE ${dn(c.d_NE)} <span class="stat-un">· N ${dn(c.d_N)}</span>`, dica: `${c.rot}: SE ${n(c.SE, 1)} · NE ${dn(c.d_NE)} · N ${dn(c.d_N)}`,
    chaves: [{ r: "SE", v: n(c.SE, 1) }, { r: "NE", v: dn(c.d_NE), d: c.marca && c.marca.NE ? (c.marca.NE === "▲" ? "▲ bem mais descolado" : "▼ bem menos descolado") : "perto da média", forte: true }, { r: "N", v: dn(c.d_N), d: c.marca && c.marca.N ? (c.marca.N === "▲" ? "▲ bem mais" : "▼ bem menos") : "" },
      { r: "PLD NE · N", v: `${n(c.SE + c.d_NE, 0)} · ${n(c.SE + c.d_N, 0)}` }, { r: "Cobertura", v: pct(c.cob), d: "horas do DESSEM" }],
    resumo: `<p>${esc(c.rot)}: SE médio R$ ${n(c.SE, 1)}; o NE descolou ${dn(c.d_NE)} e o N ${dn(c.d_N)}, contra a média ${c.anos[0]}–${String(c.anos[c.anos.length - 1]).slice(2)} do mesmo período.${ref ? " ◆ Ano de referência da venda ancorada neste mês do calendário." : ""}</p>`,
    secoes: () => [{ titulo: "Contra o mesmo período dos outros anos", tabela: { colunas: ["", "Valor", `Média ${c.anos[0]}–${String(c.anos[c.anos.length - 1]).slice(2)}`, "Δ", "Posição"],
        linhas: c.linhas.filter(Boolean).map(l => { let d = "—"; if (l.v != null && l.med != null) { if (l.tipo === "pct") d = sn((l.v - l.med) * 100, 0) + " p.p."; else if (Math.abs(l.med) > 0.05) d = sn((l.v / l.med - 1) * 100, 0) + "%"; }
          return [l.nome, { h: fmt(l.v, l.tipo) }, { h: fmt(l.med, l.tipo), cls: "ref" }, { h: d }, { h: l.pos == null ? "—" : `${l.pos}º/${l.n}` }]; }) },
      nota: `Posição: 1º = mais descolado ou maior valor. % da folga = descolamento ÷ (SE − piso), só anos com SE acima do piso.${c.cob < 0.95 ? ` Física com ${pct(c.cob)} das horas do DESSEM no mês com menos dados.` : ""}` }],
    origem: `<h4>De onde vem</h4><p><code>historico_periodos.json</code> do app: PLD horário realizado (CCEE) e física do DESSEM, média por horas do período; até ${rot(D.cv_historico.ate)}.</p><h4>Conta</h4><ol class="passos"><li>Descolamento = PLD do submercado − PLD do SE, hora a hora, média por horas do período.</li><li>Média = o mesmo período nos anos ${c.anos.join(", ")}; Δ em % (ou p.p. para frações).</li><li>▲/▼ = bem mais / menos descolado que a média do mesmo período.</li></ol>` };
}
// backtest da política (compra_venda.js painelBacktest): cada período com o mesmo peso
function backtest(sub, tipo) {
  const casos = D.cv_backtest.casos.filter(c => c.tipo === tipo), porPer = {};
  casos.forEach(c => { const am = c.anos[sub], r = c.real[sub], meses = c.meses.map(m => ({ h: m.h, anos: m.anos[sub], hist: m.hist[sub] }));
    const comp = window.CVC.cotarLado(am, "compra", POL.compra), ven = POL.ancora ? window.CVC.vendaProduto(meses, POL.venda, true) : window.CVC.cotarLado(am, "venda", POL.venda);
    (porPer[c.periodo] = porPer[c.periodo] || []).push({ pc: r < comp ? 1 : 0, pv: r > ven ? 1 : 0, gc: r - comp, gv: ven - r, l: ven - comp, deck: c.deck, real: r, comp, ven }); });
  const per = Object.keys(porPer).sort(), med = (L, k) => L.reduce((a, x) => a + x[k], 0) / L.length;
  const linhas = per.map(p => ({ p, n: porPer[p].length, pc: med(porPer[p], "pc"), pv: med(porPer[p], "pv"), gc: med(porPer[p], "gc"), gv: med(porPer[p], "gv"), l: med(porPer[p], "l"), casos: porPer[p] }));
  const tot = k => linhas.reduce((a, x) => a + x[k], 0) / (linhas.length || 1);
  return { casos: casos.length, linhas, tot: { pc: tot("pc"), pv: tot("pv"), gc: tot("gc"), gv: tot("gv"), l: tot("l") } };
}
const rotPer = p => p.replace(/^(\d{4})-T(\d)$/, (_, y, t) => `T${t}/${y.slice(2)}`).replace(/^(\d{4})-S(\d)$/, (_, y, s) => `${s}º sem/${y.slice(2)}`);
const ORIGEM_BT = () => `<h4>De onde vem</h4><p><code>cv_backtest.json</code> do app: ${esc(D.cv_backtest.meta.rotulo)}; decks de ${rot(D.cv_backtest.meta.decks[0])} a ${rot(D.cv_backtest.meta.decks[D.cv_backtest.meta.decks.length - 1])}, alvos de ${rot(D.cv_backtest.meta.alvos[0])} a ${rot(D.cv_backtest.meta.alvos[1])}, modelo ${esc(D.cv_backtest.meta.versao)}.</p>
  <h4>Conta</h4><ol class="passos"><li>Em cada caso (deck × período), a cotação é refeita com a política atual sobre os anos climáticos daquele deck e o SE realizado como insumo.</li><li>Perda da compra = o realizado ficou abaixo do preço de compra; perda da venda = acima do de venda.</li><li>Cada período tem o mesmo peso; o erro é comum a todos os decks do mesmo período (“tudo ou nada”).</li></ol>`;
function itemBt(l, sub, tipo) {
  const alto = (v, lado) => v > POL[lado].p + 0.15;
  return { id: `nen:bt:${sub}:${tipo}:${l.p}`, titulo: `Backtest · ${sub} ${rotPer(l.p)}`, rota: "#nen/compra",
    valor: `${pct(l.pc)} <span class="stat-un">perda da compra</span> · ${pct(l.pv)} <span class="stat-un">da venda</span>`, dica: `${sub} ${rotPer(l.p)}: ${l.n} decks · perda compra ${pct(l.pc)} · venda ${pct(l.pv)}`,
    chaves: [{ r: "Perda da compra", v: pct(l.pc), forte: alto(l.pc, "compra") }, { r: "Perda da venda", v: pct(l.pv), forte: alto(l.pv, "venda") }, { r: "Ganho médio compra", v: sn(l.gc, 1) }, { r: "Ganho médio venda", v: sn(l.gv, 1) }, { r: "Largura", v: n(l.l, 1) }, { r: "Realizado", v: dn(l.casos[0].real) }],
    resumo: `<p>${sub} ${rotPer(l.p)} · política ${nomePol()} · ${l.n} decks cotando o mesmo período; realizado ${dn(l.casos[0].real)}. ${l.pc ? "A compra perdeu em algum deck." : "A compra não perdeu."} ${l.pv ? "A venda perdeu em algum deck." : "A venda não perdeu."}</p>`,
    secoes: () => [{ titulo: "Cotação de cada deck", tabela: { colunas: ["Deck", "Compra", "Venda", "Largura", "Realizado"], casas: 1,
      linhas: l.casos.map(c => [rot(c.deck), { v: c.comp, cls: c.pc ? "alto" : "" }, { v: c.ven, cls: c.pv ? "alto" : "" }, c.l, { v: c.real, cls: "forte" }]) },
      nota: "Em vermelho, o lado que perdeu. Todos os decks do período erram do mesmo jeito: o resultado é “tudo ou nada” por período.",
      grafico: el => Q.grafico(el, { xs: l.casos.map(c => c.deck), rotX: rot, h: 140, series: [{ nome: "Faixa compra–venda", cor: "var(--s1)", tipo: "faixa", lo: l.casos.map(c => c.comp), hi: l.casos.map(c => c.ven) }, { nome: "Compra", cor: "var(--s1)", v: l.casos.map(c => c.comp), tracejado: true }, { nome: "Venda", cor: "var(--s1)", v: l.casos.map(c => c.ven), tracejado: true }], refs: [{ v: l.casos[0].real, nome: "realizado" }], casas: 1 }) }],
    origem: ORIGEM_BT };
}

/* ---------------- curva do SE: grade ano × semestre × trimestre (+ meses), colar do Excel ---------------- */
const CAB = ["Ano", "1º sem", "2º sem", "T1", "T2", "T3", "T4"];
// valor digitado: até uma casa decimal (100,3 fica 100,3; 100 fica 100)
const num1 = t => { const v = parseNum(t); return v == null ? null : Math.round(v * 10) / 10; };
const fmtEnt = v => n(v, 1).replace(/,0$/, "").replace(Q.u.MENOS, "-");
function celula(k, ms, info, cls = "") {
  const dis = !ms.length, i = info[k] || {}, dig = !dis && ST.ent[k] != null;
  return `<td${cls ? ` class="${cls}"` : ""}><input type="text" class="campo cel${dig ? " dig" : ""}" inputmode="decimal" data-ck="${k}" ${dis ? 'disabled placeholder="fora"' : ""} value="${dig ? fmtEnt(ST.ent[k]) : ""}" placeholder="${!dis && i.v != null && !i.digitado ? n(i.v, 0) : dis ? "fora" : ""}" aria-label="SE ${rotChave(k)}" title="${dis ? "Fora do horizonte do deck" : `SE ${rotChave(k)}`}"></td>`;
}
/* ---------- grupos de colunas (Ano | Semestres | Trimestres | Meses), comuns à página e ao widget ----------
 * cada célula leva a classe do grupo (ga, gs, gt, gm: faixa de fundo alternada nos grupos ga e gt) e "gi" no início do
 * grupo (separador mais forte); o cabeçalho tem dois níveis, o de cima com os nomes dos grupos na cor de orientação. */
const GCOL = j => j === 0 ? "ga gi" : j <= 2 ? `gs${j === 1 ? " gi" : ""}` : j <= 6 ? `gt${j === 3 ? " gi" : ""}` : `gm${j === 7 ? " gi" : ""}`;
const cab2 = (rot0, meses = false) => `<tr class="cab-g"><th rowspan="2" scope="col" class="rot-h">${rot0}</th><th rowspan="2" scope="col" class="num g-cab ga gi">Ano</th><th colspan="2" scope="colgroup" class="g-cab gs gi">Semestres</th><th colspan="4" scope="colgroup" class="g-cab gt gi">Trimestres</th>${meses ? `<th colspan="12" scope="colgroup" class="g-cab gm gi">Meses</th>` : ""}</tr>
  <tr class="cab-i">${PCAB.slice(1).map((c, i) => `<th scope="col" class="num ${GCOL(i + 1)}">${c}</th>`).join("")}${meses ? MESC.map((m, i) => `<th scope="col" class="num ${GCOL(7 + i)}">${m}</th>`).join("") : ""}</tr>`;
// linha aberta de um ano (C): Ano, 1S e 2S vazios; cada trimestre dividido em 3 mini colunas com os meses dele (rótulo em cima,
// valor embaixo, tudo à direita). conteudo(p, i, dentro) devolve o valor do mês p (i = 0..11).
const linhaMeses3 = (a, rotulo, conteudo, cls = "") => `<tr class="meses-lin m3-lin${cls ? " " + cls : ""}" data-meses="${a.y}"><th scope="row" class="m3-rot">${rotulo}</th>${[0, 1, 2].map(j => `<td class="${GCOL(j)}"></td>`).join("")}${[0, 1, 2, 3].map(t => `<td class="${GCOL(3 + t)}"><div class="m3">${[0, 1, 2].map(q => { const i = t * 3 + q, p = `${a.y}-${String(i + 1).padStart(2, "0")}`, dentro = a.meses.includes(p);
  return `<div class="m3c${dentro ? (ST.ent["M" + p] != null ? " inf" : " der") : " fora"}"><span class="m3-m">${MESC[i]}</span>${conteudo(p, i, dentro)}</div>`; }).join("")}</div></td>`).join("")}</tr>`;
// campo de um mês da curva (derivado em cinza, inteiro; fora do horizonte desligado)
function campoMes(p, info, dentro) {
  const k = "M" + p, dig = dentro && ST.ent[k] != null, f = info[k];
  return `<input type="text" class="campo cel${dig ? " dig" : ""}" inputmode="decimal" data-ck="${k}" ${dentro ? "" : "disabled"} value="${dig ? fmtEnt(ST.ent[k]) : ""}" placeholder="${dentro && f && f.v != null && !f.digitado ? n(f.v, 0) : ""}" aria-label="SE ${rotM(p)}" title="${dentro ? `SE ${rotM(p)}` : "Fora do horizonte do deck"}">`;
}
const marcaSub = s => `<i class="sub-m s-${s.toLowerCase()}" aria-hidden="true"></i>`;

/* ---------- regras de edição da curva, as mesmas na página e no widget da Mesa ----------
 * vale o nível mais específico (ContaDescolamento.resolver); Enter grava e desce para o mesmo produto do ano seguinte
 * (Shift+Enter sobe); Tab vai ao campo do lado; Esc desfaz o que foi digitado; colar do Excel: linhas = anos,
 * colunas = produtos (Ano, 1S, 2S, T1–T4) ou meses, a partir do campo em foco; campos fora do horizonte ficam de fora. */
const COLK = (y, c) => c === 0 ? `A${y}` : c <= 2 ? `S${y}-${c}` : `T${y}-${c - 2}`;
function posDe(k) {
  if (k[0] === "M") return { y: +k.slice(1, 5), m: +k.slice(6, 8) };
  const y = +k.slice(1, 5); return { y, c: k[0] === "A" ? 0 : k[0] === "S" ? +k.slice(6) : 2 + +k.slice(6) };
}
function mesesDaChave(k) {
  const a = C.PER.find(z => z.y === posDe(k).y); if (!a) return [];
  if (k[0] === "M") return a.meses.includes(k.slice(1)) ? [k.slice(1)] : [];
  return k[0] === "A" ? a.meses : (k[0] === "S" ? a.S : a.T).find(p => p.k === k).meses;
}
function gravarCampo(i) { const k = i.dataset.ck, v = num1(i.value); if (v == null) delete ST.ent[k]; else ST.ent[k] = v; i.value = v == null ? "" : fmtEnt(v); i.classList.toggle("dig", v != null); mudou(); }
// largo (visão Completa da Compra e venda): a linha colada a partir de um produto segue dos trimestres para os meses (jan–dez)
function colarCurva(i, texto, largo = false) {
  const linhas = texto.replace(/\r/g, "").split("\n"); if (linhas.length > 1 && linhas[linhas.length - 1].trim() === "") linhas.pop();
  const p0 = posDe(i.dataset.ck); let nv = 0;
  linhas.forEach((ln, r) => ln.split("\t").forEach((cel, q) => {
    const y = p0.y + r, k = p0.m ? (p0.m + q <= 12 ? `M${y}-${String(p0.m + q).padStart(2, "0")}` : null) : (p0.c + q <= 6 ? COLK(y, p0.c + q) : largo && p0.c + q <= 18 ? `M${y}-${String(p0.c + q - 6).padStart(2, "0")}` : null);
    if (!k || !mesesDaChave(k).length) return;
    const v = num1(cel); if (v == null) delete ST.ent[k]; else ST.ent[k] = v; nv++;
  }));
  mudou(); Q.aviso("Colado do Excel", `${nv} ${nv === 1 ? "valor" : "valores"} a partir de SE ${rotChave(i.dataset.ck)} (${linhas.length} ${linhas.length === 1 ? "linha" : "linhas"})`);
  return nv;
}
// próximo campo do mesmo produto no ano vizinho (pula anos em que o produto está fora do horizonte)
function campoVizinho(box, k, passo) {
  const p = posDe(k);
  for (let y = p.y + passo; C.PER.some(a => a.y === y); y += passo) {
    const kk = p.m ? `M${y}-${String(p.m).padStart(2, "0")}` : COLK(y, p.c), el = box.querySelector(`input[data-ck="${kk}"]:not(:disabled)`);
    if (el) return el;
  }
  return null;
}
function teclaCurva(e, box, apos) {
  const i = e.target.closest("input[data-ck]"); if (!i) return;
  if (e.key === "Enter") { e.preventDefault(); if (i.value !== (ST.ent[i.dataset.ck] != null ? fmtEnt(ST.ent[i.dataset.ck]) : "")) { gravarCampo(i); apos(); }
    const prox = campoVizinho(box, i.dataset.ck, e.shiftKey ? -1 : 1); if (prox) { prox.focus(); prox.select(); } }
  else if (e.key === "Escape") { i.value = ST.ent[i.dataset.ck] != null ? fmtEnt(ST.ent[i.dataset.ck]) : ""; }
}
const textoAviso = a => a.tipo === "media" ? `${rotChave(a.chave)}: os filhos digitados dão média ${n(a.media, 2)}, diferente de ${n(a.v, 2)}` : `${rotM(a.mes)}: SE de ${n(a.v, 2)} abaixo do piso (${n(a.piso, 2)}); descolamento zero`;

function preencherTodos(v) { ST.ent = {}; C.PER.forEach(a => { ST.ent[a.k] = v; }); mudou(); Q.aviso("Curva do SE", `todos os anos com R$ ${fmtEnt(v).replace("-", Q.u.MENOS)}`); }

/* ---------- "Mês a mês" do detalhe do produto: o que a antiga aba Descolamento mostrava (justo, faixa, PLD e trava por mês) ---------- */
function secaoMeses(p, sub, pld) {
  const x = avaliar(); if (x.vazio) return null;
  const ms = p.meses.filter(q => x.RES[q]); if (ms.length < 2) return null;
  const g = x.agregar(ms), ad = r => (pld ? r.se : 0);
  return { titulo: `Mês a mês · ${pld ? "PLD implícito" : "descolamento"} do ${sub}`,
    grafico: el => Q.grafico(el, { xs: ms, rotX: rotM, h: 130, titulo: `Mês a mês de ${sub} ${p.rot}`, casas: 1, fmtY: v => n(v, 0),
      series: [{ nome: "Faixa dos anos", cor: "var(--s1)", tipo: "faixa", lo: ms.map(q => x.RES[q][sub + "min"] + ad(x.RES[q])), hi: ms.map(q => x.RES[q][sub + "max"] + ad(x.RES[q])) },
        { nome: `${sub} justo`, cor: "var(--s1)", v: ms.map(q => x.RES[q][sub] + ad(x.RES[q])), pontos: true }] }),
    tabela: { colunas: ["Mês", "SE", `${sub} justo`, "mín.", "máx.", "Trava NE"], casas: 1,
      linhas: ms.map(q => { const r = x.RES[q]; return [rotM(q), r.se, r[sub] + ad(r), r[sub + "min"] + ad(r), r[sub + "max"] + ad(r), { h: pct(r.trava) }]; }),
      total: ["produto", g.se, g[sub] + (pld ? g.se : 0), g[sub + "min"] + (pld ? g.se : 0), g[sub + "max"] + (pld ? g.se : 0), { h: pct(g.trava) }] },
    nota: "Justo do mês = média dos anos climáticos; mín. e máx. = o ano climático mais e o menos descolado no mês; PLD implícito = SE + descolamento. O produto é a média por horas; a faixa do produto agrega cada ano climático no período (não é a média das faixas)." };
}

const UI_BT = { sub: "NE", tipo: "tri", pol: "vig" };
function itemBtTotal(sub, tipo, bt) {
  return { id: `nen:bt:${sub}:${tipo}:total`, titulo: `Backtest da política · ${sub}, ${tipo === "sem" ? "semestres" : "trimestres"}`, rota: "#nen/compra",
    valor: `${pct(bt.tot.pc)} <span class="stat-un">perda da compra</span> · ${pct(bt.tot.pv)} <span class="stat-un">da venda</span>`,
    chaves: [{ r: "Perda da compra", v: pct(bt.tot.pc), forte: true }, { r: "Perda da venda", v: pct(bt.tot.pv), forte: true }, { r: "Ganho médio compra", v: sn(bt.tot.gc, 1) }, { r: "Ganho médio venda", v: sn(bt.tot.gv, 1) }, { r: "Largura média", v: n(bt.tot.l, 1) }, { r: "Casos", v: String(bt.casos), d: `${bt.linhas.length} períodos` }],
    resumo: `<p>Política <b>${nomePol()}</b> (compra λ ${n(POL.compra.lam, 2)}, venda λ ${n(POL.venda.lam, 2)}${POL.ancora ? ", venda ancorada no realizado" : ""}) nos ${tipo === "sem" ? "semestres" : "trimestres"} em que o modelo já tinha treino: a compra perdeu em ${pct(bt.tot.pc)} e a venda em ${pct(bt.tot.pv)} dos períodos.${POL.ancora ? " A regra da venda ancorada foi escolhida depois de ver os dados e testada nesta mesma amostra: não é garantia." : ""}</p>`,
    secoes: () => [{ titulo: "Por período", tabela: { colunas: ["Período", "Decks", "Perda compra", "Perda venda", "Ganho compra", "Ganho venda", "Largura"], casas: 1,
      linhas: bt.linhas.map(l => [rotPer(l.p), { v: l.n, c: 0 }, { h: pct(l.pc), cls: l.pc > POL.compra.p + 0.15 ? "alto" : "" }, { h: pct(l.pv), cls: l.pv > POL.venda.p + 0.15 ? "alto" : "" }, { h: sn(l.gc, 1) }, { h: sn(l.gv, 1) }, l.l]),
      total: ["Média dos períodos", { v: bt.casos, c: 0 }, { h: pct(bt.tot.pc) }, { h: pct(bt.tot.pv) }, { h: sn(bt.tot.gc, 1) }, { h: sn(bt.tot.gv, 1) }, bt.tot.l] },
      nota: "Em vermelho, mais de 15 pontos acima do p escolhido. Clique num período na tabela do Backtest para os decks." }],
    origem: ORIGEM_BT };
}
// backtest (recolhido na Compra e venda): os controles ficam; só o corpo é trocado ao filtrar
const btCtl = () => { const seg = (k, ops, r) => `<span class="seg mini" role="group" aria-label="${r}">${ops.map(([v, t]) => `<button type="button" data-bt="${k}" data-v="${v}" aria-pressed="${UI_BT[k] === v}">${t}</button>`).join("")}</span>`;
  return `${seg("sub", [["NE", "NE"], ["N", "N"]], "Submercado do backtest")}${seg("tipo", [["tri", "Trimestres"], ["sem", "Semestres"]], "Produto do backtest")}${seg("pol", [["vig", "Política escolhida"], ["tres", "As 3 políticas"]], "Política do backtest")}`; };
function htmlBacktest() {
  const sub = UI_BT.sub, tipo = UI_BT.tipo, bt = backtest(sub, tipo);
  if (UI_BT.pol === "tres") return `${htmlTresPoliticas(tipo, sub)}<p class="cartao-nota">Caso a caso e as faixas por período: <a href="#nen/metodologia">Metodologia › Previsto e realizado, caso a caso</a>.</p>`;
  return `<div class="tab-rola livre"><table class="tab"><colgroup><col style="width:19%"><col span="6"></colgroup><thead><tr><th>Período</th><th class="num">Decks</th><th class="num">Perda da compra</th><th class="num">Perda da venda</th><th class="num">Ganho médio compra</th><th class="num">Ganho médio venda</th><th class="num">Largura</th></tr></thead>
    <tbody>${bt.linhas.map(l => `<tr ${Q.item(itemBt(l, sub, tipo))}><td>${rotPer(l.p)}</td><td class="num">${l.n}</td><td class="num forte">${pct(l.pc)}</td><td class="num forte">${pct(l.pv)}</td><td class="num">${sn(l.gc, 1)}</td><td class="num">${sn(l.gv, 1)}</td><td class="num">${n(l.l, 1)}</td></tr>`).join("")}
      <tr class="destaque" ${Q.item(itemBtTotal(sub, tipo, bt))}><td><b>Média dos períodos</b></td><td class="num">${bt.casos}</td><td class="num forte">${pct(bt.tot.pc)}</td><td class="num forte">${pct(bt.tot.pv)}</td><td class="num">${sn(bt.tot.gc, 1)}</td><td class="num">${sn(bt.tot.gv, 1)}</td><td class="num">${n(bt.tot.l, 1)}</td></tr></tbody></table></div>
    <p class="cartao-nota">Política ${nomePol()}, ${bt.casos} casos (deck × período) com o SE realizado como insumo; cada período com o mesmo peso. Clique num período para a cotação de cada deck.</p>`;
}
/* ---------------- aba Compra e venda (compra_venda.html + compra_venda.js) ---------------- */
// ambos: a cotação mostra NE e N juntos (duas linhas por ano), o padrão; NE ou N sozinho seguem o vínculo do submercado
const UI_CV = { modo: "d", ref: "sozinho", justo: false, rprod: "ano", ambos: true };
const ABERTOS_CV = new Set();
const WID_COT = "nen:cot";
// Visão da aba: Compacta (curva e cotação em cartões, meses abertos por ano com ▸) ou Completa (a do terminal 08: uma grade
// só com Ano · semestres · trimestres · os 12 meses de todos os anos, a curva em cima e a cotação embaixo, colunas alinhadas).
// A escolha fica guardada; no celular (≤ 900 px) vale sempre a Compacta, porque 20 colunas não cabem legíveis.
const CH_VISAO = "quantia-14.nen.visao";
let VISAO_CV = ls.get(CH_VISAO) === "completa" ? "completa" : "compacta";
const MQ_ESTREITA = matchMedia("(max-width: 900px)");
const cvCompleta = () => VISAO_CV === "completa" && !MQ_ESTREITA.matches;
// a Completa recolhe a barra lateral para os ícones enquanto está na tela; ao sair (outra aba, outra função ou a Compacta)
// a barra volta como estava. Só mexe se a barra estava aberta (lat-auto marca que fomos nós que recolhemos).
function lateralCompleta(liga) {
  const b = document.body;
  if (liga) { if (!b.classList.contains("lat-recolhida")) b.classList.add("lat-recolhida", "lat-auto"); }
  else if (b.classList.contains("lat-auto")) b.classList.remove("lat-recolhida", "lat-auto");
}
addEventListener("hashchange", () => { if (!/^#nen\/compra(?![\w-])/.test(location.hash)) lateralCompleta(false); });
let TELA_CV = null; // o #tela montado com a Compra e venda, para refazer ao cruzar a largura do celular
MQ_ESTREITA.addEventListener("change", () => { if (TELA_CV && TELA_CV.isConnected && VISAO_CV === "completa") abaCompra(TELA_CV); });
// produto sozinho ou, com "Fechar o ano", a contribuição dele para a cotação do ano (compra_venda.js linhaProduto, D051/D055)
function linhaProd(x, k, P, sub) {
  if (!P.meses.length) return null;
  const c = x.cotarProduto(P.meses, sub), contrib = k ? k.lin(P.meses) : null;
  const solo = c ? { se: c.se, compra: c.compra, justo: c.justo, venda: c.venda } : null;
  const base = UI_CV.ref === "ano" && contrib ? contrib : solo;
  return base ? { ...base, solo, contrib, P } : null;
}
const anoDe = ms => C.PER.find(a => a.meses.includes(ms[0]));
function cotRef(x, P, sub, prod) {
  if (prod === "ano") return linhaProd(x, null, P, sub);
  const a = anoDe(P.meses); return linhaProd(x, a ? x.calcComp(a, sub) : null, P, sub);
}
const fCV = (v, se, pld) => pld ? n(v + se, 1) : dn(v);
const LEIA = `<p>A compra fica no pior ano climático do modelo (λ = 1). A venda, com a âncora ligada, fica no maior valor entre o melhor ano do modelo e o <b>maior descolamento já realizado naquele mês</b> (em proporção da folga do SE informado), mês a mês. A cotação <strong>não inclui o erro do modelo</strong> nem o risco do SE. No backtest (5 períodos), sem a âncora a venda do NE perdeu em 27% dos períodos; com a âncora, em 0%, mas a regra foi escolhida depois de ver os dados, a amostra é pequena e o histórico vem de poucos anos. Use como ponto de partida para discussão. Metodologia, decisões e limites na aba <a href="#nen/metodologia">Metodologia</a>.</p>`;
// as duas grades da Compra e venda (curva e cotação) usam o MESMO colgroup em tabelas de layout fixo: as colunas ficam
// alinhadas entre si e não mudam de largura com o submercado, a medida ou o "Mostrar justo"
const COLG = `<colgroup><col class="c-rot"><col class="c-p" span="3"><col span="4"></colgroup>`;
const PCAB = ["Ano", "1S", "2S", "T1", "T2", "T3", "T4"];
function curvaLinhas(x) {
  const info = x.r.info;
  return C.PER.map(a => { const ab = ABERTOS_CV.has(a.y);
    return `<tr data-ano="${a.y}"><th scope="row"><button type="button" class="ico-btn mini-btn" data-cvabrir="${a.y}" aria-expanded="${ab}" aria-label="${ab ? "Esconder" : "Abrir"} os meses de ${esc(a.rot)}" data-dica="${ab ? "Esconder" : "Abrir"} os 12 meses de ${esc(a.rot)} (curva e cotação)">${ab ? "▾" : "▸"}</button>${esc(a.rot)}</th>${[a, ...a.S, ...a.T].map((z, j) => celula(z.k, z.meses, info, GCOL(j))).join("")}</tr>
      ${ab ? linhaMeses3(a, "meses", (p, i, dentro) => campoMes(p, info, dentro)) : ""}`; }).join("");
}
// submercados da cotação (E): um só, ou os dois ("Ambos", o padrão), em duas linhas por ano com a marca da cor de cada um
const subsCot = () => UI_CV.ambos ? ["NE", "N"] : [subDe(WID_COT)];
const rotCot = (a, s, primeira) => `<span class="rc"><span class="rc-ano${primeira ? "" : " vh"}">${esc(a.rot)}</span><span class="rc-sub">${marcaSub(s)}<span class="rc-sg">${s}</span></span></span>`;
// célula da cotação: compra em cima (forte), venda embaixo e, com "Mostrar justo", o justo. Produto informado na curva
// (digitado) em destaque; derivado mais apagado.
function celCot(x, k, z, sub, pld, J, cls = "") {
  if (!z.meses.length) return `<td class="num cq fora ${cls}">${Q.ausente("fora do horizonte do deck")}</td>`;
  const P = { rot: z.rot, meses: z.meses, k: z.k }, r = linhaProd(x, k, P, sub);
  if (!r) return `<td class="num cq ${cls}">${Q.ausente("sem SE em todos os meses do período")}</td>`;
  const f = v => fCV(v, r.se, pld);
  return `<td class="num cq ${ST.ent[z.k] != null ? "inf" : "der"} ${cls}"><span class="cq-c" ${Q.item(itemCotacao(P, sub, "compra"))}>${f(r.compra)}</span><span class="cq-v" ${Q.item(itemCotacao(P, sub, "venda"))}>${f(r.venda)}</span>${J ? `<span class="cq-j" ${Q.item(itemProduto(P, sub, pld))}>${f(r.justo)}</span>` : ""}</td>`;
}
// os meses de um ano aberto na cotação (C): sob os trimestres, como os da curva
const cotMes = (x, k, s, pld, J) => (p, i, dentro) => { if (!dentro) return "";
  const P = { rot: rotM(p), meses: [p], k: "M" + p }, r = linhaProd(x, k, P, s); if (!r) return `<b>${Q.ausente("sem SE no mês")}</b>`;
  const f = v => fCV(v, r.se, pld);
  return `<b ${Q.item(itemCotacao(P, s, "compra"))}>${f(r.compra)}</b><small ${Q.item(itemCotacao(P, s, "venda"))}>${f(r.venda)}</small>${J ? `<i ${Q.item(itemProduto(P, s, pld))}>${f(r.justo)}</i>` : ""}`; };
const VAZIO_COT = cs => `<tr class="vazio-lin"><td colspan="${cs}">${Q.ausente(motivoVazio())} <span class="fraco">Informe a curva do SE acima (ou “Todos os anos com R$”): a cotação sai dela. A página abre vazia, como no app.</span></td></tr>`;
function cotLinhas(x) {
  const pld = UI_CV.modo === "pld", J = UI_CV.justo, subs = subsCot();
  if (x.vazio) return VAZIO_COT(8);
  return C.PER.map(a => { const ab = ABERTOS_CV.has(a.y);
    return subs.map((s, i) => { const k = x.calcComp(a, s);
      return `<tr data-cot="${a.y}" data-sub="${s}" class="${i === 0 ? "ano-ini" : "ano-seg"}"><th scope="row">${rotCot(a, s, i === 0)}</th>${[a, ...a.S, ...a.T].map((z, j) => celCot(x, k, z, s, pld, J, GCOL(j))).join("")}</tr>`
        + (ab ? linhaMeses3(a, `${marcaSub(s)}${s} · meses`, cotMes(x, k, s, pld, J), "cotm3") : ""); }).join(""); }).join("");
}
/* ---- visão Completa: UMA tabela (um colgroup só) com a curva do SE em cima e a cotação embaixo; as 19 colunas de valor
 * (Ano · 1S · 2S · T1–T4 · jan–dez) são as mesmas nas duas partes, todos os anos com os meses abertos ---- */
const COLGX = `<colgroup><col class="c-rot"><col span="19"></colgroup>`;
const mesesDoAno = a => Array.from({ length: 12 }, (_, i) => `${a.y}-${String(i + 1).padStart(2, "0")}`);
function curvaLinhasX(x) {
  const info = x.r.info;
  return C.PER.map(a => `<tr data-ano="${a.y}"><th scope="row">${esc(a.rot)}</th>${[a, ...a.S, ...a.T].map((z, j) => celula(z.k, z.meses, info, GCOL(j))).join("")}${mesesDoAno(a).map((p, i) => celula("M" + p, a.meses.includes(p) ? [p] : [], info, GCOL(7 + i))).join("")}</tr>`).join("");
}
function cotLinhasX(x) {
  const pld = UI_CV.modo === "pld", J = UI_CV.justo, subs = subsCot();
  if (x.vazio) return VAZIO_COT(20);
  return C.PER.map(a => subs.map((s, i) => { const k = x.calcComp(a, s);
    return `<tr data-cot="${a.y}" data-sub="${s}" class="${i === 0 ? "ano-ini" : "ano-seg"}"><th scope="row">${rotCot(a, s, i === 0)}</th>${[a, ...a.S, ...a.T].map((z, j) => celCot(x, k, z, s, pld, J, GCOL(j))).join("")}${mesesDoAno(a).map((p, m) => celCot(x, k, { rot: rotM(p), meses: a.meses.includes(p) ? [p] : [], k: "M" + p }, s, pld, J, GCOL(7 + m))).join("")}</tr>`; }).join("")).join("");
}
// "Conferir o ano" (recolhido dentro da cotação): compra do ano sozinho × pelos semestres e pelos trimestres
function confHtml(x) {
  const pld = UI_CV.modo === "pld", J = UI_CV.justo, subs = subsCot(); if (x.vazio) return `<p class="fraco">Informe a curva do SE para conferir o ano.</p>`;
  const lin = C.PER.flatMap(a => subs.map(sub => { const k = x.calcComp(a, sub); return conferirAno(x, a, [a, ...a.S, ...a.T].map(z => linhaProd(x, k, { rot: z.rot, meses: z.meses, k: z.k }, sub)), sub, pld, subs.length > 1); })).filter(Boolean);
  if (!lin.length) return `<p class="fraco">Sem ano com os dois semestres precificados.</p>`;
  return `<div class="tab-rola livre"><table class="tab"><colgroup><col style="width:16%"><col span="${J ? 5 : 4}"></colgroup><thead><tr><th rowspan="2">Ano</th><th class="grupo" colspan="3">Compra</th>${J ? `<th class="num" rowspan="2">Justo</th>` : ""}<th class="num" rowspan="2">Venda</th></tr><tr><th class="num g">Pelo ano</th><th class="num">Pelos semestres</th><th class="num">Pelos trimestres</th></tr></thead><tbody>${lin.join("")}</tbody></table></div>
    <p class="cartao-nota">Compra pelo ano = o ano cotado sozinho; pelos semestres / trimestres = média por horas dos produtos cotados sozinhos, mais conservadora porque o pior ano muda de período. O justo e a venda são os mesmos nas três contas; só a compra muda com o produto.</p>`;
}
// "Conferir o ano" (compra_venda.js gradeCompacta_ conferir): compra do ano sozinho × semestres e trimestres sozinhos (D074)
function conferirAno(x, a, cols, sub, pld, comSub = false) {
  const y = cols[0]; if (!y || cols.slice(1, 3).filter(Boolean).length < 2) return null;
  const solo = y.solo || y, H = C.horas(a.meses), f = v => fCV(v, y.se, pld);
  const peso = r => C.horas(r.P.meses) / H, media = (rs, l) => { const W = rs.reduce((t, r) => t + peso(r), 0); return rs.reduce((t, r) => t + peso(r) * (r.solo || r)[l], 0) / W; };
  const Sm = cols.slice(1, 3), T = cols.slice(3).filter(Boolean), pt = x.compraAnoPelosTri(a.meses, sub), vS = media(Sm, "venda"), vT = T.length === 4 ? media(T, "venda") : null;
  const vIgual = [solo.venda, vS, vT].filter(v => v != null).every(v => Math.abs(v - solo.venda) < 0.06);
  return `<tr ${Q.item(itemConferir(x, a, sub))}><th scope="row">${comSub ? `${marcaSub(sub)}${sub} ` : ""}${esc(a.rot)}</th><td class="num g"><b>${f(solo.compra)}</b></td><td class="num">${f(media(Sm, "compra"))}</td><td class="num">${pt == null ? "—" : f(pt)}</td>${UI_CV.justo ? `<td class="num">${f(solo.justo)}</td>` : ""}<td class="num">${vIgual ? f(solo.venda) : `${f(solo.venda)} · ${f(vS)} · ${vT == null ? "—" : f(vT)}`}</td></tr>`;
}
function itemConferir(x, a, sub) {
  const k = x.calcComp(a, sub), c = k && k.c;
  return { id: `nen:conf:${a.k}:${sub}`, titulo: `Conferir o ano · ${sub} ${a.rot}`, rota: "#nen/compra",
    valor: c ? `${dn(c.compra)} <span class="stat-un">compra do ano sozinho</span>` : "—", quando: frHtml(),
    chaves: c ? [{ r: "Compra pelo ano", v: dn(c.compra), forte: true }, { r: "Pelos trimestres", v: dn(x.compraAnoPelosTri(a.meses, sub)), d: "indicativo (D074)" }, { r: "Venda", v: dn(c.venda) }, { r: "Justo", v: dn(c.justo) }] : [],
    resumo: `<p>A compra do ano cotado sozinho segue o pior ano climático do ano inteiro (${k ? k.pior.ano : "—"}); cotando semestre a semestre ou trimestre a trimestre, o pior ano muda de pedaço e a soma fica mais conservadora. A compra pelos trimestres é só indicativa: no backtest, o produto maior cotado sozinho não perdeu mais que a média das peças (D074).</p>`,
    secoes: () => k ? [{ titulo: "Contribuição de cada pedaço (Fechar o ano)", tabela: { colunas: ["Pedaço", "Peso nas horas", "Compra (contribuição)", "Compra sozinho", "Venda (contribuição)", "Venda sozinho"], casas: 1,
      linhas: [...a.S, ...a.T].filter(z => z.meses.length).map(z => { const l = k.lin(z.meses), s = x.cotarProduto(z.meses, sub); return [z.rot, { h: pct(l.w) }, l.compra, s ? s.compra : null, l.venda, s ? s.venda : null]; }) },
      nota: "A média por horas das contribuições dos semestres (e a dos trimestres) reproduz a cotação do ano. A contribuição não é a cotação do pedaço negociado sozinho." }] : [],
    origem: ORIGEM_CV() };
}
function htmlResumoCV(x) {
  const pld0 = [["Descolamento NE", "NE", false], ["Descolamento N", "N", false], ["PLD implícito NE", "NE", true], ["PLD implícito N", "N", true]], J = UI_CV.justo, nc = J ? 3 : 2;
  if (x.vazio) return `<p class="fraco">Informe a curva do Sudeste para ver o resumo por produto.</p>`;
  const L = produtos(UI_CV.rprod);
  return `<div class="tab-rola"><table class="tab"><colgroup><col style="width:11%"><col span="${1 + 4 * nc}"></colgroup><thead><tr><th rowspan="2">Produto</th><th class="num" rowspan="2">SE médio</th>${pld0.map(g => `<th class="grupo" colspan="${nc}">${g[0]}</th>`).join("")}</tr>
      <tr>${pld0.map(() => `<th class="num g">Compra</th>${J ? `<th class="num">Justo</th>` : ""}<th class="num">Venda</th>`).join("")}</tr></thead>
    <tbody>${L.map(p => { const cs = { NE: cotRef(x, p, "NE", UI_CV.rprod), N: cotRef(x, p, "N", UI_CV.rprod) }, c0 = cs.NE || cs.N; if (!c0) return "";
      return `<tr><th scope="row">${esc(p.rot)}${p.parcial ? "*" : ""}</th><td class="num velho-v">${n(c0.se, 1)}</td>${pld0.map(([, s, pld]) => { const c = cs[s]; if (!c) return `<td class="num g">—</td>${J ? "<td>—</td>" : ""}<td>—</td>`;
        const f = v => fCV(v, c.se, pld);
        return pld ? `<td class="num g">${f(c.compra)}</td>${J ? `<td class="num velho-v">${f(c.justo)}</td>` : ""}<td class="num">${f(c.venda)}</td>`
          : `<td class="num g forte" ${Q.item(itemCotacao(p, s, "compra"))}>${f(c.compra)}</td>${J ? `<td class="num velho-v" ${Q.item(itemProduto(p, s))}>${f(c.justo)}</td>` : ""}<td class="num forte" ${Q.item(itemCotacao(p, s, "venda"))}>${f(c.venda)}</td>`; }).join("")}</tr>`; }).join("")}</tbody></table></div>
    <p class="cartao-nota">Compra: preço a que se aceita comprar o descolamento (recebe o descolamento, paga P). Venda: preço a que se aceita vender (paga o descolamento, recebe P). Justo (opcional): média dos anos climáticos. PLD implícito = SE + descolamento. Segue “Fechar o ano” e “Mostrar justo” da cotação. * Período parcial: só parte dos meses está no horizonte. Nada aqui considera custos, liquidez nem saída antes do vencimento.</p>`;
}
function copiarResumoCV() {
  const x = avaliar(); if (x.vazio) return;
  const cabs = ["produto", "SE"]; ["desc_NE", "desc_N", "PLD_NE", "PLD_N"].forEach(g => ["compra", "justo", "venda"].forEach(k => cabs.push(`${g}_${k}`)));
  const lin = produtos(UI_CV.rprod).map(p => { const cs = { NE: cotRef(x, p, "NE", UI_CV.rprod), N: cotRef(x, p, "N", UI_CV.rprod) }, c0 = cs.NE || cs.N; if (!c0) return null;
    const bl = (s, pld) => { const c = cs[s]; return c ? ["compra", "justo", "venda"].map(k => xl(c[k] + (pld ? c.se : 0))) : ["", "", ""]; };
    return [p.rot, xl(c0.se), ...bl("NE", false), ...bl("N", false), ...bl("NE", true), ...bl("N", true)].join("\t"); }).filter(Boolean);
  copiarTabela([cabs.join("\t"), ...lin].join("\n"), `Resumo por ${PRODS.find(z => z[0] === UI_CV.rprod)[1].toLowerCase()}`);
}
// backtest das três políticas (compra_venda_metodologia.html › metricas): A = v1 λ 0,50; B = λ 1 sem âncora; C = Conservador
function cotPol(c, sub, k) {
  const am = c.anos[sub], meses = c.meses.map(m => ({ h: m.h, anos: m.anos[sub], hist: m.hist[sub] }));
  if (k === "A") return { compra: window.CVC.cotarLado(am, "compra", POLS.A), venda: window.CVC.cotarLado(am, "venda", POLS.A) };
  if (k === "B") return { compra: window.CVC.cotarLado(am, "compra", POLS.B), venda: window.CVC.cotarLado(am, "venda", POLS.B) };
  return { compra: window.CVC.cotarLado(am, "compra", POLS.B), venda: window.CVC.vendaProduto(meses, POLS.B, true) };
}
const media = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
function metricas(tipo, sub, k) {
  const por = {}, perdasC = [], perdasV = [], CS = D.cv_backtest.casos.filter(c => c.tipo === tipo);
  CS.forEach(c => { const r = c.real[sub], q = cotPol(c, sub, k);
    (por[c.periodo] = por[c.periodo] || []).push({ pc: r < q.compra ? 1 : 0, pv: r > q.venda ? 1 : 0, gc: r - q.compra, gv: q.venda - r, l: q.venda - q.compra });
    if (r < q.compra) perdasC.push(q.compra - r); if (r > q.venda) perdasV.push(r - q.venda); });
  const ps = Object.keys(por), tot = key => media(ps.map(p => media(por[p].map(x => x[key]))));
  return { n: CS.length, periodos: ps.length, pc: tot("pc"), pv: tot("pv"), gc: tot("gc"), gv: tot("gv"), l: tot("l"), sevC: media(perdasC), sevV: media(perdasV), worstC: Math.max(0, ...perdasC), worstV: Math.max(0, ...perdasV) };
}
function htmlTresPoliticas(tipo, sub) {
  const M = { A: metricas(tipo, sub, "A"), B: metricas(tipo, sub, "B"), C: metricas(tipo, sub, "C") }, pc0 = v => n(v * 100, 0) + "%";
  const L = [["Quantas vezes a venda perdeu", "pv", pc0, -1], ["Quando a venda perdeu, perdeu em média (R$)", "sevV", v => n(v, 1), 0], ["Maior perda da venda (R$)", "worstV", v => n(v, 1), 0],
    ["Quantas vezes a compra perdeu", "pc", pc0, -1], ["Quando a compra perdeu, perdeu em média (R$)", "sevC", v => n(v, 1), 0], ["Maior perda da compra (R$)", "worstC", v => n(v, 1), 0],
    ["Ganho médio de quem vende (R$)", "gv", v => sn(v, 1), 1], ["Ganho médio de quem compra (R$)", "gc", v => sn(v, 1), 1], ["Largura da banda: venda − compra (R$)", "l", v => n(v, 1), 0]];
  const A = M.A, Cc = M.C;
  return `<div class="tab-rola livre"><table class="tab"><thead><tr><th>${sub}, ${tipo === "tri" ? "trimestres" : "semestres"} · ${M.A.n} casos em ${M.A.periodos} períodos</th>${["A", "B", "C"].map(k => `<th class="num">${NOMES_POL[k]}</th>`).join("")}</tr></thead><tbody>
    ${L.map(([t, key, f, bom]) => { const vs = ["A", "B", "C"].map(k => M[k][key]), mel = bom === 0 ? null : bom > 0 ? Math.max(...vs) : Math.min(...vs);
      return `<tr><th scope="row">${t}</th>${vs.map(v => `<td class="num${mel !== null && Math.abs(v - mel) < 1e-9 ? " melhor" : ""}">${f(v)}</td>`).join("")}</tr>`; }).join("")}</tbody></table></div>
    <p class="nota-b"><strong>Em uma frase (${sub}, ${tipo === "tri" ? "trimestres" : "semestres"}):</strong> a venda que perdia em ${pc0(A.pv)} dos períodos passou a perder em ${pc0(Cc.pv)}; a compra perde em ${pc0(Cc.pc)}${Cc.pc > 0.05 ? `, em média por R$ ${n(Cc.sevC, 1)} (no máximo R$ ${n(Cc.worstC, 1)})` : ""}. A banda ficou R$ ${n(Cc.l - A.l, 1)} mais larga que a de partida (R$ ${n(Cc.l, 1)} contra R$ ${n(A.l, 1)}), e o ganho médio de quem vende subiu de ${sn(A.gv, 1)} para ${sn(Cc.gv, 1)}.</p>
    <p class="cartao-nota">Em azul, o melhor de cada linha (só nas frequências de perda e nos ganhos: uma perda média menor não é melhor se a perda acontece mais vezes). As três políticas sobre os mesmos casos (cv_backtest.json), cada período com o mesmo peso. “Antes” é a política da v1 com λ = 0,50, só como referência (D056).</p>`;
}
/* ---------- aba Compra e venda: (1) curva do SE · política em uma linha · (2) cotação alinhada à curva · (3) mês a mês ·
 * resumo por produto e backtest recolhidos. Nada é redesenhado inteiro ao filtrar: cada filtro troca só o tbody (ou o
 * gráfico) do que mudou; cabeçalhos, controles, colgroups e a rolagem ficam. ---------- */
const polTxt = () => `${nomePol()} · âncora ${POL.ancora ? "ligada" : "desligada"}`;
const polMsg = () => !mesmosPar() ? "Parâmetros alterados: só o λ = 1 com a âncora foi testado como política."
  : POL.ancora ? "Compra no pior ano climático do modelo (λ = 1); venda no maior valor entre o melhor ano do modelo e o maior descolamento já realizado no mês (em proporção da folga do SE), mês a mês."
  : "Sem âncora: compra no pior ano e venda no melhor ano climático do modelo (λ = 1). No backtest, a venda do NE perdeu em 27% dos períodos.";
const linhaRec = (id, titulo, corpo, dica) => `<details class="rec-linha" data-rec="${id}"${ABERTO[id] ? " open" : ""}><summary><span class="rec-tit">${titulo}</span><span class="rec-seta fraco">${dica}</span></summary><div class="rec-corpo">${corpo}</div></details>`;
function abaCompra(el) {
  const x0 = avaliar(), sub0 = subDe(WID_COT);
  const campo = (lado, k, r) => `<input type="text" class="campo cel" inputmode="decimal" size="4" data-pol="${lado}.${k}" value="${n(POL[lado][k], 2)}" aria-label="${NOME_LADO[lado]}: ${r}">`;
  const ctlCurva = `<label class="rot-seg">Todos os anos com R$ <input type="text" class="campo cel curto" id="nen-todos" inputmode="decimal" placeholder="250" aria-label="SE de todos os anos (R$/MWh)"></label>
        <button type="button" class="btn mini" id="nen-aplicar">Preencher todos</button><button type="button" class="btn mini" id="nen-limpar">Limpar</button>
        <span class="seg mini" role="group" aria-label="Sazonalidade do SE">${[["plana", "Plana"], ["hist", "Sazonal histórica"]].map(([v, t]) => `<button type="button" data-saz="${v}" aria-pressed="${ST.saz === v}">${t}</button>`).join("")}</span>`;
  const ctlCot = `${segL("csub", [["NE", "NE"], ["N", "N"], ["ambos", "Ambos"]], UI_CV.ambos ? "ambos" : sub0, "Submercado da cotação")}${segL("cmodo", [["d", "Descolamento"], ["pld", "PLD implícito"]], UI_CV.modo, "Medida")}
        ${chaveL("ref", "Fechar o ano", UI_CV.ref === "ano", "Mostra a contribuição de cada pedaço para o preço do ano, em vez do produto sozinho")}${chaveL("justo", "Mostrar justo", UI_CV.justo, "O preço justo (média dos anos climáticos) embaixo, em cinza; clique para a faixa e os anos climáticos")}${Q.botaoGrupo(WID_COT, null)}`;
  const polHtml = `<div class="pol-linha">
      <span class="rot-seg">Política</span>
      <button type="button" class="pol-btn" data-pop="pol" aria-expanded="false" aria-haspopup="dialog" data-dica="Âncora, p, α e λ de cada lado"><span data-pol-txt>${esc(polTxt())}</span><span class="pol-v" aria-hidden="true">▾</span></button>
      <span class="pol-sep" aria-hidden="true">·</span>
      <button type="button" class="pol-btn leve" data-pop="leia" aria-expanded="false" aria-haspopup="dialog"><span aria-hidden="true">ⓘ</span> Leia antes de usar</button>
      <span class="fraco pol-d">só variabilidade entre anos climáticos; sem erro do modelo, custos nem liquidez</span>
      <div class="pop" data-popc="pol" role="dialog" aria-label="Política de cotação" hidden>
        <p class="pop-tit">Política de cotação · <b data-pol-nome>${esc(nomePol())}</b></p>
        <label class="chave"><input type="checkbox" data-pol-anc ${POL.ancora ? "checked" : ""}><span>Ancorar a venda no maior descolamento já realizado no mês (em proporção da folga)</span></label>
        <table class="pol-tab"><thead><tr><th></th><th>p</th><th>α</th><th>λ</th></tr></thead><tbody>${["compra", "venda"].map(l => `<tr><th scope="row">${NOME_LADO[l]}</th>${[["p", "p"], ["alfa", "α"], ["lam", "λ"]].map(([k, r]) => `<td>${campo(l, k, r)}</td>`).join("")}</tr>`).join("")}</tbody></table>
        <p class="pop-msg" data-pol-msg>${polMsg()}</p>
        <p class="fraco"><b>p</b> = probabilidade de perda tolerada; <b>α</b> = fatia dos piores anos observada; <b>λ</b> = fração da perda média nessa fatia descontada do preço (λ = 1 leva a compra ao pior ano). p e α entre 1% e 50%; λ entre 0 e 1.</p>
        <div class="pop-pe"><button type="button" class="btn mini" data-pol-cons ${mesmosPar() && POL.ancora ? "disabled" : ""}>Voltar ao Conservador</button><a href="#nen/metodologia">Metodologia › p, α e λ</a></div>
      </div>
      <div class="pop pop-txt" data-popc="leia" role="dialog" aria-label="Leia antes de usar" hidden>${LEIA}</div>
    </div>`;
  // ordem (as duas visões): curva → política → cotação → resumo por produto (aberto) → mês a mês e backtest recolhidos
  const resumoHtml = num => `<div class="cartao" id="nen-rcv">
      <div class="cartao-cab"><h2><span class="sn">${num}</span>Resumo por produto <span class="h2-d">NE e N · descolamento e PLD implícito</span></h2><div class="ctl">${segL("rprod", PRODS, UI_CV.rprod, "Produto do resumo")}<button type="button" class="btn mini" data-copiar="cv">Copiar tabela</button></div></div>
      <div data-rcv></div>
    </div>`;
  const mesHtml = graficos => recolhido("mes", null, `<span data-mes-tit>Mês a mês</span>`, `<div class="rec-barra">${Q.seletor(WID_COT, "sub", SUBS, sub0, "Submercado do gráfico")}<span class="fraco">mira compartilhada · clique num mês para o detalhe</span></div>${graficos}`, "o justo por mês e a faixa dos anos climáticos");
  const btHtml = recolhido("bt", null, "Backtest · como essa cotação se saiu no passado", `<div class="rec-barra">${btCtl()}</div><div data-btc></div>`, "perda da compra e da venda por período");
  const htmlCompacta = () => `<div class="cartao cv-cartao" id="nen-curvabox">
      <div class="cartao-cab"><h2><span class="sn">1</span>Curva do Sudeste <span class="h2-d">R$/MWh · horizonte do deck ${horiz()}</span></h2><div class="ctl">${ctlCurva}</div></div>
      <div class="tab-rola livre"><table class="tab curva cvg" id="nen-curva">${COLG}<thead>${cab2("SE")}</thead><tbody>${curvaLinhas(x0)}</tbody></table></div>
      <div id="nen-avisos" class="avisos-box"></div>
      <p class="cartao-nota">Digitado em branco e negrito; em cinza e inteiro, o derivado (vale o nível mais específico) · ▸ abre os meses sob os trimestres (curva e cotação) · Enter desce um ano, Tab vai ao lado, Esc desfaz · cole do Excel (linhas = anos) a partir de qualquer campo.</p>
    </div>
    ${polHtml}
    <div class="cartao cv-cartao" id="nen-cot">
      <div class="cartao-cab"><h2><span class="sn">2</span>Cotação por produto <span class="h2-d" data-cot-d></span></h2><div class="ctl">${ctlCot}</div></div>
      <div class="tab-rola livre"><table class="tab cmp cvg" id="nen-cott">${COLG}<thead>${cab2(`<span data-cot-th></span>`)}</thead><tbody>${cotLinhas(x0)}</tbody></table></div>
      <p class="cartao-nota">Em destaque, os produtos informados na curva; mais apagados, os derivados. Clique na compra, na venda ou no justo para o detalhe (anos climáticos e mês a mês). Cada célula é o produto sozinho, o que se negocia e o que foi testado no backtest; “Fechar o ano” mostra a contribuição de cada pedaço para o preço do ano.</p>
      ${linhaRec("conf", "Conferir o ano", `<div data-conf></div>`, "compra do ano pelo ano, pelos semestres e pelos trimestres")}
    </div>
    ${resumoHtml(3)}
    ${mesHtml(`<div class="g-mes g-se" id="g-se"></div><div class="g-mes g-desc" id="g-desc"></div>`)}
    ${btHtml}`;
  // visão Completa (a do terminal 08): curva e cotação numa tabela só, todos os meses abertos; depois a política, o resumo
  // aberto e os recolhidos (o mês a mês só com o descolamento: a curva já está na grade)
  const htmlCompleta = () => `<div class="cvx-modo">
    <div class="cartao cv-cartao cvx-cartao" id="nen-cot">
      <div class="cartao-cab"><h2><span class="sn">1</span>Curva do SE e cotação <span class="h2-d">R$/MWh · horizonte do deck ${horiz()} · todos os meses abertos</span></h2><div class="ctl">${ctlCurva}</div></div>
      <div class="tab-rola livre cvx-rola"><table class="tab cvx" id="nen-curva">${COLGX}
        <thead>${cab2("Curva do SE", true)}</thead>
        <tbody class="cvx-curva">${curvaLinhasX(x0)}</tbody>
        <tbody class="cvx-sep"><tr><th colspan="20" scope="rowgroup"><div class="cvx-sep-in"><span class="cvx-tit" data-cot-th></span>${ctlCot}<span class="fraco cvx-d" data-cot-d></span></div></th></tr></tbody>
        <tbody class="cvx-cot">${cotLinhasX(x0)}</tbody></table></div>
      <div id="nen-avisos" class="avisos-box"></div>
      <p class="cartao-nota" data-dica="Colar do Excel: linhas = anos; a partir do Ano, a linha segue pelos semestres, trimestres e meses. Cada cotação é o produto sozinho (o que se negocia); “Fechar o ano” mostra a contribuição para o ano.">Curva: digitado em branco e negrito, derivado em cinza e inteiro · Enter desce, Tab vai ao lado, Esc desfaz, cole do Excel · Cotação: compra em cima, venda embaixo; informados em destaque; clique para o detalhe.</p>
      ${linhaRec("conf", "Conferir o ano", `<div data-conf></div>`, "compra do ano pelo ano, pelos semestres e pelos trimestres")}
    </div>
    ${polHtml}
    ${resumoHtml(2)}
    ${mesHtml(`<div class="g-mes g-desc" id="g-desc"></div>`)}
    ${btHtml}
    </div>`;
  const visaoSw = `<div class="cv-visao"><span class="rot-seg">Visão</span><span class="seg mini" role="group" aria-label="Visão da Compra e venda">${[["compacta", "Compacta", "Curva e cotação em cartões; os meses de cada ano abrem com ▸"], ["completa", "Completa", "Tudo numa grade só, como no terminal: Ano, semestres, trimestres e os 12 meses de todos os anos, curva em cima e cotação embaixo"]].map(([v, t, d]) => `<button type="button" data-visao="${v}" aria-pressed="${cvCompleta() ? v === "completa" : v === "compacta"}" data-dica="${d}">${t}</button>`).join("")}</span></div>`;
  const comp = cvCompleta();
  el.innerHTML = visaoSw + (comp ? htmlCompleta() : htmlCompacta());
  if (el.id === "tela") { TELA_CV = el; lateralCompleta(comp); }
  el.querySelectorAll("[data-visao]").forEach(b => b.onclick = () => { const v = b.dataset.visao; if (v === VISAO_CV && cvCompleta() === (v === "completa")) return;
    VISAO_CV = v; ls.set(CH_VISAO, v); const y = scrollY; abaCompra(el); scrollTo(0, y); const nb = el.querySelector(`[data-visao="${v}"]`); if (nb) nb.focus({ preventScroll: true }); });

  const $1 = s => el.querySelector(s), tabC = $1("#nen-curva"), tbC = tabC.tBodies[0], tbQ = comp ? tabC.tBodies[2] : $1("#nen-cott").tBodies[0];
  const pressionar = (sel, fn) => el.querySelectorAll(sel).forEach(b => b.setAttribute("aria-pressed", String(fn(b))));
  // ---- pintores: cada um troca só o que é dele ----
  const pintarCurva = () => { tbC.innerHTML = comp ? curvaLinhasX(avaliar()) : curvaLinhas(avaliar()); };
  const placeholders = () => { const info = avaliar().r.info; tbC.querySelectorAll("input[data-ck]").forEach(i => { if (i.disabled) return; const k = i.dataset.ck, f = info[k], dig = ST.ent[k] != null;
    i.placeholder = f && f.v != null && !f.digitado ? n(f.v, 0) : ""; i.classList.toggle("dig", dig); if (document.activeElement !== i) i.value = dig ? fmtEnt(ST.ent[k]) : ""; }); };
  const avisos = () => { const a = avaliar().r.avisos; $1("#nen-avisos").innerHTML = a.length ? `<ul class="avisos-curva">${[...new Set(a.map(textoAviso))].slice(0, 6).map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""; };
  const pressCsub = () => pressionar("[data-nv=csub]", b => b.dataset.v === (UI_CV.ambos ? "ambos" : subDe(WID_COT)));
  const pintarCot = () => { const sub = UI_CV.ambos ? "NE e N" : subDe(WID_COT);
    $1("[data-cot-th]").textContent = comp ? `Cotação · ${sub}` : `${sub} · ${UI_CV.modo === "pld" ? "PLD" : "desc."}`;
    $1("[data-cot-d]").textContent = comp ? `compra em cima, venda embaixo${UI_CV.justo ? ", justo em cinza" : ""} · ${UI_CV.modo === "pld" ? "PLD implícito (SE + descolamento)" : "descolamento"}${UI_CV.ref === "ano" ? " · contribuição para o ano" : ""}`
      : "R$/MWh · compra em cima, venda embaixo";   // texto fixo: o submercado e a medida ficam no canto da grade (não muda a altura do cabeçalho)
    tbQ.innerHTML = comp ? cotLinhasX(avaliar()) : cotLinhas(avaliar()); };
  const pintarConf = () => { const d = $1("details[data-rec=conf]"); if (d.open) d.querySelector("[data-conf]").innerHTML = confHtml(avaliar()); else d.dataset.sujo = "1"; };
  const pintarRes = () => { $1("[data-rcv]").innerHTML = htmlResumoCV(avaliar()); };
  const pintarBt = () => { const d = $1("details[data-rec=bt]"); if (d.open) d.querySelector("[data-btc]").innerHTML = htmlBacktest(); else d.dataset.sujo = "1"; };
  const pintarGraf = () => {
    const x = avaliar(), sub = subDe(WID_COT), pld = UI_CV.modo === "pld", gs = $1("#g-se"), gd = $1("#g-desc");
    $1("[data-mes-tit]").textContent = comp ? `Mês a mês · ${pld ? "PLD implícito" : "descolamento"} justo do ${sub} e a faixa dos anos climáticos` : `Mês a mês · curva do SE e ${pld ? "PLD implícito" : "descolamento"} do ${sub}`;
    const dm = $1("details[data-rec=mes]"); if (!dm.open) { dm.dataset.sujo = "1"; return; }
    if (x.vazio) { (gs || gd).innerHTML = `<p class="g-vazio fraco">${esc(motivoVazio())}</p>`; if (gs) gd.innerHTML = ""; return; }
    const MS = C.M.map(m => m.mes).filter(p => x.RES[p]), ad = p => (pld ? x.RES[p].se : 0);
    if (gs) Q.grafico(gs, { xs: MS, rotX: rotM, h: 96, eixo: "nen-meses", titulo: "Curva do SE", series: [{ nome: "SE resolvido", cor: "var(--ink)", v: MS.map(p => x.RES[p].se) }, { nome: "Piso", cor: "var(--ink-3)", v: MS.map(p => C.M[C.IDX[p]].piso), tracejado: true }], casas: 1, fmtY: v => n(v, 0) });
    Q.grafico(gd, { xs: MS, rotX: rotM, h: comp ? 104 : 150, eixo: "nen-meses", titulo: `${pld ? "PLD implícito" : "Descolamento"} do ${sub} por mês`,
      series: [{ nome: "Faixa dos anos", cor: "var(--s1)", tipo: "faixa", lo: MS.map(p => x.RES[p][sub + "min"] + ad(p)), hi: MS.map(p => x.RES[p][sub + "max"] + ad(p)) }, { nome: `${sub} justo`, cor: "var(--s1)", v: MS.map(p => x.RES[p][sub] + ad(p)) }], casas: 1, fmtY: v => n(v, 0),
      clique: p => { const it = itemProduto({ rot: rotM(p), meses: [p], k: "M" + p }, sub, pld); Q.item(it); Q.abrirPainel(it.id); } });
  };
  const resultado = () => { avisos(); pintarCot(); pintarConf(); pintarRes(); pintarGraf(); };
  const depois = () => { placeholders(); resultado(); };
  // recolhidos: o conteúdo é montado ao abrir (e refeito só se algo mudou enquanto fechado)
  el.querySelectorAll("details[data-rec]").forEach(d => d.addEventListener("toggle", () => { ABERTO[d.dataset.rec] = d.open; if (!d.open || (d.dataset.ok && !d.dataset.sujo)) return;
    d.dataset.ok = "1"; delete d.dataset.sujo; ({ conf: pintarConf, mes: pintarGraf, bt: pintarBt })[d.dataset.rec](); }));
  // ---- curva ----
  tabC.addEventListener("change", e => { const i = e.target.closest("input[data-ck]"); if (i) { gravarCampo(i); depois(); } });
  tabC.addEventListener("keydown", e => teclaCurva(e, tabC, depois));
  tabC.addEventListener("paste", e => { const i = e.target.closest("input[data-ck]"); if (!i) return; const t = (e.clipboardData || window.clipboardData).getData("text"); if (!/[\t\n]/.test(t)) return;
    e.preventDefault(); colarCurva(i, t, comp); depois(); });
  tabC.addEventListener("click", e => { const b = e.target.closest("[data-cvabrir]"); if (!b) return; const y = +b.dataset.cvabrir; if (ABERTOS_CV.has(y)) ABERTOS_CV.delete(y); else ABERTOS_CV.add(y);
    pintarCurva(); pintarCot(); const nb = tbC.querySelector(`[data-cvabrir="${y}"]`); if (nb) nb.focus({ preventScroll: true }); });
  el.querySelectorAll("[data-saz]").forEach(b => b.onclick = () => { ST.saz = b.dataset.saz; mudou(); pressionar("[data-saz]", z => z === b); depois(); });
  const todos = $1("#nen-todos");
  const aplicar = () => { const v = num1(todos.value); if (v == null) { todos.focus(); return; } preencherTodos(v); todos.value = ""; depois(); };
  $1("#nen-aplicar").onclick = aplicar;
  todos.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); aplicar(); } else if (e.key === "Escape") todos.value = ""; });
  $1("#nen-limpar").onclick = () => { ST.ent = {}; mudou(); depois(); Q.aviso("Curva do SE", "limpa: a grade está pronta para digitar"); };
  // ---- política (popover) e "Leia antes de usar" ----
  const pops = [...el.querySelectorAll("[data-popc]")], botoesPop = [...el.querySelectorAll("[data-pop]")];
  const fecharPops = () => { pops.forEach(p => { p.hidden = true; p.classList.remove("vis"); }); botoesPop.forEach(b => b.setAttribute("aria-expanded", "false")); };
  botoesPop.forEach(b => b.addEventListener("click", () => { const p = el.querySelector(`[data-popc="${b.dataset.pop}"]`), abrir = p.hidden; fecharPops(); if (!abrir) return;
    p.hidden = false; p.style.left = Math.max(0, Math.min(b.offsetLeft, b.parentElement.clientWidth - p.offsetWidth)) + "px"; requestAnimationFrame(() => p.classList.add("vis")); b.setAttribute("aria-expanded", "true");
    const f = p.querySelector("input"); if (f) f.focus({ preventScroll: true }); }));
  const foraPop = e => { if (!el.isConnected) { document.removeEventListener("pointerdown", foraPop, true); document.removeEventListener("keydown", escPop, true); return; } if (!e.target.closest(".pol-linha")) fecharPops(); };
  const escPop = e => { if (!el.isConnected) return; if (e.key === "Escape" && pops.some(p => !p.hidden)) { e.stopPropagation(); e.preventDefault(); const b = botoesPop.find(x => x.getAttribute("aria-expanded") === "true"); fecharPops(); if (b) b.focus(); } };
  document.addEventListener("pointerdown", foraPop, true); document.addEventListener("keydown", escPop, true);
  const pol = el.querySelector("[data-popc=pol]");
  const aposPol = () => { mudou(); el.querySelector("[data-pol-txt]").textContent = polTxt(); pol.querySelector("[data-pol-nome]").textContent = nomePol(); pol.querySelector("[data-pol-msg]").textContent = polMsg();
    pol.querySelector("[data-pol-anc]").checked = POL.ancora; pol.querySelector("[data-pol-cons]").disabled = mesmosPar() && POL.ancora;
    pol.querySelectorAll("[data-pol]").forEach(i => { if (document.activeElement !== i) { const [l, k] = i.dataset.pol.split("."); i.value = n(POL[l][k], 2); } });
    pintarCot(); pintarConf(); pintarRes(); pintarBt(); };
  pol.querySelector("[data-pol-anc]").onchange = e => { POL.ancora = e.target.checked; aposPol(); };
  pol.querySelector("[data-pol-cons]").onclick = () => { POL = copia(CONSERVADOR); aposPol(); };
  pol.querySelectorAll("[data-pol]").forEach(i => i.addEventListener("change", () => { const [lado, k] = i.dataset.pol.split("."), v = parseNum(i.value);
    if (v == null) { i.value = n(POL[lado][k], 2); return; } POL[lado][k] = k === "lam" ? Math.max(0, Math.min(1, v)) : Math.max(0.01, Math.min(0.5, v)); i.value = n(POL[lado][k], 2); aposPol(); }));
  // ---- cotação, gráfico, resumo e backtest ----
  const cot = $1("#nen-cot");
  cot.addEventListener("click", e => { const bs = e.target.closest("[data-nv=csub]");
    if (bs) { const v = bs.dataset.v; UI_CV.ambos = v === "ambos";
      if (!UI_CV.ambos && v !== subDe(WID_COT)) { Q.selecionar(WID_COT, { sub: v }); return; }   // o vínculo repinta (e o gráfico segue)
      pressCsub(); pintarCot(); pintarConf(); return; }
    const b = e.target.closest("[data-nv=cmodo]"); if (!b) return; UI_CV.modo = b.dataset.v; pressionar("[data-nv=cmodo]", z => z.dataset.v === UI_CV.modo); pintarCot(); pintarConf(); pintarGraf(); });
  cot.addEventListener("change", e => { const c = e.target.closest("[data-ck2]"); if (!c) return; if (c.dataset.ck2 === "ref") UI_CV.ref = c.checked ? "ano" : "sozinho"; else UI_CV.justo = c.checked; pintarCot(); pintarConf(); pintarRes(); });
  Q.ouvirVinculo(WID_COT, cot, () => { const s = subDe(WID_COT); pressionar(`[data-sel="${WID_COT}"]`, b => b.dataset.v === s); pressCsub(); pintarCot(); pintarConf(); pintarGraf(); }, null);
  const rcv = $1("#nen-rcv");
  rcv.addEventListener("click", e => { const b = e.target.closest("[data-nv=rprod]"); if (b) { UI_CV.rprod = b.dataset.v; pressionar("[data-nv=rprod]", z => z.dataset.v === UI_CV.rprod); pintarRes(); return; } if (e.target.closest("[data-copiar=cv]")) copiarResumoCV(); });
  $1("details[data-rec=bt]").addEventListener("click", e => { const b = e.target.closest("[data-bt]"); if (!b) return; UI_BT[b.dataset.bt] = b.dataset.v; pressionar(`[data-bt="${b.dataset.bt}"]`, z => z.dataset.v === UI_BT[b.dataset.bt]); pintarBt(); });
  // primeira pintura (os recolhidos abertos montam o conteúdo agora)
  avisos(); pintarCot(); pintarGraf();
  pintarRes();
  el.querySelectorAll("details[data-rec][open]").forEach(d => { d.dataset.ok = "1"; ({ conf: pintarConf, mes: pintarGraf, bt: pintarBt })[d.dataset.rec](); });
}

/* ---------------- aba Realizado e deck: realizado (index e compra_venda › det-hist), fundamentos do deck, hidráulica do NE ---------------- */
const WID_REAL = "nen:real";
const UI_R = { modo: "d", fund: "ano" };
function htmlRealizado() {
  const HP = D.historico_periodos.slice().sort((a, b) => a.ano - b.ano), sub = subDe(WID_REAL), pld = UI_R.modo === "pld", ds = c => c["d_" + sub];
  const vm = HP.flatMap(a => Object.values(a.M || {})).map(c => Math.abs(ds(c))).filter(v => v > 0).sort((a, b) => a - b), escala = vm.length ? vm[Math.floor(0.9 * (vm.length - 1))] : 1;
  const cel = (c, ano, cls = "") => { if (!c) return `<td class="num ${cls}">${Q.ausente("sem dado no período")}</td>`;
    const v = ds(c), ref = c.meses && c.meses.length === 1 && anoRefVenda(c.meses[0], sub) === +c.meses[0].slice(0, 4), m = c.marca && c.marca[sub];
    return `<td class="num ${cls}" style="background:color-mix(in oklch, var(--acc) ${Math.round(Math.min(1, Math.abs(v) / escala) * 34)}%, transparent)" ${Q.item(itemReal(c, ano, sub))}><b>${pld ? n(c.SE + v, 1) : dn(v)}</b><span class="marca-r">${ref ? "◆" : ""}${m || ""}</span><small>SE ${n(c.SE, 0)}</small></td>`; };
  const rotA = a => String(a.ano) + (a.parcial ? "*" : "");
  return `${cab(1, `${pld ? "PLD implícito" : "Descolamento"} realizado do ${sub}`, `${Q.seletor(WID_REAL, "sub", SUBS, sub, "Submercado do realizado")}${segL("rmodo", [["d", "Descolamento"], ["pld", "PLD implícito"]], UI_R.modo, "Medida")}<span class="fraco">R$/MWh, dados horários até ${dataBr(D.meta.dados_ate)}</span>`, Q.botaoGrupo(WID_REAL, null))}
    <div class="tab-rola livre"><table class="tab prev"><thead><tr><th>${sub}</th>${CAB.map(c => `<th class="num">${c}</th>`).join("")}</tr></thead>
      <tbody>${HP.map(a => `<tr><th scope="row">${rotA(a)}</th>${["A", "S1", "S2", "T1", "T2", "T3", "T4"].map(k => cel(a[k], a.ano)).join("")}</tr>`).join("")}</tbody></table></div>
    <div class="tab-rola livre"><table class="tab prev"><thead><tr><th>${sub}</th>${Q.u.MESC.map(m => `<th class="num">${m}</th>`).join("")}</tr></thead>
      <tbody>${HP.map(a => `<tr><th scope="row">${rotA(a)}</th>${Q.u.MESC.map((_, i) => cel((a.M || {})[`${a.ano}-${String(i + 1).padStart(2, "0")}`], a.ano)).join("")}</tr>`).join("")}</tbody></table></div>
    <p class="cartao-nota">Realizado desde 2021 (PLD da CCEE; física do DESSEM): períodos agregados em cima e meses embaixo, com o SE médio em cinza. Quanto mais forte o fundo, mais descolado (escala: percentil 90 dos meses). ▲ / ▼ = bem mais / menos descolado que a média do mesmo período nos anos disponíveis. ◆ = <b>ano de referência</b> da venda ancorada (o ano em que aquele mês do calendário consumiu a menor fração da folga SE − piso). Clique numa célula para o período contra a média histórica. * Ano parcial.</p>`;
}
const FUND9 = [["renov_NE", "Renovável do NE", "GW", 1], ["carga_NE", "Carga do NE", "GW", 1], ["carga_N", "Carga do N", "GW", 1], ["hidr_N", "Hidráulica do N", "GW", 1],
  ["sobra", "Sobra renovável do NE (renov. − carga)", "GW", 1], ["lim_NE", "Limite de exportação do NE", "GW", 1], ["folga", "Folga até o limite de exportação", "GW", 1],
  ["trava", "Horas travadas do NE (chance média)", "%", 100], ["k", "Intensidade k do NE (quando trava)", "", 1]];
const COLS_FUND = [["renov_NE", 1, "Renov. NE"], ["carga_NE", 1, "Carga NE"], ["carga_N", 1, "Carga N"], ["hidr_N", 1, "Hidr. N"], ["hidr_NE", 1, "Hidr. NE"], ["sobra", 1, "Sobra NE"], ["lim_NE", 1, "Lim. exp. NE"], ["folga", 1, "Folga lim."], ["trava", "%", "Trava NE"], ["k", 2, "k NE"]];
const fmtF = (v, c) => v == null || !isFinite(v) ? "—" : c === "%" ? pct(v) : c === 2 ? n(v, 2) : dn(v);
const refsRot = rs => { if (!rs || !rs.length) return ""; const idx = p => +p.slice(0, 4) * 12 + +p.slice(5, 7), cont = rs.every((p, i) => !i || idx(p) - idx(rs[i - 1]) === 1); return rs.length === 1 ? rot(rs[0]) : cont ? `${rot(rs[0])} a ${rot(rs[rs.length - 1])}` : rs.map(rot).join(", "); };
function itemFund(g) {
  return { id: `nen:fund:${UI_R.fund}:${g.rot}`, titulo: `Fundamentos do deck · ${g.rot}`, rota: "#nen/realizado",
    valor: `${fmtF(g.mod.folga, 1)} <span class="stat-un">GW de folga até o limite</span>`, quando: frHtml(),
    chaves: [{ r: "Sobra NE", v: fmtF(g.mod.sobra, 1), d: `real ${fmtF(g.rea.sobra, 1)}` }, { r: "Folga até o limite", v: fmtF(g.mod.folga, 1), d: `real ${fmtF(g.rea.folga, 1)}`, forte: true }, { r: "Horas travadas NE", v: fmtF(g.mod.trava, "%") }, { r: "k NE", v: fmtF(g.mod.k, 2) }],
    resumo: `<p>Insumos do deck ${rot(D.meta.deck)} que entram no modelo em ${esc(g.rot)} (média dos cenários), contra o último realizado dos mesmos meses do calendário${refsRot(g.refs) ? ` (${refsRot(g.refs)})` : ""}. Não dependem da curva do SE.</p>`,
    secoes: () => [{ titulo: "Modelo × realizado", tabela: { colunas: ["", "Modelo", "Realizado"], linhas: COLS_FUND.map(([f, c, t]) => [t, { h: fmtF(g.mod[f], c) }, { h: fmtF(g.rea[f], c), cls: "ref" }]) },
      nota: "Sobra NE = renovável − carga do NE; folga lim. = limite de exportação do NE − sobra: quanto menor, mais o NE trava. k = fração de (SE − piso) perdida nas horas em que trava. GW; trava em % das horas." }],
    origem: `<h4>De onde vem</h4><p><code>fund_periodos.json</code> do app (pronto do Python): projeção do deck NEWAVE ${rot(D.meta.deck)} (hidráulica do N = média dos cenários) e último realizado do DESSEM nos mesmos meses do calendário; para 2027 em diante a referência continua sendo o último ano realizado.</p>` };
}
function htmlFundamentos() {
  return `${cab(2, "Fundamentos do deck", `<span class="fraco">o que entra no modelo · não depende da curva do SE</span>`)}
    <p class="txt">Insumos que entram no modelo, por mês (média dos cenários): projeção do deck (linha) e último realizado do mesmo mês do calendário (pontos).</p>
    <div class="minis9" id="nen-minis">${FUND9.map(([f, t, u]) => `<div><div class="mini-t">${t}<span>${u || "fração"}</span></div><div data-mini="${f}"></div></div>`).join("")}</div>
    <div class="cartao-cab" style="margin-top:14px"><h2>Fundamentos por produto, GW (trava em % das horas)</h2><div class="ctl">${segL("fund", PRODS, UI_R.fund, "Produto")}<button type="button" class="btn mini" data-copiar="fund">Copiar tabela</button></div></div>
    <div class="tab-rola" id="nen-tfund">${tabFund()}</div>
    <p class="cartao-nota">Em negrito, o valor que entra no modelo (projeção do deck; hidráulica do N = média dos cenários). Embaixo, em cinza, o último realizado dos mesmos meses do calendário (para 2027 em diante a referência continua sendo o último ano realizado). Sobra NE = renovável − carga do NE; folga lim. = limite de exportação do NE − sobra: quanto menor, mais o NE trava. k = fração de (SE − piso) perdida nas horas em que trava. * Período parcial.</p>`;
}
function tabFund() {
  return `<table class="tab prev"><thead><tr><th>Período</th>${COLS_FUND.map(c => `<th class="num">${c[2]}</th>`).join("")}</tr></thead><tbody>${D.fund_periodos[UI_R.fund].map(g =>
    `<tr ${Q.item(itemFund(g))}><th scope="row">${esc(g.rot)}${g.parcial ? "*" : ""}${refsRot(g.refs) ? `<small class="fraco" style="display:block">real: ${refsRot(g.refs)}</small>` : ""}</th>${COLS_FUND.map(([f, c]) => `<td class="num"><b>${fmtF(g.mod[f], c)}</b><small>${fmtF(g.rea[f], c)}</small></td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
function minisFund(box) {
  const serie = D.fund_periodos.serie, ms = serie.map(x => x.mes);
  FUND9.forEach(([f, t, u, e]) => { const el = box.querySelector(`[data-mini="${f}"]`); if (!el) return;
    const mod = serie.map(x => x.mod[f] == null ? null : x.mod[f] * e), rea = f === "k" ? null : serie.map(x => x.rea && x.rea[f] != null ? x.rea[f] * e : null);
    Q.grafico(el, { xs: ms, rotX: p => p.slice(5) === "01" ? p.slice(0, 4) : "", rotDica: rotM, h: 120, ml: 36, larguraRot: 30, titulo: t, eixo: "nen-fund",
      series: [{ nome: "Modelo", cor: "var(--acc)", v: mod, larg: 1.8, fmt: v => n(v, u === "" ? 2 : 1) }, ...(rea ? [{ nome: "Realizado", cor: "var(--ink)", v: rea, opac: 0, pontos: true, fmt: v => n(v, u === "" ? 2 : 1) }] : [])],
      refs: f === "sobra" ? [{ v: 0 }] : [], fmtY: v => n(v, u === "" ? 1 : 0) }); });
}
function copiarFund() {
  const c = v => xl(v, 3), cabs = ["periodo", ...COLS_FUND.flatMap(([f]) => [f + "_modelo", f + "_realizado"])].join("\t");
  copiarTabela([cabs, ...D.fund_periodos[UI_R.fund].map(g => [g.rot, ...COLS_FUND.flatMap(([f]) => [c(g.mod[f]), c(g.rea[f])])].join("\t"))].join("\n"), `Fundamentos por ${PRODS.find(z => z[0] === UI_R.fund)[1].toLowerCase()}`);
}
// acompanhamento do nível da hidráulica do NE (metodologia.html › t-hne, hidr_ne.json, D039)
function htmlHidrNE() {
  const A = D.hidr_ne, R = A.resumo, L = A.linhas;
  return `<p class="txt">O modelo repete, em todos os cenários, a hidráulica do NE do mesmo mês no ano mais recente com dados. Aqui, o nível que ele usou contra o que aconteceu, mês a mês, usando como deck o do mês anterior. Gatilho para repetir os testes de hidráulica (itens 24 e 25): erro médio absoluto do nível acima de <b>${n(A.gatilho_pct, 0)}%</b> por <b>${n(A.janela, 0)}</b> meses seguidos (fixado antes de ver a série).</p>
    <ul class="lista-t"><li><span class="tag">Desde ${rot(L[0].mes)}</span><span>Erro médio absoluto do nível: <strong>${n(R.eam_pct, 1)}%</strong> em ${R.n} meses, com viés de ${sn(R.vies_pct, 1)}% (positivo = o modelo usou mais do que aconteceu).</span></li>
      <li><span class="tag">Últimos ${A.janela} meses</span><span>Erro médio absoluto <strong>${n(R.eam_ultimos_pct, 1)}%</strong>, viés ${sn(R.vies_ultimos_pct, 1)}%; ${R.mesmo_sinal_ultimos} dos ${A.janela} no mesmo sentido. ${R.acima_gatilho ? "<strong>Acima do gatilho:</strong> repetir os testes." : `Abaixo do gatilho de ${n(A.gatilho_pct, 0)}%.`}</span></li></ul>
    <div id="nen-ghne" style="margin-top:10px"></div>
    <div class="tab-rola"><table class="tab"><thead><tr><th>Mês-alvo</th><th>Deck</th><th class="num">Ano do perfil</th><th class="num">Usado (GW)</th><th class="num">Realizado (GW)</th><th class="num">Erro</th></tr></thead>
      <tbody>${[...L].reverse().map(r => `<tr><th scope="row">${rot(r.mes)}</th><td>${rot(r.deck)}</td><td class="num">${r.ano_usado}</td><td class="num">${n(r.usado, 2)}</td><td class="num">${n(r.real, 2)}</td><td class="num"><b>${sn(r.erro_pct, 1)}%</b></td></tr>`).join("")}</tbody></table></div>
    <p class="cartao-nota">Reconstrução com a versão vigente, não o registro do que foi publicado em cada rodada. Só meses com pelo menos 60% das horas do DESSEM. Erro = usado − realizado, em % do realizado.</p>`;
}
function abaRealizado(el) {
  el.innerHTML = `<div class="cartao" id="nen-real">${htmlRealizado()}</div><div class="cartao" id="nen-fund">${htmlFundamentos()}</div>
    ${recolhido("hne", 3, "Hidráulica do NE · nível usado × realizado", htmlHidrNE(), "acompanhamento do insumo (gatilho dos testes)")}`;
  const real = el.querySelector("#nen-real"), fund = el.querySelector("#nen-fund");
  const pintaR = () => { real.innerHTML = htmlRealizado(); };
  real.addEventListener("click", e => { const b = e.target.closest("[data-nv=rmodo]"); if (b) { UI_R.modo = b.dataset.v; pintaR(); } });
  Q.ouvirVinculo(WID_REAL, real, pintaR, null);
  minisFund(fund);
  fund.addEventListener("click", e => { const b = e.target.closest("[data-nv=fund]"); if (b) { UI_R.fund = b.dataset.v; fund.querySelector("#nen-tfund").innerHTML = tabFund(); fund.querySelectorAll("[data-nv=fund]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); return; }
    if (e.target.closest("[data-copiar=fund]")) copiarFund(); });
  const dh_ = el.querySelector("details[data-rec=hne]"), g = () => { const box = el.querySelector("#nen-ghne"); if (box && !box.dataset.ok && dh_.open) { box.dataset.ok = 1; const L = D.hidr_ne.linhas;
    Q.grafico(box, { xs: L.map(r => r.mes), rotX: rotM, h: 150, titulo: "Hidráulica do NE", series: [{ nome: "Usado", cor: "var(--acc)", v: L.map(r => r.usado) }, { nome: "Realizado", cor: "var(--ink)", v: L.map(r => r.real), pontos: true }], casas: 2, fmtY: v => n(v, 1) }); } };
  dh_.addEventListener("toggle", g); g();
  ligarRecolhidos(el);
}

/* ---------------- aba Física e desempenho: fundamentos.html (cap. 1 a 5 e a ponte) e metodologia.html › desempenho ---------------- */
const CORF = { NE: "var(--s3)", N: "var(--s2)", S: "var(--s1)" }, NOMEF = { NE: "NE", N: "N", S: "Sul" };
const UI_F = { mmed: "pct", mini: "2025", mval: false, dper: "semestre", dfp: null, dfd: "", dfora: false };
const SV = (el, vb, rotulo) => Q.S(el, "svg", { viewBox: vb, role: "img", "aria-label": rotulo });
function capSerie(box) {
  const F = D.fundamentos, S_ = F.serie, w = 1040, mg = { l: 48, r: 12 }, larg = (w - mg.l - mg.r) / S_.length, X = i => mg.l + (i + 0.5) * larg, bw = larg * 0.7, S = Q.S;
  const svg1 = SV(box, "0 0 1040 150", "PLD do SE por mês"); let h = 150;
  const e = eixo(0, Math.max(...S_.map(r => r.SE)), 3), Y = v => 8 + (h - 16) * (1 - (v - e.a) / (e.b - e.a));
  e.t.forEach(v => { S(svg1, "line", { x1: mg.l, x2: w - mg.r, y1: Y(v), y2: Y(v), class: "g-grade" }); S(svg1, "text", { x: mg.l - 6, y: Y(v) + 3, "text-anchor": "end" }, n(v, 0)); });
  S(svg1, "polyline", { points: S_.map((r, i) => `${X(i)},${Y(r.piso)}`).join(" "), fill: "none", stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
  S(svg1, "polyline", { points: S_.map((r, i) => `${X(i)},${Y(r.SE)}`).join(" "), fill: "none", stroke: "var(--ink)", "stroke-width": 2 });
  S(svg1, "text", { x: mg.l + 4, y: 18, class: "forte" }, "SE"); S(svg1, "text", { x: w - mg.r, y: Y(S_[S_.length - 1].piso) - 4, "text-anchor": "end" }, "piso");
  const svg2 = SV(box, "0 0 1040 476", "Descolamento do Sul, do NE e do N por mês"), h2 = 476, fh = (h2 - 44) / 3;
  [["S", "Sul − SE"], ["NE", "NE − SE"], ["N", "N − SE"]].forEach(([s_, rotulo], k) => {
    const y0 = k * fh, vals = S_.map(r => r[s_]), ee = eixo(Math.min(0, ...vals), Math.max(0, ...vals), 3), Yk = v => y0 + 26 + (fh - 34) * (1 - (v - ee.a) / (ee.b - ee.a));
    ee.t.forEach(v => { S(svg2, "line", { x1: mg.l, x2: w - mg.r, y1: Yk(v), y2: Yk(v), class: "g-grade" }); S(svg2, "text", { x: mg.l - 6, y: Yk(v) + 3, "text-anchor": "end" }, n(v, 0)); });
    S_.forEach((r, i) => { const a = Yk(0), c = Yk(r[s_]); S(svg2, "rect", { x: X(i) - bw / 2, y: Math.min(a, c), width: bw, height: Math.max(Math.abs(c - a), 0.5), fill: CORF[s_] }); });
    S(svg2, "line", { x1: mg.l, x2: w - mg.r, y1: Yk(0), y2: Yk(0), stroke: "var(--ink-3)" });
    S(svg2, "text", { x: mg.l, y: y0 + 14, style: `font-weight:600;fill:${CORF[s_]}` }, rotulo); });
  [[svg1, 0, 150], [svg2, 0, h2 - 40]].forEach(([g, y1, y2]) => S_.forEach((r, i) => { const m = +r.mes.slice(5, 7); if (!i || (m - 1) % 3) return;
    S(g, "line", { x1: mg.l + i * larg, x2: mg.l + i * larg, y1, y2, stroke: "var(--line)", "stroke-dasharray": m === 1 ? null : "2 3" }); }));
  const tri = {}; S_.forEach((r, i) => { const k = `${r.mes.slice(0, 4)}T${Math.ceil(+r.mes.slice(5, 7) / 3)}`; (tri[k] = tri[k] || []).push(i); });
  Object.entries(tri).forEach(([k, ii]) => S(svg2, "text", { x: (X(ii[0]) + X(ii[ii.length - 1])) / 2, y: h2 - 26, "text-anchor": "middle", style: "font-size:9px" }, k.slice(4)));
  S_.forEach((r, i) => { if (/-01$/.test(r.mes)) S(svg2, "text", { x: mg.l + i * larg + 1, y: h2 - 6 }, r.mes.slice(0, 4)); });
  [[svg1, 150], [svg2, h2]].forEach(([g, hh]) => S_.forEach((r, i) => { const a = S(g, "rect", { x: X(i) - larg / 2, y: 0, width: larg, height: hh, fill: "transparent" });
    Q.dica(a, `<b>${rot(r.mes)}</b> · SE ${n(r.SE, 1)} (piso ${n(r.piso, 2)})<br>Sul ${dn(r.S)} · NE ${dn(r.NE)} · N ${dn(r.N)}`); }));
}
function capMapa(box) {
  box.replaceChildren();
  const F = D.fundamentos, SUBM = ["S", "NE", "N"], dados = SUBM.map(s_ => F.mapa[`${s_}_${UI_F.mini}`][UI_F.mmed]), S = Q.S;
  const lim = Math.max(...dados.flatMap(M => M.flat().filter(v => v != null).map(v => Math.abs(v))));
  const mx = box.parentElement.querySelector("[data-mapa-max]"); if (mx) mx.textContent = UI_F.mmed === "pct" ? `${pct(lim)} das horas descoladas` : `${n(lim, 0)} R$/MWh, em módulo`;
  SUBM.forEach((s_, k) => { const M = dados[k], d = document.createElement("div");
    d.innerHTML = `<div class="mini-t" style="color:${CORF[s_]}">${NOMEF[s_]} · ${UI_F.mini} em diante</div>`;
    const w = 1040, h = 262, mg = { l: 34, r: 4, t: 4, b: 18 }, cw = (w - mg.l - mg.r) / 24, ch = (h - mg.t - mg.b) / 12, svg = SV(d, `0 0 ${w} ${h}`, `Mapa mês por hora, ${NOMEF[s_]}`);
    M.forEach((linha, i) => { S(svg, "text", { x: mg.l - 4, y: mg.t + (i + 0.5) * ch + 3, "text-anchor": "end" }, Q.u.MESC[i]);
      linha.forEach((v, hh) => { const f = v == null ? 0 : Math.max(0, Math.min(1, Math.abs(v) / lim));
        const r = S(svg, "rect", { x: mg.l + hh * cw + 0.5, y: mg.t + i * ch + 0.5, width: cw - 1, height: ch - 1, rx: 1, fill: `color-mix(in srgb, ${CORF[s_]} ${Math.round(f * 100)}%, var(--sunken))` });
        Q.dica(r, `<b>${NOMEF[s_]} · ${Q.u.MESC[i]}, ${hh}h</b> (${UI_F.mini} em diante)<br>${UI_F.mmed === "pct" ? `${pct(v)} das horas descolado` : `descolamento médio ${dn(v)} R$/MWh`}`);
        if (UI_F.mval && hh % 3 === 0 && v != null) { const t = UI_F.mmed === "pct" ? Math.round(v * 100) : Math.round(v);
          if (t !== 0) S(svg, "text", { x: mg.l + (hh + 0.5) * cw, y: mg.t + (i + 0.5) * ch + 4, "text-anchor": "middle", style: `fill:${f > 0.55 ? "var(--surface)" : "var(--ink)"}` }, String(t).replace("-", Q.u.MENOS)); } }); });
    for (let hh = 0; hh < 24; hh += 3) S(svg, "text", { x: mg.l + (hh + 0.5) * cw, y: h - 4, "text-anchor": "middle" }, `${hh}h`);
    box.appendChild(d); });
}
function htmlTravas() {
  const PRINC = ["REC_SE_NNE", "EXP_NE", "REC_N"];
  return `<table class="tab"><thead><tr><th>Ano e semestre</th><th class="num">Horas descoladas</th><th class="num">Tronco N/NE→SE</th><th class="num">Exportação do NE</th><th class="num">Recebimento do N</th><th class="num">Outras restrições</th></tr></thead><tbody>${D.fundamentos.travas.map(r => {
    const outras = Math.max(0, ...Object.entries(r).filter(([k]) => !PRINC.includes(k) && !["periodo", "horas descoladas", "nenhuma"].includes(k)).map(([, v]) => v)), [a, s] = r.periodo.split("-");
    return `<tr><th scope="row">${s === "1S" ? "1º" : "2º"} sem/${a.slice(2)}</th><td class="num">${n(r["horas descoladas"], 0)}</td>${PRINC.map(k => `<td class="num" style="background:color-mix(in oklch, var(--acc) ${Math.round(Math.min(r[k], 100) * 0.4)}%, transparent)">${n(r[k], 0)}%</td>`).join("")}<td class="num">${n(outras, 0)}%</td></tr>`; }).join("")}</tbody></table>`;
}
function capAuc(box) {
  const S = Q.S, svg = SV(box, "0 0 520 300", "AUC por variável"), w = 520, h = 300, mg = { l: 230, r: 40, t: 8, b: 22 };
  const L = [...D.fundamentos.auc.NE].sort((a, b) => Math.max(Math.abs(b["1S"]), Math.abs(b["2S"])) - Math.max(Math.abs(a["1S"]), Math.abs(a["2S"])));
  const bh = (h - mg.t - mg.b) / L.length, X = v => mg.l + (w - mg.l - mg.r) * (v - 0.5) / 0.5;
  [0.5, 0.75, 1].forEach(v => { S(svg, "line", { x1: X(v), x2: X(v), y1: mg.t, y2: h - mg.b, class: "g-grade" }); S(svg, "text", { x: X(v), y: h - 6, "text-anchor": "middle" }, n(v, 2)); });
  L.forEach((r, i) => { const y = mg.t + i * bh; S(svg, "text", { x: mg.l - 8, y: y + bh / 2 + 4, "text-anchor": "end", style: "fill:var(--ink-2);font-size:12px" }, r.var);
    [["1S", 0, "var(--ink-2)"], ["2S", 1, "var(--ink-4)"]].forEach(([s, k, cor]) => { const v = Math.abs(r[s]), dest = (s === "1S" && r.var === "Sobra N+NE") || (s === "2S" && r.var.startsWith("Margem"));
      const b = S(svg, "rect", { x: X(0.5), y: y + bh * (0.12 + k * 0.4), width: Math.max(X(v) - X(0.5), 1), height: bh * 0.34, rx: 2, fill: dest ? "var(--acc)" : cor });
      Q.dica(b, `<b>${esc(r.var)}</b> · ${s === "1S" ? "1º" : "2º"} semestre<br>AUC ${n(v, 2)}${r[s] < 0 ? " (relação inversa)" : ""}`); }); });
}
function capResp(box) {
  const S = Q.S, svg = SV(box, "0 0 520 300", "Curvas de resposta"), w = 520, h = 300, mg = { l: 40, r: 10, t: 10, b: 30 }, R = D.fundamentos.resposta, gap = 44, pw = (w - mg.l - mg.r - gap) / 2;
  ["1S", "2S"].forEach((reg, k) => { const P = R[reg].pontos, x0 = mg.l + k * (pw + gap), xs = P.map(p => p.x), lo = Math.min(...xs), hi = Math.max(...xs);
    const X = v => x0 + pw * (v - lo) / (hi - lo || 1), Y = v => mg.t + (h - mg.t - mg.b) * (1 - v);
    [0, 0.5, 1].forEach(v => { S(svg, "line", { x1: x0, x2: x0 + pw, y1: Y(v), y2: Y(v), class: "g-grade" }); if (!k) S(svg, "text", { x: x0 - 6, y: Y(v) + 3, "text-anchor": "end" }, pct(v)); });
    S(svg, "polyline", { points: P.map(p => `${X(p.x)},${Y(p.p)}`).join(" "), fill: "none", stroke: "var(--acc)", "stroke-width": 2 });
    P.forEach(p => { const c = S(svg, "circle", { cx: X(p.x), cy: Y(p.p), r: 4, fill: "var(--acc)" }); Q.dica(c, `<b>${esc(R[reg].var)}</b><br>${n(p.lo, 1)} a ${n(p.hi, 1)} GW · ${pct(p.p)} das horas com o NE descolado`); });
    S(svg, "text", { x: x0 + pw / 2, y: h - 4, "text-anchor": "middle", style: "fill:var(--ink-2);font-size:12px" }, `${reg === "1S" ? "1º sem: sobra N+NE" : "2º sem: margem de exportação"} (GW)`);
    [lo, hi].forEach(v => S(svg, "text", { x: X(v), y: h - 18, "text-anchor": "middle" }, n(v, 0))); });
}
const CORK = { 2021: "var(--ink-3)", 2022: "var(--s4)", 2025: "var(--s3)", 2026: "var(--acc)" };
function capK(box) {
  const S = Q.S, K = D.fundamentos.k, svg = SV(box, "0 0 1040 300", "k por sobra"), w = 1040, h = 300, mg = { l: 48, r: 16, t: 12, b: 30 };
  const xs = K.map(p => p.sobra), ex = eixo(Math.min(...xs), Math.max(...xs), 6), X = v => mg.l + (w - mg.l - mg.r) * (v - ex.a) / (ex.b - ex.a), Y = v => mg.t + (h - mg.t - mg.b) * (1 - v);
  [0, 0.25, 0.5, 0.75, 1].forEach(v => { S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Y(v), y2: Y(v), class: "g-grade" }); S(svg, "text", { x: mg.l - 6, y: Y(v) + 3, "text-anchor": "end" }, n(v, 2)); });
  ex.t.forEach(v => S(svg, "text", { x: X(v), y: h - 10, "text-anchor": "middle" }, `${n(v, 0)} GW`));
  K.forEach(p => { const c = S(svg, "circle", { cx: X(p.sobra), cy: Y(p.k), r: 4 + Math.min(p.horas / 120, 5), fill: CORK[p.mes.slice(0, 4)] || "var(--ink-2)", opacity: 0.85, stroke: "var(--surface)", "stroke-width": 1.5 });
    Q.dica(c, `<b>${rot(p.mes)}</b><br>k ${n(p.k, 2)} · sobra N+NE ${n(p.sobra, 1)} GW<br>${n(p.horas, 0)} horas travadas · folga média ${n(p.folga, 0)} R$/MWh`); });
}
/* desempenho do modelo (metodologia.html › desempenho; desempenho.json) */
const ABORD = [["modelo v2.2", "Modelo v2.2"], ["assumir zero", "Assumir zero"], ["climatologia", "Climatologia estatística"], ["repetir ano anterior", "Repetir o ano anterior"]];
const pega = (per, alvo, rec, ab) => D.desempenho.comparacao[per].find(r => r.alvo === alvo && r.recorte === rec && r.abordagem === ab) || {};
const rotPerD = p => p.includes("-T") ? `T${p.slice(-1)}/${p.slice(2, 4)}` : `${p.slice(-1)}º sem/${p.slice(2, 4)}`;
function htmlDesempenho() {
  const DS = D.desempenho, mT = pega("trimestre", "2026", "treinada", "modelo v2.2"), mS = pega("semestre", "2026", "treinada", "modelo v2.2");
  const alts = ABORD.slice(1).map(([k]) => pega("trimestre", "2026", "treinada", k).eam_NE).sort((a, b) => a - b), cl = pega("trimestre", "2026", "treinada", "climatologia"), zero = pega("trimestre", "2026", "treinada", "assumir zero");
  const L = ABORD.map(([k, r]) => ({ k, r, v: pega("trimestre", "2026", "treinada", k).eam_NE })).sort((a, b) => a.v - b.v), vmax = Math.max(...L.map(z => z.v));
  const T = DS.trimestres, anos = [...new Set(T.map(t => t.ano))].sort(), t1 = (a) => (T.find(t => t.ano === a && t.tri === 1) || {}).NE;
  const n25 = pega("trimestre", "2025", "treinada", "modelo v2.2").n, nTodos = pega("trimestre", "2026", "todos", "modelo v2.2").n;
  return `<p class="txt">Teste do passado: para cada deck antigo, o modelo é treinado só com o que existia naquela data e prevê os trimestres e semestres seguintes. O SE realizado entra como a curva da mesa, para isolar o erro do modelo do erro da curva do SE. O modelo é comparado, nos mesmos casos e com as mesmas informações, com três alternativas que não usam a física (as alternativas e o cálculo da climatologia estão na <a href="#nen/metodologia">Metodologia</a>).</p>
    <div class="resposta" style="margin-top:10px">
      <div class="resp-it principal" ${Q.item(itemDesemp("trimestre"))}><span class="resp-rot">Erro médio do NE por trimestre · 2026</span><span class="resp-val">R$ ${n(mT.eam_NE, 1)}</span><span class="resp-sub">${n((1 - mT.eam_NE / alts[0]) * 100, 0)}% menos que a alternativa de menor erro · ${mT.n} casos com treino</span></div>
      <div class="resp-it" ${Q.item(itemDesemp("trimestre"))}><span class="resp-rot">Dentro da faixa</span><span class="resp-val">${pct(mT.cobertura)}</span><span class="resp-sub">faixa média R$ ${n(mT.largura_NE, 1)}</span></div>
      <div class="resp-it" ${Q.item(itemDesemp("semestre"))}><span class="resp-rot">Erro médio do NE por semestre</span><span class="resp-val">R$ ${n(mS.eam_NE, 1)}</span><span class="resp-sub">${mS.n} semestres de 2026</span></div>
      <div class="resp-it" ${Q.item(itemDesemp("trimestre"))}><span class="resp-rot">CRPS do NE</span><span class="resp-val">${n(mT.crps_NE, 1)}</span><span class="resp-sub">climatologia ${n(cl.crps_NE, 1)} · menor é melhor</span></div></div>
    <h3 class="sub-h">Erro médio do NE por trimestre em 2026, R$/MWh (${mT.n} casos com treino; menor é melhor)</h3>
    <div class="barras-h">${L.map(z => `<div class="bh${z.k === "modelo v2.2" ? " forte" : ""}"><span>${z.r}</span><span class="trilho"><i style="width:${(z.v / vmax * 100).toFixed(1)}%"></i></span><b>${n(z.v, 1)}</b></div>`).join("")}</div>
    <ul class="lista-t" style="margin-top:12px">
      <li><span class="tag">Faixa</span><span>O realizado ficou dentro da faixa do modelo em <strong>${pct(mT.cobertura)}</strong> dos trimestres, com uma faixa média de R$ ${n(mT.largura_NE, 1)}. A climatologia estatística cobriu menos (${pct(cl.cobertura)}) mesmo com uma faixa ${n(cl.largura_NE / mT.largura_NE, 1)} vezes mais larga (R$ ${n(cl.largura_NE, 1)}). Cobertura sozinha engana; pesando acerto e largura juntos (CRPS, menor é melhor), o modelo fica em ${n(mT.crps_NE, 1)} contra ${n(cl.crps_NE, 1)}.</span></li>
      <li><span class="tag">Regime</span><span>O mesmo trimestre muda muito de um ano para outro (tabela abaixo): o T1 foi de 0 em 2023–24 (SE no piso) a ${dn(t1(2025))} em 2025 e ${dn(t1(2026))} em 2026. Nos trimestres de 2026 avaliados, o tamanho médio do descolamento foi R$ ${n(zero.eam_NE, 1)} (é o erro de quem prevê zero); o erro do modelo equivale a ${n(mT.eam_NE / zero.eam_NE * 100, 0)}% desse tamanho.</span></li>
      <li><span class="tag">Prever zero</span><span>Errou menos que as alternativas históricas (R$ ${n(zero.eam_NE, 1)}) porque elas exageraram: aplicaram a intensidade de 2025, ano de trava muito funda, ao SE alto de 2026. Não é um bom método (nunca prevê descolamento), é só a régua mínima.</span></li></ul>
    <div class="grade2" style="margin-top:12px"><div><h3 class="sub-h">Descolamento realizado do NE por trimestre</h3><div class="tab-rola livre"><table class="tab prev"><thead><tr><th>Trimestre</th>${anos.map(a => `<th class="num">${a}</th>`).join("")}</tr></thead><tbody>${[1, 2, 3, 4].map(q => `<tr><th scope="row">T${q}</th>${anos.map(a => { const t = T.find(x => x.ano === a && x.tri === q); return t ? `<td class="num"><b>${dn(t.NE)}</b><small>SE ${n(t.SE, 0)}</small></td>` : `<td class="num fraco">—</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="cartao-nota">R$/MWh, média por horas; em cinza, o SE médio do trimestre. Com o SE no piso (2022–2024 em boa parte do ano) não há como o NE descolar.</p></div>
      <div><h3 class="sub-h">Comparação com as alternativas</h3><div class="tab-rola livre"><table class="tab"><thead><tr><th>Abordagem</th><th class="num">NE 2026 tri</th><th class="num">NE 2026 sem</th><th class="num">N 2026 tri</th><th class="num">Dentro da faixa</th><th class="num">Largura</th><th class="num">NE 2025 tri*</th></tr></thead>
        <tbody>${ABORD.map(([k, r]) => { const t = pega("trimestre", "2026", "treinada", k), se = pega("semestre", "2026", "treinada", k), t25 = pega("trimestre", "2025", "treinada", k);
          return `<tr${k === "modelo v2.2" ? ' class="dest"' : ""}><th scope="row">${r}</th><td class="num">${n(t.eam_NE, 1)}</td><td class="num">${n(se.eam_NE, 1)}</td><td class="num">${n(t.eam_N, 1)}</td><td class="num">${t.cobertura != null ? pct(t.cobertura) : "sem faixa"}</td><td class="num">${t.largura_NE != null ? n(t.largura_NE, 1) : "—"}</td><td class="num">${n(t25.eam_NE, 1)}</td></tr>`; }).join("")}</tbody></table></div>
      <p class="cartao-nota">Erro médio em R$/MWh (média de |previsto − realizado|). Só casos em que o modelo tinha condição de prever (histórico do semestre na data do deck): ${mT.n} trimestres e ${mS.n} semestres de 2026; ${nTodos - mT.n} trimestres de 2026 previstos por decks sem esse histórico ficam fora. * 2025: ${n25} trimestres, só do 2º semestre. Todas as abordagens usam o mesmo SE realizado.</p></div></div>
    <h3 class="sub-h">Previsto × realizado nos trimestres de 2026 (NE)</h3>
    <div class="legenda"><span><i class="l" style="border-color:var(--ink)"></i>Realizado</span><span><i style="background:var(--acc);border-radius:50%"></i>Modelo v2.2 (barra = faixa)</span><span><i style="background:var(--s3)"></i>Climatologia estatística (barra = faixa)</span><span><i style="background:var(--s2);clip-path:polygon(50% 0,100% 100%,0 100%)"></i>Repetir o ano anterior</span><span><i class="t" style="border-color:var(--ink-3)"></i>Assumir zero</span></div>
    <div class="mult fig" id="nen-dmult"></div>
    <p class="cartao-nota">Cada grupo é a previsão de um deck para o trimestre, do mais antigo ao mais novo, só decks que já tinham histórico do semestre. Cada painel tem a sua escala.</p>
    <h3 class="sub-h">Previsto e realizado, caso a caso</h3><div id="nen-dcasos">${htmlCasosD()}</div>
    <div class="nota-b"><strong>Onde o modelo ainda erra</strong><ul class="lista-t"><li><span class="tag">1º sem/2025</span><span>Na data dos decks de 2024 e jan/25 o modelo ainda não tinha nenhum histórico de 1º semestre com descolamento (em 2024 o SE ficou no piso), e previa zero para um realizado de −103 (T1/25). Esses casos ficam fora da comparação: não havia dado para o método aprender. Os decks atuais já têm esse histórico.</span></li>
      <li><span class="tag">T2/2026</span><span>Previsto entre −32 e −37 contra −43 realizado: o NE travou nas horas de SE mais caro, que o perfil horário médio do SE não capta.</span></li>
      <li><span class="tag">Regime do k</span><span>Em anos que travam mais raso ou mais fundo que a média histórica (T1/26 raso, 1º sem/25 fundo), a intensidade erra. É a principal fonte de erro do 1º semestre.</span></li></ul></div>
    ${recolhido("dtab", null, "Tabelas detalhadas: viés, CRPS e acerto por trimestre", htmlDesempTabelas(), "todas as abordagens e alvos")}`;
}
function htmlDesempTabelas() {
  const DS = D.desempenho, nomeAb = k => (ABORD.find(a => a[0] === k) || [k, k])[1];
  return `<div class="tab-rola"><table class="tab"><thead><tr><th>Produto</th><th>Alvo</th><th>Abordagem</th><th class="num">Casos</th><th class="num">Erro médio NE</th><th class="num">Viés NE</th><th class="num">Erro médio N</th><th class="num">Dentro da faixa</th><th class="num">Largura média</th><th class="num">CRPS NE</th></tr></thead>
    <tbody>${["trimestre", "semestre"].flatMap(per => DS.comparacao[per].filter(r => r.recorte === "treinada").map(r => `<tr${r.abordagem === "modelo v2.2" ? ' class="dest"' : ""}><td>${per === "trimestre" ? "Trimestre" : "Semestre"}</td><td>${r.alvo}${r.alvo === "2025" ? " (2º sem)" : ""}</td><td>${nomeAb(r.abordagem)}</td><td class="num">${r.n}</td><td class="num">${n(r.eam_NE, 1)}</td><td class="num">${dn(r.vies_NE)}</td><td class="num">${n(r.eam_N, 1)}</td><td class="num">${r.cobertura != null ? pct(r.cobertura) : "—"}</td><td class="num">${r.largura_NE != null ? n(r.largura_NE, 1) : "—"}</td><td class="num">${r.crps_NE != null ? n(r.crps_NE, 1) : "—"}</td></tr>`)).join("")}</tbody></table></div>
    <p class="cartao-nota">Largura média: distância média entre o mínimo e o máximo da faixa, em R$/MWh. Cobertura só tem valor junto com a largura. CRPS: erro da distribuição prevista (justo e faixa juntos); só para quem tem faixa. Viés negativo = previu mais descolamento que o realizado. Decks do backtest: ${DS.decks.map(rot).join(", ")}.</p>
    <h3 class="sub-h">Acerto por trimestre fechado (NE)</h3><div class="tab-rola livre"><table class="tab"><thead><tr><th>Trimestre</th><th>Deck</th><th class="num">Realizado</th><th class="num">Previsto</th><th class="num">Faixa</th><th class="num">Erro</th></tr></thead>
    <tbody>${DS.periodos.map(p => `<tr><th scope="row">T${p.periodo.slice(-1)}/${p.periodo.slice(2, 4)}</th><td>${rot(p.deck)}</td><td class="num">${dn(p.real)}</td>${p.treinada ? `<td class="num">${dn(p.prev)}</td><td class="num">${dn(p.min)} a ${dn(p.max)}</td><td class="num">${dn(p.erro)}</td>` : `<td class="num fraco" colspan="3">sem treino</td>`}</tr>`).join("")}</tbody></table></div>
    <p class="cartao-nota">Previsão do deck mais recente antes do início do trimestre. “Sem treino” = o modelo ainda não tinha histórico daquele semestre e previa zero. A v1 (modelo estatístico anterior) não está na comparação: ela usa o SE dos cenários do NEWAVE, e não a curva informada, e foi testada em outros decks.</p>`;
}
function casosD() {
  const base = D.desempenho.casos[UI_F.dper];
  if (UI_F.dfp == null) UI_F.dfp = base.some(c => c.periodo === "2026-S1") && UI_F.dper === "semestre" ? "2026-S1" : "";
  return { base, L: base.filter(c => (!UI_F.dfp || c.periodo === UI_F.dfp) && (!UI_F.dfd || c.deck === UI_F.dfd) && (!UI_F.dfora || c.NE_real < c.NE_mod_min - 1 || c.NE_real > c.NE_mod_max + 1)).sort((a, b) => (a.periodo + a.deck).localeCompare(b.periodo + b.deck)) };
}
function htmlCasosD() {
  const { base, L } = casosD(), opt = (vals, at, f) => `<option value="">todos</option>${vals.map(v => `<option value="${v}"${v === at ? " selected" : ""}>${f(v)}</option>`).join("")}`;
  const fx = (c, s, a) => c[`${s}_${a}_min`] != null ? `<small>${dn(c[`${s}_${a}_min`])} a ${dn(c[`${s}_${a}_max`])}</small>` : "";
  return `<div class="filtros-l">${segL("dper", [["trimestre", "Trimestre"], ["semestre", "Semestre"]], UI_F.dper, "Produto")}
      <label>Período <select data-df="p">${opt([...new Set(base.map(c => c.periodo))].sort(), UI_F.dfp, rotPerD)}</select></label>
      <label>Deck <select data-df="d">${opt([...new Set(base.map(c => c.deck))].sort(), UI_F.dfd, rot)}</select></label>
      <label><input type="checkbox" data-df="f" ${UI_F.dfora ? "checked" : ""}> só onde o realizado ficou fora da faixa do modelo</label><span class="fraco">${L.length} de ${base.length} casos</span></div>
    <div class="tab-rola"><table class="tab prev"><thead><tr><th>Deck</th><th>Período</th><th class="num">SE</th><th class="num g">NE real</th><th class="num">NE modelo</th><th class="num">NE clim. estatística</th><th class="num">NE repetir</th><th class="num g">N real</th><th class="num">N modelo</th><th class="num">N clim. estatística</th><th class="num">N repetir</th></tr></thead>
    <tbody>${L.map(c => `<tr ${Q.item(itemCasoD(c))}><td>${rot(c.deck)}</td><td>${rotPerD(c.periodo)}</td><td class="num">${n(c.SE, 1)}</td>${["NE", "N"].map(s => `<td class="num g"><b>${dn(c[s + "_real"])}</b></td><td class="num"><b>${dn(c[s + "_mod"])}</b>${fx(c, s, "mod")}</td><td class="num">${dn(c[s + "_clim"])}${fx(c, s, "clim")}</td><td class="num">${dn(c[s + "_repetir"])}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="11" class="fraco">Nenhum caso com esses filtros.</td></tr>`}</tbody></table></div>
    <p class="cartao-nota">R$/MWh. Modelo e climatologia estatística: justo em negrito e, embaixo, a faixa. Assumir zero prevê 0,0 em todos os casos. Só casos em que o modelo já tinha histórico do semestre na data do deck. Clique numa linha para o caso no inspetor.</p>`;
}
function itemCasoD(c) {
  const dentro = s => c[s + "_mod_min"] != null && c[s + "_real"] >= c[s + "_mod_min"] - 1 && c[s + "_real"] <= c[s + "_mod_max"] + 1;
  return { id: `nen:caso:${c.deck}:${c.periodo}`, titulo: `Backtest do modelo · deck ${rot(c.deck)} · ${rotPerD(c.periodo)}`, rota: "#nen/fisica",
    valor: `${dn(c.NE_mod)} <span class="stat-un">previsto NE · realizado ${dn(c.NE_real)}</span>`,
    chaves: [{ r: "NE realizado", v: dn(c.NE_real), forte: true }, { r: "NE modelo", v: dn(c.NE_mod), d: `${dn(c.NE_mod_min)} a ${dn(c.NE_mod_max)}` }, { r: "Erro NE", v: sn(c.NE_mod - c.NE_real, 1), d: dentro("NE") ? "dentro da faixa" : "fora da faixa" }, { r: "N realizado · modelo", v: `${dn(c.N_real)} · ${dn(c.N_mod)}` }, { r: "SE realizado", v: n(c.SE, 1) }],
    resumo: `<p>Deck de ${rot(c.deck)} prevendo ${rotPerD(c.periodo)} com o SE realizado (${n(c.SE, 1)}) como curva: o modelo previu ${dn(c.NE_mod)} no NE (faixa ${dn(c.NE_mod_min)} a ${dn(c.NE_mod_max)}) e ocorreu ${dn(c.NE_real)}${dentro("NE") ? ", dentro da faixa" : ", fora da faixa"}.</p>`,
    secoes: () => [{ titulo: "Abordagens no mesmo caso", tabela: { colunas: ["Abordagem", "NE", "N"], casas: 1, linhas: [["Realizado", c.NE_real, c.N_real], ["Modelo v2.2", c.NE_mod, c.N_mod], ["Climatologia estatística", c.NE_clim, c.N_clim], ["Repetir o ano anterior", c.NE_repetir, c.N_repetir], ["Assumir zero", 0, 0]] } }],
    origem: `<h4>De onde vem</h4><p><code>desempenho.json</code> do app (casos.${UI_F.dper}): backtest da v2.2, treino só com dados até D−2 do deck, SE realizado como insumo.</p>` };
}
function itemDesemp(per) {
  const lin = ABORD.map(([k, r]) => { const t = pega(per, "2026", "treinada", k); return [r, t.n, t.eam_NE, t.vies_NE, t.eam_N, t.cobertura != null ? { h: pct(t.cobertura) } : null, t.largura_NE, t.crps_NE]; });
  const m = pega(per, "2026", "treinada", "modelo v2.2");
  return { id: `nen:desemp:${per}`, titulo: `Desempenho do modelo · ${per === "trimestre" ? "trimestres" : "semestres"} de 2026`, rota: "#nen/fisica",
    valor: `R$ ${n(m.eam_NE, 1)} <span class="stat-un">erro médio do NE</span>`,
    chaves: [{ r: "Erro médio NE", v: n(m.eam_NE, 1), forte: true }, { r: "Viés NE", v: sn(m.vies_NE, 1) }, { r: "Erro médio N", v: n(m.eam_N, 1) }, { r: "Dentro da faixa", v: pct(m.cobertura) }, { r: "CRPS NE", v: n(m.crps_NE, 1) }],
    resumo: `<p>${m.n} casos (deck × ${per}) de 2026 em que o modelo já tinha histórico do semestre, contra as três alternativas sem física.</p>`,
    secoes: () => [{ titulo: "Abordagens", tabela: { colunas: ["Abordagem", "Casos", "Erro NE", "Viés NE", "Erro N", "Na faixa", "Largura", "CRPS"], casas: 1, casasCol: [null, 0], linhas: lin } }],
    origem: `<h4>De onde vem</h4><p><code>desempenho.json</code> do app (comparacao.${per}, recorte “treinada”, alvo 2026).</p>` };
}
function painelMult(box) {
  const S = Q.S, casos = D.desempenho.casos.trimestre.filter(c => c.periodo.startsWith("2026")), per = [...new Set(casos.map(c => c.periodo))].sort();
  box.replaceChildren();
  per.forEach(p => { const cs = casos.filter(c => c.periodo === p).sort((a, b) => a.deck.localeCompare(b.deck));
    const vals = cs.flatMap(c => [c.NE_real, c.NE_mod, c.NE_mod_min, c.NE_mod_max, c.NE_clim, c.NE_clim_min, c.NE_clim_max, c.NE_repetir].filter(v => v != null)); vals.push(0);
    const e = eixo(Math.min(...vals), 0, 5), d = document.createElement("div"); d.className = "pmini"; d.innerHTML = `<h4>${rotPerD(p)}<span>realizado ${dn(cs[0].NE_real)}</span></h4>`;
    const w = 320, h = 240, mg = { l: 38, r: 8, t: 10, b: 22 }, svg = SV(d, `0 0 ${w} ${h}`, `Previsto e realizado, ${rotPerD(p)}`);
    const larg = (w - mg.l - mg.r) / cs.length, X = i => mg.l + (i + 0.5) * larg, Y = v => mg.t + (h - mg.t - mg.b) * (1 - (v - e.a) / (e.b - e.a));
    e.t.forEach(t => { S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Y(t), y2: Y(t), class: "g-grade" }); S(svg, "text", { x: mg.l - 4, y: Y(t) + 3, "text-anchor": "end" }, n(t, 0)); });
    S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Y(0), y2: Y(0), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
    S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Y(cs[0].NE_real), y2: Y(cs[0].NE_real), stroke: "var(--ink)", "stroke-width": 1.8 });
    cs.forEach((c, i) => { const x = X(i), dx = Math.min(10, larg / 4);
      S(svg, "line", { x1: x, x2: x, y1: Y(c.NE_mod_min), y2: Y(c.NE_mod_max), stroke: "var(--acc)", "stroke-width": 3, opacity: 0.35 }); S(svg, "circle", { cx: x, cy: Y(c.NE_mod), r: 4.5, fill: "var(--acc)" });
      if (c.NE_clim_min != null) S(svg, "line", { x1: x - dx, x2: x - dx, y1: Y(c.NE_clim_min), y2: Y(c.NE_clim_max), stroke: "var(--s3)", "stroke-width": 3, opacity: 0.35 });
      S(svg, "rect", { x: x - dx - 4, y: Y(c.NE_clim) - 4, width: 8, height: 8, fill: "var(--s3)" });
      const yr = Y(c.NE_repetir); S(svg, "polygon", { points: `${x + dx},${yr - 5} ${x + dx + 5},${yr + 4} ${x + dx - 5},${yr + 4}`, fill: "var(--s2)" });
      if (cs.length <= 6 || i % 2 === 0) S(svg, "text", { x, y: h - 6, "text-anchor": "middle" }, rot(c.deck));
      const a = S(svg, "rect", { x: x - larg / 2, y: mg.t, width: larg, height: h - mg.t - mg.b, fill: "transparent" });
      Q.dica(a, `<b>Deck ${rot(c.deck)}</b> · ${rotPerD(p)}<br>realizado ${dn(c.NE_real)}<br>modelo ${dn(c.NE_mod)} (faixa ${dn(c.NE_mod_min)} a ${dn(c.NE_mod_max)})<br>climatologia estatística ${dn(c.NE_clim)}${c.NE_clim_min != null ? ` (faixa ${dn(c.NE_clim_min)} a ${dn(c.NE_clim_max)})` : ""}<br>repetir o ano anterior ${dn(c.NE_repetir)} · assumir zero 0,0`); });
    box.appendChild(d); });
}
function abaFisica(el) {
  el.innerHTML = `<p class="txt" style="margin:0 0 12px">Antes do modelo, os dados: quando o preço do Nordeste e do Norte se separa do Sudeste, em que horas, qual linha de transmissão trava e o que explica cada caso. Cada capítulo sustenta uma escolha do modelo de precificação. Dados realizados de jan/21 a ${rot(D.fundamentos.serie[D.fundamentos.serie.length - 1].mes)} (CCEE: PLD horário e DESSEM). Nada aqui depende da curva do SE.</p>
    <div class="cartao">${cab(1, "É episódico e depende do nível do SE")}
      <div class="legenda"><span><i class="l" style="border-color:var(--ink)"></i>PLD médio do SE</span><span><i class="t" style="border-color:var(--ink-3)"></i>piso</span>${["S", "NE", "N"].map(s => `<span><i style="background:${CORF[s]}"></i>${NOMEF[s]} − SE</span>`).join("")}</div>
      <div class="rola-svg" id="f1"></div>
      <p class="cartao-nota">Em cima, o PLD médio mensal do SE e o piso (tracejado). Embaixo, o descolamento de cada submercado (PLD do submercado − PLD do SE), cada faixa com a sua escala e o mesmo eixo de tempo. Linhas verticais: início de cada trimestre (T1 a T4) e, contínua, de cada ano. O Sul descola para cima; o NE e o N, para baixo. Fonte: CCEE.</p>
      <p class="conclusao">Entre 2022 e meados de 2024 o SE ficou no piso e não houve descolamento: <strong>o NE só pode ficar abaixo do SE quando o SE está acima do piso</strong>. Por isso o modelo recebe a curva do SE da mesa e calcula o descolamento sobre a distância entre o SE e o piso.</p></div>
    <div class="cartao" id="f2c">${cab(2, `Tem estação e tem hora · em que mês e hora cada submercado descola`, `${segL("mmed", [["pct", "% das horas"], ["rs", "R$/MWh médio"]], UI_F.mmed, "Medida")}${segL("mini", [["2021", "2021 em diante"], ["2024", "2024 em diante"], ["2025", "2025 em diante"]], UI_F.mini, "Período")}${chaveL("mval", "Números", UI_F.mval)}`)}
      <div class="rola-svg" id="f2"></div><div class="mapa-leg"><span>0</span><span class="grad"></span><span data-mapa-max></span></div>
      <p class="cartao-nota">Cada célula é um mês do calendário e uma hora do dia. “% das horas”: fração das horas com o submercado descolado (mais de R$ 1/MWh abaixo do SE). “R$/MWh médio”: descolamento médio naquela hora, juntando frequência e intensidade (o Sul descola para cima). Mesma escala de cor nos três; com “Números”, valores a cada 3 horas (sem os zeros) e o valor de cada célula na dica. Fonte: CCEE (PLD horário).</p>
      <p class="conclusao">No período úmido (fev a mai) o NE e o N descolam quase o dia todo, mais forte à noite e de madrugada; no 2º semestre, só o NE, e nas horas de vento (madrugada e noite). Ao meio-dia quase nunca: o SE fica barato com a solar. <strong>Por isso o modelo é horário e separa os dois semestres.</strong></p></div>
    <div class="cartao">${cab(3, "Dois gargalos, um em cada semestre")}
      <p class="txt">Quando o NE está descolado, que restrição de intercâmbio está no limite (% das horas descoladas):</p><div class="tab-rola livre">${htmlTravas()}</div>
      <p class="cartao-nota">Restrições do DESSEM (<code>PDO_RESTOPER</code>) com multiplicador acima de R$ 1/MWh. Uma hora pode ter mais de uma restrição no limite. Anos e semestres sem descolamento não aparecem (2023 e 1º semestre de 2024, com o SE no piso).</p>
      <p class="conclusao">No <strong>1º semestre</strong> sobra energia no Norte e no Nordeste juntos e trava o <strong>tronco N/NE→SE</strong>: os dois descolam juntos (100% das horas em 2025 e 2026). No <strong>2º semestre</strong> é o Nordeste sozinho que bate no <strong>limite de exportação</strong>. Dois mecanismos, por isso dois regimes no modelo.</p></div>
    <div class="cartao">${cab(4, "O que explica: sobra no 1º semestre, margem de exportação no 2º")}
      <div class="grade2"><div><h3 class="sub-h">Poder de cada variável para separar as horas descoladas do NE</h3><div class="fig" id="f4a"></div><p class="cartao-nota">AUC: 0,5 = não separa nada; 1 = separa perfeitamente. Horas desde 2024. Barras escuras = 1º semestre; claras = 2º semestre; em azul, a variável que o modelo usa.</p></div>
        <div><h3 class="sub-h">Chance de o NE estar descolado, por faixa da variável</h3><div class="fig" id="f4b"></div><p class="cartao-nota">Cada ponto é um décimo das horas, ordenadas pela variável. 1º semestre: sobra N+NE (renovável + hidráulica + térmica − carga, GW). 2º semestre: margem até o limite de exportação (renovável − carga − limite do NE, GW; perto de zero = no limite).</p></div></div>
      <p class="conclusao">Uma variável quase sozinha separa as horas descoladas em cada semestre: a <strong>sobra do N+NE</strong> no 1º (AUC ${n(Math.abs((D.fundamentos.auc.NE.find(r => r.var === "Sobra N+NE") || {})["1S"]), 2)}) e a <strong>margem até o limite de exportação do NE</strong> no 2º (${n(Math.abs((D.fundamentos.auc.NE.find(r => r.var.startsWith("Margem")) || {})["2S"]), 2)}). Abaixo de um patamar a chance é praticamente zero; acima, sobe rápido. <strong>São exatamente as duas variáveis que o modelo usa para estimar a chance de travar.</strong></p></div>
    <div class="cartao">${cab(5, "Quanto descola quando trava: raso ou fundo")}
      <div class="legenda">${[...new Set(D.fundamentos.k.map(p => p.mes.slice(0, 4)))].sort().map(a => `<span><i style="background:${CORK[a] || "var(--ink-2)"};border-radius:50%"></i>${a}</span>`).join("")}</div>
      <div class="rola-svg" id="f5"></div>
      <p class="cartao-nota">Intensidade (k) × sobra do N+NE, meses do 1º semestre com o NE travado. k = fração da distância entre o SE e o piso que o NE perde nas horas travadas (1 = NE no piso). Sobra sem térmica (renovável + hidráulica − carga do N e do NE). Meses com pelo menos 20 horas travadas, desde 2021; tamanho = horas travadas.</p>
      <p class="conclusao">Com pouca sobra (5 a 6 GW, início de 2026) a trava é rasa e o NE cai uma fração pequena; com sobra grande (12 GW, 2025) o NE vai ao piso. <strong>A intensidade muda de um ano para o outro</strong>: é a parte mais difícil de prever e a principal fonte de erro do modelo no 1º semestre.</p></div>
    <div class="cartao">${cab(6, "Do diagnóstico ao modelo")}<div class="fluxo4">
      <div><span class="n">Capítulo 1</span><b>SE da mesa</b>O descolamento é calculado sobre a distância entre o SE informado e o piso.</div>
      <div><span class="n">Capítulos 2 e 3</span><b>Horário, dois regimes</b>Cada hora é simulada; 1º e 2º semestres têm ajustes separados.</div>
      <div><span class="n">Capítulo 4</span><b>Chance de travar</b>Regressão sobre a sobra N+NE e a margem de exportação do NE.</div>
      <div><span class="n">Capítulo 5</span><b>Intensidade e cenários</b>k por ano climático e faixa pelos anos históricos. <a href="#nen/metodologia">Ver a metodologia ›</a></div></div></div>
    <div class="cartao" id="f7">${cab(7, "O modelo funciona? Desempenho no backtest")}${htmlDesempenho()}</div>`;
  capSerie(el.querySelector("#f1")); capMapa(el.querySelector("#f2")); capAuc(el.querySelector("#f4a")); capResp(el.querySelector("#f4b")); capK(el.querySelector("#f5")); painelMult(el.querySelector("#nen-dmult"));
  ligarRecolhidos(el);
  const f2 = el.querySelector("#f2c");
  f2.addEventListener("click", e => { const b = e.target.closest("[data-nv]"); if (!b) return; if (b.dataset.nv === "mmed") UI_F.mmed = b.dataset.v; else if (b.dataset.nv === "mini") UI_F.mini = b.dataset.v; else return;
    f2.querySelectorAll(`[data-nv="${b.dataset.nv}"]`).forEach(x => x.setAttribute("aria-pressed", String(x === b))); capMapa(el.querySelector("#f2")); });
  f2.addEventListener("change", e => { if (e.target.dataset.ck2 === "mval") { UI_F.mval = e.target.checked; capMapa(el.querySelector("#f2")); } });
  const dc = el.querySelector("#nen-dcasos"), pinta = () => { dc.innerHTML = htmlCasosD(); };
  dc.addEventListener("click", e => { const b = e.target.closest("[data-nv=dper]"); if (b) { UI_F.dper = b.dataset.v; UI_F.dfp = ""; UI_F.dfd = ""; pinta(); } });
  dc.addEventListener("change", e => { const t = e.target.dataset.df; if (!t) return; if (t === "p") UI_F.dfp = e.target.value; else if (t === "d") UI_F.dfd = e.target.value; else UI_F.dfora = e.target.checked; pinta(); });
}

/* ---------------- aba Metodologia: compra_venda_metodologia.html (parte I) + metodologia.html (parte II) + Próximos passos ----------------
 * Documento com capítulos numerados e índice que acompanha a rolagem; os exemplos são recalculados agora com as contas do app. */
const UI_M = { rtipo: "tri", rsub: "NE", ktipo: "sem", ksub: "NE", kper: null, kdeck: "", kperda: false, kjusto: false };
// avalia uma curva de exemplo sem mexer na curva da mesa (e com a política Conservador, a dos exemplos do app)
function comCurva(ent, fn) {
  const e0 = ST.ent, s0 = ST.saz, p0 = POL, x0 = XC;
  ST.ent = ent; ST.saz = "plana"; POL = copia(CONSERVADOR); XC = null;
  try { return fn(avaliar()); } finally { ST.ent = e0; ST.saz = s0; POL = p0; XC = x0; }
}
const tagL = (t, x) => `<li><span class="tag">${t}</span><span>${x}</span></li>`;
const tec = (rot_, corpo) => `<details class="tec"><summary>${rot_}</summary>${corpo}</details>`;
function exemploAno270() {
  const a = C.PER.find(z => z.y === 2027); if (!a) return null;
  return comCurva({ A2027: 270 }, x => { const k = x.calcComp(a, "NE"); return { ano: k.c.compra, s1: k.lin(a.S[0].meses).compra, s2: k.lin(a.S[1].meses).compra, s2so: x.cotarProduto(a.S[1].meses, "NE").compra, tri: x.compraAnoPelosTri(a.meses, "NE") }; });
}
function exemploT1200() {
  const a = C.PER.find(z => z.y === 2027); if (!a) return "";
  return comCurva({ A2027: 200 }, x => { const t1 = a.T[0].meses, ids = x.RES[t1[0]].cen.map(c => c.id), tot = C.CONTA.porAno(x.RES, t1, "NE", false), g = x.agregar(t1);
    const vs = tot.filter(l => !l.parcial).map(l => l.v), mais = Math.min(...vs), menos = Math.max(...vs), H = C.horas(t1);
    return `<div class="tab-rola livre"><table class="tab"><thead><tr><th>Ano climático</th>${t1.map(p => `<th class="num">${rotM(p)}<small class="fraco" style="display:block">${C.M[C.IDX[p]].horas} h</small></th>`).join("")}<th class="num">T1/27</th></tr></thead><tbody>
      ${ids.map(id => { const l = tot.find(t => t.ano === id); return `<tr><th scope="row">${esc(id.split("|")[0])}</th>${t1.map(p => `<td class="num">${dn((x.RES[p].cen.find(c => c.id === id) || {}).NE)}</td>`).join("")}<td class="num">${dn(l.v)}${l.v === mais ? tg("mais") : l.v === menos ? tg("menos") : ""}</td></tr>`; }).join("")}
      <tr class="dest"><th scope="row">Preço justo</th>${t1.map(p => `<td class="num">${dn(x.RES[p].NE)}</td>`).join("")}<td class="num"><b>${dn(g.NE)}</b></td></tr></tbody></table></div>
      <div class="eq">justo T1 = (${t1.map(p => `${dn(x.RES[p].NE)} × ${C.M[C.IDX[p]].horas}`).join(" + ").replace(/\+ −/g, "− ")}) ÷ ${n(H, 0)} = ${dn(g.NE)} · faixa = ${dn(g.NEmin)} a ${dn(g.NEmax)}</div>`; });
}
function climatologiaEx() {
  const s = D.fundamentos.serie, m = y => s.find(r => r.mes === `${y}-03`), alvo = m(2026); if (!alvo) return "";
  const folga = alvo.SE - alvo.piso, L = [2021, 2022, 2023, 2024, 2025].map(y => { const r = m(y), fo = r.SE - r.piso; if (fo < 20) return { y, piso: true, r };
    const fr = Math.max(-1, Math.min(0, r.NE / fo)); return { y, r, fr, ap: fr * folga }; }), ok_ = L.filter(z => !z.piso), med = media(ok_.map(z => z.ap));
  return `<p>Exemplo: março de 2026, SE informado ${n(alvo.SE, 1)} (piso ${n(alvo.piso, 2)}, folga ${n(folga, 1)}), recalculado de <code>fundamentos.json</code>.</p>
    <div class="tab-rola livre"><table class="tab"><thead><tr><th>Ano</th><th class="num">SE em março</th><th class="num">NE − SE em março</th><th class="num">Fração</th><th class="num">Aplicada a mar/26</th></tr></thead><tbody>
    ${L.map(z => z.piso ? `<tr><th scope="row">${z.y}</th><td class="num">no piso</td><td class="num">${dn(z.r.NE)}</td><td class="num">—</td><td class="num">fora</td></tr>` : `<tr><th scope="row">${z.y}</th><td class="num">${n(z.r.SE, 1)}</td><td class="num">${dn(z.r.NE)}</td><td class="num">${n(z.fr, 2)}</td><td class="num">${dn(z.ap)}</td></tr>`).join("")}
    <tr class="dest"><th scope="row">Climatologia estatística</th><td></td><td></td><td></td><td class="num">${dn(med)} (${dn(Math.min(...ok_.map(z => z.ap)))} a ${dn(Math.max(...ok_.map(z => z.ap)))})</td></tr>
    <tr><th scope="row">Realizado</th><td></td><td></td><td></td><td class="num">${dn(alvo.NE)}</td></tr></tbody></table></div>
    <p class="fraco">Com os valores mensais arredondados do JSON a conta dá ${dn(med)}; o app mostra −186,1 (−244,2 a −128,0), com o SE sem arredondar. Só sobram dois anos, ambos de trava funda. Sem a física, a estatística não sabe que 2026 tinha bem menos sobra no N+NE; o modelo, que olha a sobra de cada cenário, ficou bem mais perto.</p>`;
}
function casosK() {
  const base = D.cv_backtest.casos.filter(c => c.tipo === UI_M.ktipo).map(c => ({ c, r: c.real[UI_M.ksub], j: media(c.anos[UI_M.ksub].filter(v => v != null && isFinite(v))), q: { A: cotPol(c, UI_M.ksub, "A"), B: cotPol(c, UI_M.ksub, "B"), C: cotPol(c, UI_M.ksub, "C") } }));
  if (UI_M.kper == null) { const ini = UI_M.ktipo === "tri" ? "2026-T1" : "2026-S1"; UI_M.kper = base.some(z => z.c.periodo === ini) ? ini : ""; }
  const perdeu = z => ["A", "B", "C"].some(k => z.r < z.q[k].compra || z.r > z.q[k].venda);
  return { base, L: base.filter(z => (!UI_M.kper || z.c.periodo === UI_M.kper) && (!UI_M.kdeck || z.c.deck === UI_M.kdeck) && (!UI_M.kperda || perdeu(z))).sort((a, b) => (a.c.periodo + a.c.deck).localeCompare(b.c.periodo + b.c.deck)) };
}
function htmlCasosK() {
  const { base, L } = casosK(), J = UI_M.kjusto, opt = (vals, at, f) => `<option value="">todos</option>${vals.map(v => `<option value="${v}"${v === at ? " selected" : ""}>${f(v)}</option>`).join("")}`;
  return `<div class="filtros-l">${segL("ktipo", [["tri", "Trimestres"], ["sem", "Semestres"]], UI_M.ktipo, "Produto")}${segL("ksub", SUBS, UI_M.ksub, "Submercado")}
      <label>Período <select data-kf="p">${opt([...new Set(base.map(z => z.c.periodo))].sort(), UI_M.kper, rotPerD)}</select></label><label>Deck <select data-kf="d">${opt([...new Set(base.map(z => z.c.deck))].sort(), UI_M.kdeck, rot)}</select></label>
      <label><input type="checkbox" data-kf="perda" ${UI_M.kperda ? "checked" : ""}> só com perda</label><label><input type="checkbox" data-kf="justo" ${J ? "checked" : ""}> mostrar justo</label><span class="fraco">${L.length} de ${base.length} casos</span></div>
    <div class="tab-rola"><table class="tab"><thead><tr><th rowspan="2">Deck</th><th rowspan="2">Período</th><th class="num" rowspan="2">Realizado</th>${J ? `<th class="num" rowspan="2">Justo</th>` : ""}${["A", "B", "C"].map(k => `<th class="grupo" colspan="2">${NOMES_POL[k]}</th>`).join("")}</tr>
      <tr>${["A", "B", "C"].map(() => `<th class="num g">Compra</th><th class="num">Venda</th>`).join("")}</tr></thead>
    <tbody>${L.map(z => `<tr><td>${rot(z.c.deck)}</td><td>${rotPerD(z.c.periodo)}</td><td class="num"><b>${dn(z.r)}</b></td>${J ? `<td class="num velho-v">${dn(z.j)}</td>` : ""}${["A", "B", "C"].map(k => `<td class="num g${z.r < z.q[k].compra ? " perda" : ""}${k === "C" ? " forte" : ""}">${dn(z.q[k].compra)}</td><td class="num${z.r > z.q[k].venda ? " perda" : ""}${k === "C" ? " forte" : ""}">${dn(z.q[k].venda)}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="10" class="fraco">Nenhum caso com esses filtros.</td></tr>`}</tbody></table></div>
    <p class="cartao-nota">R$/MWh. Compra e venda de cada política na data do deck, com o SE realizado como insumo (isola o erro do modelo do erro da curva do SE). Fundo vermelho = esse lado perdeu.${J ? " Justo = média dos anos climáticos do produto, o mesmo nas três políticas." : ""}</p>
    <h3 class="sub-h">As faixas de compra e venda contra o realizado, por ${UI_M.ktipo === "tri" ? "trimestre" : "semestre"}</h3>
    <div class="legenda"><span><i style="background:var(--s4)"></i>${NOMES_POL.A}</span><span><i style="background:var(--s3)"></i>${NOMES_POL.B}</span><span><i style="background:var(--acc)"></i>${NOMES_POL.C}</span><span><i class="l" style="border-color:var(--ink)"></i>Realizado</span></div>
    <div class="mult fig" data-kmult></div>
    <p class="cartao-nota">Cada grupo de três barras é um deck, do mais antigo ao mais novo. Cada barra vai da compra (embaixo) à venda (em cima) de uma política; a linha escura é o que ocorreu. Quando a linha sai da barra para cima, quem vendeu perdeu; para baixo, quem comprou perdeu. Cada painel tem a sua escala.</p>`;
}
function paineisK(box) {
  const S = Q.S, { base } = casosK(), COR = { A: "var(--s4)", B: "var(--s3)", C: "var(--acc)" }, pers = [...new Set(base.map(z => z.c.periodo))].sort().filter(p => p >= "2025");
  box.replaceChildren();
  pers.forEach(p => { const cs = base.filter(z => z.c.periodo === p).sort((a, b) => a.c.deck.localeCompare(b.c.deck)), real = cs[0].r;
    const e = eixo(Math.min(...cs.flatMap(z => ["A", "B", "C"].flatMap(k => [z.q[k].compra, z.q[k].venda])).concat([real, 0])), Math.max(...cs.flatMap(z => ["A", "B", "C"].flatMap(k => [z.q[k].compra, z.q[k].venda])).concat([real, 0])), 5);
    const d = document.createElement("div"); d.className = "pmini"; d.innerHTML = `<h4>${rotPerD(p)}<span>realizado ${dn(real)}</span></h4>`;
    const w = 320, h = 230, mg = { l: 40, r: 8, t: 10, b: 22 }, svg = SV(d, `0 0 ${w} ${h}`, `Compra, venda e realizado, ${rotPerD(p)}`);
    const larg = (w - mg.l - mg.r) / cs.length, X = i => mg.l + (i + 0.5) * larg, Y = v => mg.t + (h - mg.t - mg.b) * (1 - (v - e.a) / (e.b - e.a)), bw = Math.max(3, Math.min(7, larg / 4));
    e.t.forEach(t => { S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Y(t), y2: Y(t), class: "g-grade" }); S(svg, "text", { x: mg.l - 4, y: Y(t) + 3, "text-anchor": "end" }, n(t, 0)); });
    S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Y(0), y2: Y(0), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
    cs.forEach((z, i) => { ["A", "B", "C"].forEach((k, j) => { const cx = X(i) + (j - 1) * (bw + 1.5), q = z.q[k]; S(svg, "rect", { x: cx - bw / 2, y: Y(q.venda), width: bw, height: Math.max(1.5, Y(q.compra) - Y(q.venda)), fill: COR[k], opacity: 0.85, rx: 1 }); });
      if (cs.length <= 6 || i % 2 === 0) S(svg, "text", { x: X(i), y: h - 6, "text-anchor": "middle" }, rot(z.c.deck));
      const a = S(svg, "rect", { x: X(i) - larg / 2, y: mg.t, width: larg, height: h - mg.t - mg.b, fill: "transparent" });
      Q.dica(a, `<b>Deck ${rot(z.c.deck)}</b> · ${rotPerD(p)}<br>realizado ${dn(z.r)}` + ["A", "B", "C"].map(k => `<br>${NOMES_POL[k]}: compra ${dn(z.q[k].compra)} · venda ${dn(z.q[k].venda)}`).join("")); });
    S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Y(real), y2: Y(real), stroke: "var(--ink)", "stroke-width": 1.8 });
    box.appendChild(d); });
}
const DECISOES = [
  ["D041", "Páginas novas e separadas (esta e, adiante, a de operação), sem alterar as existentes.", "Colocar compra e venda na página principal.", "Não misturar o que está validado com o que ainda está em teste.", "As páginas atuais não mudam; este trabalho só acrescenta."],
  ["D042", "Cada lado (compra e venda) é calculado sozinho, com uma curva de SE e os seus parâmetros.", "Exigir as duas curvas de SE (compra e venda) e cruzá-las.", "Quem só opera um lado não deve ser obrigado a informar o outro; evita dependência e parâmetros extras.", "Não se aproveita o spread de SE da mesa como folga natural; a folga vem só da política de risco."],
  ["D043", "Instrumento como na v1: compra = receber d e pagar P; venda = pagar d e receber P.", "Definir o produto pelo preço do submercado (SE + d).", "O descolamento isolado é o que o modelo estima; o preço do submercado é uma leitura equivalente.", "O preço do submercado aparece como visão, não como produto separado."],
  ["D044", "p, α e λ são entradas editáveis; os valores da v1 (0,30; 10%; 0,30) são só o ponto de partida.", "Fixar a política no código ou ajustá-la por dado.", "É política de risco da mesa; com poucos casos, ajustar por dado seria falsa precisão.", "A mesa decide o conservadorismo e vê o efeito de cada parâmetro na cotação."],
  ["D045", "Swap = diferença de duas pernas, ano climático a ano climático.", "Precificar cada perna separada e subtrair as médias.", "Preserva a correlação entre as pernas dentro do mesmo ano.", "Assume o mesmo ano nas duas pernas, o que pode subestimar o risco em períodos diferentes."],
  ["D046", "Backtest ao vencimento, com o PLD realizado e o SE realizado como insumo; sem preço de mercado.", "Medir PnL contra preço de mercado.", "Não temos preço de mercado; o backtest do descolamento já usa o SE realizado.", "O teste cobre o descolamento dado o SE. O risco do SE e a saída antecipada ficam fora."],
  ["D047", "O erro do modelo entra como parcela separada da margem, calibrada só com alvos já encerrados na data do deck.", "Embutir o erro nos parâmetros p e λ.", "Deixa visível o que vem do clima, do erro do modelo e da margem da mesa.", "Feito na fase 2; até lá a cotação não inclui o erro do modelo."],
  ["D048", "A primeira versão da página de operação usa a política da v1 (p, α e λ, cada lado com os seus campos), sem ajuste de erro; o ajuste manual entra depois, conforme os testes e a conversa com a mesa.", "Esperar uma calibração por dados antes de publicar uma versão; começar já com margem em R$.", "A calibração não é possível com 5 períodos independentes, e uma margem fixa em R$ não escala com o SE; melhor começar simples e iterar com a mesa.", "A cotação da v1 é só variabilidade climática e perde com frequência no passado; a página mostra isso ao lado da cotação."],
  ["D049", "A página de operação tem <b>uma só política, a Conservador</b> (λ = 1 nos dois lados), e a <b>âncora no realizado</b> como chave (ligada por padrão); p, α e λ por lado ficam em “Avançado”.", "Um botão de apetite com um nível “menos conservador” (política da v1, λ = 0,30), e campos de parâmetros sempre à vista.", "Quanto mais entradas, pior para o trader decidir; o λ = 1 era o que a mesa usaria, e o λ = 0,30 nunca foi testado como apetite (veio da v1). O modelo é o mesmo; a única escolha relevante é ter ou não o filtro do realizado.", "Só o λ = 1 com a âncora (e sem ela, como referência) tem resultado de backtest; outros valores em “Avançado” são por conta de quem opera. Níveis intermediários dependem de a mesa definir o que significam."],
  ["D050", "No apetite Conservador, a <b>venda</b> é o maior valor entre o melhor ano do modelo no mês e o maior descolamento já realizado naquele mês do calendário (em fração da folga × a folga do SE informado), mês a mês; a <b>compra</b> é o pior ano do modelo (λ = 1).", "Venda só pelo modelo (λ = 1); composição no nível do produto (e não mês a mês).", "Nos testes do Arthur (T1/27 a R$ 270, venda −27,8) o modelo ficou negativo demais: fev/26 foi −2,3 com o SE em R$ 382 e nenhum ano climático chega perto. No backtest (NE, trimestres), a perda da venda foi de 27% para 0% com a largura 19% maior; mês a mês foi melhor que no trimestre (12%).", "Regra escolhida depois de ver dados e testada na mesma amostra (5 períodos); o histórico vem de poucos anos (2021, 2025, 2026) e supõe descolamento proporcional à folga. A compra não muda (a do N perde com frequência, por valores pequenos)."],
  ["D051", "Na tabela principal, semestres e trimestres mostram a <b>contribuição para a cotação do ano</b> (venda = média por horas da venda usada dos meses; compra = valor do pedaço no ano climático que sustenta a compra do ano; resíduo como ajuste uniforme).", "Mostrar a cotação de cada produto sozinho nas células, ou compra composta pelo pior ano de cada pedaço.", "A mesa pergunta quanto cada semestre carrega para fechar o ano; a soma dos pedaços tem de reproduzir o preço do ano. A compra sozinha de cada semestre soma menos que a do ano (o pior ano muda de pedaço).", "A cotação do produto sozinho fica no descritivo e na tabela “Resumo por produto”. Falta decidir qual das duas leituras a mesa quer como número principal em cada célula."],
  ["D052", "Produtos completos informados abaixo do ano (só semestre, trimestre ou mês) aparecem pela cotação deles sozinhos.", "Esconder o ano e todos os pedaços até a curva ficar completa.", "A mesa precifica por pedaços; sumir com tudo parecia erro de cálculo.", "Sem o ano completo não há contribuição: o valor mostrado é o do produto sozinho."],
  ["D053", "Swap com uma perna no SE: spread = PLD de quem recebe − k × PLD de quem paga; cada perna com curva de SE e volume (MWm) próprios; a cotação é a do descolamento da outra perna (com política e âncora) deslocada pela diferença de SE.", "Pareamento por ano climático também para o SE; curva única nas duas pernas.", "O SE é insumo da mesa e não varia por ano; a mesa usa curvas diferentes por perna e volumes diferentes.", "O risco do SE (e o SE líquido de volumes diferentes) fica por conta da mesa. Swap SE × NE/N no mesmo período e curva = descolamento."],
  ["D054", "NE × N (e mesmo submercado em períodos diferentes): spread pareado por ano climático (D045) com a política de risco, sem âncora; <b>em teste</b>.", "Âncora no realizado já aplicada ao spread; combinações cruzadas de anos.", "Não há ainda regra de histórico validada para NE − N; o pareado é o que o modelo conhece.", "Pendente: escolher entre pareado, cruzado, o mais conservador ou âncora própria, com backtest do spread NE − N."],
  ["D055", "O valor principal de cada ano, semestre, trimestre e mês na tabela principal é o <b>produto sozinho</b>; o alternador “Fechar o ano” mostra as contribuições (D051), com a conferência de que semestres e trimestres reproduzem o ano.", "Contribuição como padrão.", "O backtest validou o produto sozinho; a contribuição do 2º sem/27, por exemplo, tem compra −5,8 contra −14,7 do produto sozinho, menos conservadora do que a política testada. A mesa ainda tem a leitura de repartição à mão.", "Os pedaços sozinhos não somam o preço do ano na compra (o pior ano muda de período); a página mostra a diferença. Mês e ano não têm backtest suficiente."],
  ["D056", "No backtest, o cenário “Antes” é a política da v1 com <b>λ = 0,50</b> (p = 0,30, α = 10%), ao lado de “λ = 1, sem âncora” e do “Conservador” (λ = 1 com a âncora no realizado), todos sobre os mesmos casos.", "Mostrar a v1 com o λ = 0,30 original, ou comparar só duas políticas.", "O λ = 0,30 da v1 foi um valor arbitrário e nunca foi testado como política da mesa; 0,50 é só um ponto de referência intermediário para mostrar de onde saímos.", "A comparação mostra a distância entre o ponto de partida e a política atual, não uma política que a mesa tenha usado. Compra e venda mudam do “Antes” para o “λ = 1”; só a venda muda do “λ = 1” para o “Conservador”."],
  ["D057", "A tab “Compra e venda” da Metodologia é a <b>principal e autossuficiente</b> (processo, instrumento, políticas, backtest caso a caso, limites e decisões); a tab do descolamento fica como referência do modelo.", "Manter a explicação da cotação espalhada entre as duas tabs.", "O trader compra e vende: o foco é a banda de compra e venda, não o preço justo; e o comitê precisa de uma página que se leia do começo ao fim.", "O detalhe do modelo continua na tab do descolamento e é citado quando necessário."],
  ["D074", "A compra do ano <b>pelos trimestres sozinhos</b> aparece só como indicativo, no “Conferir o ano” e no descritivo da compra do ano. A tabela e o toggle “Fechar o ano” não mudam.", "Cotar o ano pela média dos trimestres; um seletor “Fechar: produto | tri | ano” com o modo tri na tabela (testado e descartado: misturava preço e repartição no mesmo controle).", "Checagem: o produto maior sozinho não perdeu mais que a média das peças (semestre × trimestres: 0% e 0% no NE; bloco jan–set/26: nenhum perdeu nos decks treinados). A compra pelos trimestres seria R$ 3 a 6 mais baixa sem ganho de risco medido.", "O indicativo é mais conservador que a cotação; quem o usar abre mão da diversificação entre trimestres."]];
function capitulosMet() {
  const CV = D.cv_exemplo, per = CV.meta.periodo.replace(/^(\d{4})-T(\d)$/, (_, y, t) => `T${t}/${y.slice(2)}`), NE = CV.cenarios.map(c => c.NE), mesesEx = CV.meses.map(m => ({ h: m.h, anos: m.anos.NE, hist: m.hist.NE }));
  const CVC = window.CVC, exC = CVC.cotarLado(NE, "compra", POLS.B), exVB = CVC.cotarLado(NE, "venda", POLS.B), exVC = CVC.vendaProduto(mesesEx, POLS.B, true), exJ = media(NE);
  const MA = metricas("tri", "NE", "A"), MB = metricas("tri", "NE", "B"), MC = metricas("tri", "NE", "C"), NA = metricas("tri", "N", "A"), NB = metricas("tri", "N", "B"), NC = metricas("tri", "N", "C"), pc0 = v => n(v * 100, 0) + "%";
  const CS = D.cv_backtest.casos, nTri = CS.filter(c => c.tipo === "tri"), nSem = CS.filter(c => c.tipo === "sem");
  const E = exemploAno270(), hist = (() => { const hs = CV.meses.map(m => m.hist.NE != null ? m.hist.NE : CVC.precificar(m.anos.NE, POLS.B).venda), hh = CV.meses.map(m => m.h); return hs.reduce((a, v, i) => a + v * hh[i], 0) / hh.reduce((a, b) => a + b, 0); })();
  const LEIT = { "0.2|1": "p menor: lados mais próximos dos extremos", "0.3|1": "política Conservador (sem âncora)", "0.4|1": "p maior: lados mais perto do justo", "0.3|0.5": "λ menor: compra mais perto do justo", "0.3|0.15": "λ pequeno: compra quase no justo" };
  const DES = D.desempenho, ROD = D.historico_rodadas, MARC = D.hist_marcos || [], mT = pega("trimestre", "2026", "treinada", "modelo v2.2");
  const rodLin = r => `<tr${r.reconstruida ? ' class="velho-v"' : ""}><th scope="row">${rot(r.deck)}${MARC.some(m => m.deck === r.deck) ? " ◆" : ""}${r.reconstruida ? "" : ` ${tg("publicada", true)}`}</th><td>${esc(r.versao)}</td>${["2027", "2028", "2029"].map(y => `<td class="num">${r.anos[y] ? dn(r.anos[y].NE) : "—"}</td>`).join("")}${["2027", "2028"].map(y => `<td class="num">${r.anos[y] ? dn(r.anos[y].N) : "—"}</td>`).join("")}<td class="num">${r.anos["2027"] ? n(r.anos["2027"].renov_NE, 1) : "—"}</td><td class="num">${r.anos["2027"] ? n(r.anos["2027"].lim_NE, 1) : "—"}</td></tr>`;
  const rodCab = `<thead><tr><th>Deck</th><th>Versão</th><th class="num">NE 2027</th><th class="num">NE 2028</th><th class="num">NE 2029</th><th class="num">N 2027</th><th class="num">N 2028</th><th class="num">Renov. NE 2027 (GW)</th><th class="num">Lim. exp. NE 2027 (GW)</th></tr></thead>`, HR = [...ROD].reverse();
  const ne27 = d => { const r = ROD.find(x => x.deck === d); return r && r.anos["2027"] ? dn(r.anos["2027"].NE) : "—"; }, SEMN = { "1S": "1º semestre", "2S": "2º semestre" };
  const I = "Compra e venda", II = "Descolamento";
  return [
    { p: I, t: "Em uma tela", h: `<p class="lead">Os preços de compra e de venda que a mesa cota: de onde vêm os números, qual regra decide cada preço, o que o backtest mostrou e o que o preço não cobre. O preço justo aparece como referência; o foco é a banda de compra e venda.</p>
      <div class="nota-b"><strong>Como ler os números.</strong> Todos os valores são R$/MWh do descolamento (PLD do submercado − PLD do SE, negativo quando o submercado fica abaixo do SE). Os <strong>exemplos trabalhados</strong> usam o deck ${rot(CV.meta.deck)} com SE plano de R$ ${n(CV.meta.se, 0)} e <strong>não são cotações</strong>; são recalculados agora com <code>compra_venda_conta.js</code>. Os resultados do backtest usam o SE realizado como insumo e valem para a política testada.</div>
      <p>Nos trimestres do NE, a <strong>compra</strong> perdia em ${pc0(MA.pc)} dos períodos e passou a perder em ${pc0(MC.pc)}; a <strong>venda</strong> caiu de ${pc0(MA.pv)} para ${pc0(MB.pv)} com o λ = 1 e para <strong>${pc0(MC.pv)}</strong> com o Conservador. Em troca, a banda foi de R$ ${n(MA.l, 1)} para R$ ${n(MC.l, 1)}: uma margem confortável nos dois lados.</p>
      <div class="cartoes3">${[["A", MA], ["B", MB], ["C", MC]].map(([k, M]) => `<div${k === "C" ? ' class="principal"' : ""}><span class="tag${k === "C" ? " acc" : ""}">${NOMES_POL[k]}</span><div class="cifra">${pc0(M.pc)}<small>compra perdeu</small></div><div class="cifra">${pc0(M.pv)}<small>venda perdeu</small></div>Ganho médio na compra: ${sn(M.gc, 1)}<br>Ganho médio na venda: ${sn(M.gv, 1)}<br>Banda: R$ ${n(M.l, 1)}/MWh</div>`).join("")}</div>
      <p class="fraco">NE, trimestres: ${MA.n} casos em ${MA.periodos} períodos (cada período pesa igual). No N, trimestres: venda ${pc0(NA.pv)} → ${pc0(NB.pv)} → ${pc0(NC.pv)} e compra ${pc0(NA.pc)} → ${pc0(NB.pc)} → ${pc0(NC.pc)}, por poucos reais.</p>` },
    { p: I, t: "Do preço do SE à cotação, em seis passos", h: `${[["A mesa informa a curva do Sudeste", "O preço do SE é <strong>insumo da mesa</strong>: nunca vem do NEWAVE e o modelo não o projeta. Pode ser informado por ano, semestre, trimestre ou mês, e cada período do horizonte (do mês seguinte ao deck até o fim do deck, cerca de quatro anos) usa o nível mais específico que existir. No hub, a curva é uma só para o descolamento, a compra e venda e o widget da Mesa."],
      ["O modelo calcula o descolamento em cada ano climático", "Para a curva informada, o modelo estima, hora a hora, quanto o NE e o N ficam abaixo do SE. Ele repete esse cálculo para cada <strong>ano climático</strong> (2021 em diante: cada ano é um cenário de vento, sol e chuva do último deck do NEWAVE), o que dá cinco ou seis valores por produto. O preço justo é a média desses valores. Como o modelo funciona por dentro está na parte II."],
      ["Cada produto vira uma pequena distribuição", "Mês, trimestre, semestre e ano: o valor do produto em cada ano climático é a média dos seus meses, ponderada por horas. São poucos pontos, e a cotação trata isso com cuidado (capítulo “O que o backtest não prova”)."],
      ["A compra e a venda saem de uma política de risco", "A <strong>compra</strong> é o preço a que a mesa aceita <em>comprar</em> o descolamento: abaixo do justo. A <strong>venda</strong> é o preço a que aceita <em>vender</em>: acima do justo. Cada lado usa os seus parâmetros (p, α, λ). A política vigente é a <strong>Conservador</strong>: a compra fica no pior ano climático do produto e a venda, no melhor ano do modelo, sem nunca ficar abaixo do que já se realizou."],
      ["A venda é ancorada no que o mercado já fez", "Mês a mês, a venda é o <em>maior</em> entre o melhor ano do modelo e o maior descolamento já realizado naquele mês do calendário (em fração da folga do SE informado). Isso evita vender a um preço que o mercado já mostrou ser barato demais."],
      ["O trader negocia dentro da banda", "A aba Compra e venda mostra a compra e a venda por ano, semestre, trimestre e mês, com o preço justo opcional. O que a mesa cota é a banda; o justo fica no meio como referência. Os preços não incluem custos, liquidez, saída antes do vencimento nem o risco do SE."]].map(([t, x], i) => `<div class="passo-d"><span class="n">${i + 1}</span><div><h3>${t}</h3><p>${x}</p></div></div>`).join("")}` },
    { p: I, t: "O instrumento", h: `<p>O produto paga o <strong>descolamento</strong> do período: o PLD do submercado (NE ou N) menos o PLD do SE, em R$/MWh, médio no período e ponderado por horas. Os períodos são mês, trimestre, semestre e ano.</p>
      <div class="eq">d = PLD do submercado − PLD do SE (média do período)<br>comprar a P: recebe d e paga P → ganho = d − P (perde se o descolamento vier abaixo de P)<br>vender a P: paga d e recebe P → ganho = P − d (perde se o descolamento vier acima de P)</div>
      <p>O descolamento do NE e do N costuma ser negativo. Comprar a um P mais negativo é comprar mais barato, e vender a um P menos negativo é vender mais caro. O preço do submercado é uma leitura equivalente: SE + descolamento.</p>
      <h3>Exemplo: ${per} do NE</h3><p>Os ${CV.cenarios.length} anos climáticos deste produto, com o SE a R$ ${n(CV.meta.se, 0)}:</p>
      <div class="tab-rola livre"><table class="tab"><thead><tr><th>Ano climático</th><th class="num">NE</th><th class="num">N</th></tr></thead><tbody>${CV.cenarios.map(c => `<tr><th scope="row">${c.ano}</th><td class="num">${dn(c.NE)}</td><td class="num">${dn(c.N)}</td></tr>`).join("")}<tr class="dest"><th scope="row">Preço justo (média)</th><td class="num">${dn(exJ)}</td><td class="num">${dn(media(CV.cenarios.map(c => c.N)))}</td></tr></tbody></table></div>
      <p>Com a política <strong>Conservador</strong>, a mesa cotaria compra a <b>${dn(exC)}</b> e venda a <b>${dn(exVC)}</b>. O que cada lado ganha ou perde, conforme o descolamento realizado:</p>
      <div class="tab-rola livre"><table class="tab"><thead><tr><th>Se o descolamento realizado for…</th><th class="num">Valor</th><th class="num">Ganho de quem compra</th><th class="num">Ganho de quem vende</th></tr></thead><tbody>${[["o pior ano da amostra", Math.min(...NE)], ["o preço justo", exJ], ["o melhor ano da amostra", Math.max(...NE)]].map(([t, v]) => `<tr><th scope="row">${t}</th><td class="num">${dn(v)}</td><td class="num"><b>${sn(v - exC, 1)}</b></td><td class="num"><b>${sn(exVC - v, 1)}</b></td></tr>`).join("")}</tbody></table></div>
      <p class="fraco">Ganho em R$/MWh por unidade de energia do período. Quem compra perde se o realizado ficar abaixo da compra; quem vende perde se ficar acima da venda.</p>` },
    { p: I, t: "As três políticas que comparamos", h: `<p>Para mostrar o que o ajuste mudou, o backtest compara três formas de cotar, todas com os mesmos dados e os mesmos casos. A primeira é o <strong>ponto de partida</strong> da pesquisa (a política da v1, aqui com λ = 0,50 só para ter uma referência); a segunda endurece os dois lados; a terceira, a <strong>Conservador</strong>, é a que a mesa vai usar.</p>
      <div class="tab-rola livre"><table class="tab"><thead><tr><th>Política</th><th>Compra</th><th>Venda</th><th>Em uma frase</th></tr></thead><tbody>
        <tr><th scope="row"><b>Antes</b> · v1, λ = 0,50</th><td class="quebra">Quantil de p = 0,30 ou cauda de α = 10% com λ = 0,50: o mais conservador dos dois</td><td>O mesmo, no espelho</td><td class="quebra">Ponto de partida: banda estreita, perto do preço justo. Nunca foi testada como política da mesa.</td></tr>
        <tr><th scope="row"><b>λ = 1</b>, sem âncora</th><td>Pior ano climático do produto</td><td>Melhor ano climático do produto</td><td class="quebra">A banda cobre os dois extremos dos anos climáticos, sem olhar o realizado.</td></tr>
        <tr class="dest"><th scope="row"><b>Conservador</b> · λ = 1 + âncora</th><td class="quebra">Pior ano climático do produto (igual à anterior)</td><td class="quebra">Mês a mês, o maior entre o melhor ano do modelo e o maior descolamento já realizado no mês</td><td class="quebra">O que a mesa usa. A compra não muda em relação ao λ = 1; só a venda sobe.</td></tr></tbody></table></div>
      <p><strong>O que mudou de uma política para a seguinte.</strong> De “Antes” para “λ = 1”, os <em>dois</em> lados foram para os extremos dos anos climáticos (a compra caiu e a venda subiu). De “λ = 1” para “Conservador”, só a <em>venda</em> mudou: a compra continua no pior ano. Nos testes, o descolamento realizado ficou menos negativo que o melhor ano do modelo em vários meses, e quem vende a um preço baixo demais perde.</p>` },
    { p: I, t: "Venda: o modelo climático × o histórico realizado", h: `<p><strong>O problema.</strong> A venda feita só pelos anos climáticos do modelo ficou baixa demais em testes da mesa. Exemplo (${per} do NE, SE plano de R$ ${n(CV.meta.se, 0)}, deck ${rot(CV.meta.deck)}): a venda pelo modelo com λ = 1 sai em <b>${dn(exVB)}</b>, mas em fev/26 o descolamento realizado foi só −2,3, com o SE em R$ 382. Quem vende a ${dn(exVB)} recebe ${dn(exVB)} e paga o descolamento: se ele vier em −2,3, perde ${n(-2.3 - exVB, 1)}. Os anos climáticos do modelo não incluem o que já se realizou naquele mês do calendário, e a venda precisa levar isso em conta.</p>
      <p><strong>A regra (a âncora no realizado).</strong> Mês a mês, a venda é o <em>maior</em> entre duas coisas:</p>
      <ul class="lista-t">${tagL("Venda do modelo", "A venda climática do mês com λ = 1: o melhor ano climático do modelo naquele mês.")}${tagL("Venda pelo histórico", "O descolamento já realizado naquele mês do calendário (2021 até D−2), medido em <strong>fração da folga</strong> (descolamento ÷ (SE − piso)) e aplicado à folga do SE informado. Vale a maior fração (a menos negativa) entre os anos; só entram anos com folga de pelo menos R$ 20. O ano que a deu é o “ano de referência” do mês.")}</ul>
      <p>O produto é a média dos meses ponderada por horas. A <strong>compra</strong> não muda: continua o pior ano climático do produto (λ = 1). A âncora é uma chave: pode ser desligada na política.</p>
      <h3>Exemplo: ${per} do NE</h3><div class="tab-rola livre"><table class="tab"><thead><tr><th>Mês</th><th class="num">Venda do modelo</th><th class="num">Venda pelo histórico</th><th class="num">Ano de referência · % da folga</th><th class="num">Venda usada</th></tr></thead><tbody>
      ${CV.meses.map(m => { const mod = CVC.precificar(m.anos.NE, POLS.B).venda, h = m.hist.NE, ref = m.ref.NE, usa = h != null ? Math.max(mod, h) : mod; return `<tr><th scope="row">${rotM(m.mes)}</th><td class="num">${dn(mod)}</td><td class="num">${h != null ? dn(h) : "—"}</td><td class="num">${ref ? `${ref.ano} · ${n(ref.fracao * 100, 1)}%` : "—"}</td><td class="num"><b>${dn(usa)}</b> <span class="fraco">${h != null && h > mod ? "histórico" : "modelo"}</span></td></tr>`; }).join("")}
      <tr class="dest"><th scope="row">Trimestre</th><td class="num">${dn(CVC.vendaProduto(mesesEx, POLS.B, false))}</td><td class="num">${dn(hist)}</td><td></td><td class="num"><b>${dn(exVC)}</b></td></tr></tbody></table></div>
      <p class="fraco">Média dos meses ponderada por horas. Venda do trimestre: ${dn(exVB)} pelo bloco inteiro do modelo (λ = 1) e ${dn(exVC)} com a âncora. SE plano de R$ ${n(CV.meta.se, 0)}; números do deck ${rot(CV.meta.deck)} (<code>cv_exemplo.json</code>).</p>
      <div class="nota-b"><strong>Por que fração da folga e não R$.</strong> Em mar/21 o descolamento foi −31,0, menor em R$ que o de mar/26 (−51,5); mas em 2021 o SE estava em R$ 109 (folga pequena) e −31,0 consumiu 52% dela, enquanto em 2026 (SE R$ 302) −51,5 consumiu 21%. Aplicado ao SE de hoje, a fração de 2026 é a que vale. <strong>O ano de referência de cada mês é fixo</strong> para um dado histórico: não depende do SE digitado; só muda quando entra um novo mês realizado (◆ na aba Realizado e deck).</div>` },
    { p: I, t: "Resultado do backtest: as três políticas lado a lado", id: "met-res", h: `<p>Para cada deck e cada trimestre ou semestre que ainda não tinha começado na data do deck, calculamos a compra e a venda de cada política e comparamos com o descolamento que de fato ocorreu. Só entram os casos em que o modelo já tinha histórico do período (${nTri.length} casos de trimestre em ${new Set(nTri.map(c => c.periodo)).size} períodos e ${nSem.length} de semestre em ${new Set(nSem.map(c => c.periodo)).size}). Cada período pesa o mesmo, porque todos os decks erram o mesmo período do mesmo jeito. <strong>Perder</strong> é o realizado ficar abaixo da compra (quem compra perde) ou acima da venda (quem vende perde).</p>
      <div class="filtros-l">${segL("rtipo", [["tri", "Trimestres"], ["sem", "Semestres"]], UI_M.rtipo, "Produto")}${segL("rsub", SUBS, UI_M.rsub, "Submercado")}</div><div data-mres>${htmlTresPoliticas(UI_M.rtipo, UI_M.rsub)}</div>` },
    { p: I, t: "Previsto e realizado, caso a caso", id: "met-casos", h: `<p>Cada linha é um deck (a data em que a cotação foi feita) e um período: o que realmente ocorreu e a compra e a venda que cada política teria cotado naquela data.</p><div data-mcasos>${htmlCasosK()}</div>` },
    { p: I, t: "O que o backtest não prova", h: `<p>Os números acima são bons, mas é preciso dizer, ao comitê e à mesa, em que eles se apoiam:</p><ul class="lista-t">
      ${tagL("Poucos períodos", `Cinco trimestres e três semestres distintos. Cada deck erra o mesmo período do mesmo jeito, então os ${nTri.length} casos de trimestre valem, na prática, 5 observações independentes. Ler como indicação de direção, não como significância estatística.`)}
      ${tagL("Âncora pós-dados", "A regra de venda “Conservador” nasceu de um caso que a mesa trouxe (a venda do T1/27 a R$ 270) e foi testada na mesma amostra em que se mostrou boa. Isso melhora a leitura do passado, mas não é garantia para o futuro: a próxima prova é com os períodos que ainda vão fechar.")}
      ${tagL("SE realizado", "O teste dá ao modelo o SE que de fato ocorreu. Isso isola o erro do modelo, mas o risco de a curva do SE da mesa estar errada <strong>não está no preço</strong> e fica com quem opera.")}
      ${tagL("Sem preço de mercado", "Medimos o ganho ao vencimento contra o descolamento realizado. Não temos preço de mercado para dizer se a banda é competitiva, nem o resultado de sair da posição antes de liquidar.")}
      ${tagL("O custo da cautela", "Quanto mais protegida a venda, mais larga a banda. Uma banda mais larga perde negócios para quem cota mais apertado: o que o backtest não mede é o volume que se deixa de fazer.")}
      ${tagL("A compra do N", "A compra do N perde em mais da metade dos períodos, mas por poucos reais (a perda média e a pior perda estão na tabela do resultado). É um ponto em aberto da política, não um defeito de execução.")}</ul>` },
    { p: I, t: "Como ler a aba Compra e venda", h: `<p>Nada aqui muda a conta da cotação; é só a forma de ver o resultado.</p><ul class="lista-t">
      ${tagL("Curva do SE", "É a entrada (aba Compra e venda ou widget da Mesa). Pode-se informar o SE no ano, no semestre, no trimestre ou no mês; vale o nível mais específico, e os demais períodos do mesmo ano são derivados para fechar a média ponderada por horas.")}
      ${tagL("Cotação por produto", "A tabela principal: uma linha por ano, e em cada célula <b>compra / venda</b> do ano, dos semestres e dos trimestres, com o SE em cinza (e o preço justo, se marcado). Clicar na compra ou na venda abre o descritivo do produto no inspetor (valor de cada ano climático, critério e mês a mês); ▸ mostra os meses. Filtros próprios: NE ou N, descolamento ou PLD implícito, Fechar o ano e Mostrar justo.")}
      ${tagL("Resumo por produto", "NE e N lado a lado, em descolamento e em PLD implícito, por mês, trimestre, semestre ou ano, com “Copiar tabela”. Segue “Fechar o ano” e “Mostrar justo”.")}
      ${tagL("Gráfico e fundamentos", "O descolamento por mês está na aba Compra e venda (gráfico 3; o mês a mês de cada produto, no detalhe); os fundamentos do deck e o realizado (com o ano de referência ◆), na aba Realizado e deck.")}
      ${tagL("Backtest", "“Como essa cotação se saiu no passado”: o mesmo teste deste documento, recalculado para a política escolhida, ou as 3 políticas lado a lado.")}
      ${tagL("Aviso e política", "“Leia antes de usar” fica recolhido no topo da aba; a política tem a âncora como chave e p, α e λ em “Avançado”.")}</ul>
      <h3>Semestres e trimestres fecham o ano</h3><p>O alternador <strong>Fechar o ano</strong> escolhe o que cada semestre, trimestre e mês mostra. Desligado (padrão), é a cotação do período como produto próprio (o que foi testado no backtest e o que se negocia). Ligado, o valor é a <strong>contribuição dele para a cotação do ano</strong>, de modo que a média ponderada por horas dos semestres (e a dos trimestres) reproduz a cotação do ano. A <b>venda</b> do pedaço é a média por horas da venda usada dos meses dele; a <b>compra</b> do pedaço é o valor dele no ano climático que sustenta a compra do ano (o pior).</p>
      ${E ? `<div class="nota-b"><strong>Contribuição não é a cotação do produto sozinho.</strong> Recalculado agora (NE, SE plano de R$ 270 em 2027): a compra do ano de 2027 é ${dn(E.ano)}, com o 1º semestre contribuindo com ${dn(E.s1)} e o 2º com ${dn(E.s2)}; mas o 2º semestre cotado sozinho tem compra de ${dn(E.s2so)}, porque quem negocia só o 2º semestre cota com o pior ano do próprio semestre. O descritivo de cada produto mostra as duas leituras.</div>
      <p><strong>O ano pelos trimestres (indicativo).</strong> No “Conferir o ano” e no descritivo da compra do ano aparece também a compra do ano montada pelos <b>trimestres cotados sozinhos</b> (média por horas): é a conta de quem fecha trimestre a trimestre. No NE 2027 (SE R$ 270), ${dn(E.tri)} contra ${dn(E.ano)} do ano sozinho. Não é a cotação do ano: no backtest, o produto maior cotado sozinho não perdeu mais que a média das peças (D074).</p>` : ""}
      <p><strong>Produto informado abaixo do ano.</strong> Se o SE foi informado só para um semestre, um trimestre ou um mês, o ano não tem preço completo e os produtos completos aparecem pela cotação deles sozinhos; as células sem preço em todos os meses mostram “—”.</p>` },
    { p: I, t: "Política de risco: p, α e λ", h: `<p>Cada lado da cotação usa o mais conservador de dois critérios (método “combinado”). Eles são <strong>política de risco, não ajuste por dado</strong>, e podem ser editados em “Avançado”. A política Conservador usa p = 0,30, α = 10% e λ = 1.</p><ul class="lista-t">
      ${tagL("p (quantil)", "A compra fica no nível que o descolamento supera em (1 − p) dos cenários. Com p = 0,30, a probabilidade de perda tolerada é de cerca de 30% de cada lado. A venda é o espelho.")}
      ${tagL("α e λ (cauda)", "Olha os α piores cenários de cada lado (α = 10%: com seis anos, é o pior ano) e desconta da compra λ vezes a perda média neles. Com λ = 1 a compra vai ao pior ano; com λ pequeno fica perto do justo. É o botão de conservadorismo mais forte.")}
      ${tagL("Por que os dois", "O quantil sozinho deixava a compra no justo quando a distribuição tem muitos valores perto de zero e cauda para baixo (caso típico do NE). A cauda sozinha deixava a venda exposta. O combinado usa o mais conservador em cada lado.")}</ul>
      <div class="eq">compra = mín( quantil<sub>p</sub>, média ) ou média − λ · (média − média dos α piores) · o menor dos dois<br>venda = o espelho · o maior dos dois</div>
      <h3>Exemplo: ${per} do NE</h3><div class="tab-rola livre"><table class="tab"><thead><tr><th>p</th><th>λ</th><th class="num">Compra</th><th class="num">Venda</th><th>Leitura</th></tr></thead><tbody>
      ${[[0.2, 1], [0.3, 1], [0.4, 1], [0.3, 0.5], [0.3, 0.15]].map(([p, l]) => `<tr${p === 0.3 && l === 1 ? ' class="dest"' : ""}><td>${n(p, 2)}</td><td>${n(l, 2)}</td><td class="num">${dn(CVC.cotarLado(NE, "compra", { p, alfa: 0.1, lam: l }))}</td><td class="num">${dn(CVC.cotarLado(NE, "venda", { p, alfa: 0.1, lam: l }))}</td><td>${LEIT[`${p}|${l}`]}</td></tr>`).join("")}</tbody></table></div>
      <p class="fraco">Sobre os ${CV.cenarios.length} anos climáticos do exemplo, sem a âncora (que só mexe na venda). α = 10%. Pouco muda com p; é o λ que decide quanto a compra se afasta do justo.</p>
      <div class="nota-b"><strong>Por que não usar valores “otimizados”.</strong> Há só ${CV.meta.n_cenarios} anos climáticos neste período (${Object.values(CV.meta.n_cenarios_trimestres).join(", ")} nos trimestres de 2027), então α = 10% é exatamente o pior ano e o quantil é uma interpolação entre dois anos. Com tão poucos pontos, ajustar parâmetros por dado seria falsa precisão: preferimos uma política explícita que a mesa entende e pode mudar.</div>` },
    { p: I, t: "O que o preço não cobre", h: `<ul class="lista-t">${tagL("Risco do SE", "O SE é a curva da mesa; o modelo não o projeta nem trata a incerteza dele. Se o SE realizado ficar longe do informado, o descolamento muda (quanto mais alto o SE, mais negativo o descolamento).")}
      ${tagL("Erro do modelo", "A banda é só variabilidade climática mais a âncora no realizado. Nos trimestres de 2026 a faixa do modelo cobriu cerca de 75% a 78% dos realizados, e não inclui o regime do k (trava rasa ou funda no 1º semestre) nem o erro dos insumos do deck. A parcela de erro do modelo não está no preço.")}
      ${tagL("Poucos anos", "Cinco ou seis cenários por período. Quantis e caudas são aproximações grosseiras.")}${tagL("Saída antes do vencimento", "Sem preço de mercado, o resultado de sair da posição antes de liquidar não é medido.")}
      ${tagL("Custos e liquidez", "Comissões, margens de garantia, liquidez e risco de contraparte não entram.")}${tagL("Piso e teto do PLD", "Com o SE perto do piso o descolamento vai a zero; o modelo respeita os limites do ano.")}</ul>
      <p class="fraco">O <strong>swap</strong> fica fora desta versão (no app a interface também está oculta); o cálculo e as decisões D045, D053 e D054 estão registrados abaixo e ele aparece em Próximos passos.</p>` },
    { p: I, t: "Decisões e o motivo de cada uma", h: `<div class="tab-rola alto"><table class="tab quebra-t"><thead><tr><th>ID</th><th>Decisão</th><th>Alternativa descartada</th><th>Por quê</th><th>O que implica</th></tr></thead><tbody>${DECISOES.map(d => `<tr><th scope="row">${d[0]}</th>${d.slice(1).map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="fraco">No hub, a curva do SE é uma só para o descolamento e a compra e venda (o app guarda duas curvas, uma por página).</p>` },
    { p: I, t: "Pré-registros e o caminho até aqui", h: `<p>Cada fase foi escrita <strong>antes</strong> de rodar o teste (seções 41 a 46 do <code>metodologia.md</code> da pesquisa). Os resultados, em ordem:</p>${tec("Ver as fases e o que cada uma mostrou", `<ul class="lista-t">
      ${tagL("Fase 2a", "A cotação só climática (a política da v1) não estava calibrada: com p = 30% e cada período com o mesmo peso, a venda do NE perdeu em cerca de 60% dos períodos e a compra do N em cerca de 73%. O erro é tudo ou nada por período, e o sinal muda com o trimestre (T1 e T3: realizado acima da faixa; T2: abaixo). Critérios inconclusivos: só 4 dos 36 trimestres tinham casos suficientes para calibrar uma parcela de erro.")}
      ${tagL("Fase 2a-bis", "Calibrar o resíduo em torno do preço justo (em R$ ou em fração da folga) reduziu o erro de calibração de cerca de 0,26 para cerca de 0,06 em validação por período; a escala pela folga empatou com o R$ fixo.")}
      ${tagL("Exploração", "Misturar meses entre anos estreitou a distribuição e não ajudou. Cruzar a hidrologia do N alarga a cauda da compra (perda de 23% para 7%) e não mexe na venda, cujo risco é de nível do modelo.")}
      ${tagL("Venda ancorada (seção 44)", "Compor a venda mês a mês com o maior descolamento já realizado levou a perda da venda do NE em trimestres de 27% (λ = 1) para 0% e a largura de 24,3 para 28,9. Regra definida depois de ver os dados, na mesma amostra.")}
      ${tagL("Swap NE × N (seção 46)", "Nenhum dos quatro métodos testados (pareado, cruzado, o mais conservador dos dois e âncora no realizado) atendeu os critérios; a combinação compra pelo cruzado e venda pela âncora zerou as perdas, mas é exploração pós-hoc.")}</ul>`)}` },
    { p: I, t: "Glossário da compra e venda", h: `<dl class="glos">${[["Descolamento (d)", "PLD do submercado (NE ou N) − PLD do SE, médio no período e ponderado por horas. Em R$/MWh."], ["Preço justo", "Média do descolamento entre os anos climáticos, com a curva do SE da operação. É a referência; o foco da cotação é a banda."], ["Cotação", "O par de preços de compra e de venda do produto, com a política de risco."], ["Compra / venda", "Comprar a P é receber o descolamento e pagar P; vender a P é pagar o descolamento e receber P."], ["Banda", "O intervalo entre a compra e a venda de um produto. Sua largura é a venda menos a compra."], ["Perda (backtest)", "Quem compra perde quando o realizado fica abaixo do preço de compra; quem vende, quando fica acima do preço de venda."], ["Ano climático", "Um ano histórico usado como cenário de vento, sol e chuva."], ["p", "Probabilidade de perda tolerada em cada lado; define o quantil da compra e da venda."], ["α e λ", "α é a fatia dos piores cenários observada; λ é a fração da perda média nessa fatia descontada do preço."], ["Conservador", "A política da mesa: λ = 1 nos dois lados (compra no pior ano) e venda ancorada no realizado."], ["Âncora no realizado", "Regra que impede a venda de ficar abaixo do maior descolamento já realizado no mesmo mês do calendário (em fração da folga)."], ["Folga", "SE − piso do PLD do ano: o quanto o preço do SE tem para descolar."], ["Ano de referência", "O ano em que um mês do calendário consumiu a menor fração da folga; sustenta a venda pelo histórico."], ["Contribuição para o ano", "O valor de um semestre, trimestre ou mês na cotação do ano, de modo que os pedaços reproduzam o preço do ano. Não é a cotação do pedaço negociado sozinho."], ["Largura", "Distância entre a venda e a compra."], ["Perna", "Um lado do swap: submercado, período, curva de SE e volume."], ["Swap", "Troca de duas pernas, entre submercados ou entre períodos."], ["Política de risco", "O conjunto de parâmetros que define o conservadorismo da cotação. É decisão da mesa."]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>` },
    // ---------------- parte II · descolamento (metodologia.html) ----------------
    { p: II, t: "Em uma tela: como o descolamento é calculado", h: `<p class="lead">O modelo estima quanto o PLD do Nordeste e do Norte fica abaixo do PLD do Sudeste, mês a mês, a partir da curva do SE informada pela mesa e dos insumos físicos do último deck do NEWAVE (modelo ${esc(D.meta.versao)}, deck ${rot(D.meta.deck)}, dados horários até ${dataBr(D.meta.dados_ate)}, horizonte ${horiz()}, piso ${n(D.meta.piso, 2)} e teto ${n(D.meta.teto, 2)} R$/MWh).</p>
      <div class="fluxo4"><div><span class="n">1 · Insumos</span><b>Curva do SE e deck</b>O SE vem da mesa, nunca do NEWAVE. Do deck vêm só os insumos físicos: renovável, carga e limites de intercâmbio.</div><div><span class="n">2 · Quando trava</span><b>Chance de o NE/N travar</b>Em cada hora, a chance de a energia do NE/N ficar presa (sem conseguir ir ao SE), pela sobra física da região.</div>
        <div><span class="n">3 · Quanto descola</span><b>Intensidade k</b>Quando trava, o preço do NE/N cai uma fração k da distância entre o SE e o piso do PLD.</div><div><span class="n">4 · Preço justo</span><b>Média dos anos climáticos</b>Cada ano histórico é um cenário de vento, sol e chuva. O preço justo é a média; a faixa vai do pior ao melhor ano.</div></div>
      <div class="eq">descolamento do mês = − média das horas de [ chance de travar × k × máx(SE da hora − piso, 0) ]</div>` },
    { p: II, t: "Passo a passo do modelo", h: [
      ["Dados e corte de informação", "O modelo aprende com o histórico horário do DESSEM (geração, carga, fluxos e restrições de intercâmbio) e com o PLD horário, desde 2021. Para um deck do mês D, só entram dados até o fim do mês D−2: é o que existia de fato na data do deck. Do NEWAVE não se usa o preço, só os insumos de planejamento (carga, geração renovável, limites).",
        `<ul class="lista-t">${tagL("Fontes", "CCEE: resultados diários do DESSEM (<code>PDO_SIST</code>, <code>PDO_RESTOPER</code>), PLD horário, decks NEWAVE (<code>SISTEMA.DAT</code>, <code>AGRINT.DAT</code>). ONS: corte de geração (diagnóstico).")}${tagL("Corte", "Treino e perfis com horas anteriores ao início do mês D−1. Testes automatizados verificam que a previsão de um deck não muda quando se alteram dados posteriores a D−2.")}${tagL("PLD", "PLD = CMO limitado ao piso e ao teto do ano. Descolamento = PLD do submercado − PLD do SE.")}</ul>`],
      ["Por que o NE e o N descolam: dois regimes", "No <strong>1º semestre</strong> (período úmido) sobra energia no Norte e no Nordeste juntos, e o que trava é o tronco de transmissão N/NE→SE: N e NE descolam juntos. No <strong>2º semestre</strong> (safra dos ventos) o Nordeste sozinho exporta perto do limite e trava o limite de exportação do NE. Por isso o modelo é ajustado separadamente para cada semestre (aba Física e desempenho › 2 e 3).", ""],
      ["Chance de travar", "Para cada hora, o modelo estima a probabilidade de o NE (e o N) estar descolado, a partir de duas medidas físicas: quanto sobra de energia no N+NE e quão perto o NE está do limite de exportação. Quanto mais sobra e menor a folga, maior a chance.",
        `<div class="eq">P(trava<sub>h</sub>) = logística( β<sub>0</sub> + β<sub>1</sub>·sobra N+NE<sub>h</sub> + β<sub>2</sub>·margem de exportação NE<sub>h</sub> )</div><ul class="lista-t">${tagL("Medidas", "feature 1 (sobra N+NE) e feature 2 (margem de exportação do NE); como se calculam e de onde vem cada termo: passo 5.")}${tagL("Ajuste", "regressão logística por semestre e por submercado, variáveis padronizadas, horas desde jan/2024 até D−2. Alvo: hora com descolamento maior que R$ 1/MWh.")}</ul>`],
      ["Intensidade quando trava (k)", "Quando trava, o preço do NE/N não vai necessariamente ao piso. O k mede quanto da distância entre o SE e o piso é perdida: k = 1 significa NE no piso; k = 0,4 significa que caiu 40% do caminho. Na versão atual, cada ano climático usa o k observado naquele mesmo ano e semestre (k pareado), porque anos de muita sobra travam fundo e anos de pouca sobra travam raso.",
        `<div class="eq">k = média, nas horas travadas, de clip( (SE − PLD<sub>sub</sub>) ÷ (SE − piso), 0, 1 )</div><ul class="lista-t">${tagL("Pareado", "para o cenário do ano a e semestre s: k do mesmo ano e semestre, desde 2021, se o semestre estiver completo até D−2, tiver pelo menos 50 horas travadas e folga média (SE − piso) de pelo menos R$ 50/MWh nessas horas.")}${tagL("Reserva", "quando o ano não é elegível: média do semestre nas horas de treino desde 2024.")}</ul>`],
      ["O balanço físico: de onde vêm as duas medidas", "As duas medidas do passo 3 saem do mesmo balanço: o que o NE e o N geram menos o que consomem. A <strong>feature 1 (sobra N+NE)</strong> mede quanto os dois submercados juntos precisam escoar pelo tronco N/NE→SE. A <strong>feature 2 (margem de exportação)</strong> mede quão perto o NE está do limite de exportação: quando positiva, a sobra renovável do NE passa do que o limite deixa sair. Térmica fica fora das duas (é despacho, não insumo).",
        `<div class="eq">sobra do NE = renovável NE − carga NE · sobra do N = renovável N + hidráulica N − carga N<br>feature 1 (sobra N+NE) = sobra do NE + hidráulica NE + sobra do N · feature 2 (margem de exportação NE) = sobra do NE − limite de exportação do NE</div>
        <p>Cada termo vem de um lugar no treino (horas realizadas) e de outro na projeção (cada ano climático). Em MW, hora a hora.</p>
        <div class="tab-rola livre"><table class="tab quebra-t"><thead><tr><th>Termo</th><th>No treino (realizado)</th><th>Na projeção (cenário)</th><th>Entra em</th></tr></thead><tbody>${[["Renovável do NE", "DESSEM, balanço do NE", "perfil horário do ano climático × nível do deck (sem correção de viés)", "1 e 2"], ["Carga do NE", "DESSEM, balanço do NE", "perfil do ano climático × carga do deck × viés da carga", "1 e 2"], ["Hidráulica do NE", "DESSEM, balanço do NE", "perfil médio por hora do ano mais recente no mesmo mês (igual em todos os cenários)", "1"], ["Renovável do N", "DESSEM, balanço do N", "a do próprio ano climático", "1"], ["Hidráulica do N", "DESSEM, balanço do N", "a do próprio ano climático", "1"], ["Carga do N", "DESSEM, balanço do N", "perfil do ano climático × carga do deck × viés da carga", "1"], ["Limite de exportação do NE", "limite superior da restrição de exportação do NE no DESSEM", "<code>AGRINT.DAT</code> do deck, para o mês", "2"], ["Térmica", "DESSEM (fora do cálculo)", "fora do cálculo", "nenhuma"]].map(r => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join("")}</tbody></table></div>
        <div class="nota-b"><strong>Testado, não adotado.</strong> A hidráulica do NE entra na feature 1, mas não na feature 2. Somá-la à margem foi testado (D037, 21/10/2026): melhora o ajuste no histórico (a AUC do NE no 2º semestre sobe de 0,90 para 0,93), mas piora a previsão: o erro médio do NE nos trimestres de 2026 vai de 10,4 para 10,7 e, mesmo com a hidráulica realizada do mês, piora (11,7 só na margem; 15,7 nas duas medidas). Usar a hidráulica do NE do próprio ano climático, como a do N, também piorou (14,6). A definição fica como está.</div>`],
      ["Cenários climáticos", "Cada ano histórico disponível (desde 2021) é um cenário: a forma horária de vento, sol, carga e a hidrologia do Norte daquele ano, com a renovável e a carga do NE e do N levadas ao nível projetado pelo deck para o mês-alvo. Todos os anos têm o mesmo peso.",
        `<ul class="lista-t">${tagL("Renovável NE", "perfil horário do ano × nível do deck para o mês (sem correção de viés).")}${tagL("Carga", "perfil horário do ano × carga do deck para o mês.")}${tagL("Hidráulica", "N: a do próprio ano climático. NE: perfil do ano mais recente.")}${tagL("Limite", "limite de exportação do NE do <code>AGRINT.DAT</code> do deck para o mês.")}</ul>`],
      ["Do SE mensal ao SE de cada hora", "O SE da mesa é mensal; o descolamento depende do SE em cada hora, porque o NE trava mais em umas horas que em outras. O modelo distribui o SE do mês pelas horas com o perfil médio do SE (preço da hora ÷ preço do mês) daquele mês do calendário. Em nenhuma hora o descolamento pode levar o NE abaixo do piso.",
        `<div class="eq">d<sub>mês</sub> = − Σ<sub>h</sub> c<sub>h</sub> · máx( SE · perfil<sub>h</sub> − piso, 0 ), c<sub>h</sub> = (soma de P(trava)·k nas horas h) ÷ horas do mês</div><p>Os c<sub>h</sub> e o perfil não dependem do SE; por isso o hub recalcula o modelo exato para qualquer curva digitada (<code>descolamento_conta.js</code>, sem alteração). Perfil do SE: média de 2021 até D−2 por mês do calendário e hora. Piso: o do ano do deck.</p>`],
      ["Do mês ao produto: preço justo e faixa", "O preço justo de um produto (trimestre, semestre, ano) é a média dos meses ponderada pelas horas, com cada mês já sendo a média dos anos climáticos. A faixa é o cenário mais e o menos descolado, com cada ano climático agregado no produto inteiro.",
        `<ul class="lista-t">${tagL("Justo", "média dos cenários em cada mês, depois média ponderada por horas dos meses.")}${tagL("Faixa", "mínimo e máximo entre cenários, só com anos climáticos presentes em todos os meses do produto.")}${tagL("Ano parcial", "o ano climático mais recente só cobre os meses até D−2. Ele entra no justo nos meses que tem e fica fora da faixa de produtos que incluem meses sem ele; por isso o justo pode diferir um pouco da média simples dos anos completos.")}</ul>
        <p><strong>Exemplo, recalculado agora:</strong> T1/2027, SE de R$ 200/MWh, deck ${rot(D.meta.deck)}. Cada célula é o descolamento do NE (R$/MWh) do mês naquele ano climático (passos 3 a 7).</p>${exemploT1200()}
        <p>Justo do mês = média dos anos (mesmo peso); justo do trimestre = média dos meses ponderada pelas horas; faixa = cada ano agregado no trimestre do mesmo jeito (última coluna), do mais ao menos descolado. O inspetor de cada célula da aba Descolamento mostra esse detalhe para a curva digitada.</p>`],
      ["A curva do SE na página", "O trader informa o SE no nível em que tiver preço: ano, semestre, trimestre ou mês. Vale o mais específico; os períodos não informados são derivados para fechar a média do nível acima, ponderada por horas. Dentro de cada período sem preço próprio, a curva é plana (opcionalmente, com a sazonalidade média do SE, que é instável entre anos).",
        `<div class="eq">SE dos períodos livres = ( SE do pai × horas do pai − Σ SE dos informados × horas ) ÷ horas dos livres</div><p>Exemplo: ano = 200 e 1º semestre = 250 dão 2º semestre ≈ ${(() => { const a = C.PER.find(z => z.y === 2027); return a ? n(comCurva({ A2027: 200, "S2027-1": 250 }, x => x.agregar(a.S[1].meses).se), 1) : "150,8"; })()} (recalculado para 2027). A forma da curva importa: com a mesma média anual de 200, uma curva mais alta no 1º semestre aumenta o descolamento do ano, porque é nesse semestre que o NE mais trava.</p>`]]
      .map(([t, x, d], i) => `<div class="passo-d"><span class="n">${i + 1}</span><div><h3>${t}</h3><p>${x}</p>${d ? tec("Detalhe técnico", d) : ""}</div></div>`).join("") },
    { p: II, t: "O modelo funciona? As alternativas da comparação", h: `<p>Teste do passado: para cada deck antigo, o modelo é treinado só com o que existia naquela data e prevê os trimestres e semestres seguintes. O SE realizado entra como a curva da mesa, para isolar o erro do modelo do erro da curva do SE. Para saber se o erro é bom ou ruim, o modelo é comparado, nos mesmos casos e com as mesmas informações, com três alternativas que não usam a física do modelo. <strong>Resultado:</strong> erro médio de R$ ${n(mT.eam_NE, 1)}/MWh por trimestre do NE em 2026; os gráficos, a comparação e o caso a caso estão na aba <a href="#nen/fisica">Física e desempenho › 7</a>.</p>
      <ul class="lista-t">${tagL("Assumir zero", "Prever que não haverá descolamento: o PLD do NE e do N igual ao do SE em todos os meses. É a referência mínima, o que se faria sem modelo e sem olhar o histórico. O erro dela é sempre o próprio descolamento realizado.")}
      ${tagL("Repetir o ano anterior", "Para cada mês, pega o mesmo mês do último ano já realizado na data do deck, mede quanto o NE descolou como fração da distância entre o SE e o piso, e aplica essa fração ao SE informado.")}
      ${tagL("Climatologia estatística", "A mesma ideia, usando todos os anos disponíveis desde 2021, cada um como um cenário: preço justo = média dos anos, faixa = do menor ao maior. É a alternativa probabilística: usa o comportamento histórico, mas não a física (sobra, limites, chance de travar).")}</ul>
      ${tec("Como a climatologia estatística é calculada, com um exemplo", `<div class="eq">fração do ano a = descolamento do mês em a ÷ (SE do mês em a − piso de a), limitada a [−1, 0]<br>cenário do ano a = fração do ano a × (SE informado − piso)</div>
        <ul class="lista-t">${tagL("Anos", "O mesmo mês do calendário em cada ano desde 2021, só os já realizados até D−2 (o último mês completo na data do deck).")}${tagL("Filtro", "Fica de fora o ano em que, naquele mês, o SE ficou a menos de R$ 20/MWh do piso: com o SE no piso o preço não tem como descolar e a fração não tem significado.")}${tagL("Produto", "Preço justo: média dos anos em cada mês, depois média dos meses ponderada por horas, como no modelo. Faixa: o menor e o maior valor entre os anos em cada mês, também ponderados por horas (dá uma faixa igual ou mais larga que a do modelo, o que favorece a alternativa na comparação de cobertura).")}</ul>${climatologiaEx()}`)}` },
    { p: II, t: "Limitações conhecidas e como usar o preço", h: `<ul class="lista-t">${tagL("Regime do k", "Há anos em que o NE vai ao piso quando trava (2025) e anos em que trava raso (início de 2026). O k vem do passado e não antecipa o regime. É a maior fonte de erro do 1º semestre.")}
      ${tagL("Forma do SE", "O vale do SE ao meio-dia vem se aprofundando com a micro e minigeração solar; o perfil médio do modelo é mais achatado. Corrigir isso melhora alguns trimestres e piora o 1º trimestre, ainda sem explicação conclusiva.")}
      ${tagL("Insumos do deck", "O modelo herda o erro das projeções do deck. Em 2026 os decks projetaram mais renovável no NE do que a efetiva (a expansão virou corte de geração).")}
      ${tagL("Treino curto", "O descolamento do 1º semestre só entra no treino a partir de 2025; decks anteriores previam zero nesse semestre.")}
      ${tagL("Hidráulica do NE", `Em todos os cenários vale o perfil do ano mais recente daquele mês, não uma variável do ano climático. Testar outras fontes não ajudou (itens 24 e 25), mas o nível muda de ano para ano; ele é acompanhado na aba <a href="#nen/realizado">Realizado e deck › 3</a> (erro médio dos últimos ${D.hidr_ne.janela} meses: ${n(D.hidr_ne.resumo.eam_ultimos_pct, 1)}%, gatilho ${n(D.hidr_ne.gatilho_pct, 0)}%).`)}
      ${tagL("Amostra", "Poucos trimestres realizados com descolamento. Diferenças menores que cerca de R$ 1/MWh entre versões não são conclusivas.")}</ul>
      <div class="nota-b"><strong>Como usar:</strong> a faixa representa a variabilidade climática (os anos históricos), não um intervalo de confiança completo; ela não inclui o risco de regime do k nem o erro dos insumos do deck. No 1º semestre, considere o risco de o ano travar mais raso ou mais fundo do que a média histórica.</div>` },
    { p: II, t: "Histórico de rodadas", id: "met-rod", h: `<p>Como a visão do modelo mudou de um deck para o outro. Para comparar só o que vem do deck e dos dados novos, cada rodada é calculada com a mesma curva de referência: SE plano em R$ ${n(ROD[0].se_ref, 0)}/MWh.</p><div data-mrod></div>
      <div class="tab-rola livre"><table class="tab">${rodCab}<tbody>${HR.slice(0, 3).map(rodLin).join("")}</tbody></table></div>
      ${tec(`Rodadas anteriores (${HR.length - 3})`, `<div class="tab-rola livre"><table class="tab">${rodCab}<tbody>${HR.slice(3).map(rodLin).join("")}</tbody></table></div>`)}
      <p class="fraco">Rodadas reconstruídas (em cinza) mostram como a versão vigente teria visto cada deck do passado; não são o que foi publicado na época. A partir da primeira rodada publicada, cada deck novo acrescenta uma linha. Quando a versão do modelo muda, a linha marca a mudança de método.</p>
      ${MARC.length ? `<div class="nota-b">${MARC.map(m => `<strong>Degrau em ${rot(m.deck)} (◆ na tabela).</strong> O salto de ${rot(m.deck_antes)} para ${rot(m.deck)} (NE 2027: ${ne27(m.deck_antes)} → ${ne27(m.deck)}) não é erro nem mudança de deck: com o deck de ${rot(m.deck_antes)} o ${SEMN[m.regime]} tinha só ${n(m.horas_antes, 0)} horas de NE descolado no treino (o mínimo é ${n(m.minimo, 0)} por classe), a chance de travar ficava vazia e o modelo previa zero; com o de ${rot(m.deck)} (dados até ${rot(m.dados_ate)}) o treino passou a ter ${n(m.horas, 0)} horas e o ${SEMN[m.regime]} passou a ser treinado.`).join("<br><br>")}<br><br>Sempre que um regime ganha dado pela primeira vez, a regra do mínimo cria um degrau assim. Não há evidência de erro que justifique mudar a regra.</div>` : ""}` },
    { p: II, t: "Versões do modelo e o que foi testado", h: `<div class="tab-rola livre"><table class="tab quebra-t"><thead><tr><th>Versão</th><th>Data</th><th>O que mudou</th><th>Por quê</th></tr></thead><tbody>
      <tr><th scope="row">v2 original</th><td>15/10/26</td><td>Modelo estrutural horário: chance de travar por regime, k por regime, cenários climáticos; renovável do NE do deck corrigida pelo viés médio dos últimos 12 meses.</td><td>Ponto de partida acordado para os testes isolados.</td></tr>
      <tr><th scope="row">v2.1</th><td>15/10/26</td><td>Renovável do NE = projeção do deck sem correção de viés.</td><td>A correção de viés piorava a previsão; erro médio do NE nos trimestres de 2026 caiu de 21,6 para 15,9.</td></tr>
      <tr class="dest"><th scope="row">v2.2 (vigente)</th><td>16/10/26</td><td>k pareado com o ano climático (k do mesmo ano e semestre do cenário, desde 2021).</td><td>Anos de muita sobra travam fundo e anos de pouca sobra, raso; erro médio 15,9 → 15,0 e CRPS 14,2 → 11,6.</td></tr></tbody></table></div>
      <h3>O que foi testado depois da v2.2 e não entrou</h3><p>Cada ideia foi testada isolada, contra a v2.2, com o critério de aceite definido antes de ver o resultado. Vários testes melhoram um período e pioram outro; nenhum superou a v2.2 de forma robusta e sem troca entre trimestres.</p>
      <div class="tab-rola livre"><table class="tab quebra-t"><thead><tr><th>Tema</th><th>O que foi testado</th><th>O que se aprendeu</th></tr></thead><tbody>${[["Insumos do NE", "Limite de exportação pelo observado; cenários de expansão renovável; descontar o corte de geração", "O erro de 2026 veio da renovável projetada pelos decks, que não se corrige com o histórico; o limite não é a alavanca."], ["Hidráulica do NE", "Somada à margem de exportação; com a média realizada do mês; do próprio ano climático, como a do N", "Todas pioram a previsão (2026: 10,4 → 10,7 a 15,7). O modelo lê mais hidráulica como mais trava, e na realidade não travou mais; a do próprio ano abre a faixa 2,6 vezes. Tema encerrado."], ["Hidrologia e treino", "Hidrologia do N combinada entre anos; peso maior para anos recentes; treino desde 2021", "Neutros ou com troca entre anos: melhoram 2026 e pioram 2025, ou o contrário."], ["Intensidade (k)", "k por hora do dia; pela margem física; por trimestre; pela sobra do N+NE", "O k depende de o ano travar raso ou fundo. O k pela sobra acerta o 1º semestre pelo motivo físico e é o candidato em destaque."], ["Forma horária do SE", "Perfil dos anos recentes; perfil pela carga líquida do SE; perfil com peso por recência", "A curva do SE de 2026 é mais funda que a histórica; corrigir melhora 2º a 4º trimestres e piora o 1º."], ["Mês corrente", "Preço do DECOMP no mês do deck", "O DECOMP não sinaliza bem o descolamento quando o modelo já tem histórico; o mês corrente precisa de outra dinâmica."]].map(r => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("")}</tbody></table></div>
      <div class="nota-b"><strong>Candidato em destaque · 7d-1S:</strong> k do 1º semestre em função da sobra N+NE (muita sobra, trava funda; pouca sobra, trava rasa). Acerta a intensidade do 1º semestre pelo motivo físico, mas piora o 2º trimestre de 2026. Roda em paralelo como modelo-sombra e será reavaliado com o 1º semestre de 2027, com critério registrado antes: melhora maior que R$ 0,5/MWh no NE do 1º semestre, sem piorar nenhum trimestre nem o N.</div>` },
    { p: II, t: "Glossário do descolamento", h: `<dl class="glos">${[["Descolamento", "PLD do submercado (NE ou N) − PLD do SE. Negativo quando o NE/N fica abaixo do SE."], ["PLD implícito", "SE + descolamento: o PLD do NE/N que o modelo prevê para a curva do SE informada."], ["Trava", "Hora em que a energia do NE/N não consegue chegar ao SE (tronco N/NE→SE ou limite de exportação do NE no limite) e o preço separa."], ["k", "Intensidade: fração da distância entre o SE e o piso que o NE/N perde quando trava (0 a 1)."], ["Sobra", "Energia renovável e hidráulica acima da carga da região. Sobra NE = renovável − carga do NE."], ["Feature 1 (sobra N+NE)", "Sobra do NE + hidráulica do NE + sobra do N, sem térmica: quanto os dois submercados precisam escoar pelo tronco."], ["Feature 2 (margem de exportação)", "Sobra do NE − limite de exportação do NE. Positiva: a sobra renovável do NE passa do limite."], ["Folga até o limite", "Limite de exportação do NE − sobra do NE (a margem de exportação com o sinal trocado). Quanto menor, mais o NE trava."], ["Ano climático", "Um ano histórico usado como cenário de vento, sol, carga e hidrologia."], ["Preço justo", "Média dos cenários climáticos, ponderada por horas nos produtos."], ["Faixa", "Cenário mais e menos descolado; mede a variabilidade climática."], ["Piso", "Limite inferior do PLD no ano. O descolamento nunca leva o NE/N abaixo dele."], ["D−2", "Último mês completo de dados disponível na data do deck do mês D."], ["CRPS", "Erro da distribuição prevista (faixa e preço justo juntos); quanto menor, melhor. Em R$/MWh."], ["Cobertura", "Fração dos casos em que o realizado ficou dentro da faixa (tolerância de R$ 1/MWh)."]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>` },
    { p: "Fim", t: "Próximos passos", h: `<p>O registro do que vem depois, como nas duas páginas do app (nada disto está implementado).</p>
      <h3>Na página do descolamento</h3><div class="fluxo4"><div><b>Curvas de compra e de venda</b>Preço de compra e de venda do descolamento em torno do preço justo, por produto, a partir da distribuição dos cenários e do erro histórico do modelo, com backtest de resultado (PnL). Depende de alinhar com a mesa como o produto é negociado.</div>
        <div><b>Descolamento do Sul</b>Física própria do Sul (descola para cima, no horário solar), com o mesmo desenho: entrada pela curva do SE e faixa por cenário climático.</div>
        <div><b>Comparar versões do modelo</b>Mostrar lado a lado a versão vigente (v2.2) e candidatas rodando em paralelo como modelo-sombra, a começar pelo 7d-1S (k do 1º semestre pela sobra N+NE), com o histórico de acerto de cada uma a cada deck.</div>
        <div><b>Mês corrente e atualização automática</b>Precificar o mês corrente com informação do próprio mês (revisões do DECOMP/DESSEM, realizado parcial) e atualizar a página a cada deck novo, sem passo manual.</div></div>
      <h3>Na página de compra e venda</h3><div class="fluxo4"><div><b>Descolamento do Sul</b>Física própria do Sul (descola para cima, no horário solar), com o mesmo desenho: entrada pela curva do SE e faixa por cenário climático.</div>
        <div><b>Cálculo do mês corrente</b>Precificar o mês corrente com informação do próprio mês (revisões do DECOMP/DESSEM, realizado parcial).</div>
        <div><b>Swap</b>SE × NE e SE × N já têm o cálculo (cotação do descolamento deslocada pela diferença de SE, com curva e volume por perna); NE × N segue em teste. Ainda embrionário: voltar ao tema para fechar a estrutura do NE × N e validar o swap temporal.</div></div>
      <p class="fraco">Documentação completa, registro de todos os testes e código: repositório da pesquisa <code>pricing-descolamento-analytics</code> (<code>docs/metodologia.md</code>).</p>` },
  ];
}
let CAPS = null;
function abaMetodologia(el) {
  const caps = capitulosMet(); CAPS = caps;
  let parte = null;
  const ind = caps.map((c, i) => `${c.p !== (caps[i - 1] || {}).p ? `<span class="parte">${c.p === "Fim" ? "Fim" : `Parte ${c.p === "Compra e venda" ? "I" : "II"} · ${c.p}`}</span>` : ""}<a href="#nen/metodologia" data-cap="${i + 1}"><span>${i + 1}</span>${esc(c.t)}</a>`).join("");
  el.innerHTML = `<div class="doc"><nav class="doc-ind" aria-label="Capítulos da metodologia">${ind}</nav><article class="doc-art">
    ${caps.map((c, i) => { const cab_ = c.p !== parte ? `<h2 class="doc-parte">${c.p === "Fim" ? "Para fechar" : c.p === "Compra e venda" ? "Parte I · Compra e venda do descolamento" : "Parte II · O modelo do descolamento"}<small>${c.p === "Compra e venda" ? "como saem os preços de compra e de venda e como eles se saíram (compra_venda_metodologia do app)" : c.p === "Descolamento" ? `como o descolamento do NE e do N é calculado · modelo ${esc(D.meta.versao)} (metodologia do app)` : "o que o app registra como próximos passos"}</small></h2>` : ""; parte = c.p;
      return `${cab_}<section class="cartao cap" id="cap-${i + 1}"${c.id ? ` data-cid="${c.id}"` : ""}>${cab(i + 1, esc(c.t))}${c.h}</section>`; }).join("")}</article></div>`;
  // índice que acompanha a rolagem
  const links = [...el.querySelectorAll(".doc-ind a")], secs = [...el.querySelectorAll(".cap")];
  const marcar = () => { let at = 0; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < 140) at = i; }); links.forEach((a, i) => a.setAttribute("aria-current", String(i === at))); };
  const onScroll = () => { if (!el.isConnected) { removeEventListener("scroll", onScroll); return; } marcar(); };
  addEventListener("scroll", onScroll, { passive: true }); marcar();
  links.forEach(a => a.addEventListener("click", e => { e.preventDefault(); document.getElementById("cap-" + a.dataset.cap).scrollIntoView({ behavior: "smooth", block: "start" }); }));
  // seções interativas
  const res = el.querySelector("[data-cid=met-res]"), cas = el.querySelector("[data-cid=met-casos]");
  res.addEventListener("click", e => { const b = e.target.closest("[data-nv=rtipo],[data-nv=rsub]"); if (!b) return; UI_M[b.dataset.nv] = b.dataset.v;
    res.querySelectorAll(`[data-nv="${b.dataset.nv}"]`).forEach(x => x.setAttribute("aria-pressed", String(x === b))); res.querySelector("[data-mres]").innerHTML = htmlTresPoliticas(UI_M.rtipo, UI_M.rsub); });
  const pintaK = () => { cas.querySelector("[data-mcasos]").innerHTML = htmlCasosK(); paineisK(cas.querySelector("[data-kmult]")); };
  cas.addEventListener("click", e => { const b = e.target.closest("[data-nv=ktipo],[data-nv=ksub]"); if (!b) return; UI_M[b.dataset.nv] = b.dataset.v; if (b.dataset.nv === "ktipo") { UI_M.kper = null; UI_M.kdeck = ""; } pintaK(); });
  cas.addEventListener("change", e => { const t = e.target.dataset.kf; if (!t) return; if (t === "p") UI_M.kper = e.target.value; else if (t === "d") UI_M.kdeck = e.target.value; else if (t === "perda") UI_M.kperda = e.target.checked; else UI_M.kjusto = e.target.checked; pintaK(); });
  paineisK(cas.querySelector("[data-kmult]"));
  const R = D.historico_rodadas, anos = ["2027", "2028", "2029"], cores = ["var(--acc)", "var(--ink-2)", "var(--s3)"];
  Q.grafico(el.querySelector("[data-mrod]"), { xs: R.map(r => r.deck), rotX: rot, h: 220, titulo: "Descolamento do NE por ano ao longo dos decks", casas: 1, fmtY: v => n(v, 0),
    series: anos.map((a, k) => ({ nome: `NE ${a}`, cor: cores[k], v: R.map(r => r.anos[a] ? r.anos[a].NE : null), pontos: true })), refs: [{ v: 0 }] });
  ligarRecolhidos(el);
}
/* ---------------- widget da Mesa: anos nas linhas, produtos (ano, semestres, trimestres) nas colunas ----------------
 * Mesma curva (ST, o mesmo localStorage) e mesmas contas da página: digitar aqui muda a página do Pricing e vice-versa.
 * ▸ em cada ano abre os 12 meses como campos. Embaixo da curva, na MESMA tabela (colunas alinhadas), a cotação por produto
 * do submercado escolhido, como o NEN-2 do terminal: uma linha por ano, compra em cima e venda embaixo, todos os produtos
 * (inclusive os derivados da curva); o ▸ do ano abre também os meses da cotação. */
const ABERTOS_W = new Set();
/** produto de um campo da curva: A2027 = ano, S2027-1 = 1º semestre, T2027-3 = 3º trimestre, M2027-05 = mês */
function prodDaChave(k) {
  if (k[0] === "M") { const m = k.slice(1); return { rot: rotM(m), meses: [m], k }; }
  const y = +k.slice(1, 5), a = C.PER.find(z => z.y === y); if (!a) return null;
  if (k[0] === "A") return { rot: a.rot, meses: a.meses, k: a.k };
  const i = +k.slice(6) - 1, z = k[0] === "S" ? a.S[i] : a.T[i];
  return z ? { rot: z.rot, meses: z.meses, k: z.k } : null;
}
function widgetPricing(corpo, ctx) {
  const sub = Q.selecao(ctx.wid, { sub: "NE" }, ctx.gp).sub === "N" ? "N" : "NE";
  // teste: o widget na Mesa em visão Completa (12 meses sempre abertos, em colunas, como a visão Completa do Pricing).
  // VX = false volta à Compacta (meses sob os trimestres, abrindo ano a ano).
  const VX = true;
  ctx.acoes(`<span class="rot-seg">compra · venda de</span>${Q.seletor(ctx.wid, "sub", SUBS, sub, "Submercado da compra e venda")}`);
  corpo.innerHTML = `<div class="wg-barra"><label class="rot-seg">Todos os anos com R$ <input type="text" class="campo cel curto" data-wtodos inputmode="decimal" placeholder="250" aria-label="SE de todos os anos (R$/MWh)"></label>
      <button type="button" class="btn mini" data-wacao="todos">Preencher todos os anos</button><button type="button" class="btn mini" data-wacao="limpar">Limpar</button>
      <span class="seg mini" role="group" aria-label="Sazonalidade do SE">${[["plana", "Plana"], ["hist", "Sazonal histórica"]].map(([v, t]) => `<button type="button" data-wsaz="${v}" aria-pressed="${ST.saz === v}">${t}</button>`).join("")}</span></div>
    <div class="wg-rola${VX ? " cvx-rola" : ""}"><table class="tab wnen ${VX ? "cvx" : "cvg"}">${VX ? `<colgroup><col class="c-rot"><col class="c-ano"><col span="18"></colgroup>` : COLG}<thead>${cab2("SE R$/MWh", VX)}</thead><tbody></tbody><tbody class="wcot"></tbody></table></div>
    <p class="wg-dica">Curva: digitado em negrito; em cinza e inteiro, o derivado (vale o nível mais específico) · ${VX ? "os 12 meses ficam abertos, em colunas" : "▸ meses sob os trimestres"} · Enter desce um ano, Tab ao lado, Esc desfaz · cole do Excel (linhas = anos). Cotação: compra em cima, venda embaixo, alinhada ao produto; clique para o detalhe.</p>`;
  const tb = corpo.querySelector(".wnen").tBodies[0], tc = corpo.querySelector(".wnen").tBodies[1];
  // cotação por produto (como o NEN-2 do terminal): mesmas colunas da curva, uma linha por ano do submercado escolhido,
  // compra em cima e venda embaixo; todos os produtos, inclusive os derivados da curva
  const celCot = (P, x, cls) => { if (!P.meses.length) return `<td class="num wq fora ${cls}"><span class="fraco" data-dica="Fora do horizonte do deck">·</span></td>`; if (x.vazio) return `<td class="num wq ${cls}"><span class="fraco">—</span></td>`;
    const c = x.cotarProduto(P.meses, sub); if (!c) return `<td class="num wq ${cls}"><span class="fraco">—</span></td>`;
    return `<td class="num wq ${ST.ent[P.k] != null ? "inf" : "der"} ${cls}" ${Q.item(itemCotacao(P, sub, "compra"))} data-dica="${sub} ${esc(P.rot)}: comprar até ${dn(c.compra)} · vender a partir de ${dn(c.venda)}"><b>${dn(c.compra)}</b><small>${dn(c.venda)}</small></td>`; };
  const mesCot = x => (p, i, dentro) => { if (!dentro || x.vazio) return ""; const c = x.cotarProduto([p], sub); if (!c) return "";
    return `<b ${Q.item(itemCotacao({ rot: rotM(p), meses: [p], k: "M" + p }, sub, "compra"))}>${dn(c.compra)}</b><small ${Q.item(itemCotacao({ rot: rotM(p), meses: [p], k: "M" + p }, sub, "venda"))}>${dn(c.venda)}</small>`; };
  const mesesX = a => VX ? mesesDoAno(a).map(p => ({ rot: rotM(p), meses: a.meses.includes(p) ? [p] : [], k: "M" + p })) : [];
  const cotacao = x => { tc.innerHTML = `<tr class="wcot-tit"><th colspan="${VX ? 20 : 8}">Cotação por produto · ${sub} <span>compra em cima · venda embaixo · ${esc(nomePol())}</span></th></tr>` +
    C.PER.map(a => `<tr data-cot="${a.y}" class="ano-ini"><th scope="row">${rotCot(a, sub, true)}</th>${[a, ...a.S, ...a.T].map(z => ({ rot: z.rot, meses: z.meses, k: z.k })).concat(mesesX(a)).map((z, j) => celCot(z, x, GCOL(j))).join("")}</tr>` +
      (!VX && ABERTOS_W.has(a.y) ? linhaMeses3(a, `${marcaSub(sub)}${sub} · meses`, mesCot(x), "cotm3") : "")).join(""); };
  const linhas = () => { const x = avaliar(), info = x.r.info;
    if (VX) { tb.innerHTML = curvaLinhasX(x); cotacao(x); return; }
    tb.innerHTML = C.PER.map(a => { const ab = ABERTOS_W.has(a.y);
      return `<tr data-ano="${a.y}"><th scope="row"><button type="button" class="ico-btn mini-btn" data-wabrir="${a.y}" aria-expanded="${ab}" aria-label="${ab ? "Esconder" : "Abrir"} os meses de ${esc(a.rot)}" data-dica="${ab ? "Esconder" : "Abrir"} os 12 meses de ${esc(a.rot)}">${ab ? "▾" : "▸"}</button>${esc(a.rot)}</th>${[a, ...a.S, ...a.T].map((p, j) => celula(p.k, p.meses, info, GCOL(j))).join("")}</tr>
        ${ab ? linhaMeses3(a, "meses", (p, i, dentro) => campoMes(p, info, dentro)) : ""}`; }).join(""); cotacao(x); };
  const rodape = () => { const x = avaliar(), av = [...new Set(x.r.avisos.map(textoAviso))], aP = anoP(), g = x.vazio ? null : x.agregar(aP.meses), trava = g && g.trava > 0.3;
    ctx.pe({ quando: quando(), estado: x.vazio ? "semdados" : av.length || trava ? "atencao" : "ok",
      estadoTxt: x.vazio ? "Sem dados: curva do SE vazia; digite na grade" : av.length ? "Atenção: " + av.join("; ") : trava ? `Mais de 30% das horas travadas no NE em ${aP.rot}` : "Normal",
      nota: av.length ? `<span class="aten" data-dica="${esc(av.join(" · "))}">${av.length} ${av.length === 1 ? "aviso" : "avisos"} na curva</span>` : `${nomePol()} · ${ST.saz === "hist" ? "sazonal histórica" : "plana"}` }); };
  const atualizar = () => { const x = avaliar(), info = x.r.info;
    tb.querySelectorAll("input[data-ck]").forEach(i => { if (i.disabled) return; const k = i.dataset.ck, f = info[k], dig = ST.ent[k] != null;
      i.placeholder = f && f.v != null && !f.digitado ? n(f.v, 0) : ""; i.classList.toggle("dig", dig); if (document.activeElement !== i) i.value = dig ? fmtEnt(ST.ent[k]) : ""; });
    cotacao(x);
    rodape(); };
  linhas(); rodape();
  tb.addEventListener("change", e => { const i = e.target.closest("input[data-ck]"); if (i) { gravarCampo(i); atualizar(); } });
  tb.addEventListener("keydown", e => teclaCurva(e, tb, atualizar));
  tb.addEventListener("paste", e => { const i = e.target.closest("input[data-ck]"); if (!i) return; const t = (e.clipboardData || window.clipboardData).getData("text"); if (!/[\t\n]/.test(t)) return;
    e.preventDefault(); colarCurva(i, t); atualizar(); i.value = ST.ent[i.dataset.ck] != null ? fmtEnt(ST.ent[i.dataset.ck]) : ""; i.classList.toggle("dig", ST.ent[i.dataset.ck] != null); });
  tb.addEventListener("click", e => { const b = e.target.closest("[data-wabrir]"); if (!b) return; const y = +b.dataset.wabrir; if (ABERTOS_W.has(y)) ABERTOS_W.delete(y); else ABERTOS_W.add(y); linhas(); const nb = tb.querySelector(`[data-wabrir="${y}"]`); if (nb) nb.focus(); });
  const todos = corpo.querySelector("[data-wtodos]");
  const aplicar = () => { const v = num1(todos.value); if (v == null) { todos.focus(); return; } preencherTodos(v); todos.value = ""; atualizar(); };
  todos.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); aplicar(); } else if (e.key === "Escape") todos.value = ""; });
  corpo.querySelector('[data-wacao="todos"]').onclick = aplicar;
  corpo.querySelector('[data-wacao="limpar"]').onclick = () => { ST.ent = {}; mudou(); atualizar(); Q.aviso("Curva do SE", "limpa: a grade está pronta para digitar"); };
  corpo.querySelectorAll("[data-wsaz]").forEach(b => b.onclick = () => { ST.saz = b.dataset.wsaz; mudou(); corpo.querySelectorAll("[data-wsaz]").forEach(z => z.setAttribute("aria-pressed", String(z === b))); atualizar(); });
}
// outra aba do navegador mudou a curva: a mesma curva aqui
addEventListener("storage", e => { if (e.key !== CH_CURVA || !C) return; const s = ls.json(CH_CURVA); if (!s || typeof s.ent !== "object") return;
  ST.ent = s.ent; ST.saz = s.saz === "hist" ? "hist" : "plana"; XC = null; const t = Q.rota().tela; if (t === "mesa" || t === "nen") Q.render(); });

/* ---------------- Mesa, alertas, comandos ---------------- */
const widgets = [{ id: "pricing", nome: "Pricing · curva do SE → descolamento", tam: "GG", ordem: 10, grupo: "azul", rota: "#nen/compra", montar: widgetPricing }];
function alertas() {
  const L = [];
  if (vazio()) L.push({ id: "nen:vazia", estado: "semdados", titulo: "Pricing sem curva do SE", desde: D.meta.rodada, prazo: 35, valor: Q.ausente("sem curva"), regra: "Sem dados: curva do SE vazia",
    texto: "O descolamento, a cotação e o widget do Pricing na Mesa dependem da curva do SE da mesa. Informe-a na aba Compra e venda (ou “Todos os anos com R$”).", rota: "#nen/compra" });
  else [...new Set(avaliar().r.avisos.map(textoAviso))].slice(0, 3).forEach((t, i) => L.push({ id: "nen:aviso:" + t, estado: "disparado", titulo: "Curva do SE · " + t, desde: Q.u.isoHora(new Date()), regra: "Média dos filhos ou SE abaixo do piso", texto: t, rota: "#nen/compra" }));
  if (!mesmosPar()) L.push({ id: "nen:pol", estado: "disparado", titulo: "Política de cotação personalizada", desde: Q.u.isoHora(new Date()), regra: "Parâmetros diferentes do Conservador", texto: "Só o λ = 1 com a âncora foi testado no backtest do app.", rota: "#nen/compra" });
  else if (!POL.ancora) L.push({ id: "nen:anc", estado: "disparado", titulo: "Âncora no realizado desligada", desde: Q.u.isoHora(new Date()), regra: "Âncora desligada", texto: "No backtest do app, a venda do NE sem âncora perdeu em 27% dos períodos.", rota: "#nen/compra" });
  const ur = D.historico_periodos.find(h => h.ano === 2026);
  if (ur && ur.A) { const ant = D.historico_periodos.find(h => h.ano === 2025);
    L.push({ id: "nen:rec2026", estado: "recuperando", sub: "NE", titulo: `NE realizado em 2026: ${n(ur.A.d_NE, 1)} (2025: ${n(ant.A.d_NE, 1)})`, desde: D.meta.dados_ate, prazo: 35, valor: n(ur.A.d_NE, 1),
      regra: "Descolamento realizado do ano < −30", texto: `Em 2025 o NE descolou ${n(ant.A.d_NE, 1)} com o SE a ${n(ant.A.SE, 0)}; em 2026 (até ${rot(D.meta.dados_ate.slice(0, 7))}) está em ${n(ur.A.d_NE, 1)}, abaixo do limite, com o ano ainda aberto.`, rota: "#nen/realizado",
      serie: { xs: D.historico_periodos.map(h => h.ano).sort(), rotX: String, series: [{ nome: "NE realizado", cor: "var(--s1)", tipo: "barra", v: D.historico_periodos.slice().sort((a, b) => a.ano - b.ano).map(h => h.A ? h.A.d_NE : null) }], refs: [{ v: -30, nome: "limite −30" }], casas: 1 } });
  }
  return L;
}
function irAno(y, aba) {
  Q.aposMontar = () => {
    if (aba === "curva") { const i = document.querySelector(`#nen-curva input[data-ck="A${y}"]`); if (i) { i.scrollIntoView({ block: "center" }); i.focus(); i.closest("tr").classList.add("destaque"); } return; }
    const r = document.querySelector(`#nen-cott tr[data-cot="${y}"], #nen-curva tr[data-cot="${y}"]`); if (r) { r.classList.add("destaque"); r.scrollIntoView({ block: "center" }); } };
  Q.ir("#nen/compra");
}
function comandos() {
  const caps = (() => { try { return capitulosMet().map(c => c.t); } catch (e) { return []; } })();
  const extra = [
    { titulo: "Pricing · física do descolamento", sub: "os 5 capítulos de fundamentos e o desempenho do modelo", chaves: ["fisica", "fundamentos", "auc", "mapa", "desempenho"], acao: () => Q.ir("#nen/fisica") },
    { titulo: "Pricing · fundamentos do deck", sub: "9 minis e tabela por produto, com Copiar", chaves: ["deck", "fundamentos", "renovavel", "carga", "folga"], acao: () => Q.ir("#nen/realizado") },
    ...caps.map((t, i) => ({ titulo: `Pricing · Metodologia ${i + 1} · ${t}`, sub: "capítulo da metodologia", chaves: ["metodologia", "metodo", ...Q.u.semAcento(t).split(/\W+/)], acao: () => { Q.aposMontar = () => { const c = document.getElementById("cap-" + (i + 1)); if (c) c.scrollIntoView({ block: "start" }); }; Q.ir("#nen/metodologia"); } })),
  ];
  return extra.concat(C.PER.flatMap(a => [
    { titulo: `Pricing · ${a.rot}`, sub: `curva do SE de ${a.rot} (Compra e venda)`, chaves: [String(a.y), a.rot, "ano", "curva", "descolamento", "se"], acao: () => irAno(a.y, "curva") },
    { titulo: `Pricing · compra e venda ${a.rot}`, sub: `cotação do NE e do N em ${a.rot}`, chaves: [String(a.y), a.rot, "compra", "venda", "cotacao"], acao: () => irAno(a.y, "compra") },
  ]));
}

Q.registrar({
  id: "nen", codigo: "nen", tecla: 3, nome: "Pricing", icone: "nen", sinonimos: ["descolamento", "preco", "cotacao", "nordeste", "norte"],
  pergunta: "Quanto o NE e o N descolam do SE, e a que preço comprar e vender?",
  carregar: () => Promise.all(CHAVES.map(k => Q.json(`pricing_descolamento/${k}.json`).then(v => { D[k] = v; }))).then(() => {
    if (!window.ContaDescolamento || !window.CVC) throw new Error("Faltam as contas do app: descolamento_conta.js e compra_venda_conta.js."); criar(); }),
  frescor: () => `<span class="fr-lbl">Deck ${rot(D.meta.deck)} · ${esc(D.meta.versao)}</span>${frHtml()}`,
  abas: [{ id: "compra", nome: "Compra e venda", montar: abaCompra, chaves: ["cotacao", "politica", "conservador", "curva", "se", "justo", "descolamento"] }, { id: "realizado", nome: "Realizado e deck", montar: abaRealizado, chaves: ["historico", "fundamentos", "deck", "hidraulica"] },
    { id: "fisica", nome: "Física e desempenho", montar: abaFisica, chaves: ["fisica", "mapa", "trava", "auc", "desempenho", "backtest"] },
    { id: "metodologia", nome: "Metodologia", montar: abaMetodologia, chaves: ["metodologia", "metodo", "glossario", "versoes", "rodadas"] }],
  // a antiga aba Descolamento saiu (a mesa só usa compra e venda): o endereço antigo leva à Compra e venda
  apelidos: { descolamento: "compra" },
  widgets, alertas, comandos,
});
})();
