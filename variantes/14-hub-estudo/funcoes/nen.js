/* funcoes/nen.js · Pricing Descolamento (NE e N contra o SE) · variante 14
 * Dados reais de ../13-classica-hub-app/dados/pricing_descolamento/ e as contas do app, sem alteração:
 * ContaDescolamento (resolver a curva do ano ao mês, calcular o modelo por mês e ano climático, agregar, porAno) e
 * CVC (precificar, cotarLado, vendaProduto). As funções de página que montam a cotação (valoresPorAno, histMes,
 * mesesDoProduto, cotarProduto) seguem a lógica do app portada na variante 13. A curva abre vazia, como no app.
 * Abas: Descolamento · Compra e venda · Realizado. */
(function () {
"use strict";
const { n, sn, pct, esc, rot, dataBr, dh, seta, ok, parseNum, ls, csv } = Q.u;
const CHAVES = ["meta", "sazonal_se", "meses", "historico_periodos", "cv_historico", "cv_backtest", "fund_periodos"];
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
const motivoVazio = () => `Curva do SE não informada: o descolamento sai dela (horizonte do deck ${horiz()}). Informe-a no Pricing (tecla 3).`;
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
  if (!g) return { id, titulo: `${sub} · ${p.rot}`, valor: Q.ausente(motivoVazio()), resumo: `<p>${motivoVazio()}</p>`, origem: ORIGEM(), rota: "#nen/descolamento" };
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
  return { id, titulo: `${pld ? "PLD implícito" : "Descolamento"} ${sub} · ${p.rot}`, rota: "#nen/descolamento",
    dica: `${sub} ${p.rot}: justo ${f(g[sub])} (faixa ${f(g[sub + "min"])} a ${f(g[sub + "max"])}) · SE R$ ${n(g.se, 1)}`,
    valor: `${f(g[sub])} <span class="stat-un">R$/MWh${pld ? "" : " de descolamento"}</span>`, quando: frHtml(),
    chaves: [{ r: "SE", v: n(g.se, 1) }, { r: `NE justo${pld ? " (PLD)" : ""}`, v: f(g.NE), d: `${f(g.NEmin)} a ${f(g.NEmax)}`, forte: sub === "NE" }, { r: `N justo${pld ? " (PLD)" : ""}`, v: f(g.N), d: `${f(g.Nmin)} a ${f(g.Nmax)}`, forte: sub === "N" },
      { r: "PLD implícito", v: n(g.se + g[sub], 1), d: `${outro} ${n(g.se + g[outro], 1)}` }, { r: "Horas travadas NE", v: pct(g.trava), d: mes ? `k ${n(mo.k, 2)}` : s1 && s2 ? `1º sem ${pct(s1.trava)} · 2º ${pct(s2.trava)}` : "" }],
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
    ],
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
    ],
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
const ABERTOS = new Set();
const fmtEnt = v => n(v, 2).replace(/,00$/, "").replace(Q.u.MENOS, "-");
function celula(k, ms, info) {
  const dis = !ms.length, i = info[k] || {}, dig = !dis && ST.ent[k] != null;
  return `<td><input type="text" class="campo cel${dig ? " dig" : ""}" inputmode="decimal" data-ck="${k}" ${dis ? 'disabled placeholder="fora"' : ""} value="${dig ? fmtEnt(ST.ent[k]) : ""}" placeholder="${!dis && i.v != null && !i.digitado ? n(i.v, 1) : dis ? "fora" : ""}" aria-label="SE ${rotChave(k)}" title="${dis ? "Fora do horizonte do deck" : `SE ${rotChave(k)}`}"></td>`;
}
// os 12 meses de um ano como campos (derivados em cinza, fora do horizonte desligados)
function mesesHtml(a, info) {
  return Array.from({ length: 12 }, (_, i) => { const p = `${a.y}-${String(i + 1).padStart(2, "0")}`, k = "M" + p, dentro = a.meses.includes(p), dig = dentro && ST.ent[k] != null, f = info[k];
    return `<label><span>${MESC[i]}</span><input type="text" class="campo cel${dig ? " dig" : ""}" inputmode="decimal" data-ck="${k}" ${dentro ? "" : "disabled"} value="${dig ? fmtEnt(ST.ent[k]) : ""}" placeholder="${dentro && f && f.v != null && !f.digitado ? n(f.v, 1) : dentro ? "" : "fora"}" aria-label="SE ${MESC[i]}/${String(a.y).slice(2)}"></label>`; }).join("");
}
function htmlCurva() {
  const x = avaliar(), info = x.r.info;
  return C.PER.map(a => `<tr><th scope="row">${esc(a.rot)} <button type="button" class="ico-btn mini-btn" data-abrir="${a.y}" aria-expanded="${ABERTOS.has(a.y)}" data-dica="Meses de ${a.rot}">${ABERTOS.has(a.y) ? "▾" : "▸"}</button></th>
      ${celula(a.k, a.meses, info)}${a.S.map(s => celula(s.k, s.meses, info)).join("")}${a.T.map(t => celula(t.k, t.meses, info)).join("")}</tr>
    ${ABERTOS.has(a.y) ? `<tr class="meses-lin"><td colspan="8"><div class="meses-grade">${mesesHtml(a, info)}</div></td></tr>` : ""}`).join("");
}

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
function gravarCampo(i) { const k = i.dataset.ck, v = parseNum(i.value); if (v == null) delete ST.ent[k]; else ST.ent[k] = v; i.classList.toggle("dig", v != null); mudou(); }
function colarCurva(i, texto) {
  const linhas = texto.replace(/\r/g, "").split("\n"); if (linhas.length > 1 && linhas[linhas.length - 1].trim() === "") linhas.pop();
  const p0 = posDe(i.dataset.ck); let nv = 0;
  linhas.forEach((ln, r) => ln.split("\t").forEach((cel, q) => {
    const y = p0.y + r, k = p0.m ? (p0.m + q <= 12 ? `M${y}-${String(p0.m + q).padStart(2, "0")}` : null) : (p0.c + q <= 6 ? COLK(y, p0.c + q) : null);
    if (!k || !mesesDaChave(k).length) return;
    const v = parseNum(cel); if (v == null) delete ST.ent[k]; else ST.ent[k] = v; nv++;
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

function abaDescolamento(el) {
  const wid = "nen:sub", gp = "azul";
  el.innerHTML = `<div class="cartao"><div class="cartao-cab"><h2>Curva do Sudeste</h2><div class="ctl"><span class="rot-seg">Sazonalidade</span><span class="seg mini">${[["plana", "Plana"], ["hist", "Histórica do SE"]].map(([v, t]) => `<button type="button" data-saz="${v}" aria-pressed="${ST.saz === v}">${t}</button>`).join("")}</span></div></div>
      <div class="curva-acoes"><label class="rot-seg" for="nen-todos">Todos os anos com R$</label><input type="text" class="campo" id="nen-todos" inputmode="decimal" size="6" placeholder="250"><button type="button" class="btn prim mini" id="nen-aplicar">Aplicar</button><button type="button" class="btn mini" id="nen-limpar">Limpar a curva</button>
        <span class="fraco">Horizonte do deck: ${horiz()}. Vale o nível mais específico; em cinza, o derivado. Cole do Excel (tabulação ou quebra de linha) a partir de qualquer campo.</span></div>
      <div class="tab-rola livre"><table class="tab curva" id="nen-curva"><thead><tr><th>SE (R$/MWh)</th>${CAB.map(c => `<th class="num">${c}</th>`).join("")}</tr></thead><tbody>${htmlCurva()}</tbody></table></div>
      <div id="nen-avisos"></div></div>
    <div id="nen-res"></div>`;
  const tab = el.querySelector("#nen-curva");
  const repintarCurva = () => { tab.querySelector("tbody").innerHTML = htmlCurva(); };
  const avisos = () => { const a = avaliar().r.avisos; el.querySelector("#nen-avisos").innerHTML = a.length ? `<ul class="avisos-curva">${[...new Set(a.map(textoAviso))].slice(0, 6).map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""; };
  const atualizarPlaceholders = () => { const info = avaliar().r.info; tab.querySelectorAll("input[data-ck]").forEach(i => { if (i.disabled) return; const k = i.dataset.ck, f = info[k]; i.placeholder = f && f.v != null && !f.digitado ? n(f.v, 1) : ""; }); };
  const resultado = () => { resultadoDescolamento(el.querySelector("#nen-res"), wid, gp); avisos(); };
  const depois = () => { atualizarPlaceholders(); resultado(); };
  tab.addEventListener("change", e => { const i = e.target.closest("input[data-ck]"); if (i) { gravarCampo(i); depois(); } });
  tab.addEventListener("keydown", e => teclaCurva(e, tab, depois));
  tab.addEventListener("paste", e => { const i = e.target.closest("input[data-ck]"); if (!i) return; const t = (e.clipboardData || window.clipboardData).getData("text"); if (!/[\t\n]/.test(t)) return;
    e.preventDefault(); colarCurva(i, t); repintarCurva(); resultado(); });
  tab.addEventListener("click", e => { const b = e.target.closest("[data-abrir]"); if (!b) return; const y = +b.dataset.abrir; if (ABERTOS.has(y)) ABERTOS.delete(y); else ABERTOS.add(y); repintarCurva(); });
  el.querySelectorAll("[data-saz]").forEach(b => b.onclick = () => { ST.saz = b.dataset.saz; mudou(); el.querySelectorAll("[data-saz]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); atualizarPlaceholders(); resultado(); });
  const todos = el.querySelector("#nen-todos");
  const aplicar = () => { const v = parseNum(todos.value); if (v == null) { todos.focus(); return; } preencherTodos(v); repintarCurva(); resultado(); };
  el.querySelector("#nen-aplicar").onclick = aplicar;
  todos.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); aplicar(); } });
  el.querySelector("#nen-limpar").onclick = () => { ST.ent = {}; mudou(); repintarCurva(); resultado(); };
  resultado();
  Q.ouvirVinculo(wid, el.querySelector("#nen-res"), () => resultadoDescolamento(el.querySelector("#nen-res"), wid, gp), gp);
}
function preencherTodos(v) { ST.ent = {}; C.PER.forEach(a => { ST.ent[a.k] = v; }); mudou(); Q.aviso("Curva do SE", `todos os anos com R$ ${n(v, 2)}`); }
const UI = { pld: false };
function resultadoDescolamento(box, wid, gp) {
  if (!box) return;
  const sel = Q.selecao(wid, { sub: "NE" }, gp), sub = sel.sub === "N" ? "N" : "NE", x = avaliar(), aP = anoP();
  const subNota = sel.sub && !["NE", "N"].includes(sel.sub) ? `<span class="fraco">O grupo escolheu ${esc(sel.sub)}; o Pricing cota só NE e N.</span>` : "";
  if (x.vazio) {
    box.innerHTML = `<div class="resposta"><div class="resp-it principal" ${Q.item(itemProduto({ rot: aP.rot, meses: aP.meses, k: aP.k }, sub))}><span class="resp-rot">Descolamento ${sub} · ${esc(aP.rot)}</span><span class="resp-val">${Q.ausente(motivoVazio())}</span><span class="resp-sub">Informe a curva do SE acima (ou “Todos os anos com R$”). A página abre vazia, como no app.</span>${frHtml()}</div></div>`;
    return;
  }
  const g = x.agregar(aP.meses), cP = x.cotarProduto(aP.meses, sub), pld = UI.pld;
  const cel = p => { const a = x.agregar(p.meses); if (!a || !p.meses.length) return `<td class="num">${Q.ausente("fora do horizonte ou sem curva")}</td>`;
    return `<td class="num" ${Q.item(itemProduto(p, sub, pld))}><b>${fmtV(a[sub], pld, a.se)}</b><small>${fmtV(a[sub + "min"], pld, a.se)} a ${fmtV(a[sub + "max"], pld, a.se)}</small></td>`; };
  const MS = C.M.map(m => m.mes).filter(p => x.RES[p]);
  box.innerHTML = `<div class="resposta">
      <div class="resp-it principal" ${Q.item(itemProduto({ rot: aP.rot, meses: aP.meses, k: aP.k }, sub, pld))}><span class="resp-rot">${pld ? "PLD implícito" : "Descolamento"} ${sub} · ${esc(aP.rot)} · justo</span><span class="resp-val">${fmtV(g[sub], pld, g.se)}</span>
        <span class="resp-sub">faixa ${fmtV(g[sub + "min"], pld, g.se)} a ${fmtV(g[sub + "max"], pld, g.se)} entre ${C.nCen} anos climáticos · SE R$ ${n(g.se, 1)}</span>${frHtml()}</div>
      <div class="resp-it" ${Q.item(itemProduto({ rot: aP.rot, meses: aP.meses, k: aP.k }, sub === "NE" ? "N" : "NE", pld))}><span class="resp-rot">${sub === "NE" ? "N" : "NE"} · ${esc(aP.rot)}</span><span class="resp-val">${fmtV(g[sub === "NE" ? "N" : "NE"], pld, g.se)}</span><span class="resp-sub">justo do outro submercado</span></div>
      <div class="resp-it" ${Q.item(itemCotacao({ rot: aP.rot, meses: aP.meses, k: aP.k }, sub))}><span class="resp-rot">Comprar até · vender a partir de</span><span class="resp-val">${n(cP.compra, 1)} · ${n(cP.venda, 1)}</span><span class="resp-sub">${sub} ${esc(aP.rot)}, ${nomePol()}</span></div>
      <div class="resp-it" ${Q.item(itemTrava(aP))}><span class="resp-rot">Horas travadas no NE</span><span class="resp-val">${pct(g.trava)}</span><span class="resp-sub">média dos anos climáticos em ${esc(aP.rot)}</span></div>
    </div>
    <div class="cartao"><div class="cartao-cab"><h2>${Q.botaoGrupo(wid, gp)}Descolamento previsto · justo e faixa</h2><div class="ctl">${subNota}${Q.seletor(wid, "sub", SUBS, sub, "Submercado")}<span class="seg mini">${[["d", "Descolamento"], ["pld", "PLD implícito"]].map(([v, t]) => `<button type="button" data-modo="${v}" aria-pressed="${(v === "pld") === pld}">${t}</button>`).join("")}</span></div></div>
      <div class="tab-rola livre"><table class="tab prev"><thead><tr><th>${sub} (R$/MWh)</th>${CAB.map(c => `<th class="num">${c}</th>`).join("")}</tr></thead>
      <tbody>${C.PER.map(a => `<tr><th scope="row">${esc(a.rot)}</th>${cel({ rot: a.rot, meses: a.meses, k: a.k })}${a.S.map(s => s.meses.length ? cel({ rot: s.rot, meses: s.meses, k: s.k }) : `<td class="num">${Q.ausente("fora do horizonte do deck")}</td>`).join("")}${a.T.map(t => t.meses.length ? cel({ rot: t.rot, meses: t.meses, k: t.k }) : `<td class="num">${Q.ausente("fora do horizonte do deck")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="cartao-nota">Negrito: justo (média dos anos climáticos). Embaixo: o ano climático mais e o menos descolado. Negativo = ${sub} abaixo do SE. Espaço numa célula mostra a prévia; clique abre os anos climáticos.</p></div>
    <div class="cartao"><div class="cartao-cab"><h2>Mês a mês · curva do SE e descolamento ${sub}</h2><span class="fraco">mira compartilhada entre os dois gráficos</span></div><div id="g-se"></div><div id="g-desc"></div></div>`;
  box.querySelectorAll("[data-modo]").forEach(b => b.onclick = () => { UI.pld = b.dataset.modo === "pld"; resultadoDescolamento(box, wid, gp); });
  Q.grafico(box.querySelector("#g-se"), { xs: MS, rotX: rotM, h: 150, eixo: "nen-meses", titulo: "Curva do SE", series: [{ nome: "SE resolvido", cor: "var(--ink)", v: MS.map(p => x.RES[p].se) }, { nome: "Piso", cor: "var(--ink-3)", v: MS.map(p => C.M[C.IDX[p]].piso), tracejado: true }], casas: 1, fmtY: v => n(v, 0) });
  Q.grafico(box.querySelector("#g-desc"), { xs: MS, rotX: rotM, h: 190, eixo: "nen-meses", titulo: "Descolamento por mês", series: [{ nome: "Faixa dos anos", cor: "var(--s1)", tipo: "faixa", lo: MS.map(p => x.RES[p][sub + "min"] + (pld ? x.RES[p].se : 0)), hi: MS.map(p => x.RES[p][sub + "max"] + (pld ? x.RES[p].se : 0)) }, { nome: `${sub} justo`, cor: "var(--s1)", v: MS.map(p => x.RES[p][sub] + (pld ? x.RES[p].se : 0)) }], casas: 1, fmtY: v => n(v, 0),
    clique: p => { const it = itemProduto({ rot: rotM(p), meses: [p], k: "M" + p }, sub, pld); Q.item(it); Q.abrirPainel(it.id); } });
}

const UI_BT = { sub: "NE", tipo: "tri" };
function respostaCompra(x) {
  if (x.vazio) return "";
  const aP = anoP(), P = { rot: aP.rot, meses: aP.meses, k: aP.k }, ne = x.cotarProduto(aP.meses, "NE"), nn = x.cotarProduto(aP.meses, "N"); if (!ne || !nn) return "";
  const mod = m => window.CVC.precificar(m.anos, POL.venda).venda, anc = ne.meses.filter(m => m.hist != null && m.hist > mod(m) + 1e-9).length;
  const semAnc = window.CVC.cotarLado(ne.anos.map(a => a.v), "venda", POL.venda), bt = backtest("NE", "tri");
  return `<div class="resposta">
    <div class="resp-it principal" ${Q.item(itemCotacao(P, "NE", "compra"))}><span class="resp-rot">NE ${esc(aP.rot)} · comprar até · vender a partir de</span><span class="resp-val">${dn(ne.compra)} · ${dn(ne.venda)}</span><span class="resp-sub">justo ${dn(ne.justo)} · largura ${n(ne.venda - ne.compra, 1)} · PLD ${n(ne.se + ne.compra, 1)} / ${n(ne.se + ne.venda, 1)}</span>${frHtml()}</div>
    <div class="resp-it" ${Q.item(itemCotacao(P, "N", "compra"))}><span class="resp-rot">N ${esc(aP.rot)} · compra · venda</span><span class="resp-val">${dn(nn.compra)} · ${dn(nn.venda)}</span><span class="resp-sub">justo ${dn(nn.justo)} · largura ${n(nn.venda - nn.compra, 1)}</span></div>
    <div class="resp-it" ${Q.item({ ...itemCotacao(P, "NE", "venda"), id: `nen:anc:${aP.k}` })}><span class="resp-rot">${POL.ancora ? "Âncora no realizado · NE" : "Venda sem âncora · NE"}</span><span class="resp-val">${POL.ancora ? `${anc} de ${ne.meses.length}` : dn(ne.venda)}</span><span class="resp-sub">${POL.ancora ? `meses ancorados; a venda sobe de ${dn(semAnc)} para ${dn(ne.venda)}` : "melhor ano climático do modelo"}</span></div>
    <div class="resp-it" ${Q.item(itemBtTotal("NE", "tri", bt))}><span class="resp-rot">Backtest · NE, trimestres</span><span class="resp-val">${pct(bt.tot.pc)} · ${pct(bt.tot.pv)}</span><span class="resp-sub">perda da compra · da venda; ${bt.casos} casos em ${bt.linhas.length} períodos</span></div></div>`;
}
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
function htmlBacktest() {
  const sub = UI_BT.sub, tipo = UI_BT.tipo, bt = backtest(sub, tipo);
  const seg = (k, ops) => `<span class="seg mini">${ops.map(([v, t]) => `<button type="button" data-bt="${k}" data-v="${v}" aria-pressed="${UI_BT[k] === v}">${t}</button>`).join("")}</span>`;
  return `<div class="cartao"><div class="cartao-cab"><h2>Como essa cotação se saiu no passado</h2><div class="ctl">${seg("sub", [["NE", "NE"], ["N", "N"]])}${seg("tipo", [["tri", "Trimestres"], ["sem", "Semestres"]])}</div></div>
    <div class="tab-rola livre"><table class="tab"><thead><tr><th>Período</th><th class="num">Decks</th><th class="num">Perda da compra</th><th class="num">Perda da venda</th><th class="num">Ganho médio compra</th><th class="num">Ganho médio venda</th><th class="num">Largura</th></tr></thead>
    <tbody>${bt.linhas.map(l => `<tr ${Q.item(itemBt(l, sub, tipo))}><td>${rotPer(l.p)}</td><td class="num">${l.n}</td><td class="num forte">${pct(l.pc)}</td><td class="num forte">${pct(l.pv)}</td><td class="num">${sn(l.gc, 1)}</td><td class="num">${sn(l.gv, 1)}</td><td class="num">${n(l.l, 1)}</td></tr>`).join("")}
      <tr class="destaque" ${Q.item(itemBtTotal(sub, tipo, bt))}><td><b>Média dos períodos</b></td><td class="num">${bt.casos}</td><td class="num forte">${pct(bt.tot.pc)}</td><td class="num forte">${pct(bt.tot.pv)}</td><td class="num">${sn(bt.tot.gc, 1)}</td><td class="num">${sn(bt.tot.gv, 1)}</td><td class="num">${n(bt.tot.l, 1)}</td></tr></tbody></table></div>
    <p class="cartao-nota">Política ${nomePol()}, ${bt.casos} casos (deck × período) com o SE realizado como insumo; cada período com o mesmo peso. Clique num período para a cotação de cada deck.</p></div>`;
}
function itemTrava(aP) {
  const x = avaliar(), g = x.agregar(aP.meses), s = aP.S.map(z => z.meses.length ? { rot: z.rot, g: x.agregar(z.meses) } : null).filter(Boolean);
  const MS = aP.meses.filter(p => x.RES[p]);
  return { id: "nen:trava:" + aP.k, titulo: `Horas travadas no NE · ${aP.rot}`, rota: "#nen/descolamento", valor: pct(g.trava), quando: frHtml(),
    chaves: [{ r: "No período", v: pct(g.trava), forte: true }, ...s.map(z => ({ r: z.rot, v: pct(z.g.trava), d: `NE ${dn(z.g.NE)}` }))],
    resumo: `<p>Chance média de o NE travar em ${esc(aP.rot)}, na média dos anos climáticos: no 1º semestre trava o tronco N/NE→SE (sobra do N+NE, NE e N juntos); no 2º, o limite de exportação do NE (só o NE).</p>`,
    grafico: el => Q.grafico(el, { xs: MS, rotX: rotM, h: 130, series: [{ nome: "Horas travadas", cor: "var(--s1)", tipo: "barra", v: MS.map(p => x.RES[p].trava * 100) }], casas: 0, fmtY: v => n(v, 0) + "%" }),
    secoes: () => [{ titulo: "Mês a mês", tabela: { colunas: ["Mês", "Trava", "k", "NE justo", "N justo"], casas: 1, linhas: MS.map(p => [rotM(p), { h: pct(x.RES[p].trava) }, { v: (fundMes(p).mod || {}).k, c: 2 }, x.RES[p].NE, x.RES[p].N]) } }],
    origem: ORIGEM() };
}
function abaCompra(el) {
  const desenhar = () => {
    const x = avaliar();
    const campo = (lado, k, rotulo) => `<label class="pol-c"><span>${rotulo}</span><input type="text" class="campo" inputmode="decimal" size="4" data-pol="${lado}.${k}" value="${n(POL[lado][k], 2)}"></label>`;
    const linhas = ["ano", "sem", "tri"].flatMap(t => [{ sep: { ano: "Anos", sem: "Semestres", tri: "Trimestres" }[t] }, ...produtos(t)]);
    el.innerHTML = `${respostaCompra(x)}<div class="cartao"><div class="cartao-cab"><h2>Política de cotação · ${nomePol()}</h2><div class="ctl"><button type="button" class="btn mini" id="pol-cons" ${mesmosPar() && POL.ancora ? "disabled" : ""}>Voltar ao Conservador</button></div></div>
        <div class="pol"><label class="chave"><input type="checkbox" id="pol-anc" ${POL.ancora ? "checked" : ""}><span>Ancorar a venda no maior descolamento realizado no mês (proporção da folga)</span></label>
          <details class="pol-av"><summary>Avançado: p, α e λ de cada lado</summary><div class="pol-grade"><span class="rot-seg">Compra</span>${campo("compra", "p", "p")}${campo("compra", "alfa", "α")}${campo("compra", "lam", "λ")}<span class="rot-seg">Venda</span>${campo("venda", "p", "p")}${campo("venda", "alfa", "α")}${campo("venda", "lam", "λ")}</div>
          <p class="fraco">p e α entre 1% e 50%; λ entre 0 e 1. Só o Conservador (λ = 1 com âncora) foi testado no backtest do app.</p></details></div></div>
      <div class="cartao"><div class="cartao-cab"><h2>Cotação por produto</h2><span class="fraco">R$/MWh de descolamento · comprar até / vender a partir de</span></div>
        ${x.vazio ? `<p class="txt">${Q.ausente(motivoVazio())} ${esc(motivoVazio())}</p>` : `<div class="tab-rola livre"><table class="tab cot"><thead><tr><th>Produto</th><th class="num">SE</th><th class="num">NE compra</th><th class="num">NE justo</th><th class="num">NE venda</th><th class="num">N compra</th><th class="num">N justo</th><th class="num">N venda</th></tr></thead>
        <tbody>${linhas.map(p => p.sep ? `<tr class="sep"><td colspan="8">${p.sep}</td></tr>` : (() => { const a = x.cotarProduto(p.meses, "NE"), b = x.cotarProduto(p.meses, "N"); if (!a || !b) return "";
          return `<tr><th scope="row">${esc(p.rot)}${p.parcial ? ` <span class="fraco">parcial</span>` : ""}</th><td class="num velho-v">${n(a.se, 1)}</td>
            <td class="num forte" ${Q.item(itemCotacao(p, "NE", "compra"))}>${n(a.compra, 1)}</td><td class="num" ${Q.item(itemProduto(p, "NE"))}>${n(a.justo, 1)}</td><td class="num forte" ${Q.item(itemCotacao(p, "NE", "venda"))}>${n(a.venda, 1)}</td>
            <td class="num forte" ${Q.item(itemCotacao(p, "N", "compra"))}>${n(b.compra, 1)}</td><td class="num" ${Q.item(itemProduto(p, "N"))}>${n(b.justo, 1)}</td><td class="num forte" ${Q.item(itemCotacao(p, "N", "venda"))}>${n(b.venda, 1)}</td></tr>`; })()).join("")}</tbody></table></div>
        <p class="cartao-nota">A âncora sobe a venda dos meses em que o realizado já foi mais alto; os outros meses não compensam (a venda do produto é a média por horas). Clique numa compra ou venda para o descritivo (anos climáticos, critério, venda mês a mês); no justo, os anos climáticos e o realizado.</p>`}</div>
      ${htmlBacktest()}`;
    el.querySelectorAll("[data-bt]").forEach(b => b.onclick = () => { UI_BT[b.dataset.bt] = b.dataset.v; desenhar(); });
    el.querySelector("#pol-anc").onchange = e => { POL.ancora = e.target.checked; mudou(); desenhar(); };
    el.querySelector("#pol-cons").onclick = () => { POL = copia(CONSERVADOR); mudou(); desenhar(); };
    el.querySelectorAll("[data-pol]").forEach(i => i.addEventListener("change", () => { const [lado, k] = i.dataset.pol.split("."), v = parseNum(i.value);
      if (v == null) { i.value = n(POL[lado][k], 2); return; } POL[lado][k] = k === "lam" ? Math.max(0, Math.min(1, v)) : Math.max(0.01, Math.min(0.5, v)); mudou(); desenhar(); }));
  };
  desenhar();
}

function abaRealizado(el) {
  const H = D.historico_periodos.slice().sort((a, b) => b.ano - a.ano), col = ["A", "S1", "S2", "T1", "T2", "T3", "T4"];
  const cel = (c, ano) => !c ? `<td class="num">${Q.ausente("sem dado no período")}</td>` : `<td class="num" ${Q.item(itemReal(c, ano))}><b>${n(c.d_NE, 1)}</b><small>N ${n(c.d_N, 1)} · SE ${n(c.SE, 0)}</small></td>`;
  el.innerHTML = `<div class="cartao"><div class="cartao-cab"><h2>Descolamento realizado · NE (negrito) e N</h2><span class="fraco">R$/MWh, dados horários até ${dataBr(D.meta.dados_ate)}</span></div>
    <div class="tab-rola livre"><table class="tab prev"><thead><tr><th>Ano</th>${CAB.map(c => `<th class="num">${c}</th>`).join("")}</tr></thead>
    <tbody>${H.map(h => `<tr><th scope="row">${esc(h.rot)}${h.parcial ? ` <span class="fraco">parcial</span>` : ""}</th>${col.map(k => cel(h[k], h.ano)).join("")}</tr>`).join("")}</tbody></table></div>
    <p class="cartao-nota">Clique numa célula para comparar com a média do mesmo período (física do DESSEM, % da folga, posição).</p></div>
  <div class="cartao"><div class="cartao-cab"><h2>Mês a mês · NE (negrito), N e SE</h2><span class="fraco">◆ ano de referência da venda ancorada no NE</span></div>
    <div class="tab-rola livre"><table class="tab prev"><thead><tr><th>Ano</th>${MESC.map(m => `<th class="num">${m}</th>`).join("")}</tr></thead>
    <tbody>${H.map(h => `<tr><th scope="row">${esc(h.rot)}</th>${MESC.map((_, i) => { const k = `${h.ano}-${String(i + 1).padStart(2, "0")}`, c = h.M && h.M[k]; if (!c) return `<td class="num"><span class="fraco">·</span></td>`;
      return `<td class="num" ${Q.item(itemReal(c, h.ano))}><b>${n(c.d_NE, 1)}${anoRefVenda(k, "NE") === h.ano ? "◆" : ""}</b><small>N ${n(c.d_N, 1)} · SE ${n(c.SE, 0)}</small></td>`; }).join("")}</tr>`).join("")}</tbody></table></div>
    <p class="cartao-nota">Episódico e dependente do nível do SE: 2025 (SE ${n((H.find(h => h.ano === 2025) || {}).A ? H.find(h => h.ano === 2025).A.SE : null, 0)}) descolou muito mais que 2023 (SE no piso).</p></div>`;
}

/* ---------------- widget da Mesa: anos nas linhas, produtos nas colunas, o resultado na mesma linha ----------------
 * Mesma curva (ST, o mesmo localStorage) e mesmas contas da página: digitar aqui muda a página do Pricing e vice-versa.
 * ▸ em cada ano abre os 12 meses como campos; NE justo, N justo e compra · venda (política vigente) com ▲▼ contra o
 * valor anterior (o último resultado mostrado na Mesa). */
const ABERTOS_W = new Set(), ULT = {}, DELTA = {};
function valoresAno(a, x) {
  const g = x.vazio ? null : x.agregar(a.meses); if (!g) return null;
  const ne = x.cotarProduto(a.meses, "NE"), nn = x.cotarProduto(a.meses, "N");
  return { NE: g.NE, N: g.N, cNE: ne && ne.compra, vNE: ne && ne.venda, cN: nn && nn.compra, vN: nn && nn.venda };
}
function registrarDeltas(x) {
  C.PER.forEach(a => { const v = valoresAno(a, x), u = ULT[a.y];
    if (!v) { delete ULT[a.y]; delete DELTA[a.y]; return; }
    if (u) { const d = {}; let algo = false; Object.keys(v).forEach(k => { if (ok(v[k]) && ok(u[k])) { d[k] = v[k] - u[k]; if (Math.abs(d[k]) >= 0.05) algo = true; } }); if (algo) DELTA[a.y] = d; }
    ULT[a.y] = v; });
}
const mostra = v => ok(v) && Math.abs(v) >= 0.05;
const dlt = (...vs) => vs.some(mostra) ? `<small class="dlt" data-dica="Contra o valor anterior">${vs.map(v => mostra(v) ? `${seta(v)} ${n(Math.abs(v), 1)}` : "=").join(" · ")}</small>` : "";
function resultadoAno(a, sub, x) {
  const g = x.vazio ? null : x.agregar(a.meses);
  if (!g) return `<td class="res ini vazio-res" colspan="3"><span class="fraco">${x.vazio ? "digite o SE ←" : "sem SE neste ano ←"}</span></td>`;
  const c = x.cotarProduto(a.meses, sub), P = { rot: a.rot, meses: a.meses, k: a.k }, d = DELTA[a.y] || {};
  return `<td class="num res ini" ${Q.item(itemProduto(P, "NE"))}><b>${dn(g.NE)}</b>${dlt(d.NE)}</td><td class="num res" ${Q.item(itemProduto(P, "N"))}><b>${dn(g.N)}</b>${dlt(d.N)}</td>
    <td class="num res" ${Q.item(itemCotacao(P, sub, "compra"))}><b>${c ? `${dn(c.compra)} · ${dn(c.venda)}` : "—"}</b>${dlt(d["c" + sub], d["v" + sub])}</td>`;
}
function widgetPricing(corpo, ctx) {
  const sub = Q.selecao(ctx.wid, { sub: "NE" }, ctx.gp).sub === "N" ? "N" : "NE";
  ctx.acoes(`<span class="rot-seg">compra e venda</span>${Q.seletor(ctx.wid, "sub", SUBS, sub, "Submercado da compra e venda")}`);
  corpo.innerHTML = `<div class="wg-barra"><label class="rot-seg">Todos os anos com R$ <input type="text" class="campo cel curto" data-wtodos inputmode="decimal" placeholder="250" aria-label="SE de todos os anos (R$/MWh)"></label>
      <button type="button" class="btn mini" data-wacao="todos">Preencher todos os anos</button><button type="button" class="btn mini" data-wacao="limpar">Limpar</button>
      <span class="seg mini" role="group" aria-label="Sazonalidade do SE">${[["plana", "Plana"], ["hist", "Sazonal histórica"]].map(([v, t]) => `<button type="button" data-wsaz="${v}" aria-pressed="${ST.saz === v}">${t}</button>`).join("")}</span></div>
    <div class="wg-rola"><table class="tab wnen"><thead><tr><th>SE R$/MWh</th>${["Ano", "1S", "2S", "T1", "T2", "T3", "T4"].map(c => `<th class="num">${c}</th>`).join("")}<th class="num ini">NE justo</th><th class="num">N justo</th><th class="num" data-dica="Política ${esc(nomePol())}">Compra · venda ${sub}</th></tr></thead><tbody></tbody></table></div>
    <p class="wg-dica">Vale o nível mais específico; em cinza, o derivado · ▸ meses · Enter desce um ano, Tab ao lado, Esc desfaz · cole do Excel (linhas = anos) · clique no resultado para o detalhe.</p>`;
  const tb = corpo.querySelector(".wnen").tBodies[0];
  const linhas = () => { const x = avaliar(), info = x.r.info;
    tb.innerHTML = C.PER.map(a => { const ab = ABERTOS_W.has(a.y);
      return `<tr data-ano="${a.y}"><th scope="row"><button type="button" class="ico-btn mini-btn" data-wabrir="${a.y}" aria-expanded="${ab}" aria-label="${ab ? "Esconder" : "Abrir"} os meses de ${esc(a.rot)}" data-dica="${ab ? "Esconder" : "Abrir"} os 12 meses de ${esc(a.rot)}">${ab ? "▾" : "▸"}</button>${esc(a.rot)}</th>${[a, ...a.S, ...a.T].map(p => celula(p.k, p.meses, info)).join("")}${resultadoAno(a, sub, x)}</tr>
        ${ab ? `<tr class="meses-lin" data-meses="${a.y}"><td colspan="11"><div class="meses-grade w">${mesesHtml(a, info)}</div></td></tr>` : ""}`; }).join(""); };
  const rodape = () => { const x = avaliar(), av = [...new Set(x.r.avisos.map(textoAviso))], aP = anoP(), g = x.vazio ? null : x.agregar(aP.meses), trava = g && g.trava > 0.3;
    ctx.pe({ quando: quando(), estado: x.vazio ? "semdados" : av.length || trava ? "atencao" : "ok",
      estadoTxt: x.vazio ? "Sem dados: curva do SE vazia; digite na grade" : av.length ? "Atenção: " + av.join("; ") : trava ? `Mais de 30% das horas travadas no NE em ${aP.rot}` : "Normal",
      nota: av.length ? `<span class="aten" data-dica="${esc(av.join(" · "))}">${av.length} ${av.length === 1 ? "aviso" : "avisos"} na curva</span>` : `${nomePol()} · ${ST.saz === "hist" ? "sazonal histórica" : "plana"}` }); };
  const atualizar = () => { const x = avaliar(), info = x.r.info;
    registrarDeltas(x);
    tb.querySelectorAll("input[data-ck]").forEach(i => { if (i.disabled) return; const k = i.dataset.ck, f = info[k], dig = ST.ent[k] != null;
      i.placeholder = f && f.v != null && !f.digitado ? n(f.v, 1) : ""; i.classList.toggle("dig", dig); if (document.activeElement !== i) i.value = dig ? fmtEnt(ST.ent[k]) : ""; });
    tb.querySelectorAll("tr[data-ano]").forEach(tr => { const a = C.PER.find(z => z.y === +tr.dataset.ano); tr.querySelectorAll("td.res").forEach(td => td.remove()); tr.insertAdjacentHTML("beforeend", resultadoAno(a, sub, x)); });
    rodape(); };
  registrarDeltas(avaliar()); linhas(); rodape();
  tb.addEventListener("change", e => { const i = e.target.closest("input[data-ck]"); if (i) { gravarCampo(i); atualizar(); } });
  tb.addEventListener("keydown", e => teclaCurva(e, tb, atualizar));
  tb.addEventListener("paste", e => { const i = e.target.closest("input[data-ck]"); if (!i) return; const t = (e.clipboardData || window.clipboardData).getData("text"); if (!/[\t\n]/.test(t)) return;
    e.preventDefault(); colarCurva(i, t); atualizar(); i.value = ST.ent[i.dataset.ck] != null ? fmtEnt(ST.ent[i.dataset.ck]) : ""; i.classList.toggle("dig", ST.ent[i.dataset.ck] != null); });
  tb.addEventListener("click", e => { const b = e.target.closest("[data-wabrir]"); if (!b) return; const y = +b.dataset.wabrir; if (ABERTOS_W.has(y)) ABERTOS_W.delete(y); else ABERTOS_W.add(y); linhas(); const nb = tb.querySelector(`[data-wabrir="${y}"]`); if (nb) nb.focus(); });
  const todos = corpo.querySelector("[data-wtodos]");
  const aplicar = () => { const v = parseNum(todos.value); if (v == null) { todos.focus(); return; } preencherTodos(v); todos.value = ""; atualizar(); };
  todos.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); aplicar(); } else if (e.key === "Escape") todos.value = ""; });
  corpo.querySelector('[data-wacao="todos"]').onclick = aplicar;
  corpo.querySelector('[data-wacao="limpar"]').onclick = () => { ST.ent = {}; mudou(); atualizar(); Q.aviso("Curva do SE", "limpa: a grade está pronta para digitar"); };
  corpo.querySelectorAll("[data-wsaz]").forEach(b => b.onclick = () => { ST.saz = b.dataset.wsaz; mudou(); corpo.querySelectorAll("[data-wsaz]").forEach(z => z.setAttribute("aria-pressed", String(z === b))); atualizar(); });
}
// outra aba do navegador mudou a curva: a mesma curva aqui
addEventListener("storage", e => { if (e.key !== CH_CURVA || !C) return; const s = ls.json(CH_CURVA); if (!s || typeof s.ent !== "object") return;
  ST.ent = s.ent; ST.saz = s.saz === "hist" ? "hist" : "plana"; XC = null; const t = Q.rota().tela; if (t === "mesa" || t === "nen") Q.render(); });

/* ---------------- Mesa, alertas, comandos ---------------- */
const widgets = [{ id: "pricing", nome: "Pricing · curva do SE → descolamento", tam: "GG", ordem: 10, grupo: "azul", rota: "#nen/descolamento", montar: widgetPricing }];
function alertas() {
  const L = [];
  if (vazio()) L.push({ id: "nen:vazia", estado: "semdados", titulo: "Pricing sem curva do SE", desde: D.meta.rodada, prazo: 35, valor: Q.ausente("sem curva"), regra: "Sem dados: curva do SE vazia",
    texto: "O descolamento, a cotação e o widget do Pricing na Mesa dependem da curva do SE da mesa. Informe-a na aba Descolamento (ou “Todos os anos com R$”).", rota: "#nen/descolamento" });
  else [...new Set(avaliar().r.avisos.map(textoAviso))].slice(0, 3).forEach((t, i) => L.push({ id: "nen:aviso:" + t, estado: "disparado", titulo: "Curva do SE · " + t, desde: Q.u.isoHora(new Date()), regra: "Média dos filhos ou SE abaixo do piso", texto: t, rota: "#nen/descolamento" }));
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
  Q.aposMontar = () => { const i = document.querySelector(`#nen-curva input[data-ck="A${y}"]`); if (i) { i.scrollIntoView({ block: "center" }); i.focus(); i.closest("tr").classList.add("destaque"); }
    const c = document.querySelector(`.tab.cot th[scope=row]`); if (aba === "compra" && c) { const r = [...document.querySelectorAll(".tab.cot tr")].find(tr => tr.querySelector("th") && tr.querySelector("th").textContent.trim().startsWith(String(y))); if (r) { r.classList.add("destaque"); r.scrollIntoView({ block: "center" }); } } };
  Q.ir(`#nen/${aba}`);
}
function comandos() {
  return C.PER.flatMap(a => [
    { titulo: `Pricing · ${a.rot}`, sub: `curva do SE e descolamento de ${a.rot}`, chaves: [String(a.y), a.rot, "ano", "curva", "descolamento", "se"], acao: () => irAno(a.y, "descolamento") },
    { titulo: `Pricing · compra e venda ${a.rot}`, sub: `cotação do NE e do N em ${a.rot}`, chaves: [String(a.y), a.rot, "compra", "venda", "cotacao"], acao: () => irAno(a.y, "compra") },
  ]);
}

Q.registrar({
  id: "nen", codigo: "nen", tecla: 3, nome: "Pricing", icone: "nen", sinonimos: ["descolamento", "preco", "cotacao", "nordeste", "norte"],
  pergunta: "Quanto o NE e o N descolam do SE, e a que preço comprar e vender?",
  carregar: () => Promise.all(CHAVES.map(k => Q.json(`pricing_descolamento/${k}.json`).then(v => { D[k] = v; }))).then(() => {
    if (!window.ContaDescolamento || !window.CVC) throw new Error("Faltam as contas do app: descolamento_conta.js e compra_venda_conta.js."); criar(); }),
  frescor: () => `<span class="fr-lbl">Deck ${rot(D.meta.deck)} · ${esc(D.meta.versao)}</span>${frHtml()}`,
  abas: [{ id: "descolamento", nome: "Descolamento", montar: abaDescolamento, chaves: ["curva", "se", "justo"] }, { id: "compra", nome: "Compra e venda", montar: abaCompra, chaves: ["cotacao", "politica", "conservador"] }, { id: "realizado", nome: "Realizado", montar: abaRealizado, chaves: ["historico"] }],
  widgets, alertas, comandos,
});
})();
