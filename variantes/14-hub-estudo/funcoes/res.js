/* funcoes/res.js · Research (cenários de PLD) · variante 14 · DADOS FICTÍCIOS
 * Não existe no app: o gerador de exemplo é o da variante 13 (semente fixa 20261114, versões semanais, esperado,
 * superior, inferior e sensibilidades por submercado, dez/26 a mai/27). Não se mistura com os dados reais.
 * Abas: Cenários · Versões. */
(function () {
"use strict";
const { n, sn, esc, rot, dataBr, dh } = Q.u;
const MESES = ["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05"];
const SUBS = [["SE", "SE/CO"], ["S", "S"], ["NE", "NE"], ["N", "N"]];
const SUBN = Object.fromEntries(SUBS);
const PISO = 57.31;
const r2 = v => Math.round(v * 100) / 100;
function gerar() {
  let s = 20261114;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const val = x => x <= PISO ? PISO : r2(x + (rnd() - 0.5) * 0.8);
  const dS = [4, 2, -1, -3, 1, 6], dNE = [-18, -42, -55, -58, -35, -8], dN = [-10, -35, -50, -60, -40, -5];
  const BASE = [
    { id: "v20261024", data: "2026-10-24T17:40", nota: "Primeira versão do horizonte dez/26–mai/27.", se: [172, 150, 128, 118, 140, 196], kd: 0.92, carga: false },
    { id: "v20261031", data: "2026-10-31T18:05", nota: "Inclui a sensibilidade Carga +3%, com a carga do PMO de novembro.", se: [178, 152, 127, 117, 142, 199], kd: 0.95, carga: true },
    { id: "v20261107", data: "2026-11-07T17:20", nota: "ENA de novembro abaixo do previsto no SE/CO; descolamento do NE e do N revisto.", se: [181, 155, 130, 120, 146, 203], kd: 1, carga: true },
    { id: "v20261114", data: "2026-11-14T16:45", nota: "Chuva da 1ª quinzena de novembro abaixo do previsto: esperado do SE/CO sobe em dez/26 e jan/27.", se: [186, 158, 132, 121, 148, 205], kd: 1, carga: true },
  ];
  const CEN = [
    { id: "esp", tipo: "esp", nome: "Esperado", f: [1, 1, 1, 1, 1, 1], k: 1 },
    { id: "sup", tipo: "sup", nome: "Superior", f: [1.22, 1.26, 1.3, 1.32, 1.3, 1.28], k: 0.55 },
    { id: "inf", tipo: "inf", nome: "Inferior", f: [0.84, 0.8, 0.76, 0.74, 0.77, 0.8], k: 1.35 },
    { id: "sen-seca", tipo: "sen", nome: "Seca no SE −10% ENA", f: [1.06, 1.1, 1.13, 1.15, 1.14, 1.12], k: 0.8 },
    { id: "sen-carga", tipo: "sen", nome: "Carga +3%", f: [1.04, 1.05, 1.05, 1.06, 1.05, 1.05], k: 0.95 },
  ];
  return BASE.map(b => ({ id: b.id, data: b.data, nota: b.nota,
    cen: CEN.filter(c => b.carga || c.id !== "sen-carga").map(c => { const se = b.se.map((x, i) => x * c.f[i]);
      return { id: c.id, tipo: c.tipo, nome: c.nome, v: { SE: se.map(val), S: se.map((x, i) => val(x + dS[i] * c.f[i])), NE: se.map((x, i) => val(x + dNE[i] * c.k * b.kd)), N: se.map((x, i) => val(x + dN[i] * c.k * b.kd)) } }; }) }));
}
const VERS = gerar(), VIG = VERS[VERS.length - 1], ANT = VERS[VERS.length - 2];
const cen = (v, id) => v.cen.find(c => c.id === id);
const quando = () => ({ data: VIG.data, prazo: 7, rotulo: "Versão vigente do research" });
const frHtml = () => Q.frescor(VIG.data, 7, "Versão vigente do research").html;
const ORIG = `<h4>De onde vem</h4><p><b>Dados fictícios.</b> O Research não existe no app: cenários gerados com semente fixa (o mesmo gerador da variante 13). No app, o research enviaria uma versão por semana, com autor e histórico.</p>`;
const COR = { esp: "var(--s1)", sup: "var(--faixa)", inf: "var(--faixa)", "sen-seca": "var(--s3)", "sen-carga": "var(--s4)" };
const PREM = { esp: "ENA na média do ECMWF de 01/11 (cerca de 85% da MLT no SE/CO em dez/26); carga do PMO de novembro; deck NEWAVE out/26.", sup: "Chuva abaixo da média no SE/CO até fevereiro (ENA perto de 65% da MLT); térmicas acima do PMO.",
  inf: "Período úmido forte (ENA perto de 110% da MLT no SE/CO e no NE); NE e N no piso de fev a mar/27.", "sen-seca": "Esperado com ENA do SE/CO 10% menor em todos os meses.", "sen-carga": "Esperado com carga do SIN 3% acima do PMO de novembro." };
function itemEsp(sub, i, cid = "esp") {
  const c0 = cen(VIG, cid), e = cen(VIG, "esp"), a = cen(ANT, "esp"), v = c0.v[sub][i], ca = cen(ANT, cid), d = ca ? v - ca.v[sub][i] : null;
  return { id: `res:${cid}:${sub}:${MESES[i]}`, titulo: `${c0.nome} ${SUBN[sub]} · ${rot(MESES[i])}`, rota: "#res/cenarios",
    dica: `${SUBN[sub]} ${rot(MESES[i])}: ${c0.nome.toLowerCase()} R$ ${n(v, 2)}${d != null ? ` (${sn(d, 1)} sobre ${dataBr(ANT.data.slice(0, 10))})` : ""}`,
    valor: `<span class="velho-v">R$ ${n(v, 2)}</span> <span class="stat-un">${esc(c0.nome.toLowerCase())}</span>`, quando: frHtml(),
    chaves: [{ r: "Esperado", v: n(e.v[sub][i], 2), forte: cid === "esp" }, { r: "Superior", v: n(cen(VIG, "sup").v[sub][i], 2), d: sn(cen(VIG, "sup").v[sub][i] - e.v[sub][i], 1) }, { r: "Inferior", v: n(cen(VIG, "inf").v[sub][i], 2), d: sn(cen(VIG, "inf").v[sub][i] - e.v[sub][i], 1) },
      { r: "Δ versão anterior", v: d != null ? `${Q.u.seta(d)} ${sn(d, 2)}` : "—", d: dataBr(ANT.data.slice(0, 10)) }, { r: "Piso", v: n(PISO, 2) }],
    resumo: `<p>Versão de ${dh(VIG.data)}: ${esc(c0.nome.toLowerCase())} de ${SUBN[sub]} em ${rot(MESES[i])} a R$ ${n(v, 2)}; faixa do research de ${n(cen(VIG, "inf").v[sub][i], 2)} a ${n(cen(VIG, "sup").v[sub][i], 2)}. ${esc(VIG.nota)} Exemplo fictício.</p>`,
    grafico: el => Q.grafico(el, { xs: VERS.map(x => x.id), rotX: id => dataBr(VERS.find(x => x.id === id).data.slice(0, 10)).slice(0, 5), h: 120, legTitulo: "Esperado por versão", series: [{ nome: "Esperado", cor: "var(--s1)", v: VERS.map(x => cen(x, "esp").v[sub][i]), pontos: true }], casas: 2 }),
    secoes: () => [
      { titulo: `${SUBN[sub]} · ${rot(MESES[i])} · R$/MWh`, tabela: { colunas: ["Cenário", "PLD", "Δ ant.", "− esp."], casas: 2,
          linhas: VIG.cen.map(c => { const an = cen(ANT, c.id), dd = an ? c.v[sub][i] - an.v[sub][i] : null; return [{ h: c.id === cid ? `<b>${esc(c.nome)}</b>` : esc(c.nome) }, c.v[sub][i], { h: dd == null ? "novo" : Math.abs(dd) < 0.005 ? "=" : `${Q.u.seta(dd)}${n(Math.abs(dd), 2)}` }, c.id === "esp" ? null : { h: sn(c.v[sub][i] - e.v[sub][i], 2) }]; }) } },
      { titulo: `Esperado nos quatro submercados · ${rot(MESES[i])}`, tabela: { colunas: ["Sub.", "Esp.", "Δ ant.", "− SE/CO"], casas: 2,
          linhas: SUBS.map(([z, nm]) => { const dd = e.v[z][i] - a.v[z][i]; return [{ h: z === sub ? `<b>${nm}</b>` : nm }, e.v[z][i], { h: `${Q.u.seta(dd)}${n(Math.abs(dd), 2)}` }, z === "SE" ? null : { h: sn(e.v[z][i] - e.v.SE[i], 2) }]; }) } },
      { titulo: "Premissas", html: `<dl class="det-dl">${VIG.cen.map(c => `<dt>${esc(c.nome)}</dt><dd style="text-align:left">${esc(PREM[c.id] || "")}</dd>`).join("")}</dl>` },
    ],
    dados: () => ({ titulo: "Todos os meses", colunas: ["Cenário", ...MESES.map(rot)], linhas: VIG.cen.map(c => [c.nome, ...c.v[sub]]), casas: 2 }), origem: ORIG };
}
function abaCenarios(el) {
  const wid = "res:sub", gp = "azul";
  const desenhar = () => {
    const sel = Q.selecao(wid, { sub: "SE" }, gp), sub = SUBN[sel.sub] ? sel.sub : "SE", e = cen(VIG, "esp"), a = cen(ANT, "esp");
    el.innerHTML = `<div class="resposta">${MESES.slice(0, 4).map((m, i) => { const d = e.v[sub][i] - a.v[sub][i];
        return `<div class="resp-it${i === 0 ? " principal" : ""}" ${Q.item(itemEsp(sub, i))}><span class="resp-rot">Esperado ${SUBN[sub]} · ${rot(m)}</span><span class="resp-val velho-v">R$ ${n(e.v[sub][i], 0)}</span>
          <span class="resp-sub d-neutro">${Q.u.seta(d, 0.5)} ${sn(d, 1)} sobre ${dataBr(ANT.data.slice(0, 10))} · faixa ${n(cen(VIG, "inf").v[sub][i], 0)}–${n(cen(VIG, "sup").v[sub][i], 0)}</span>${i === 0 ? frHtml() : ""}</div>`; }).join("")}</div>
      <div class="cartao"><div class="cartao-cab"><h2>${Q.botaoGrupo(wid, gp)}Cenários de PLD · ${SUBN[sub]}</h2><div class="ctl">${Q.seletor(wid, "sub", SUBS, sub, "Submercado")}<span class="selo-fict mini">exemplo</span></div></div><div id="g-res"></div></div>
      <div class="cartao"><div class="cartao-cab"><h2>Tabela dos cenários · ${SUBN[sub]}</h2><span class="fraco">R$/MWh · versão de ${dh(VIG.data)}</span></div>
        <div class="tab-rola livre"><table class="tab"><thead><tr><th>Cenário</th>${MESES.map(m => `<th class="num">${rot(m)}</th>`).join("")}</tr></thead>
        <tbody>${VIG.cen.map(c => `<tr><th scope="row"><i class="sw" style="background:${COR[c.id]}"></i>${esc(c.nome)}</th>${c.v[sub].map((v, i) => `<td class="num${c.id === "esp" ? " forte" : ""}" ${Q.item(itemEsp(sub, i, c.id))}>${n(v, 2)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>`;
    Q.grafico(el.querySelector("#g-res"), { xs: MESES, rotX: rot, h: 220, titulo: "Cenários", series: [
      { nome: "Inferior–superior", cor: "var(--faixa)", tipo: "faixa", lo: cen(VIG, "inf").v[sub], hi: cen(VIG, "sup").v[sub] },
      ...VIG.cen.filter(c => c.tipo === "sen").map(c => ({ nome: c.nome, cor: COR[c.id], v: c.v[sub], tracejado: true })),
      { nome: `Esperado anterior (${dataBr(ANT.data.slice(0, 10))})`, cor: "var(--ink-4)", v: a.v[sub] },
      { nome: "Esperado", cor: "var(--s1)", v: e.v[sub], pontos: true }], refs: [{ v: PISO, nome: "piso" }], casas: 0, fmtY: v => n(v, 0) });
  };
  desenhar();
  Q.ouvirVinculo(wid, el, desenhar, gp);
}
function itemVer(v) {
  const iv = VERS.indexOf(v), ant = iv > 0 ? VERS[iv - 1] : null, e = cen(v, "esp"), ea = ant ? cen(ant, "esp") : null;
  return { id: `res:ver:${v.id}`, titulo: `Versão de ${dh(v.data)}`, rota: "#res/versoes", valor: `R$ ${n(e.v.SE[0], 2)} <span class="stat-un">esperado SE/CO ${rot(MESES[0])}</span>`, quando: Q.frescor(v.data, 7, "Versão").html,
    chaves: [{ r: "Data", v: dh(v.data) }, { r: "Autor", v: "Research" }, { r: "Anterior", v: ant ? dataBr(ant.data.slice(0, 10)) : "—" }, { r: "Cenários", v: String(v.cen.length) }],
    resumo: `<p>${esc(v.nota)}${ant && v.cen.length > ant.cen.length ? ` Novo: ${v.cen.filter(c => !cen(ant, c.id)).map(c => esc(c.nome)).join(", ")}.` : ""} Exemplo fictício.</p>`,
    secoes: () => [{ titulo: "Esperado · R$/MWh (Δ contra a anterior)", tabela: { colunas: ["Mês", ...SUBS.map(z => z[1])], casas: 0,
      linhas: MESES.map((m, i) => [rot(m), ...SUBS.map(([z]) => { const dd = ea ? e.v[z][i] - ea.v[z][i] : null; return { v: e.v[z][i], c: 0, sub: dd == null ? "" : `${Q.u.seta(dd, 0.5)} ${sn(dd, 0)}` }; })]) } },
      { titulo: "Cenários e premissas", html: `<dl class="det-dl">${v.cen.map(c => `<dt>${esc(c.nome)}</dt><dd style="text-align:left">${esc(PREM[c.id] || "")}</dd>`).join("")}</dl>` }],
    dados: () => ({ titulo: "SE/CO por cenário", colunas: ["Cenário", ...MESES.map(rot)], linhas: v.cen.map(c => [c.nome, ...c.v.SE]), casas: 2 }), origem: ORIG };
}
function abaVersoes(el) {
  el.innerHTML = `<div class="cartao"><div class="cartao-cab"><h2>Versões enviadas</h2><span class="selo-fict mini">exemplo</span></div>
    <div class="tab-rola livre"><table class="tab"><thead><tr><th>Data</th><th>Nota</th><th class="num">Esperado SE/CO dez/26</th><th class="num">Cenários</th></tr></thead>
    <tbody>${VERS.slice().reverse().map(v => `<tr ${Q.item(itemVer(v))}>
      <td>${dh(v.data)}${v === VIG ? ` <span class="fraco">vigente</span>` : ""}</td><td class="quebra">${esc(v.nota)}</td><td class="num">${n(cen(v, "esp").v.SE[0], 2)}</td><td class="num">${v.cen.length}</td></tr>`).join("")}</tbody></table></div></div>`;
}
const blocos = [
  { id: "esp", titulo: "Research · esperado", subs: SUBS, grupo: "azul", padrao: { sub: "SE" }, rota: "#res/cenarios", calc(sel) {
    const sub = SUBN[sel.sub] ? sel.sub : "SE", e = cen(VIG, "esp"), a = cen(ANT, "esp"), d = e.v[sub][0] - a.v[sub][0];
    return { titulo: `Research · ${SUBN[sub]} ${rot(MESES[0])}`, sub, valor: `R$ ${n(e.v[sub][0], 0)}`, quando: quando(), item: itemEsp(sub, 0),
      delta: { v: d, txt: `${n(Math.abs(d), 1)} sobre a versão de ${dataBr(ANT.data.slice(0, 10))}`, bom: null }, serie: e.v[sub] };
  } },
];
Q.registrar({
  id: "res", codigo: "res", tecla: 6, nome: "Research", icone: "res", ficticio: true, sinonimos: ["cenarios", "research", "pld"],
  pergunta: "O que o research espera para o PLD nos próximos meses?",
  frescor: () => `<span class="fr-lbl">Versão vigente</span>${frHtml()}`,
  abas: [{ id: "cenarios", nome: "Cenários", montar: abaCenarios, chaves: ["esperado", "superior", "inferior"] }, { id: "versoes", nome: "Versões", montar: abaVersoes, chaves: ["historico"] }],
  blocos, alertas: () => [],
  comandos: () => SUBS.map(([s, nome]) => ({ titulo: `Research · ${nome}`, sub: "cenários de PLD do submercado", chaves: [s, nome, "cenarios"], acao: () => { Q.selecionar("res:sub", { sub: s }, "azul"); Q.ir("#res/cenarios"); } })),
});
})();
