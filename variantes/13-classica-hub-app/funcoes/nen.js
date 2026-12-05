/* funcoes/nen.js · Pricing Descolamento (NE e N) no hub · variante 13
 *
 * Conteúdo e contas REAIS do app (quant-energia-app/web/pricing_descolamento): os dados vêm de dados/pricing_descolamento/
 * (cópia do que o app serve) e as contas, sem alteração, de app/pricing_descolamento/descolamento_conta.js
 * (ContaDescolamento: resolver a curva, calcular o modelo exato por mês e cenário, agregar, porAno) e
 * compra_venda_conta.js (CVC: precificar, cotarLado, vendaProduto…). As funções de página do app que montam a cotação
 * (valoresPorAno, histMes, realizadoProduto, mesesDoProduto, cotarProduto, calcComp, linhaProduto, compraAnoPelosTri,
 * painelBacktest, sensibilidade) estão portadas abaixo em criarCalc, com o submercado como parâmetro no lugar das
 * variáveis globais SUB/MODO do app: a conta é a mesma. criarCalc roda também em node (teste de conferência).
 * DADOS REAIS: não commitar.
 */
(function (raiz) {
"use strict";

/* =====================================================================================================================
   1. CONTAS (portadas de app.js e compra_venda.js; sem DOM)
   ===================================================================================================================== */
const CHAVES = ["meta", "sazonal_se", "meses", "historico_periodos", "fund_periodos", "cv_backtest", "cv_historico"];
const CONSERVADOR = { compra: { p: 0.30, alfa: 0.10, lam: 1 }, venda: { p: 0.30, alfa: 0.10, lam: 1 }, ancora: true };
const MESC = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const rotM = p => `${MESC[+p.slice(5, 7) - 1]}/${p.slice(2, 4)}`;

function criarCalc(D, ContaDescolamento, CVC) {
  const M = D.meses, SAZ = D.sazonal_se.fator, meta = D.meta, CVH = D.cv_historico, CVB = D.cv_backtest;
  const CONTA = ContaDescolamento.criar(M, SAZ);
  const IDX = CONTA.IDX, horas = CONTA.horas, mesN = p => +p.slice(5, 7);
  // rótulos dos períodos de cada ano do horizonte (como em app.js)
  const PER = CONTA.PER.map(a => {
    const yy = String(a.y).slice(2);
    return { ...a, rot: a.meses.length === 12 ? String(a.y) : `${rotM(a.meses[0]).slice(0, 3)}–${rotM(a.meses.at(-1))}`, parcial: a.meses.length < 12,
      S: a.S.map(s => ({ ...s, rot: `${s.s}º sem/${yy}` })), T: a.T.map(t => ({ ...t, rot: `T${t.t}/${yy}` })) };
  });
  function produtos(tipo) {
    const L = [];
    PER.forEach(a => {
      if (tipo === "ano") L.push({ rot: a.rot, meses: a.meses, parcial: a.meses.length < 12, tipo, y: a.y });
      if (tipo === "sem") a.S.forEach(s => s.meses.length && L.push({ rot: s.rot, meses: s.meses, parcial: s.meses.length < 6, tipo, y: a.y }));
      if (tipo === "tri") a.T.forEach(t => t.meses.length && L.push({ rot: t.rot, meses: t.meses, parcial: t.meses.length < 3, tipo, y: a.y }));
      if (tipo === "mes") a.meses.forEach(p => L.push({ rot: rotM(p), meses: [p], parcial: false, tipo, y: a.y }));
    });
    return L;
  }
  function rotuloChave(k) {
    if (k[0] === "A") return k.slice(1); if (k[0] === "M") return rotM(k.slice(1));
    const [y, i] = k.slice(1).split("-"); return k[0] === "S" ? `${i}º sem/${y.slice(2)}` : `T${i}/${y.slice(2)}`;
  }
  const primeiroAnoCheio = () => (PER.find(a => !a.parcial) || PER[0]);

  // histórico realizado do mês do calendário (cv_historico): o maior (menos negativo) valor em fração da folga (compra_venda.js histMes)
  function histMes(p, sub) {
    const arr = (CVH[sub] || {})[mesN(p)]; if (!arr || !arr.length) return null;
    const b = arr.reduce((a, x) => (x[1] > a[1] ? x : a)); return { f: b[1], ano: b[0], se: b[2], d: b[3] };
  }
  // SE e descolamento realizados do MESMO produto em um ano, ponderados por horas (compra_venda.js realizadoProduto)
  function realizadoProduto(ms, ano, sub) {
    let h = 0, se = 0, d = 0;
    for (const p of ms) {
      const mm = p.slice(5, 7), r = CVH.real[`${ano}-${mm}`]; if (!r) return null;
      const hh = new Date(ano, +mm, 0).getDate() * 24;
      h += hh; se += r[0] * hh; d += r[sub === "NE" ? 1 : 2] * hh;
    }
    return { se: se / h, d: d / h };
  }
  // ano de referência da venda ancorada de um mês do calendário (compra_venda.js anoRefVenda)
  function anoRefVenda(mes, sub) {
    const arr = (CVH[sub] || {})[String(+mes.slice(5, 7))]; if (!arr || !arr.length) return null;
    return arr.reduce((a, x) => (x[1] > a[1] ? x : a))[0];
  }

  // avaliação de uma curva: resolve, calcula o modelo e expõe as contas que dependem de RES (memo por submercado)
  function avaliar(ENT, sazModo, EST) {
    const r = CONTA.resolver(ENT || {}, sazModo || "plana");
    const RES = CONTA.calcular(r.se);
    const vazio = !Object.keys(RES).length;
    const agregar = ms => CONTA.agregar(RES, ms);
    const porAno = (ms, sub, pld) => CONTA.porAno(RES, ms, sub, pld);
    // valor de cada ano climático no produto (média dos meses ponderada por horas); só anos presentes em todos os meses
    function valoresPorAno(ms, sub) {
      const H = horas(ms), wm = p => M[IDX[p]].horas / H;
      const ids = RES[ms[0]].cen.map(c => c.id).filter(id => ms.every(p => RES[p].cen.some(c => c.id === id)));
      return ids.map(id => ({ ano: id.split("|")[0], v: ms.reduce((a, p) => a + RES[p].cen.find(x => x.id === id)[sub] * wm(p), 0) }));
    }
    function mesesDoProduto(ms, sub) {
      return ms.map(p => { const h = histMes(p, sub), folga = Math.max(RES[p].se - M[IDX[p]].piso, 0);
        return { mes: p, h: M[IDX[p]].horas, se: RES[p].se, anos: RES[p].cen.map(c => c[sub]), ids: RES[p].cen.map(c => c.id.split("|")[0]), hist: h ? h.f * folga : null, info: h }; });
    }
    function cotarProduto(ms, sub) {
      const g = ms.length ? agregar(ms) : null; if (!g) return null;
      const anos = valoresPorAno(ms, sub), amostra = anos.map(a => a.v), justo = g[sub];
      if (!amostra.length) return null;
      const meses = mesesDoProduto(ms, sub);
      let compra = CVC.cotarLado(amostra, "compra", EST.compra), limitada = false;
      let venda = EST.ancora ? CVC.vendaProduto(meses, EST.venda, true) : CVC.cotarLado(amostra, "venda", EST.venda);
      if (compra > justo) { compra = justo; limitada = true; }      // a compra nunca fica acima do justo
      if (venda < justo) { venda = justo; limitada = true; }
      return { se: g.se, justo, compra, venda, anos, meses, ms, n: amostra.length, limitada, sub };
    }
    // composição do ano ("Fechar o ano"): contribuição de cada pedaço para a cotação do ano (compra_venda.js calcComp)
    function calcComp(a, sub) {
      const c = a && !vazio ? cotarProduto(a.meses, sub) : null; if (!c) return null;
      const H = horas(a.meses), ancora = EST.ancora, vA = valoresPorAno(a.meses, sub); if (!vA.length) return null;
      const pior = vA.reduce((x, y) => (y.v < x.v ? y : x)), melhor = vA.reduce((x, y) => (y.v > x.v ? y : x));
      const usa = m => { const mod = CVC.precificar(m.anos, EST.venda).venda; return m.hist != null ? Math.max(mod, m.hist) : mod; };
      const porMes = {}; c.meses.forEach(m => { porMes[m.mes] = usa(m); });
      const doAno = (ms, ref) => valoresPorAno(ms, sub).find(x => x.ano === ref.ano).v;
      const venda0 = ms => ancora ? ms.reduce((t, p) => t + porMes[p] * M[IDX[p]].horas, 0) / horas(ms) : doAno(ms, melhor);
      const compra0 = ms => doAno(ms, pior);
      const dC = c.compra - compra0(a.meses), dV = c.venda - venda0(a.meses);
      const lin = (rot, ms, nivel) => { const g = agregar(ms), co = compra0(ms) + dC, ve = venda0(ms) + dV;
        return { rot, ms, nivel, w: horas(ms) / H, se: g.se, compra: co, justo: g[sub], venda: ve }; };
      return { c, H, ancora, pior, melhor, dC, dV, lin };
    }
    function linhaProduto(k, rot, ms, nivel, modo, sub) {
      if (!ms.length) return null;
      const c = cotarProduto(ms, sub), contrib = k ? k.lin(rot, ms, nivel) : null;
      const solo = c ? { rot, ms, nivel, w: contrib ? contrib.w : 0, se: c.se, compra: c.compra, justo: c.justo, venda: c.venda } : null;
      const base = modo === "ano" && contrib ? contrib : solo;
      return base ? { ...base, solo, contrib } : null;
    }
    // indicativo (D074): a compra do ano montada pelos trimestres cotados sozinhos
    function compraAnoPelosTri(ms, sub) {
      const a = PER.find(x => x.meses.length === 12 && x.meses.length === ms.length && x.meses.every(p => ms.includes(p))); if (!a) return null;
      const cs = a.T.map(t => cotarProduto(t.meses, sub)); if (cs.some(x => !x)) return null;
      return a.T.reduce((t, x, i) => t + cs[i].compra * horas(x.meses), 0) / horas(a.meses);
    }
    const MEMO = {};
    const comp = (a, sub) => { const ch = a.y + "|" + sub; if (!(ch in MEMO)) MEMO[ch] = calcComp(a, sub); return MEMO[ch]; };
    // cotação de um produto da lista (Resumo): sozinho, ou a contribuição para o ano com "Fechar o ano" (compra_venda.js cotRef)
    function cotRef(p, sub, prod, cref) {
      if (prod === "ano") return cotarProduto(p.meses, sub);
      const a = PER.find(x => x.meses.includes(p.meses[0])); if (!a) return cotarProduto(p.meses, sub);
      const nivel = prod === "sem" ? 1 : prod === "tri" ? 2 : 3;
      return linhaProduto(comp(a, sub), p.rot, p.meses, nivel, cref, sub);
    }
    // grade compacta: ano, semestres e trimestres de um ano (+ meses), sozinho ou fechando o ano
    function linhasAno(a, sub, cref) {
      const k = comp(a, sub);
      const cols = [linhaProduto(k, a.rot, a.meses, 0, cref, sub), ...a.S.map(x => linhaProduto(k, x.rot, x.meses, 1, cref, sub)), ...a.T.map(x => linhaProduto(k, x.rot, x.meses, 2, cref, sub))];
      const meses = () => a.meses.map(pp => linhaProduto(k, rotM(pp), [pp], 3, cref, sub));
      return { k, cols, meses };
    }
    // choque no SE (app.js sensibilidade): Δ por ano e semestre
    function choque(valor, un) {
      const aj = un === "pct" ? x => x * (1 + valor / 100) : x => x + valor;
      const ch = CONTA.calcular(r.se, aj);
      const anos = produtos("ano"), sems = produtos("sem");
      const L = anos.flatMap(a => [a, ...sems.filter(x => x.meses.every(p => a.meses.includes(p)) && x.meses.length < a.meses.length)]);
      return L.map(p => { const a = agregar(p.meses), b = CONTA.agregar(ch, p.meses); return a && b ? { p, ano: anos.includes(p), a, b } : null; }).filter(Boolean);
    }
    return { r, RES, vazio, agregar, porAno, valoresPorAno, mesesDoProduto, cotarProduto, calcComp: comp, linhaProduto, compraAnoPelosTri, cotRef, linhasAno, choque, EST };
  }

  // backtest da política (compra_venda.js painelBacktest): cada período com o mesmo peso
  function backtest(sub, prod, EST) {
    const tipo = prod === "sem" ? "sem" : "tri";
    const casos = CVB.casos.filter(c => c.tipo === tipo), porPer = {};
    casos.forEach(c => {
      const am = c.anos[sub], r = c.real[sub], meses = c.meses.map(m => ({ h: m.h, anos: m.anos[sub], hist: m.hist[sub] }));
      const comp = CVC.cotarLado(am, "compra", EST.compra);
      const ven = EST.ancora ? CVC.vendaProduto(meses, EST.venda, true) : CVC.cotarLado(am, "venda", EST.venda);
      (porPer[c.periodo] = porPer[c.periodo] || []).push({ pc: r < comp ? 1 : 0, pv: r > ven ? 1 : 0, gc: r - comp, gv: ven - r, l: ven - comp, deck: c.deck, real: r, comp, ven });
    });
    const per = Object.keys(porPer).sort(), med = (L, k) => L.reduce((a, x) => a + x[k], 0) / L.length;
    const linhas = per.map(p => ({ p, n: porPer[p].length, pc: med(porPer[p], "pc"), pv: med(porPer[p], "pv"), gc: med(porPer[p], "gc"), gv: med(porPer[p], "gv"), l: med(porPer[p], "l"), casos: porPer[p] }));
    const tot = k => linhas.reduce((a, x) => a + x[k], 0) / linhas.length;
    return { tipo, casos: casos.length, linhas, tot: { pc: tot("pc"), pv: tot("pv"), gc: tot("gc"), gv: tot("gv"), l: tot("l") } };
  }

  return { D, M, meta, CONTA, IDX, horas, PER, produtos, rotuloChave, primeiroAnoCheio, histMes, realizadoProduto, anoRefVenda, avaliar, backtest, CVC };
}

if (typeof module !== "undefined" && module.exports) { module.exports = { criarCalc, CONSERVADOR, CHAVES }; return; }

/* =====================================================================================================================
   2. INTERFACE NO HUB
   ===================================================================================================================== */
const Hub = raiz.Hub;
if (!Hub) return;
const U = Hub.u, { esc, n, sn, pct, rot, rotLongo, dataBr, dataHoraBr, MES, parseNum, eixo, S, ls } = U;
const dn = (v, c = 1) => n(v, c);
const fmtV = (v, pld, se) => pld ? n(v + se, 1) : dn(v);        // descolamento ou PLD implícito (SE + descolamento)
const setK = (el, alvo) => { const m = Hub.k(alvo).match(/"([^"]+)"/); el.dataset.k = m[1]; return el; };
const tecla = t => `<span class="tecla">${t}</span>`;
const sec = (num, titulo, id) => `<h2${id ? ` id="${id}"` : ""}><span class="sn">${num}</span>${titulo}</h2>`;
const niv = (grupo, ops, atual, rot_) => `<span class="niv" role="group" aria-label="${rot_}">${ops.map(([v, t]) => `<button type="button" data-nv="${grupo}" data-v="${v}" aria-pressed="${String(atual) === String(v)}">${t}</button>`).join("")}</span>`;
const filtro = (rot_, html) => `<div class="filtros"><span class="f-rot">${rot_}</span>${html}</div>`;

/* ---------------- estado (curva única para Descolamento e Compra e venda; o app guardava duas) ---------------- */
const CH_CURVA = "quantia-13.nen.curva", CH_POL = "quantia-13.nen.politica";
const ST = (() => { const s = ls.json(CH_CURVA); return s && typeof s.ent === "object" ? { ent: s.ent, saz: s.saz === "hist" ? "hist" : "plana" } : { ent: {}, saz: "plana" }; })();
const copia = o => JSON.parse(JSON.stringify(o));
let EST = (() => { const s = ls.json(CH_POL); return s && s.compra && s.venda && typeof s.ancora === "boolean" ? s : copia(CONSERVADOR); })();
const salvarCurva = () => ls.setJson(CH_CURVA, ST), salvarPol = () => ls.setJson(CH_POL, EST);
const UI = { sub: "NE", modo: "d", prod: "ano", choque: 10, choqueUn: "rs", fund: "ano", cSub: "NE", cModo: "d", cref: "sozinho", justo: false,
  rProd: "ano", btSub: "NE", btTipo: "tri", hSub: "NE", hModo: "d", mMed: "pct", mIni: "2025", mVal: false,
  abC: new Set(), abR: new Set(), abK: new Set(), det: null };

let CALC = null, D = null, CARGA = null, XC = null;
function dados() {
  if (!CARGA) CARGA = Promise.all(CHAVES.map(k => Hub.carregar(`pricing_descolamento/${k}.json`).then(v => [k, v]))).then(par => {
    D = Object.fromEntries(par);
    if (!raiz.ContaDescolamento || !raiz.CVC) throw new Error("Faltam as contas do app: inclua app/pricing_descolamento/descolamento_conta.js e compra_venda_conta.js em index.html.");
    CALC = criarCalc(D, raiz.ContaDescolamento, raiz.CVC);
    Hub.alertas();
    return CALC;
  }).catch(e => { CARGA = null; throw e; });
  return CARGA;
}
const extra = k => Hub.carregar(`pricing_descolamento/${k}.json`);
const X = () => XC || (XC = CALC.avaliar(ST.ent, ST.saz, EST));
const invalida = () => { XC = null; };
const vazio = () => !Object.keys(ST.ent).length;
const mesmosPar = () => JSON.stringify([EST.compra, EST.venda]) === JSON.stringify([CONSERVADOR.compra, CONSERVADOR.venda]);
const nomePol = () => !mesmosPar() ? "Personalizado" : EST.ancora ? "Conservador" : "Conservador, sem âncora";
const anoP = () => CALC.primeiroAnoCheio();
const meta = () => CALC.meta;
const horiz = () => `${rot(meta().horizonte[0])} a ${rot(meta().horizonte[1])}`;
const nCen = () => { const ids = new Set(); CALC.M.forEach(m => m.cen.forEach(c => ids.add(c.id))); return ids.size; };
const metaLinha = extraTxt => `<p class="meta"><span>Deck NEWAVE ${rot(meta().deck)}</span><span>Modelo ${esc(meta().versao)}</span><span>Dados horários até ${dataBr(meta().dados_ate)}</span><span>${nCen()} anos climáticos (2021–2026)</span><span>Rodada de ${dataHoraBr(meta().rodada)}</span>${extraTxt || ""}<span class="selo-real">dados reais</span></p>`;
let REPINTA = null;                                   // repinta a aba atual depois de mudar a curva ou a política
function mudou() { invalida(); salvarCurva(); if (REPINTA) REPINTA(); Hub.alertas(); }

/* ---------------- curva do SE (entrada: igual nas abas Descolamento e Compra e venda) ---------------- */
const fmtEnt = v => n(v, 2).replace(/,00$/, "").replace("−", "-");
const textoAviso = a => a.tipo === "media"
  ? `${CALC.rotuloChave(a.chave)}: os períodos informados dão média ${n(a.media, 1)}, diferente de ${n(a.v, 1)}.`
  : `${rot(a.mes)}: SE derivado de ${n(a.v, 1)} abaixo do piso (${n(a.piso, 2)}); descolamento zero.`;
function curvaHTML(nota) {
  return `<div class="curva-box" id="curva-box">
    <div class="curva-ctl">
      <span class="grupo-b"><label for="c-todos">Preencher todos os anos com R$</label><input class="todos" id="c-todos" inputmode="decimal" placeholder="270" autocomplete="off"><button type="button" class="btn prim" id="c-aplicar">Aplicar</button><button type="button" class="btn" id="c-limpar">Limpar curva</button></span>
      <span class="grupo-b">Dentro do período ${niv("saz", [["plana", "plana"], ["hist", "sazonalidade histórica do SE"]], ST.saz, "Distribuição dentro do período")}</span>
    </div>
    <div class="curva-rol" id="curva-rol"></div>
    <ul class="avisos-c" id="c-avisos"></ul>
    <div class="curva-pe"><span><i class="sw i"></i>digitado</span><span><i class="sw d"></i>derivado (cinza): fecha a média do nível acima, ponderada por horas</span><span>vale o nível mais específico</span><span>Enter desce ao ano seguinte · Esc desfaz · cole uma linha do Excel</span></div>
    <p class="leg" id="c-leg"></p>${nota ? `<p class="leg">${nota}</p>` : ""}
  </div>`;
}
function curvaTabela() {
  const r = X().r;
  const inp = (k, ok) => `<input data-ck="${k}" inputmode="decimal" autocomplete="off" ${ok ? "" : "disabled tabindex=\"-1\""} aria-label="SE ${esc(CALC.rotuloChave(k))} em R$/MWh">`;
  let h = `<table class="curva-t"><colgroup><col style="width:92px"><col><col class="gs"><col><col><col><col><col><col style="width:78px"><col style="width:112px"><col style="width:112px"></colgroup>
    <thead><tr><th style="text-align:left">SE R$/MWh</th><th>Ano</th><th class="gs">1º sem</th><th>2º sem</th><th class="gs">T1</th><th>T2</th><th>T3</th><th>T4</th><th></th><th class="res gs"><span style="color:var(--accent)">●</span> NE justo</th><th class="res"><span style="color:var(--serie-2)">●</span> N justo</th></tr></thead><tbody>`;
  CALC.PER.forEach(a => {
    const ab = UI.abC.has(a.y);
    h += `<tr data-ano="${a.y}"><th class="ya" scope="row">${esc(a.rot)}</th><td>${inp(a.k, true)}</td>${a.S.map((s, i) => `<td class="${i ? "" : "gs"}">${inp(s.k, s.meses.length)}</td>`).join("")}${a.T.map((t, i) => `<td class="${i ? "" : "gs"}">${inp(t.k, t.meses.length)}</td>`).join("")}
      <td class="abre"><button type="button" data-abrec="${a.y}" aria-expanded="${ab}">${ab ? "▾ meses" : "▸ meses"}</button></td>
      <td class="res ne gs" data-res="${a.y}:NE"></td><td class="res" data-res="${a.y}:N"></td></tr>`;
    if (ab) h += `<tr class="meses"><td></td><td colspan="8"><div class="mes-grade">${MES.map((mm, i) => { const p = `${a.y}-${String(i + 1).padStart(2, "0")}`, ok = CALC.IDX[p] != null;
      return `<label><span class="ml">${mm}</span>${inp("M" + p, ok)}</label>`; }).join("")}</div></td><td colspan="2"></td></tr>`;
  });
  return h + `</tbody></table>`;
}
function pintarCurva(box) {
  box = box || document.getElementById("curva-box"); if (!box) return;
  const x = X(), r = x.r, piso = meta().piso;
  box.querySelectorAll("input[data-ck]").forEach(i => {
    const k = i.dataset.ck, inf = r.info[k], dig = ST.ent[k] != null;
    if (document.activeElement !== i) i.value = dig ? fmtEnt(ST.ent[k]) : "";
    i.placeholder = !dig && inf && inf.v != null ? n(inf.v, 1) : "";
    i.classList.toggle("dig", dig);
    i.classList.toggle("alerta", !!(inf && inf.v != null && inf.v < piso));
    i.title = dig ? "digitado: apague para voltar a derivar" : inf && inf.v != null ? (inf.media ? "média dos meses informados" : "derivado: digite para informar") : "sem preço: digite para informar";
  });
  box.querySelectorAll("td[data-res]").forEach(td => {
    const [y, sub] = td.dataset.res.split(":"), a = CALC.PER.find(p => p.y === +y), g = x.agregar(a.meses);
    if (!g) { td.innerHTML = `<span class="fraco">—</span>`; td.removeAttribute("data-k"); return; }
    td.innerHTML = `<b>${dn(g[sub])}</b><span class="fx">${dn(g[sub + "min"])} a ${dn(g[sub + "max"])}</span>`;
    setK(td, () => detalheProduto(a.rot, a.meses, sub, false));
  });
  const av = [...new Set(r.avisos.map(textoAviso))];
  box.querySelector("#c-avisos").innerHTML = av.slice(0, 6).map(t => `<li>${esc(t)}</li>`).join("") + (av.length > 6 ? `<li>… e mais ${av.length - 6} avisos</li>` : "");
  box.querySelector("#c-leg").textContent = `Dentro de cada período sem preço próprio, a curva é ${ST.saz === "hist" ? `distribuída pela sazonalidade média do SE (${D.sazonal_se.anos[0]}–${D.sazonal_se.anos.at(-1)}, instável entre anos)` : "plana"}. Piso ${n(piso, 2)} e teto ${n(meta().teto, 2)} R$/MWh de ${meta().deck.slice(0, 4)} (usados em todo o horizonte, ${horiz()}). À direita, o descolamento justo do ano e a faixa entre anos climáticos: clique para ver ano a ano.`;
  box.querySelectorAll('[data-nv="saz"]').forEach(b => b.setAttribute("aria-pressed", b.dataset.v === ST.saz));
}
function montaCurva(box) {
  box.querySelector("#curva-rol").innerHTML = curvaTabela();
  pintarCurva(box);
}
function proximaChave(k) {   // mesma coluna no ano seguinte (Enter)
  const m = k.match(/^([ASTM])(\d{4})(.*)$/); if (!m) return null;
  return m[1] + (+m[2] + 1) + m[3];
}
function ligarCurva(box) {
  montaCurva(box);
  const confirma = i => { const v = parseNum(i.value); if (v == null) delete ST.ent[i.dataset.ck]; else ST.ent[i.dataset.ck] = v; i.dataset.orig = i.value; mudou(); };
  box.addEventListener("change", e => { const i = e.target; if (i.matches("input[data-ck]") && i.value !== i.dataset.orig) confirma(i); });
  box.addEventListener("focusin", e => { const i = e.target; if (i.matches("input[data-ck]")) { i.dataset.orig = i.value; setTimeout(() => { try { i.select(); } catch (x) { } }, 0); } });
  box.addEventListener("keydown", e => {
    const i = e.target; if (!i.matches("input[data-ck]")) return;
    if (e.key === "Escape") { e.preventDefault(); i.value = i.dataset.orig || ""; i.select(); return; }
    if (e.key === "Enter") {
      e.preventDefault();
      if (i.value !== i.dataset.orig) confirma(i);
      let p = proximaChave(i.dataset.ck), alvo = null;
      while (p && !alvo) { alvo = box.querySelector(`input[data-ck="${p}"]:not(:disabled)`); if (!alvo && !CALC.PER.some(a => a.y === +p.slice(1, 5))) break; if (!alvo) p = proximaChave(p); }
      if (alvo) alvo.focus();
    }
  });
  box.addEventListener("paste", e => {
    const i = e.target; if (!i.matches("input[data-ck]")) return;
    const txt = (e.clipboardData || window.clipboardData).getData("text"); if (!/[\t\n]/.test(txt.trim())) return;
    e.preventDefault();
    const vals = txt.trim().split(/[\t\n\r]+/).map(parseNum), todos = [...box.querySelectorAll("input[data-ck]:not(:disabled)")];
    let j = todos.indexOf(i);
    vals.forEach(v => { const alvo = todos[j++]; if (!alvo) return; if (v == null) delete ST.ent[alvo.dataset.ck]; else ST.ent[alvo.dataset.ck] = v; });
    mudou();
  });
  box.addEventListener("click", e => {
    const t = e.target;
    const ab = t.closest("[data-abrec]"); if (ab) { const y = +ab.dataset.abrec; UI.abC.has(y) ? UI.abC.delete(y) : UI.abC.add(y); montaCurva(box); return; }
    if (t.closest("#c-aplicar")) { const v = parseNum(box.querySelector("#c-todos").value); if (v == null) { box.querySelector("#c-todos").focus(); return; } preencherTodos(v); return; }
    if (t.closest("#c-limpar")) { ST.ent = {}; mudou(); return; }
    const sz = t.closest('[data-nv="saz"]'); if (sz) { ST.saz = sz.dataset.v; mudou(); }
  });
  box.querySelector("#c-todos").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); box.querySelector("#c-aplicar").click(); } });
}
function preencherTodos(v) { ST.ent = {}; CALC.PER.forEach(a => { ST.ent[`A${a.y}`] = v; }); mudou(); }
const curvaVaziaHTML = onde => `<div class="curva-vazia"><b>A curva do SE está vazia.</b><span>Como no app, nada é pré-preenchido: informe o SE na grade ${onde || "acima"} (ou preencha todos os anos de uma vez) para ver o resultado.</span></div>`;

/* ---------------- detalhe de um produto (dica do app: SE, NE, N, PLDs e cada ano climático) ---------------- */
function detalheProduto(rotulo, ms, sub, pld) {
  const x = X(), g = x.agregar(ms); if (!g) return;
  const linhas = x.porAno(ms, sub, pld), comp = linhas.filter(l => !l.parcial), vs = comp.map(l => l.v);
  const mais = Math.min(...vs), menos = Math.max(...vs), justo = (pld ? g.se : 0) + g[sub], f = v => pld ? n(v, 1) : dn(v);
  Hub.detalhe(`${pld ? "PLD implícito" : "Descolamento"} do ${sub} · ${rotulo}`, `<dl><dt>SE informado</dt><dd>${n(g.se, 1)}</dd><dt>Descolamento NE</dt><dd>${dn(g.NE)}</dd><dt>Descolamento N</dt><dd>${dn(g.N)}</dd><dt>PLD implícito NE</dt><dd>${n(g.se + g.NE, 1)}</dd><dt>PLD implícito N</dt><dd>${n(g.se + g.N, 1)}</dd><dt>Horas travadas do NE</dt><dd>${pct(g.trava)}</dd></dl>
    <h4 style="margin:4px 0 0;font-size:0.9rem">Por ano climático (${sub}${pld ? ", PLD implícito" : ""})</h4>
    <div class="rolagem"><table><thead><tr><th>Ano</th><th class="n">Valor</th><th></th></tr></thead><tbody>${linhas.map(l => `<tr><th>${l.ano}</th><td class="n">${f(l.v)}</td><td class="marca-x">${l.parcial ? `parcial (${rot(l.meses[0])}${l.meses.length > 1 ? "–" + rot(l.meses.at(-1)) : ""})` : comp.length > 1 && l.v === mais ? "← mais descolado" : comp.length > 1 && l.v === menos ? "← menos descolado" : ""}</td></tr>`).join("")}
      <tr class="tot"><th><b>Preço justo</b></th><td class="n"><b>${f(justo)}</b></td><td></td></tr></tbody></table></div>
    <p class="leg">Cada ano traz vento, sol, hidrologia e o k observado nele. Preço justo = média dos cenários em cada mês, depois média por horas; faixa = cada ano agregado no período.${linhas.some(l => l.parcial) ? " O ano parcial entra só nos meses que tem." : ""}</p>`);
}

/* ---------------- resposta-título: o produto principal com preço ---------------- */
function produtoPrincipal() {
  const x = X(); if (x.vazio) return null;
  const cand = [anoP(), ...CALC.PER.filter(a => a !== anoP())];
  for (const a of cand) { if (x.agregar(a.meses)) return { rot: a.rot, meses: a.meses, a }; }
  for (const t of ["sem", "tri", "mes"]) { const p = CALC.produtos(t).find(q => x.agregar(q.meses)); if (p) return { rot: p.rot, meses: p.meses, a: null }; }
  return null;
}
const realizado = (ano, campo) => { const a = D.historico_periodos.find(h => h.ano === ano); return a ? a[campo || "A"] : null; };
const ultimoRealCheio = () => D.historico_periodos.filter(h => !h.parcial).sort((a, b) => b.ano - a.ano)[0];
function tile(r, v, d, alvo, cls = "") { return `<div class="tile ${alvo ? "k" : ""} ${cls}" ${alvo ? Hub.k(alvo) : ""} ${alvo ? 'tabindex="0" role="button"' : ""}><span class="r">${r}</span><span class="v">${v}</span><span class="d">${d}</span></div>`; }
function tilesVazio() {
  const ur = ultimoRealCheio(), rr = ur.A;
  return [tile("Horizonte do deck " + rot(meta().deck), `<span class="num peq">${horiz()}</span>`, `${CALC.M.length} meses; fora dele a curva não é aceita`, { t: "Horizonte do deck", l: [["Deck NEWAVE", rot(meta().deck)], ["Primeiro mês", rotLongo(meta().horizonte[0])], ["Último mês", rotLongo(meta().horizonte[1])], ["Meses", String(CALC.M.length)]], n: "O mês corrente não é precificado nesta versão do modelo." }),
    tile("Piso e teto do PLD " + meta().deck.slice(0, 4), `<span class="num peq">${n(meta().piso, 2)} · ${n(meta().teto, 2)}</span>`, "R$/MWh; usados em todo o horizonte", null),
    tile(`NE realizado em ${ur.ano}`, `<span class="num">${dn(rr.d_NE)}</span>`, `N ${dn(rr.d_N)} · SE médio ${n(rr.SE, 1)}`, () => detalheReal(rr, "NE")),
    tile("Cenários do modelo", `<span class="num">${nCen()}</span> anos`, "anos climáticos 2021–2026, mesmo peso", null)];
}

/* ================= ABA 1 · DESCOLAMENTO ================= */
async function abaDescolamento(area) {
  await dados(); area.classList.add("nen");
  area.innerHTML = `<section class="cab" id="d-cab"></section>
    <div class="tiles" id="d-tiles"></div>
    <section class="secao">${sec("1", "Informe o SE no nível em que tiver preço")}
      <p class="sub">PLD médio do SE (R$/MWh) por ano, semestre, trimestre ou mês, só dentro do horizonte do deck (${horiz()}). Vale o nível mais específico; os demais períodos do ano são derivados para fechar a média ponderada por horas. A mesma curva vale na aba Compra e venda.</p>
      ${curvaHTML()}</section>
    <section class="secao">${sec("2", "Quanto o NE e o N descolam em cada produto")}
      <div class="barra-f">${filtro("Submercado", niv("sub", [["NE", "NE"], ["N", "N"]], UI.sub, "Submercado"))}${filtro("Medida", niv("modo", [["d", "Descolamento"], ["pld", "PLD implícito"]], UI.modo, "Medida"))}</div>
      <div class="pilha-s"><div class="pilha-s"><div class="rolagem" id="d-grade"></div>
        <p class="leg">Mesma grade da curva. Em cada produto, o preço justo (média ponderada dos anos climáticos) e, embaixo, a faixa do ano mais ao menos descolado. Descolamento negativo = NE/N abaixo do SE; PLD implícito = SE + descolamento. Clique num valor para ver ano a ano no inspetor.</p></div>
        <aside class="bloco porque" id="d-porque"></aside></div></section>
    <section class="secao">${sec("3", "Mês a mês: onde o descolamento se concentra")}
      <div class="graf"><div class="legenda" id="g-leg"></div><svg id="g-mes" viewBox="0 0 1040 280" role="img" aria-label="Descolamento previsto por mês"></svg></div>
      <p class="leg" id="g-leg2"></p></section>
    <section class="secao">${sec("4", "Se o SE mudar: choque na curva")}
      <div class="barra-f"><span class="filtros"><label class="f-rot" for="ch-v">Choque de</label><input class="todos ent" id="ch-v" inputmode="decimal" value="${n(UI.choque, 0)}" style="width:5rem" aria-label="Tamanho do choque">
        ${niv("chun", [["rs", "R$/MWh"], ["pct", "% do SE"]], UI.choqueUn, "Unidade do choque")}</span>
        ${filtro("Atalhos", niv("cha", [["-30", "−30"], ["-10", "−10"], ["10", "+10"], ["30", "+30"]], UI.choqueUn === "rs" ? UI.choque : "", "Atalhos do choque"))}</div>
      <div class="lado meio"><div class="rolagem" id="d-choque"></div>
        <aside class="bloco porque"><h3>Como ler o choque</h3><ol>
          <li>O choque é aplicado à curva do SE informada, <strong>em todos os meses</strong>, e o modelo é recalculado (não é uma regra de três).</li>
          <li>A resposta não é simétrica: com o SE perto do piso, um choque para baixo zera o descolamento em várias horas.</li>
          <li>Ela muda com a hora do dia em que o NE trava e com o semestre (o 1º trava mais).</li></ol></aside></div></section>
    <details class="rec" id="d-tabela"><summary>Preço justo por produto: tabela para copiar no Excel</summary>
      <div class="barra-f" style="margin-bottom:10px">${filtro("Produto", niv("prod", [["mes", "Mês"], ["tri", "Trimestre"], ["sem", "Semestre"], ["ano", "Ano"]], UI.prod, "Produto"))}<button type="button" class="btn" id="d-copiar">Copiar tabela</button><span class="leg" id="d-copiado" aria-live="polite"></span></div>
      <div class="rolagem rola-alta" id="d-tab"></div>
      <p class="leg" style="margin-top:8px">Preço justo = média ponderada dos cenários climáticos; abaixo, em cinza, a faixa mínimo–máximo entre cenários (cada cenário agregado no período). * Período parcial.</p></details>
    <p class="aviso-pe">Modelo estrutural horário condicionado à curva do SE informada; o SE nunca vem do NEWAVE. A faixa representa a variabilidade climática (anos históricos), não um intervalo de confiança completo: não inclui o risco de regime do 1º semestre (trava rasa × funda) nem o erro dos insumos do deck. O mês corrente não é precificado nesta versão. Detalhes e testes na Metodologia (tecla M).</p>`;
  const box = area.querySelector("#curva-box"); ligarCurva(box);
  const pinta = () => {
    pintarCurva(box); cabDesc(); pintaGrade(); porqueDesc(); grafico(); choque(); tabelaProd();
    Hub.prepara(area);
  };
  REPINTA = pinta; pinta();
  area.addEventListener("click", e => {
    const b = e.target.closest("[data-nv]"); if (!b || b.closest("#curva-box")) return;
    const g = b.dataset.nv, v = b.dataset.v;
    if (g === "sub") UI.sub = v; else if (g === "modo") UI.modo = v; else if (g === "prod") UI.prod = v;
    else if (g === "chun") UI.choqueUn = v; else if (g === "cha") { UI.choque = +v; UI.choqueUn = "rs"; area.querySelector("#ch-v").value = n(+v, 0); }
    else return;
    area.querySelectorAll(`[data-nv="${g}"]`).forEach(x => x.setAttribute("aria-pressed", x.dataset.v === v));
    if (g === "chun" || g === "cha") { area.querySelectorAll('[data-nv="chun"]').forEach(x => x.setAttribute("aria-pressed", x.dataset.v === UI.choqueUn)); area.querySelectorAll('[data-nv="cha"]').forEach(x => x.setAttribute("aria-pressed", UI.choqueUn === "rs" && +x.dataset.v === UI.choque)); }
    pinta();
  });
  area.querySelector("#ch-v").addEventListener("input", e => { const v = parseNum(e.target.value); if (v == null) return; UI.choque = v;
    area.querySelectorAll('[data-nv="cha"]').forEach(x => x.setAttribute("aria-pressed", UI.choqueUn === "rs" && +x.dataset.v === UI.choque)); choque(); });
  area.querySelector("#d-copiar").addEventListener("click", () => copiarProd(area.querySelector("#d-copiado")));
}
function cabDesc() {
  const el = document.getElementById("d-cab"); if (!el) return;
  const pp = produtoPrincipal(), x = X();
  let h1, lead;
  if (!pp) { h1 = "Informe a curva do SE para ver quanto o NE e o N descolam"; lead = `O descolamento depende do nível do SE: o modelo calcula, hora a hora e para cada ano climático, quanto o NE e o N ficam abaixo dele (nunca abaixo do piso de R$ ${n(meta().piso, 2)}).`; }
  else {
    const g = x.agregar(pp.meses);
    h1 = `${esc(pp.rot)}: NE ${dn(g.NE)} e N ${dn(g.N)} contra o SE de R$ ${n(g.se, 1)}`;
    lead = `Descolamento justo (média dos anos climáticos). No NE, a faixa vai de ${dn(g.NEmin)} a ${dn(g.NEmax)}; o PLD implícito fica em ${n(g.se + g.NE, 1)} no NE e ${n(g.se + g.N, 1)} no N.`;
  }
  el.innerHTML = `<p class="rotulo">Pricing · Descolamento · horizonte ${horiz()}</p><h1>${h1}</h1><p class="lead">${lead}</p>${metaLinha()}`;
  const t = document.getElementById("d-tiles");
  if (!pp) { t.innerHTML = tilesVazio().join(""); return; }
  const g = x.agregar(pp.meses), a = pp.a;
  const s1 = a && a.S[0].meses.length ? x.agregar(a.S[0].meses) : null, s2 = a && a.S[1].meses.length ? x.agregar(a.S[1].meses) : null;
  t.innerHTML = tile(`NE ${esc(pp.rot)} · justo`, `<span class="num">${dn(g.NE)}</span>`, `faixa ${dn(g.NEmin)} a ${dn(g.NEmax)}`, () => detalheProduto(pp.rot, pp.meses, "NE", false))
    + tile(`N ${esc(pp.rot)} · justo`, `<span class="num">${dn(g.N)}</span>`, `faixa ${dn(g.Nmin)} a ${dn(g.Nmax)}`, () => detalheProduto(pp.rot, pp.meses, "N", false))
    + tile(`PLD implícito ${esc(pp.rot)}`, `<span class="num peq">NE ${n(g.se + g.NE, 1)}</span>`, `N ${n(g.se + g.N, 1)} · SE ${n(g.se, 1)}`, () => detalheProduto(pp.rot, pp.meses, "NE", true))
    + tile(`Horas travadas do NE · ${esc(pp.rot)}`, `<span class="num">${pct(g.trava)}</span>`, s1 && s2 ? `1º sem ${pct(s1.trava)} · 2º sem ${pct(s2.trava)}` : "chance média de travar", { t: `Horas travadas do NE · ${pp.rot}`, l: [["No período", pct(g.trava)], ...(s1 ? [["1º semestre", pct(s1.trava)]] : []), ...(s2 ? [["2º semestre", pct(s2.trava)]] : [])], n: "Chance média de o NE travar (tronco N/NE→SE no 1º semestre; limite de exportação do NE no 2º), média dos anos climáticos." });
}
function celRes(ms, sub, pld, cls) {
  const x = X(), g = ms.length ? x.agregar(ms) : null;
  if (!ms.length) return `<td class="${cls}"></td>`;
  if (!g) return `<td class="${cls}"><span class="vz">—</span></td>`;
  const b = pld ? g.se : 0;
  return { g, html: (k) => `<td class="k ${cls}" ${k}><span class="c"><b>${pld ? n(b + g[sub], 1) : dn(g[sub])}</b><span class="fx">${dn(b + g[sub + "min"])} a ${dn(b + g[sub + "max"])}</span></span></td>` };
}
function pintaGrade() {
  const el = document.getElementById("d-grade"); if (!el) return;
  const x = X(), sub = UI.sub, pld = UI.modo === "pld";
  if (x.vazio) { el.innerHTML = `<p class="vazio-msg">Informe a curva do SE acima para ver o descolamento por produto.</p>`; return; }
  const cel = (rotulo, ms, cls = "") => { const c = celRes(ms, sub, pld, cls); return typeof c === "string" ? c : c.html(Hub.k(() => detalheProduto(rotulo, ms, sub, pld))); };
  let h = `<table class="grade-r"><colgroup><col style="width:92px"><col><col><col><col><col><col><col><col style="width:76px"></colgroup><thead><tr><th style="text-align:left">${sub} · ${pld ? "PLD" : "R$/MWh"}</th><th>Ano</th><th class="gs">1º sem</th><th>2º sem</th><th class="gs">T1</th><th>T2</th><th>T3</th><th>T4</th><th></th></tr></thead><tbody>`;
  CALC.PER.forEach(a => {
    const ab = UI.abR.has(a.y);
    h += `<tr><th>${esc(a.rot)}</th>${cel(a.rot, a.meses, "ano")}${a.S.map((s, i) => cel(s.rot, s.meses, i ? "" : "gs")).join("")}${a.T.map((t, i) => cel(t.rot, t.meses, i ? "" : "gs")).join("")}<td class="abre"><button type="button" data-abrer="${a.y}">${ab ? "▾ meses" : "▸ meses"}</button></td></tr>`;
    if (ab) h += `<tr class="meses"><td></td><td colspan="8"><div class="mes-res">${MES.map((mm, i) => { const p = `${a.y}-${String(i + 1).padStart(2, "0")}`; if (CALC.IDX[p] == null || !x.RES[p]) return `<div><span class="ml">${mm}</span>${CALC.IDX[p] == null ? "" : "—"}</div>`;
      const r = x.RES[p], b = pld ? r.se : 0; return `<div class="k" ${Hub.k(() => detalheMes(p, sub, pld))} style="cursor:pointer"><span class="ml">${mm}</span><b>${pld ? n(b + r[sub], 1) : dn(r[sub])}</b><span class="fx">${dn(b + r[sub + "min"])} a ${dn(b + r[sub + "max"])}</span></div>`; }).join("")}</div></td></tr>`;
  });
  el.innerHTML = h + `</tbody></table>`;
  el.querySelectorAll("[data-abrer]").forEach(b => b.addEventListener("click", () => { const y = +b.dataset.abrer; UI.abR.has(y) ? UI.abR.delete(y) : UI.abR.add(y); pintaGrade(); Hub.prepara(el); }));
}
function porqueDesc() {
  const el = document.getElementById("d-porque"); if (!el) return;
  const x = X(), pp = produtoPrincipal(), piso = meta().piso;
  let itens = [`O NE e o N só ficam abaixo do SE quando o SE está <strong>acima do piso</strong> (R$ ${n(piso, 2)}): o modelo calcula sobre a folga SE − piso, hora a hora.`];
  if (pp && pp.a) {
    const a = pp.a, s1 = a.S[0].meses.length && x.agregar(a.S[0].meses), s2 = a.S[1].meses.length && x.agregar(a.S[1].meses);
    if (s1 && s2) itens.push(`No <strong>1º semestre</strong> sobra energia no N+NE e trava o tronco N/NE→SE: ${a.S[0].rot} dá <strong class="num">${dn(s1.NE)}</strong> no NE (${pct(s1.trava)} das horas travadas). No 2º, só o limite de exportação do NE: <strong class="num">${dn(s2.NE)}</strong> (${pct(s2.trava)}).`);
    const L = x.porAno(pp.meses, "NE", false).filter(l => !l.parcial);
    if (L.length > 1) { const mn = L.reduce((p, q) => q.v < p.v ? q : p), mx = L.reduce((p, q) => q.v > p.v ? q : p);
      itens.push(`A faixa vem dos anos climáticos: em ${esc(pp.rot)}, o ano mais descolado é <strong>${mn.ano}</strong> (${dn(mn.v)}) e o menos, <strong>${mx.ano}</strong> (${dn(mx.v)}).`); }
  } else itens.push("No 1º semestre trava o tronco N/NE→SE (NE e N juntos); no 2º, o limite de exportação do NE (só o NE).", "A faixa vem dos anos climáticos 2021–2026, cada um com o vento, o sol, a hidrologia e o k observados nele.");
  el.innerHTML = `<h3>Por que descola</h3><ol>${itens.map(i => `<li>${i}</li>`).join("")}</ol><p class="leg">Os capítulos com os dados estão em Realizado e fundamentos (aba 3).</p>`;
}
function detalheMes(p, sub, pld) {
  const x = X(), r = x.RES[p]; if (!r) return;
  const fm = (D.fund_periodos.serie.find(s => s.mes === p) || {}).mod || {}, re = CALC.M[CALC.IDX[p]].real, b = pld ? r.se : 0, f = v => pld ? n(v, 1) : dn(v);
  const cen = [...r.cen].sort((a, c) => a[sub] - c[sub]);
  Hub.detalhe(`${pld ? "PLD implícito" : "Descolamento"} do ${sub} · ${rot(p)}`, `<dl><dt>SE informado</dt><dd>${n(r.se, 1)}</dd><dt>${sub} justo</dt><dd>${f(b + r[sub])}</dd><dt>Faixa</dt><dd>${f(b + r[sub + "min"])} a ${f(b + r[sub + "max"])}</dd>
    <dt>Horas travadas (NE)</dt><dd>${pct(r.trava)}</dd><dt>k do NE (quando trava)</dt><dd>${n(fm.k, 2)}</dd>${+p.slice(5, 7) <= 6 ? `<dt>Sobra NE</dt><dd>${dn(fm.sobra)} GW</dd><dt>Hidráulica do N</dt><dd>${n(fm.hidr_N, 1)} GW</dd>` : `<dt>Folga até o limite de exportação</dt><dd>${n(fm.folga, 1)} GW</dd>`}
    ${re && re.se != null && re["d_" + sub] != null ? `<dt>Realizado ${rot(re.mes)}</dt><dd>SE ${n(re.se, 1)} · ${pld ? "PLD " + n(re.se + re["d_" + sub], 1) : dn(re["d_" + sub])}</dd>` : ""}</dl>
    <div class="rolagem"><table><thead><tr><th>Ano climático</th><th class="n">${sub}</th><th class="n">Trava</th><th class="n">k</th></tr></thead><tbody>${cen.map((c, i) => `<tr><th>${c.id}</th><td class="n">${f(b + c[sub])}</td><td class="n">${pct(c.trava)}</td><td class="n">${n(c.k, 2)}</td></tr>`).join("")}</tbody></table></div>
    <p class="leg">${+p.slice(5, 7) <= 6 ? "1º semestre: trava o tronco N/NE→SE (sobra do N+NE)." : "2º semestre: trava o limite de exportação do NE."} Mais descolado: ${cen[0].id}; menos: ${cen.at(-1).id}.</p>`);
}
function grafico() {
  const svg = document.getElementById("g-mes"); if (!svg) return;
  const x = X(), sub = UI.sub, pld = UI.modo === "pld", w = 1040, h = 280, mg = { l: 48, r: 12, t: 14, b: 28 };
  svg.replaceChildren();
  const RES = x.RES, ms = CALC.M.map(m => m.mes).filter(p => RES[p]);
  document.getElementById("g-leg").innerHTML = pld
    ? `<span><i class="l" style="border-color:var(--accent)"></i>PLD ${sub} justo</span><span><i style="background:var(--faixa)"></i>faixa entre anos climáticos</span><span><i class="l" style="border-color:var(--ink-3)"></i>SE informado</span><span><i class="t" style="border-color:var(--ink-3)"></i>piso</span>`
    : `<span><i class="l" style="border-color:var(--accent)"></i>${sub} justo</span><span><i style="background:var(--faixa)"></i>faixa entre anos climáticos (mín–máx)</span>`;
  document.getElementById("g-leg2").textContent = pld ? "PLD implícito = SE informado + descolamento. Piso do ano do deck. Passe o mouse para o porquê de cada mês; clique para abri-lo no inspetor." : "Média dos anos climáticos; faixa = o ano mais e o menos descolado em cada mês. Passe o mouse para o porquê de cada mês (trava, k, sobra ou folga, realizado); clique para abri-lo no inspetor.";
  if (!ms.length) { S(svg, "text", { x: w / 2, y: h / 2, "text-anchor": "middle" }, "Informe a curva do SE acima"); return; }
  const val = p => pld ? RES[p].se + RES[p][sub] : RES[p][sub];
  const lo = p => (pld ? RES[p].se : 0) + RES[p][sub + "min"], hi = p => (pld ? RES[p].se : 0) + RES[p][sub + "max"];
  let vals = ms.flatMap(p => [lo(p), hi(p), val(p)]); if (pld) vals = vals.concat(ms.map(p => RES[p].se), [CALC.M[0].piso]); else vals.push(0);
  const e = eixo(Math.min(...vals), Math.max(...vals), 5);
  const X_ = i => mg.l + (ms.length === 1 ? 0.5 : i / (ms.length - 1)) * (w - mg.l - mg.r), Y = v => mg.t + (h - mg.t - mg.b) * (1 - (v - e.a) / (e.b - e.a));
  e.t.forEach(t => { S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Y(t), y2: Y(t), stroke: "var(--rule)" }); S(svg, "text", { x: mg.l - 6, y: Y(t) + 3, "text-anchor": "end" }, n(t)); });
  S(svg, "polygon", { points: [...ms.map((p, i) => `${X_(i)},${Y(hi(p))}`), ...ms.map((p, i) => `${X_(i)},${Y(lo(p))}`).reverse()].join(" "), fill: "var(--faixa)" });
  if (pld) {
    S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Y(CALC.M[0].piso), y2: Y(CALC.M[0].piso), stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
    S(svg, "polyline", { points: ms.map((p, i) => `${X_(i)},${Y(RES[p].se)}`).join(" "), fill: "none", stroke: "var(--ink-3)", "stroke-width": 1.4 });
  } else S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Y(0), y2: Y(0), stroke: "var(--ink-3)" });
  S(svg, "polyline", { points: ms.map((p, i) => `${X_(i)},${Y(val(p))}`).join(" "), fill: "none", stroke: "var(--accent)", "stroke-width": 2.2 });
  // rótulo do ponto mais descolado
  const iMin = ms.reduce((b, p, i) => val(p) < val(ms[b]) ? i : b, 0);
  S(svg, "circle", { cx: X_(iMin), cy: Y(val(ms[iMin])), r: 3.5, fill: "var(--accent)", stroke: "var(--surface)", "stroke-width": 2 });
  S(svg, "text", { x: X_(iMin), y: Y(val(ms[iMin])) + 16, "text-anchor": "middle", class: "forte halo" }, `${rot(ms[iMin])} ${pld ? n(val(ms[iMin]), 1) : dn(val(ms[iMin]))}`);
  const dx = (w - mg.l - mg.r) / Math.max(ms.length - 1, 1);
  ms.forEach((p, i) => {
    if (/-(01|07)$/.test(p) || i === 0) S(svg, "text", { x: X_(i), y: h - 8, "text-anchor": "middle" }, rot(p));
    const r = RES[p], alvo = S(svg, "rect", { x: X_(i) - dx / 2, y: mg.t, width: dx, height: h - mg.t - mg.b, class: "hit" });
    setK(alvo, () => detalheMes(p, sub, pld));
    Hub.dicaEm(alvo, () => {
      const fm = (D.fund_periodos.serie.find(s => s.mes === p) || {}).mod || {}, re = CALC.M[CALC.IDX[p]].real, b = pld ? r.se : 0, f = v => pld ? n(v, 1) : dn(v);
      const ext = [...r.cen].sort((a, c) => a[sub] - c[sub]);
      let t = `<b>${rot(p)}</b> · SE ${n(r.se, 1)}<br>${pld ? "PLD " : ""}${sub} ${f(b + r[sub])} · faixa ${f(b + r[sub + "min"])} a ${f(b + r[sub + "max"])}`;
      t += +p.slice(5, 7) <= 6 ? `<br>Por quê (NE): trava ${pct(r.trava)} das horas · k ${n(fm.k, 2)}<br>sobra NE ${dn(fm.sobra)} GW · hidráulica N ${n(fm.hidr_N, 1)} GW`
        : `<br>Por quê (NE): trava ${pct(r.trava)} das horas · k ${n(fm.k, 2)}<br>folga até o limite ${n(fm.folga, 1)} GW`;
      if (re && re.se != null && re["d_" + sub] != null) t += `<br>Realizado ${rot(re.mes)}: SE ${n(re.se, 1)} · ${pld ? "PLD " + sub + " " + n(re.se + re["d_" + sub], 1) : sub + " " + dn(re["d_" + sub])}`;
      if (ext.length > 1) t += `<br>Extremos: mais descolado ${ext[0].id} · menos ${ext.at(-1).id}`;
      return t;
    });
  });
}
function choque() {
  const el = document.getElementById("d-choque"); if (!el) return;
  const x = X();
  if (x.vazio) { el.innerHTML = `<p class="vazio-msg">Informe a curva do SE acima.</p>`; return; }
  const L = x.choque(UI.choque, UI.choqueUn);
  el.innerHTML = `<table class="tab"><thead><tr><th>Período</th><th class="n delta">Δ NE</th><th class="n delta">Δ N</th><th class="n">SE base</th><th class="n">SE com choque</th><th class="n">NE base</th><th class="n">NE com choque</th><th class="n">N base</th><th class="n">N com choque</th></tr></thead><tbody>${L.map(({ p, ano, a, b }) =>
    `<tr class="${p.parcial ? "parc" : ""}"><th>${ano ? `<b>${esc(p.rot)}</b>` : `&nbsp;&nbsp;${esc(p.rot)}`}</th><td class="n delta"><b>${sn(b.NE - a.NE, 2)}</b></td><td class="n delta"><b>${sn(b.N - a.N, 2)}</b></td><td class="n">${n(a.se, 1)}</td><td class="n">${n(b.se, 1)}</td><td class="n">${dn(a.NE)}</td><td class="n">${dn(b.NE)}</td><td class="n">${dn(a.N)}</td><td class="n">${dn(b.N)}</td></tr>`).join("")}</tbody></table>`;
}
function tabelaProd() {
  const el = document.getElementById("d-tab"); if (!el) return;
  const x = X();
  if (x.vazio) { el.innerHTML = `<p class="vazio-msg">Informe a curva do SE acima.</p>`; return; }
  const L = CALC.produtos(UI.prod).map(p => ({ ...p, g: x.agregar(p.meses) }));
  const fx = (g, s) => g && g[s + "min"] != null ? `<span class="fx">${dn(g[s + "min"])} a ${dn(g[s + "max"])}</span>` : "";
  el.innerHTML = `<table class="tab"><thead><tr><th>Período</th><th class="n">SE</th><th class="n">NE justo</th><th class="n">N justo</th><th class="n">PLD NE</th><th class="n">PLD N</th><th class="n">% horas travadas NE</th></tr></thead><tbody>${L.map(({ rot: r, g, parcial }) => g
    ? `<tr class="${parcial ? "parc" : ""}"><th>${esc(r)}</th><td class="n">${n(g.se, 1)}</td><td class="n"><b>${dn(g.NE)}</b>${fx(g, "NE")}</td><td class="n"><b>${dn(g.N)}</b>${fx(g, "N")}</td><td class="n">${n(g.se + g.NE, 1)}</td><td class="n">${n(g.se + g.N, 1)}</td><td class="n">${pct(g.trava)}</td></tr>`
    : `<tr><th>${esc(r)}</th><td class="n fraco" colspan="6">informe o SE</td></tr>`).join("")}</tbody></table>`;
}
function copiarProd(msg) {
  const x = X(), L = CALC.produtos(UI.prod).map(p => ({ ...p, g: x.agregar(p.meses) })).filter(p => p.g);
  const c = v => (v == null || !isFinite(v) ? "" : v.toFixed(2).replace(".", ","));
  const txt = [["periodo", "SE", "NE_justo", "NE_min", "NE_max", "N_justo", "N_min", "N_max", "PLD_NE", "PLD_N", "horas_travadas_NE"].join("\t"),
    ...L.map(({ rot: r, g }) => [r, c(g.se), c(g.NE), c(g.NEmin), c(g.NEmax), c(g.N), c(g.Nmin), c(g.Nmax), c(g.se + g.NE), c(g.se + g.N), c(g.trava)].join("\t"))].join("\n");
  U.copiar(txt).then(m => { msg.textContent = m; setTimeout(() => { msg.textContent = ""; }, 4000); });
}

/* ================= ABA 2 · COMPRA E VENDA ================= */
const descPol = () => !mesmosPar() ? "Parâmetros alterados em “Avançado”: só o λ = 1 com a âncora foi testado como política."
  : EST.ancora ? "Conservador: compra no pior ano climático do modelo (λ = 1). Venda no maior valor entre o melhor ano do modelo e o maior descolamento já realizado naquele mês (em proporção da folga do SE informado), mês a mês."
    : "Conservador, sem âncora: compra no pior ano climático e venda no melhor ano do modelo (λ = 1). No backtest, a venda do NE perdeu em 27% dos períodos.";
async function abaCompraVenda(area) {
  await dados(); area.classList.add("nen");
  area.innerHTML = `<section class="cab" id="c-cab"></section>
    <div class="tiles" id="c-tiles"></div>
    <details class="rec"><summary>Leia antes de usar: o que a cotação cobre e o que não cobre</summary>
      <p class="nota-l risco">A compra fica no pior ano climático do modelo (λ = 1). A venda, com a âncora ligada, fica no maior valor entre o melhor ano do modelo e o <b>maior descolamento já realizado naquele mês</b> (em proporção da folga do SE informado), mês a mês. A cotação <strong>não inclui o erro do modelo</strong> nem o risco do SE, custos, liquidez ou saída antes do vencimento. No backtest (5 períodos), sem a âncora a venda do NE perdeu em 27% dos períodos; com a âncora, em 0%, mas a regra foi escolhida depois de ver os dados, a amostra é pequena e o histórico vem de poucos anos. Use como ponto de partida para discussão.</p></details>
    <section class="secao">${sec("1", "A curva do SE, a mesma da aba Descolamento")}
      <p class="sub">O usuário informa só a curva do SE e a política: não informa preço, produto nem lado. O hub devolve a compra e a venda de todos os produtos, para o NE e o N. (No app, as duas páginas guardavam curvas separadas; aqui é uma só.)</p>
      ${curvaHTML()}</section>
    <section class="secao">${sec("2", "A política: quanto risco a mesa aceita")}<div class="bloco pol" id="c-pol"></div></section>
    <section class="secao">${sec("3", "Até quanto comprar e a partir de quanto vender, por produto")}
      <div class="barra-f">${filtro("Submercado", niv("csub", [["NE", "NE"], ["N", "N"]], UI.cSub, "Submercado"))}${filtro("Medida", niv("cmodo", [["d", "Descolamento"], ["pld", "PLD implícito"]], UI.cModo, "Medida"))}
        <label class="toggle" title="Mostra a contribuição de cada pedaço para o preço do ano, em vez do produto sozinho"><input type="checkbox" id="c-ref" ${UI.cref === "ano" ? "checked" : ""}><span class="trilho"></span>Fechar o ano</label>
        <label class="toggle"><input type="checkbox" id="c-justo" ${UI.justo ? "checked" : ""}><span class="trilho"></span>Mostrar justo</label></div>
      <div class="rolagem" id="c-grade"></div>
      <p class="leg">Compra / venda de cada período e, em cinza, o SE${UI.justo ? " e o justo" : ""}. Clique num valor para ver o descritivo no inspetor (anos climáticos, critério e a venda mês a mês). Por padrão cada célula é o produto sozinho (o que foi testado e o que se negocia); “Fechar o ano” mostra a contribuição de cada pedaço para o preço do ano.</p>
      <details class="rec"><summary>Conferir o ano: a compra pelo ano, pelos semestres e pelos trimestres</summary><div class="rolagem" id="c-conf"></div>
        <p class="leg" style="margin-top:8px">Compra pelo ano = o ano cotado sozinho; pelos semestres / trimestres = média por horas dos produtos cotados sozinhos, mais conservadora porque o pior ano muda de período. O justo e a venda são os mesmos nas três contas; só a compra muda com o produto. Backtest só de trimestres e semestres.</p></details></section>
    <section class="secao">${sec("4", "NE e N lado a lado, em descolamento e em PLD implícito")}
      <div class="barra-f">${filtro("Produto", niv("rprod", [["mes", "Mês"], ["tri", "Trimestre"], ["sem", "Semestre"], ["ano", "Ano"]], UI.rProd, "Produto"))}<button type="button" class="btn" id="c-copiar">Copiar tabela</button><span class="leg" id="c-copiado" aria-live="polite"></span></div>
      <div class="rolagem rola-alta" id="c-resumo"></div>
      <p class="leg">Compra: preço a que se aceita comprar o descolamento (recebe o descolamento, paga P). Venda: preço a que se aceita vender (paga o descolamento, recebe P). Segue “Fechar o ano” e “Mostrar justo” da seção 3. * Período parcial: só parte dos meses está no horizonte. Nada aqui considera custos, liquidez nem saída antes do vencimento.</p></section>
    <section class="secao">${sec("5", "Como essa cotação se saiu no passado")}
      <div class="barra-f">${filtro("Submercado", niv("btsub", [["NE", "NE"], ["N", "N"]], UI.btSub, "Submercado do backtest"))}${filtro("Períodos", niv("bttipo", [["tri", "Trimestres"], ["sem", "Semestres"]], UI.btTipo, "Tipo de período"))}</div>
      <div class="lado meio"><div class="rolagem" id="c-bt"></div><aside class="bloco porque" id="c-bt-leg"></aside></div></section>
    <p class="aviso-pe">Para discussão. Só variabilidade entre anos climáticos, com a venda ancorada no realizado; sem erro do modelo, custos, liquidez nem saída antes do vencimento; o SE é a curva informada. Metodologia de compra e venda na aba 4 (tecla M). O swap (seção escondida no app, ainda embrionária) fica de fora.</p>`;
  const box = area.querySelector("#curva-box"); ligarCurva(box);
  const pinta = () => { pintarCurva(box); cabCV(); politica(); gradeCompacta(); resumoCV(); backtestCV(); Hub.prepara(area); };
  REPINTA = pinta; pinta();
  area.addEventListener("click", e => {
    const b = e.target.closest("[data-nv]"); if (!b || b.closest("#curva-box")) return;
    const g = b.dataset.nv, v = b.dataset.v, mapa = { csub: "cSub", cmodo: "cModo", rprod: "rProd", btsub: "btSub", bttipo: "btTipo" };
    if (!mapa[g]) return; UI[mapa[g]] = v;
    area.querySelectorAll(`[data-nv="${g}"]`).forEach(x => x.setAttribute("aria-pressed", x.dataset.v === v));
    if (g === "csub" || g === "cmodo") gradeCompacta(); else if (g === "rprod") resumoCV(); else backtestCV();
    Hub.prepara(area);
  });
  area.querySelector("#c-ref").addEventListener("change", e => { UI.cref = e.target.checked ? "ano" : "sozinho"; gradeCompacta(); resumoCV(); Hub.prepara(area); });
  area.querySelector("#c-justo").addEventListener("change", e => { UI.justo = e.target.checked; gradeCompacta(); resumoCV(); Hub.prepara(area); });
  area.querySelector("#c-copiar").addEventListener("click", () => copiarCV(area.querySelector("#c-copiado")));
}
function cabCV() {
  const el = document.getElementById("c-cab"); if (!el) return;
  const x = X(), pp = produtoPrincipal();
  const ne = pp && x.cotarProduto(pp.meses, "NE"), nn = pp && x.cotarProduto(pp.meses, "N");
  const h1 = ne ? `${esc(pp.rot)}: comprar o NE até ${dn(ne.compra)} e vender a partir de ${dn(ne.venda)}` : "Informe a curva do SE para cotar a compra e a venda do descolamento";
  const lead = ne ? `N: compra ${dn(nn.compra)} e venda ${dn(nn.venda)}. Política <b>${nomePol()}</b>; o justo fica no meio da banda (NE ${dn(ne.justo)}, N ${dn(nn.justo)}), com o SE a R$ ${n(ne.se, 1)}. Descolamento negativo: comprar a um valor mais negativo é comprar mais barato.`
    : "A compra e a venda saem da distribuição dos anos climáticos para a curva informada, com a política de risco da mesa (Conservador por padrão) e a venda ancorada no que o mercado já realizou.";
  el.innerHTML = `<p class="rotulo">Pricing · Compra e venda · política ${nomePol()}</p><h1>${h1}</h1><p class="lead">${lead}</p>${metaLinha(`<span>Política: ${nomePol()}</span>`)}`;
  const t = document.getElementById("c-tiles");
  const bt = CALC.backtest("NE", "tri", EST);
  const tileBt = tile("Backtest · NE, trimestres fechados", `<span class="num peq">${pct(bt.tot.pc)} · ${pct(bt.tot.pv)}</span>`, `perda da compra · da venda; ${bt.casos} casos em ${bt.linhas.length} períodos`, () => { UI.btSub = "NE"; UI.btTipo = "tri"; document.getElementById("c-bt")?.scrollIntoView({ block: "center", behavior: "smooth" }); });
  if (!ne) { t.innerHTML = tilesVazio().slice(0, 3).join("") + tileBt; return; }
  const semAnc = (c, sub) => CALC.CVC.cotarLado(c.anos.map(a => a.v), "venda", EST.venda);
  const anc = c => c.meses.filter(m => m.hist != null && m.hist > CALC.CVC.precificar(m.anos, EST.venda).venda + 1e-9).length;
  t.innerHTML = tile(`NE ${esc(pp.rot)} · compra / venda`, `<span class="num peq">${dn(ne.compra)}<span class="bar">/</span>${dn(ne.venda)}</span>`, `justo ${dn(ne.justo)} · largura ${n(ne.venda - ne.compra, 1)}`, () => descritivo(pp, "compra", "NE", false))
    + tile(`N ${esc(pp.rot)} · compra / venda`, `<span class="num peq">${dn(nn.compra)}<span class="bar">/</span>${dn(nn.venda)}</span>`, `justo ${dn(nn.justo)} · largura ${n(nn.venda - nn.compra, 1)}`, () => descritivo(pp, "compra", "N", false))
    + (EST.ancora ? tile(`Âncora no realizado · NE ${esc(pp.rot)}`, `<span class="num">${anc(ne)}</span> de ${ne.meses.length} meses`, `ancorados; a venda sobe de ${dn(semAnc(ne))} para ${dn(ne.venda)}`, () => descritivo(pp, "venda", "NE", false))
      : tile(`Venda sem âncora · NE ${esc(pp.rot)}`, `<span class="num">${dn(ne.venda)}</span>`, "melhor ano climático do modelo (âncora desligada)", () => descritivo(pp, "venda", "NE", false)))
    + tileBt;
}
function politica() {
  const el = document.getElementById("c-pol"); if (!el) return;
  const LADOS = [["compra", "c", "Compra"], ["venda", "v", "Venda"]];
  el.innerHTML = `<div class="linha"><span>Política: <span class="nome">${nomePol()}</span></span>
      <label><input type="checkbox" id="anc" ${EST.ancora ? "checked" : ""}> Ancorar a venda no maior descolamento já realizado no mês (em proporção da folga)</label>
      ${mesmosPar() && EST.ancora ? "" : `<button type="button" class="btn" id="pol-rest">Voltar ao Conservador</button>`}</div>
    <p class="leg">${descPol()}</p>
    <details class="rec" ${mesmosPar() ? "" : "open"}><summary>Avançado: p, α e λ de cada lado</summary>
      <div class="rolagem" style="border:0"><table class="par"><thead><tr><th></th><th>p (%)</th><th>α (%)</th><th>λ (0 a 1)</th></tr></thead><tbody>
        ${LADOS.map(([lado, s, nm]) => `<tr><th><b>${nm}</b></th><td><input data-par="${lado}:p:100:0.01:0.5" value="${n(EST[lado].p * 100, 0)}" inputmode="decimal" aria-label="p da ${lado}, em %"></td><td><input data-par="${lado}:alfa:100:0.01:0.5" value="${n(EST[lado].alfa * 100, 0)}" inputmode="decimal" aria-label="alfa da ${lado}, em %"></td><td><input data-par="${lado}:lam:1:0:1" value="${n(EST[lado].lam, 2)}" inputmode="decimal" aria-label="lambda da ${lado}"></td></tr>`).join("")}
      </tbody></table></div>
      <p class="leg"><b>p</b> = probabilidade de perda tolerada (quantil); <b>α</b> = fatia dos piores anos observada; <b>λ</b> = fração da perda média nessa fatia descontada do preço (λ = 1 leva a compra ao pior ano). A cotação usa o mais conservador dos dois critérios em cada lado; p e α ficam entre 1% e 50%, λ entre 0 e 1. Só o λ = 1 com a âncora foi testado como política; outros valores são por sua conta.</p></details>`;
  el.querySelector("#anc").addEventListener("change", e => { EST.ancora = e.target.checked; polMudou(); });
  el.querySelector("#pol-rest")?.addEventListener("click", () => { EST = copia(CONSERVADOR); polMudou(); });
  el.querySelectorAll("input[data-par]").forEach(i => i.addEventListener("change", () => {
    const [lado, ch, escala, lo, hi] = i.dataset.par.split(":"), v = parseNum(i.value);
    if (v != null) EST[lado][ch] = Math.min(+hi, Math.max(+lo, v / +escala));
    polMudou();
  }));
}
function polMudou() { salvarPol(); invalida(); if (REPINTA) REPINTA(); Hub.alertas(); }
// descritivo do produto (compra_venda.js descritivoProduto + detalheCotacao), no inspetor
function descritivo(r, lado, sub, pld) {
  const x = X(), c = x.cotarProduto(r.meses || r.ms, sub); if (!c) return;
  const f = (v, se = c.se) => pld ? n(v + se, 1) : dn(v), am = c.anos.map(a => a.v), CVC = CALC.CVC, CVH = D.cv_historico;
  const q = l => CVC.viaQuantil(am, EST[l].p)[l], ca = l => CVC.viaCauda(am, EST[l].alfa, EST[l].lam)[l];
  const mn = Math.min(...am), mx = Math.max(...am), ms = c.ms;
  const a = CALC.PER.find(p => p.meses.includes(ms[0])), k = a ? x.calcComp(a, sub) : null;
  const rotulo = r.rot, contrib = k && ms.length < a.meses.length ? k.lin(rotulo, ms, 1)[lado] : null;
  const pt = lado === "compra" ? x.compraAnoPelosTri(ms, sub) : null;
  const anos = [...c.anos].sort((p, s) => p.ano.localeCompare(s.ano)).map(y => { const rr = CALC.realizadoProduto(ms, +y.ano, sub);
    return `<tr><th>${y.ano}</th><td class="n">${f(y.v)}</td><td class="marca-x">${y.v === mn && am.length > 1 ? "← mais descolado" : y.v === mx && am.length > 1 ? "← menos descolado" : ""}</td><td class="n ref">${rr ? n(rr.se, 0) : "—"}</td><td class="n ref">${rr ? (pld ? n(rr.se + rr.d, 1) : dn(rr.d)) : "—"}</td></tr>`; }).join("");
  let meses = "";
  if (EST.ancora) {
    const mod = m => CVC.precificar(m.anos, EST.venda).venda, usa = m => m.hist != null ? Math.max(mod(m), m.hist) : mod(m);
    const H = c.meses.reduce((t, m) => t + m.h, 0), med = g => c.meses.reduce((t, m) => t + m.h * g(m), 0) / H, seM = med(m => m.se);
    meses = `<h4 style="margin:0;font-size:0.9rem">Venda mês a mês (âncora no realizado)</h4><div class="rolagem"><table><thead><tr><th>Mês</th><th class="n">Venda usada</th><th class="n">Modelo</th><th class="n">Histórico</th><th class="n">Ref.</th></tr></thead><tbody>` +
      c.meses.map(m => `<tr><th>${rot(m.mes)}</th><td class="n"><b>${f(usa(m), m.se)}</b></td><td class="n">${f(mod(m), m.se)}</td><td class="n">${m.hist != null ? f(m.hist, m.se) : "—"}</td><td class="n ref" title="${m.info ? `SE realizado ${n(m.info.se, 0)} · descolamento ${dn(m.info.d)}` : ""}">${m.info ? `${m.info.ano} · ${n(m.info.f * 100, 1)}%` : "—"}</td></tr>`).join("") +
      `<tr class="tot"><th><b>média</b></th><td class="n"><b>${f(med(usa), seM)}</b></td><td class="n">${f(med(mod), seM)}</td><td class="n">${c.meses.every(m => m.hist != null) ? f(med(m => m.hist), seM) : "—"}</td><td></td></tr></tbody></table></div>
      <p class="leg">Venda do mês = o maior entre o melhor ano do modelo no mês e o maior descolamento já realizado naquele mês do calendário (em fração da folga, de 2021 até ${rot(CVH.ate)}; “Ref.” = ano e % da folga) × a folga do SE informado (SE − piso). Média por horas. Supõe descolamento proporcional à folga.</p>`;
  }
  Hub.detalhe(`${lado === "compra" ? "Compra" : "Venda"} do ${sub} · ${rotulo}`, `<div class="cot-l"><div><span>Compra</span><b>${f(c.compra)}</b></div><div><span>Justo</span><b>${f(c.justo)}</b></div><div><span>Venda</span><b>${f(c.venda)}</b></div></div>
    <p class="leg"><b>${lado === "compra" ? "Compra" : "Venda"}</b> sozinho ${f(c[lado])}${contrib != null && Math.abs(contrib - c[lado]) > 0.05 ? ` · fechando o ano ${f(contrib)}` : ""}${pt != null ? ` · pelos trimestres ${f(pt)}` : ""}. Política ${nomePol()}; SE médio ${n(c.se, 1)}.</p>
    <h4 style="margin:0;font-size:0.9rem">Anos climáticos (${sub}${pld ? ", PLD implícito" : ""})</h4>
    <div class="rolagem"><table><thead><tr><th>Ano</th><th class="n">Valor</th><th></th><th class="n ref">SE real.</th><th class="n ref">${pld ? "PLD" : "Desc."} real.</th></tr></thead><tbody>${anos}<tr class="tot"><th><b>média</b></th><td class="n"><b>${f(am.reduce((s, v) => s + v, 0) / am.length)}</b></td><td colspan="3"></td></tr></tbody></table></div>
    <div class="rolagem"><table><thead><tr><th>Critério</th><th class="n">Compra</th><th class="n">Venda</th></tr></thead><tbody>
      <tr><th>Quantil (p ${n(EST.compra.p * 100, 0)}% / ${n(EST.venda.p * 100, 0)}%)</th><td class="n">${f(q("compra"))}</td><td class="n">${f(q("venda"))}</td></tr>
      <tr><th>Cauda (α ${n(EST.compra.alfa * 100, 0)}% / ${n(EST.venda.alfa * 100, 0)}% · λ ${n(EST.compra.lam, 2)} / ${n(EST.venda.lam, 2)})</th><td class="n">${f(ca("compra"))}</td><td class="n">${f(ca("venda"))}</td></tr>
      <tr class="tot"><th><b>Cotação${EST.ancora ? " (venda ancorada)" : " (o mais conservador)"}</b></th><td class="n"><b>${f(c.compra)}</b></td><td class="n"><b>${f(c.venda)}</b></td></tr></tbody></table></div>
    ${meses}
    <p class="leg">Em cinza, o SE e o ${pld ? "PLD" : "descolamento"} que de fato ocorreram neste mesmo produto em cada ano (até ${rot(CVH.ate)}); “—” quando o período não terminou.${c.limitada ? " A cotação foi limitada ao preço justo oficial (média mês a mês), que difere da média dos anos completos neste produto." : ""}${c.n <= 6 ? ` Só ${c.n} anos climáticos neste produto: com α = 10%, a cauda é o pior ano e o quantil interpola entre dois anos.` : ""}</p>`);
}
function gradeCompacta() {
  const el = document.getElementById("c-grade"); if (!el) return;
  const x = X(), sub = UI.cSub, pld = UI.cModo === "pld", f = (v, se) => pld ? n(v + se, 1) : dn(v);
  const conf = document.getElementById("c-conf");
  if (x.vazio) { el.innerHTML = `<p class="vazio-msg">Informe a curva do SE acima para ver a compra e a venda.</p>`; if (conf) conf.innerHTML = ""; return; }
  const par = (r, ano) => `<div class="par"><button type="button" class="cl" ${Hub.k(() => descritivo(r, "compra", sub, pld))} aria-label="Detalhar a compra de ${esc(r.rot)}">${ano ? `<b>${f(r.compra, r.se)}</b>` : f(r.compra, r.se)}</button><span class="barra-s">/</span><button type="button" class="cl" ${Hub.k(() => descritivo(r, "venda", sub, pld))} aria-label="Detalhar a venda de ${esc(r.rot)}">${ano ? `<b>${f(r.venda, r.se)}</b>` : f(r.venda, r.se)}</button></div><span class="fx">SE ${n(r.se, 1)}${UI.justo ? ` · justo ${f(r.justo, r.se)}` : ""}</span>`;
  let h = `<table class="grade-r"><colgroup><col style="width:92px"><col style="width:13%"><col><col><col><col><col><col><col style="width:76px"></colgroup><thead><tr><th style="text-align:left">${sub} · ${pld ? "PLD" : "R$/MWh"}</th><th>Ano</th><th class="gs">1º sem</th><th>2º sem</th><th class="gs">T1</th><th>T2</th><th>T3</th><th>T4</th><th></th></tr></thead><tbody>`;
  const confs = [];
  CALC.PER.forEach(a => {
    const L = x.linhasAno(a, sub, UI.cref), cols = L.cols, ab = UI.abK.has(a.y);
    if (cols.every(c => !c)) return;
    h += `<tr><th>${esc(a.rot)}</th>${cols.map((r, j) => `<td class="${j === 0 ? "ano" : j === 1 || j === 3 ? "gs" : ""}">${r ? par(r, j === 0) : `<span class="vz">—</span>`}</td>`).join("")}<td class="abre"><button type="button" data-abrek="${a.y}">${ab ? "▾ meses" : "▸ meses"}</button></td></tr>`;
    if (ab) { const ms = L.meses().filter(Boolean);
      h += `<tr class="meses"><td></td><td colspan="8"><div class="mes-res">${ms.map(r => `<div><span class="ml">${esc(r.rot)}</span>${par(r, false)}</div>`).join("")}</div></td></tr>`; }
    // conferência do ano: compra pelo ano × semestres × trimestres (compra_venda.js gradeCompacta_ conferir)
    const y = cols[0]; if (L.k && y && cols.slice(1, 3).filter(Boolean).length === 2) {
      const solo = y.solo || y, media = (rs, l) => { const W = rs.reduce((t, r) => t + r.w, 0); return rs.reduce((t, r) => t + r.w * r[l], 0) / W; };
      const Sx = cols.slice(1, 3).map(r => ({ ...(r.solo || r), w: r.w })), T = cols.slice(3).filter(Boolean).map(r => ({ ...(r.solo || r), w: r.w }));
      const pt = x.compraAnoPelosTri(a.meses, sub), vS = media(Sx, "venda"), vT = T.length === 4 ? media(T, "venda") : null;
      const vIgual = [solo.venda, vS, vT].filter(v => v != null).every(v => Math.abs(v - solo.venda) < 0.06);
      confs.push(`<tr><th>${esc(a.rot)}</th><td class="n"><b>${f(solo.compra, y.se)}</b></td><td class="n">${f(media(Sx, "compra"), y.se)}</td><td class="n">${pt == null ? "—" : f(pt, y.se)}</td>${UI.justo ? `<td class="n">${f(solo.justo, y.se)}</td>` : ""}<td class="n">${vIgual ? f(solo.venda, y.se) : `${f(solo.venda, y.se)} · ${f(vS, y.se)} · ${vT == null ? "—" : f(vT, y.se)}`}</td></tr>`);
    }
  });
  el.innerHTML = h + `</tbody></table>`;
  el.querySelectorAll("[data-abrek]").forEach(b => b.addEventListener("click", () => { const y = +b.dataset.abrek; UI.abK.has(y) ? UI.abK.delete(y) : UI.abK.add(y); gradeCompacta(); Hub.prepara(el); }));
  if (conf) conf.innerHTML = confs.length ? `<table class="tab"><thead><tr><th rowspan="2">${sub}</th><th class="n" colspan="3" style="text-align:center">Compra</th>${UI.justo ? `<th class="n" rowspan="2">Justo</th>` : ""}<th class="n" rowspan="2">Venda</th></tr><tr><th class="n">Pelo ano</th><th class="n">Pelos semestres</th><th class="n">Pelos trimestres</th></tr></thead><tbody>${confs.join("")}</tbody></table>` : `<p class="vazio-msg">Sem ano completo com preço.</p>`;
}
const GR = [["Descolamento NE", "NE", false], ["Descolamento N", "N", false], ["PLD implícito NE", "NE", true], ["PLD implícito N", "N", true]];
function resumoCV() {
  const el = document.getElementById("c-resumo"); if (!el) return;
  const x = X(), nc = UI.justo ? 3 : 2;
  if (x.vazio) { el.innerHTML = `<p class="vazio-msg">Informe a curva do SE acima para ver o resumo por produto.</p>`; return; }
  let h = `<table class="tab"><thead><tr><th rowspan="2">Produto</th><th class="n" rowspan="2">SE médio</th>${GR.map(g => `<th class="n gs" colspan="${nc}" style="text-align:center">${g[0]}</th>`).join("")}</tr><tr>${GR.map(() => `<th class="n">Compra</th>${UI.justo ? `<th class="n">Justo</th>` : ""}<th class="n">Venda</th>`).join("")}</tr></thead><tbody>`;
  CALC.produtos(UI.rProd).forEach(p => {
    const cs = { NE: x.cotRef(p, "NE", UI.rProd, UI.cref), N: x.cotRef(p, "N", UI.rProd, UI.cref) }, c0 = cs.NE || cs.N; if (!c0) return;
    h += `<tr class="${p.parcial ? "parc" : ""}"><th>${esc(p.rot)}</th><td class="n fraco">${n(c0.se, 1)}</td>` + GR.map(([, sub, pld]) => {
      const c = cs[sub]; if (!c) return `<td class="n fraco">—</td>${UI.justo ? `<td class="n fraco">—</td>` : ""}<td class="n fraco">—</td>`;
      const f = v => pld ? n(v + c.se, 1) : dn(v), lado = (v, ld) => pld ? `<td class="n">${f(v)}</td>` : `<td class="n k" ${Hub.k(() => descritivo({ rot: p.rot, meses: p.meses }, ld, sub, false))}><b>${f(v)}</b></td>`;
      return lado(c.compra, "compra") + (UI.justo ? `<td class="n fraco">${f(c.justo)}</td>` : "") + lado(c.venda, "venda");
    }).join("") + `</tr>`;
  });
  el.innerHTML = h + `</tbody></table>`;
}
function copiarCV(msg) {
  const x = X(), c = v => (v == null || !isFinite(v) ? "" : v.toFixed(2).replace(".", ","));
  const cab = ["produto", "SE"]; ["desc_NE", "desc_N", "PLD_NE", "PLD_N"].forEach(g => ["compra", "justo", "venda"].forEach(k => cab.push(`${g}_${k}`)));
  const lin = CALC.produtos(UI.rProd).map(p => { const cs = { NE: x.cotRef(p, "NE", UI.rProd, UI.cref), N: x.cotRef(p, "N", UI.rProd, UI.cref) }, c0 = cs.NE || cs.N; if (!c0) return null;
    const bl = (sub, pld) => { const y = cs[sub]; return y ? ["compra", "justo", "venda"].map(k => c(y[k] + (pld ? y.se : 0))) : ["", "", ""]; };
    return [p.rot, c(c0.se), ...bl("NE", false), ...bl("N", false), ...bl("NE", true), ...bl("N", true)].join("\t"); }).filter(Boolean);
  U.copiar([cab.join("\t"), ...lin].join("\n")).then(m => { msg.textContent = m; setTimeout(() => { msg.textContent = ""; }, 4000); });
}
function backtestCV() {
  const el = document.getElementById("c-bt"); if (!el) return;
  const bt = CALC.backtest(UI.btSub, UI.btTipo, EST), CVB = D.cv_backtest, nome = UI.btTipo === "sem" ? "semestres" : "trimestres";
  const alto = (v, lado) => v > EST[lado].p + 0.15 ? "n alto" : "n";
  el.innerHTML = `<table class="tab"><thead><tr><th>Período</th><th class="n">Casos</th><th class="n">Perda da compra</th><th class="n">Perda da venda</th><th class="n">Ganho médio compra</th><th class="n">Ganho médio venda</th><th class="n">Largura</th></tr></thead><tbody>` +
    bt.linhas.map(l => `<tr><th>${esc(l.p)}</th><td class="n">${l.n}</td><td class="${alto(l.pc, "compra")} k" ${Hub.k(() => detalheBt(l))}>${pct(l.pc)}</td><td class="${alto(l.pv, "venda")} k" ${Hub.k(() => detalheBt(l))}>${pct(l.pv)}</td><td class="n">${sn(l.gc, 1)}</td><td class="n">${sn(l.gv, 1)}</td><td class="n">${n(l.l, 1)}</td></tr>`).join("") +
    `<tr class="tot"><th><b>Média dos períodos</b></th><td class="n">${bt.casos}</td><td class="${alto(bt.tot.pc, "compra")}"><b>${pct(bt.tot.pc)}</b></td><td class="${alto(bt.tot.pv, "venda")}"><b>${pct(bt.tot.pv)}</b></td><td class="n"><b>${sn(bt.tot.gc, 1)}</b></td><td class="n"><b>${sn(bt.tot.gv, 1)}</b></td><td class="n"><b>${n(bt.tot.l, 1)}</b></td></tr></tbody></table>`;
  document.getElementById("c-bt-leg").innerHTML = `<h3>${UI.btSub}, ${nome}: a compra perdeu em ${pct(bt.tot.pc)} e a venda em ${pct(bt.tot.pv)} dos períodos</h3><ol>
    <li>Política <strong>${nomePol()}</strong> (compra λ ${n(EST.compra.lam, 2)}, venda λ ${n(EST.venda.lam, 2)}${EST.ancora ? ", venda ancorada no realizado" : ""}), nos ${nome} em que o modelo já tinha treino: ${bt.casos} casos em ${bt.linhas.length} períodos, cada período com o mesmo peso.</li>
    <li><strong>Perda</strong> = o descolamento realizado ficou abaixo do preço de compra (ou acima do de venda). Em vermelho, mais de 15 pontos acima do p escolhido. O erro é comum a todos os decks do mesmo período: “tudo ou nada” por período.</li>
    <li>Backtest da ${esc(CVB.meta.versao)} (decks de ${rot(CVB.meta.decks[0])} a ${rot(CVB.meta.decks.at(-1))}, alvos de ${rot(CVB.meta.alvos[0])} a ${rot(CVB.meta.alvos[1])}), com o SE realizado como insumo; o histórico usa só dados até D−2. ${EST.ancora ? "A regra da venda ancorada foi escolhida depois de ver dados e testada nesta mesma amostra: não é garantia." : ""}</li></ol>`;
}
function detalheBt(l) {
  Hub.detalhe(`Backtest · ${UI.btSub} · ${l.p}`, `<div class="rolagem"><table><thead><tr><th>Deck</th><th class="n">Compra</th><th class="n">Venda</th><th class="n">Realizado</th></tr></thead><tbody>${l.casos.map(c => `<tr><th>${rot(c.deck)}</th><td class="n ${c.pc ? "alto" : ""}">${dn(c.comp)}</td><td class="n ${c.pv ? "alto" : ""}">${dn(c.ven)}</td><td class="n"><b>${dn(c.real)}</b></td></tr>`).join("")}</tbody></table></div>
    <p class="leg">Cotação de cada deck para o período (política ${nomePol()}), com o SE realizado como insumo. Em vermelho, o lado que perdeu. Perda da compra no período ${pct(l.pc)}; da venda ${pct(l.pv)}.</p>`);
}

/* ================= ABA 3 · REALIZADO E FUNDAMENTOS ================= */
function detalheReal(c, sub) {
  const fmt = (v, t) => v == null ? "—" : t === "rs" ? dn(v) : t === "pct" ? pct(v) : t === "k" ? n(v, 2) : n(v, 1);
  const rotMed = `média ${c.anos[0]}–${String(c.anos.at(-1)).slice(2)}`;
  const linhas = c.linhas.map(l => {
    if (l === null) return `<tr><td colspan="4" style="padding:2px 0"></td></tr>`;
    let d = "";
    if (l.v != null && l.med != null) { if (l.tipo === "pct") d = ` (${sn((l.v - l.med) * 100, 0)} p.p.)`; else if (Math.abs(l.med) > 0.05) d = ` (${sn((l.v / l.med - 1) * 100, 0)}%)`; }
    return `<tr><th>${esc(l.nome)}</th><td class="n">${fmt(l.v, l.tipo)}</td><td class="n ref">${fmt(l.med, l.tipo)}${d}</td><td class="n">${l.pos == null ? "—" : `${l.pos}º/${l.n}`}</td></tr>`;
  }).join("");
  const ref = c.meses.length === 1 && CALC.anoRefVenda(c.meses[0], sub) === +c.meses[0].slice(0, 4);
  Hub.detalhe(`Realizado · ${c.rot}`, `<dl><dt>SE médio</dt><dd>${n(c.SE, 1)}</dd><dt>Descolamento NE</dt><dd>${dn(c.d_NE)}</dd><dt>Descolamento N</dt><dd>${dn(c.d_N)}</dd><dt>PLD NE · N</dt><dd>${n(c.SE + c.d_NE, 1)} · ${n(c.SE + c.d_N, 1)}</dd></dl>
    <div class="rolagem"><table><thead><tr><th></th><th class="n">Valor</th><th class="n">${rotMed}</th><th class="n">Posição</th></tr></thead><tbody>${linhas}</tbody></table></div>
    <p class="leg">Mesmo período nos anos disponíveis. Posição: 1º = mais descolado ou maior valor. % da folga = descolamento ÷ (SE − piso), só anos com SE acima do piso.${c.cob < 0.95 ? ` Física com ${pct(c.cob)} das horas do DESSEM no mês com menos dados.` : ""}${ref ? " ◆ Ano de referência da venda ancorada neste mês do calendário (menor fração da folga já realizada)." : ""}</p>`);
}
async function abaRealizado(area) {
  await dados(); area.classList.add("nen");
  const HP = D.historico_periodos, ur = ultimoRealCheio(), parc = HP.find(h => h.parcial);
  const mais = HP.flatMap(a => Object.values(a.M)).reduce((b, c) => c.d_NE < b.d_NE ? c : b);
  area.innerHTML = `<section class="cab"><p class="rotulo">Pricing · Realizado e fundamentos · dados até ${rot(D.cv_historico.ate)}</p>
      <h1>Em ${ur.ano} o NE descolou ${dn(ur.A.d_NE)} e o N ${dn(ur.A.d_N)}, com o SE a R$ ${n(ur.A.SE, 1)}</h1>
      <p class="lead">O que já aconteceu desde 2021 (PLD da CCEE; física do DESSEM), o que o deck projeta para os insumos do modelo e por que o NE e o N descolam. Nada aqui depende da curva do SE.</p>${metaLinha()}</section>
    <div class="tiles">${tile(`NE ${ur.ano} · realizado`, `<span class="num">${dn(ur.A.d_NE)}</span>`, `SE ${n(ur.A.SE, 1)} · ${ur.A.marca.NE === "▲" ? "bem mais descolado que a média" : ur.A.marca.NE === "▼" ? "bem menos descolado que a média" : "perto da média"}`, () => detalheReal(ur.A, "NE"))}
      ${tile(`N ${ur.ano} · realizado`, `<span class="num">${dn(ur.A.d_N)}</span>`, `PLD N ${n(ur.A.SE + ur.A.d_N, 1)}`, () => detalheReal(ur.A, "N"))}
      ${parc ? tile(`NE ${esc(parc.A.rot)} · parcial`, `<span class="num">${dn(parc.A.d_NE)}</span>`, `N ${dn(parc.A.d_N)} · SE ${n(parc.A.SE, 1)}`, () => detalheReal(parc.A, "NE")) : ""}
      ${tile("Mês mais descolado do NE", `<span class="num">${dn(mais.d_NE)}</span>`, `${esc(mais.rot)} · SE ${n(mais.SE, 1)}`, () => detalheReal(mais, "NE"))}</div>
    <section class="secao">${sec("1", "O que já aconteceu: o descolamento realizado desde 2021")}
      <div class="barra-f">${filtro("Submercado", niv("hsub", [["NE", "NE"], ["N", "N"]], UI.hSub, "Submercado"))}${filtro("Medida", niv("hmodo", [["d", "Descolamento"], ["pld", "PLD implícito"]], UI.hModo, "Medida"))}</div>
      <div class="rolagem" id="r-per"></div><div class="rolagem" id="r-mes"></div>
      <p class="leg">Períodos agregados em cima e meses embaixo, com o SE médio em cinza. Quanto mais forte o fundo, mais descolado (escala: percentil 90 dos meses). ▲ / ▼ = bem mais / menos descolado que a média do mesmo período. Nos meses, o contorno marca o <b>ano de referência</b> da venda ancorada (o ano em que aquele mês do calendário consumiu a menor fração da folga). Clique numa célula para comparar com a média histórica no inspetor. * Ano parcial.</p></section>
    <section class="secao">${sec("2", "O que entra no modelo: os fundamentos do deck")}
      <p class="sub">Insumos por mês (média dos cenários): projeção do deck (linha) e último realizado do mesmo mês do calendário (pontos). Explicam o comportamento do descolamento e não dependem da curva do SE.</p>
      <div class="minis9" id="r-minis"></div>
      <div class="barra-f">${filtro("Produto", niv("fund", [["mes", "Mês"], ["tri", "Trimestre"], ["sem", "Semestre"], ["ano", "Ano"]], UI.fund, "Produto"))}<button type="button" class="btn" id="r-copiar">Copiar tabela</button><span class="leg" id="r-copiado" aria-live="polite"></span></div>
      <div class="rolagem rola-alta" id="r-fund"></div>
      <p class="leg">Em negrito, o valor que entra no modelo (projeção do deck; hidráulica do N = média dos cenários). Embaixo, em cinza, o último realizado dos mesmos meses do calendário. Sobra NE = renovável − carga do NE; folga lim. = limite de exportação do NE − sobra: quanto menor, mais o NE trava. k = fração de (SE − piso) perdida nas horas em que trava. GW; trava em % das horas.</p></section>
    <section class="secao">${sec("3", "Por que o NE e o N descolam do SE")}<p class="sub">Antes do modelo, os dados: cada capítulo sustenta uma escolha do modelo de precificação.</p><div id="r-caps" class="pilha-s"><p class="carregando">Carregando os fundamentos…</p></div></section>`;
  const pinta = () => { realizadoGrades(); Hub.prepara(area); };
  REPINTA = null;
  pinta(); minisFund(); tabelaFund();
  area.addEventListener("click", e => {
    const b = e.target.closest("[data-nv]"); if (!b) return;
    const g = b.dataset.nv, v = b.dataset.v, mapa = { hsub: "hSub", hmodo: "hModo", fund: "fund", mmed: "mMed", mini: "mIni" };
    if (!mapa[g]) return; UI[mapa[g]] = v;
    area.querySelectorAll(`[data-nv="${g}"]`).forEach(x => x.setAttribute("aria-pressed", x.dataset.v === v));
    if (g === "fund") tabelaFund(); else if (g === "mmed" || g === "mini") mapa2(); else pinta();
  });
  area.querySelector("#r-copiar").addEventListener("click", () => copiarFund(area.querySelector("#r-copiado")));
  const F = await extra("fundamentos");
  capitulos(area.querySelector("#r-caps"), F);
  Hub.prepara(area);
}
function realizadoGrades() {
  const HP = D.historico_periodos, sub = UI.hSub, pld = UI.hModo === "pld", ds = c => c["d_" + sub];
  const vm = HP.flatMap(a => Object.values(a.M)).map(c => Math.abs(ds(c))).filter(v => v > 0).sort((a, b) => a - b), escala = vm.length ? vm[Math.floor(0.9 * (vm.length - 1))] : 1;
  const sombra = v => `background:color-mix(in srgb, var(--accent) ${Math.round(Math.min(1, Math.abs(v) / escala) * 42)}%, transparent)`;
  const cel = (c, cls = "") => {
    if (!c) return `<td class="${cls}"><span class="vz">—</span></td>`;
    const v = ds(c), ref = c.meses.length === 1 && CALC.anoRefVenda(c.meses[0], sub) === +c.meses[0].slice(0, 4), m = c.marca[sub];
    return `<td class="k ${cls}" ${Hub.k(() => detalheReal(c, sub))}><span class="c${ref ? " ref" : ""}" style="${sombra(v)}"><b>${pld ? n(c.SE + v, 1) : dn(v)}</b>${m ? ` <span class="fraco sem-cor" style="font-size:0.7rem">${m}</span>` : ""}<span class="fx">SE ${n(c.SE)}</span></span></td>`;
  };
  const rotA = a => String(a.ano) + (a.parcial ? "*" : "");
  document.getElementById("r-per").innerHTML = `<table class="grade-r real"><colgroup><col style="width:70px"><col><col><col><col><col><col><col></colgroup><thead><tr><th style="text-align:left">${sub}</th><th>Ano</th><th class="gs">1º sem</th><th>2º sem</th><th class="gs">T1</th><th>T2</th><th>T3</th><th>T4</th></tr></thead><tbody>` +
    HP.map(a => `<tr><th>${rotA(a)}</th>${cel(a.A, "ano")}${cel(a.S1, "gs")}${cel(a.S2)}${cel(a.T1, "gs")}${cel(a.T2)}${cel(a.T3)}${cel(a.T4)}</tr>`).join("") + `</tbody></table>`;
  document.getElementById("r-mes").innerHTML = `<table class="grade-r real real-m"><colgroup><col style="width:70px">${MES.map(() => "<col>").join("")}</colgroup><thead><tr><th style="text-align:left">${sub}</th>${MES.map((m, i) => `<th class="${i % 3 === 0 && i ? "gs" : ""}">${m}</th>`).join("")}</tr></thead><tbody>` +
    HP.map(a => `<tr><th>${rotA(a)}</th>${MES.map((mm, i) => cel(a.M[`${a.ano}-${String(i + 1).padStart(2, "0")}`], i % 3 === 0 && i ? "gs" : "")).join("")}</tr>`).join("") + `</tbody></table>`;
}
const FUND9 = [["renov_NE", "Renovável do NE", "GW", 1], ["carga_NE", "Carga do NE", "GW", 1], ["carga_N", "Carga do N", "GW", 1],
  ["hidr_N", "Hidráulica do N", "GW", 1], ["sobra", "Sobra renovável do NE", "GW", 1], ["lim_NE", "Limite de exportação do NE", "GW", 1],
  ["folga", "Folga até o limite de exportação", "GW", 1], ["trava", "Horas travadas do NE", "%", 100], ["k", "Intensidade k do NE", "", 1]];
function minisFund() {
  const box = document.getElementById("r-minis"); if (!box) return; box.replaceChildren();
  const serie = D.fund_periodos.serie;
  FUND9.forEach(([f, tit, un, escv]) => {
    const d = document.createElement("div"); d.className = "graf";
    d.innerHTML = `<div class="ttl">${tit}<span>${un || "fração"}</span></div>`;
    const w = 300, h = 110, mg = { l: 30, r: 6, t: 6, b: 16 };
    const svg = S(d, "svg", { viewBox: `0 0 ${w} ${h}`, role: "img", "aria-label": tit });
    const ms = serie.map(x => x.mes), mod = serie.map(x => x.mod[f] * escv), rea = f === "k" ? serie.map(() => null) : serie.map(x => x.rea && x.rea[f] != null ? x.rea[f] * escv : null);
    const vs = [...mod, ...rea].filter(v => v != null && isFinite(v)); if (!vs.length) return;
    if (f === "sobra") vs.push(0);
    const e = eixo(Math.min(...vs), Math.max(...vs), 3);
    const X_ = i => mg.l + i / (ms.length - 1) * (w - mg.l - mg.r), Y = v => mg.t + (h - mg.t - mg.b) * (1 - (v - e.a) / (e.b - e.a));
    e.t.forEach(t => { S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Y(t), y2: Y(t), stroke: "var(--rule)" }); S(svg, "text", { x: mg.l - 4, y: Y(t) + 3, "text-anchor": "end" }, n(t, un === "" ? 1 : 0)); });
    S(svg, "polyline", { points: mod.map((v, i) => `${X_(i)},${Y(v)}`).join(" "), fill: "none", stroke: "var(--accent)", "stroke-width": 1.8 });
    rea.forEach((v, i) => { if (v != null) S(svg, "circle", { cx: X_(i), cy: Y(v), r: 1.8, fill: "var(--ink)" }); });
    ms.forEach((p, i) => {
      if (/-01$/.test(p)) S(svg, "text", { x: X_(i), y: h - 3, "text-anchor": "middle" }, p.slice(2, 4));
      const alvo = S(svg, "rect", { x: X_(i) - 3, y: mg.t, width: 6, height: h - mg.t - mg.b, fill: "transparent" }), r = serie[i].rea;
      Hub.dicaEm(alvo, `<b>${rot(p)}</b> · modelo ${n(mod[i], un === "" ? 2 : 1)} ${un}` + (r && rea[i] != null ? `<br>realizado ${rot(r.mes)}: ${n(rea[i], un === "" ? 2 : 1)} ${un}` : ""));
    });
    box.appendChild(d);
  });
}
const COLS_FUND = [["renov_NE", 1, "Renov. NE"], ["carga_NE", 1, "Carga NE"], ["carga_N", 1, "Carga N"], ["hidr_N", 1, "Hidr. N"], ["hidr_NE", 1, "Hidr. NE"], ["sobra", 1, "Sobra NE"], ["lim_NE", 1, "Lim. exp. NE"], ["folga", 1, "Folga lim."], ["trava", "%", "Trava NE"], ["k", 2, "k NE"]];
function tabelaFund() {
  const el = document.getElementById("r-fund"); if (!el) return;
  const fmt = (v, c) => v == null ? "—" : c === "%" ? pct(v) : c === 2 ? n(v, 2) : dn(v);
  el.innerHTML = `<table class="tab"><thead><tr><th>Período</th>${COLS_FUND.map(c => `<th class="n">${c[2]}</th>`).join("")}</tr></thead><tbody>` + D.fund_periodos[UI.fund].map(g => {
    const rs = g.refs, idx = p => +p.slice(0, 4) * 12 + +p.slice(5, 7), cont = rs.every((p, i) => i === 0 || idx(p) - idx(rs[i - 1]) === 1);
    const ref = !rs.length ? "" : rs.length === 1 ? rot(rs[0]) : cont ? `${rot(rs[0])} a ${rot(rs.at(-1))}` : rs.map(rot).join(", ");
    return `<tr class="${g.parcial ? "parc" : ""}"><th>${esc(g.rot)}${ref ? `<span class="fx">real: ${ref}</span>` : ""}</th>` + COLS_FUND.map(([f, c]) => `<td class="n"><b>${fmt(g.mod[f], c)}</b><span class="fx">${fmt(g.rea[f], c)}</span></td>`).join("") + "</tr>";
  }).join("") + `</tbody></table>`;
}
function copiarFund(msg) {
  const c = v => (v == null || !isFinite(v) ? "" : v.toFixed(3).replace(".", ","));
  const cab = ["periodo", ...COLS_FUND.flatMap(([f]) => [f + "_modelo", f + "_realizado"])].join("\t");
  U.copiar([cab, ...D.fund_periodos[UI.fund].map(g => [g.rot, ...COLS_FUND.flatMap(([f]) => [c(g.mod[f]), c(g.rea[f])])].join("\t"))].join("\n")).then(m => { msg.textContent = m; setTimeout(() => { msg.textContent = ""; }, 4000); });
}
// capítulos de fundamentos.html, com fundamentos.json
let FUNDJ = null;
const COR = { NE: "var(--c-ne)", N: "var(--c-n)", S: "var(--c-s)" }, NOME = { NE: "NE", N: "N", S: "Sul" };
function capitulos(box, F) {
  FUNDJ = F;
  box.innerHTML = `<div class="bloco"><h3>1 · É episódico e depende do nível do SE</h3>
      <div class="legenda"><span><i class="l" style="border-color:var(--ink)"></i>PLD médio do SE</span><span><i class="t" style="border-color:var(--ink-3)"></i>piso</span>${["S", "NE", "N"].map(s => `<span><i style="background:${COR[s]}"></i>${NOME[s]} − SE</span>`).join("")}</div>
      <div class="rola-svg"><svg id="f-se" viewBox="0 0 1040 150" role="img" aria-label="PLD do SE por mês" style="width:100%;min-width:620px;height:auto"></svg><svg id="f-desc" viewBox="0 0 1040 476" role="img" aria-label="Descolamento do Sul, do NE e do N por mês" style="width:100%;min-width:620px;height:auto"></svg></div>
      <p class="conclusao">Entre 2022 e meados de 2024 o SE ficou no piso e não houve descolamento: <strong>o NE só pode ficar abaixo do SE quando o SE está acima do piso</strong>. Por isso o modelo recebe a curva do SE da mesa e calcula o descolamento sobre a distância entre o SE e o piso.</p></div>
    <div class="bloco"><h3>2 · Tem estação e tem hora</h3>
      <div class="barra-f">${filtro("Medida", niv("mmed", [["pct", "% das horas"], ["rs", "R$/MWh médio"]], UI.mMed, "Medida do mapa"))}${filtro("Período", niv("mini", [["2021", "2021 em diante"], ["2024", "2024 em diante"], ["2025", "2025 em diante"]], UI.mIni, "Período do mapa"))}<label class="toggle"><input type="checkbox" id="m-val" ${UI.mVal ? "checked" : ""}><span class="trilho"></span>Números</label></div>
      <div class="mapas rola-svg" id="f-mapas"></div><div class="mapa-leg"><span>0</span><span class="grad"></span><span id="mapa-max"></span></div>
      <p class="leg">Cada célula é um mês do calendário e uma hora do dia. “% das horas”: fração das horas com o submercado descolado (mais de R$ 1/MWh abaixo do SE); “R$/MWh médio”: descolamento médio naquela hora. Mesma escala nos três. Fonte: CCEE (PLD horário).</p>
      <p class="conclusao">No período úmido (fev a mai) o NE e o N descolam quase o dia todo, mais forte à noite e de madrugada; no 2º semestre, só o NE, nas horas de vento. Ao meio-dia quase nunca: o SE fica barato com a solar. <strong>Por isso o modelo é horário e separa os dois semestres.</strong></p></div>
    <div class="lado meio"><div class="bloco"><h3>3 · Dois gargalos, um em cada semestre</h3><div class="rolagem" id="f-travas"></div>
        <p class="leg">Quando o NE está descolado, que restrição de intercâmbio está no limite (% das horas descoladas). Restrições do DESSEM com multiplicador acima de R$ 1/MWh; uma hora pode ter mais de uma. Anos e semestres sem descolamento não aparecem.</p></div>
      <div class="bloco porque"><h3>O que se conclui</h3><p class="conclusao">No <strong>1º semestre</strong> sobra energia no Norte e no Nordeste juntos e trava o <strong>tronco N/NE→SE</strong>: os dois descolam juntos. No <strong>2º semestre</strong> é o Nordeste sozinho que bate no <strong>limite de exportação</strong>. Dois mecanismos, por isso dois regimes no modelo.</p></div></div>
    <div class="g2"><div class="bloco"><h3>4 · O que separa as horas descoladas do NE</h3><svg id="f-auc" viewBox="0 0 520 300" role="img" aria-label="AUC por variável" style="width:100%;height:auto"></svg>
        <p class="leg">AUC: 0,5 = não separa nada; 1 = separa perfeitamente. Horas desde 2024. Barras escuras = 1º semestre; claras = 2º semestre; em azul, a variável que o modelo usa.</p></div>
      <div class="bloco"><h3>Chance de o NE estar descolado, por faixa da variável</h3><svg id="f-resp" viewBox="0 0 520 300" role="img" aria-label="Curvas de resposta" style="width:100%;height:auto"></svg>
        <p class="leg">Cada ponto é um décimo das horas, ordenadas pela variável. 1º semestre: sobra N+NE (GW). 2º semestre: margem até o limite de exportação (GW; perto de zero = no limite).</p></div></div>
    <p class="conclusao">Uma variável quase sozinha separa as horas descoladas em cada semestre: a <strong>sobra do N+NE</strong> no 1º e a <strong>margem até o limite de exportação do NE</strong> no 2º. <strong>São as duas variáveis que o modelo usa para estimar a chance de travar.</strong></p>
    <div class="bloco"><h3>5 · Quanto descola quando trava: raso ou fundo</h3><div class="legenda" id="f-leg-k"></div><svg id="f-k" viewBox="0 0 1040 300" role="img" aria-label="k por sobra" style="width:100%;height:auto"></svg>
      <p class="leg">k = fração da distância entre o SE e o piso que o NE perde nas horas travadas (1 = NE no piso), contra a sobra do N+NE (sem térmica), meses do 1º semestre com pelo menos 20 horas travadas, desde 2021. Tamanho = horas travadas.</p>
      <p class="conclusao">Com pouca sobra a trava é rasa e o NE cai uma fração pequena; com sobra grande o NE vai ao piso. <strong>A intensidade muda de um ano para o outro</strong>: é a parte mais difícil de prever e a principal fonte de erro do modelo no 1º semestre.</p></div>`;
  capSerie(); mapa2(); capTravas(); capAuc(); capResp(); capK();
  box.querySelector("#m-val").addEventListener("change", e => { UI.mVal = e.target.checked; mapa2(); });
}
function capSerie() {
  const S_ = FUNDJ.serie, w = 1040, mg = { l: 48, r: 12 }, larg = (w - mg.l - mg.r) / S_.length, Xc = i => mg.l + (i + 0.5) * larg, bw = larg * 0.7;
  let svg = document.getElementById("f-se"), h = 150, t = 8, b = 8;
  const e = eixo(0, Math.max(...S_.map(r => r.SE)), 3), Y = v => t + (h - t - b) * (1 - (v - e.a) / (e.b - e.a));
  e.t.forEach(v => { S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Y(v), y2: Y(v), stroke: "var(--rule)" }); S(svg, "text", { x: mg.l - 6, y: Y(v) + 3, "text-anchor": "end" }, n(v)); });
  S(svg, "polyline", { points: S_.map((r, i) => `${Xc(i)},${Y(r.piso)}`).join(" "), fill: "none", stroke: "var(--ink-3)", "stroke-dasharray": "4 3" });
  S(svg, "polyline", { points: S_.map((r, i) => `${Xc(i)},${Y(r.SE)}`).join(" "), fill: "none", stroke: "var(--ink)", "stroke-width": 2 });
  S(svg, "text", { x: mg.l + 4, y: t + 10, class: "forte" }, "SE");
  svg = document.getElementById("f-desc"); h = 476;
  const fh = (h - 44) / 3;
  [["S", "Sul − SE"], ["NE", "NE − SE"], ["N", "N − SE"]].forEach(([s_, rotulo], kk) => {
    const y0 = kk * fh, vals = S_.map(r => r[s_]), ee = eixo(Math.min(0, ...vals), Math.max(0, ...vals), 3);
    const Yk = v => y0 + 26 + (fh - 34) * (1 - (v - ee.a) / (ee.b - ee.a));
    ee.t.forEach(v => { S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Yk(v), y2: Yk(v), stroke: "var(--rule)" }); S(svg, "text", { x: mg.l - 6, y: Yk(v) + 3, "text-anchor": "end" }, n(v)); });
    S_.forEach((r, i) => { const v = r[s_], a = Yk(0), c = Yk(v); S(svg, "rect", { x: Xc(i) - bw / 2, y: Math.min(a, c), width: bw, height: Math.max(Math.abs(c - a), 0.5), fill: COR[s_] }); });
    S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Yk(0), y2: Yk(0), stroke: "var(--ink-3)" });
    S(svg, "text", { x: mg.l, y: y0 + 14, style: `font-weight:600;fill:${COR[s_]}` }, rotulo);
  });
  [[document.getElementById("f-se"), 0, 150], [svg, 0, h - 40]].forEach(([g, y1, y2]) => S_.forEach((r, i) => {
    const m = +r.mes.slice(5, 7); if (i === 0 || (m - 1) % 3) return;
    S(g, "line", { x1: mg.l + i * larg, x2: mg.l + i * larg, y1, y2, stroke: "var(--rule)", "stroke-dasharray": m === 1 ? null : "2 3" });
  }));
  S_.forEach((r, i) => { if (/-01$/.test(r.mes)) S(svg, "text", { x: mg.l + i * larg + 1, y: h - 6, "text-anchor": "start" }, r.mes.slice(0, 4)); });
  [[document.getElementById("f-se"), 150], [svg, 476]].forEach(([g, hh]) => S_.forEach((r, i) => {
    const a = S(g, "rect", { x: Xc(i) - larg / 2, y: 0, width: larg, height: hh, fill: "transparent" });
    Hub.dicaEm(a, `<b>${rot(r.mes)}</b> · SE ${n(r.SE, 1)} (piso ${n(r.piso, 2)})<br>Sul ${dn(r.S)} · NE ${dn(r.NE)} · N ${dn(r.N)}`);
  }));
}
function mapa2() {
  const box = document.getElementById("f-mapas"); if (!box || !FUNDJ) return; box.replaceChildren();
  const SUBM = ["S", "NE", "N"], dados_ = SUBM.map(s_ => FUNDJ.mapa[`${s_}_${UI.mIni}`][UI.mMed]);
  const lim = Math.max(...dados_.flatMap(Mx => Mx.flat().filter(v => v != null).map(v => Math.abs(v))));
  document.getElementById("mapa-max").textContent = UI.mMed === "pct" ? `${pct(lim)} das horas` : `${n(lim)} R$/MWh, em módulo`;
  SUBM.forEach((s_, kk) => {
    const Mx = dados_[kk], d = document.createElement("div");
    d.innerHTML = `<div class="leg" style="color:${COR[s_]};font-weight:600">${NOME[s_]} (${UI.mIni} em diante)</div>`;
    const w = 1040, h = 262, mg = { l: 34, r: 4, t: 4, b: 18 }, cw = (w - mg.l - mg.r) / 24, chh = (h - mg.t - mg.b) / 12;
    const svg = S(d, "svg", { viewBox: `0 0 ${w} ${h}`, role: "img", "aria-label": `Mapa mês por hora, ${NOME[s_]}`, style: "width:100%;min-width:620px;height:auto;display:block" });
    Mx.forEach((linha, i) => {
      S(svg, "text", { x: mg.l - 4, y: mg.t + (i + 0.5) * chh + 3, "text-anchor": "end" }, MES[i]);
      linha.forEach((v, hh) => {
        const f = v == null ? 0 : Math.max(0, Math.min(1, Math.abs(v) / lim));
        const r = S(svg, "rect", { x: mg.l + hh * cw + 0.5, y: mg.t + i * chh + 0.5, width: cw - 1, height: chh - 1, rx: 1, fill: `color-mix(in srgb, ${COR[s_]} ${Math.round(f * 100)}%, var(--vazio))` });
        Hub.dicaEm(r, `<b>${NOME[s_]} · ${MES[i]}, ${hh}h</b> (${UI.mIni} em diante)<br>${UI.mMed === "pct" ? `${pct(v)} das horas descolado` : `descolamento médio ${dn(v)} R$/MWh`}`);
        if (UI.mVal && hh % 3 === 0 && v != null) { const txt = UI.mMed === "pct" ? Math.round(v * 100) : Math.round(v);
          if (txt !== 0) S(svg, "text", { x: mg.l + (hh + 0.5) * cw, y: mg.t + (i + 0.5) * chh + 4, "text-anchor": "middle", style: `fill:${f > 0.55 ? "var(--surface)" : "var(--ink)"}` }, String(txt).replace("-", "−")); }
      });
    });
    for (let hh = 0; hh < 24; hh += 3) S(svg, "text", { x: mg.l + (hh + 0.5) * cw, y: h - 4, "text-anchor": "middle" }, `${hh}h`);
    box.appendChild(d);
  });
}
function capTravas() {
  const PRINC = ["REC_SE_NNE", "EXP_NE", "REC_N"], fundo = v => `background: color-mix(in srgb, var(--accent) ${Math.round(Math.min(v, 100) * 0.55)}%, transparent)`;
  document.getElementById("f-travas").innerHTML = `<table class="tab"><thead><tr><th>Semestre</th><th class="n">Horas descoladas</th><th class="n">Tronco N/NE→SE</th><th class="n">Exportação do NE</th><th class="n">Recebimento do N</th><th class="n">Outras</th></tr></thead><tbody>` + FUNDJ.travas.map(r => {
    const outras = Math.max(0, ...Object.entries(r).filter(([kk]) => !PRINC.includes(kk) && !["periodo", "horas descoladas", "nenhuma"].includes(kk)).map(([, v]) => v));
    const [a, s] = r.periodo.split("-");
    return `<tr><th>${s === "1S" ? "1º" : "2º"} sem/${a.slice(2)}</th><td class="n">${n(r["horas descoladas"])}</td>${PRINC.map(kk => `<td class="n" style="${fundo(r[kk])}">${n(r[kk])}%</td>`).join("")}<td class="n">${n(outras)}%</td></tr>`;
  }).join("") + `</tbody></table>`;
}
function capAuc() {
  const svg = document.getElementById("f-auc"), w = 520, h = 300, mg = { l: 230, r: 40, t: 8, b: 22 };
  const L = [...FUNDJ.auc.NE].sort((a, b) => Math.max(Math.abs(b["1S"]), Math.abs(b["2S"])) - Math.max(Math.abs(a["1S"]), Math.abs(a["2S"])));
  const bh = (h - mg.t - mg.b) / L.length, Xa = v => mg.l + (w - mg.l - mg.r) * (v - 0.5) / 0.5;
  [0.5, 0.75, 1].forEach(v => { S(svg, "line", { x1: Xa(v), x2: Xa(v), y1: mg.t, y2: h - mg.b, stroke: "var(--rule)" }); S(svg, "text", { x: Xa(v), y: h - 6, "text-anchor": "middle" }, n(v, 2)); });
  L.forEach((r, i) => {
    const y = mg.t + i * bh;
    S(svg, "text", { x: mg.l - 8, y: y + bh / 2 + 4, "text-anchor": "end", style: "font-family:var(--f-body);font-size:12px;fill:var(--ink-2)" }, r.var);
    [["1S", 0, "var(--ink-2)"], ["2S", 1, "var(--barra-2)"]].forEach(([s, kk, cor]) => {
      const v = Math.abs(r[s]), dest = (s === "1S" && r.var === "Sobra N+NE") || (s === "2S" && r.var.startsWith("Margem"));
      const b = S(svg, "rect", { x: Xa(0.5), y: y + bh * (0.12 + kk * 0.4), width: Math.max(Xa(v) - Xa(0.5), 1), height: bh * 0.34, rx: 2, fill: dest ? "var(--accent)" : cor });
      Hub.dicaEm(b, `<b>${esc(r.var)}</b> · ${s === "1S" ? "1º" : "2º"} semestre<br>AUC ${n(v, 2)}${r[s] < 0 ? " (relação inversa)" : ""}`);
    });
  });
}
function capResp() {
  const svg = document.getElementById("f-resp"), w = 520, h = 300, mg = { l: 40, r: 10, t: 10, b: 30 }, R = FUNDJ.resposta, gap = 44, pw = (w - mg.l - mg.r - gap) / 2;
  ["1S", "2S"].forEach((reg, kk) => {
    const P = R[reg].pontos, x0 = mg.l + kk * (pw + gap), xs = P.map(p => p.x), lo = Math.min(...xs), hi = Math.max(...xs);
    const Xr = v => x0 + pw * (v - lo) / (hi - lo || 1), Y = v => mg.t + (h - mg.t - mg.b) * (1 - v);
    [0, 0.5, 1].forEach(v => { S(svg, "line", { x1: x0, x2: x0 + pw, y1: Y(v), y2: Y(v), stroke: "var(--rule)" }); if (!kk) S(svg, "text", { x: x0 - 6, y: Y(v) + 3, "text-anchor": "end" }, pct(v)); });
    S(svg, "polyline", { points: P.map(p => `${Xr(p.x)},${Y(p.p)}`).join(" "), fill: "none", stroke: "var(--accent)", "stroke-width": 2 });
    P.forEach(p => { const c = S(svg, "circle", { cx: Xr(p.x), cy: Y(p.p), r: 4, fill: "var(--accent)" });
      Hub.dicaEm(c, `<b>${esc(R[reg].var)}</b><br>${n(p.lo, 1)} a ${n(p.hi, 1)} GW · ${pct(p.p)} das horas com o NE descolado`); });
    S(svg, "text", { x: x0 + pw / 2, y: h - 6, "text-anchor": "middle" }, `${reg === "1S" ? "1º sem: sobra N+NE" : "2º sem: margem de exportação"} (GW)`);
    [lo, hi].forEach(v => S(svg, "text", { x: Xr(v), y: h - 20, "text-anchor": "middle" }, n(v, 0)));
  });
}
function capK() {
  const K = FUNDJ.k, svg = document.getElementById("f-k"), w = 1040, h = 300, mg = { l: 48, r: 16, t: 12, b: 30 };
  const anos = [...new Set(K.map(p => p.mes.slice(0, 4)))].sort(), CA = { 2021: "var(--ink-3)", 2022: "var(--serie-2)", 2025: "var(--c-ne)", 2026: "var(--accent)" };
  document.getElementById("f-leg-k").innerHTML = anos.map(a => `<span><i style="background:${CA[a] || "var(--ink-2)"};border-radius:50%"></i>${a}</span>`).join("");
  const xs = K.map(p => p.sobra), ex = eixo(Math.min(...xs), Math.max(...xs), 6);
  const Xk = v => mg.l + (w - mg.l - mg.r) * (v - ex.a) / (ex.b - ex.a), Y = v => mg.t + (h - mg.t - mg.b) * (1 - v);
  [0, 0.25, 0.5, 0.75, 1].forEach(v => { S(svg, "line", { x1: mg.l, x2: w - mg.r, y1: Y(v), y2: Y(v), stroke: "var(--rule)" }); S(svg, "text", { x: mg.l - 6, y: Y(v) + 3, "text-anchor": "end" }, n(v, 2)); });
  ex.t.forEach(v => S(svg, "text", { x: Xk(v), y: h - 12, "text-anchor": "middle" }, `${n(v)} GW`));
  K.forEach(p => {
    const c = S(svg, "circle", { cx: Xk(p.sobra), cy: Y(p.k), r: 4 + Math.min(p.horas / 120, 5), fill: CA[p.mes.slice(0, 4)] || "var(--ink-2)", opacity: 0.85, stroke: "var(--surface)", "stroke-width": 1.5 });
    Hub.dicaEm(c, `<b>${rot(p.mes)}</b><br>k ${n(p.k, 2)} · sobra N+NE ${n(p.sobra, 1)} GW<br>${n(p.horas)} horas travadas · folga média ${n(p.folga)} R$/MWh`);
  });
}

/* ================= ABA 4 · METODOLOGIA ================= */
async function abaMetodologia(area) {
  await dados(); area.classList.add("nen");
  const [DES, ROD, HNE, CVX] = await Promise.all(["desempenho", "historico_rodadas", "hidr_ne", "cv_exemplo"].map(extra));
  // exemplo calculado agora com as contas do app: T1/27 com o SE plano em R$ 200 (o da metodologia do app)
  const XE = CALC.avaliar({ A2027: 200 }, "plana", CONSERVADOR), a27 = CALC.PER.find(a => a.y === 2027);
  let exT1 = "";
  if (a27) {
    const t1 = a27.T[0].meses, ids = XE.RES[t1[0]].cen.map(c => c.id), tot = XE.valoresPorAno(t1, "NE"), g = XE.agregar(t1);
    exT1 = `<div class="rolagem"><table class="tab"><thead><tr><th>Ano climático</th>${t1.map(p => `<th class="n">${rot(p)}<span class="fx">${CALC.M[CALC.IDX[p]].horas} h</span></th>`).join("")}<th class="n">T1/27</th></tr></thead><tbody>${ids.map(id => `<tr><th>${id}</th>${t1.map(p => `<td class="n">${dn((XE.RES[p].cen.find(c => c.id === id) || {}).NE)}</td>`).join("")}<td class="n">${dn((tot.find(t => t.ano === id) || {}).v)}</td></tr>`).join("")}
      <tr class="tot"><th><b>Preço justo</b></th>${t1.map(p => `<td class="n"><b>${dn(XE.RES[p].NE)}</b></td>`).join("")}<td class="n"><b>${dn(g.NE)}</b><span class="fx">${dn(g.NEmin)} a ${dn(g.NEmax)}</span></td></tr></tbody></table></div>`;
  }
  // exemplo de cotação: cv_exemplo (T1/27, SE R$ 270), com CVC
  const amNE = CVX.cenarios.map(c => c.NE), mesesEx = CVX.meses.map(m => ({ h: m.h, anos: m.anos.NE, hist: m.hist.NE }));
  const exComp = CALC.CVC.cotarLado(amNE, "compra", CONSERVADOR.compra), exVenda = CALC.CVC.vendaProduto(mesesEx, CONSERVADOR.venda, true), exSem = CALC.CVC.cotarLado(amNE, "venda", CONSERVADOR.venda);
  const comp26 = tipo => (DES.comparacao[tipo] || []).filter(r => r.alvo === "2026" && r.recorte === "treinada");
  const tabComp = tipo => `<div class="rolagem"><table class="tab"><thead><tr><th>Abordagem</th><th class="n">Casos</th><th class="n">Erro médio NE</th><th class="n">Viés NE</th><th class="n">Erro médio N</th><th class="n">Dentro da faixa</th><th class="n">Largura da faixa</th></tr></thead><tbody>${comp26(tipo).map(r => `<tr><th>${esc(r.abordagem)}</th><td class="n">${r.n}</td><td class="n"><b>${n(r.eam_NE, 1)}</b></td><td class="n">${sn(r.vies_NE, 1)}</td><td class="n">${n(r.eam_N, 1)}</td><td class="n">${r.cobertura == null ? "—" : pct(r.cobertura)}</td><td class="n">${r.largura_NE == null ? "—" : n(r.largura_NE, 1)}</td></tr>`).join("")}</tbody></table></div>`;
  const rodLin = r => `<tr class="${r.reconstruida ? "fraco" : ""}"><th>${rot(r.deck)}${r.reconstruida ? "" : " ●"}</th><td>${esc(r.versao)}</td>${["2027", "2028", "2029"].map(y => `<td class="n">${r.anos[y] ? dn(r.anos[y].NE) : "—"}</td>`).join("")}${["2027", "2028"].map(y => `<td class="n">${r.anos[y] ? dn(r.anos[y].N) : "—"}</td>`).join("")}<td class="n">${r.anos["2027"] ? n(r.anos["2027"].renov_NE, 1) : "—"}</td><td class="n">${r.anos["2027"] ? n(r.anos["2027"].lim_NE, 1) : "—"}</td></tr>`;
  const rodCab = `<thead><tr><th>Deck</th><th>Versão</th><th class="n">NE 2027</th><th class="n">NE 2028</th><th class="n">NE 2029</th><th class="n">N 2027</th><th class="n">N 2028</th><th class="n">Renov. NE 2027</th><th class="n">Lim. exp. NE 2027</th></tr></thead>`;
  const rods = [...ROD].reverse(), hn = HNE.linhas.slice(-6);
  const caps = [
    ["Em uma tela", `<div class="fluxo4"><div><span class="n">1 · Insumos</span><b>Curva do SE e deck</b>O SE vem da mesa, nunca do NEWAVE. Do deck vêm só os insumos físicos: renovável, carga e limites de intercâmbio.</div>
      <div><span class="n">2 · Quando trava</span><b>Chance de o NE/N travar</b>Em cada hora, a chance de a energia do NE/N ficar presa, pela sobra física da região.</div>
      <div><span class="n">3 · Quanto descola</span><b>Intensidade k</b>Quando trava, o preço do NE/N cai uma fração k da distância entre o SE e o piso.</div>
      <div><span class="n">4 · Preço justo</span><b>Média dos anos climáticos</b>Cada ano histórico é um cenário; o justo é a média e a faixa vai do pior ao melhor ano.</div></div>
      <div class="eq">descolamento do mês = − média das horas de [ chance de travar × k × máx(SE da hora − piso, 0) ]</div>`],
    ["Do SE ao descolamento", `<ul class="lista">
      <li><strong>Dados e corte.</strong> Histórico horário do DESSEM e PLD horário desde 2021; para um deck do mês D, só dados até D−2. Do NEWAVE, só os insumos de planejamento (carga, renovável, limites).</li>
      <li><strong>Dois regimes.</strong> 1º semestre: sobra no N+NE e trava o tronco N/NE→SE (N e NE juntos). 2º semestre: o NE sozinho bate no limite de exportação.</li>
      <li><strong>Chance de travar.</strong> Regressão logística por semestre e submercado sobre a sobra N+NE (feature 1 = sobra do NE + hidráulica do NE + sobra do N) e a margem de exportação do NE (feature 2 = sobra do NE − limite).</li>
      <li><strong>Intensidade k.</strong> k = média, nas horas travadas, de (SE − PLD do submercado) ÷ (SE − piso), entre 0 e 1. Na v2.2, cada ano climático usa o k do mesmo ano e semestre (k pareado).</li>
      <li><strong>Cenários.</strong> Cada ano desde 2021 com a forma horária de vento, sol, carga e a hidrologia do Norte, levada ao nível do deck. Mesmo peso.</li>
      <li><strong>SE de cada hora.</strong> O SE mensal é distribuído pelo perfil médio do SE daquele mês do calendário; em nenhuma hora o NE vai abaixo do piso.</li></ul>
      <div class="eq">d<sub>mês</sub> = − Σ<sub>h</sub> c<sub>h</sub> · máx( SE · perfil<sub>h</sub> − piso, 0 )</div>
      <p>Os c<sub>h</sub> e o perfil não dependem do SE, por isso o hub recalcula o modelo exato para qualquer curva digitada (a conta <code>descolamento_conta.js</code> do app). Produto: justo = média dos anos em cada mês, depois média por horas; faixa = cada ano agregado no produto. A curva: vale o nível mais específico; os livres fecham a média do pai, ponderada por horas (plana, ou com a sazonalidade histórica do SE).</p>
      <p class="leg">Exemplo calculado agora com as contas e os dados reais: T1/2027, SE de R$ 200/MWh, deck ${rot(meta().deck)}. Descolamento do NE (R$/MWh).</p>${exT1}`],
    ["Da distribuição à cotação", `<div class="eq">d = PLD do submercado − PLD do SE (média do período)<br>comprar a P: recebe d e paga P → ganho = d − P<br>vender a P: paga d e recebe P → ganho = P − d</div>
      <ul class="lista"><li><strong>Combinado.</strong> Cada lado usa o mais conservador entre o quantil (p) e a cauda (α, λ): compra = mín(q<sub>p</sub>, E) ou E − λ(E − ES<sub>inf</sub>); venda no espelho.</li>
      <li><strong>Conservador</strong> (p 30%, α 10%, λ 1): compra no pior ano climático do produto; venda no melhor ano, mês a mês ancorada no maior descolamento já realizado naquele mês (em fração da folga SE − piso) × a folga do SE informado. A âncora só sobe a venda; os outros meses não compensam.</li>
      <li><strong>Limites.</strong> A compra nunca fica acima do justo e a venda nunca abaixo dele.</li>
      <li><strong>Fechar o ano.</strong> Cada semestre, trimestre e mês mostra a contribuição para a cotação do ano (a média por horas dos pedaços reproduz o ano). O padrão é o produto sozinho, que é o testado.</li>
      <li><strong>Pelos trimestres</strong> (indicativo, D074): a compra do ano montada pelos trimestres cotados sozinhos.</li></ul>
      <p class="leg">Exemplo do app (T1/27 do NE, SE R$ 270, deck ${rot(CVX.meta.deck)}), recalculado com <code>compra_venda_conta.js</code>: anos ${CVX.cenarios.map(c => `${c.ano} ${dn(c.NE)}`).join(" · ")}. Compra ${dn(exComp)}; venda sem âncora ${dn(exSem)} e com âncora ${dn(exVenda)}.</p>`],
    ["O modelo funciona?", `<p>Backtest: para cada deck antigo, o modelo treinado só com o que existia naquela data prevê os trimestres e semestres seguintes, com o SE realizado como curva (isola o erro do modelo do erro da curva). Comparado com três alternativas sem a física: assumir zero, repetir o ano anterior e a climatologia estatística.</p>
      <p class="leg">Trimestres de 2026, casos em que o modelo já tinha treino (R$/MWh):</p>${tabComp("trimestre")}
      <p class="leg">Semestres de 2026:</p>${tabComp("semestre")}
      <ul class="lista"><li><strong>1º sem/2025:</strong> sem histórico de 1º semestre com descolamento, o modelo previa zero (T1/25 realizou −103); esses casos ficam fora da comparação.</li>
      <li><strong>T2/2026:</strong> previsto entre −32 e −37 contra −43: o NE travou nas horas de SE mais caro, que o perfil médio do SE não capta.</li>
      <li><strong>Regime do k:</strong> em anos que travam mais raso ou mais fundo que a média (T1/26 raso, 1º sem/25 fundo), a intensidade erra.</li></ul>`],
    ["O que mudou de deck em deck", `<p>Cada rodada calculada com a mesma curva de referência (SE plano em R$ ${ROD.at(-1).se_ref}/MWh), para comparar só o que vem do deck e dos dados novos. ● = publicada; em cinza, reconstruídas com a versão vigente.</p>
      <div class="rolagem"><table class="tab">${rodCab}<tbody>${rods.slice(0, 8).map(rodLin).join("")}</tbody></table></div>
      <details class="rec"><summary>▸ ver as ${rods.length - 8} rodadas anteriores</summary><div class="rolagem"><table class="tab">${rodCab}<tbody>${rods.slice(8).map(rodLin).join("")}</tbody></table></div></details>`],
    ["Limitações e o que o preço não cobre", `<ul class="lista">
      <li><strong>Regime do k:</strong> o k vem do passado e não antecipa se o ano trava raso ou fundo; maior fonte de erro do 1º semestre.</li>
      <li><strong>Forma do SE:</strong> o vale do meio-dia vem se aprofundando com a solar; o perfil médio é mais achatado.</li>
      <li><strong>Insumos do deck:</strong> o modelo herda o erro das projeções (em 2026, mais renovável no NE do que a efetiva).</li>
      <li><strong>Risco do SE e erro do modelo:</strong> não estão na cotação; a banda é só variabilidade climática mais a âncora.</li>
      <li><strong>Poucos anos e poucos períodos:</strong> 5 ou 6 cenários por produto; 5 trimestres e 3 semestres distintos no backtest.</li>
      <li><strong>Custos, liquidez e saída antecipada:</strong> fora do preço.</li>
      <li><strong>Hidráulica do NE:</strong> todos os cenários usam o perfil do ano mais recente. Gatilho para refazer os testes: erro médio acima de ${HNE.gatilho_pct}% por ${HNE.janela} meses. Últimos meses: ${hn.map(l => `${rot(l.mes)} ${sn(l.erro_pct, 0)}%`).join(" · ")}.</li></ul>`],
    ["Versões e decisões", `<div class="rolagem"><table class="tab"><thead><tr><th>Versão</th><th>Data</th><th>O que mudou</th></tr></thead><tbody>
      <tr><th>v2 original</th><td>15/10/26</td><td>Modelo estrutural horário: chance de travar por regime, k por regime, cenários climáticos.</td></tr>
      <tr><th>v2.1</th><td>15/10/26</td><td>Renovável do NE = projeção do deck sem correção de viés (erro NE 2026: 21,6 → 15,9).</td></tr>
      <tr><th><b>v2.2 (vigente)</b></th><td>16/10/26</td><td>k pareado com o ano climático (erro 15,9 → 15,0; CRPS 14,2 → 11,6).</td></tr></tbody></table></div>
      <ul class="lista"><li><strong>D042:</strong> cada lado calculado sozinho, com uma curva de SE e os seus parâmetros.</li>
      <li><strong>D049:</strong> uma só política (Conservador, λ = 1) com a âncora como chave; p, α e λ em “Avançado”.</li>
      <li><strong>D050:</strong> venda = máx(melhor ano do modelo, maior descolamento realizado no mês × folga), mês a mês; no backtest do NE em trimestres, a perda da venda foi de 27% para 0%, com a banda 19% mais larga.</li>
      <li><strong>D051 e D055:</strong> o número principal é o produto sozinho; “Fechar o ano” mostra a contribuição.</li>
      <li><strong>D074:</strong> a compra pelos trimestres é só indicativa.</li>
      <li><strong>No hub:</strong> a curva do SE é uma só para o descolamento e a compra e venda (o app guardava duas).</li></ul>`],
    ["Glossário", `<dl class="glos"><dt>Descolamento</dt><dd>PLD do submercado (NE ou N) − PLD do SE; negativo quando o NE/N fica abaixo do SE.</dd><dt>PLD implícito</dt><dd>SE + descolamento.</dd>
      <dt>Trava</dt><dd>Hora em que a energia do NE/N não chega ao SE e o preço separa.</dd><dt>k</dt><dd>Fração da distância SE − piso perdida quando trava (0 a 1).</dd>
      <dt>Folga</dt><dd>SE − piso do PLD do ano.</dd><dt>Ano climático</dt><dd>Ano histórico usado como cenário de vento, sol, carga e hidrologia.</dd>
      <dt>Preço justo</dt><dd>Média dos cenários, ponderada por horas nos produtos.</dd><dt>Faixa</dt><dd>Cenário mais e menos descolado.</dd>
      <dt>Banda</dt><dd>Intervalo entre a compra e a venda; largura = venda − compra.</dd><dt>p, α, λ</dt><dd>Probabilidade de perda tolerada; fatia dos piores anos; fração da perda média descontada.</dd>
      <dt>Âncora no realizado</dt><dd>Impede a venda de ficar abaixo do maior descolamento já realizado no mesmo mês (em fração da folga).</dd><dt>Ano de referência</dt><dd>O ano em que o mês do calendário consumiu a menor fração da folga.</dd>
      <dt>D−2</dt><dd>Último mês completo de dados na data do deck do mês D.</dd></dl>`],
  ];
  area.innerHTML = `<section class="cab"><p class="rotulo">Pricing · Metodologia · modelo ${esc(meta().versao)}</p><h1>Como o hub chega ao descolamento e à cotação</h1>
      <p class="lead">O resumo das metodologias do app (descolamento e compra e venda), com os números de desempenho, das rodadas e dois exemplos recalculados agora com as mesmas contas.</p>${metaLinha()}</section>
    <div class="doc"><nav aria-label="Capítulos"><span class="rotulo">Capítulos</span>${caps.map((c, i) => `<a href="#nen/metodologia" data-cap="${i + 1}" data-ircap="${i + 1}">${i + 1} · ${c[0]}</a>`).join("")}</nav>
      <article>${caps.map((c, i) => `<section class="cap" id="cap-${i + 1}"><span class="n">${i + 1}</span><div><h2>${c[0]}</h2>${c[1]}</div></section>`).join("")}<div class="fim"></div></article></div>`;
  REPINTA = null;
  area.querySelectorAll("[data-ircap]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); document.getElementById("cap-" + a.dataset.ircap).scrollIntoView({ behavior: "smooth", block: "start" }); }));
}

/* ================= MESA, ALERTAS E REGISTRO ================= */
function miniMesa() {
  const x = X(), cheios = CALC.PER.filter(a => !a.parcial && x.agregar(a.meses)), anos = cheios.length ? cheios : CALC.PER.filter(a => x.agregar(a.meses));
  const lin = (nm, fn, cls = "") => `<tr><th>${nm}</th>${anos.map(a => `<td class="n ${cls}">${fn(a)}</td>`).join("")}</tr>`;
  const ys = anos.map(a => a.parcial ? a.rot.replace(/^(\w+)–(\w+)\/(\d+)$/, "$1–$2") : a.rot);
  const W = 360, H = 46, gw = W / Math.max(anos.length, 1), vals = anos.map(a => x.agregar(a.meses)), mn = Math.min(-1, ...vals.flatMap(g => [g.NE, g.N]));
  const yb = v => 4 + (H - 8) * (v / mn);
  const bar = anos.map((a, i) => { const g = vals[i], cx = i * gw + gw / 2;
    return `<rect x="${cx - 14}" y="4" width="13" height="${Math.max(0.5, yb(g.NE) - 4)}" rx="2" fill="var(--accent)"/><rect x="${cx + 1}" y="4" width="13" height="${Math.max(0.5, yb(g.N) - 4)}" rx="2" fill="var(--serie-2)"/>`; }).join("");
  return `<div class="mini-rol"><table class="mini-t"><thead><tr><th>R$/MWh</th>${ys.map(y => `<th class="n">${esc(y)}</th>`).join("")}</tr></thead><tbody>
    ${lin("SE", a => n(x.agregar(a.meses).se, 0), "fraco")}
    ${lin("NE justo", a => `<strong>${dn(x.agregar(a.meses).NE)}</strong>`)}
    ${lin("N justo", a => dn(x.agregar(a.meses).N))}
    ${lin("NE compra", a => { const c = x.cotarProduto(a.meses, "NE"); return c ? dn(c.compra) : "—"; })}
    ${lin("NE venda", a => { const c = x.cotarProduto(a.meses, "NE"); return c ? dn(c.venda) : "—"; })}</tbody></table></div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Descolamento justo do NE e do N por ano" style="margin-top:6px"><line x1="0" x2="${W}" y1="4" y2="4" stroke="var(--rule)"/>${bar}</svg>
    <div class="legenda"><span><i style="background:var(--accent)"></i>NE</span><span><i style="background:var(--serie-2)"></i>N</span><span>justo por ano (para baixo = mais descolado)</span></div>`;
}
async function blocoMesa(el) {
  await dados();
  const ur = ultimoRealCheio(), x = X(), pp = produtoPrincipal();
  const ap = (pares) => `<dl class="apoio">${pares.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`;
  if (!pp) {
    el.innerHTML = `<p class="resp">Informe a curva do SE</p><p class="det">O descolamento e a cotação saem dela (horizonte do deck: ${horiz()}).</p>
      <div class="mini-in"><label for="m-se">Todos os anos com R$</label><input id="m-se" inputmode="decimal" placeholder="270"><button type="button" class="btn prim" id="m-ok">Aplicar</button></div>
      <p class="det fraco">ou abra a função (tecla 3) para informar por semestre, trimestre ou mês.</p>
      ${ap([[`NE realizado ${ur.ano}`, `${dn(ur.A.d_NE)} (SE ${n(ur.A.SE, 0)})`], ["Deck · modelo", `${rot(meta().deck)} · ${esc(meta().versao)}`]])}`;
    const ok = () => { const v = parseNum(el.querySelector("#m-se").value); if (v == null) return el.querySelector("#m-se").focus(); preencherTodos(v); Hub.atualizarBloco("nen"); };
    el.querySelector("#m-ok").addEventListener("click", ok);
    el.querySelector("#m-se").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); ok(); } });
    return;
  }
  const g = x.agregar(pp.meses), ne = x.cotarProduto(pp.meses, "NE");
  el.innerHTML = `<p class="resp">NE ${esc(pp.rot)} <span class="num">${dn(g.NE)}</span></p>
    <p class="det">N ${dn(g.N)} · comprar até ${dn(ne.compra)}, vender a partir de ${dn(ne.venda)} (${nomePol()}) · SE R$ ${n(g.se, 1)}</p>
    <div class="mini">${miniMesa()}</div>
    ${ap([[`Horas travadas NE ${esc(pp.rot)}`, pct(g.trava)], [`NE realizado ${ur.ano}`, `${dn(ur.A.d_NE)} (SE ${n(ur.A.SE, 0)})`]])}`;
}
function alertasNen() {
  if (!CALC) return [];
  const L = [], x = X();
  if (vazio()) L.push({ nivel: "info", texto: "Curva do SE vazia: o descolamento e a cotação dependem dela. Informe-a na aba Descolamento ou no bloco da Mesa.", aba: "descolamento" });
  [...new Set(x.r.avisos.map(textoAviso))].slice(0, 4).forEach(t => L.push({ nivel: "alto", texto: "Curva do SE · " + t, aba: "descolamento" }));
  if (!mesmosPar()) L.push({ nivel: "alto", texto: "Política personalizada em “Avançado”: só o λ = 1 com a âncora foi testado.", aba: "compra" });
  else if (!EST.ancora) L.push({ nivel: "alto", texto: "Âncora no realizado desligada: no backtest, a venda do NE perdeu em 27% dos períodos.", aba: "compra" });
  L.push({ nivel: "info", quando: dataHoraBr(meta().rodada), texto: `Rodada do Pricing: deck ${rot(meta().deck)}, modelo ${meta().versao}, dados horários até ${dataBr(meta().dados_ate)}.`, aba: "descolamento" });
  return L;
}
const ABAS = [
  { id: "descolamento", nome: "Descolamento", montar: abaDescolamento },
  { id: "compra", nome: "Compra e venda", montar: abaCompraVenda },
  { id: "realizado", nome: "Realizado e fundamentos", montar: abaRealizado },
  { id: "metodologia", nome: "Metodologia", montar: abaMetodologia },
];
Hub.registrar({
  id: "nen", nome: "Pricing", longo: "Pricing Descolamento · NE e N contra o SE",
  pergunta: "Quanto o NE e o N descolam do SE e a que preço comprar e vender?",
  abas: ABAS.map(a => ({ ...a, montar: (area, ctx) => { REPINTA = null; return a.montar(area, ctx); } })),
  bloco: blocoMesa, alertas: alertasNen, metodologia: "metodologia",
  comando(args) {
    const y = args.find(a => /^\d{4}$/.test(a)); if (!y) return false;
    const i = document.querySelector(`#curva-box input[data-ck="A${y}"]`); if (!i) return false;
    i.scrollIntoView({ block: "center" }); i.focus(); return true;
  },
});
dados().catch(() => { });
})(this);
