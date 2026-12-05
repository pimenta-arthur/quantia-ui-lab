/* casca.js · variante 13 · Clássica hub (app)
 *
 * A casca do hub: topo com a barra de funções (0 Mesa, 1–6), linha de abas, área de conteúdo, inspetor à direita
 * (Alertas e Detalhe, tecla I), ajuda (?), comando (/), tema (T), metodologia (M), roteamento por hash "#<func>/<aba>"
 * e a Mesa (blocos de cada função). O conteúdo de cada função vem de funcoes/<id>.js, que se registra com Hub.registrar.
 * ATENÇÃO: esta pasta contém DADOS REAIS (./dados/ é cópia do que o app serve). Não commitar, não copiar para fora.
 *
 * ------------------------------------------------------------------------------------------------------------------
 * API (window.Hub)
 *
 *   Hub.registrar({
 *     id,                 // "band" | "risk" | "nen" | "hyd" | "mkt" | "res" (a posição na barra e a tecla são fixas)
 *     nome?, longo?,      // nome curto na barra e nome longo na linha de abas (padrão: os da tabela FUNCOES abaixo)
 *     pergunta?,          // linha cinza do bloco da Mesa
 *     chip?,              // texto ou fn() → texto curto ao lado do nome na barra (ex.: "3" alertas); opcional
 *     abas: [{ id, nome, montar(area, ctx) }],   // até 4 abas; montar pode ser async (a casca mostra "Carregando…"
 *                         //  e, se der erro, a mensagem do erro no lugar da aba)
 *     bloco?(el, ctx),    // preenche o corpo do bloco da Mesa (el já vem dentro do cartão com título e "abrir →")
 *     alertas?(),         // → [{ nivel: "alto" | "info", texto, quando?, aba? }]; a casca junta os de todas as funções
 *     metodologia?,       // id da aba aberta pela tecla M (padrão: a aba "metodologia", se existir)
 *     comando?(args, ctx) // "/nen 2027" → comando(["2027"]) depois de abrir a função; devolve true se tratou
 *   })
 *   ctx = { id, aba, area, remontar() }      // remontar() redesenha a aba atual no mesmo ponto da rolagem
 *
 *   Hub.detalhe(titulo, conteudo, opc?)      // abre o inspetor na aba Detalhe; conteudo = html (string),
 *                                            //  fn(el) que desenha em el, ou { l: [[rótulo, valor]…], n: "nota" }
 *   Hub.k(alvo)                              // → atributo data-k="…" para pôr num elemento clicável (td.k, .tile.k…);
 *                                            //  alvo = fn() chamada no clique/Enter ou { t, l, n } (vira Hub.detalhe)
 *   Hub.carregar(caminho)                    // → Promise do JSON em ./dados/<caminho> (com cache); se faltar o
 *                                            //  arquivo, rejeita com Error("Falta o arquivo dados/<caminho> (404)…")
 *   Hub.carregarScript(caminho)              // → Promise; injeta ./dados/<caminho> (.js que define window.X) uma vez
 *   Hub.dicaEm(el, html | fn)                // dica em HTML ao passar o mouse (data-dica="texto" também funciona)
 *   Hub.alertas()                            // recalcula os alertas (chame quando o estado da função mudar)
 *   Hub.atualizarBloco(id)                   // redesenha o bloco da função na Mesa, se ela estiver aberta
 *   Hub.ir("#nen/compra"), Hub.rota()        // navegação
 *   Hub.u                                    // utilidades: esc, n, nf, dn, sn, rs, pct, rot, rotLongo, dataBr,
 *                                            //  dataHoraBr, MES, parseNum, sx, path, eixo, S (svg), ls, copiar
 *
 * Para acrescentar uma função: crie funcoes/<id>.js (e .css, se precisar) e inclua <script src> (e <link>) em
 * index.html, depois de casca.js. Enquanto não houver registro, a função aparece na barra e na Mesa "em construção".
 * ------------------------------------------------------------------------------------------------------------------ */
(() => {
"use strict";
const $ = s => document.querySelector(s);

/* ---------------- utilidades (expostas em Hub.u) ---------------- */
const MENOS = "−";
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ok = v => v != null && isFinite(v);
const n = (v, c = 0) => !ok(v) ? "—" : (v < 0 && Math.abs(v) >= 0.5 * 10 ** -c ? MENOS : "") + Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const nf = n;
const dn = (v, c = 1) => n(v, c);
const sn = (v, c = 0) => !ok(v) ? "—" : (v >= 0.5 * 10 ** -c ? "+" : v <= -0.5 * 10 ** -c ? MENOS : "") + Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const rs = (v, c = 2) => !ok(v) ? "—" : (v < 0 && Math.abs(v) >= 0.5 * 10 ** -c ? MENOS : "") + "R$ " + Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const pct = (v, c = 0) => !ok(v) ? "—" : n(v * 100, c) + "%";
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MESL = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const rot = p => `${MES[+p.slice(5, 7) - 1]}/${p.slice(2, 4)}`;
const rotLongo = p => `${MESL[+p.slice(5, 7) - 1]} de ${p.slice(0, 4)}`;
const dataBr = s => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(2, 4)}`;
const dataHoraBr = s => dataBr(s) + (s.length > 10 ? " " + s.slice(11, 16) : "");
const parseNum = s => { if (s == null) return null; s = String(s).trim().replace(/\s/g, "").replace(/R\$/i, "").replace(/[−–]/g, "-"); if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", "."); const v = Number(s); return isFinite(v) ? v : null; };
const sx = (d0, d1, r0, r1) => v => r0 + (v - d0) / ((d1 - d0) || 1) * (r1 - r0);
const path = pts => pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
const passo = (lo, hi, alvo = 5) => { const r = (hi - lo) / alvo || 1, p = Math.pow(10, Math.floor(Math.log10(r))), f = r / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; };
function eixo(lo, hi, alvo = 5) {
  if (lo === hi) { lo -= 1; hi += 1; }
  const s = passo(lo, hi, alvo), a = Math.floor(lo / s) * s, b = Math.ceil(hi / s) * s, t = [];
  for (let v = a; v <= b + 1e-9; v += s) t.push(+v.toFixed(6));
  return { a, b, t };
}
const NS = "http://www.w3.org/2000/svg";
function S(pai, tag, at = {}, txt) {
  const e = document.createElementNS(NS, tag);
  for (const k in at) if (at[k] != null) e.setAttribute(k, at[k]);
  if (txt != null) e.textContent = txt;
  if (pai) pai.appendChild(e);
  return e;
}
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } },
  json(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, setJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
function copiar(txt) {
  const plano = () => { const t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select();
    let r = false; try { r = document.execCommand("copy"); } catch (e) { } t.remove(); return Promise.resolve(r ? "Tabela copiada" : "Selecione e copie manualmente"); };
  try { return navigator.clipboard.writeText(txt).then(() => "Tabela copiada; cole no Excel", plano); } catch (e) { return plano(); }
}

/* ---------------- funções: posição fixa na barra ---------------- */
const FUNCOES = [
  { id: "band", nome: "Bandeiras", longo: "Forecast Bandeiras", pergunta: "Qual a bandeira tarifária dos próximos meses?" },
  { id: "risk", nome: "PLD diário", longo: "Risk Lab DESSEM · PLD diário", pergunta: "Onde está o PLD do dia contra o DECOMP?" },
  { id: "nen", nome: "Pricing", longo: "Pricing Descolamento · NE e N", pergunta: "Quanto o NE e o N descolam do SE e a que preço comprar e vender?" },
  { id: "hyd", nome: "Hidrologia", longo: "Hydro Inflow Similarity · ENA", pergunta: "Quanta água vai chegar nos próximos meses?" },
  { id: "mkt", nome: "Mercado", longo: "Mercado · BBCE", pergunta: "Onde o mercado negocia o SE hoje?", fora: true },
  { id: "res", nome: "Research", longo: "Research · Morning Call", pergunta: "O que o research espera para o PLD?", fora: true },
].map((f, i) => ({ ...f, tecla: String(i + 1) }));
const REG = {};
const fun = id => FUNCOES.find(f => f.id === id);
const reg = id => REG[id];
const nomeF = id => (REG[id] && REG[id].nome) || fun(id).nome;
const longoF = id => (REG[id] && REG[id].longo) || fun(id).longo;

/* ---------------- carregamento dos dados (./dados/…) ---------------- */
const CACHE = {}, SCRIPTS = {};
function carregar(caminho) {
  if (!CACHE[caminho]) CACHE[caminho] = fetch(`dados/${caminho}`, { cache: "no-cache" }).then(r => {
    if (!r.ok) throw new Error(`Falta o arquivo dados/${caminho} (${r.status}). Copie-o de data/serving/ do app para a pasta dados/ da variante 13.`);
    return r.json();
  }).catch(e => { delete CACHE[caminho]; throw e instanceof SyntaxError ? new Error(`dados/${caminho} não é um JSON válido (${e.message}).`) : e.message && /Falta|JSON/.test(e.message) ? e : new Error(`Não consegui ler dados/${caminho}: ${e.message}. Abra a página pelo servidor (http://127.0.0.1:8787/…), não pelo arquivo.`); });
  return CACHE[caminho];
}
function carregarScript(caminho) {
  if (!SCRIPTS[caminho]) SCRIPTS[caminho] = new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = `dados/${caminho}`;
    s.onload = () => res(); s.onerror = () => { delete SCRIPTS[caminho]; rej(new Error(`Falta o arquivo dados/${caminho}.`)); };
    document.head.appendChild(s);
  });
  return SCRIPTS[caminho];
}

/* ---------------- detalhe clicável (data-k) e dicas ---------------- */
let DETK = new Map(), detN = 0;
const k = alvo => { const id = "k" + (++detN); DETK.set(id, alvo); return `data-k="${id}"`; };
const DICAS = new WeakMap();
const dicaEm = (el, conteudo) => { DICAS.set(el, conteudo); return el; };
function abreK(id) {
  const a = DETK.get(id); if (!a) return false;
  if (typeof a === "function") a(); else detalhe(a.t, a, { de: a.de });
  return true;
}

/* ---------------- Mesa ---------------- */
const HUB_PADRAO = FUNCOES.map(f => f.id), HUB_CHAVE = "quantia-13-hub";
function hubCfg() {
  let c = ls.json(HUB_CHAVE);
  if (!c || !Array.isArray(c.ordem)) c = { ordem: HUB_PADRAO.slice(), ocultos: [] };
  if (!Array.isArray(c.ocultos)) c.ocultos = [];
  HUB_PADRAO.forEach(id => { if (!c.ordem.includes(id)) c.ordem.push(id); });
  c.ordem = c.ordem.filter(id => HUB_PADRAO.includes(id));
  return c;
}
let personalizando = false;
const hojeTxt = () => { const d = new Date(); return d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", year: "2-digit" }); };
function pagMesa(main) {
  const c = hubCfg();
  const perso = personalizando ? `<div class="perso"><div class="cab-linha"><h2 style="font-size:1rem">Personalizar a Mesa</h2><span class="leg">Marque o que aparece e mova com ← →. Fica guardado neste navegador.</span></div>
    <ol>${c.ordem.map((id, i) => `<li><label><input type="checkbox" data-mostra="${id}" ${c.ocultos.includes(id) ? "" : "checked"}> ${esc(nomeF(id))}</label>
      <button class="btn ic" data-move="${id}:-1" ${i === 0 ? "disabled" : ""} aria-label="Mover ${esc(nomeF(id))} para antes">←</button><button class="btn ic" data-move="${id}:1" ${i === c.ordem.length - 1 ? "disabled" : ""} aria-label="Mover ${esc(nomeF(id))} para depois">→</button></li>`).join("")}</ol>
    <div class="pm"><button class="btn prim" id="p-ok">Concluir</button><button class="btn" id="p-reset">Restaurar o padrão</button></div></div>` : "";
  const vis = c.ordem.filter(id => !c.ocultos.includes(id));
  main.innerHTML = `<section class="hub-cab"><div class="tit"><p class="rotulo">Mesa · ${esc(hojeTxt())}</p><h1>O dia da mesa em seis respostas</h1></div>
    <div class="hub-dir"><p class="meta"><span>Contas e dados do app (cópia local)</span><span class="selo-real">dados reais · não publicar</span></p><button class="btn" id="b-perso" aria-pressed="${personalizando}">${personalizando ? "Fechar personalização" : "Personalizar"}</button></div></section>
    ${perso}<section class="hub" id="hub">${vis.length ? "" : `<p class="leg">Todos os blocos estão escondidos. Use “Personalizar”.</p>`}</section>`;
  const hub = $("#hub");
  vis.forEach(id => { const art = document.createElement("article"); art.className = "bloco-h"; art.dataset.ir = id; art.tabIndex = 0; hub.appendChild(art); desenhaBloco(art, id); });
}
function desenhaBloco(art, id) {
  const f = fun(id), r = reg(id);
  art.setAttribute("aria-label", `${nomeF(id)}: abrir com a tecla ${f.tecla}`);
  art.innerHTML = `<div class="topo-c"><h2>${esc(nomeF(id))}</h2><a class="abre" href="#${id}">abrir →</a><span class="tecla">${f.tecla}</span></div>
    <p class="perg">${esc((r && r.pergunta) || f.pergunta)}</p><div class="bloco-corpo"></div>`;
  const el = art.querySelector(".bloco-corpo");
  if (!r || !r.bloco) { el.innerHTML = emConstrucao(id, true); return; }
  el.innerHTML = `<p class="det carregando">Carregando…</p>`;
  Promise.resolve().then(() => r.bloco(el, { id, mesa: true })).catch(e => { el.innerHTML = `<p class="erro-dados">${esc(e.message || e)}</p>`; });
}
function atualizarBloco(id) {
  if (rota.id !== "inicio") return;
  const art = document.querySelector(`.bloco-h[data-ir="${id}"]`); if (art) desenhaBloco(art, id);
}
function emConstrucao(id, curto) {
  const f = fun(id);
  const txt = f.fora ? "Não existe no app original: entra na etapa 2 como exemplo marcado, sem dados reais." : "Em construção: a função entra na etapa 2, com os dados e as contas do app.";
  return curto ? `<p class="resp fraco">Em construção</p><p class="det">${txt}</p><div class="mini construcao" aria-hidden="true"></div>`
    : `<section class="cab"><p class="rotulo">${esc(longoF(id))}</p><h1>Em construção</h1><p class="lead">${txt}</p></section>`;
}

/* ---------------- função e abas ---------------- */
let rota = { id: "inicio", aba: null };
function lerHash() {
  const [id, aba] = (location.hash.slice(1) || "inicio").split("/");
  if (!fun(id)) return { id: "inicio", aba: null };
  const abas = reg(id) ? reg(id).abas : [];
  return { id, aba: abas.some(a => a.id === aba) ? aba : (abas[0] ? abas[0].id : null) };
}
let montagem = 0;
function montaAba(main) {
  const r = reg(rota.id), a = r.abas.find(x => x.id === rota.aba), meu = ++montagem;
  main.innerHTML = `<div class="area" id="area"><p class="carregando">Carregando os dados…</p></div>`;
  const area = $("#area");
  const ctx = { id: rota.id, aba: rota.aba, area, remontar: () => { const y = scrollY; montaAba(main); requestAnimationFrame(() => scrollTo(0, y)); } };
  Promise.resolve().then(() => { area.innerHTML = ""; return a.montar(area, ctx); })
    .then(() => { if (meu === montagem) { prepara(area); alertas(); } })
    .catch(e => { console.warn(e); if (meu === montagem) area.innerHTML = `<section class="cab"><p class="rotulo">${esc(longoF(rota.id))}</p><h1>Não foi possível montar esta aba</h1><p class="erro-dados">${esc(e.message || e)}</p></section>`; });
}
function render() {
  rota = lerHash(); DETK = new Map(); detN = 0;
  const main = $("#main");
  if (rota.id === "inicio") pagMesa(main);
  else if (!reg(rota.id)) main.innerHTML = emConstrucao(rota.id, false);
  else montaAba(main);
  $("#nav").innerHTML = `<a href="#inicio" ${rota.id === "inicio" ? 'aria-current="page"' : ""}>Mesa <span class="tecla">0</span></a>` +
    FUNCOES.map(f => { const r = reg(f.id), ch = r && r.chip ? (typeof r.chip === "function" ? r.chip() : r.chip) : "";
      return `<a href="#${f.id}" title="${esc(longoF(f.id))}" ${rota.id === f.id ? 'aria-current="page"' : ""} class="${r ? "" : "nao-reg"}">${esc(nomeF(f.id))}${ch ? ` <span class="chip-f">${esc(ch)}</span>` : ""} <span class="tecla">${f.tecla}</span></a>`; }).join("");
  const r = reg(rota.id);
  const abas = rota.id === "inicio" ? [{ id: "inicio", nome: "Visão da mesa" }] : r ? r.abas : [{ id: "-", nome: "Em construção" }];
  const atual = rota.id === "inicio" ? "inicio" : rota.aba || "-";
  const met = metAba(rota.id);
  $("#linha-abas").innerHTML = `<span class="fn-nome">${rota.id === "inicio" ? "Mesa · as seis funções" : esc(longoF(rota.id))}</span>
    <div class="abas" role="tablist">${abas.map(a => `<button role="tab" data-aba="${a.id}" aria-selected="${a.id === atual}">${esc(a.nome)}</button>`).join("")}</div>
    <span class="dir">${rota.id === "inicio" ? `<span class="rod"><span class="tecla">1</span>–<span class="tecla">6</span> funções</span>` : `<span class="rod"><span class="tecla">←</span> <span class="tecla">→</span> abas</span>${met ? `<span class="rod"><span class="tecla">M</span> metodologia</span>` : ""}`}</span>`;
  document.title = rota.id === "inicio" ? "Mesa · Quantia" : nomeF(rota.id) + " · Quantia";
  if (rota.id === "inicio") prepara(main);
  alertas();
}
const metAba = id => { const r = reg(id); if (!r) return null; const m = r.metodologia || "metodologia"; return r.abas.some(a => a.id === m) ? m : null; };
function prepara(raiz) {
  raiz.querySelectorAll("td.k").forEach(td => td.tabIndex = -1);
  raiz.querySelectorAll("table").forEach(t => { const p = t.querySelector("td.k"); if (p) p.tabIndex = 0; });
  colore(raiz);
}
function colore(raiz) {
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: x => /[▲▼]/.test(x.nodeValue) && !x.parentNode.closest(".seta, input, textarea, title, .sem-cor") ? 1 : 2 });
  const nos = []; while (w.nextNode()) nos.push(w.currentNode);
  nos.forEach(x => {
    const svg = x.parentNode.closest("svg"), frag = document.createDocumentFragment();
    x.nodeValue.split(/([▲▼])/).forEach(p => {
      if (!p) return;
      if (p === "▲" || p === "▼") { const e = svg ? document.createElementNS(NS, "tspan") : document.createElement("span"); e.setAttribute("class", "seta " + (p === "▲" ? "sobe" : "desce")); e.textContent = p; frag.appendChild(e); }
      else frag.appendChild(document.createTextNode(p));
    });
    x.parentNode.replaceChild(frag, x);
  });
}
const ir = h => { if (location.hash !== h) location.hash = h; else render(); };
window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });

/* ---------------- inspetor: alertas e detalhe ---------------- */
let AV = [], iAba = "alertas", detAtual = null, lerT;
const LIDOS = new Set();
let iAberto = ls.get("quantia-13-insp") !== "fechado";
const chaveAv = a => a.f + "|" + a.texto;
function alertas() {
  const L = [];
  Object.values(REG).forEach(r => { if (!r.alertas) return; try { (r.alertas() || []).forEach(a => L.push({ ...a, f: r.id })); } catch (e) { console.warn(e); } });
  L.sort((a, b) => (a.nivel === "alto" ? 0 : 1) - (b.nivel === "alto" ? 0 : 1));
  AV = L;
  if (iAba === "alertas") renderInsp(true); else pintaBadge();
}
const naoLidos = () => AV.filter(a => !LIDOS.has(chaveAv(a))).length;
function pintaBadge() {
  const x = naoLidos(), b = $("#badge");
  b.textContent = x; b.classList.toggle("zero", !x); $("#i-cont").textContent = x; $("#i-cont").classList.toggle("zero", !x);
}
function pisca() { const j = $("#insp"); j.classList.remove("pisca"); void j.offsetWidth; j.classList.add("pisca"); }
function renderInsp(manterRolagem) {
  $("#corpo").dataset.insp = iAberto ? "aberto" : "fechado";
  $("#b-insp").setAttribute("aria-pressed", iAberto);
  document.querySelectorAll("[data-ia]").forEach(b => b.setAttribute("aria-selected", b.dataset.ia === iAba));
  const c = $("#i-corpo"), sc = c.scrollTop;
  if (iAba === "alertas") {
    c.innerHTML = AV.length ? `<ul class="i-lista">${AV.map((a, i) => { const nl = !LIDOS.has(chaveAv(a)); return `<li data-av="${i}" class="${nl ? "nl" : ""}" title="Abrir ${esc(nomeF(a.f))}"><span class="lin1">${a.quando ? `<span>${esc(a.quando)}</span>` : ""}<span class="fnn">${esc(nomeF(a.f))}</span>${nl ? `<span class="novo">novo</span>` : ""}</span><span class="txt ${a.nivel === "alto" ? "nivel-a" : ""}">${esc(a.texto)}</span></li>`; }).join("")}</ul>
      <p class="i-pe">Avisos das funções já construídas, calculados dos dados e das entradas desta sessão. Clique num aviso para abrir a função.</p>`
      : `<div class="i-det"><p class="vazio">Nenhum aviso agora.</p></div>`;
    clearTimeout(lerT);
    if (iAberto) lerT = setTimeout(() => { if (iAberto && iAba === "alertas") { AV.forEach(a => LIDOS.add(chaveAv(a))); c.querySelectorAll("li.nl").forEach(l => l.classList.remove("nl")); c.querySelectorAll(".novo").forEach(x => x.remove()); pintaBadge(); } }, 4000);
  } else {
    if (!detAtual) c.innerHTML = `<div class="i-det"><p class="vazio">Clique num número, mês ou barra da página (ou ande pela tabela com as setas e tecle Enter) para ver o detalhe aqui.</p></div>`;
    else {
      c.innerHTML = `<div class="i-det"><p class="de">${esc(detAtual.de || "")}</p><h3>${esc(detAtual.t)}</h3><div class="i-conteudo"></div></div>`;
      const el = c.querySelector(".i-conteudo"), x = detAtual.c;
      try {
        if (typeof x === "function") x(el);
        else if (typeof x === "string") el.innerHTML = x;
        else if (x) el.innerHTML = `${(x.l || []).length ? `<dl>${x.l.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>` : ""}${x.n ? `<p class="leg">${esc(x.n)}</p>` : ""}`;
      } catch (e) { el.innerHTML = `<p class="erro-dados">${esc(e.message)}</p>`; }
    }
  }
  if (manterRolagem) c.scrollTop = sc; else if (iAba === "det") c.scrollTop = 0;
  colore(c); pintaBadge();
}
function abreInsp(aba) { iAberto = true; ls.set("quantia-13-insp", "aberto"); if (aba) iAba = aba; renderInsp(); }
function alternaInsp() { iAberto = !iAberto; ls.set("quantia-13-insp", iAberto ? "aberto" : "fechado"); renderInsp(); }
function detalhe(titulo, conteudo, opc = {}) {
  const r = reg(rota.id), ab = r && r.abas.find(a => a.id === rota.aba);
  detAtual = { t: titulo, c: conteudo, de: opc.de || (r ? `${nomeF(rota.id)} · ${ab ? ab.nome : ""}` : "Mesa") };
  abreInsp("det"); pisca();
  if (innerWidth <= 900 && !opc.semRolar) $("#insp").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

/* ---------------- comando (/) ---------------- */
const sem = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const APELIDO = { mesa: "inicio", inicio: "inicio", hub: "inicio", band: "band", bandeira: "band", bandeiras: "band", risk: "risk", pld: "risk", dessem: "risk",
  nen: "nen", desc: "nen", descolamento: "nen", pricing: "nen", hyd: "hyd", hidro: "hyd", hidrologia: "hyd", ena: "hyd", mkt: "mkt", mercado: "mkt", bbce: "mkt", res: "res", research: "res" };
let msgT;
function avisaCmd(t) { const m = $("#cmd-msg"); m.textContent = t; m.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => m.hidden = true, 3500); }
function comando(txt) {
  const tk = sem(txt).trim().split(/\s+/).filter(Boolean); if (!tk.length) return false;
  let id = APELIDO[tk[0]];
  if (!id && /^[0-6]$/.test(tk[0])) id = tk[0] === "0" ? "inicio" : FUNCOES[+tk[0] - 1].id;
  if (!id) { const f = FUNCOES.find(x => sem(nomeF(x.id)).startsWith(tk[0]) || sem(longoF(x.id)).startsWith(tk[0])); if (f) id = f.id; }
  if (!id) { avisaCmd(`Não conheço “${txt.trim()}”. Tente nen, nen 2, nen compra, nen 2027 ou mesa.`); return false; }
  if (id === "inicio") { ir("#inicio"); return true; }
  const r = reg(id); if (!r) { ir("#" + id); return true; }
  const resto = tk.slice(1); let aba = r.abas[0].id;
  if (resto[0]) {
    const arg = resto[0];
    if (/^\d$/.test(arg) && r.abas[+arg - 1]) { aba = r.abas[+arg - 1].id; resto.shift(); }
    else if (/^met/.test(arg) && metAba(id)) { aba = metAba(id); resto.shift(); }
    else { const a = r.abas.find(x => sem(x.id).startsWith(arg) || sem(x.nome).startsWith(arg)); if (a) { aba = a.id; resto.shift(); }
      else if (!r.comando) { avisaCmd(`“${arg}” não é aba de ${nomeF(id)}. Abas: ${r.abas.map(x => x.nome).join(", ")}.`); return false; } }
  }
  ir(`#${id}/${aba}`);
  if (resto.length && r.comando) setTimeout(() => { if (!r.comando(resto, { id, aba })) avisaCmd(`${nomeF(id)} não reconheceu “${resto.join(" ")}”.`); }, 60);
  return true;
}

/* ---------------- ajuda (?) ---------------- */
const ajudaAberta = () => !$("#ajuda").hidden;
function ajuda(abre) { $("#ajuda").hidden = !abre; if (abre) $("#ajuda-x").focus(); }

/* ---------------- tabelas: célula ativa ---------------- */
function ativa(td) {
  const t = td.closest("table"); t.querySelectorAll("td.k").forEach(x => x.tabIndex = -1); td.tabIndex = 0; td.focus({ preventScroll: false });
  document.querySelectorAll(".sel").forEach(x => x.classList.remove("sel")); td.classList.add("sel");
}
function moveCelula(td, key) {
  const tr = td.parentElement, ci = td.cellIndex;
  if (key === "ArrowLeft" || key === "ArrowRight") {
    const d = key === "ArrowRight" ? 1 : -1;
    for (let i = ci + d; i >= 0 && i < tr.cells.length; i += d) if (tr.cells[i].matches("td.k")) return tr.cells[i];
    return null;
  }
  const linhas = [...td.closest("table").querySelectorAll("tbody tr")], ri = linhas.indexOf(tr), d = key === "ArrowDown" ? 1 : -1;
  for (let r = ri + d; r >= 0 && r < linhas.length; r += d) { const c = linhas[r].cells[ci]; if (c && c.matches("td.k")) return c; }
  return null;
}

/* ---------------- eventos ---------------- */
const dica = $("#dica");
document.addEventListener("mousemove", e => {
  let el = e.target, conteudo = null;
  while (el && el !== document) { if (DICAS.has(el)) { conteudo = DICAS.get(el); break; } if (el.getAttribute && el.getAttribute("data-dica")) { conteudo = null; break; } el = el.parentNode; }
  if (!el || el === document) { dica.hidden = true; return; }
  if (conteudo != null) { dica.innerHTML = typeof conteudo === "function" ? conteudo(e) : conteudo; dica.classList.add("html"); }
  else { dica.textContent = el.getAttribute("data-dica"); dica.classList.remove("html"); }
  dica.hidden = false;
  const w = dica.offsetWidth, h = dica.offsetHeight;
  const x = e.clientX + 14 + w > innerWidth - 8 ? e.clientX - w - 12 : e.clientX + 14, y = e.clientY + 14 + h > innerHeight - 8 ? e.clientY - h - 12 : e.clientY + 14;
  dica.style.left = Math.max(8, x) + "px"; dica.style.top = Math.max(8, y) + "px";
});
document.addEventListener("click", e => {
  const t = e.target;
  if (t.closest("#ajuda-x") || t === $("#ajuda")) return ajuda(false);
  if (t.closest("#b-ajuda")) return ajuda(true);
  const kEl = t.closest("[data-k]");
  if (kEl && DETK.has(kEl.dataset.k) && !t.closest("input, select, textarea")) {
    document.querySelectorAll(".sel").forEach(x => x.classList.remove("sel"));
    if (kEl.tagName === "TD") ativa(kEl); else kEl.classList.add("sel");
    abreK(kEl.dataset.k); return;
  }
  if (t.closest("#b-insp")) { if (iAberto && iAba !== "alertas") return abreInsp("alertas"); iAba = "alertas"; return alternaInsp(); }
  if (t.closest("#b-tema")) return trocaTema();
  if (t.closest("#i-fechar")) return alternaInsp();
  const ia = t.closest("[data-ia]"); if (ia) { iAba = ia.dataset.ia; return renderInsp(); }
  const av = t.closest("[data-av]"); if (av) { const a = AV[+av.dataset.av]; if (a) { LIDOS.add(chaveAv(a)); pintaBadge(); ir(`#${a.f}${a.aba ? "/" + a.aba : ""}`); } return; }
  const aba = t.closest("[data-aba]"); if (aba && t.closest("#linha-abas")) { if (rota.id === "inicio" || aba.dataset.aba === "-") return; return ir(`#${rota.id}/${aba.dataset.aba}`); }
  if (t.closest("#b-perso")) { personalizando = !personalizando; return render(); }
  if (t.closest("#p-ok")) { personalizando = false; return render(); }
  if (t.closest("#p-reset")) { ls.setJson(HUB_CHAVE, { ordem: HUB_PADRAO.slice(), ocultos: [] }); return render(); }
  const mv = t.closest("[data-move]"); if (mv) { const [id, d] = mv.dataset.move.split(":"), c = hubCfg(), i = c.ordem.indexOf(id), j = i + +d; if (j >= 0 && j < c.ordem.length) { [c.ordem[i], c.ordem[j]] = [c.ordem[j], c.ordem[i]]; ls.setJson(HUB_CHAVE, c); render(); } return; }
  const bl = t.closest(".bloco-h[data-ir]");
  if (bl && !personalizando && !t.closest("input, button, select, label, textarea, a:not(.abre)")) return ir("#" + bl.dataset.ir);
});
document.addEventListener("change", e => {
  const t = e.target;
  if (t.matches("[data-mostra]")) { const c = hubCfg(), id = t.dataset.mostra; c.ocultos = t.checked ? c.ocultos.filter(x => x !== id) : [...c.ocultos, id]; ls.setJson(HUB_CHAVE, c); render(); }
});
$("#cmd").addEventListener("submit", e => { e.preventDefault(); const i = $("#cmd-in"); if (comando(i.value)) { i.value = ""; i.blur(); $("#cmd-msg").hidden = true; } });
document.addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const key = e.key, tg = e.target;
  if (ajudaAberta()) { if (key === "Escape" || key === "?") { e.preventDefault(); ajuda(false); } return; }
  if (tg.closest && tg.closest("input, textarea, select, [contenteditable]")) { if (key === "Escape" && !e.defaultPrevented) { tg.blur(); $("#cmd-msg").hidden = true; } return; }
  const td = tg.closest && tg.closest("td.k");
  if (td) {
    if (key.startsWith("Arrow")) { e.preventDefault(); const x = moveCelula(td, key); if (x) ativa(x); return; }
    if (key === "Enter" || key === " ") { e.preventDefault(); ativa(td); abreK(td.dataset.k); return; }
    if (key === "Escape") { td.blur(); return; }
  }
  if ((key === "Enter" || key === " ") && tg.matches && tg.matches("[data-k]:not(td)")) { e.preventDefault(); abreK(tg.dataset.k); return; }
  if (key === "Enter" && tg.matches && tg.matches(".bloco-h[data-ir]")) return ir("#" + tg.dataset.ir);
  if (tg.closest && tg.closest("button, a") && (key === "Enter" || key === " ")) return;
  if (key === "/") { e.preventDefault(); return $("#cmd-in").focus(); }
  if (key === "?") { e.preventDefault(); return ajuda(true); }
  if (key === "0") return ir("#inicio");
  if (/^[1-6]$/.test(key)) return ir("#" + FUNCOES[+key - 1].id);
  if (key === "i" || key === "I") return alternaInsp();
  if (key === "t" || key === "T") return trocaTema();
  if (key === "m" || key === "M") {
    const m = rota.id !== "inicio" && metAba(rota.id);
    if (m) return ir(`#${rota.id}/${m}`);
    return detalhe("Metodologia", { l: [], n: rota.id === "inicio" ? "Abra uma função (1–6) e tecle M para a metodologia dela." : "Esta função ainda não tem metodologia nesta variante." });
  }
  if ((key === "ArrowLeft" || key === "ArrowRight") && rota.id !== "inicio" && reg(rota.id)) {
    const ab = reg(rota.id).abas, i = ab.findIndex(a => a.id === rota.aba), j = (i + (key === "ArrowRight" ? 1 : -1) + ab.length) % ab.length;
    e.preventDefault(); return ir(`#${rota.id}/${ab[j].id}`);
  }
});

/* ---------------- tema ---------------- */
function pintaTema() { const d = document.documentElement.dataset.theme === "dark"; $("#tema-rot").textContent = d ? "Claro" : "Escuro"; }
function trocaTema() { const r = document.documentElement, x = r.dataset.theme === "dark" ? "light" : "dark"; r.dataset.theme = x; ls.set("quantia-tema", x); pintaTema(); }

/* ---------------- registro ---------------- */
let iniciado = false;
function registrar(def) {
  if (!def || !fun(def.id)) throw new Error(`Hub.registrar: id desconhecido “${def && def.id}”. Use um de ${FUNCOES.map(f => f.id).join(", ")}.`);
  if (!Array.isArray(def.abas) || !def.abas.length) throw new Error(`Hub.registrar(${def.id}): informe ao menos uma aba.`);
  REG[def.id] = def;
  if (iniciado) { if (rota.id === def.id || rota.id === "inicio") render(); else alertas(); }
}

window.Hub = {
  registrar, detalhe, k, carregar, carregarScript, dicaEm, alertas, atualizarBloco, ir, rota: () => ({ ...rota }), prepara,
  u: { esc, n, nf, dn, sn, rs, pct, rot, rotLongo, dataBr, dataHoraBr, MES, MESL, MENOS, parseNum, sx, path, eixo, S, ls, copiar },
};
document.addEventListener("DOMContentLoaded", () => { iniciado = true; pintaTema(); render(); renderInsp(); });
})();
