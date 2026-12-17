/* hub.js · casca da variante 14 · Hub estudo
 *
 * Construída do zero a partir do estudo "Referências de terminal para o hub". Cada parte diz de qual referência veio:
 *   1. utilidades e números pt-BR            6. vínculo por cor (Koyfin) e mira compartilhada (Grafana)
 *   2. dados (fetch da variante 13)          7. gráficos em SVG (linha, faixa, degrau, barras, pilha)
 *   3. frescor do dado (Trayport)            8. rotas, navegação e telas de função
 *   4. itens e detalhe em camadas (Linear)   9. Mesa de widgets (Koyfin + Grafana) · 10. caixa de alertas (Linear + Grafana)
 *   5. dica, prévia, inspetor, página        11. paleta e ajuda · 12. teclado seguro · 13. modo parede · 14. início
 *
 * API para as funções (funcoes/<id>.js):
 *   Q.registrar({ id, codigo, nome, tecla, pergunta, icone, carregar(), abas:[{id, nome, montar(el, ctx)}],
 *                 widgets:[{id, nome, tam:"P"|"M"|"G"|"GG", ordem, grupo?, rota?, montar(corpo, ctx)}], alertas() → [...], comandos() → [...] })
 *   ctx do widget = { wid, gp, tam, el, acoes(html) → ações curtas do cabeçalho, pe({quando:{data, prazo, rotulo}, estado, estadoTxt, nota})
 *                     → rodapé com o frescor e o estado, remontar() }; grupo definido = botão de vínculo por cor no cabeçalho
 *   Q.item(def) → atributos de um elemento com detalhe em camadas; def = { id, titulo, dica, valor, resumo, quando,
 *                 dados() → {colunas, linhas}, origem, grafico(el)?, rota? }
 */
(function () {
"use strict";
const Q = window.Q = {};

/* =====================================================================================================================
   1. UTILIDADES · números pt-BR com "−" (U+2212), datas curtas, HTML
   ===================================================================================================================== */
const MENOS = "−";
const MESC = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MESL = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const FMT = {};
const fmt = c => FMT[c] || (FMT[c] = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c }));
const ok = v => v != null && typeof v === "number" && isFinite(v);
const n = (v, c = 1) => ok(v) ? fmt(c).format(Math.abs(v) < 0.5 * Math.pow(10, -c) ? 0 : v).replace("-", MENOS) : "—";
const sn = (v, c = 1) => ok(v) ? (v > 0.5 * Math.pow(10, -c) ? "+" : "") + n(v, c) : "—";
const pct = (v, c = 0) => ok(v) ? n(v * 100, c) + "%" : "—";
const rs = (v, c = 2) => ok(v) ? "R$ " + n(v, c) : "—";
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rot = p => p ? `${MESC[+p.slice(5, 7) - 1]}/${p.slice(2, 4)}` : "—";
const rotLongo = p => p ? `${MESL[+p.slice(5, 7) - 1]} de ${p.slice(0, 4)}` : "—";
const dataBr = s => s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(2, 4)}` : "—";
const ddmm = s => s ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : "—";
const hm = s => s && s.length > 12 ? s.slice(11, 16) : "";
const dh = s => s ? `${dataBr(s)}${hm(s) ? " " + hm(s) : ""}` : "—";
const seta = (v, eps = 1e-9) => !ok(v) ? "" : v > eps ? "▲" : v < -eps ? "▼" : "=";
const semAcento = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const parseNum = s => { if (s == null) return null; const t = String(s).trim().replace(/\s/g, "").replace(/R\$/i, "").replace(MENOS, "-"); if (!t) return null;
  const v = Number(/,/.test(t) ? t.replace(/\./g, "").replace(",", ".") : t); return isFinite(v) ? v : null; };
const p2 = v => String(v).padStart(2, "0");
const isoDia = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const isoHora = d => `${isoDia(d)}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
const somaMes = (p, k) => { const y = +p.slice(0, 4), m = +p.slice(5, 7) - 1 + k; return `${y + Math.floor(m / 12)}-${p2(((m % 12) + 12) % 12 + 1)}`; };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const PARAM = new URLSearchParams(location.search);
// "hoje" do protótipo: o relógio do navegador (ou ?hoje=AAAA-MM-DD para testar o frescor)
const HOJE = (() => { const p = PARAM.get("hoje"); if (p && /^\d{4}-\d{2}-\d{2}$/.test(p)) { const d = new Date(); const [y, m, dd] = p.split("-").map(Number); d.setFullYear(y, m - 1, dd); return d; } return new Date(); })();
const hojeIso = () => isoDia(HOJE);
const diasEntre = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
const ls = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } },
  json(k, d = null) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  setJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
};
function eixo(a, b, nt = 5) {
  if (!ok(a) || !ok(b)) return { a: 0, b: 1, t: [0, 1] };
  if (a === b) { a -= 1; b += 1; }
  const passo0 = (b - a) / nt, mag = Math.pow(10, Math.floor(Math.log10(passo0))), r = passo0 / mag;
  const passo = (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * mag;
  const ia = Math.floor(a / passo) * passo, ib = Math.ceil(b / passo) * passo, t = [];
  for (let v = ia; v <= ib + passo / 2; v += passo) t.push(Math.round(v / passo) * passo);
  return { a: ia, b: ib, t };
}
function baixar(nome, texto, tipo = "text/csv;charset=utf-8") {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + texto], { type: tipo })); a.download = nome;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
const csvCel = v => { const s = typeof v === "number" ? String(v).replace(".", ",") : String(v == null ? "" : v).replace(/<[^>]+>/g, "").replace(MENOS, "-"); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csv = (cols, linhas) => [cols, ...linhas].map(l => l.map(csvCel).join(";")).join("\n");
Q.u = { MENOS, MESC, MESL, ok, n, sn, pct, rs, esc, rot, rotLongo, dataBr, ddmm, dh, hm, seta, semAcento, parseNum, isoDia, isoHora, somaMes, diasEntre, eixo, baixar, csv, ls, $, $$, p2, hojeIso, HOJE, PARAM };

/* =====================================================================================================================
   2. DADOS · JSON e scripts reais da variante 13 (só leitura, por caminho relativo)
   ===================================================================================================================== */
const DIR = "../13-classica-hub-app/dados/";
const CACHE = {};
Q.json = caminho => CACHE[caminho] || (CACHE[caminho] = fetch(DIR + caminho).then(r => { if (!r.ok) throw new Error(`Não encontrei ${DIR + caminho} (HTTP ${r.status}). Abra pelo servidor do laboratório.`); return r.json(); })
  .catch(e => { delete CACHE[caminho]; throw e; }));
Q.script = caminho => CACHE["s:" + caminho] || (CACHE["s:" + caminho] = new Promise((ok_, erro) => {
  const s = document.createElement("script"); s.src = DIR + caminho; s.onload = ok_; s.onerror = () => { delete CACHE["s:" + caminho]; erro(new Error(`Não encontrei ${DIR + caminho}.`)); };
  document.head.appendChild(s);
}));

/* =====================================================================================================================
   3. FRESCOR DO DADO (Trayport: último cinza quando não é de hoje; Grafana: "Sem dados" ≠ "Normal")
   - todo número leva de quando é; o que não é de hoje (ou passou do prazo da rodada) fica em cinza com o dia;
   - não publicado = "—" com o motivo, nunca zero.
   ===================================================================================================================== */
function frescor(data, prazo = 0, rotulo = "") {
  if (!data) return { html: `<span class="fr sem">sem data</span>`, velho: true, txt: "sem data" };
  const dia = data.slice(0, 10), d = diasEntre(dia, hojeIso()), hoje = d <= 0;
  const velho = d > prazo;
  const rel = hoje ? "hoje" : d === 1 ? "ontem" : `há ${d} dias`;
  const txt = hoje ? `hoje${hm(data) ? " " + hm(data) : ""}` : `${dataBr(dia)}${hm(data) && d < 3 ? " " + hm(data) : ""}`;
  const titulo = `${rotulo ? rotulo + ": " : ""}${dh(data)} · ${rel}${velho ? (prazo ? ` · passou do prazo de ${prazo} dias da rodada` : " · não é de hoje") : ""}`;
  return { velho, hoje, d, txt, rel, titulo,
    html: `<span class="fr ${velho ? "velho" : "novo"}" data-dica="${esc(titulo)}"><svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4.6"/><path d="M6 3.4V6l1.8 1.1"/></svg>${esc(txt)}${velho && !hoje ? ` <span class="fr-rel">· ${esc(rel)}</span>` : ""}</span>` };
}
Q.frescor = frescor;
// valor ausente: "—" com o motivo (Grafana value mapping "Special" → N/A; Trayport não inventa preço)
Q.ausente = motivo => `<span class="ausente" data-dica="${esc(motivo)}">—</span>`;

/* =====================================================================================================================
   4. ITENS · tudo que tem número clicável vira um item com quatro profundidades (Linear: peek → split → página)
      hover = dica curta · Espaço = prévia flutuante · clique = inspetor (Detalhe) ou prévia completa (Alertas) · Enter = página
   ===================================================================================================================== */
const ITENS = new Map();
Q.item = def => { ITENS.set(def.id, def); return `data-item="${esc(def.id)}" tabindex="0"${def.dica ? ` data-dica="${esc(def.dica)}"` : ""}`; };
Q.itemDe = id => ITENS.get(id);
const valorDe = (d, k) => typeof d[k] === "function" ? d[k]() : d[k];

/* ---------- corpo rico do detalhe (o mesmo no painel, na página e, resumido, na prévia) ----------
 * def.chaves  = [{ r, v, d?, forte? }]                  números-chave (a "resposta" em três a seis números)
 * def.secoes  = () => [{ titulo, html?, tabela?, nota?, grafico?(el) }]   blocos do detalhe, na ordem
 * tabela      = { colunas, linhas, casas?, casasCol?:[], total?: linha, classe?(linha, i) → "destaque"|"ref"…, esq?:[i] }
 *               célula: número (formatado), null (—), texto/HTML, ou { v, c?, h?, sub?, cls? } */
function celHtml(v, i, t) {
  const cas = t.casasCol && t.casasCol[i] != null ? t.casasCol[i] : t.casas != null ? t.casas : 2;
  if (v == null) return "—";
  if (typeof v === "number") return n(v, cas);
  if (typeof v === "object") { const base = v.h != null ? v.h : typeof v.v === "number" ? n(v.v, v.c != null ? v.c : cas) : v.v == null ? "—" : esc(v.v); return `${base}${v.sub ? `<small>${v.sub}</small>` : ""}`; }
  return v;
}
const celCls = (v, i, t) => `${i && !(t.esq || []).includes(i) ? "num" : ""}${v && typeof v === "object" && v.cls ? " " + v.cls : ""}`;
function tabelaHtml(t, alto) {
  if (!t || !t.linhas || !t.linhas.length) return "";
  const lin = (l, cls) => `<tr${cls ? ` class="${cls}"` : ""}>${l.map((v, i) => `<td class="${celCls(v, i, t)}">${celHtml(v, i, t)}</td>`).join("")}</tr>`;
  return `<div class="tab-rola${alto ? " alto" : ""}"><table class="tab det-tab"><thead><tr>${t.colunas.map((c, i) => `<th${i && !(t.esq || []).includes(i) ? ' class="num"' : ""}>${c}</th>`).join("")}</tr></thead>
    <tbody>${t.linhas.slice(0, 400).map((l, i) => lin(l, t.classe ? t.classe(l, i) : "")).join("")}${t.total ? lin(t.total, "tot") : ""}</tbody></table></div>`;
}
Q.tabelaHtml = tabelaHtml;
const csvValor = v => v == null ? "" : typeof v === "object" ? (typeof v.v === "number" ? v.v : v.v != null ? v.v : v.h) : v;
const csvTab = t => csv(t.colunas.map(c => String(c).replace(/<[^>]+>/g, "")), [...t.linhas, ...(t.total ? [t.total] : [])].map(l => l.map(csvValor)));
function chavesHtml(ch, max) {
  if (!ch || !ch.length) return "";
  return `<div class="chaves">${ch.slice(0, max || 99).map(c => `<div class="chave-it${c.forte ? " forte" : ""}"><span class="chave-r">${c.r}</span><span class="chave-v">${c.v}</span>${c.d ? `<span class="chave-d">${c.d}</span>` : ""}</div>`).join("")}</div>`;
}
function secoesHtml(S) {
  return (S || []).map((s, i) => `<section class="det-sec">${s.titulo ? `<h4>${s.titulo}</h4>` : ""}${s.html || ""}${s.grafico ? `<div class="det-graf" data-sg="${i}"></div>` : ""}${s.tabela ? tabelaHtml(s.tabela) : ""}${s.nota ? `<p class="det-nota">${s.nota}</p>` : ""}</section>`).join("");
}
function desenharSecoes(box, S, onde) { (S || []).forEach((s, i) => { if (!s.grafico) return; const g = box.querySelector(`[data-sg="${i}"]`); if (g) try { s.grafico(g, onde); } catch (e) { console.warn(e); } }); }
// CSV do item: a tabela principal e, depois, as tabelas das seções (separadas por uma linha com o título)
function csvItem(def) {
  const d = typeof def.dados === "function" ? def.dados() : def.dados, S = valorDe(def, "secoes") || [], partes = [];
  if (d && d.linhas && d.linhas.length) partes.push(csvTab(d));
  S.filter(s => s.tabela && s.tabela.linhas && s.tabela.linhas.length).forEach(s => partes.push(`${String(s.titulo || "").replace(/<[^>]+>/g, "")}\n${csvTab(s.tabela)}`));
  return partes.join("\n\n");
}
// régua (dot plot) dos anos climáticos com as marcas de compra, justo e venda (o "nen-regua" da 08)
Q.regua = (el, o) => {
  const vs = [...o.pontos.map(p => p.v), ...(o.marcas || []).map(m => m.v)].filter(ok); if (!vs.length) return;
  const w = Math.max(240, Math.round(el.clientWidth || 380)), h = 64, ml = 12, mr = 12, ax = eixo(Math.min(...vs), Math.max(...vs), 4), f = o.fmt || (v => n(v, 0));
  const x = v => ml + (w - ml - mr) * (v - ax.a) / ((ax.b - ax.a) || 1);
  el.classList.add("regua");
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(o.titulo || "régua")}"></svg>${o.legenda ? `<div class="regua-leg">${o.legenda}</div>` : ""}`;
  const svg = el.querySelector("svg");
  S(svg, "line", { x1: ml, x2: w - mr, y1: 36, y2: 36, class: "g-grade" });
  ax.t.forEach(t => { S(svg, "line", { x1: x(t), x2: x(t), y1: 33, y2: 39, class: "g-grade" }); S(svg, "text", { x: x(t), y: 56, "text-anchor": "middle", class: "g-eixo" }, f(t)); });
  (o.marcas || []).forEach(m => { if (!ok(m.v)) return; S(svg, "line", { x1: x(m.v), x2: x(m.v), y1: 12, y2: 44, stroke: m.cor || "var(--ink-2)", "stroke-width": m.forte ? 2.2 : 1.4, "stroke-dasharray": m.forte ? null : "3 2" });
    const t = S(svg, "text", { x: x(m.v), y: 9, "text-anchor": "middle", class: "g-eixo regua-m" }, m.rot); const ti = S(t, "title"); ti.textContent = `${m.nome || m.rot}: ${f(m.v)}`; });
  o.pontos.forEach(p => { if (!ok(p.v)) return; const c = S(svg, "circle", { cx: x(p.v), cy: 36, r: 4.2, fill: o.cor || "var(--s1)", stroke: "var(--surface)", "stroke-width": 1.4, opacity: 0.9 }); const ti = S(c, "title"); ti.textContent = `${p.rot}: ${f(p.v)}`; });
};

/* =====================================================================================================================
   5. CAMADAS · dica, prévia (peek), inspetor (detalhe ou alertas) e página inteira
   ===================================================================================================================== */
const DICA = () => $("#dica");
/* dica: espera de 280 ms na primeira vez e entra com fade de 100 ms; depois que uma dica apareceu, o modo fica "aquecido"
   (até 400 ms depois de sair): passar para o vizinho troca o conteúdo e desliza a dica, sem fechar e reabrir. Fica acima do
   item (abaixo só sem espaço) e mantém o lado enquanto aquecida, para não pular; nunca cobre o valor apontado; some ao rolar. */
const DIC = { alvo: null, t: null, th: null, vis: false, fim: 0, lado: null };
let dicaAlvo = null;
function mostrarDica(alvo, html, aquecida = false) {
  const d = DICA(); clearTimeout(DIC.th);
  d.innerHTML = html; d.hidden = false;
  const r = alvo.getBoundingClientRect(), W = innerWidth, H = innerHeight, dw = d.offsetWidth, dhh = d.offsetHeight;
  const cabeCima = r.top - dhh - 8 >= 6, cabeBaixo = r.bottom + 8 + dhh <= H - 6;
  let lado = aquecida && DIC.lado ? DIC.lado : "cima";
  if (lado === "cima" && !cabeCima) lado = cabeBaixo ? "baixo" : "cima"; else if (lado === "baixo" && !cabeBaixo) lado = "cima";
  let x = r.left + r.width / 2 - dw / 2, y = lado === "cima" ? r.top - dhh - 8 : r.bottom + 8;
  x = Math.max(6, Math.min(W - dw - 6, x)); y = Math.max(6, Math.min(H - dhh - 6, y));
  d.classList.toggle("desliza", aquecida && DIC.vis);
  d.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  if (!DIC.vis) { d.classList.remove("vis"); void d.offsetWidth; }
  d.classList.add("vis"); DIC.vis = true; DIC.lado = lado;
}
function esconderDica(imediato = true) {
  clearTimeout(DIC.t); dicaAlvo = DIC.alvo = null;
  const d = DICA(); if (!d) return;
  if (DIC.vis) DIC.fim = imediato === true ? 0 : performance.now();
  DIC.vis = false; d.classList.remove("vis", "desliza");
  clearTimeout(DIC.th);
  if (imediato === true) d.hidden = true; else DIC.th = setTimeout(() => { if (!DIC.vis) d.hidden = true; }, 110);
}
Q.dica = (el, html) => { el.dataset.dicaHtml = "1"; el._dica = html; };
const htmlDica = a => a._dica ? (typeof a._dica === "function" ? a._dica() : a._dica) : esc(a.dataset.dica);
document.addEventListener("mouseover", e => {
  const a = e.target.closest("[data-dica], [data-dica-html]");
  if (!a || a === DIC.alvo) return;
  clearTimeout(DIC.t);
  const aquecida = DIC.vis || performance.now() - DIC.fim < 400;
  DIC.alvo = dicaAlvo = a;
  const mostrar = () => { if (DIC.alvo !== a || !a.isConnected) return; const h = htmlDica(a); if (h) mostrarDica(a, h, aquecida); else esconderDica(false); };
  if (aquecida) mostrar(); else DIC.t = setTimeout(mostrar, 280);
});
document.addEventListener("mouseout", e => {
  const a = e.target.closest("[data-dica], [data-dica-html]"); if (!a || a.contains(e.relatedTarget)) return;
  // indo direto para um vizinho com dica: o mouseover troca o conteúdo (sem fechar)
  const prox = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest("[data-dica], [data-dica-html]") : null;
  if (prox && prox !== a) return;
  if (prox === a) return;
  esconderDica(false);
});
document.addEventListener("scroll", () => esconderDica(true), true);

/* ---------- prévia (peek): Espaço com um item focado (resumida) ou clique com o inspetor em Alertas (completa, com rolagem);
   setas/J/K percorrem e a prévia acompanha; "Fixar no inspetor" troca o inspetor para Detalhe e mostra o item ---------- */
const PEEK = { id: null, el: null, completo: false };
const PTR = { x: 0, y: 0, t: 0 };
document.addEventListener("pointerdown", e => { PTR.x = e.clientX; PTR.y = e.clientY; PTR.t = Date.now(); }, true);
// âncora da prévia: o elemento do número ou, para cliques em gráficos (sem elemento), o ponto do clique
const ancoraPonto = () => ({ getBoundingClientRect: () => ({ left: PTR.x, right: PTR.x, top: PTR.y, bottom: PTR.y, width: 0, height: 0 }) });
function abrirPeek(el, completo = false, idForcado = null) {
  const id = idForcado || (el && el.dataset ? el.dataset.item : null), def = ITENS.get(id); if (!def) return;
  esconderDica(); fecharMenus();
  if (PEEK.el && PEEK.el.classList) PEEK.el.classList.remove("em-peek");
  const p = $("#peek"); PEEK.id = def.id; PEEK.el = el; PEEK.completo = completo;
  const resumo = valorDe(def, "resumo"), origem = valorDe(def, "origem"), d = typeof def.dados === "function" ? def.dados() : def.dados;
  p.classList.toggle("completo", completo);
  p.innerHTML = `<div class="peek-cab"><span class="peek-tit">${esc(def.titulo)}</span>${def.quando ? def.quando : ""}</div>
    ${def.valor ? `<div class="peek-val">${def.valor}</div>` : ""}
    ${completo ? `<div class="peek-rola">${corpoDados(def, d, resumo)}${origem ? `<details class="peek-orig"><summary>Origem e cálculo</summary><div class="origem">${origem}</div></details>` : ""}</div>`
      : `${chavesHtml(valorDe(def, "chaves"), 3)}${resumo ? `<div class="peek-res">${resumo}</div>` : ""}<div class="peek-graf"></div>`}
    <div class="peek-pe"><button type="button" class="btn mini prim" data-pk="fixar" data-dica="Troca o inspetor para Detalhe e mostra este item · Enter">Fixar no inspetor</button>
      <button type="button" class="btn mini" data-pk="pagina">Página inteira</button>
      <span><kbd>Esc</kbd> fecha</span>${completo ? "" : `<span><kbd>↑</kbd><kbd>↓</kbd> próximo</span>`}</div>`;
  p.hidden = false;
  if (completo) posDados(p, def, "painel");
  else if (def.grafico) { try { def.grafico($(".peek-graf", p)); } catch (e) { console.warn(e); } }
  const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight, pw = p.offsetWidth, ph = p.offsetHeight;
  let x = r.right + 10, y = r.top;
  if (x + pw > W - 8) x = r.left - pw - 10;
  if (x < 8) { x = Math.max(8, Math.min(W - pw - 8, r.left)); y = r.bottom + 8; }
  if (y + ph > H - 8) y = Math.max(8, H - ph - 8);
  p.style.left = x + "px"; p.style.top = y + "px";
  if (el.classList) el.classList.add("em-peek");
}
function fecharPeek() { const p = $("#peek"); if (p) p.hidden = true; if (PEEK.el && PEEK.el.classList) PEEK.el.classList.remove("em-peek"); PEEK.id = null; PEEK.el = null; }
Q.fecharPeek = fecharPeek;
function itensVisiveis() { return $$("#vista [data-item]").filter(x => x.offsetParent !== null); }
function moverFoco(el, passo) {
  const L = itensVisiveis(), i = L.indexOf(el), alvo = L[Math.max(0, Math.min(L.length - 1, i + passo))];
  if (alvo && alvo !== el) { alvo.focus({ preventScroll: false }); alvo.scrollIntoView({ block: "nearest" }); return alvo; }
  return el;
}
// fecha a prévia ao clicar fora dela (o clique no próprio número é tratado no clique do item: alterna)
document.addEventListener("pointerdown", e => {
  if (!PEEK.id || e.target.closest("#peek")) return;
  if (PEEK.el && PEEK.el.contains && PEEK.el.contains(e.target)) return;
  fecharPeek();
}, true);
document.addEventListener("click", e => {
  const b = e.target.closest("#peek [data-pk], #peek [data-acao=csv]"); if (!b) return;
  const id = PEEK.id, def = ITENS.get(id); if (!def) return;
  if (b.dataset.pk === "fixar") fixarItem(id);
  else if (b.dataset.pk === "pagina") { fecharPeek(); abrirPagina(id); }
  else { baixar(`${def.id.replace(/[^\w]+/g, "-")}.csv`, csvItem(def)); aviso("CSV exportado", def.titulo); }
});

/* =====================================================================================================================
   5b. INSPETOR (como o do terminal 08): coluna fixa à direita (≈ 380 px), ligada e desligada com I; no celular, folha que
       sobe de baixo. Mostra DETALHE (o número clicado: Dados · Origem e cálculo · CSV) ou ALERTAS (a lista ao vivo).
   - switch (única exibição): um por vez, Shift+I alterna; lembrado POR PÁGINA (Mesa começa em Alertas, funções em
     Detalhe). Clicar num número SEMPRE mostra o item no inspetor e troca o switch para Detalhe; para voltar, clique em
     Alertas. Em Detalhe, um alerta novo aparece numa faixa de uma linha no rodapé, que leva de volta a Alertas.
     (O modo dividido e a prévia flutuante no clique foram testados e saíram por decisão do Arthur.)
   ===================================================================================================================== */
const CH_INSP = "quantia-14.inspetor";
const movel = () => innerWidth <= 900;
const INSP = (() => {
  const s = ls.json(CH_INSP) || {}, lg = s.ligado && typeof s.ligado === "object" ? s.ligado : {};
  return { ligado: { desk: typeof lg.desk === "boolean" ? lg.desk : true, movel: lg.movel === true },
    exib: s.exib === "dividido" ? "dividido" : "switch", modos: s.modos && typeof s.modos === "object" && !Array.isArray(s.modos) ? s.modos : {},
    frac: ok(s.frac) ? Math.max(0.2, Math.min(0.8, s.frac)) : 0.55,
    id: null, aba: "dados", ctx: null, cursor: null, novos: 0, ultimo: null, recentes: new Set() };
})();
const salvarInsp = () => ls.setJson(CH_INSP, { ligado: INSP.ligado, exib: INSP.exib, modos: INSP.modos, frac: INSP.frac });
const telaChave = () => { const t = rota().tela; return F[t] || ["mesa", "alertas", "item"].includes(t) ? t : "outra"; };
const modoPadrao = t => t === "mesa" ? "alertas" : "detalhe";
const modoInsp = () => { const t = telaChave(), m = INSP.modos[t]; return m === "alertas" || m === "detalhe" ? m : modoPadrao(t); };
const inspLigado = () => movel() ? INSP.ligado.movel : INSP.ligado.desk;
const inspVisivel = () => inspLigado() && !PAREDE.ativo;
const dividido = () => false;   // o modo dividido saiu (o switch venceu na comparação)
const mostraDetalhe = () => inspVisivel() && (dividido() || modoInsp() === "detalhe");
const mostraAlertas = () => inspVisivel() && (dividido() || modoInsp() === "alertas");
Q.INSP = INSP; Q.modoInsp = modoInsp;
const ICO_INSP = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><path d="M10 2.5v11"/></svg>';
const ICO_EXIB = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="10" height="12" rx="1.5"/><path d="M3 8h10"/></svg>';
const ICO_X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg>';

function desenharInspetor() {
  const el = $("#insp"); if (!el) return;
  const vis = inspVisivel();
  document.body.classList.toggle("com-insp", vis);
  el.hidden = !vis;
  $$("[data-insp-botao]").forEach(b => { b.setAttribute("aria-pressed", String(vis)); });
  if (!vis) { el.innerHTML = ""; marcarAtivo(); return; }
  const div = dividido(), modo = modoInsp(), nNao = contarNaoLidos();
  el.classList.toggle("dividido", div);
  el.innerHTML = `<div class="insp-cab">
      ${div ? `<span class="insp-nome">Inspetor <small>dividido</small></span>`
        : `<span class="seg mini insp-sw" role="tablist" aria-label="O que o inspetor mostra (Shift I alterna)">
          <button type="button" role="tab" data-imodo="alertas" aria-selected="${modo === "alertas"}" data-dica="Acompanhar: a lista de alertas ao vivo · Shift I">Alertas<span class="badge${nNao ? "" : " vazio"}" data-contador>${nNao || ""}</span></button>
          <button type="button" role="tab" data-imodo="detalhe" aria-selected="${modo === "detalhe"}" data-dica="Investigar: o detalhe do número clicado · Shift I">Detalhe</button></span>`}
      <span class="insp-cab-d">
        
        <button type="button" class="ico-btn" data-iacao="desligar" data-dica="Desligar o inspetor · I" aria-label="Desligar o inspetor">${ICO_X}</button>
      </span></div>
    ${div ? `<div class="insp-div-box" style="grid-template-rows:minmax(0, ${INSP.frac}fr) 10px minmax(0, ${1 - INSP.frac}fr)"><section class="insp-det" id="insp-det" aria-label="Detalhe"></section>
        <div class="insp-divisor" role="separator" tabindex="0" aria-orientation="horizontal" aria-valuemin="20" aria-valuemax="80" aria-valuenow="${Math.round(INSP.frac * 100)}" aria-label="Divisor entre Detalhe e Alertas (setas ajustam)" data-dica="Arraste para mudar a altura · setas ↑ ↓"><i></i></div>
        <section class="insp-al" id="insp-al" aria-label="Alertas"></section></div>`
      : modo === "alertas" ? `<section class="insp-al insp-unico" id="insp-al" aria-label="Alertas"></section>` : `<section class="insp-det insp-unico" id="insp-det" aria-label="Detalhe"></section>`}
    <button type="button" class="insp-faixa" id="insp-faixa" hidden></button>`;
  if (mostraDetalhe()) desenharDetalhe();
  if (mostraAlertas()) desenharAlertasInsp();
  desenharFaixa();
  marcarAtivo();
}
Q.desenharInspetor = desenharInspetor;
function marcarAtivo() {
  $$(".item-ativo").forEach(x => x.classList.remove("item-ativo"));
  if (INSP.id && mostraDetalhe()) $$(`#vista [data-item="${CSS.escape(INSP.id)}"]`).forEach(x => x.classList.add("item-ativo"));
}

/* ---------- detalhe: o mesmo corpo rico de antes (Dados · Origem e cálculo · CSV · Enter = página) ---------- */
function desenharDetalhe() {
  const box = $("#insp-det"); if (!box) return;
  const def = INSP.id ? ITENS.get(INSP.id) : null, sec = dividido() ? `<h3 class="insp-sec">Detalhe</h3>` : "";
  if (!def) {
    box.innerHTML = `${sec}<div class="insp-vazio"><p><b>Clique num número</b> da página para ver aqui o detalhe: os dados, a origem e o cálculo, e o CSV.</p>
      <p class="fraco"><kbd>Espaço</kbd> num número focado mostra a prévia; <kbd>Enter</kbd> no detalhe abre a página inteira.</p></div>`;
    return;
  }
  const d = typeof def.dados === "function" ? def.dados() : def.dados, resumo = valorDe(def, "resumo"), origem = valorDe(def, "origem");
  box.innerHTML = `${sec}<div class="painel-cab">
      <div class="painel-tit">${dividido() ? "" : `<span class="painel-rot">Detalhe</span>`}<h2>${esc(def.titulo)}</h2>${def.quando || ""}</div>
      <div class="painel-acoes"><button type="button" class="ico-btn" data-acao="pagina" data-dica="Abrir como página · Enter" aria-label="Abrir como página"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 2.5h4v4M13.5 2.5 8 8M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3"/></svg></button></div></div>
    ${def.valor ? `<div class="painel-val">${def.valor}</div>` : ""}
    <div class="seg painel-abas" role="tablist">
      <button type="button" role="tab" data-paba="dados" aria-selected="${INSP.aba === "dados"}">Dados</button>
      <button type="button" role="tab" data-paba="origem" aria-selected="${INSP.aba === "origem"}">Origem e cálculo</button>
    </div>
    <div class="painel-corpo" tabindex="-1">
      ${INSP.aba === "dados" ? corpoDados(def, d, resumo) : `<div class="origem">${origem || "<p>Origem não descrita.</p>"}</div>`}
    </div>`;
  if (INSP.aba === "dados") posDados(box, def, "painel");
}
// o corpo da aba Dados: números-chave, resposta, gráfico, seções e a tabela principal com o CSV
function corpoDados(def, d, resumo, pagina) {
  const S = valorDe(def, "secoes"), temTab = d && d.linhas && d.linhas.length, temCsv = temTab || (S || []).some(s => s.tabela && s.tabela.linhas && s.tabela.linhas.length);
  return `${chavesHtml(valorDe(def, "chaves"))}${resumo ? `<div class="painel-res">${resumo}</div>` : ""}<div class="painel-graf"></div>
    ${secoesHtml(S)}
    ${temTab ? `<section class="det-sec">${d.titulo ? `<h4>${d.titulo}</h4>` : ""}${tabelaHtml(d, pagina)}${d.rodape ? `<p class="det-nota">${d.rodape}</p>` : ""}</section>` : ""}
    ${temCsv ? `<div class="painel-pe"><span>${temTab ? `${d.linhas.length} ${d.linhas.length === 1 ? "linha" : "linhas"}${d.nota ? " · " + esc(d.nota) : ""}` : "tabelas do detalhe"}</span><button type="button" class="btn" data-acao="csv">Exportar CSV</button></div>`
      : (S && S.length) || resumo ? "" : `<p class="fraco">Sem tabela para este item.</p>`}`;
}
function posDados(box, def, onde) {
  if (def.grafico) { try { def.grafico($(onde === "pagina" ? ".pg-graf" : ".painel-graf", box), onde); } catch (e) { console.warn(e); } }
  desenharSecoes(box, valorDe(def, "secoes"), onde);
}

/* ---------- o que um clique num número faz (a regra do switch) ----------
   Decisão do Arthur: o clique SEMPRE mostra o item no inspetor, trocando o switch para Detalhe (e ligando o inspetor,
   se estiver desligado). Para voltar aos alertas, um clique em "Alertas" no switch. Sem prévia flutuante no clique
   (a prévia continua só na tecla Espaço, por escolha de quem usa). */
function mostrarItem(id, el) {
  if (!ITENS.has(id)) return;
  esconderDica();
  fixarItem(id);
}
function fixarItem(id, aba) {
  if (!ITENS.has(id)) return;
  fecharPeek(); fecharEdicao();
  INSP.id = id; INSP.aba = aba || INSP.aba || "dados";
  if (!dividido() && modoInsp() !== "detalhe") INSP.modos[telaChave()] = "detalhe";
  if (!inspLigado()) INSP.ligado[movel() ? "movel" : "desk"] = true;
  salvarInsp(); desenharInspetor();
  const c = $("#insp-det .painel-corpo"); if (c) c.scrollTop = 0;
}
Q.mostrarItem = mostrarItem; Q.fixarItem = fixarItem;
// compatível com as funções: Q.abrirPainel(id) segue a mesma regra do clique
Q.abrirPainel = (id, aba) => { if (aba) INSP.aba = aba; mostrarItem(id, null); };
Q.fecharPainel = () => fecharPeek();
function abrirPagina(id) { fecharPeek(); location.hash = "#item/" + encodeURIComponent(id); }
Q.abrirPagina = abrirPagina;

function ligarInsp(v) {
  const k = movel() ? "movel" : "desk"; INSP.ligado[k] = v == null ? !INSP.ligado[k] : !!v; salvarInsp();
  fecharPeek(); desenharInspetor();
}
function setModo(m) {
  if (m !== "alertas" && m !== "detalhe") return;
  INSP.modos[telaChave()] = m; if (m === "alertas") { INSP.novos = 0; INSP.ultimo = null; }
  salvarInsp(); fecharPeek(); desenharInspetor();
}
function alternarModo() {
  if (!inspLigado()) { ligarInsp(true); }
  if (dividido()) { aviso("Inspetor dividido", "detalhe e alertas já estão à vista; o switch volta pelo menu Exibição"); return; }
  setModo(modoInsp() === "alertas" ? "detalhe" : "alertas");
}
function setExib(x) { INSP.exib = x === "dividido" ? "dividido" : "switch"; if (dividido()) { INSP.novos = 0; } salvarInsp(); desenharInspetor(); }
Q.ligarInsp = ligarInsp; Q.setModo = setModo; Q.setExib = setExib;

/* ---------- alertas no inspetor: lista ao vivo, contexto, U e S ---------- */
function horaAlerta(a) { if (!a.desde) return ""; const f = frescor(a.desde, 0); return f.hoje ? (hm(a.desde) || "hoje") : ddmm(a.desde); }
function desenharAlertasInsp() {
  const box = $("#insp-al"); if (!box) return;
  const todos = alertasTodos();
  if (INSP.ctx) { const a = todos.find(x => x.id === INSP.ctx); if (a) return ctxInsp(box, a); INSP.ctx = null; }
  const L = todos.filter(a => !a.silencio), nNao = L.filter(a => !a.lido).length, nSil = todos.length - L.length;
  const pronto = ORDEM.length && ORDEM.every(id => F[id].pronto);
  // o cursor (alvo de U e S) é o alerta mais novo até o trader escolher outro na lista
  if (!INSP.escolhido || !L.some(a => a.id === INSP.cursor)) { INSP.escolhido = false; INSP.cursor = L[0] ? L[0].id : null; }
  const lista = $(".ia-lista", box), rolagem = lista ? lista.scrollTop : 0;
  const focado = document.activeElement && box.contains(document.activeElement) && document.activeElement.dataset ? document.activeElement.dataset.ial : null;
  box.innerHTML = `<div class="ia-cab"><h3 class="insp-sec">Alertas <span class="cnt">${nNao} não ${nNao === 1 ? "lido" : "lidos"}${nSil ? ` · ${nSil} ${nSil === 1 ? "silenciado" : "silenciados"}` : ""}</span></h3><a class="ia-caixa" href="#alertas" data-dica="A página de triagem completa · G A">abrir a caixa ›</a></div>
    <div class="ia-lista" role="listbox" aria-label="Alertas ao vivo">${L.length ? L.map(linhaInsp).join("") : `<p class="fraco ia-vazio">${pronto ? "Nenhum alerta ativo." : "Avaliando as regras de alerta…"}</p>`}</div>
    <div class="ia-pe"><span><kbd>U</kbd> lido</span><span><kbd>S</kbd> silenciar</span><span><kbd>Enter</kbd> contexto</span></div>`;
  const nl = $(".ia-lista", box); if (nl) nl.scrollTop = rolagem;
  if (focado) { const b = $(`.ia-lin[data-ial="${CSS.escape(focado)}"]`, box); if (b) b.focus({ preventScroll: true }); }
}
function linhaInsp(a) {
  const sub = a.sub ? " · " + esc(a.sub === "SE" ? "SE/CO" : a.sub) : "";
  return `<button type="button" class="ia-lin e-${a.estado}${a.lido ? "" : " nao-lido"}${INSP.recentes.has(a.id) ? " novo" : ""}" role="option" data-ial="${esc(a.id)}" aria-selected="${a.id === INSP.cursor}">
    <span class="ia-l1"><span class="al-est e-${a.estado}" data-dica="${esc(ALE[a.estado].nome)}">${ALE[a.estado].ico}</span><span class="ia-hora">${esc(horaAlerta(a))}</span><span class="ia-func">${esc(F[a.func] ? F[a.func].nome : a.func)}${sub}${a.ficticio ? " · exemplo" : ""}</span></span>
    <span class="al-tit">${esc(a.titulo)}</span></button>`;
}
function ctxInsp(box, a) {
  const f = F[a.func], fr = a.desde ? frescor(a.desde, a.prazo || 0, "Avaliado") : null;
  box.innerHTML = `<div class="ia-ctx">
    <div class="ia-ctx-top"><button type="button" class="btn mini" data-iacao="voltar">← voltar aos alertas</button><a class="ia-caixa" href="#alertas/${encodeURIComponent(a.id)}">na caixa ›</a></div>
    <div class="ctx-cab"><span class="al-est grande e-${a.estado}">${ALE[a.estado].ico}<span>${ALE[a.estado].nome}</span></span>${fr ? fr.html : ""}${a.ficticio ? `<span class="selo-fict mini">exemplo fictício</span>` : ""}</div>
    <h2>${esc(a.titulo)}</h2>
    ${a.valor ? `<div class="ctx-val">${a.valor}</div>` : ""}
    <div class="ctx-graf"></div>
    ${a.texto ? `<p class="ctx-txt">${a.texto}</p>` : ""}
    <dl class="ctx-dl"><div><dt>Função</dt><dd>${esc(f ? f.nome : a.func)}</dd></div>${a.sub ? `<div><dt>Submercado</dt><dd>${esc(SUBN[a.sub] || a.sub)}</dd></div>` : ""}<div><dt>Regra</dt><dd>${esc(a.regra || "—")}</dd></div>${a.silencio ? `<div><dt>Silenciado até</dt><dd>${dh(a.silencio)}</dd></div>` : ""}</dl>
    <div class="ctx-acoes"><button type="button" class="btn mini" data-iacao="lida">${a.lido ? "Não lida" : "Marcar lida"} <kbd>U</kbd></button>
      <button type="button" class="btn mini" data-iacao="silenciar">${a.silencio ? "Silenciado" : "Silenciar"} <kbd>S</kbd></button>
      ${a.rota ? `<a class="btn mini prim" href="${a.rota}" data-iacao="abrir">Abrir na função ›</a>` : ""}</div></div>`;
  if (a.serie && a.serie.xs && a.serie.xs.length > 1) Q.grafico($(".ctx-graf", box), { xs: a.serie.xs, rotX: a.serie.rotX || (x => String(x)), h: 140, series: a.serie.series, refs: a.serie.refs, casas: a.serie.casas, titulo: a.titulo });
}
function abrirCtxInsp(id) { INSP.ctx = id; INSP.cursor = id; INSP.escolhido = true; desenharAlertasInsp(); const v = $("#insp-al [data-iacao=voltar]"); if (v) v.focus({ preventScroll: true }); }
function voltarAlertas() { const id = INSP.ctx; INSP.ctx = null; desenharAlertasInsp(); const b = id && $(`#insp-al .ia-lin[data-ial="${CSS.escape(id)}"]`); if (b) b.focus({ preventScroll: true }); }
// alerta-alvo de U e S: a linha focada, o contexto aberto ou, com os alertas à vista, o cursor da lista
function alertaAlvo(alvoEl) {
  const lin = alvoEl && alvoEl.closest ? alvoEl.closest("#insp .ia-lin") : null; if (lin) return lin.dataset.ial;
  if (!mostraAlertas()) return null;
  return INSP.ctx || INSP.cursor;
}
// silenciar pelo inspetor: 1 hora · até amanhã · escolher (as quatro opções da caixa e data e hora livres)
function menuSilencioInsp(id, ancora) {
  fecharMenus();
  const a = alertasTodos().find(x => x.id === id); if (!a) return;
  const ag = new Date(), um = isoHora(new Date(ag.getTime() + 3600e3)), am = new Date(ag); am.setDate(ag.getDate() + 1); am.setHours(9, 0, 0, 0);
  const curtas = [["1 hora", um], ["Até amanhã", isoHora(am)]];
  const m = document.createElement("div"); m.className = "menu-sil flut"; m.setAttribute("role", "menu");
  const pintar = escolher => {
    m.innerHTML = `<span class="menu-rot">Silenciar “${esc(a.titulo.length > 46 ? a.titulo.slice(0, 45) + "…" : a.titulo)}” até (a regra continua avaliando)</span>` + (!escolher
      ? `${curtas.map(([t, iso], i) => `<button type="button" role="menuitem" data-ate="${iso}"><kbd>${i + 1}</kbd>${t}<small>${dh(iso)}</small></button>`).join("")}<button type="button" role="menuitem" data-escolher><kbd>3</kbd>Escolher…<small>outra data e hora</small></button>`
      : `${opcoesSilencio().map(([t, iso]) => `<button type="button" role="menuitem" data-ate="${iso}">${t}<small>${dh(iso)}</small></button>`).join("")}<label class="sil-livre"><span>Data e hora</span><input type="datetime-local" class="campo" value="${isoHora(new Date(ag.getTime() + 2 * 3600e3))}" min="${isoHora(ag)}"></label><button type="button" class="btn mini prim" data-livre>Silenciar</button>`)
      + (a.silencio ? `<button type="button" role="menuitem" data-ate=""><kbd>0</kbd>Remover o silêncio</button>` : "");
    const p = m.querySelector(escolher ? "input" : "button"); if (p) p.focus();
  };
  document.body.appendChild(m); pintar(false);
  const r = ancora.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.left)) + "px";
  m.style.top = Math.max(8, Math.min(innerHeight - m.offsetHeight - 8, r.bottom + 4)) + "px";
  MENU.aberto = { el: m, ancora, tecla: k => { if (k === "0" && a.silencio) { silenciar(id, null); return true; } if (k === "1" || k === "2") { silenciar(id, curtas[+k - 1][1]); return true; } if (k === "3") pintar(true); return false; } };
  m.addEventListener("click", e => {
    if (e.target.closest("[data-escolher]")) { pintar(true); return; }
    if (e.target.closest("[data-livre]")) { const v = $("input", m).value; if (v) { fecharMenus(); silenciar(id, v.slice(0, 16)); } return; }
    const b = e.target.closest("[data-ate]"); if (b) { fecharMenus(); silenciar(id, b.dataset.ate || null); }
  });
  m.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); e.stopPropagation(); const v = e.target.value; if (v) { fecharMenus(); silenciar(id, v.slice(0, 16)); } } });
}
// faixa de uma linha no rodapé (modo Detalhe): o alerta mais novo e quantos chegaram; clicada, troca para Alertas
function desenharFaixa() {
  const b = $("#insp-faixa"); if (!b) return;
  const a = INSP.ultimo, mostra = !!a && INSP.novos > 0 && !dividido() && modoInsp() === "detalhe";
  b.hidden = !mostra; if (!mostra) return;
  b.className = `insp-faixa e-${a.estado}`;
  b.innerHTML = `<span class="al-est e-${a.estado}">${ALE[a.estado].ico}</span><span class="ia-hora">${esc(horaAlerta(a))}</span><span class="if-tit">${esc(a.titulo)}</span><span class="if-n">· ${INSP.novos} ${INSP.novos === 1 ? "novo" : "novos"}</span>`;
  b.setAttribute("data-dica", "Ver os alertas no inspetor · Shift I");
}
document.addEventListener("click", e => {
  const p = e.target.closest("#insp"); if (!p) return;
  const md = e.target.closest("[data-imodo]"); if (md) { setModo(md.dataset.imodo); return; }
  if (e.target.closest("#insp-faixa")) { setModo("alertas"); return; }
  const ab = e.target.closest("[data-paba]"); if (ab) { INSP.aba = ab.dataset.paba; desenharDetalhe(); return; }
  const lin = e.target.closest(".ia-lin"); if (lin) { abrirCtxInsp(lin.dataset.ial); return; }
  const it = e.target.closest("#insp-det [data-item]"); if (it && !e.target.closest("button:not([data-item]), a, input")) { fixarItem(it.dataset.item); return; }
  const a = e.target.closest("[data-acao], [data-iacao]"); if (!a) return;
  const k = a.dataset.acao || a.dataset.iacao, def = ITENS.get(INSP.id);
  if (k === "pagina" && def) abrirPagina(INSP.id);
  else if (k === "csv" && def) { baixar(`${def.id.replace(/[^\w]+/g, "-")}.csv`, csvItem(def)); aviso("CSV exportado", def.titulo); }
  else if (k === "desligar") ligarInsp(false);
  else if (k === "voltar") voltarAlertas();
  else if (k === "lida" && INSP.ctx) alternarLida(INSP.ctx);
  else if (k === "silenciar" && INSP.ctx) menuSilencioInsp(INSP.ctx, a);
  else if (k === "abrir" && INSP.ctx) { if (!ALST.lidos[INSP.ctx]) { ALST.lidos[INSP.ctx] = isoHora(new Date()); salvarAl(); } }
  else if (k === "exib") menuExib(a);
});
document.addEventListener("focusin", e => { const l = e.target.closest && e.target.closest("#insp .ia-lin"); if (l && INSP.cursor !== l.dataset.ial) { INSP.cursor = l.dataset.ial; INSP.escolhido = true; $$("#insp .ia-lin").forEach(x => x.setAttribute("aria-selected", String(x === l))); } });
function menuExib(botao) {
  fecharMenus();
  const m = document.createElement("div"); m.className = "menu-grp menu-exib"; m.setAttribute("role", "menu");
  m.innerHTML = `<span class="menu-rot">Exibição do inspetor</span>
    <button type="button" role="menuitemradio" data-exib="switch" aria-pressed="${!dividido()}"><b>Switch</b><small>um por vez · Alertas ou Detalhe, lembrado por página (padrão)</small></button>
    <button type="button" role="menuitemradio" data-exib="dividido" aria-pressed="${dividido()}"><b>Dividido</b><small>Detalhe em cima e Alertas embaixo, divisor arrastável</small></button>`;
  document.body.appendChild(m);
  const r = botao.getBoundingClientRect(); m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + "px";
  m.style.top = Math.min(innerHeight - m.offsetHeight - 8, r.bottom + 6) + "px";
  const fechar = ev => { if (ev && m.contains(ev.target) && !ev.target.closest("[data-exib]")) return; m.remove(); document.removeEventListener("click", fechar, true); };
  m.addEventListener("click", ev => { const x = ev.target.closest("[data-exib]"); if (x) setExib(x.dataset.exib); });
  setTimeout(() => document.addEventListener("click", fechar, true));
}
// divisor arrastável do modo dividido (altura lembrada; setas também ajustam)
function aplicarFrac(f, guardar) {
  INSP.frac = Math.max(0.2, Math.min(0.8, f));
  const box = $("#insp .insp-div-box"); if (box) box.style.gridTemplateRows = `minmax(0, ${INSP.frac}fr) 10px minmax(0, ${1 - INSP.frac}fr)`;
  const dv = $("#insp .insp-divisor"); if (dv) dv.setAttribute("aria-valuenow", Math.round(INSP.frac * 100));
  if (guardar) salvarInsp();
}
document.addEventListener("pointerdown", e => {
  const dv = e.target.closest("#insp .insp-divisor"); if (!dv) return;
  e.preventDefault(); dv.setPointerCapture(e.pointerId); dv.classList.add("arrastando");
  const box = dv.parentElement.getBoundingClientRect();
  const mover = ev => aplicarFrac((ev.clientY - box.top) / box.height, false);
  const soltar = () => { dv.classList.remove("arrastando"); dv.removeEventListener("pointermove", mover); dv.removeEventListener("pointerup", soltar); dv.removeEventListener("pointercancel", soltar); salvarInsp(); };
  dv.addEventListener("pointermove", mover); dv.addEventListener("pointerup", soltar); dv.addEventListener("pointercancel", soltar);
});
let movelAntes = null;
addEventListener("resize", () => { const m = movel(); if (movelAntes !== null && m !== movelAntes) desenharInspetor(); movelAntes = m; });

/* clique em item → a regra do inspetor (sem roubar cliques de botões e campos dentro dele) */
document.addEventListener("click", e => {
  const el = e.target.closest("#vista [data-item], #peek [data-item]");
  if (!el || e.target.closest("button, input, a, label, textarea, [data-sem-painel]") && !e.target.closest("button[data-item]")) return;
  if (el.closest("#peek")) { abrirPeek(PEEK.el || ancoraPonto(), true, el.dataset.item); return; }
  mostrarItem(el.dataset.item, el);
});

/* =====================================================================================================================
   6. VÍNCULO POR COR (Koyfin "My Dashboards Groups") e MIRA COMPARTILHADA (Grafana "Shared crosshair")
   - cada bloco ou painel pode pertencer a um grupo de cor; escolher submercado, produto ou período num deles vale
     para todos os do mesmo grupo, inclusive em outras telas (a seleção do grupo fica guardada).
   ===================================================================================================================== */
const GRUPOS = [["azul", "Azul", "var(--g1)"], ["verde", "Verde", "var(--g2)"], ["laranja", "Laranja", "var(--g3)"], ["roxo", "Roxo", "var(--g4)"]];
const CH_VINC = "quantia-14.vinculo";
const VINC = (() => { const s = ls.json(CH_VINC) || {}; return { de: s.de || {}, sel: s.sel || {}, local: s.local || {} }; })();
const salvarVinc = () => ls.setJson(CH_VINC, VINC);
const OUVINTES = new Map();
Q.grupoDe = (wid, padrao = null) => (wid in VINC.de ? VINC.de[wid] : padrao);
Q.selecao = (wid, padrao = {}, grupoPadrao = null) => {
  const g = Q.grupoDe(wid, grupoPadrao);
  return { ...padrao, ...(VINC.local[wid] || {}), ...(g ? VINC.sel[g] || {} : {}) };
};
Q.selecionar = (wid, patch, grupoPadrao = null) => {
  const g = Q.grupoDe(wid, grupoPadrao);
  if (g) VINC.sel[g] = { ...(VINC.sel[g] || {}), ...patch }; else VINC.local[wid] = { ...(VINC.local[wid] || {}), ...patch };
  salvarVinc();
  OUVINTES.forEach((o, id) => {
    if (!o.el.isConnected) { OUVINTES.delete(id); return; }
    if (id === wid || (g && Q.grupoDe(id, o.gp) === g)) { try { o.fn(); } catch (e) { console.error(e); } }
  });
  if (g) aviso(`Grupo ${GRUPOS.find(x => x[0] === g)[1].toLowerCase()}`, Object.entries(patch).map(([k, v]) => `${k === "sub" ? "submercado" : k} ${v}`).join(" · "));
};
Q.ouvirVinculo = (wid, el, fn, grupoPadrao = null) => OUVINTES.set(wid, { el, fn, gp: grupoPadrao });
Q.setGrupo = (wid, g) => { VINC.de[wid] = g; salvarVinc(); };
// botão do grupo (canto do cabeçalho, como na Koyfin) e menu das cores
Q.botaoGrupo = (wid, grupoPadrao = null) => {
  const g = Q.grupoDe(wid, grupoPadrao), G = GRUPOS.find(x => x[0] === g);
  return `<button type="button" class="grp ${g ? "com" : ""}" data-grupo="${esc(wid)}" data-gp="${grupoPadrao || ""}" style="--cg:${G ? G[2] : "transparent"}" data-dica="${G ? `Vinculado ao grupo ${G[1].toLowerCase()}: a seleção vale para todos os widgets e telas dessa cor` : "Sem vínculo: clique para ligar a um grupo de cor"}" aria-label="Grupo de vínculo"><i></i></button>`;
};
document.addEventListener("click", e => {
  const b = e.target.closest("[data-grupo]"); if (!b) return;
  e.stopPropagation();
  const wid = b.dataset.grupo, gp = b.dataset.gp || null, atual = Q.grupoDe(wid, gp);
  const m = document.createElement("div"); m.className = "menu-grp";
  m.innerHTML = `<span class="menu-rot">Vincular a</span>${GRUPOS.map(([id, nome, cor]) => `<button type="button" data-g="${id}" aria-pressed="${atual === id}"><i style="background:${cor}"></i>${nome}</button>`).join("")}<button type="button" data-g="" aria-pressed="${!atual}"><i class="vazio"></i>Sem vínculo</button>`;
  document.body.appendChild(m);
  const r = b.getBoundingClientRect(); m.style.left = Math.min(innerWidth - m.offsetWidth - 8, r.left) + "px"; m.style.top = (r.bottom + 6) + "px";
  const fechar = ev => { if (ev && m.contains(ev.target) && !ev.target.closest("[data-g]")) return; m.remove(); document.removeEventListener("click", fechar, true); };
  m.addEventListener("click", ev => { const x = ev.target.closest("[data-g]"); if (!x) return; Q.setGrupo(wid, x.dataset.g || null); const o = OUVINTES.get(wid); if (o && o.el.isConnected) o.fn(); else rerender(); });
  setTimeout(() => document.addEventListener("click", fechar, true));
});
// seletor de submercado (botões, sem <select>)
Q.seletor = (wid, chave, ops, atual, rotulo) => `<span class="seg mini" role="group" aria-label="${esc(rotulo || chave)}">${ops.map(([v, t]) => `<button type="button" data-sel="${esc(wid)}" data-chave="${chave}" data-v="${esc(v)}" aria-pressed="${String(v) === String(atual)}">${t}</button>`).join("")}</span>`;
document.addEventListener("click", e => {
  const b = e.target.closest("[data-sel]"); if (!b) return;
  e.stopPropagation();
  const wid = b.dataset.sel, o = OUVINTES.get(wid);
  Q.selecionar(wid, { [b.dataset.chave]: b.dataset.v }, o ? o.gp : null);
});

/* ---------- tabelas estáveis: toda tabela de dados do #vista ganha um colgroup com larguras em px e layout fixo ----------
   Na primeira vez a largura de cada coluna é medida no layout automático (largura natural + folga para sinal, ▲▼ e um dígito
   a mais) e guardada pela posição da tabela na tela; quando um filtro redesenha a tabela, ela volta com as MESMAS larguras
   (a coluna só cresce se o conteúdo novo não couber). Assim trocar NE por N, a medida ou o período não mexe nas colunas. */
const LARG = new Map();
function colunasDe(t) {
  let nc = 0; for (const r of t.rows) { let s = 0; for (const c of r.cells) s += c.colSpan; if (s > nc) nc = s; }
  const ref = [...t.rows].find(r => r.cells.length === nc && [...r.cells].every(c => c.colSpan === 1));
  return { nc, ref };
}
function chaveTab(t, nc) {
  const anc = t.parentElement.closest("[id], [data-rec], [data-wg]") || $("#vista"), r = rota();
  const nome = anc.id || anc.dataset.rec || anc.dataset.wg || "vista";
  return `${r.tela}/${r.aba || ""}|${nome}|${[...anc.querySelectorAll("table")].indexOf(t)}|${nc}`;
}
const larguraUtil = el => { const cs = getComputedStyle(el); return el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); };
function rolaX(el) { for (let p = el.parentElement; p && p.id !== "vista"; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll") return true; } return false; }
function travarTabela(t) {
  if (!t.isConnected || !t.offsetParent || t.classList.contains("solta")) return;
  if (!t.dataset.trava && getComputedStyle(t).tableLayout === "fixed") return;   // já tem colunas definidas no CSS (curva, cotação, grade do Mercado)
  const { nc, ref } = colunasDe(t); if (!ref || nc < 2) return;
  const k = chaveTab(t, nc), soma = a => a.reduce((x, y) => x + y, 0); let w = LARG.get(k);
  if (!w) {
    const cg0 = t.querySelector("colgroup[data-trava]"); if (cg0) cg0.remove();
    t.classList.remove("fixa"); t.style.tableLayout = "auto"; t.style.minWidth = "";
    const atual = [...ref.cells].map(c => Math.floor(c.getBoundingClientRect().width));   // como está, na largura do cartão
    t.style.width = "auto";
    const nat = [...ref.cells].map(c => Math.ceil(c.getBoundingClientRect().width));     // o que o conteúdo pede (sem quebrar)
    t.style.width = ""; t.style.tableLayout = "";
    const cont = larguraUtil(t.parentElement), hr = nat.map((b, i) => ref.cells[i].classList.contains("num") ? Math.max(12, b * 0.14) : Math.max(16, b * 0.3));
    if (soma(nat) <= cont) {
      // cabe: folga para sinal, ▲▼ e um dígito a mais; se a folga inteira não couber, ela é dividida no que sobra
      const f = Math.min(1, (cont - soma(nat)) / soma(hr)); w = nat.map((b, i) => Math.floor(b + hr[i] * f));
    } else if (t.querySelector("input")) w = atual;   // grades de digitação (curva): ficam como o navegador ajustou ao cartão
    else if (rolaX(t)) w = nat.map((b, i) => Math.floor(b + hr[i]));   // não cabe: rola dentro do cartão, com folga
    else return;                                      // não cabe e não rola: fica no layout automático (sem rolagem na página)
    LARG.set(k, w);
  }
  let cg = t.querySelector("colgroup[data-trava]");
  if (!cg) { cg = document.createElement("colgroup"); cg.dataset.trava = "1"; t.insertBefore(cg, t.firstChild); }
  const pintar = () => { const h = w.map(x => `<col style="width:${x}px">`).join(""); if (cg.innerHTML !== h) cg.innerHTML = h; const tot = soma(w); t.style.minWidth = tot > larguraUtil(t.parentElement) + 1 ? tot + "px" : ""; };
  pintar(); t.classList.add("fixa"); t.dataset.trava = "1";
  // conteúdo novo maior que a coluna guardada: só essa coluna cresce (e só neste caso)
  let cresceu = false;
  for (const r of t.rows) { if (r.cells.length !== nc) continue; [...r.cells].forEach((c, i) => { if (c.querySelector("input")) return; const s = c.scrollWidth, cw = c.clientWidth; if (s > cw) { w[i] += s - cw + 2; cresceu = true; } }); }
  if (cresceu) { LARG.set(k, w); pintar(); }
}
const tabelasDe = n => n.nodeType !== 1 ? [] : n.tagName === "TABLE" ? [n] : n.closest && n.closest("table") ? [n.closest("table")] : [...n.querySelectorAll("table")];
Q.estabilizar = raiz => (raiz ? tabelasDe(raiz) : $$("#vista table")).forEach(travarTabela);
/* valor derivado (placeholder) que não cabe no campo: mostra arredondado ("250" em vez de "250,0") e o completo na dica.
   Vale em qualquer grade estreita (meses abertos com o inspetor ligado, visão Completa); os digitados não mudam. */
const _cv = document.createElement("canvas").getContext("2d");
function caberDerivados(raiz) {
  (raiz || document).querySelectorAll("input.campo.cel").forEach(i => {
    if (i.disabled) return;
    const atual = i.getAttribute("placeholder") || "";
    if (i.dataset.phAj !== atual) { i.dataset.phCheio = atual; }       // placeholder novo vindo do código: guarda o cheio
    const cheio = i.dataset.phCheio || "";
    if (!/^[−-]?[\d.]+,\d+$/.test(cheio)) { i.dataset.phAj = atual; return; }
    const cs = getComputedStyle(i); _cv.font = `400 ${cs.fontSize} ${cs.fontFamily}`;
    const util = i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2;
    const v = Number(cheio.replace(/\./g, "").replace(",", ".").replace("−", "-")), curto = Math.round(v).toLocaleString("pt-BR").replace("-", "−");
    const usar = _cv.measureText(cheio).width <= util ? cheio : curto;
    if (atual !== usar) i.setAttribute("placeholder", usar);
    i.dataset.phAj = usar;
    if (usar !== cheio) i.title = `derivado: ${cheio}`; else if (i.title && i.title.startsWith("derivado:")) i.removeAttribute("title");
  });
}
Q.caberDerivados = caberDerivados;
{ let pend = 0; const agendar = () => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; caberDerivados(document.getElementById("vista")); caberDerivados(document.getElementById("insp")); }); };
  new MutationObserver(agendar).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["placeholder", "class"] });
  addEventListener("resize", agendar); }

new MutationObserver(ms => { const T = new Set(); ms.forEach(m => m.addedNodes.forEach(nd => /^(COL|COLGROUP)$/.test(nd.nodeName) ? 0 : tabelasDe(nd).forEach(t => T.add(t)))); T.forEach(t => { if (t.closest("#vista")) travarTabela(t); }); })
  .observe(document.getElementById("vista") || document.body, { childList: true, subtree: true });
// a fonte (Inter) chega depois do primeiro desenho: mede de novo com ela, antes de qualquer filtro
const remedir = () => { LARG.clear(); $$("#vista table[data-trava]").forEach(t => { delete t.dataset.trava; t.classList.remove("fixa"); t.style.minWidth = ""; const cg = t.querySelector("colgroup[data-trava]"); if (cg) cg.remove(); }); Q.estabilizar(); };
if (document.fonts) { document.fonts.addEventListener("loadingdone", remedir); if (document.fonts.ready) document.fonts.ready.then(remedir); }
document.addEventListener("toggle", e => { if (e.target.open && e.target.closest && e.target.closest("#vista")) e.target.querySelectorAll("table").forEach(travarTabela); }, true);

/* ---------- mira compartilhada: gráficos com o mesmo eixo de tempo na mesma tela ---------- */
const MIRAS = new Set();
function mirar(eixoK, x, origem) { MIRAS.forEach(c => { if (!c.svg.isConnected) { MIRAS.delete(c); return; } if (c.eixo === eixoK) c.marcar(x, c === origem); }); }

/* =====================================================================================================================
   7. GRÁFICOS em SVG (sem biblioteca): linha, faixa, degrau, barras, pilha; legenda com o valor sob a mira
   ===================================================================================================================== */
const NS = "http://www.w3.org/2000/svg";
const S = (pai, tag, at = {}, txt) => { const e = document.createElementNS(NS, tag); for (const k in at) if (at[k] != null) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; pai.appendChild(e); return e; };
Q.S = S;
Q.grafico = function (el, o) {
  el.classList.add("graf");
  // redesenho no lugar: a altura de antes fica reservada enquanto o SVG é refeito (a página não encolhe nem pula a rolagem)
  const h0 = el.offsetHeight; if (h0) el.style.minHeight = h0 + "px";
  el.innerHTML = `<div class="graf-leg"></div><svg role="img" aria-label="${esc(o.titulo || "gráfico")}"></svg>`;
  const svg = el.querySelector("svg"), leg = el.querySelector(".graf-leg");
  const c = { svg, eixo: o.eixo || null, xs: o.xs, marcar: () => { } };
  function desenhar() {
    svg.replaceChildren();
    const w = Math.max(240, Math.round(el.clientWidth || 600)), h = o.h || 200;
    const m = { l: o.ml ?? 44, r: o.mr ?? 10, t: 8, b: 22 };
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`); svg.setAttribute("width", w); svg.setAttribute("height", h);
    const xs = o.xs, N = xs.length, ix = new Map(xs.map((v, i) => [String(v), i]));
    const vals = [];
    o.series.forEach(s => { if (s.tipo === "pilha") return; ["v", "lo", "hi"].forEach(k => (s[k] || []).forEach(v => { if (ok(v)) vals.push(v); })); });
    const pil = o.series.filter(s => s.tipo === "pilha");
    if (pil.length) xs.forEach((_, i) => { let p = 0, q = 0; pil.forEach(s => { const v = s.v[i] || 0; if (v >= 0) p += v; else q += v; }); vals.push(p, q); });
    (o.refs || []).forEach(r => vals.push(r.v));
    if (o.y0 != null) vals.push(o.y0); if (o.y1 != null) vals.push(o.y1);
    if (!vals.length) { S(svg, "text", { x: w / 2, y: h / 2, "text-anchor": "middle", class: "graf-vazio" }, o.vazio || "sem dados no período"); return; }
    const ax = eixo(Math.min(...vals), Math.max(...vals), o.nt || 4);
    const bw = (w - m.l - m.r) / N, x = i => m.l + (i + 0.5) * bw, y = v => m.t + (h - m.t - m.b) * (1 - (v - ax.a) / (ax.b - ax.a));
    const fy = o.fmtY || (v => n(v, Math.abs(ax.b - ax.a) < 5 ? 1 : 0));
    ax.t.forEach(t => { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), class: t === 0 && ax.a < 0 ? "g-zero" : "g-grade" }); S(svg, "text", { x: m.l - 6, y: y(t) + 3.5, "text-anchor": "end", class: "g-eixo" }, fy(t)); });
    const passo = Math.max(1, Math.ceil(N / Math.max(2, Math.floor((w - m.l - m.r) / (o.larguraRot || 58)))));
    xs.forEach((v, i) => { const r = o.rotX ? o.rotX(v, i) : String(v); if (r && (i % passo === 0 || (o.rotSempre && o.rotSempre(v, i)))) S(svg, "text", { x: x(i), y: h - 6, "text-anchor": "middle", class: "g-eixo" }, r); });
    (o.sombras || []).forEach(([a, b, cls]) => { if (ix.has(String(a)) && ix.has(String(b))) S(svg, "rect", { x: x(ix.get(String(a))) - bw / 2, y: m.t, width: (ix.get(String(b)) - ix.get(String(a)) + 1) * bw, height: h - m.t - m.b, class: cls || "g-sombra" }); });
    (o.refs || []).forEach(r => { S(svg, "line", { x1: m.l, x2: w - m.r, y1: y(r.v), y2: y(r.v), class: "g-ref" }); if (r.nome) S(svg, "text", { x: w - m.r - 2, y: y(r.v) - 4, "text-anchor": "end", class: "g-eixo" }, r.nome); });
    // pilha (barras empilhadas positivas e negativas)
    if (pil.length) xs.forEach((_, i) => { let p = 0, q = 0; pil.forEach(s => { const v = s.v[i]; if (!ok(v) || v === 0) return; const a = v >= 0 ? p : q, b = a + v; if (v >= 0) p = b; else q = b;
      S(svg, "rect", { x: x(i) - bw * 0.36, y: y(Math.max(a, b)), width: Math.max(1, bw * 0.72), height: Math.max(0.6, Math.abs(y(a) - y(b))), fill: s.cor, rx: Math.min(2, bw * 0.2), opacity: s.opac }); }); });
    o.series.forEach(s => {
      if (s.tipo === "pilha") return;
      if (s.tipo === "faixa") { let d = "", d2 = ""; const pts = xs.map((_, i) => [i, s.lo[i], s.hi[i]]).filter(p => ok(p[1]) && ok(p[2]));
        if (pts.length) { d = pts.map((p, k) => `${k ? "L" : "M"}${x(p[0]).toFixed(1)},${y(p[2]).toFixed(1)}`).join("") + pts.slice().reverse().map(p => `L${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join("") + "Z"; S(svg, "path", { d, fill: s.cor, opacity: s.opac ?? 0.16, stroke: "none" }); } return; }
      if (s.tipo === "barra") { s.v.forEach((v, i) => { if (!ok(v)) return; S(svg, "rect", { x: x(i) - bw * 0.34, y: y(Math.max(0, v, ax.a)), width: Math.max(1, bw * 0.68), height: Math.max(0.6, Math.abs(y(Math.max(v, ax.a)) - y(Math.max(0, ax.a)))), fill: s.corDe ? s.corDe(v, i) : s.cor, rx: Math.min(2, bw * 0.2), opacity: s.opacDe ? s.opacDe(i) : s.opac }); }); return; }
      if (s.tipo === "degrau") { let d = ""; s.v.forEach((v, i) => { if (ok(v)) d += `M${(x(i) - bw / 2).toFixed(1)},${y(v).toFixed(1)}H${(x(i) + bw / 2).toFixed(1)}`; }); if (d) S(svg, "path", { d, fill: "none", stroke: s.cor, "stroke-width": s.larg || 2 }); return; }
      let d = "", pen = false;
      s.v.forEach((v, i) => { if (!ok(v)) { pen = false; return; } d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`; pen = true; });
      if (d) S(svg, "path", { d, fill: "none", stroke: s.cor, "stroke-width": s.larg || 2, "stroke-dasharray": s.tracejado ? "5 4" : null, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: s.opac });
      if (s.pontos) s.v.forEach((v, i) => { if (ok(v) && (s.pontos === true || s.pontos(i))) S(svg, "circle", { cx: x(i), cy: y(v), r: 3, fill: s.cor, stroke: "var(--surface)", "stroke-width": 1.2 }); });
    });
    const mira = S(svg, "line", { x1: 0, x2: 0, y1: m.t, y2: h - m.b, class: "g-mira", visibility: "hidden" });
    const ponto = S(svg, "g", { visibility: "hidden" });
    const alvo = S(svg, "rect", { x: m.l, y: m.t, width: w - m.l - m.r, height: h - m.t - m.b, class: "g-alvo" });
    const visiveis = o.series.filter(s => s.nome && !s.semLegenda);
    // legenda FIXA: diz o que cada série representa (nunca muda com o cursor); os valores do ponto vão na dica
    leg.innerHTML = (o.legTitulo ? `<span class="leg-x">${esc(o.legTitulo)}</span>` : "") +
      visiveis.map(s => `<span class="leg-s"><i class="${s.tipo === "faixa" ? "faixa" : s.tracejado ? "trac" : s.tipo === "barra" || s.tipo === "pilha" ? "barra" : ""}" style="--c:${s.cor}"></i>${esc(s.nome)}</span>`).join("");
    const valorDe = (s, k) => s.tipo === "faixa" ? (ok(s.lo[k]) && ok(s.hi[k]) ? `${(s.fmt || fy)(s.lo[k])} a ${(s.fmt || fy)(s.hi[k])}` : null) : ok(s.v[k]) ? (s.fmt || (z => n(z, o.casas ?? 1)))(s.v[k]) : null;
    const htmlPonto = i => `<div class="gd-cab">${esc((o.rotDica || o.rotX || String)(xs[i], i))}</div>` +
      visiveis.map(s => { const v = valorDe(s, i); return v == null ? "" : `<div class="gd-l"><i class="${s.tipo === "faixa" ? "faixa" : s.tracejado ? "trac" : s.tipo === "barra" || s.tipo === "pilha" ? "barra" : ""}" style="--c:${s.cor}"></i><span>${esc(s.nome)}</span><b>${v}</b></div>`; }).join("") +
      (o.clique ? `<div class="gd-pe">clique para o detalhe</div>` : "");
    c.marcar = (xv, propria) => {
      const i = xv == null ? null : ix.get(String(xv));
      if (i == null) { mira.setAttribute("visibility", "hidden"); ponto.setAttribute("visibility", "hidden"); if (propria) esconderDica(false); return; }
      mira.setAttribute("x1", x(i)); mira.setAttribute("x2", x(i)); mira.setAttribute("visibility", "visible");
      ponto.replaceChildren(); let topo = h - m.b; o.series.forEach(s => { if (s.tipo === "linha" || !s.tipo) { const v = s.v[i]; if (ok(v)) { S(ponto, "circle", { cx: x(i), cy: y(v), r: 3.2, fill: s.cor, stroke: "var(--surface)", "stroke-width": 1.5 }); topo = Math.min(topo, y(v)); } } });
      ponto.setAttribute("visibility", "visible");
      svg.classList.toggle("mira-alheia", !propria);
      // a dica só aparece no gráfico sob o cursor (nos outros da mira compartilhada, só a linha e os pontos)
      if (propria) { const r = svg.getBoundingClientRect(), k = r.width / w, ax0 = r.left + x(i) * k, ay = r.top + Math.max(m.t, topo) * k;
        mostrarDica({ getBoundingClientRect: () => ({ left: ax0 - 6, right: ax0 + 6, top: ay - 6, bottom: ay + 6, width: 12, height: 12 }) }, htmlPonto(i), DIC.vis); }
    };
    const idx = ev => { const r = svg.getBoundingClientRect(); const px = (ev.clientX - r.left) * (w / r.width); return Math.max(0, Math.min(N - 1, Math.floor((px - m.l) / bw))); };
    alvo.addEventListener("pointermove", ev => { mirar(c.eixo, xs[idx(ev)], c); if (!c.eixo) c.marcar(xs[idx(ev)], true); });
    alvo.addEventListener("pointerleave", () => { if (c.eixo) mirar(c.eixo, null, c); else c.marcar(null); });
    if (o.clique) { alvo.style.cursor = "pointer"; alvo.addEventListener("click", ev => o.clique(xs[idx(ev)], idx(ev))); }
  }
  desenhar(); el.style.minHeight = "";
  if (c.eixo) MIRAS.add(c);
  let rt = null, larg = el.clientWidth;
  const ro = new ResizeObserver(() => { if (!svg.isConnected) { ro.disconnect(); return; } if (Math.abs(el.clientWidth - larg) < 4) return; larg = el.clientWidth; clearTimeout(rt); rt = setTimeout(desenhar, 80); });
  ro.observe(el);
  return c;
};
/* =====================================================================================================================
   8. ROTAS, NAVEGAÇÃO E TELAS DE FUNÇÃO
   - barra lateral que recua (Linear 2026: navegação "alguns pontos mais apagada"); funções pelo nome, sem código à vista;
   - rotas: #mesa · #alertas[/id] · #<função>/<aba> · #item/<id>
   ===================================================================================================================== */
const F = {}, ORDEM = [];
Q.F = F; Q.ORDEM = ORDEM;
const ICO = {
  mesa: '<rect x="2" y="2" width="5" height="5" rx="1.2"/><rect x="9" y="2" width="5" height="5" rx="1.2"/><rect x="2" y="9" width="5" height="5" rx="1.2"/><rect x="9" y="9" width="5" height="5" rx="1.2"/>',
  alertas: '<path d="M2.5 9.5 4 3.5h8l1.5 6"/><path d="M2.5 9.5h3.2l.8 1.5h3l.8-1.5h3.2v3a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z"/>',
  band: '<path d="M3.5 14V2.5"/><path d="M3.5 3h8.5l-1.8 2.8L12 8.5H3.5"/>',
  risk: '<path d="M2 12.5 5.5 8l2.5 2.5L14 4"/><path d="M2 14h12"/>',
  nen: '<path d="M2.5 4.5h11M2.5 11.5h11"/><path d="M5 2.5v4M11 9.5v4"/>',
  hyd: '<path d="M8 2.2c2.6 3.2 4.2 5.4 4.2 7.4a4.2 4.2 0 0 1-8.4 0c0-2 1.6-4.2 4.2-7.4z"/>',
  mkt: '<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M2 6h12M6 6v7.5M10 6v7.5"/>',
  res: '<path d="M3 13.5V3.5a1 1 0 0 1 1-1h6l3 3v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M5.5 8h5M5.5 10.5h3.5"/>',
};
const icone = k => `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true">${ICO[k] || ICO.mesa}</svg>`;
Q.icone = icone;
Q.registrar = def => {
  def.abas = def.abas || []; F[def.id] = def; ORDEM.push(def.id);
  const car = def.carregar || (() => Promise.resolve());
  let p = null;
  def.carregar = () => p || (p = Promise.resolve().then(car).then(v => { def.pronto = true; atualizarContador(); return v; }).catch(e => { p = null; throw e; }));
};
function rota() { const h = decodeURIComponent(location.hash.slice(1)) || "mesa"; const [tela, ...r] = h.split("/"); return { tela, aba: r[0] || null, resto: r.join("/") }; }
Q.rota = rota;
Q.ir = h => { if (location.hash === h || (h === "#mesa" && !location.hash)) render(); else location.hash = h; };
const nomeTela = t => t === "mesa" ? "Mesa" : t === "alertas" ? "Caixa de alertas" : t === "item" ? "Detalhe" : F[t] ? F[t].nome : t;

function desenharNav() {
  const r = rota(), nNao = contarNaoLidos();
  const it = (href, ico, nome, tecla, ativo, extra = "") => `<a class="nav-it ${ativo ? "ativo" : ""}" href="${href}" ${ativo ? 'aria-current="page"' : ""} data-dica="${esc(nome)} · ${tecla}">${icone(ico)}<span>${esc(nome)}</span>${extra}<kbd class="nav-k">${tecla}</kbd></a>`;
  $("#nav").innerHTML = it("#mesa", "mesa", "Mesa", "G 0", r.tela === "mesa") +
    it("#alertas", "alertas", "Caixa de alertas", "G A", r.tela === "alertas", nNao ? `<span class="badge" data-contador>${nNao}</span>` : `<span class="badge vazio" data-contador></span>`) +
    `<span class="nav-sec">Funções</span>` +
    ORDEM.map(id => it("#" + id, F[id].icone || id, F[id].nome, "G " + F[id].tecla, r.tela === id || (r.tela === "item" && r.aba && r.aba.startsWith(id + ":")), F[id].ficticio ? `<span class="nav-fict" data-dica="Dados fictícios">exemplo</span>` : "")).join("");
}
let TOKEN = 0;
async function render() {
  const r = rota(), tk = ++TOKEN, v = $("#vista");
  fecharPeek(); esconderDica(); fecharMenus();
  if (INSP.ctx && r.tela === "alertas") INSP.ctx = null;
  $("#lateral").classList.remove("aberta"); $("#veu").hidden = !$("#paleta").hidden ? false : true;
  desenharNav(); desenharInspetor();
  $("#topo-movel-tit").textContent = nomeTela(r.tela);
  document.title = `${nomeTela(r.tela)} · Quantia · hub estudo`;
  Q.teclaTela = null;
  try {
    if (r.tela === "mesa") await renderMesa(v, tk);
    else if (r.tela === "alertas") {
      if (!ORDEM.every(id => F[id].pronto)) { v.innerHTML = `<div class="carregando"><span></span>Avaliando as regras de alerta…</div>`; await Promise.allSettled(ORDEM.map(id => F[id].carregar())); if (tk !== TOKEN) return; }
      renderAlertas(v, r.resto || null);
    }
    else if (r.tela === "item") await renderPagina(v, r.resto, tk);
    else if (F[r.tela]) await renderFuncao(v, F[r.tela], r.aba, tk);
    else { v.innerHTML = `<div class="cab"><h1>Tela não encontrada</h1></div><p><a href="#mesa">Voltar para a Mesa</a></p>`; }
  } catch (e) { console.error(e); if (tk === TOKEN) v.insertAdjacentHTML("beforeend", `<div class="erro">Erro ao montar a tela: ${esc(e.message)}</div>`); }
  if (PAREDE.ativo) document.body.classList.add("parede");
  if (tk === TOKEN) marcarAtivo();
}
Q.render = render;
function rerender() { render(); }

async function renderFuncao(v, f, abaId, tk) {
  // aba que saiu (ex.: #nen/descolamento): o endereço antigo leva à aba que ficou com o conteúdo, sem criar entrada no histórico
  if (abaId && f.apelidos && f.apelidos[abaId]) { abaId = f.apelidos[abaId]; history.replaceState(null, "", `#${f.id}/${abaId}`); }
  const a =f.abas.find(x => x.id === abaId) || f.abas[0];
  v.innerHTML = `<header class="cab">
      <div class="cab-l"><nav class="migalha" aria-label="Caminho"><a href="#mesa">Mesa</a><span aria-hidden="true">›</span><span>${esc(f.nome)}</span></nav>
        <h1>${esc(f.nome)}${f.ficticio ? ` <span class="selo-fict" data-dica="Mercado e Research não existem no app: dados gerados no navegador, com semente fixa">dados fictícios</span>` : ""}</h1>
        <p class="perg">${esc(f.pergunta || "")}</p></div>
      <div class="cab-r" id="cab-r"></div></header>
    <div class="seg abas" role="tablist" aria-label="Abas de ${esc(f.nome)}">${f.abas.map(x => `<a role="tab" href="#${f.id}/${x.id}" aria-selected="${x === a}">${esc(x.nome)}</a>`).join("")}</div>
    <section class="tela" id="tela" aria-live="polite"><div class="carregando"><span></span>Carregando os dados de ${esc(f.nome)}…</div></section>`;
  try { await f.carregar(); } catch (e) { if (tk === TOKEN) $("#tela").innerHTML = `<div class="erro">${esc(e.message)}</div>`; return; }
  if (tk !== TOKEN) return;
  if (f.frescor) $("#cab-r").innerHTML = f.frescor();
  const el = $("#tela");
  const ctx = { id: f.id, aba: a.id, el, remontar: () => montar() };
  async function montar() { try { el.innerHTML = ""; await a.montar(el, ctx); } catch (e) { console.error(e); el.innerHTML = `<div class="erro">Erro em ${esc(a.nome)}: ${esc(e.message)}</div>`; } }
  await montar();
  if (Q.aposMontar) { const fn = Q.aposMontar; Q.aposMontar = null; try { fn(); } catch (e) { console.warn(e); } }
}

async function garantirItem(id) {
  if (ITENS.has(id)) return true;
  const fid = id.split(":")[0], f = F[fid];
  if (!f) return false;
  await f.carregar();
  const oculto = () => { const d = document.createElement("div"); d.style.display = "none"; document.body.appendChild(d); return d; };
  for (const a of f.abas) { const d = oculto(); try { await a.montar(d, { id: fid, aba: a.id, el: d, remontar() { } }); } catch (e) { } d.remove(); if (ITENS.has(id)) return true; }
  // itens que só existem nos widgets da Mesa (ex.: a diferença mercado × research)
  for (const w of f.widgets || []) { const d = oculto(); try { w.montar(d, { wid: "oculto:" + w.id, gp: null, el: d, tam: w.tam, id: w.id, acoes() { }, pe() { }, remontar() { } }); } catch (e) { } d.remove(); if (ITENS.has(id)) return true; }
  return ITENS.has(id);
}
async function renderPagina(v, id, tk) {
  v.innerHTML = `<div class="carregando"><span></span>Abrindo o item…</div>`;
  const okk = await garantirItem(id); if (tk !== TOKEN) return;
  const def = ITENS.get(id);
  if (!okk || !def) { v.innerHTML = `<header class="cab"><h1>Item não encontrado</h1></header><p><a href="#mesa">Voltar para a Mesa</a></p>`; return; }
  const fid = id.split(":")[0], d = typeof def.dados === "function" ? def.dados() : def.dados;
  const resumo = valorDe(def, "resumo"), origem = valorDe(def, "origem");
  v.innerHTML = `<header class="cab"><div class="cab-l"><nav class="migalha" aria-label="Caminho"><a href="#mesa">Mesa</a><span aria-hidden="true">›</span>${F[fid] ? `<a href="#${fid}">${esc(F[fid].nome)}</a><span aria-hidden="true">›</span>` : ""}<span>${esc(def.titulo)}</span></nav>
      <h1>${esc(def.titulo)}</h1><p class="perg">Página inteira do item: o número, a tabela e de onde ele vem. <kbd>Esc</kbd> volta.</p></div><div class="cab-r">${def.quando || ""}</div></header>
    <div class="pagina">
      <section class="cartao pg-resumo">${def.valor ? `<div class="pg-val">${def.valor}</div>` : ""}
        ${def.rota ? `<p><a class="btn" href="${def.rota}">Abrir na função ${icone("mesa")}</a></p>` : ""}
        <div class="pg-corpo">${corpoDados(def, d, resumo, true).replace('class="painel-graf"', 'class="pg-graf"').replace('data-acao="csv"', 'id="pg-csv"')}</div></section>
      <section class="cartao"><div class="cartao-cab"><h2>Origem e cálculo</h2></div><div class="origem">${origem || "—"}</div></section>
    </div>`;
  posDados(v, def, "pagina");
  const b = $("#pg-csv"); if (b) b.onclick = () => baixar(`${id.replace(/[^\w]+/g, "-")}.csv`, csvItem(def));
  Q.teclaTela = e => { if (e.key === "Escape") { if (history.length > 1) history.back(); else Q.ir(def.rota || "#mesa"); return true; } return false; };
}

/* =====================================================================================================================
   9. MESA DE WIDGETS · a tela principal do trader: cada função vira UM widget interativo (Koyfin: widgets com grupo de
      cor; Grafana: grade de 12 colunas, rodapé com o estado). Detalhe sempre na página da própria função ("abrir ›").
      - grade de 12 colunas (8 ou 16 em Personalizar); tamanhos P 3 · M 4 · G 6 · GG 8 colunas;
      - widget = cabeçalho de uma linha (vínculo por cor, nome, atalho, ações curtas, "abrir ›") + corpo interativo +
        rodapé com o frescor do dado e o estado (Normal, Atenção, Alerta, Sem dados) num filete lateral;
      - clique num número = o mesmo detalhe em camadas das telas (dica, Espaço, inspetor ou prévia, Enter = página);
      - o widget "Alertas" saiu: o inspetor (I) mostra a lista ao vivo.
   ===================================================================================================================== */
const CH_MESA = "quantia-14.mesa";
const TAMS = { P: 3, M: 4, G: 6, GG: 8 }, NOME_TAM = { P: "pequeno", M: "médio", G: "grande", GG: "muito grande" };
const COLS = [8, 12, 16];
const copia = o => JSON.parse(JSON.stringify(o));
const MESA_PAD = { v: 2, cols: 12, ordem: null, ocultos: [], tam: {} };
// o widget "Alertas" saiu da Mesa (o inspetor cumpre o papel): tira o id dos layouts salvos sem erro
const ID_AL = "casca.alertas";
function tirarWidgetAlertas(cfg) {
  if (!cfg || typeof cfg !== "object") return { tinha: false, visivel: false };
  const oc = Array.isArray(cfg.ocultos) ? cfg.ocultos : [], or = Array.isArray(cfg.ordem) ? cfg.ordem : [], tm = cfg.tam && typeof cfg.tam === "object" ? cfg.tam : {};
  const tinha = oc.includes(ID_AL) || or.includes(ID_AL) || ID_AL in tm, visivel = tinha && !oc.includes(ID_AL);
  if (Array.isArray(cfg.ocultos)) cfg.ocultos = oc.filter(x => x !== ID_AL);
  if (Array.isArray(cfg.ordem)) cfg.ordem = or.filter(x => x !== ID_AL);
  if (cfg.tam && typeof cfg.tam === "object") delete cfg.tam[ID_AL];
  return { tinha, visivel };
}
const cfgValida = c => !!c && c.v === 2 && COLS.includes(c.cols) && Array.isArray(c.ocultos) && !!c.tam && typeof c.tam === "object" && !Array.isArray(c.tam) && (c.ordem == null || Array.isArray(c.ordem));
// formato antigo (blocos stat: 2 a 4 colunas, altura, "ocultar sem dado") → volta ao padrão novo, sem erro e sem perder os nomes
const MESA_ST = (() => {
  const s = ls.json(CH_MESA) || {}, antigo = !!s.atual && !cfgValida(s.atual);
  const layouts = (Array.isArray(s.layouts) ? s.layouts : []).filter(l => l && typeof l.nome === "string" && !(l.auto && !cfgValida(l.cfg)))
    .map(l => cfgValida(l.cfg) ? l : { nome: l.nome, salvo_em: l.salvo_em || null, cfg: copia(MESA_PAD), migrado: true });
  const migrou = antigo || layouts.some(l => l.migrado && !(s.layouts || []).some(x => x && x.migrado && x.nome === l.nome));
  const st = { atual: cfgValida(s.atual) ? { ...copia(MESA_PAD), ...s.atual } : copia(MESA_PAD), layouts, ativo: antigo ? null : s.ativo || null, migrou };
  const tirados = [tirarWidgetAlertas(st.atual), ...st.layouts.map(l => tirarWidgetAlertas(l.cfg))];
  st.alertasSaiu = tirados[0].visivel;
  if (migrou || tirados.some(t => t.tinha)) ls.setJson(CH_MESA, { atual: st.atual, layouts: st.layouts, ativo: st.ativo });
  return st;
})();
const salvarMesa = () => ls.setJson(CH_MESA, { atual: MESA_ST.atual, layouts: MESA_ST.layouts, ativo: MESA_ST.ativo });
const ESTADOS = { ok: "Normal", atencao: "Atenção", alerta: "Alerta", semdados: "Sem dados" };
Q.ESTADOS = ESTADOS;
function todosWidgets() {
  const L = [];
  ORDEM.forEach(fid => (F[fid].widgets || []).forEach(w => L.push({ ...w, id: fid + "." + w.id, fid, rota: w.rota || "#" + fid })));
  return L.sort((a, b) => (a.ordem ?? 50) - (b.ordem ?? 50));
}
function ordemWidgets() {
  const L = todosWidgets(), ids = L.map(w => w.id), o = (MESA_ST.atual.ordem || []).filter(id => ids.includes(id));
  return [...o, ...ids.filter(id => !o.includes(id))].map(id => L.find(w => w.id === id));
}
const tamDe = w => (TAMS[MESA_ST.atual.tam[w.id]] ? MESA_ST.atual.tam[w.id] : w.tam || "M");
const spanDe = w => Math.min(TAMS[tamDe(w)], MESA_ST.atual.cols);
async function renderMesa(v, tk) {
  const hoje = HOJE.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }), salvos = MESA_ST.layouts.filter(l => !l.auto);
  v.innerHTML = `<header class="cab mesa-cab"><div class="cab-l"><h1>Mesa</h1><p class="perg">${esc(hoje)}${MESA_ST.ativo ? ` · layout <b>${esc(MESA_ST.ativo)}</b>` : ""} · <span id="mesa-nota"></span></p></div>
      <div class="cab-r">${salvos.length ? `<span class="seg mini" role="group" aria-label="Layouts salvos">${salvos.slice(0, 4).map(l => `<button type="button" data-layout="${esc(l.nome)}" aria-pressed="${MESA_ST.ativo === l.nome}">${esc(l.nome)}</button>`).join("")}</span>` : ""}
        <button type="button" class="btn" id="btn-pers" data-dica="Widgets, tamanhos, colunas da grade e layouts salvos · tecla E">Personalizar <kbd>E</kbd></button></div></header>
    <div class="mesa-caixa"><div class="mesa" id="mesa-grade"></div></div>`;
  $("#btn-pers").onclick = abrirEdicao;
  $$("[data-layout]", v).forEach(b => b.onclick = () => usarLayout(b.dataset.layout));
  await montarWidgets($("#mesa-grade"), tk);
  if (MESA_ST.migrou && tk === TOKEN) { MESA_ST.migrou = false; aviso("Mesa em widgets", "o layout salvo no formato antigo (blocos) voltou ao padrão novo"); }
  if (MESA_ST.alertasSaiu && tk === TOKEN) { MESA_ST.alertasSaiu = false; aviso("O widget de Alertas saiu da Mesa", "os alertas ficam no inspetor, à direita (tecla I)"); }
  marcarAtivo();
}
async function montarWidgets(box, tk) {
  const cfg = MESA_ST.atual, L = ordemWidgets().filter(w => !cfg.ocultos.includes(w.id));
  box.style.setProperty("--cols", cfg.cols);
  box.innerHTML = L.length ? L.map(cascaWidget).join("") : `<p class="fraco mesa-vazia">Nenhum widget visível. Personalizar (tecla E) mostra os widgets.</p>`;
  await Promise.all(L.map(async w => {
    const el = box.querySelector(`[data-wg="${CSS.escape(w.id)}"]`); if (!el) return;
    try { if (w.fid) await F[w.fid].carregar(); } catch (e) { erroWidget(el, e); return; }
    if (tk != null && tk !== TOKEN) return;
    if (el.isConnected) montarWidget(el, w);
  }));
  notaMesa();
}
function notaMesa() {
  const nota = $("#mesa-nota"); if (!nota) return;
  const vis = $$("#mesa-grade .wg").length, oc = MESA_ST.atual.ocultos.filter(id => todosWidgets().some(w => w.id === id)).length;
  nota.innerHTML = `${vis} widgets${oc ? ` · ${oc} ${oc === 1 ? "oculto" : "ocultos"} em Personalizar` : ""}`;
}
function cascaWidget(w) {
  const f = w.fid ? F[w.fid] : null, tecla = f ? String(f.tecla) : "A";
  return `<article class="wg" data-wg="${esc(w.id)}" data-tam="${tamDe(w)}" style="--s:${spanDe(w)}" aria-label="${esc(w.nome)}">
    <header class="wg-cab"><span class="wg-grp"></span><h2 class="wg-tit">${esc(w.nome)}</h2>
      <kbd class="wg-k" data-dica="${f ? `${esc(f.nome)}: tecla ${tecla} ou G ${tecla}, fora dos campos` : "Caixa de alertas: tecla A ou G A"}">${f ? tecla : "A"}</kbd>
      ${f && f.ficticio ? `<span class="selo-fict mini" data-dica="${esc(f.nome)} não existe no app: dados gerados no navegador, com semente fixa">dados fictícios</span>` : ""}
      <span class="wg-acoes"></span><a class="wg-abrir" href="${esc(w.rota)}" data-dica="Abrir a página ${f ? "de " + esc(f.nome) : "da caixa de alertas"} para o detalhe completo">abrir ›</a></header>
    <div class="wg-corpo"><div class="wg-esq"></div><div class="wg-esq curta"></div></div>
    <footer class="wg-pe"></footer></article>`;
}
function montarWidget(el, w) {
  const wid = "mesa:" + w.id, gp = w.grupo || null, corpo = $(".wg-corpo", el), acoes = $(".wg-acoes", el), pe = $(".wg-pe", el);
  $(".wg-grp", el).innerHTML = w.grupo !== undefined ? Q.botaoGrupo(wid, gp) : "";
  const ctx = { wid, gp, el, tam: tamDe(w), id: w.id, acoes: html => { acoes.innerHTML = html || ""; }, pe: o => rodapeWidget(el, pe, o), remontar: () => montarWidget(el, w) };
  acoes.innerHTML = "";
  try { corpo.innerHTML = ""; w.montar(corpo, ctx); } catch (e) { console.error(e); erroWidget(el, e); }
  if (w.grupo !== undefined) Q.ouvirVinculo(wid, el, () => { if (el.isConnected) montarWidget(el, w); }, gp);
}
function rodapeWidget(el, pe, o = {}) {
  const fr = o.quando ? frescor(o.quando.data, o.quando.prazo || 0, o.quando.rotulo || "Dado") : null, est = o.estado || "ok";
  ["ok", "atencao", "alerta", "semdados"].forEach(k => el.classList.toggle("est-" + k, k === est));
  el.classList.toggle("velho", !!(fr && fr.velho));
  pe.innerHTML = `${fr ? fr.html : `<span class="fr sem">sem data</span>`}${o.nota ? `<span class="wg-nota">${o.nota}</span>` : ""}<span class="estado e-${est}" data-dica="${esc(o.estadoTxt || ESTADOS[est])}"><i></i>${ESTADOS[est]}</span>`;
}
function erroWidget(el, e) {
  const c = $(".wg-corpo", el); if (c) c.innerHTML = `<p class="wg-erro">${Q.ausente(e.message)} ${esc(e.message)}</p>`;
  const p = $(".wg-pe", el); if (p) rodapeWidget(el, p, { estado: "semdados", estadoTxt: "Sem dados: " + e.message });
}
/* ---------- personalizar: painel lateral contextual (Grafana), sem sair da Mesa ---------- */
function abrirEdicao() {
  if (rota().tela !== "mesa") { Q.ir("#mesa"); setTimeout(abrirEdicao, 300); return; }
  fecharPeek();
  const e = $("#edicao"), cfg = MESA_ST.atual, L = ordemWidgets(), pc = paredeCfg();
  e.hidden = false; document.body.classList.add("com-painel");
  const telas = [["mesa", "Mesa"], ["alertas", "Caixa de alertas"], ...ORDEM.map(id => [id, F[id].nome])];
  const visiveis = c => todosWidgets().filter(w => !c.ocultos.includes(w.id)).length;
  e.innerHTML = `<div class="painel-cab"><div class="painel-tit"><span class="painel-rot">Mesa</span><h2>Personalizar</h2></div>
      <div class="painel-acoes"><button type="button" class="ico-btn" data-ed="fechar" data-dica="Fechar · Esc" aria-label="Fechar"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button></div></div>
    <div class="painel-corpo ed">
      <section><h3>Widgets</h3><p class="fraco ed-topo">Mostrar ou esconder, ordenar e o tamanho de cada um: P 3, M 4, G 6 e GG 8 colunas da grade.</p>
        <ul class="ed-lista ed-wg">${L.map((w, i) => `<li><label class="chave"><input type="checkbox" data-ed="mostrar" data-v="${esc(w.id)}" ${cfg.ocultos.includes(w.id) ? "" : "checked"}><span>${esc(w.nome)}<small>${esc(w.fid ? F[w.fid].nome : "Casca")}${w.opcional ? " · opcional" : ""}</small></span></label>
          <span class="ed-ord"><span class="seg mini" role="group" aria-label="Tamanho de ${esc(w.nome)}">${Object.keys(TAMS).map(t => `<button type="button" data-ed="tam" data-w="${esc(w.id)}" data-v="${t}" aria-pressed="${tamDe(w) === t}" data-dica="${NOME_TAM[t]}: ${TAMS[t]} colunas">${t}</button>`).join("")}</span>
            <button type="button" class="ico-btn" data-ed="sobe" data-v="${esc(w.id)}" ${i === 0 ? "disabled" : ""} aria-label="Subir ${esc(w.nome)}">↑</button><button type="button" class="ico-btn" data-ed="desce" data-v="${esc(w.id)}" ${i === L.length - 1 ? "disabled" : ""} aria-label="Descer ${esc(w.nome)}">↓</button></span></li>`).join("")}</ul></section>
      <section><h3>Colunas da grade</h3><span class="seg">${COLS.map(c => `<button type="button" data-ed="cols" data-v="${c}" aria-pressed="${cfg.cols === c}">${c}</button>`).join("")}</span>
        <p class="fraco">12 é o padrão (cabe em 1600 × 950). Com 16, mais widgets por linha numa tela larga; com 8, cada um fica mais largo. Em telas estreitas a grade passa a 2 colunas e, no celular, a uma.</p></section>
      <section><h3>Layouts salvos</h3>
        <div class="ed-salvar"><input type="text" id="ed-nome" placeholder="Nome, ex.: Abertura" maxlength="28" aria-label="Nome do layout"><button type="button" class="btn prim" data-ed="salvar">Salvar</button></div>
        <ul class="ed-layouts">${MESA_ST.layouts.length ? MESA_ST.layouts.map(l => `<li class="${MESA_ST.ativo === l.nome ? "ativo" : ""}"><span><b>${esc(l.nome)}</b><small>${l.auto ? "guardado sozinho antes da troca · " : ""}${l.migrado ? "formato antigo: voltou ao padrão · " : ""}${l.salvo_em ? dh(l.salvo_em) + " · " : ""}${l.cfg.cols} colunas · ${visiveis(l.cfg)} widgets</small></span>
          <span><button type="button" class="btn mini" data-ed="usar" data-v="${esc(l.nome)}">Usar</button><button type="button" class="ico-btn" data-ed="apagar" data-v="${esc(l.nome)}" aria-label="Excluir o layout ${esc(l.nome)}" data-dica="Excluir">×</button></span></li>`).join("") : `<li class="fraco">Nenhum layout salvo ainda.</li>`}</ul>
        <button type="button" class="btn" data-ed="padrao">Restaurar o padrão</button>
        <p class="fraco">Trocar ou restaurar nunca apaga o que estava na tela: o layout anterior fica guardado como “Anterior”.</p></section>
      <section><h3>Modo parede</h3><p class="fraco">Telas que giram na parede (tecla P; Esc sai).</p>
        <ul class="ed-lista">${telas.map(([id, nome]) => `<li><label class="chave"><input type="checkbox" data-ed="parede" data-v="${id}" ${pc.telas.includes(id) ? "checked" : ""}><span>${esc(nome)}</span></label></li>`).join("")}</ul>
        <span class="seg">${[15, 30, 60].map(s => `<button type="button" data-ed="pseg" data-v="${s}" aria-pressed="${pc.seg === s}">${s} s</button>`).join("")}</span></section>
    </div>`;
  const nome = $("#ed-nome"); nome.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); salvarLayout(nome.value); } });
}
function fecharEdicao() { const e = $("#edicao"); if (e && !e.hidden) { e.hidden = true; document.body.classList.remove("com-painel"); } }
Q.abrirEdicao = abrirEdicao;
function mudouMesa(redesenhar = true) { MESA_ST.ativo = null; salvarMesa(); if (rota().tela === "mesa" && redesenhar) { const m = $("#mesa-grade"); if (m) montarWidgets(m, TOKEN); } }
function guardarAnterior() {
  MESA_ST.layouts = MESA_ST.layouts.filter(l => !l.auto);
  const igual = MESA_ST.layouts.some(l => JSON.stringify(l.cfg) === JSON.stringify(MESA_ST.atual));
  if (!igual) MESA_ST.layouts.push({ nome: "Anterior", auto: true, salvo_em: isoHora(new Date()), cfg: copia(MESA_ST.atual) });
}
function salvarLayout(nome) {
  nome = (nome || "").trim(); if (!nome) { $("#ed-nome").focus(); return; }
  MESA_ST.layouts = MESA_ST.layouts.filter(l => l.nome.toLowerCase() !== nome.toLowerCase());
  MESA_ST.layouts.push({ nome, salvo_em: isoHora(new Date()), cfg: copia(MESA_ST.atual) });
  MESA_ST.ativo = nome; salvarMesa(); aviso("Layout salvo", nome); abrirEdicao(); const r = rota(); if (r.tela === "mesa") renderMesa($("#vista"), TOKEN).then(() => abrirEdicao());
}
function usarLayout(nome) {
  const l = MESA_ST.layouts.find(x => x.nome === nome); if (!l) return;
  const cfgNova = cfgValida(l.cfg) ? copia(l.cfg) : copia(MESA_PAD);
  if (!l.auto) guardarAnterior(); else MESA_ST.layouts = MESA_ST.layouts.filter(x => x !== l).concat(JSON.stringify(l.cfg) !== JSON.stringify(MESA_ST.atual) ? [{ nome: "Anterior", auto: true, salvo_em: isoHora(new Date()), cfg: copia(MESA_ST.atual) }] : []);
  MESA_ST.atual = { ...copia(MESA_PAD), ...cfgNova }; MESA_ST.ativo = l.auto ? null : nome; salvarMesa();
  aviso("Layout em uso", nome);
  const aberto = !$("#edicao").hidden;
  if (rota().tela === "mesa") renderMesa($("#vista"), ++TOKEN).then(() => { if (aberto) abrirEdicao(); }); else Q.ir("#mesa");
}
Q.usarLayout = usarLayout; Q.salvarLayout = salvarLayout; Q.MESA = MESA_ST;
document.addEventListener("click", ev => {
  const b = ev.target.closest("#edicao [data-ed]"); if (!b || b.tagName === "INPUT") return;
  const cfg = MESA_ST.atual, k = b.dataset.ed, v = b.dataset.v;
  if (k === "fechar") return fecharEdicao();
  if (k === "cols") { cfg.cols = +v; mudouMesa(); }
  else if (k === "tam") { cfg.tam[b.dataset.w] = v; mudouMesa(); }
  else if (k === "sobe" || k === "desce") { const ids = ordemWidgets().map(x => x.id), i = ids.indexOf(v), j = i + (k === "sobe" ? -1 : 1); if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; cfg.ordem = ids; mudouMesa(); }
  else if (k === "salvar") return salvarLayout($("#ed-nome").value);
  else if (k === "usar") return usarLayout(v);
  else if (k === "apagar") { MESA_ST.layouts = MESA_ST.layouts.filter(l => l.nome !== v); if (MESA_ST.ativo === v) MESA_ST.ativo = null; salvarMesa(); }
  else if (k === "padrao") { guardarAnterior(); MESA_ST.atual = copia(MESA_PAD); mudouMesa(); aviso("Mesa restaurada", "o layout anterior ficou guardado"); }
  else if (k === "pseg") { const pc = paredeCfg(); pc.seg = +v; ls.setJson(CH_PAREDE, pc); }
  else return;
  abrirEdicao();
});
document.addEventListener("change", ev => {
  const b = ev.target.closest("#edicao input[type=checkbox][data-ed]"); if (!b) return;
  const cfg = MESA_ST.atual, k = b.dataset.ed, v = b.dataset.v;
  if (k === "mostrar") { cfg.ocultos = b.checked ? cfg.ocultos.filter(x => x !== v) : [...cfg.ocultos, v]; mudouMesa(); }
  else if (k === "parede") { const pc = paredeCfg(); pc.telas = b.checked ? [...new Set([...pc.telas, v])] : pc.telas.filter(x => x !== v); ls.setJson(CH_PAREDE, pc); }
});

/* =====================================================================================================================
   10. CAIXA DE ALERTAS (Linear Inbox em split view + estados do Grafana Alerting)
   - estados: Disparado, Pendente, Recuperando, Sem dados (ícone + texto, nunca só cor);
   - ações de uma tecla: U lida/não lida, S silenciar até…, Enter abrir na função; J/K ou setas percorrem;
   - agrupar por função, submercado ou estado; contador no topo só com os não lidos e não silenciados.
   ===================================================================================================================== */
const ALE = {
  disparado: { nome: "Disparado", ico: '<svg class="al-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2 14.5 13.5h-13z" class="cheio"/><path d="M8 6.5v3.2M8 11.6v.1" class="corte"/></svg>', txt: "A condição foi atingida e confirmada." },
  pendente: { nome: "Pendente", ico: '<svg class="al-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.8"/><path d="M8 2.2a5.8 5.8 0 0 1 0 11.6z" class="cheio"/></svg>', txt: "A condição apareceu, mas ainda falta confirmar (publicação oficial, média de vários meses)." },
  recuperando: { nome: "Recuperando", ico: '<svg class="al-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7"/><path d="M11.8 1.8v2.8H9"/></svg>', txt: "Esteve disparado e voltou ao normal; fica aqui até confirmar que não volta." },
  semdados: { nome: "Sem dados", ico: '<svg class="al-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.8"/><path d="m4 12 8-8"/></svg>', txt: "O dado que a regra avalia não chegou ou está velho: não é o mesmo que normal." },
};
Q.ALE = ALE;
const CH_AL = "quantia-14.alertas";
const ALST = (() => { const s = ls.json(CH_AL) || {}; return { lidos: s.lidos || {}, silencio: s.silencio || {} }; })();
const salvarAl = () => ls.setJson(CH_AL, ALST);
const VIVOS = [];
const UIAL = { filtro: "todos", grupo: "funcao", silenciados: false, sel: null };
function alertasTodos() {
  const L = [];
  ORDEM.forEach(id => { const f = F[id]; if (!f.alertas || !f.pronto) return; try { f.alertas().forEach(a => L.push({ ...a, func: id })); } catch (e) { console.warn(id, e); } });
  L.push(...VIVOS);
  const agora = isoHora(new Date());
  return L.map(a => ({ ...a, lido: !!ALST.lidos[a.id], silencio: ALST.silencio[a.id] && ALST.silencio[a.id] > agora ? ALST.silencio[a.id] : null }))
    .sort((a, b) => (b.desde || "").localeCompare(a.desde || ""));
}
function alertasAtivos() { return alertasTodos().filter(a => !a.silencio); }
function contarNaoLidos() { return alertasAtivos().filter(a => !a.lido).length; }
Q.alertas = alertasTodos;
function atualizarContador() {
  const c = contarNaoLidos();
  $$("[data-contador]").forEach(b => { b.textContent = c || ""; b.classList.toggle("vazio", !c); });
  if (mostraAlertas()) desenharAlertasInsp();
  desenharFaixa();
}
Q.atualizarContador = atualizarContador;
const SUBN = { SE: "SE/CO", S: "Sul", NE: "Nordeste", N: "Norte" };
function renderAlertas(v, selId) {
  const todos = alertasTodos(), vis = todos.filter(a => (UIAL.silenciados || !a.silencio) && (UIAL.filtro === "todos" || a.estado === UIAL.filtro));
  const cont = k => todos.filter(a => !a.silencio && (k === "todos" || a.estado === k)).length;
  if (selId && !vis.some(a => a.id === selId)) selId = null;
  UIAL.sel = selId || (UIAL.sel && vis.some(a => a.id === UIAL.sel) ? UIAL.sel : (vis[0] && vis[0].id) || null);
  const chave = a => UIAL.grupo === "funcao" ? (F[a.func] ? F[a.func].nome : a.func) : UIAL.grupo === "sub" ? (a.sub ? SUBN[a.sub] || a.sub : "Sem submercado (SIN ou geral)") : ALE[a.estado].nome;
  const grupos = []; vis.forEach(a => { const k = chave(a); let g = grupos.find(x => x.k === k); if (!g) grupos.push(g = { k, L: [] }); g.L.push(a); });
  const nNao = contarNaoLidos(), nSil = todos.filter(a => a.silencio).length;
  v.innerHTML = `<header class="cab"><div class="cab-l"><h1>Caixa de alertas</h1><p class="perg"><b>${nNao}</b> não ${nNao === 1 ? "lido" : "lidos"}${nSil ? ` · ${nSil} ${nSil === 1 ? "silenciado" : "silenciados"}` : ""} · regras avaliadas sobre os dados de cada função; um aviso de exemplo chega a cada ${Math.round(INTERVALO / 1000)} s</p></div>
      <div class="cab-r"><span class="rot-seg">Agrupar por</span>${[["funcao", "Função"], ["sub", "Submercado"], ["estado", "Estado"]].map(([k, t]) => `<button type="button" class="chip" data-algrupo="${k}" aria-pressed="${UIAL.grupo === k}">${t}</button>`).join("")}</div></header>
    <div class="al-filtros"><span class="seg" role="tablist" aria-label="Estado">${[["todos", "Todos"], ...Object.entries(ALE).map(([k, x]) => [k, x.nome])].map(([k, t]) => `<button type="button" role="tab" data-alfiltro="${k}" aria-selected="${UIAL.filtro === k}">${k !== "todos" ? ALE[k].ico : ""}${t} <span class="cnt">${cont(k)}</span></button>`).join("")}</span>
      <label class="chave"><input type="checkbox" id="al-sil" ${UIAL.silenciados ? "checked" : ""}><span>Mostrar silenciados</span></label></div>
    <div class="caixa">
      <div class="caixa-lista" role="listbox" aria-label="Alertas">${grupos.length ? grupos.map(g => `<div class="al-grupo"><h3>${esc(g.k)} <span class="cnt">${g.L.length}</span></h3>${g.L.map(a => linhaAlerta(a)).join("")}</div>`).join("") : `<p class="fraco vazio-caixa">Nada aqui. ${UIAL.filtro !== "todos" ? "Tente outro estado." : ""}</p>`}</div>
      <div class="caixa-ctx" id="al-ctx" aria-live="polite"></div>
    </div>`;
  desenharCtx(todos.find(a => a.id === UIAL.sel));
  $$("[data-alfiltro]", v).forEach(b => b.onclick = () => { UIAL.filtro = b.dataset.alfiltro; renderAlertas(v); });
  $$("[data-algrupo]", v).forEach(b => b.onclick = () => { UIAL.grupo = b.dataset.algrupo; renderAlertas(v); });
  $("#al-sil").onchange = e => { UIAL.silenciados = e.target.checked; renderAlertas(v); };
  $$("[data-al]", v).forEach(b => b.onclick = () => selecionarAlerta(b.dataset.al));
  Q.teclaTela = teclasAlertas;
}
function linhaAlerta(a) {
  return `<button type="button" class="al-lin e-${a.estado} ${a.lido ? "" : "nao-lido"} ${a.silencio ? "silenciado" : ""}" role="option" data-al="${esc(a.id)}" aria-selected="${a.id === UIAL.sel}">
    <span class="al-est e-${a.estado}">${ALE[a.estado].ico}<span>${ALE[a.estado].nome}</span></span>
    <span class="al-tit">${esc(a.titulo)}</span>
    <span class="al-meta">${esc(F[a.func] ? F[a.func].nome : a.func)}${a.sub ? " · " + esc(a.sub === "SE" ? "SE/CO" : a.sub) : ""}${a.ficticio ? " · exemplo" : ""} · ${a.silencio ? "silenciado até " + dh(a.silencio) : a.desde ? relTempo(a.desde) : ""}</span></button>`;
}
function relTempo(iso) { const f = frescor(iso, 0); return f.hoje ? (hm(iso) ? "hoje " + hm(iso) : "hoje") : `${dataBr(iso.slice(0, 10))} · ${f.rel}`; }
function selecionarAlerta(id) {
  UIAL.sel = id;
  $$(".al-lin").forEach(b => b.setAttribute("aria-selected", String(b.dataset.al === id)));
  const a = alertasTodos().find(x => x.id === id); desenharCtx(a);
  const b = $(`.al-lin[data-al="${CSS.escape(id)}"]`); if (b) { b.scrollIntoView({ block: "nearest" }); if (innerWidth < 900) $("#al-ctx").scrollIntoView({ block: "nearest", behavior: "smooth" }); }
}
function desenharCtx(a) {
  const c = $("#al-ctx"); if (!c) return;
  if (!a) { c.innerHTML = `<p class="fraco">Escolha um alerta à esquerda.</p>`; return; }
  const f = F[a.func], fr = a.desde ? frescor(a.desde, a.prazo || 0, "Avaliado") : null;
  c.innerHTML = `<div class="ctx-cab"><span class="al-est grande e-${a.estado}">${ALE[a.estado].ico}<span>${ALE[a.estado].nome}</span></span>${fr ? fr.html : ""}${a.ficticio ? `<span class="selo-fict mini">exemplo fictício</span>` : ""}</div>
    <h2>${esc(a.titulo)}</h2>
    <p class="ctx-est">${ALE[a.estado].txt}</p>
    ${a.valor ? `<div class="ctx-val">${a.valor}</div>` : ""}
    <div class="ctx-graf"></div>
    ${a.texto ? `<p class="ctx-txt">${a.texto}</p>` : ""}
    <dl class="ctx-dl"><div><dt>Função</dt><dd>${esc(f ? f.nome : a.func)}</dd></div>${a.sub ? `<div><dt>Submercado</dt><dd>${esc(SUBN[a.sub] || a.sub)}</dd></div>` : ""}<div><dt>Regra</dt><dd>${esc(a.regra || "—")}</dd></div>${a.silencio ? `<div><dt>Silenciado até</dt><dd>${dh(a.silencio)}</dd></div>` : ""}</dl>
    <div class="ctx-acoes">
      <button type="button" class="btn" data-ctx="lida">${a.lido ? "Marcar como não lida" : "Marcar como lida"} <kbd>U</kbd></button>
      <span class="sil-box"><button type="button" class="btn" data-ctx="silenciar" aria-expanded="false">${a.silencio ? "Silenciado" : "Silenciar até…"} <kbd>S</kbd></button></span>
      ${a.rota ? `<a class="btn prim" href="${a.rota}" data-ctx="abrir">Abrir em ${esc(f ? f.nome : "")} <kbd>Enter</kbd></a>` : ""}
    </div>`;
  if (a.serie && a.serie.xs && a.serie.xs.length > 1) Q.grafico($(".ctx-graf", c), { xs: a.serie.xs, rotX: a.serie.rotX || (x => String(x)), h: 170, series: a.serie.series, refs: a.serie.refs, casas: a.serie.casas, titulo: a.titulo });
  $('[data-ctx="lida"]', c).onclick = () => alternarLida(a.id);
  $('[data-ctx="silenciar"]', c).onclick = e => menuSilencio(a.id, e.currentTarget);
}
function alternarLida(id) { if (ALST.lidos[id]) delete ALST.lidos[id]; else ALST.lidos[id] = isoHora(new Date()); salvarAl(); atualizarContador(); if (rota().tela === "alertas") renderAlertas($("#vista"), id); }
function silenciar(id, ate) { if (ate) ALST.silencio[id] = ate; else delete ALST.silencio[id]; salvarAl(); atualizarContador(); aviso(ate ? "Alerta silenciado" : "Silêncio removido", ate ? "até " + dh(ate) : ""); if (rota().tela === "alertas") renderAlertas($("#vista"), UIAL.silenciados ? id : null); }
Q.alternarLida = alternarLida; Q.silenciar = silenciar;
function opcoesSilencio() {
  const ag = new Date(), d = x => isoHora(x), um = new Date(ag.getTime() + 3600e3), dezoito = new Date(ag), amanha = new Date(ag), seg = new Date(ag);
  dezoito.setHours(18, 0, 0, 0); amanha.setDate(ag.getDate() + 1); amanha.setHours(9, 0, 0, 0);
  seg.setDate(ag.getDate() + ((8 - ag.getDay()) % 7 || 7)); seg.setHours(9, 0, 0, 0);
  return [["1 hora", d(um)], ...(ag.getHours() < 17 ? [["Hoje às 18h", d(dezoito)]] : []), ["Amanhã às 9h", d(amanha)], ["Segunda às 9h", d(seg)]];
}
function menuSilencio(id, botao) {
  fecharMenus();
  const a = alertasTodos().find(x => x.id === id); if (!a) return;
  const m = document.createElement("div"); m.className = "menu-sil"; m.setAttribute("role", "menu");
  const ops = opcoesSilencio();
  m.innerHTML = `<span class="menu-rot">Silenciar até (a regra continua avaliando)</span>${ops.map(([t, iso], i) => `<button type="button" role="menuitem" data-ate="${iso}"><kbd>${i + 1}</kbd>${t}<small>${dh(iso)}</small></button>`).join("")}${a.silencio ? `<button type="button" role="menuitem" data-ate=""><kbd>0</kbd>Remover o silêncio</button>` : ""}`;
  (botao.closest(".sil-box") || document.body).appendChild(m);
  botao.setAttribute("aria-expanded", "true");
  MENU.aberto = { el: m, tecla: k => { if (k === "0" && a.silencio) { silenciar(id, null); return true; } const i = +k - 1; if (ops[i]) { silenciar(id, ops[i][1]); return true; } return false; } };
  m.addEventListener("click", e => { const b = e.target.closest("[data-ate]"); if (b) { fecharMenus(); silenciar(id, b.dataset.ate || null); } });
  const p = m.querySelector("button"); if (p) p.focus();
}
const MENU = { aberto: null };
function fecharMenus() { if (MENU.aberto) { MENU.aberto.el.remove(); MENU.aberto = null; } $$(".menu-grp").forEach(x => x.remove()); }
// menu flutuante de silêncio: fecha ao clicar fora
document.addEventListener("pointerdown", e => { if (MENU.aberto && MENU.aberto.el.classList.contains("flut") && !MENU.aberto.el.contains(e.target)) fecharMenus(); }, true);
function teclasAlertas(e) {
  const L = $$(".al-lin"), i = L.findIndex(b => b.dataset.al === UIAL.sel), k = e.key;
  if (k === "j" || k === "J" || k === "ArrowDown") { const b = L[Math.min(L.length - 1, i + 1)]; if (b) selecionarAlerta(b.dataset.al); return true; }
  if (k === "k" || k === "K" || k === "ArrowUp") { const b = L[Math.max(0, i - 1)]; if (b) selecionarAlerta(b.dataset.al); return true; }
  if (!UIAL.sel) return false;
  if (k === "u" || k === "U") { alternarLida(UIAL.sel); return true; }
  if (k === "s" || k === "S") { const b = $('[data-ctx="silenciar"]'); if (b) menuSilencio(UIAL.sel, b); return true; }
  if (k === "Enter") { const a = alertasTodos().find(x => x.id === UIAL.sel); if (a && a.rota) { if (!a.lido) { ALST.lidos[a.id] = isoHora(new Date()); salvarAl(); } location.hash = a.rota; } return true; }
  return false;
}
// um aviso novo a cada ~30 s no protótipo (?intervalo=2000 para teste)
const INTERVALO = Math.max(500, +PARAM.get("intervalo") || 30000);
function novoAlertaVivo() {
  let a = null;
  if (F.mkt && F.mkt.alertaVivo) try { a = F.mkt.alertaVivo(); } catch (e) { console.warn(e); }
  if (!a) return;
  a = { ...a, func: "mkt", ficticio: true };
  VIVOS.unshift(a); if (VIVOS.length > 25) VIVOS.pop();
  INSP.recentes.add(a.id); setTimeout(() => { INSP.recentes.delete(a.id); const l = $(`#insp .ia-lin[data-ial="${CSS.escape(a.id)}"]`); if (l) l.classList.remove("novo"); }, 2600);
  if (!mostraAlertas()) { INSP.novos++; INSP.ultimo = a; }
  atualizarContador(); desenharNav();
  // com o inspetor ligado, o aviso é a própria lista (Alertas) ou a faixa do rodapé (Detalhe); desligado, um aviso no canto
  if (!inspVisivel()) aviso(`Novo alerta · ${ALE[a.estado].nome}`, a.titulo, () => { location.hash = "#alertas/" + encodeURIComponent(a.id); });
  if (rota().tela === "alertas") { const sel = UIAL.sel; renderAlertas($("#vista"), sel); }
}

/* ---------- avisos discretos (canto inferior, como o painel de notificações da Koyfin, sem interromper) ---------- */
function aviso(titulo, texto, acao) {
  const box = $("#avisos"); if (!box || PAREDE.ativo) return;
  const d = document.createElement(acao ? "button" : "div"); d.className = "aviso"; if (acao) d.type = "button";
  d.innerHTML = `<b>${esc(titulo)}</b>${texto ? `<span>${esc(texto)}</span>` : ""}`;
  if (acao) d.onclick = () => { acao(); d.remove(); };
  box.appendChild(d); while (box.children.length > 3) box.firstElementChild.remove();
  setTimeout(() => { d.classList.add("sai"); setTimeout(() => d.remove(), 300); }, 4200);
}
Q.aviso = aviso;

/* =====================================================================================================================
   11. PALETA DE COMANDO (Linear Ctrl+K com grupos ordenados pelo contexto; Koyfin "/": código ou nome) e AJUDA "?"
   ===================================================================================================================== */
const CH_REC = "quantia-14.recentes";
const PAL = { q: "", i: 0, itens: [] };
function acoesPaleta() {
  const escuro = document.documentElement.dataset.theme === "dark";
  const L = [
    { titulo: escuro ? "Tema claro" : "Tema escuro", sub: "alternar o tema", chaves: ["tema", "escuro", "claro", "dark", "light", "cor"], atalho: "T", acao: alternarTema },
    { titulo: document.documentElement.dataset.paleta === "anterior" ? "Paleta nova" : "Paleta anterior", sub: "comparar as cores", chaves: ["paleta", "cores", "anterior", "nova"], atalho: "Shift+T", acao: alternarPaleta },
    { titulo: "Modo parede", sub: "tela cheia que gira a Mesa e as telas marcadas", chaves: ["parede", "quiosque", "kiosk", "tv", "tela cheia", "playlist"], atalho: "P", acao: iniciarParede },
    { titulo: "Personalizar Mesa", sub: "widgets, tamanhos, colunas da grade e layouts salvos", chaves: ["personalizar", "mesa", "layout", "colunas", "editar", "widgets", "tamanho"], atalho: "E", acao: abrirEdicao },
    { titulo: "Salvar layout da Mesa", sub: "guardar a Mesa atual com um nome", chaves: ["salvar", "layout", "mesa"], acao: () => { abrirEdicao(); setTimeout(() => { const i = $("#ed-nome"); if (i) i.focus(); }, 60); } },
    { titulo: "Marcar todos os alertas como lidos", chaves: ["alertas", "lidos", "limpar", "caixa"], acao: () => { alertasTodos().forEach(a => { ALST.lidos[a.id] = isoHora(new Date()); }); salvarAl(); atualizarContador(); aviso("Alertas", "todos marcados como lidos"); if (rota().tela === "alertas") render(); } },
    { titulo: inspLigado() ? "Desligar o inspetor" : "Ligar o inspetor", sub: "a coluna de detalhe e alertas à direita", chaves: ["inspetor", "painel", "lateral", "detalhe", "alertas", "direita"], atalho: "I", acao: () => ligarInsp() },
    { titulo: modoInsp() === "alertas" ? "Inspetor: mostrar o detalhe" : "Inspetor: mostrar os alertas", sub: "lembrado por página", chaves: ["inspetor", "alertas", "detalhe", "alternar", "switch"], atalho: "Shift I", acao: alternarModo },
    { titulo: "Recolher ou expandir a barra lateral", chaves: ["barra", "lateral", "menu", "recolher", "sidebar"], acao: recolherLateral },
    { titulo: "Atalhos de teclado", sub: "lista pesquisável", chaves: ["atalhos", "ajuda", "teclado", "help"], atalho: "?", acao: () => abrirAjuda() },
  ];
  MESA_ST.layouts.filter(l => !l.auto).forEach(l => L.push({ titulo: `Layout: ${l.nome}`, sub: "usar este layout na Mesa", chaves: ["layout", l.nome, "mesa"], acao: () => usarLayout(l.nome) }));
  return L.map(x => ({ ...x, grupo: "Ações" }));
}
function itensPaleta() {
  const L = [];
  L.push({ grupo: "Funções", func: "mesa", titulo: "Mesa", sub: "widgets de todas as funções", chaves: ["mesa", "inicio", "home", "painel"], atalho: "G 0", icone: "mesa", acao: () => Q.ir("#mesa") });
  L.push({ grupo: "Funções", func: "alertas", titulo: "Caixa de alertas", sub: `${contarNaoLidos()} não lidos`, chaves: ["alertas", "caixa", "inbox", "avisos"], atalho: "G A", icone: "alertas", acao: () => Q.ir("#alertas") });
  ORDEM.forEach(id => {
    const f = F[id];
    L.push({ grupo: "Funções", func: id, titulo: f.nome, sub: f.pergunta, chaves: [f.codigo, f.nome, ...(f.sinonimos || [])], atalho: "G " + f.tecla, icone: f.icone || id, acao: () => Q.ir("#" + id) });
    f.abas.forEach(a => L.push({ grupo: "Abas", func: id, titulo: `${f.nome} · ${a.nome}`, chaves: [f.codigo, f.nome, a.nome, a.id, ...(a.chaves || [])], icone: f.icone || id, acao: () => Q.ir(`#${id}/${a.id}`) }));
    if (f.comandos && f.pronto) try { f.comandos().forEach(c => L.push({ grupo: "Produtos e períodos", func: id, icone: f.icone || id, ...c, chaves: [f.codigo, f.nome, ...(c.chaves || [])] })); } catch (e) { console.warn(e); }
  });
  L.push(...acoesPaleta());
  return L;
}
function pontuar(item, toks) {
  const palavras = semAcento([item.titulo, ...(item.chaves || [])].join(" ")).split(/[\s·/,()+\-–:]+/).filter(Boolean);
  let s = 0;
  for (const t of toks) {
    let b = 0;
    for (const p of palavras) { if (p === t) { b = Math.max(b, 5); break; } if (p.startsWith(t)) b = Math.max(b, 3); else if (t.length > 2 && p.includes(t)) b = Math.max(b, 1); }
    if (!b) return 0; s += b;
  }
  return s;
}
function resultadosPaleta(q) {
  const atual = rota().tela, todos = itensPaleta(), toks = semAcento(q).trim().split(/\s+/).filter(Boolean);
  const nomeAtual = atual === "mesa" ? "Mesa" : atual === "alertas" ? "Caixa de alertas" : F[atual] ? F[atual].nome : null;
  const ctx = x => x.func === atual && x.grupo !== "Funções";
  const ORDG = [`Nesta tela`, "Recentes", "Funções", "Abas", "Produtos e períodos", "Ações"];
  let L;
  if (!toks.length) {
    const rec = (ls.json(CH_REC) || []).map(t => todos.find(x => x.titulo === t)).filter(Boolean).slice(0, 4).map(x => ({ ...x, g: "Recentes" }));
    const aqui = todos.filter(ctx).slice(0, 6).map(x => ({ ...x, g: "Nesta tela" }));
    L = [...aqui, ...rec, ...todos.filter(x => x.grupo === "Funções").map(x => ({ ...x, g: "Funções" })), ...acoesPaleta().slice(0, 4).map(x => ({ ...x, g: "Ações" }))];
  } else {
    L = todos.map(x => ({ ...x, s: pontuar(x, toks) })).filter(x => x.s > 0).map(x => ({ ...x, g: ctx(x) ? "Nesta tela" : x.grupo }));
    L.sort((a, b) => ORDG.indexOf(a.g) - ORDG.indexOf(b.g) || b.s - a.s);
    const porG = {}; L = L.filter(x => (porG[x.g] = (porG[x.g] || 0) + 1) <= (x.g === "Produtos e períodos" ? 8 : 6));
    // o melhor resultado vai para o topo, no grupo dele (sem esconder os outros)
    const melhor = L.reduce((m, x) => (!m || x.s > m.s ? x : m), null);
    if (melhor && melhor.s >= 5 * toks.length && L[0] !== melhor) L = [{ ...melhor, g: "Melhor resultado" }, ...L.filter(x => x !== melhor)];
  }
  return { L, nomeAtual };
}
function abrirPaleta(inicial = "") {
  fecharPeek(); esconderDica(); fecharMenus(); fecharAjuda();
  const p = $("#paleta"); p.hidden = false; $("#veu").hidden = false;
  p.innerHTML = `<div class="pal-cx"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg>
      <input type="text" id="pal-in" placeholder="Função, aba, produto ou ação — ex.: nen 2027, pricing compra, tema" autocomplete="off" spellcheck="false" aria-label="Buscar ou executar" aria-controls="pal-lista" role="combobox" aria-expanded="true"><kbd>Esc</kbd></div>
    <div class="pal-lista" id="pal-lista" role="listbox"></div>
    <div class="pal-pe"><span><kbd>↑</kbd><kbd>↓</kbd> escolher</span><span><kbd>Enter</kbd> executar</span><span>aceita código ou nome</span></div>`;
  const inp = $("#pal-in"); inp.value = inicial; PAL.i = 0;
  const pintar = () => {
    const { L, nomeAtual } = resultadosPaleta(inp.value); PAL.itens = L; PAL.i = Math.min(PAL.i, Math.max(0, L.length - 1));
    let g = null;
    $("#pal-lista").innerHTML = L.length ? L.map((x, i) => { const cab = x.g !== g ? `<div class="pal-g">${x.g === "Nesta tela" ? `Nesta tela · ${esc(nomeAtual || "")}` : esc(x.g)}</div>` : ""; g = x.g;
      return `${cab}<button type="button" class="pal-it" role="option" data-i="${i}" aria-selected="${i === PAL.i}">${icone(x.icone || (x.grupo === "Ações" ? "mesa" : "mesa"))}<span class="pal-t">${esc(x.titulo)}${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</span>${x.atalho ? `<kbd>${esc(x.atalho)}</kbd>` : ""}</button>`; }).join("")
      : `<p class="pal-vazio">Nada encontrado para “${esc(inp.value)}”. Tente o nome da função (Pricing, Mercado…) ou um ano.</p>`;
  };
  pintar();
  inp.addEventListener("input", () => { PAL.i = 0; pintar(); });
  inp.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); PAL.i = Math.min(PAL.itens.length - 1, PAL.i + 1); pintar(); rolarSel(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); PAL.i = Math.max(0, PAL.i - 1); pintar(); rolarSel(); }
    else if (e.key === "Enter") { e.preventDefault(); executar(PAL.itens[PAL.i]); }
    else if (e.key === "Escape") { e.preventDefault(); fecharPaleta(); }
  });
  $("#pal-lista").addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) executar(PAL.itens[+b.dataset.i]); });
  $("#pal-lista").addEventListener("mousemove", e => { const b = e.target.closest("[data-i]"); if (b && +b.dataset.i !== PAL.i) { PAL.i = +b.dataset.i; $$(".pal-it").forEach(x => x.setAttribute("aria-selected", String(+x.dataset.i === PAL.i))); } });
  setTimeout(() => inp.focus(), 0);
}
const rolarSel = () => { const b = $(`.pal-it[data-i="${PAL.i}"]`); if (b) b.scrollIntoView({ block: "nearest" }); };
function executar(x) {
  if (!x) return;
  fecharPaleta();
  const rec = (ls.json(CH_REC) || []).filter(t => t !== x.titulo); rec.unshift(x.titulo); ls.setJson(CH_REC, rec.slice(0, 8));
  try { x.acao(); } catch (e) { console.error(e); }
}
function fecharPaleta() { const p = $("#paleta"); if (p.hidden) return; p.hidden = true; $("#veu").hidden = true; }
Q.abrirPaleta = abrirPaleta;

const ATALHOS = [
  ["Navegar", "Ctrl K  ou  /", "Abrir a paleta de comando (funções, abas, produtos, ações)"],
  ["Navegar", "G  e  0", "Ir para a Mesa"], ["Navegar", "G  e  1 a 6", "Ir para a função (1 Bandeiras, 2 PLD diário, 3 Pricing, 4 Hidrologia, 5 Mercado, 6 Research)"],
  ["Navegar", "0 a 6", "O mesmo, só fora de campos e células editáveis"], ["Navegar", "G  e  A  ou  A", "Abrir a caixa de alertas"],
  ["Navegar", "Shift →  ·  Shift ←", "Próxima aba · aba anterior da função"], ["Navegar", "?", "Esta ajuda"],
  ["Inspetor", "I", "Liga ou desliga o inspetor à direita (no celular, a folha de baixo)"], ["Inspetor", "Shift  e  I", "Alterna Alertas e Detalhe (lembrado por página: Mesa em Alertas, funções em Detalhe)"],
  ["Inspetor", "U", "Marca o alerta em destaque como lido ou não lido"], ["Inspetor", "S  e  1 a 3", "Silenciar: 1 hora, até amanhã, escolher"],
  ["Inspetor", "Enter numa linha", "Contexto do alerta dentro do inspetor; Esc volta aos alertas"], 
  ["Detalhe", "passar o mouse", "Dica curta com o número e a data"], ["Detalhe", "Espaço", "Prévia flutuante do item focado (peek)"],
  ["Detalhe", "↑ ↓  ou  J K", "Com a prévia aberta: próximo item, a prévia acompanha"], ["Detalhe", "clique  ou  Enter", "Mostra o item no inspetor (troca o switch para Detalhe); para voltar, clique em Alertas"],
  ["Detalhe", "Enter no detalhe", "Página inteira do item"], ["Detalhe", "Esc", "Fecha a prévia ou volta da página"],
  ["Mesa", "E", "Personalizar: widgets (mostrar, ordem, tamanho P/M/G/GG), colunas da grade, layouts salvos"], ["Mesa", "clique no ponto de cor", "Ligar o widget a um grupo de vínculo (a seleção se propaga)"],
  ["Mesa", "Enter  ·  Shift Enter", "Na grade do Pricing: desce ou sobe para o mesmo produto do ano vizinho"], ["Mesa", "Tab", "Próximo campo da grade"],
  ["Mesa", "Esc num campo", "Desfaz o que foi digitado e sai do campo"], ["Mesa", "Ctrl V num campo", "Cola do Excel: linhas viram anos, colunas viram produtos"],
  ["Mesa", "clique num número", "Detalhe em camadas, o mesmo das páginas; “abrir ›” leva à página da função"],
  ["Caixa de alertas", "J K  ou  ↑ ↓", "Percorrer os alertas"], ["Caixa de alertas", "U", "Marcar como lida ou não lida"],
  ["Caixa de alertas", "S  e  1 a 4", "Silenciar até… (1 hora, 18h, amanhã 9h, segunda 9h)"], ["Caixa de alertas", "Enter", "Abrir o alerta na função"],
  ["Mercado", "setas", "Mover na grade produto × período"], ["Mercado", "Enter", "Abrir a profundidade e os negócios do produto"],
  ["Mercado", "Espaço", "Composição do preço derivado (trimestre, semestre, ano, spread)"],
  ["Geral", "T", "Tema claro ou escuro"], ["Geral", "Shift+T", "Paleta nova ou anterior (para comparar)"], ["Geral", "P", "Modo parede (Esc sai)"],
  ["Geral", "em campos", "Nenhuma tecla única dispara com o foco num campo ou célula editável; Esc sai do campo"],
];
function abrirAjuda(q = "") {
  fecharPaleta(); fecharPeek(); fecharMenus();
  const a = $("#ajuda"); a.hidden = false; $("#veu").hidden = false;
  a.innerHTML = `<div class="pal-cx"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg><input type="text" id="aj-in" placeholder="Buscar atalho — ex.: alerta, prévia, parede" autocomplete="off" aria-label="Buscar atalho"><kbd>Esc</kbd></div><div class="aj-lista" id="aj-lista"></div>
    <p class="aj-nota">Pensado para o teclado ABNT2: nenhum atalho depende de AltGr nem de teclas de acento; "/" e "?" também têm Ctrl K como alternativa.</p>`;
  const inp = $("#aj-in"); inp.value = q;
  const pintar = () => { const t = semAcento(inp.value).trim().split(/\s+/).filter(Boolean);
    const L = ATALHOS.filter(x => t.every(k => semAcento(x.join(" ")).includes(k)));
    let g = null; $("#aj-lista").innerHTML = L.length ? L.map(x => { const c = x[0] !== g ? `<h3>${x[0]}</h3>` : ""; g = x[0]; return `${c}<div class="aj-lin"><span class="aj-k">${x[1].split(/\s{2}/).map(p => /^(ou|e|·)$/.test(p.trim()) ? `<span>${p.trim()}</span>` : `<kbd>${esc(p.trim())}</kbd>`).join(" ")}</span><span>${esc(x[2])}</span></div>`; }).join("") : `<p class="pal-vazio">Nenhum atalho com “${esc(inp.value)}”.</p>`; };
  pintar(); inp.addEventListener("input", pintar);
  inp.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); fecharAjuda(); } });
  setTimeout(() => inp.focus(), 0);
}
function fecharAjuda() { const a = $("#ajuda"); if (a.hidden) return; a.hidden = true; $("#veu").hidden = true; }
Q.abrirAjuda = abrirAjuda;

/* =====================================================================================================================
   12. TECLADO SEGURO (Linear: teclas únicas mortas em campos; G + número; Esc como fronteira; atenção ao ABNT2)
   ===================================================================================================================== */
const emCampo = el => !!(el && el.closest && el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [data-editavel]'));
Q.emCampo = emCampo;
const SEQ = { g: false, t: null };
function seqHint(on) { const s = $("#seq"); s.hidden = !on; if (on) s.innerHTML = `<kbd>G</kbd> então <kbd>0</kbd>–<kbd>6</kbd> função · <kbd>A</kbd> alertas · <kbd>M</kbd> Mesa`; }
function irFuncao(k) { if (k === "0") return Q.ir("#mesa"); const id = ORDEM.find(x => String(F[x].tecla) === k); if (id) Q.ir("#" + id); }
function trocarAba(passo) { const r = rota(), f = F[r.tela]; if (!f || !f.abas.length) return; const i = Math.max(0, f.abas.findIndex(a => a.id === r.aba)), j = (i + passo + f.abas.length) % f.abas.length; Q.ir(`#${f.id}/${f.abas[j].id}`); }
document.addEventListener("keydown", e => {
  const k = e.key;
  if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === "k" || k === "K")) { e.preventDefault(); if ($("#paleta").hidden) abrirPaleta(); else fecharPaleta(); return; }
  if (!$("#paleta").hidden || !$("#ajuda").hidden) { if (k === "Escape") { fecharPaleta(); fecharAjuda(); } return; }
  if (MENU.aberto) { if (k === "Escape") { e.preventDefault(); const an = MENU.aberto.ancora; fecharMenus(); if (an && an.isConnected) an.focus(); return; }
    if (!emCampo(e.target)) { if (MENU.aberto.tecla && MENU.aberto.tecla(k)) { e.preventDefault(); fecharMenus(); return; } if (/^[0-9]$/.test(k)) { e.preventDefault(); return; } } }
  if (PAREDE.ativo) { if (k === "Escape") { e.preventDefault(); sairParede(); } else if (k === "ArrowRight") { e.preventDefault(); passoParede(1); } else if (k === "ArrowLeft") { e.preventDefault(); passoParede(-1); } return; }
  if (emCampo(e.target)) { if (k === "Escape") { e.target.blur(); e.preventDefault(); } return; }
  if (e.ctrlKey || e.metaKey || e.altKey || k === "Dead" || e.isComposing) return;
  // botões e links do inspetor e da prévia: Enter e Espaço fazem o clique nativo
  if ((k === "Enter" || k === " ") && e.target.closest && e.target.closest("#insp button, #insp a, #peek button, #peek a, #peek summary")) return;
  // sequência G …
  if (SEQ.g) {
    SEQ.g = false; clearTimeout(SEQ.t); seqHint(false);
    if (/^[0-9]$/.test(k)) { e.preventDefault(); irFuncao(k); return; }
    if (k === "a" || k === "A") { e.preventDefault(); Q.ir("#alertas"); return; }
    if (k === "m" || k === "M") { e.preventDefault(); Q.ir("#mesa"); return; }
    return;
  }
  if (e.shiftKey && (k === "ArrowRight" || k === "ArrowLeft")) { e.preventDefault(); trocarAba(k === "ArrowRight" ? 1 : -1); return; }
  // inspetor: I liga e desliga; Shift I alterna Alertas e Detalhe
  if (k === "i" || k === "I") { e.preventDefault(); if (e.shiftKey) alternarModo(); else ligarInsp(); return; }
  // camadas de detalhe
  const foco = document.activeElement && document.activeElement.closest ? document.activeElement.closest("#vista [data-item]") : null;
  if (PEEK.id) {
    if (k === " " || k === "Escape") { e.preventDefault(); const el = PEEK.el; fecharPeek(); if (el && el.focus) el.focus(); return; }
    if (PEEK.el && PEEK.el.dataset && (k === "ArrowDown" || k === "ArrowRight" || k === "j" || k === "J")) { e.preventDefault(); const el = moverFoco(PEEK.el, 1); abrirPeek(el, PEEK.completo); return; }
    if (PEEK.el && PEEK.el.dataset && (k === "ArrowUp" || k === "ArrowLeft" || k === "k" || k === "K")) { e.preventDefault(); const el = moverFoco(PEEK.el, -1); abrirPeek(el, PEEK.completo); return; }
    if (k === "Enter") { e.preventDefault(); fixarItem(PEEK.id); return; }
  }
  // lista de alertas do inspetor (com o foco nela): setas percorrem, U lida, S silenciar
  const linIa = e.target.closest ? e.target.closest("#insp .ia-lin") : null;
  if (linIa && (k === "ArrowDown" || k === "ArrowUp" || k === "j" || k === "J" || k === "k" || k === "K")) {
    e.preventDefault(); const L = $$("#insp .ia-lin"), i = L.indexOf(linIa), b = L[Math.max(0, Math.min(L.length - 1, i + (k === "ArrowDown" || k === "j" || k === "J" ? 1 : -1)))]; if (b) b.focus(); return; }
  const dv = e.target.closest ? e.target.closest("#insp .insp-divisor") : null;
  if (dv && (k === "ArrowDown" || k === "ArrowUp")) { e.preventDefault(); aplicarFrac(INSP.frac + (k === "ArrowDown" ? 0.05 : -0.05), true); return; }
  const noInsp = e.target.closest && e.target.closest("#insp");
  if (noInsp && (k === "u" || k === "U" || k === "s" || k === "S")) {
    const id = alertaAlvo(e.target); if (id) { e.preventDefault(); if (k === "u" || k === "U") alternarLida(id); else menuSilencioInsp(id, linIa || $("#insp [data-iacao=silenciar]") || noInsp); return; }
  }
  if (Q.teclaTela && Q.teclaTela(e)) { e.preventDefault(); return; }
  // fora do inspetor (e fora da caixa, que tem as próprias teclas): U e S agem no alerta em destaque da lista do inspetor
  if ((k === "u" || k === "U" || k === "s" || k === "S") && rota().tela !== "alertas") {
    const id = alertaAlvo(null);
    if (id) { e.preventDefault(); if (k === "u" || k === "U") { const a = alertasTodos().find(x => x.id === id); alternarLida(id); if (a) aviso(a.lido ? "Marcado como não lido" : "Marcado como lido", a.titulo); }
      else menuSilencioInsp(id, $(`#insp .ia-lin[data-ial="${CSS.escape(id)}"]`) || $("#insp [data-iacao=silenciar]") || $("#insp")); return; }
  }
  if (k === " " && foco) { e.preventDefault(); abrirPeek(foco); return; }
  if (k === "Enter" && INSP.id && mostraDetalhe() && ((foco && foco.dataset.item === INSP.id) || (document.activeElement && document.activeElement.closest && document.activeElement.closest("#insp-det")))) { e.preventDefault(); abrirPagina(INSP.id); return; }
  if (k === "Enter" && foco) { e.preventDefault(); mostrarItem(foco.dataset.item, foco); return; }
  if (k === "Enter" && linIa) { e.preventDefault(); abrirCtxInsp(linIa.dataset.ial); return; }
  if (k === "Escape") {
    if (MENU.aberto) { fecharMenus(); return; }
    if (!$("#edicao").hidden) { fecharEdicao(); return; }
    if (INSP.ctx && mostraAlertas()) { voltarAlertas(); return; }
    if ($("#lateral").classList.contains("aberta")) { $("#lateral").classList.remove("aberta"); $("#veu").hidden = true; return; }
    if (noInsp) { const el = INSP.id && $(`#vista [data-item="${CSS.escape(INSP.id)}"]`); if (el) el.focus(); else $("#vista").focus(); return; }
    return;
  }
  if (k === "/") { e.preventDefault(); abrirPaleta(); return; }
  if (k === "?") { e.preventDefault(); abrirAjuda(); return; }
  if (k === "g" || k === "G") { SEQ.g = true; seqHint(true); SEQ.t = setTimeout(() => { SEQ.g = false; seqHint(false); }, 1500); return; }
  if (/^[0-6]$/.test(k)) { e.preventDefault(); irFuncao(k); return; }
  if (k === "a" || k === "A") { Q.ir("#alertas"); return; }
  if (k === "T" && e.shiftKey) { alternarPaleta(); return; }
  if (k === "t") { alternarTema(); return; }
  if (k === "p" || k === "P") { iniciarParede(); return; }
  if (k === "e" || k === "E") { if (rota().tela === "mesa") { e.preventDefault(); abrirEdicao(); } return; }
});

/* =====================================================================================================================
   13. MODO PAREDE (Grafana playlist em quiosque): tela cheia, sem barras, gira a cada N segundos; Esc sai
   ===================================================================================================================== */
const CH_PAREDE = "quantia-14.parede";
const paredeCfg = () => { const s = ls.json(CH_PAREDE) || {}; return { telas: Array.isArray(s.telas) && s.telas.length ? s.telas : ["mesa", "risk", "mkt", "alertas"], seg: [15, 30, 60].includes(s.seg) ? s.seg : 30 }; };
const PAREDE = { ativo: false, i: 0, resta: 0, t: null, lista: [], seg: 30 };
Q.PAREDE = PAREDE;
function iniciarParede() {
  const pc = paredeCfg();
  PAREDE.lista = pc.telas; PAREDE.seg = Math.max(2, +PARAM.get("parede") || pc.seg); PAREDE.i = 0; PAREDE.ativo = true;
  fecharEdicao(); fecharPeek(); fecharPaleta(); fecharAjuda();
  document.body.classList.add("parede"); desenharInspetor();
  try { const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => { }); } catch (e) { }
  irParede();
  clearInterval(PAREDE.t); PAREDE.t = setInterval(() => { PAREDE.resta--; if (PAREDE.resta <= 0) passoParede(1); else barraParede(); }, 1000);
}
function irParede() { PAREDE.resta = PAREDE.seg; const t = PAREDE.lista[PAREDE.i]; Q.ir("#" + t); barraParede(); }
function passoParede(k) { PAREDE.i = (PAREDE.i + k + PAREDE.lista.length) % PAREDE.lista.length; irParede(); }
function barraParede() {
  const b = $("#parede-barra"); b.hidden = false;
  const t = PAREDE.lista[PAREDE.i];
  b.innerHTML = `<span class="pb-t">${esc(nomeTela(t))}</span><span>${PAREDE.i + 1} de ${PAREDE.lista.length}</span><span>próxima em ${PAREDE.resta} s</span><span class="pb-hora">${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span><span><kbd>Esc</kbd> sai</span><i style="--p:${(1 - PAREDE.resta / PAREDE.seg) * 100}%"></i>`;
}
function sairParede() {
  PAREDE.ativo = false; clearInterval(PAREDE.t); document.body.classList.remove("parede"); $("#parede-barra").hidden = true; desenharInspetor();
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { }
  aviso("Modo parede", "encerrado");
}
Q.iniciarParede = iniciarParede; Q.sairParede = sairParede;
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && PAREDE.ativo && PAREDE.fs) sairParede(); PAREDE.fs = !!document.fullscreenElement; });

/* =====================================================================================================================
   14. TEMA, BARRA LATERAL E INÍCIO
   ===================================================================================================================== */
function alternarTema() {
  const novo = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = novo; ls.set("quantia-tema", novo); textoTema();
}
function textoTema() { const t = $("#tema-txt"); if (t) t.textContent = document.documentElement.dataset.theme === "dark" ? "Tema claro" : "Tema escuro"; }
Q.alternarTema = alternarTema;
/* paleta para comparar (pedido do Arthur): "nova" (campos mais escuros, escuro profundo, ênfase) ou "anterior" (as cores
   da versão marcada v14-antes-enfase); vale nos dois temas e fica guardada. */
function alternarPaleta() {
  const nova = document.documentElement.dataset.paleta === "anterior" ? "nova" : "anterior";
  document.documentElement.dataset.paleta = nova; ls.set("quantia-14.paleta", nova); textoPaleta();
}
function textoPaleta() { const t = $("#paleta-txt"); if (t) t.textContent = `Paleta: ${document.documentElement.dataset.paleta === "anterior" ? "anterior" : "nova"}`; }
function recolherLateral() { const r = !document.body.classList.contains("lat-recolhida"); document.body.classList.toggle("lat-recolhida", r); ls.set("quantia-14.lateral", r ? "recolhida" : ""); }
Q.iniciar = function () {
  textoTema();
  if (ls.get("quantia-14.lateral") === "recolhida") document.body.classList.add("lat-recolhida");
  $("#btn-paleta").onclick = () => abrirPaleta(); $("#btn-paleta-m").onclick = () => abrirPaleta();
  $("#btn-tema").onclick = alternarTema; if ($("#btn-cores")) { $("#btn-cores").onclick = alternarPaleta; textoPaleta(); } $("#btn-ajuda").onclick = () => abrirAjuda(); $("#btn-parede").onclick = iniciarParede;
  $("#btn-recolher").onclick = recolherLateral;
  $$("[data-insp-botao]").forEach(b => b.onclick = () => ligarInsp());
  movelAntes = movel();
  $("#btn-menu").onclick = () => { $("#lateral").classList.add("aberta"); $("#veu").hidden = false; };
  $("#veu").onclick = () => { fecharPaleta(); fecharAjuda(); $("#lateral").classList.remove("aberta"); $("#veu").hidden = true; };
  addEventListener("hashchange", render);
  render();
  // carrega todas as funções em segundo plano: alertas, contador e paleta ficam completos sem abrir cada tela
  Promise.allSettled(ORDEM.map(id => F[id].carregar())).then(() => { atualizarContador(); desenharNav(); });
  setInterval(novoAlertaVivo, INTERVALO);
};
})();
