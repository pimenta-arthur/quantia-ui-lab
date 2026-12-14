/* funcoes/hyd.js · Hidrologia (Hydro Inflow Similarity) · variante 14
 * Dados reais de ../13-classica-hub-app/dados/hydro_inflow_similarity/produto.json: ENA observada em % da MLT, previsão
 * do modelo-v1 (persistência ajustada) com faixa p10–p90 até M+12 e, quando existe, a atualização com o mês em curso
 * (h = 0). Nenhuma conta no navegador, como no app. Abas: ENA · Clima. */
(function () {
"use strict";
const { n, sn, esc, rot, dataBr, dh, somaMes, hojeIso } = Q.u;
let P = null, X = {};
const SUBS = [["SE", "SE/CO"], ["S", "S"], ["NE", "NE"], ["N", "N"]];
const NOME = { SE: "Sudeste/Centro-Oeste", S: "Sul", NE: "Nordeste", N: "Norte", "SE-sul": "SE-sul", "SE-resto": "SE-resto" };
const prev = nome => X.PREV.filter(p => p.nome === nome).sort((a, b) => (a.alvo < b.alvo ? -1 : 1));
const emCurso = nome => prev(nome)[0];
const obs = nome => X.O.meses.map((m, i) => ({ mes: m, v: X.O.pct[nome][i], parcial: X.O.parcial[i] }));
const quando = () => ({ data: X.A ? X.A.ate : X.R.registrada_em, prazo: 7, rotulo: X.A ? `ENA observada até` : "Rodada mensal" });
const frHtml = () => { const q = quando(); return Q.frescor(q.data, q.prazo, q.rotulo).html; };
const origem = () => `<h4>De onde vem</h4><p>Hydro Inflow Similarity do app (<code>dados/hydro_inflow_similarity/produto.json</code>): rodada de ${rot(X.R.emissao)} (${esc(X.R.versao)}, registrada em ${dh(X.R.registrada_em)}), ENA do ONS até ${rot(X.I.ultimo_mes_ena)}${X.A ? `; atualização com ${X.A.dias} dias de ${rot(X.A.mes)} (até ${dataBr(X.A.ate)})` : ""}.</p>
  <h4>Conta</h4><p>Nenhuma no navegador: o modelo-v1 (persistência ajustada, o clima não entra no número) roda no Python; a página só escolhe a atualização com o mês em curso quando ela existe. Faixa = p10–p90.</p>`;

const simDe = (k, mm) => ((P.similares.por_nome || {})[k] || []).find(q => q.alvo === mm);
const mltDe = (k, mm) => P.mlt_sub[k] ? P.mlt_sub[k][+mm.slice(5, 7) - 1] : null;
const obsDe = (k, mm) => { const io = X.O.meses.indexOf(mm); return io >= 0 && X.O.pct[k] && X.O.pct[k][io] != null ? { v: X.O.pct[k][io], parcial: X.O.parcial[io] } : null; };
const rodadaDe = (k, mm) => X.R.previsoes.find(q => q.nome === k && q.alvo === mm);
const TODOS = ["SE", "SE-sul", "SE-resto", "S", "NE", "N"];
const mw = (pc, k, mm) => mltDe(k, mm) != null && pc != null ? n(pc / 100 * mltDe(k, mm), 0) : "—";
function itemMesHyd(k, mm) {
  const p = prev(k).find(q => q.alvo === mm); if (!p) return null;
  const o = obsDe(k, mm), ps = simDe(k, mm), pr = rodadaDe(k, mm), M = mltDe(k, mm), L = prev(k), emc = X.A && p.h === 0;
  const anosSim = ps ? Object.entries(ps.anos).sort((a, b) => b[1] - a[1]) : [];
  return { id: `hyd:mes:${k}:${mm}`, titulo: `ENA ${NOME[k]} · ${rot(mm)}${emc ? ` (${X.A.dias} dias)` : ""}`, rota: "#hyd/ena",
    dica: `${NOME[k]} ${rot(mm)}: ${n(p.media, 1)}% da MLT (${n(p.p10, 0)}–${n(p.p90, 0)})`,
    valor: `<span class="velho-v">${n(p.media, 0)}%</span> <span class="stat-un">da MLT · ${mw(p.media, k, mm)} MWmed</span>`, quando: frHtml(),
    chaves: [{ r: "Modelo-v1 · média", v: `${n(p.media, 1)}%`, d: `${mw(p.media, k, mm)} MWmed`, forte: true }, { r: "p10 · p50 · p90", v: `${n(p.p10, 0)} · ${n(p.p50, 0)} · ${n(p.p90, 0)}` }, { r: "Anomalia", v: `${sn(p.anomalia_gw, 2)}`, d: "GWmed sobre a MLT" },
      { r: "MLT do mês", v: M != null ? n(M, 0) : "—", d: "MWmed" }, ...(o ? [{ r: `Realizado${o.parcial ? " (parcial)" : ""}`, v: `${n(o.v, 1)}%`, d: `${mw(o.v, k, mm)} MWmed` }] : []), ...(ps ? [{ r: "Anos similares · média", v: `${n(ps.media, 1)}%`, d: `${n(ps.minimo, 0)}–${n(ps.maximo, 0)}` }] : [])],
    resumo: `<p>${NOME[k]} em ${rot(mm)}: <b>${n(p.media, 1)}% da MLT</b> (${mw(p.media, k, mm)} MWmed), faixa ${n(p.p10, 0)}–${n(p.p90, 0)}%, ${sn(p.anomalia_gw, 1)} GWmed sobre a MLT.${pr && X.A && pr !== p ? ` A rodada de ${rot(X.R.emissao)} dava ${n(pr.media, 1)}% (${n(pr.p10, 0)}–${n(pr.p90, 0)}).` : ""}</p>${emc ? `<p>Mês em curso: estimado pelos ${X.A.dias} dias observados até ${dataBr(X.A.ate)}, corrigidos pelo padrão do mesmo mês nos anos anteriores.</p>` : ""}`,
    grafico: el => graf(el, k, 140, null),
    secoes: () => [
      ...(anosSim.length ? [{ titulo: "Cada ano similar, sobre o normal de hoje", tabela: { colunas: ["Ano", "% MLT", "MWmed"], casas: 0, linhas: anosSim.map(([a, v]) => [a, { v, c: 0, sub: v === anosSim[0][1] ? "mais úmido" : v === anosSim[anosSim.length - 1][1] ? "mais seco" : "" }, { h: mw(v, k, mm) }]), total: ["Média", ps.media, { h: mw(ps.media, k, mm) }] },
        nota: "A recomposição pelos anos similares é um cenário ao lado, não a previsão: o número é o modelo-v1 (persistência ajustada)." }] : []),
      { titulo: `Todos os subsistemas em ${rot(mm)}`, tabela: { colunas: ["", "Real.", "Modelo", "p10–p90", "Sim."], casas: 0,
          linhas: TODOS.map(z => { const q = prev(z).find(x => x.alvo === mm), oz = obsDe(z, mm), sz = simDe(z, mm); return q ? [{ h: `${z === k ? "<b>" : ""}${z === "SE" ? "SE/CO" : z}${z === k ? "</b>" : ""}` }, oz ? { v: oz.v, c: 0, sub: oz.parcial ? "parcial" : "" } : null, q.media, { h: `${n(q.p10, 0)}–${n(q.p90, 0)}` }, sz ? sz.media : null] : null; }).filter(Boolean) }, nota: "% da MLT." },
      { titulo: `${NOME[k]} · mês a mês`, tabela: { colunas: ["Mês", "MLT", "Real.", "Modelo", "p10–p90", "Sim."], casas: 0,
          linhas: L.map(q => { const oz = obsDe(k, q.alvo), sz = simDe(k, q.alvo); return [{ h: rot(q.alvo), cls: q.alvo === mm ? "forte" : "" }, mltDe(k, q.alvo), oz ? { v: oz.v, c: 0, sub: oz.parcial ? "parcial" : "" } : null, q.media, { h: `${n(q.p10, 0)}–${n(q.p90, 0)}` }, sz ? sz.media : null]; }), classe: l => l[0].cls ? "destaque" : "" },
        nota: "% da MLT; MLT em MWmed. Sim. = média dos anos similares (recomposição)." },
    ],
    origem: () => origem() + `<h4>Conta deste número</h4><ol class="passos"><li>Modelo-v1: persistência ajustada da ENA de cada subsistema (o clima não entra no número), rodada no Python; aqui só se escolhe a atualização com o mês em curso quando existe.</li><li>MWmed = % da MLT × MLT do mês (${M != null ? n(M, 0) : "—"} MWmed).</li><li>Anomalia = (média − 100%) × MLT ÷ 1.000 = ${sn(p.anomalia_gw, 2)} GWmed.</li><li>Faixa = percentis 10 e 90 da distribuição do modelo.</li></ol>` };
}
function itemSub(k) {
  const a = emCurso(k), b = prev(k)[1], base = itemMesHyd(k, a.alvo);
  return { ...base, id: `hyd:sub:${k}`,
    resumo: base.resumo + (b ? `<p>${rot(b.alvo)}: ${n(b.media, 0)}% (${n(b.p10, 0)}–${n(b.p90, 0)}).</p>` : "") };
}
function graf(el, k, h, eixo) {
  const O = obs(k).slice(-12), L = prev(k), xs = [...new Set([...O.map(o => o.mes), ...L.map(p => p.alvo)])].sort();
  const vo = m => { const o = O.find(x => x.mes === m); return o ? o.v : null; }, vp = (m, c) => { const p = L.find(x => x.alvo === m); return p ? p[c] : null; };
  return Q.grafico(el, { xs, rotX: rot, h, eixo, titulo: `ENA ${NOME[k]}`, legTitulo: NOME[k],
    series: [{ nome: "p10–p90", cor: "var(--s1)", tipo: "faixa", lo: xs.map(m => vp(m, "p10")), hi: xs.map(m => vp(m, "p90")) },
      { nome: "Observada", cor: "var(--ink)", v: xs.map(vo), pontos: i => { const o = O.find(x => x.mes === xs[i]); return o && o.parcial; } },
      { nome: "Modelo-v1", cor: "var(--s1)", v: xs.map(m => vp(m, "media")), tracejado: true }],
    refs: [{ v: 100, nome: "100% MLT" }], casas: 0, fmtY: v => n(v, 0), clique: eixo ? m => { const it = itemMesHyd(k, m); if (it) { Q.item(it); Q.abrirPainel(it.id); } } : null });
}
function abaEna(el) {
  const wid = "hyd:ena", gp = "azul";
  const desenhar = () => {
    const sel = Q.selecao(wid, { sub: "SE" }, gp), sub = SUBS.some(s => s[0] === sel.sub) ? sel.sub : "SE";
    const meses = prev(sub).map(p => p.alvo);
    el.innerHTML = `<div class="resposta">${SUBS.map(([k, nome]) => { const a = emCurso(k), b = prev(k)[1];
        return `<div class="resp-it${k === sub ? " principal" : ""}" ${Q.item(itemSub(k))}><span class="resp-rot">${NOME[k]} · ${rot(a.alvo)}${X.A && a.h === 0 ? ` (${X.A.dias} dias)` : ""}</span><span class="resp-val velho-v">${n(a.media, 0)}% <span class="stat-un">da MLT</span></span>
          <span class="resp-sub">${b ? `${rot(b.alvo)}: ${n(b.media, 0)}% (${n(b.p10, 0)}–${n(b.p90, 0)})` : ""}</span>${k === sub ? frHtml() : ""}</div>`; }).join("")}</div>
      <div class="cartao"><div class="cartao-cab"><h2>${Q.botaoGrupo(wid, gp)}ENA por subsistema · observada e modelo-v1</h2><div class="ctl">${Q.seletor(wid, "sub", SUBS, sub, "Destaque")}<span class="fraco">% da MLT · mira compartilhada nos quatro</span></div></div>
        <div class="grade-hyd">${SUBS.map(([k]) => `<div class="hyd-g${k === sub ? " em-destaque" : ""}" id="g-hyd-${k}"></div>`).join("")}</div>
        <p class="cartao-nota">Ponto cheio no mês parcial. A previsão parte da atualização com o mês em curso${X.A ? ` (${X.A.dias} dias de ${rot(X.A.mes)})` : ""}.</p></div>
      <div class="cartao"><div class="cartao-cab"><h2>Mês a mês · ${NOME[sub]}</h2><span class="fraco">% da MLT; clique para o detalhe</span></div>
        <div class="tab-rola livre"><table class="tab"><thead><tr><th>Subsistema</th>${meses.map(m => `<th class="num">${rot(m)}</th>`).join("")}</tr></thead>
        <tbody>${SUBS.map(([k, nome]) => `<tr${k === sub ? ' class="lin-sel"' : ""}><th scope="row" ${Q.item(itemSub(k))}>${nome}</th>${meses.map(m => { const p = prev(k).find(x => x.alvo === m); return p ? `<td class="num" ${Q.item(itemMesHyd(k, m))}>${n(p.media, 0)}<small>${n(p.p10, 0)}–${n(p.p90, 0)}</small></td>` : `<td class="num">—</td>`; }).join("")}</tr>`).join("")}</tbody></table></div></div>`;
    SUBS.forEach(([k]) => graf(el.querySelector(`#g-hyd-${k}`), k, k === sub ? 200 : 170, "hyd-meses"));
  };
  desenhar();
  Q.ouvirVinculo(wid, el, desenhar, gp);
}
function abaClima(el) {
  const E = P.enso, ms = E.meses.slice(-36), i0 = E.meses.length - ms.length;
  el.innerHTML = `<div class="resposta">
      <div class="resp-it principal" ${Q.item({ id: "hyd:nino", titulo: "Niño 3.4 relativo", valor: n(E.mensal[E.mensal.length - 1], 2), resumo: `<p>Último mês (${rot(E.meses[E.meses.length - 1])}): ${n(E.mensal[E.mensal.length - 1], 2)}; média de 3 meses da rodada: ${n(X.I.nino34_rel_3m, 2)} (${esc(X.I.regime_enso)}). A camada de El Niño forte ativa com a média de 3 meses ≥ 1,50.</p>`, dados: () => ({ colunas: ["Mês", "Mensal", "3 meses"], linhas: ms.map((m, i) => [rot(m), E.mensal[i0 + i], E.tres_meses ? E.tres_meses[i0 + i] : null]).reverse(), casas: 2 }), origem: origem() })}>
        <span class="resp-rot">Niño 3.4 relativo · ${rot(E.meses[E.meses.length - 1])}</span><span class="resp-val velho-v">${n(E.mensal[E.mensal.length - 1], 2)}</span><span class="resp-sub">média de 3 meses ${n(X.I.nino34_rel_3m, 2)} · ${esc(X.I.regime_enso)}</span>${Q.frescor(somaMes(E.meses[E.meses.length - 1], 1) + "-05", 35, "Índice mensal").html}</div>
      <div class="resp-it"><span class="resp-rot">Camada de El Niño forte</span><span class="resp-val">${P.rodada.vies_el_nino_forte.ativa ? "ativa" : "inativa"}</span><span class="resp-sub">liga com a média de 3 meses ≥ 1,50</span></div></div>
    <div class="cartao"><div class="cartao-cab"><h2>Niño 3.4 relativo · últimos 36 meses</h2><span class="fraco">limiares ±1,5 (forte)</span></div><div id="g-nino"></div></div>`;
  Q.grafico(el.querySelector("#g-nino"), { xs: ms, rotX: rot, h: 220, series: [{ nome: "Mensal", cor: "var(--s1)", v: ms.map((_, i) => E.mensal[i0 + i]) }, ...(E.tres_meses ? [{ nome: "3 meses", cor: "var(--ink)", v: ms.map((_, i) => E.tres_meses[i0 + i]) }] : [])], refs: [{ v: 1.5, nome: "+1,5" }, { v: -1.5, nome: "−1,5" }], casas: 2, fmtY: v => n(v, 1) });
}
/* ---------------- widget da Mesa: ENA % MLT por subsistema × mês (faixa de calor: abaixo × acima da MLT) ---------------- */
function widgetHyd(corpo, ctx) {
  const sel = Q.selecao(ctx.wid, { sub: "SE" }, ctx.gp), sub = SUBS.some(s => s[0] === sel.sub) ? sel.sub : "SE", meses = prev("SE").map(p => p.alvo).slice(0, { P: 5, M: 7, G: 10, GG: 13 }[ctx.tam] || 5);
  corpo.innerHTML = `<div class="wg-rola"><table class="tab whyd"><thead><tr><th>% MLT</th>${meses.map(m => `<th class="num">${rot(m).slice(0, 3)}<small>${m.slice(2, 4)}</small></th>`).join("")}</tr></thead>
    <tbody>${SUBS.map(([k, nm]) => `<tr class="${k === sub ? "lin-sel" : ""}"><th scope="row"><button type="button" class="wmk-sub" data-wsub="${k}" aria-pressed="${k === sub}" data-dica="${NOME[k]} (propaga para o grupo)">${nm}</button></th>${meses.map(m => { const p = prev(k).find(x => x.alvo === m); if (!p) return `<td class="num">—</td>`;
      const dv = Math.max(-1, Math.min(1, (p.media - 100) / 50));
      return `<td class="num hc${X.A && p.h === 0 ? " parcial" : ""}" style="--hv:${Math.abs(dv).toFixed(2)};--hc:${dv < 0 ? "var(--hy-seco)" : "var(--hy-umido)"}" ${Q.item(itemMesHyd(k, m))}>${n(p.media, 0)}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>
    <div class="hy-leg"><span><i style="background:var(--hy-seco)"></i>abaixo da MLT</span><span><i style="background:var(--hy-umido)"></i>acima</span><span>modelo-v1 · clique abre o mês</span></div>`;
  corpo.querySelectorAll("[data-wsub]").forEach(b => b.onclick = () => Q.selecionar(ctx.wid, { sub: b.dataset.wsub }, ctx.gp));
  const a = emCurso(sub);
  ctx.pe({ quando: quando(), estado: a.media < 60 ? "alerta" : a.media < 80 ? "atencao" : "ok", estadoTxt: "Faixa: abaixo de 80% da MLT = atenção; abaixo de 60% = alerta",
    nota: `${sub === "SE" ? "SE/CO" : sub} ${rot(a.alvo)} ${n(a.media, 0)}%` });
}
const widgets = [{ id: "ena", nome: "Hidrologia · ENA", tam: "P", ordem: 50, grupo: "azul", rota: "#hyd/ena", montar: widgetHyd }];
function alertas() {
  const L = [], q = quando(), n34 = P.enso.mensal[P.enso.mensal.length - 1], v = P.rodada.vies_el_nino_forte;
  const dd = Q.u.diasEntre(q.data.slice(0, 10), hojeIso());
  if (dd > 35) L.push({ id: `hyd:velha:${q.data}`, estado: "semdados", titulo: `ENA sem atualização há ${dd} dias`, desde: q.data, prazo: 7, valor: Q.ausente("sem dado"), regra: "Sem dados: atualização com mais de 35 dias",
    texto: `A última atualização usa a ENA até ${dataBr(q.data.slice(0, 10))}; a rodada mensal é de ${rot(X.R.emissao)}. Os percentuais estão parados nessa data.`, rota: "#hyd/ena" });
  if (!v.ativa && n34 >= 1.5) L.push({ id: `hyd:nino:${P.enso.meses[P.enso.meses.length - 1]}`, estado: "pendente", titulo: `Niño 3.4 de ${rot(P.enso.meses[P.enso.meses.length - 1])} em ${n(n34, 2)}, acima de 1,50`, desde: X.R.registrada_em, prazo: 35, valor: n(n34, 2),
    regra: "Média de 3 meses ≥ 1,50 ativa a camada de El Niño forte", texto: `O mês passou do limiar, mas a média de 3 meses da rodada (${n(X.I.nino34_rel_3m, 2)}) ainda não: a camada de El Niño forte continua inativa.`, rota: "#hyd/clima",
    serie: { xs: P.enso.meses.slice(-12), rotX: rot, series: [{ nome: "Niño 3.4 mensal", cor: "var(--s1)", v: P.enso.mensal.slice(-12), pontos: true }], refs: [{ v: 1.5, nome: "1,5" }], casas: 2 } });
  SUBS.forEach(([k, nome]) => { const a = emCurso(k);
    if (a.media < 60) L.push({ id: `hyd:baixa:${k}:${a.alvo}`, estado: "disparado", sub: k, titulo: `${NOME[k]} em ${n(a.media, 0)}% da MLT em ${rot(a.alvo)}`, desde: q.data, prazo: 7, valor: `${n(a.media, 1)}% <span class="stat-un">da MLT</span>`,
      regra: "ENA do mês em curso < 60% da MLT", texto: `Faixa ${n(a.p10, 0)}–${n(a.p90, 0)}%${X.A && a.h === 0 ? `, com ${X.A.dias} dias observados` : ""}; ${sn(a.anomalia_gw, 1)} GWmed contra a MLT.`, rota: "#hyd/ena",
      serie: { xs: obs(k).slice(-12).map(o => o.mes), rotX: rot, series: [{ nome: "ENA observada (% MLT)", cor: "var(--ink)", v: obs(k).slice(-12).map(o => o.v), pontos: true }], refs: [{ v: 60, nome: "60%" }, { v: 100, nome: "MLT" }], casas: 0 } }); });
  return L;
}
Q.registrar({
  id: "hyd", codigo: "hyd", tecla: 4, nome: "Hidrologia", icone: "hyd", sinonimos: ["ena", "chuva", "mlt", "afluencia", "el nino", "clima"],
  pergunta: "Quanta água vai chegar nos próximos meses?",
  carregar: () => Q.json("hydro_inflow_similarity/produto.json").then(d => { P = d; X = { R: d.rodada, A: d.atualizacao, O: d.observado, I: d.rodada.insumos }; X.PREV = X.A ? X.A.previsoes : X.R.previsoes; }),
  frescor: () => `<span class="fr-lbl">ENA até</span>${frHtml()}`,
  abas: [{ id: "ena", nome: "ENA", montar: abaEna, chaves: ["subsistema", "mlt"] }, { id: "clima", nome: "Clima", montar: abaClima, chaves: ["nino", "enso"] }],
  widgets, alertas,
  comandos: () => SUBS.map(([k, nome]) => ({ titulo: `Hidrologia · ENA ${NOME[k]}`, sub: "observada e modelo-v1, M+0 a M+12", chaves: ["ena", k, nome, NOME[k]], acao: () => { Q.selecionar("hyd:ena", { sub: k }, "azul"); Q.ir("#hyd/ena"); } })),
});
})();
