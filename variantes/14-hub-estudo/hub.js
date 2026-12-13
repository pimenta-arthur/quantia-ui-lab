/* hub.js · casca da variante 14 · Hub estudo
 *
 * Construída do zero a partir do estudo "Referências de terminal para o hub". Cada parte diz de qual referência veio:
 *   1. utilidades e números pt-BR            6. vínculo por cor (Koyfin) e mira compartilhada (Grafana)
 *   2. dados (fetch da variante 13)          7. gráficos em SVG (linha, faixa, degrau, barras, pilha) e sparkline
 *   3. frescor do dado (Trayport)            8. rotas, navegação e telas de função
 *   4. itens e detalhe em camadas (Linear)   9. Mesa em auto grid (Grafana) · 10. caixa de alertas (Linear + Grafana)
 *   5. dica, prévia, painel, página          11. paleta e ajuda · 12. teclado seguro · 13. modo parede · 14. início
 *
 * API para as funções (funcoes/<id>.js):
 *   Q.registrar({ id, codigo, nome, tecla, pergunta, icone, carregar(), abas:[{id, nome, montar(el, ctx)}],
 *                 blocos:[{id, titulo, subs?, calc(sel) → stat}], alertas() → [...], comandos() → [...] })
 *   stat = { valor, unidade?, delta?:{v, txt, bom:"sobe"|"desce"|null}, serie?:[], quando?:{data, prazo}, motivo?, estado?, item? }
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
      hover = dica curta · Espaço = prévia flutuante · clique = painel lateral · Enter no painel = página inteira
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
   5. CAMADAS · dica, prévia (peek), painel de detalhe (recolhível) e página inteira
   ===================================================================================================================== */
const DICA = () => $("#dica");
let dicaT = null, dicaAlvo = null;
function mostrarDica(alvo, html) {
  const d = DICA(); d.innerHTML = html; d.hidden = false;
  const r = alvo.getBoundingClientRect(), W = innerWidth, H = innerHeight, dw = d.offsetWidth, dhh = d.offsetHeight;
  let x = r.left + r.width / 2 - dw / 2, y = r.top - dhh - 8;
  if (y < 6) y = r.bottom + 8;
  x = Math.max(6, Math.min(W - dw - 6, x)); y = Math.max(6, Math.min(H - dhh - 6, y));
  d.style.left = x + "px"; d.style.top = y + "px";
}
function esconderDica() { clearTimeout(dicaT); dicaAlvo = null; const d = DICA(); if (d) d.hidden = true; }
Q.dica = (el, html) => { el.dataset.dicaHtml = "1"; el._dica = html; };
document.addEventListener("mouseover", e => {
  const a = e.target.closest("[data-dica], [data-dica-html]");
  if (!a || a === dicaAlvo) return;
  esconderDica(); dicaAlvo = a;
  dicaT = setTimeout(() => { if (dicaAlvo !== a || !a.isConnected) return; const h = a._dica ? (typeof a._dica === "function" ? a._dica() : a._dica) : esc(a.dataset.dica); if (h) mostrarDica(a, h); }, 280);
});
document.addEventListener("mouseout", e => { const a = e.target.closest("[data-dica], [data-dica-html]"); if (a && !a.contains(e.relatedTarget)) esconderDica(); });
document.addEventListener("scroll", esconderDica, true);

/* ---------- prévia (peek): Espaço com um item focado; setas/J/K percorrem e a prévia acompanha ---------- */
const PEEK = { id: null };
function abrirPeek(el) {
  const def = ITENS.get(el.dataset.item); if (!def) return;
  esconderDica();
  const p = $("#peek"); PEEK.id = def.id; PEEK.el = el;
  const resumo = valorDe(def, "resumo");
  p.innerHTML = `<div class="peek-cab"><span class="peek-tit">${esc(def.titulo)}</span>${def.quando ? def.quando : ""}</div>
    ${def.valor ? `<div class="peek-val">${def.valor}</div>` : ""}
    ${chavesHtml(valorDe(def, "chaves"), 3)}
    ${resumo ? `<div class="peek-res">${resumo}</div>` : ""}
    <div class="peek-graf"></div>
    <div class="peek-pe"><span><kbd>Espaço</kbd> fecha</span><span><kbd>↑</kbd><kbd>↓</kbd> próximo</span><span><kbd>Enter</kbd> painel</span></div>`;
  p.hidden = false;
  if (def.grafico) { try { def.grafico($(".peek-graf", p)); } catch (e) { console.warn(e); } }
  const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight, pw = p.offsetWidth, ph = p.offsetHeight;
  let x = r.right + 10, y = r.top;
  if (x + pw > W - 8) x = r.left - pw - 10;
  if (x < 8) { x = Math.max(8, Math.min(W - pw - 8, r.left)); y = r.bottom + 8; }
  if (y + ph > H - 8) y = Math.max(8, H - ph - 8);
  p.style.left = x + "px"; p.style.top = y + "px";
  el.classList.add("em-peek");
}
function fecharPeek() { const p = $("#peek"); if (p) p.hidden = true; if (PEEK.el) PEEK.el.classList.remove("em-peek"); PEEK.id = null; PEEK.el = null; }
Q.fecharPeek = fecharPeek;
function itensVisiveis() { return $$("#vista [data-item]").filter(x => x.offsetParent !== null); }
function moverFoco(el, passo) {
  const L = itensVisiveis(), i = L.indexOf(el), alvo = L[Math.max(0, Math.min(L.length - 1, i + passo))];
  if (alvo && alvo !== el) { alvo.focus({ preventScroll: false }); alvo.scrollIntoView({ block: "nearest" }); return alvo; }
  return el;
}

/* ---------- painel lateral de detalhe (clique): abas "Dados" e "Origem e cálculo" (Grafana inspector), recolhível ---------- */
const PAINEL = { id: null, aba: "dados", recolhido: false };
function abrirPainel(id, aba) {
  const def = ITENS.get(id); if (!def) return;
  fecharPeek(); esconderDica(); fecharEdicao();
  PAINEL.id = id; PAINEL.aba = aba || PAINEL.aba || "dados"; PAINEL.recolhido = false;
  desenharPainel();
  $$(".item-ativo").forEach(x => x.classList.remove("item-ativo"));
  $$(`[data-item="${CSS.escape(id)}"]`).forEach(x => x.classList.add("item-ativo"));
}
function desenharPainel() {
  const p = $("#painel"), def = ITENS.get(PAINEL.id); if (!def) return;
  p.hidden = false; p.classList.toggle("recolhido", PAINEL.recolhido);
  document.body.classList.add("com-painel");
  if (PAINEL.recolhido) {
    p.innerHTML = `<button type="button" class="painel-alca" data-acao="expandir" aria-label="Expandir o detalhe"><span>${esc(def.titulo)}</span></button>`;
    return;
  }
  const d = typeof def.dados === "function" ? def.dados() : def.dados;
  const resumo = valorDe(def, "resumo"), origem = valorDe(def, "origem");
  p.innerHTML = `<div class="painel-cab">
      <div class="painel-tit"><span class="painel-rot">Detalhe</span><h2>${esc(def.titulo)}</h2>${def.quando || ""}</div>
      <div class="painel-acoes">
        <button type="button" class="ico-btn" data-acao="pagina" data-dica="Abrir como página · Enter" aria-label="Abrir como página"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 2.5h4v4M13.5 2.5 8 8M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3"/></svg></button>
        <button type="button" class="ico-btn" data-acao="recolher" data-dica="Recolher" aria-label="Recolher"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg></button>
        <button type="button" class="ico-btn" data-acao="fechar" data-dica="Fechar · Esc" aria-label="Fechar"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button>
      </div></div>
    ${def.valor ? `<div class="painel-val">${def.valor}</div>` : ""}
    <div class="seg painel-abas" role="tablist">
      <button type="button" role="tab" data-paba="dados" aria-selected="${PAINEL.aba === "dados"}">Dados</button>
      <button type="button" role="tab" data-paba="origem" aria-selected="${PAINEL.aba === "origem"}">Origem e cálculo</button>
    </div>
    <div class="painel-corpo">
      ${PAINEL.aba === "dados" ? corpoDados(def, d, resumo) : `<div class="origem">${origem || "<p>Origem não descrita.</p>"}</div>`}
    </div>`;
  if (PAINEL.aba === "dados") posDados(p, def, "painel");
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
function fecharPainel() {
  const p = $("#painel"); if (!p) return; p.hidden = true; PAINEL.id = null; document.body.classList.remove("com-painel");
  $$(".item-ativo").forEach(x => x.classList.remove("item-ativo"));
}
Q.abrirPainel = abrirPainel; Q.fecharPainel = fecharPainel;
document.addEventListener("click", e => {
  const p = e.target.closest("#painel"); if (!p) return;
  const ab = e.target.closest("[data-paba]"); if (ab) { PAINEL.aba = ab.dataset.paba; desenharPainel(); return; }
  const a = e.target.closest("[data-acao]"); if (!a) return;
  const def = ITENS.get(PAINEL.id);
  if (a.dataset.acao === "fechar") fecharPainel();
  else if (a.dataset.acao === "recolher") { PAINEL.recolhido = true; desenharPainel(); }
  else if (a.dataset.acao === "expandir") { PAINEL.recolhido = false; desenharPainel(); }
  else if (a.dataset.acao === "pagina") abrirPagina(PAINEL.id);
  else if (a.dataset.acao === "csv" && def) { baixar(`${def.id.replace(/[^\w]+/g, "-")}.csv`, csvItem(def)); aviso("CSV exportado", def.titulo); }
});
function abrirPagina(id) { fecharPainel(); location.hash = "#item/" + encodeURIComponent(id); }
Q.abrirPagina = abrirPagina;

/* clique em item → painel (sem roubar cliques de botões e campos dentro dele) */
document.addEventListener("click", e => {
  const el = e.target.closest("#vista [data-item], #peek [data-item]");
  if (!el || e.target.closest("button, input, a, label, textarea, [data-sem-painel]") && !e.target.closest("button[data-item]")) return;
  abrirPainel(el.dataset.item);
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
  return `<button type="button" class="grp ${g ? "com" : ""}" data-grupo="${esc(wid)}" data-gp="${grupoPadrao || ""}" style="--cg:${G ? G[2] : "transparent"}" data-dica="${G ? `Vinculado ao grupo ${G[1].toLowerCase()}: a seleção vale para todos os blocos dessa cor` : "Sem vínculo: clique para ligar a um grupo de cor"}" aria-label="Grupo de vínculo"><i></i></button>`;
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
    function legenda(i) {
      leg.innerHTML = (o.legTitulo ? `<span class="leg-x">${esc(i == null ? o.legTitulo : (o.rotDica || o.rotX || String)(xs[i], i))}</span>` : (i != null ? `<span class="leg-x">${esc((o.rotDica || o.rotX || String)(xs[i], i))}</span>` : "")) +
        visiveis.map(s => { const k = i == null ? (s.v || []).map((v, j) => ok(v) ? j : -1).filter(j => j >= 0).pop() : i;
          const v = s.tipo === "faixa" ? (k != null && k >= 0 && ok(s.lo[k]) ? `${(s.fmt || fy)(s.lo[k])} a ${(s.fmt || fy)(s.hi[k])}` : "—") : (k != null && k >= 0 ? (s.fmt || (z => n(z, o.casas ?? 1)))(s.v[k]) : "—");
          return `<span class="leg-s"><i class="${s.tipo === "faixa" ? "faixa" : s.tracejado ? "trac" : s.tipo === "barra" || s.tipo === "pilha" ? "barra" : ""}" style="--c:${s.cor}"></i>${esc(s.nome)} <b>${v}</b></span>`; }).join("");
    }
    legenda(null);
    c.marcar = (xv, propria) => {
      const i = xv == null ? null : ix.get(String(xv));
      if (i == null) { mira.setAttribute("visibility", "hidden"); ponto.setAttribute("visibility", "hidden"); legenda(null); return; }
      mira.setAttribute("x1", x(i)); mira.setAttribute("x2", x(i)); mira.setAttribute("visibility", "visible");
      ponto.replaceChildren(); o.series.forEach(s => { if (s.tipo === "linha" || !s.tipo) { const v = s.v[i]; if (ok(v)) S(ponto, "circle", { cx: x(i), cy: y(v), r: 3.2, fill: s.cor, stroke: "var(--surface)", "stroke-width": 1.5 }); } });
      ponto.setAttribute("visibility", "visible"); legenda(i);
      svg.classList.toggle("mira-alheia", !propria);
    };
    const idx = ev => { const r = svg.getBoundingClientRect(); const px = (ev.clientX - r.left) * (w / r.width); return Math.max(0, Math.min(N - 1, Math.floor((px - m.l) / bw))); };
    alvo.addEventListener("pointermove", ev => { mirar(c.eixo, xs[idx(ev)], c); if (!c.eixo) c.marcar(xs[idx(ev)], true); });
    alvo.addEventListener("pointerleave", () => { if (c.eixo) mirar(c.eixo, null, c); else c.marcar(null); });
    if (o.clique) { alvo.style.cursor = "pointer"; alvo.addEventListener("click", ev => o.clique(xs[idx(ev)], idx(ev))); }
  }
  desenhar();
  if (c.eixo) MIRAS.add(c);
  let rt = null, larg = el.clientWidth;
  const ro = new ResizeObserver(() => { if (!svg.isConnected) { ro.disconnect(); return; } if (Math.abs(el.clientWidth - larg) < 4) return; larg = el.clientWidth; clearTimeout(rt); rt = setTimeout(desenhar, 80); });
  ro.observe(el);
  return c;
};
// sparkline de fundo (Grafana stat "Graph mode: Area")
Q.spark = (vals, o = {}) => {
  const v = (vals || []).filter(ok); if (v.length < 2) return "";
  const w = 200, h = 50, mn = Math.min(...v, o.y0 ?? Infinity), mx = Math.max(...v), N = vals.length;
  const x = i => (i / (N - 1)) * w, y = z => h - 3 - (h - 8) * ((z - mn) / ((mx - mn) || 1));
  let d = "", ini = null, fim = null;
  vals.forEach((z, i) => { if (!ok(z)) return; d += `${ini == null ? "M" : "L"}${x(i).toFixed(1)},${y(z).toFixed(1)}`; if (ini == null) ini = i; fim = i; });
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}L${x(fim).toFixed(1)},${h}L${x(ini).toFixed(1)},${h}Z" class="spark-a"/><path d="${d}" class="spark-l" vector-effect="non-scaling-stroke"/></svg>`;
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
  if (r.tela !== "item") fecharPainel();
  $("#lateral").classList.remove("aberta"); $("#veu").hidden = !$("#paleta").hidden ? false : true;
  desenharNav();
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
}
Q.render = render;
function rerender() { render(); }

async function renderFuncao(v, f, abaId, tk) {
  const a = f.abas.find(x => x.id === abaId) || f.abas[0];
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
  if (fid === "mesa") { const d = document.createElement("div"); await preencherTodos(d, true); return ITENS.has(id); }
  if (!f) return false;
  await f.carregar();
  for (const a of f.abas) { const d = document.createElement("div"); d.style.display = "none"; document.body.appendChild(d); try { await a.montar(d, { id: fid, aba: a.id, el: d, remontar() { } }); } catch (e) { } d.remove(); if (ITENS.has(id)) return true; }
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
   9. MESA EM AUTO GRID (Grafana dynamic dashboards: máximo de colunas, largura mínima, altura de linha; ocultar sem dado)
      blocos "stat": valor, sparkline de fundo, Δ com ▲▼ (cor invertível), horário do dado e estado num filete lateral
   ===================================================================================================================== */
const CH_MESA = "quantia-14.mesa";
const MESA_PAD = { cols: 3, altura: "padrao", ordem: null, ocultos: [], ocultarSemDado: false };
const MESA_ST = (() => { const s = ls.json(CH_MESA) || {}; return { atual: { ...MESA_PAD, ...(s.atual || {}) }, layouts: Array.isArray(s.layouts) ? s.layouts : [], ativo: s.ativo || null }; })();
const salvarMesa = () => ls.setJson(CH_MESA, MESA_ST);
const ESTADOS = { ok: "Normal", atencao: "Atenção", alerta: "Alerta", semdados: "Sem dados" };
Q.ESTADOS = ESTADOS;
function todosBlocos() {
  const L = [];
  ORDEM.forEach(fid => (F[fid].blocos || []).forEach(b => L.push({ ...b, id: fid + "." + b.id, fid })));
  L.splice(Math.min(L.length, 4), 0, { id: "casca.alertas", fid: null, titulo: "Alertas por estado", nome: "Caixa de alertas" });
  return L;
}
function ordemBlocos() {
  const L = todosBlocos(), ids = L.map(b => b.id), o = (MESA_ST.atual.ordem || []).filter(id => ids.includes(id));
  return [...o, ...ids.filter(id => !o.includes(id))].map(id => L.find(b => b.id === id));
}
async function renderMesa(v, tk) {
  const cfg = MESA_ST.atual, hoje = HOJE.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  v.innerHTML = `<header class="cab"><div class="cab-l"><h1>Mesa</h1><p class="perg">${esc(hoje)}${MESA_ST.ativo ? ` · layout <b>${esc(MESA_ST.ativo)}</b>` : ""} · <span id="mesa-nota"></span></p></div>
      <div class="cab-r">${MESA_ST.layouts.filter(l => !l.auto).length ? `<span class="seg mini" role="group" aria-label="Layouts salvos">${MESA_ST.layouts.filter(l => !l.auto).slice(0, 4).map(l => `<button type="button" data-layout="${esc(l.nome)}" aria-pressed="${MESA_ST.ativo === l.nome}">${esc(l.nome)}</button>`).join("")}</span>` : ""}
        <button type="button" class="btn" id="btn-pers" data-dica="Colunas, altura, blocos e layouts salvos · tecla E">Personalizar <kbd>E</kbd></button></div></header>
    <div class="mesa" id="mesa" style="--cols:${cfg.cols}" data-altura="${cfg.altura}"></div>`;
  $("#btn-pers").onclick = abrirEdicao;
  $$("[data-layout]", v).forEach(b => b.onclick = () => usarLayout(b.dataset.layout));
  await preencherTodos($("#mesa"), false, tk);
}
async function preencherTodos(box, oculto, tk) {
  const cfg = MESA_ST.atual, blocos = ordemBlocos().filter(b => !cfg.ocultos.includes(b.id));
  box.innerHTML = blocos.map(b => `<article class="stat carregando-bloco" data-bloco="${esc(b.id)}"><header class="stat-cab"><span class="stat-tit">${esc(b.titulo)}</span></header><div class="stat-val esq"></div></article>`).join("");
  await Promise.all(blocos.map(async b => {
    const el = box.querySelector(`[data-bloco="${CSS.escape(b.id)}"]`);
    try { if (b.fid) await F[b.fid].carregar(); } catch (e) { el.outerHTML = statErro(b, e); return; }
    if (tk != null && tk !== TOKEN) return;
    preencherBloco(el, b);
  }));
  notaMesa();
}
function notaMesa() {
  const nota = $("#mesa-nota"); if (!nota) return;
  const ocultos = $$("#mesa .stat.sem-dado-oculto").length, tot = $$("#mesa .stat").length;
  nota.innerHTML = `${tot - ocultos} blocos${ocultos ? ` · ${ocultos} ${ocultos === 1 ? "oculto" : "ocultos"} por falta de dado` : ""}`;
}
function statErro(b, e) { return `<article class="stat est-semdados" data-bloco="${esc(b.id)}"><header class="stat-cab"><span class="stat-tit">${esc(b.titulo)}</span></header><div class="stat-val">${Q.ausente(e.message)}</div><p class="stat-motivo">${esc(e.message)}</p></article>`; }
function preencherBloco(el, b) {
  if (b.id === "casca.alertas") return blocoAlertas(el);
  const wid = "mesa:" + b.id, gp = b.grupo || null;
  const sel = Q.selecao(wid, b.padrao || {}, gp);
  let st; try { st = b.calc(sel) || {}; } catch (e) { console.error(e); st = { motivo: "Erro no cálculo: " + e.message }; }
  const sem = st.valor == null;
  const estado = sem ? "semdados" : st.estado || "ok";
  const d = st.delta, cls = !d || !ok(d.v) ? "" : !d.bom ? "neutro" : (d.v > 0) === (d.bom === "sobe") ? "bom" : "ruim";
  const fr = st.quando ? frescor(st.quando.data, st.quando.prazo || 0, st.quando.rotulo || "Dado") : null;
  const itemDef = st.item ? { ...st.item, quando: st.item.quando || (fr ? fr.html : "") } : { id: "mesa:" + b.id, titulo: b.titulo, valor: sem ? Q.ausente(st.motivo || "") : st.valor, resumo: st.motivo || st.resumo || "", quando: fr ? fr.html : "", origem: st.origem || "", rota: b.rota };
  const attrs = Q.item(itemDef);
  const novo = document.createElement("div");
  novo.innerHTML = `<article class="stat est-${estado} ${sem ? "sem-dado" : ""} ${fr && fr.velho ? "velho" : ""} ${sem && MESA_ST.atual.ocultarSemDado ? "sem-dado-oculto" : ""}" data-bloco="${esc(b.id)}" ${attrs}>
    ${st.serie && !sem ? Q.spark(st.serie, st.sparkOpc) : ""}
    <header class="stat-cab">${b.subs || b.grupo ? Q.botaoGrupo(wid, gp) : ""}<span class="stat-tit">${esc(st.titulo || b.titulo)}</span>${b.subs ? Q.seletor(wid, "sub", b.subs, st.sub || sel.sub, "Submercado") : ""}${b.fid && F[b.fid].ficticio ? `<span class="selo-fict mini" data-dica="Dados fictícios: não existe no app">exemplo</span>` : ""}</header>
    <div class="stat-val">${sem ? `<span class="ausente">—</span>` : `${st.valor}${st.unidade ? `<span class="stat-un">${esc(st.unidade)}</span>` : ""}`}</div>
    ${sem ? `<p class="stat-motivo">${esc(st.motivo || "Sem dado")}</p>` : d ? `<p class="stat-delta ${cls}"><span class="seta">${seta(d.v)}</span> ${d.txt}</p>` : st.apoio ? `<p class="stat-delta neutro">${st.apoio}</p>` : `<p class="stat-delta"></p>`}
    <footer class="stat-pe">${fr ? fr.html : `<span class="fr sem">sem data</span>`}<span class="estado e-${estado}" data-dica="${esc(st.estadoTxt || ESTADOS[estado])}"><i></i>${ESTADOS[estado]}</span></footer>
  </article>`;
  const art = novo.firstElementChild;
  el.replaceWith(art);
  if (b.subs || b.grupo) Q.ouvirVinculo(wid, art, () => { const atual = document.querySelector(`#mesa [data-bloco="${CSS.escape(b.id)}"], [data-bloco="${CSS.escape(b.id)}"]`); if (atual) { preencherBloco(atual, b); notaMesa(); } }, gp);
}
function blocoAlertas(el) {
  const L = alertasAtivos(), cont = { disparado: 0, pendente: 0, recuperando: 0, semdados: 0 };
  L.forEach(a => { cont[a.estado] = (cont[a.estado] || 0) + 1; });
  const art = document.createElement("article");
  art.className = `stat est-${cont.disparado ? "alerta" : cont.pendente ? "atencao" : "ok"}`; art.dataset.bloco = "casca.alertas";
  art.innerHTML = `<header class="stat-cab"><span class="stat-tit">Caixa de alertas</span><a class="stat-link" href="#alertas" data-dica="Abrir a caixa · G A">abrir</a></header>
    <div class="al-mini">${Object.keys(ALE).map(k => `<a href="#alertas" class="al-mini-it e-${k}">${ALE[k].ico}<b>${cont[k] || 0}</b><span>${ALE[k].nome}</span></a>`).join("")}</div>
    <footer class="stat-pe"><span class="fr novo">${contarNaoLidos()} não lidos</span><span class="estado e-${cont.disparado ? "alerta" : "ok"}"><i></i>${cont.disparado ? "Alerta" : "Normal"}</span></footer>`;
  el.replaceWith(art);
}

/* ---------- personalizar: painel lateral contextual (Grafana), sem sair da Mesa ---------- */
function abrirEdicao() {
  if (rota().tela !== "mesa") { Q.ir("#mesa"); setTimeout(abrirEdicao, 300); return; }
  fecharPainel(); fecharPeek();
  const e = $("#edicao"), cfg = MESA_ST.atual, L = ordemBlocos(), pc = paredeCfg();
  e.hidden = false; document.body.classList.add("com-painel");
  const telas = [["mesa", "Mesa"], ["alertas", "Caixa de alertas"], ...ORDEM.map(id => [id, F[id].nome])];
  e.innerHTML = `<div class="painel-cab"><div class="painel-tit"><span class="painel-rot">Mesa</span><h2>Personalizar</h2></div>
      <div class="painel-acoes"><button type="button" class="ico-btn" data-ed="fechar" data-dica="Fechar · Esc" aria-label="Fechar"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button></div></div>
    <div class="painel-corpo ed">
      <section><h3>Colunas no máximo</h3><span class="seg">${[2, 3, 4].map(c => `<button type="button" data-ed="cols" data-v="${c}" aria-pressed="${cfg.cols === c}">${c}</button>`).join("")}</span>
        <p class="fraco">Os blocos têm largura mínima de 230 px: em telas estreitas a grade usa menos colunas sozinha.</p></section>
      <section><h3>Altura dos blocos</h3><span class="seg">${[["curta", "Curta"], ["padrao", "Padrão"], ["alta", "Alta"]].map(([v, t]) => `<button type="button" data-ed="altura" data-v="${v}" aria-pressed="${cfg.altura === v}">${t}</button>`).join("")}</span></section>
      <section><label class="chave"><input type="checkbox" data-ed="semdado" ${cfg.ocultarSemDado ? "checked" : ""}><span>Ocultar blocos sem dado</span></label><p class="fraco">Como a regra "No data" do Grafana: o bloco some enquanto o dado não existir (ex.: Pricing sem curva do SE).</p></section>
      <section><h3>Blocos</h3><ul class="ed-lista">${L.map((b, i) => `<li><label class="chave"><input type="checkbox" data-ed="mostrar" data-v="${esc(b.id)}" ${cfg.ocultos.includes(b.id) ? "" : "checked"}><span>${esc(b.titulo)}<small>${esc(b.fid ? F[b.fid].nome : "Casca")}</small></span></label>
          <span class="ed-ord"><button type="button" class="ico-btn" data-ed="sobe" data-v="${esc(b.id)}" ${i === 0 ? "disabled" : ""} aria-label="Subir">↑</button><button type="button" class="ico-btn" data-ed="desce" data-v="${esc(b.id)}" ${i === L.length - 1 ? "disabled" : ""} aria-label="Descer">↓</button></span></li>`).join("")}</ul></section>
      <section><h3>Layouts salvos</h3>
        <div class="ed-salvar"><input type="text" id="ed-nome" placeholder="Nome, ex.: Abertura" maxlength="28" aria-label="Nome do layout"><button type="button" class="btn prim" data-ed="salvar">Salvar</button></div>
        <ul class="ed-layouts">${MESA_ST.layouts.length ? MESA_ST.layouts.map(l => `<li class="${MESA_ST.ativo === l.nome ? "ativo" : ""}"><span><b>${esc(l.nome)}</b><small>${l.auto ? "guardado sozinho antes da troca · " : ""}${dh(l.salvo_em)} · ${l.cfg.cols} colunas · ${l.cfg.altura === "padrao" ? "padrão" : l.cfg.altura}</small></span>
          <span><button type="button" class="btn mini" data-ed="usar" data-v="${esc(l.nome)}">Usar</button><button type="button" class="ico-btn" data-ed="apagar" data-v="${esc(l.nome)}" aria-label="Excluir o layout ${esc(l.nome)}" data-dica="Excluir">×</button></span></li>`).join("") : `<li class="fraco">Nenhum layout salvo ainda.</li>`}</ul>
        <button type="button" class="btn" data-ed="padrao">Restaurar o padrão</button>
        <p class="fraco">Trocar ou restaurar nunca apaga o que estava na tela: o layout anterior fica guardado como “Anterior”.</p></section>
      <section><h3>Modo parede</h3><p class="fraco">Telas que giram na parede (tecla P; Esc sai).</p>
        <ul class="ed-lista">${telas.map(([id, nome]) => `<li><label class="chave"><input type="checkbox" data-ed="parede" data-v="${id}" ${pc.telas.includes(id) ? "checked" : ""}><span>${esc(nome)}</span></label></li>`).join("")}</ul>
        <span class="seg">${[15, 30, 60].map(s => `<button type="button" data-ed="pseg" data-v="${s}" aria-pressed="${pc.seg === s}">${s} s</button>`).join("")}</span></section>
    </div>`;
  const nome = $("#ed-nome"); nome.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); salvarLayout(nome.value); } });
}
function fecharEdicao() { const e = $("#edicao"); if (e && !e.hidden) { e.hidden = true; if ($("#painel").hidden) document.body.classList.remove("com-painel"); } }
Q.abrirEdicao = abrirEdicao;
function mudouMesa(redesenhar = true) { MESA_ST.ativo = null; salvarMesa(); if (rota().tela === "mesa" && redesenhar) { const m = $("#mesa"); if (m) { m.style.setProperty("--cols", MESA_ST.atual.cols); m.dataset.altura = MESA_ST.atual.altura; preencherTodos(m, false, TOKEN); } } }
const copia = o => JSON.parse(JSON.stringify(o));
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
  const cfgNova = copia(l.cfg);
  if (!l.auto) guardarAnterior(); else MESA_ST.layouts = MESA_ST.layouts.filter(x => x !== l).concat(l.auto && JSON.stringify(l.cfg) !== JSON.stringify(MESA_ST.atual) ? [{ nome: "Anterior", auto: true, salvo_em: isoHora(new Date()), cfg: copia(MESA_ST.atual) }] : []);
  MESA_ST.atual = { ...MESA_PAD, ...cfgNova }; MESA_ST.ativo = l.auto ? null : nome; salvarMesa();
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
  else if (k === "altura") { cfg.altura = v; mudouMesa(); }
  else if (k === "sobe" || k === "desce") { const ids = ordemBlocos().map(x => x.id), i = ids.indexOf(v), j = i + (k === "sobe" ? -1 : 1); if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; cfg.ordem = ids; mudouMesa(); }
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
  if (k === "semdado") { cfg.ocultarSemDado = b.checked; mudouMesa(); }
  else if (k === "mostrar") { cfg.ocultos = b.checked ? cfg.ocultos.filter(x => x !== v) : [...cfg.ocultos, v]; mudouMesa(); }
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
  const m = $('#mesa [data-bloco="casca.alertas"]'); if (m) blocoAlertas(m);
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
  atualizarContador(); desenharNav();
  aviso(`Novo alerta · ${ALE[a.estado].nome}`, a.titulo, () => { location.hash = "#alertas/" + encodeURIComponent(a.id); });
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
    { titulo: "Modo parede", sub: "tela cheia que gira a Mesa e as telas marcadas", chaves: ["parede", "quiosque", "kiosk", "tv", "tela cheia", "playlist"], atalho: "P", acao: iniciarParede },
    { titulo: "Personalizar Mesa", sub: "colunas, altura, blocos e layouts salvos", chaves: ["personalizar", "mesa", "layout", "colunas", "editar", "blocos"], atalho: "E", acao: abrirEdicao },
    { titulo: "Salvar layout da Mesa", sub: "guardar a Mesa atual com um nome", chaves: ["salvar", "layout", "mesa"], acao: () => { abrirEdicao(); setTimeout(() => { const i = $("#ed-nome"); if (i) i.focus(); }, 60); } },
    { titulo: "Marcar todos os alertas como lidos", chaves: ["alertas", "lidos", "limpar", "caixa"], acao: () => { alertasTodos().forEach(a => { ALST.lidos[a.id] = isoHora(new Date()); }); salvarAl(); atualizarContador(); aviso("Alertas", "todos marcados como lidos"); if (rota().tela === "alertas") render(); } },
    { titulo: "Recolher ou expandir a barra lateral", chaves: ["barra", "lateral", "menu", "recolher", "sidebar"], acao: recolherLateral },
    { titulo: "Atalhos de teclado", sub: "lista pesquisável", chaves: ["atalhos", "ajuda", "teclado", "help"], atalho: "?", acao: () => abrirAjuda() },
  ];
  MESA_ST.layouts.filter(l => !l.auto).forEach(l => L.push({ titulo: `Layout: ${l.nome}`, sub: "usar este layout na Mesa", chaves: ["layout", l.nome, "mesa"], acao: () => usarLayout(l.nome) }));
  return L.map(x => ({ ...x, grupo: "Ações" }));
}
function itensPaleta() {
  const L = [];
  L.push({ grupo: "Funções", func: "mesa", titulo: "Mesa", sub: "blocos de todas as funções", chaves: ["mesa", "inicio", "home", "painel"], atalho: "G 0", icone: "mesa", acao: () => Q.ir("#mesa") });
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
  ["Detalhe", "passar o mouse", "Dica curta com o número e a data"], ["Detalhe", "Espaço", "Prévia flutuante do item focado (peek)"],
  ["Detalhe", "↑ ↓  ou  J K", "Com a prévia aberta: próximo item, a prévia acompanha"], ["Detalhe", "clique  ou  Enter", "Painel lateral de detalhe (Dados · Origem e cálculo)"],
  ["Detalhe", "Enter no painel", "Página inteira do item"], ["Detalhe", "Esc", "Fecha a prévia, o painel ou volta da página"],
  ["Mesa", "E", "Personalizar: colunas, altura, blocos, layouts salvos"], ["Mesa", "clique no ponto de cor", "Ligar o bloco a um grupo de vínculo (a seleção se propaga)"],
  ["Caixa de alertas", "J K  ou  ↑ ↓", "Percorrer os alertas"], ["Caixa de alertas", "U", "Marcar como lida ou não lida"],
  ["Caixa de alertas", "S  e  1 a 4", "Silenciar até… (1 hora, 18h, amanhã 9h, segunda 9h)"], ["Caixa de alertas", "Enter", "Abrir o alerta na função"],
  ["Mercado", "setas", "Mover na grade produto × período"], ["Mercado", "Enter", "Abrir a profundidade e os negócios do produto"],
  ["Mercado", "Espaço", "Composição do preço derivado (trimestre, semestre, ano, spread)"],
  ["Geral", "T", "Tema claro ou escuro"], ["Geral", "P", "Modo parede (Esc sai)"],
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
  if (MENU.aberto) { if (k === "Escape") { e.preventDefault(); fecharMenus(); return; } if (MENU.aberto.tecla && MENU.aberto.tecla(k)) { e.preventDefault(); fecharMenus(); return; } if (/^[0-9]$/.test(k)) { e.preventDefault(); return; } }
  if (PAREDE.ativo) { if (k === "Escape") { e.preventDefault(); sairParede(); } else if (k === "ArrowRight") { e.preventDefault(); passoParede(1); } else if (k === "ArrowLeft") { e.preventDefault(); passoParede(-1); } return; }
  if (emCampo(e.target)) { if (k === "Escape") { e.target.blur(); e.preventDefault(); } return; }
  if (e.ctrlKey || e.metaKey || e.altKey || k === "Dead" || e.isComposing) return;
  // sequência G …
  if (SEQ.g) {
    SEQ.g = false; clearTimeout(SEQ.t); seqHint(false);
    if (/^[0-9]$/.test(k)) { e.preventDefault(); irFuncao(k); return; }
    if (k === "a" || k === "A") { e.preventDefault(); Q.ir("#alertas"); return; }
    if (k === "m" || k === "M") { e.preventDefault(); Q.ir("#mesa"); return; }
    return;
  }
  if (e.shiftKey && (k === "ArrowRight" || k === "ArrowLeft")) { e.preventDefault(); trocarAba(k === "ArrowRight" ? 1 : -1); return; }
  // camadas de detalhe
  const foco = document.activeElement && document.activeElement.closest ? document.activeElement.closest("[data-item]") : null;
  if (PEEK.id) {
    if (k === " " || k === "Escape") { e.preventDefault(); const el = PEEK.el; fecharPeek(); if (el) el.focus(); return; }
    if (k === "ArrowDown" || k === "ArrowRight" || k === "j" || k === "J") { e.preventDefault(); const el = moverFoco(PEEK.el, 1); abrirPeek(el); return; }
    if (k === "ArrowUp" || k === "ArrowLeft" || k === "k" || k === "K") { e.preventDefault(); const el = moverFoco(PEEK.el, -1); abrirPeek(el); return; }
    if (k === "Enter") { e.preventDefault(); const id = PEEK.id; fecharPeek(); abrirPainel(id); return; }
  }
  if (Q.teclaTela && Q.teclaTela(e)) { e.preventDefault(); return; }
  if (k === " " && foco) { e.preventDefault(); abrirPeek(foco); return; }
  if (k === "Enter" && PAINEL.id && !$("#painel").hidden && (!foco || foco.dataset.item === PAINEL.id || document.activeElement.closest("#painel"))) { e.preventDefault(); abrirPagina(PAINEL.id); return; }
  if (k === "Enter" && foco) { e.preventDefault(); abrirPainel(foco.dataset.item); return; }
  if (k === "Escape") {
    if (MENU.aberto) { fecharMenus(); return; }
    if (!$("#edicao").hidden) { fecharEdicao(); return; }
    if (!$("#painel").hidden) { const id = PAINEL.id; fecharPainel(); const el = id && $(`#vista [data-item="${CSS.escape(id)}"]`); if (el) el.focus(); return; }
    if ($("#lateral").classList.contains("aberta")) { $("#lateral").classList.remove("aberta"); $("#veu").hidden = true; return; }
    return;
  }
  if (k === "/") { e.preventDefault(); abrirPaleta(); return; }
  if (k === "?") { e.preventDefault(); abrirAjuda(); return; }
  if (k === "g" || k === "G") { SEQ.g = true; seqHint(true); SEQ.t = setTimeout(() => { SEQ.g = false; seqHint(false); }, 1500); return; }
  if (/^[0-6]$/.test(k)) { e.preventDefault(); irFuncao(k); return; }
  if (k === "a" || k === "A") { Q.ir("#alertas"); return; }
  if (k === "t" || k === "T") { alternarTema(); return; }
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
  fecharPainel(); fecharEdicao(); fecharPeek(); fecharPaleta(); fecharAjuda();
  document.body.classList.add("parede");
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
  PAREDE.ativo = false; clearInterval(PAREDE.t); document.body.classList.remove("parede"); $("#parede-barra").hidden = true;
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
function recolherLateral() { const r = !document.body.classList.contains("lat-recolhida"); document.body.classList.toggle("lat-recolhida", r); ls.set("quantia-14.lateral", r ? "recolhida" : ""); }
Q.iniciar = function () {
  textoTema();
  if (ls.get("quantia-14.lateral") === "recolhida") document.body.classList.add("lat-recolhida");
  $("#btn-paleta").onclick = () => abrirPaleta(); $("#btn-paleta-m").onclick = () => abrirPaleta();
  $("#btn-tema").onclick = alternarTema; $("#btn-ajuda").onclick = () => abrirAjuda(); $("#btn-parede").onclick = iniciarParede;
  $("#btn-recolher").onclick = recolherLateral;
  $("#btn-menu").onclick = () => { $("#lateral").classList.add("aberta"); $("#veu").hidden = false; };
  $("#veu").onclick = () => { fecharPaleta(); fecharAjuda(); $("#lateral").classList.remove("aberta"); $("#veu").hidden = true; };
  addEventListener("hashchange", render);
  render();
  // carrega todas as funções em segundo plano: alertas, contador e paleta ficam completos sem abrir cada tela
  Promise.allSettled(ORDEM.map(id => F[id].carregar())).then(() => { atualizarContador(); desenharNav(); });
  setInterval(novoAlertaVivo, INTERVALO);
};
})();
