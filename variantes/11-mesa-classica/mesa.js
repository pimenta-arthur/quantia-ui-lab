/* Variante 11 · Mesa clássica · mesa.js (a partir do mesa.js da 08)
   Mudanças em relação à 08: barra de funções pelo nome com a tecla num chip (nome curto em CURTO), abas da função
   pelo nome (o código da tela fica na dica), código do painel como etiqueta discreta depois do título, painel
   lateral com abas Alertas e Detalhe e contador de alertas, ajuda de atalhos (?), metodologia na tecla M, fita
   desligada por padrão (botão no rodapé), tema claro por padrão (iniciarTema), ↑ ↓ entre itens clicáveis.
   Storytelling (30/11/26): abas com partes, história em seções numeradas (historia), leitura com índice que acompanha
   a rolagem (met/leitura), estagio() para distribuir painéis de telas antigas, rotas e alertas por código de parte.

   Núcleo do aplicativo de uma tela: registro das funções, rotas (#MESA, #BAND-2), teclado, comando,
   painéis, linha de decisão e inspetor. Carregar depois de graficos.js, componentes.js e terminal.js
   (do padrão v2.0) e antes de funcoes/*.js.

   API PARA AS FUNÇÕES (funcoes/<cod>.js)
   Mesa.registrar({
     cod: "BAND", nome: "Forecast Bandeiras", desc: "Projeção da bandeira tarifária de M+1 a M+6",
     sinal: () => ({ v: "dez/26 Amarela 45%", d: "detalhe", tom: "neutro", dnum: 0.06 }), // barra de funções, MESA e fita (dnum: variação numérica opcional)
     fita: () => [{ r: "PLD SE/CO hoje", v: "171,25", d: 12.32 }],   // opcional: itens a mais na fita (d opcional)
     resumo: (el) => { … },                                         // conteúdo do painel da função na MESA
     alertas: () => [{ quando: "2026-11-15T06:10", texto: "…", tela: 1, nivel: "alto"|"normal" }],
     telas: [ { cod: "MON", nome: "Monitor", montar: (area, ctx) => { … } }, … ],  // a ordem define ⇧1–9
       // 11 (storytelling): uma aba pode juntar várias telas antigas ("partes") e contar a história descendo:
       //   { cod: "MON", nome: "Monitor", partes: ["MON", "DES"], historia: { antes(ctx), secoes: [
       //       { parte: "MON", q: "pergunta", titulo: "frase" | () => "frase", como: "como ler", nums: () => [{ r, v, d }],
       //         montar: (el, ctx) => …, recolhida: "ver …" (seção fechada, montada ao abrir), decisao: false } ] } }
       //   A seção 1 é a resposta (título maior; a linha de decisão da tela vira a faixa de números).
       //   { cod: "MET", nome: "Leitura", partes: [...], leitura: { antes(ctx), capitulos: (ctx) => [{ id, titulo, grupo,
       //       html, parte, figura: (el, ctx) => … }] } }   // documento contínuo, índice que acompanha a rolagem
       //   Rotas e referências aceitam o código da parte: "#NEN-DES", Mesa.ir("NEN", "DES"), alerta tela: "DES".
     mesa: { ordem: 1, tam: "m" },         // opcional: posição e tamanho do resumo na MESA (padrão: ordem das funções, "m"); false = fora da MESA
     decisao: false                        // opcional: as telas da função não mostram a linha de cards do topo
                                           // (ou só numa tela: { cod, nome, montar, decisao: false })
   });
   Dentro de montar(area, ctx):
     Mesa.decisao(area, [{ r, v, d, principal: true }, …])        // linha de decisão no topo da tela
     const g = Mesa.grade(area)                                    // grade de 12 colunas
     const p = Mesa.painel(g, { cod: "BAND-1", titulo, unidade, tam: "xl", ajuda: "ancora-da-met", leg, fonte,
                               abas: [[valor, texto]], aoTrocar: (v, p) => …, abasRotulo })
       → p.corpo (onde desenhar), p.el (o painel), p.cab (o cabeçalho)
       Com abas, aoTrocar(v, p) é chamado já com a primeira opção, ANTES de Mesa.painel() retornar: use o p
       recebido no segundo argumento (não a variável de retorno) e limpe p.corpo antes de redesenhar.
     Mesa.inspecionar(titulo, conteudo)   // conteudo: HTML (texto) ou função (el) => desenha; abre o inspetor
     Mesa.alvo(elemento, titulo, conteudo) // clique (ou Enter) no elemento abre o inspetor e marca a seleção
     Mesa.ir("BAND", 3)                    // navega; ctx.ir faz o mesmo
     Mesa.met(area, secoes)                // tela de metodologia: secoes = [{ id, titulo, html }]
     Mesa.atualizarSinal()                 // depois de mudar algo que altera o sinal (refaz funções e fita)
   Use grafico(), linhas(), barras(), histograma() e QC.* do padrão v2.0 dentro de p.corpo. */
const Mesa = (function () {
  const FUNCS = [];
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  let atual = { cod: "MESA", n: 0 };
  // nome curto de cada função na barra superior (o nome completo fica na linha de abas e na dica)
  const CURTO = { MESA: "Mesa", BAND: "Bandeiras", RISK: "Risk Lab", NEN: "Pricing", HYD: "Hidrologia", MKT: "Mercado", RES: "Research" };
  const curto = f => CURTO[f.cod] || f.nome;
  let detalhe = null;   // último detalhe aberto no painel lateral: { titulo, conteudo }

  function registrar(f) { FUNCS.push(f); }

  // ---------- peças das telas ----------
  function decisao(area, itens) {
    const d = el("div", "m-decisao");
    // função registrada com decisao: false não mostra a linha de cards (o elemento volta solto, para quem o redesenha)
    const f = FUNCS.find(x => x.cod === atual.cod), t = f && f.telas[atual.n - 1];
    if (f && (f.decisao === false || (t && t.decisao === false))) return d;  // por função ou só numa tela
    if (area && area.closest && area.closest("[data-sem-decisao]")) return d; // ou só numa seção (e nas figuras da leitura)
    d.innerHTML = itens.map(i => `<div class="${i.principal ? "principal" : ""}"><span class="r">${i.r}</span><span class="v num">${i.v}</span>${i.d != null ? `<span class="d ${i.tom || ""}">${i.d}</span>` : ""}</div>`).join("");
    area.append(d); return d;
  }
  function grade(area) { const g = el("div", "grade"); area.append(g); return g; }
  function painel(g, o) {
    const p = el("section", "painel" + (o.classe ? " " + o.classe : ""));
    p.dataset.tam = o.tam || "m";
    if (o.cod) { p.id = "p-" + o.cod; p.dataset.cod = o.cod; }  // id não igual ao código: "#BAND-2" é rota de tela
    const cab = el("header", "painel-cab");
    const h2 = el("h2", "ttl", `${o.titulo}${o.unidade ? `<span class="p-uni">${o.unidade}</span>` : ""}`);
    if (o.cod) h2.title = `Painel ${o.cod}`;
    cab.append(h2);
    const acoes = el("div", "p-acoes"); cab.append(acoes);
    if (o.cod) { const c = el("span", "p-cod", o.cod); c.title = `Código do painel (${o.cod})`; acoes.append(c); }
    if (o.ajuda) { const a = el("a", "p-ajuda", "?"); a.href = `#${atual.cod}-${metIndice()}`; a.title = "Como ler este painel (metodologia)"; a.addEventListener("click", ev => { ev.preventDefault(); irMet(o.ajuda); }); acoes.append(a); }
    const corpo = el("div", "painel-corpo");
    p.append(cab, corpo);
    if (o.leg) p.append(el("p", "leg", o.leg));
    if (o.fonte) p.append(el("p", "p-fonte", o.fonte));
    g.append(p);
    const obj = { el: p, corpo, cab, acoes };
    // aoTrocar(v, painel) recebe o próprio painel: é chamado já durante Mesa.painel(), antes do retorno
    if (o.abas) QC.abas(acoes, o.abas, v => o.aoTrocar(v, obj), o.abasRotulo || "Opções");
    if (o.abas && o.ajuda) acoes.append(acoes.querySelector(".p-ajuda"));
    if (o.cod) acoes.append(acoes.querySelector(".p-cod"));   // a etiqueta do código fica sempre no fim
    return obj;
  }
  // documento de leitura (metodologia e capítulos com figuras): índice à esquerda que acompanha a rolagem.
  // secoes / capítulos: [{ id, titulo, html, grupo?, parte?, figura?: (el, ctx) => … }]
  function met(area, secoes, ctx) {
    const box = el("div", "m-met m-leit");
    const nav = el("nav"); nav.setAttribute("aria-label", "Índice da leitura");
    const txt = el("div", "m-met-texto");
    let grupo = null, nCap = 0;
    secoes.forEach(s => {
      if (s.grupo && s.grupo !== grupo) {
        grupo = s.grupo;
        nav.append(el("span", "m-leit-grupo", s.grupo));
        txt.append(el("p", "m-leit-grupo-t", s.grupo));
      }
      const a = el("a", null, s.titulo); a.href = `#${atual.cod}-${atual.n}`; a.dataset.alvo = "met-" + s.id;
      a.addEventListener("click", ev => { ev.preventDefault(); irAncora(s.id); });
      nav.append(a);
      const sec = el("section", s.figura ? "com-fig" : null, `<h2>${s.titulo}</h2>${s.html || ""}`); sec.id = "met-" + s.id;
      if (s.parte) sec.dataset.parte = s.parte;
      if (s.figura) { const f = el("div", "m-leit-fig"); f.dataset.semDecisao = ""; sec.append(f); s.figura(f, ctx || { ir, cod: atual.cod, n: atual.n }); if (s.depois) sec.append(el("div", "m-leit-depois", s.depois)); nCap++; }
      txt.append(sec);
    });
    box.append(nav, txt); area.append(box);
    seguirIndice(box);
    return box;
  }
  function leitura(area, L, ctx) {
    if (L.antes) L.antes(ctx);
    const caps = typeof L.capitulos === "function" ? L.capitulos(ctx) : L.capitulos;
    const box = met(area, caps, ctx);
    if (L.depois) L.depois(box, ctx);
    return box;
  }
  // índice que acompanha a rolagem: marca o capítulo que está no topo da área (ou da página, no celular)
  let aoRolar = null;
  function seguirIndice(box) {
    const nav = box.querySelector("nav"), secs = $$(".m-met-texto > section", box);
    const links = new Map($$("a", nav).map(a => [a.dataset.alvo, a]));
    let ult = null;
    aoRolar = () => {
      if (!box.isConnected) return;
      const area = $("#m-area"), rolaArea = getComputedStyle(area).overflowY !== "visible";
      const topo = rolaArea ? area.getBoundingClientRect().top : 0;
      let cur = secs[0];
      for (const s of secs) { if (s.getBoundingClientRect().top - topo <= 120) cur = s; else break; }
      // no fim do documento, o último capítulo visível
      if (rolaArea && area.scrollTop + area.clientHeight >= area.scrollHeight - 4) cur = secs.filter(s => s.getBoundingClientRect().top < area.getBoundingClientRect().bottom - 80).pop() || cur;
      if (!cur || cur === ult) return; ult = cur;
      links.forEach(a => a.classList.remove("ativo"));
      const a = links.get(cur.id); if (!a) return;
      a.classList.add("ativo");
      if (nav.scrollHeight > nav.clientHeight + 2) { const y = a.offsetTop - nav.scrollTop; if (y < 20 || y > nav.clientHeight - 40) nav.scrollTop = a.offsetTop - nav.clientHeight / 2; }
    };
    requestAnimationFrame(aoRolar);
  }
  function irAncora(id) {
    const alvo = document.getElementById("met-" + id); if (!alvo) return;
    alvo.scrollIntoView({ block: "start" });
    $$(".m-met nav a").forEach(a => a.classList.toggle("ativo", a.dataset.alvo === "met-" + id));
    $$(".m-met section").forEach(s => s.removeAttribute("data-alvo")); alvo.setAttribute("data-alvo", "");
  }
  // a tela de leitura (metodologia) é a que tem cod "MET"
  function metIndiceDe(cod) { const f = FUNCS.find(x => x.cod === cod); return f ? f.telas.findIndex(t => t.cod === "MET") + 1 : 1; }
  function metIndice() { const f = FUNCS.find(x => x.cod === atual.cod); const i = f ? f.telas.findIndex(t => t.cod === "MET") : -1; return i + 1; }
  function irMet(ancora) {
    const i = metIndice(); if (i < 1) return;
    if (atual.n === i && document.querySelector(".m-met")) { if (ancora) irAncora(ancora); return; }
    pendente = ancora ? { ancora } : null; ir(atual.cod, i);
  }

  // ---------- história: a aba que se lê descendo (1 resposta → 2 por quê → 3 o que mudou → 4 detalhe) ----------
  let pendente = null;          // { secao, ancora } a aplicar depois de montar a tela (alertas, links, comando)
  let refazerResp = [];         // cabeçalhos de seção com números vivos (Mesa.refazerResposta)
  function historia(area, ctx, H) {
    refazerResp = [];
    if (H.antes) H.antes(ctx);
    const box = el("div", "m-hist"); area.append(box);
    H.secoes.forEach((s, i) => {
      const rec = !!s.recolhida, resp = i === 0 && !rec;
      const sec = el(rec ? "details" : "section", "m-sec" + (resp ? " m-sec-resp" : "") + (rec ? " m-sec-rec" : ""));
      if (s.parte) { sec.id = "sec-" + s.parte; sec.dataset.parte = s.parte; }
      if (s.decisao === false) sec.dataset.semDecisao = "";
      const cab = el(rec ? "summary" : "header", "m-sec-cab"), nums = el("div", "m-nums"), como = el("p", "m-sec-como");
      const pintar = () => {
        const t = typeof s.titulo === "function" ? s.titulo() : s.titulo;
        cab.innerHTML = `<span class="m-sec-n" aria-hidden="true">${i + 1}</span><span class="m-sec-t">${s.q ? `<span class="m-sec-q">${s.q}</span>` : ""}<h2>${t}</h2></span>${rec ? `<span class="m-sec-ver">${s.recolhida}</span>` : ""}`;
        if (s.parte) cab.title = `${atual.cod} ${s.parte}`;
        const L = s.nums ? s.nums() : [];
        nums.hidden = !L.length;
        nums.innerHTML = L.map(x => `<div${x.principal ? ' class="principal"' : ""}><span class="r">${x.r}</span><span class="v num">${x.v}</span>${x.d ? `<span class="d ${x.tom || ""}">${x.d}</span>` : ""}</div>`).join("");
        const c = typeof s.como === "function" ? s.como() : s.como;
        como.hidden = !c; como.innerHTML = c || "";
      };
      pintar(); if (s.nums || typeof s.titulo === "function" || typeof s.como === "function") refazerResp.push(pintar);
      const corpo = el("div", "m-sec-corpo");
      sec.append(cab, como, nums, corpo);
      box.append(sec);
      if (!rec) s.montar(corpo, ctx);
      else sec.addEventListener("toggle", () => { if (sec.open && !sec.dataset.montada) { sec.dataset.montada = "1"; s.montar(corpo, ctx); } });
    });
    return box;
  }
  function refazerResposta() { refazerResp.forEach(f => f()); }
  // monta uma tela antiga fora da página e devolve os painéis pelo código, para distribuí-los em seções ou capítulos
  function estagio(montar, ctx) {
    const tmp = el("div"); tmp.dataset.semDecisao = "";
    montar(tmp, ctx || { ir, cod: atual.cod, n: atual.n });
    return {
      pegar(cods, pai) { const g = el("div", "grade"); cods.forEach(c => { const p = tmp.querySelector(`[data-cod="${c}"]`); if (p) g.append(p); }); if (pai) pai.append(g); return g; },
      resto: tmp,
    };
  }
  function irSecao(parte) {
    const s = $(`#m-area [data-parte="${parte}"]`); if (!s) return;
    if (s.tagName === "DETAILS" && !s.open) s.open = true;
    s.scrollIntoView({ block: "start" });
    // a seção recolhida monta ao abrir e os gráficos se desenham depois: rola de novo quando a altura assentar
    setTimeout(() => s.isConnected && s.scrollIntoView({ block: "start" }), 150);
    if (s.id && s.id.startsWith("met-")) irAncora(s.id.slice(4));
  }
  // índice da aba que contém a parte (código de tela antiga) ou que tem esse código
  function telaDaParte(f, p) {
    p = String(p).toUpperCase();
    let i = f.telas.findIndex(t => t.cod === p);
    if (i < 0) i = f.telas.findIndex(t => (t.partes || []).includes(p));
    return i + 1;
  }

  // ---------- inspetor ----------
  function abrirInsp(sim) {
    $(".mesa").dataset.insp = sim ? "aberto" : "fechado";
    $("#b-insp").setAttribute("aria-pressed", String(!!sim));
  }
  function abaInsp(aba) {
    $(".m-insp").dataset.aba = aba;
    $("#insp-aba-alertas").setAttribute("aria-selected", String(aba === "alertas"));
    $("#insp-aba-detalhe").setAttribute("aria-selected", String(aba === "detalhe"));
  }
  function inspecionar(titulo, conteudo) {
    abrirInsp(true);
    detalhe = { titulo, conteudo };
    mostrarDetalhe();
  }
  function mostrarDetalhe() {
    abaInsp("detalhe");
    const c = $("#insp-corpo"); c.replaceChildren();
    if (!detalhe) { $("#insp-titulo").textContent = "Detalhe"; c.innerHTML = '<p class="m-insp-vazio">Nada selecionado. Clique num mês, produto, dia, número ou linha de tabela (ou use Enter num item com foco) para ver o detalhe aqui.</p>'; return; }
    $("#insp-titulo").textContent = detalhe.titulo;
    if (typeof detalhe.conteudo === "function") detalhe.conteudo(c); else c.innerHTML = detalhe.conteudo;
  }
  function alvo(e, titulo, conteudo) {
    e.dataset.inspAlvo = ""; e.tabIndex = 0;
    const abrir = () => { $$(".selecionado").forEach(s => s.classList.remove("selecionado")); e.classList.add("selecionado"); inspecionar(typeof titulo === "function" ? titulo() : titulo, conteudo); };
    e.addEventListener("click", abrir);
    e.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); abrir(); } });
  }
  function inspetorPadrao() {
    abaInsp("alertas");
    const lista = todosAlertas().filter(a => atual.cod === "MESA" || a.cod === atual.cod);
    $("#insp-titulo").textContent = atual.cod === "MESA" ? "Alertas de todas as funções" : `Alertas · ${nomeDe(atual.cod)}`;
    const c = $("#insp-corpo"); c.replaceChildren();
    contarAlertas(lista.length);
    if (!lista.length) { c.innerHTML = '<p class="m-insp-vazio">Sem alertas. Clique num mês, produto, dia ou linha para ver o detalhe aqui.</p>'; return; }
    c.append(listaAlertas(lista));
    c.append(el("p", "m-insp-vazio", "Clique num mês, produto, dia ou linha de tabela para ver o detalhe na aba Detalhe."));
  }
  function contarAlertas(n) { ["#cont-alertas", "#cont-alertas-2"].forEach(s => { const e = $(s); e.textContent = n; e.classList.toggle("zero", !n); }); }
  const nomeDe = cod => { const f = FUNCS.find(x => x.cod === cod); return f ? f.nome : "Mesa"; };
  function todosAlertas() { return FUNCS.flatMap(f => (f.alertas ? f.alertas() : []).map(a => ({ ...a, cod: f.cod }))).sort((a, b) => (a.quando < b.quando ? 1 : -1)); }
  function listaAlertas(lista) {
    const ul = el("ul", "alertas");
    lista.forEach(a => {
      const f = FUNCS.find(x => x.cod === a.cod);
      const li = el("li", a.nivel === "alto" ? "nivel-alto" : "", `<span class="lin1"><span class="q num">${dataBr(a.quando).slice(0, 5)} ${a.quando.slice(11, 16)}</span><span class="f" title="${a.cod}">${f ? curto(f) : a.cod}</span>${a.nivel === "alto" ? '<span class="niv">importante</span>' : ""}</span><a href="#${a.cod}-${a.tela || 1}">${a.texto}</a>`);
      // a tela do alerta pode ser o número da aba ou o código da parte ("DES"): Mesa.ir resolve e rola até a seção
      li.querySelector("a").addEventListener("click", ev => { ev.preventDefault(); ir(a.cod, a.tela || 1); });
      ul.append(li);
    });
    return ul;
  }

  // ---------- casca ----------
  function montarFuncoes() {
    const fn = $("#m-fn");
    const itens = [{ cod: "MESA", nome: "Mesa", sinal: () => ({ v: `${todosAlertas().length} alertas` }) }, ...FUNCS];
    fn.style.setProperty("--n-fn", itens.length);
    // uma linha compacta, como a barra de funções do padrão: [tecla] CÓDIGO Nome; o sinal fica na dica (e na fita)
    // nome curto e a tecla num chip discreto; o código, o nome completo e o sinal ficam na dica
    fn.innerHTML = itens.map((f, i) => { const s = f.sinal ? f.sinal() : { v: "" }; const dica = `${f.nome} (${f.cod}) · tecla ${i}${s.v ? " · " + s.v : ""}`.replace(/"/g, "&quot;"); return `<a href="#${f.cod}${f.cod === "MESA" ? "" : "-1"}" data-cod="${f.cod}" title="${dica}"><span class="nm">${curto(f)}</span><kbd class="k">${i}</kbd></a>`; }).join("");
  }
  function montarTelas() {
    const t = $("#m-telas");
    if (atual.cod === "MESA") { t.innerHTML = `<span class="m-func">Mesa<small>visão geral de todas as funções</small></span><a href="#MESA" aria-current="page" title="Tecla 0 ou Esc">Visão da mesa</a><span class="m-telas-dica"><kbd>0</kbd>–<kbd>6</kbd> funções</span>`; return; }
    const f = FUNCS.find(x => x.cod === atual.cod);
    t.innerHTML = `<span class="m-func" title="${f.cod}">${curto(f)}${curto(f) !== f.nome ? `<small>${f.nome.startsWith(curto(f) + " ") ? f.nome.slice(curto(f).length + 1) : f.nome}</small>` : ""}</span>` + f.telas.map((s, i) => `<a href="#${f.cod}-${i + 1}"${i + 1 === atual.n ? ' aria-current="page"' : ""} title="${f.cod} ${i + 1} · ${s.cod}${s.partes && s.partes.length > 1 ? ` (reúne ${s.partes.join(", ")})` : ""} · ⇧${i + 1} vai direto; ← → para a anterior e a seguinte">${s.nome}</a>`).join("") + '<span class="m-telas-dica"><kbd>←</kbd> <kbd>→</kbd> abas</span>';
  }
  function telaMesa(area) {
    // sem linha de sinais aqui: o sinal de cada função já está na barra de funções, logo acima
    const g = grade(area);
    // resumos na ordem e no tamanho que cada função pede (mesa: { ordem, tam }); padrão: 3 por linha, na ordem das funções
    const naMesa = FUNCS.filter(f => f.mesa !== false).map((f, i) => ({ f, ordem: f.mesa && f.mesa.ordem != null ? f.mesa.ordem : 100 + i })).sort((a, b) => a.ordem - b.ordem).map(x => x.f);
    naMesa.forEach(f => {
      const p = painel(g, { cod: f.cod, titulo: f.nome, tam: (f.mesa && f.mesa.tam) || "m", classe: "m-resumo" });
      const ir1 = el("a", "m-resumo-ir", "abrir ›"); ir1.href = `#${f.cod}-1`; p.acoes.append(ir1);
      f.resumo(p.corpo);
    });
  }
  function rota() {
    const h = location.hash.slice(1).toUpperCase();
    const m = h.match(/^([A-Z]+)(?:-(\d+|[A-Z]+))?$/);
    let cod = m ? m[1] : "MESA", n = m && m[2] ? m[2] : 1;
    const f = FUNCS.find(x => x.cod === cod);
    // "#NEN-DES": a parte (tela antiga) leva à aba que a contém e rola até a seção dela
    if (f && typeof n === "string" && !/^\d+$/.test(n)) { const p = n; n = telaDaParte(f, p) || 1; if (!(pendente && pendente.ancora)) pendente = { secao: p }; }
    else n = +n;
    if (!f) { cod = "MESA"; n = 0; } else n = Math.min(Math.max(1, n), f.telas.length);
    atual = { cod, n };
    document.documentElement.dataset.func = cod;
    document.documentElement.dataset.tela = cod === "MESA" ? "MESA" : `${cod}-${f.telas[n - 1].cod}`;   // ex.: "RES-REU", para estilos de uma tela só
    $$("#m-fn a").forEach(a => a.dataset.cod === cod ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    montarTelas();
    const area = $("#m-area"); area.replaceChildren(); area.scrollTop = 0;
    document.title = (cod === "MESA" ? "Mesa" : `${cod} ${f.telas[n - 1].nome}`) + " · Quant Energia";
    detalhe = null; inspetorPadrao();
    aoRolar = null; refazerResp = [];
    const pd = pendente; pendente = null;
    const ctx = { ir, cod, n }, t = cod === "MESA" ? null : f.telas[n - 1];
    if (!t) telaMesa(area);
    else if (t.historia) historia(area, ctx, t.historia);
    else if (t.leitura) leitura(area, t.leitura, ctx);
    else t.montar(area, ctx);
    if (pd && pd.secao && t && pd.secao !== t.cod) requestAnimationFrame(() => irSecao(pd.secao));
    if (pd && pd.ancora) requestAnimationFrame(() => irAncora(pd.ancora));
  }
  // n: número da aba ou código da parte ("DES"): a parte abre a aba que a contém e rola até a seção
  function ir(cod, n) {
    const alvoH = `#${cod}${cod === "MESA" ? "" : "-" + (n || 1)}`;
    if (typeof n === "string" && !/^\d+$/.test(n)) { const f = FUNCS.find(x => x.cod === cod), i = f ? telaDaParte(f, n) : 0;
      if (f && atual.cod === cod && atual.n === i && f.telas[i - 1].cod !== n.toUpperCase()) { irSecao(n.toUpperCase()); return; } }
    if (location.hash.toUpperCase() === alvoH.toUpperCase()) rota(); else location.hash = alvoH;
  }

  // comando: "BAND", "BAND 3", "BAND REL", "REL" (procura a tela em todas as funções), "MESA"
  function comando(txt) {
    const p = txt.trim().toUpperCase().split(/\s+/).filter(Boolean);
    if (!p.length) return false;
    if (p[0] === "MESA") { ir("MESA"); return true; }
    const f = FUNCS.find(x => x.cod === p[0] || x.cod.startsWith(p[0]));
    if (f) {
      if (!p[1]) { ir(f.cod, 1); return true; }
      if (!/^\d+$/.test(p[1]) && telaDaParte(f, p[1])) { ir(f.cod, p[1]); return true; }  // código de aba ou de parte (tela antiga)
      const i = /^\d+$/.test(p[1]) ? +p[1] : f.telas.findIndex(t => t.cod.startsWith(p[1]) || (t.partes || []).some(x => x.startsWith(p[1])) || t.nome.toUpperCase().startsWith(p[1])) + 1;
      if (i >= 1 && i <= f.telas.length) { ir(f.cod, i); return true; }
      return false;
    }
    for (const g of [FUNCS.find(x => x.cod === atual.cod), ...FUNCS].filter(Boolean)) {
      if (telaDaParte(g, p[0])) { ir(g.cod, p[0]); return true; }
    }
    return false;
  }
  function iniciarComando() {
    const f = $("#m-cmd"), inp = $("#cmd"), msg = $("#m-cmd-msg");
    f.addEventListener("submit", ev => {
      ev.preventDefault();
      const ok = comando(inp.value);
      f.classList.toggle("erro", !ok);
      msg.textContent = ok ? "" : `“${inp.value}” não encontrado. Ex.: BAND, BAND 3, NEN COT, MESA.`;
      if (ok) { inp.value = ""; inp.blur(); }
    });
  }
  function iniciarTeclas() {
    document.addEventListener("keydown", ev => {
      if ((ev.target.closest && ev.target.closest("input, textarea, select, [contenteditable]")) || ev.ctrlKey || ev.metaKey || ev.altKey) {
        if (ev.key === "Escape" && ev.target.id === "cmd") ev.target.blur();
        return;
      }
      if (!$("#m-ajuda").hidden && ev.key !== "Escape") { if (ev.key === "?") ajuda(false); return; }
      // números: funções (0 MESA, 1 BAND, 2 RISK…); ⇧ + número: tela da função atual; ← → ou [ ]: tela anterior e seguinte
      const dig = /^(?:Digit|Numpad)([0-9])$/.exec(ev.code);
      const f = FUNCS.find(x => x.cod === atual.cod);
      if (dig && !ev.shiftKey) { const i = +dig[1]; if (i === 0) ir("MESA"); else if (FUNCS[i - 1]) ir(FUNCS[i - 1].cod, 1); ev.preventDefault(); return; }
      if (dig && ev.shiftKey) { const i = +dig[1]; if (f && i >= 1 && i <= f.telas.length) ir(f.cod, i); ev.preventDefault(); return; }
      if (f && (ev.key === "ArrowRight" || ev.key === "]")) { ir(f.cod, atual.n % f.telas.length + 1); ev.preventDefault(); return; }
      if (f && (ev.key === "ArrowLeft" || ev.key === "[")) { ir(f.cod, (atual.n + f.telas.length - 2) % f.telas.length + 1); ev.preventDefault(); return; }
      if (ev.key === "Escape") { if (!$("#m-ajuda").hidden) { ajuda(false); return; } ir("MESA"); return; }
      if (ev.key === "/") { $("#cmd").focus(); ev.preventDefault(); return; }
      if (ev.key.toLowerCase() === "i") { abrirInsp($(".mesa").dataset.insp === "fechado"); return; }
      if (ev.key === "?") { ajuda(true); return; }
      if (ev.key.toLowerCase() === "m") { irMet(); return; }
      // ↑ ↓ num item clicável (linha, mês, número): passa ao anterior e ao seguinte do mesmo painel
      if ((ev.key === "ArrowDown" || ev.key === "ArrowUp") && ev.target.matches && ev.target.matches("[data-insp-alvo]")) {
        const caixa = ev.target.closest(".painel, .m-insp, .m-area"), lista = $$("[data-insp-alvo]", caixa).filter(e => e.offsetParent);
        const i = lista.indexOf(ev.target), prox = lista[i + (ev.key === "ArrowDown" ? 1 : -1)];
        if (prox) { prox.focus(); ev.preventDefault(); }
        return;
      }
    });
  }
  // fita: o sinal de cada função, mais o que a função quiser acrescentar em fita() → [{ r, v, d? }]
  function montarFita() {
    if (!window.Terminal) return;
    Terminal.fita(FUNCS.flatMap(f => { const s = f.sinal(); return [{ r: f.cod, v: s.v, d: s.dnum }, ...(f.fita ? f.fita() : [])]; }));
  }
  // ---------- ajuda, fita e tema ----------
  let focoAntes = null;
  function ajuda(abrir) {
    const a = $("#m-ajuda");
    if (abrir) { focoAntes = document.activeElement; a.hidden = false; $("#m-ajuda-x").focus(); }
    else { a.hidden = true; if (focoAntes && focoAntes.focus) focoAntes.focus(); }
  }
  function fita(ligar) {
    $(".mesa").dataset.cotacoes = ligar ? "on" : "off";
    $("#b-fita").setAttribute("aria-pressed", String(ligar));
    $("#b-fita").textContent = ligar ? "Esconder a fita" : "Fita de cotações";
    try { localStorage.setItem("mesa11.fita", ligar ? "on" : "off"); } catch (e) {}
  }
  // tema: claro é o padrão (data-theme="light"), escuro com data-theme="dark", guardado em "quantia-tema".
  // O terminal.js do padrão trata o escuro como "sem data-theme" e prende o botão [data-tema] e a tecla T;
  // aqui o botão não tem [data-tema] e a tecla T é tratada antes dele (fase de captura), para não brigarem.
  function tema(t) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("quantia-tema", t); } catch (e) {}
    const b = $("#b-tema"); b.textContent = t === "dark" ? "Tema claro" : "Tema escuro"; b.setAttribute("aria-pressed", String(t === "dark"));
  }
  function iniciarTema() {
    tema(window.TEMA11 === "dark" ? "dark" : "light");
    // o terminal.js aplica o tema dele no DOMContentLoaded (e apaga data-theme no escuro): reaplica o nosso depois
    document.addEventListener("DOMContentLoaded", () => tema(window.TEMA11));
    $("#b-tema").addEventListener("click", () => { window.TEMA11 = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; tema(window.TEMA11); });
    addEventListener("keydown", ev => {
      if (ev.key.toLowerCase() !== "t" || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.target.closest && ev.target.closest("input, textarea, select, [contenteditable]")) return;
      ev.stopImmediatePropagation();
      window.TEMA11 = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; tema(window.TEMA11);
    }, true);
  }

  function iniciar() {
    iniciarTema();
    montarFuncoes(); montarFita(); iniciarComando(); iniciarTeclas();
    let fitaGuardada = "off"; try { fitaGuardada = localStorage.getItem("mesa11.fita") || "off"; } catch (e) {}
    fita(fitaGuardada === "on");
    $("#b-fita").addEventListener("click", () => fita($(".mesa").dataset.cotacoes !== "on"));
    ["#b-ajuda", "#b-ajuda-2"].forEach(s => $(s).addEventListener("click", () => ajuda(true)));
    $("#m-ajuda-x").addEventListener("click", () => ajuda(false));
    $("#m-ajuda").addEventListener("click", ev => { if (ev.target.id === "m-ajuda") ajuda(false); });
    $("#m-ajuda-met").addEventListener("click", () => { ajuda(false); if (atual.cod === "MESA") ir("BAND", metIndiceDe("BAND")); else irMet(); });
    $("#b-insp").addEventListener("click", () => abrirInsp($(".mesa").dataset.insp === "fechado"));
    $("#insp-fechar").addEventListener("click", () => abrirInsp(false));
    $("#insp-aba-alertas").addEventListener("click", () => { inspetorPadrao(); });
    $("#insp-aba-detalhe").addEventListener("click", () => { mostrarDetalhe(); });
    addEventListener("hashchange", rota);
    // índice da leitura acompanha a rolagem (a área rola no computador; a página, no celular)
    const rolar = () => { if (aoRolar) aoRolar(); };
    $("#m-area").addEventListener("scroll", rolar, { passive: true }); addEventListener("scroll", rolar, { passive: true });
    rota();
  }
  /** a função avisa que o sinal mudou (ex.: o simulador foi editado): refaz a barra de funções e a fita */
  function atualizarSinal() { montarFuncoes(); $$("#m-fn a").forEach(a => a.dataset.cod === atual.cod ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); montarFita(); }
  return { registrar, decisao, grade, painel, met, leitura, historia, estagio, refazerResposta, irMet, irSecao, inspecionar, alvo, ir, iniciar, listaAlertas, atualizarSinal, FUNCS };
})();
