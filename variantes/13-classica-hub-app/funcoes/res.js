/* funcoes/res.js · Research LP (cenários de PLD do research) no hub · variante 13
 *
 * NÃO EXISTE NO APP: é um EXEMPLO com DADOS FICTÍCIOS, construído a partir das variantes 08/11 (funcoes/res.js:
 * gerarExemplo com semente fixa 20261114, versões semanais, esperado/superior/inferior/sensibilidades, ENA e
 * armazenamento de partida de exemplo, mercado digitável) e da 12 (Morning Call numa tabela só, cadastro editável,
 * versões lado a lado). Diferente da 08/11, aqui NÃO se compara com o PLD do deck das Bandeiras nem se usa a MLT da
 * Hidrologia: essas funções têm dados reais e não se misturam com o exemplo. Piso e teto da validação: os regulatórios
 * de 2026 (R$ 57,31 e R$ 785,27). Cadastro e versões salvas em localStorage "quantia-13.res.*".
 */
(function (raiz) {
"use strict";
const Hub = raiz.Hub;
if (!Hub) return;
const U = Hub.u, { esc, n, sn, rs, rot, dataBr, dataHoraBr, eixo, S, parseNum } = U;

/* ---------------- constantes ---------------- */
const MESES = ["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05"];
const SUBS = [{ k: "SE", nome: "SE/CO" }, { k: "S", nome: "S" }, { k: "NE", nome: "NE" }, { k: "N", nome: "N" }];
const SUBN = Object.fromEntries(SUBS.map(s => [s.k, s.nome]));
const TIPOS = { esp: { nome: "Esperado", curto: "Esp.", ordem: 0 }, sup: { nome: "Superior", curto: "Sup.", ordem: 1 }, inf: { nome: "Inferior", curto: "Inf.", ordem: 2 }, sen: { nome: "Sensibilidade", curto: "Sens.", ordem: 3 } };
const COR_SEN = ["var(--r-s1)", "var(--r-s2)", "var(--r-s3)", "var(--r-s4)"];
const PISO = 57.31, TETO = 785.27;
const FICT = "Exemplo fictício: o research ainda não enviou cenários ao app.";
const SERVIDOR = "No laboratório o cadastro fica salvo neste navegador; no app irá para o servidor, com autor e histórico de versões.";
const r2 = v => Math.round(v * 100) / 100, clone = o => JSON.parse(JSON.stringify(o)), num = x => typeof x === "number" && isFinite(x) ? x : null;
const chave = (cid, sub, i) => `${cid}|${sub}|${i}`;
const agora = () => { const d = new Date(), p = x => String(x).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const LS = { ler(k, d) { try { const v = localStorage.getItem("quantia-13.res." + k); return v == null ? d : v; } catch (e) { return d; } },
  gravar(k, v) { try { localStorage.setItem("quantia-13.res." + k, v); } catch (e) { } }, json(k, d) { try { const v = localStorage.getItem("quantia-13.res." + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  apagar(k) { try { localStorage.removeItem("quantia-13.res." + k); } catch (e) { } } };
function lerNum(t) { const s = String(t == null ? "" : t).trim(); if (!s) return null; const v = parseNum(s); return v == null ? NaN : r2(v); }
const seta = d => d > 1e-9 ? "▲" : d < -1e-9 ? "▼" : "=";
const dl = (d, c = 0) => d == null ? "" : Math.abs(d) < 0.5 * Math.pow(10, -c) ? '<i class="r-d">=</i>' : `<i class="r-d">${seta(d)}${n(Math.abs(d), c)}</i>`;
const sec = (num_, t) => `<h2><span class="sn">${num_}</span>${t}</h2>`;
const niv = (g, ops, atual, r, extra = "") => `<span class="niv" role="group" aria-label="${r}">${ops.map(([v, t]) => `<button type="button" data-nv="${g}" data-v="${v}" ${extra} aria-pressed="${String(atual) === String(v)}">${t}</button>`).join("")}</span>`;
const filtro = (r, html) => `<div class="filtros"><span class="f-rot">${r}</span>${html}</div>`;
const setK = (el, alvo) => { const m = Hub.k(alvo).match(/"([^"]+)"/); el.dataset.k = m[1]; return el; };
function tile(r, v, d, alvo) { return `<div class="tile ${alvo ? "k" : ""}" ${alvo ? Hub.k(alvo) + ' tabindex="0" role="button"' : ""}><span class="r">${r}</span><span class="v">${v}</span><span class="d">${d}</span></div>`; }
const FSELO = `<span class="selo-fict">dados fictícios · exemplo</span>`;

/* ---------------- dados de exemplo e versões (gerarExemplo da 08/11) ---------------- */
function gerarExemplo() {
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
    { id: "esp", tipo: "esp", nome: "Esperado", f: [1, 1, 1, 1, 1, 1], k: 1, prem: "ENA na média do ECMWF de 01/11 (cerca de 85% da MLT no SE/CO em dez/26); carga do PMO de novembro; deck NEWAVE out/26." },
    { id: "sup", tipo: "sup", nome: "Superior", f: [1.22, 1.26, 1.3, 1.32, 1.3, 1.28], k: 0.55, prem: "Chuva abaixo da média no SE/CO até fevereiro (ENA perto de 65% da MLT); térmicas acima do PMO." },
    { id: "inf", tipo: "inf", nome: "Inferior", f: [0.84, 0.8, 0.76, 0.74, 0.77, 0.8], k: 1.35, prem: "Período úmido forte (ENA perto de 110% da MLT no SE/CO e no NE); NE e N no piso de fev a mar/27." },
    { id: "sen-seca", tipo: "sen", nome: "Seca no SE −10% ENA", f: [1.06, 1.1, 1.13, 1.15, 1.14, 1.12], k: 0.8, prem: "Esperado com ENA do SE/CO 10% menor em todos os meses." },
    { id: "sen-carga", tipo: "sen", nome: "Carga +3%", f: [1.04, 1.05, 1.05, 1.06, 1.05, 1.05], k: 0.95, prem: "Esperado com carga do SIN 3% acima do PMO de novembro." },
  ];
  return BASE.map(b => ({ id: b.id, horizonte: "LP", data: b.data, autor: "Research", nota: b.nota, origem: "exemplo",
    cen: CEN.filter(c => b.carga || c.id !== "sen-carga").map(c => { const se = b.se.map((x, i) => x * c.f[i]);
      return { id: c.id, tipo: c.tipo, nome: c.nome, prem: c.prem, v: { SE: se.map(val), S: se.map((x, i) => val(x + dS[i] * c.f[i])), NE: se.map((x, i) => val(x + dNE[i] * c.k * b.kd)), N: se.map((x, i) => val(x + dN[i] * c.k * b.kd)) } }; }) }))
    .map((v, _, todas) => v.id !== "v20261114" ? v : { ...v, cen: v.cen.map(c => c.id === "sen-carga" ? { ...c, v: clone(todas.find(x => x.id === "v20261107").cen.find(q => q.id === "sen-carga").v) } : c) });
}
const EXEMPLO = gerarExemplo();
const versaoValida = v => v && typeof v.id === "string" && typeof v.data === "string" && Array.isArray(v.cen) && v.cen.length && v.cen.every(c => c && TIPOS[c.tipo] && c.v && SUBS.every(s => Array.isArray(c.v[s.k]) && c.v[s.k].length === MESES.length));
let VERS = [];
const carregar = () => { VERS = EXEMPLO.concat((LS.json("versoes", []) || []).filter(versaoValida)); };
carregar();
const VIG = () => VERS[VERS.length - 1], antDe = v => { const i = VERS.indexOf(v); return i > 0 ? VERS[i - 1] : null; }, verPorId = id => VERS.find(v => v.id === id);
const ordenar = cen => cen.map((c, i) => [c, i]).sort((a, b) => TIPOS[a[0].tipo].ordem - TIPOS[b[0].tipo].ordem || a[1] - b[1]).map(x => x[0]);
const doTipo = (v, t) => v.cen.find(c => c.tipo === t) || null, espDe = v => doTipo(v, "esp") || v.cen[0];
const nomeDe = c => (c.nome && c.nome.trim()) || `${TIPOS[c.tipo].nome} sem nome`;
function par(c, v) { if (!c || !v) return null; return v.cen.find(x => x.id === c.id) || v.cen.find(x => nomeDe(x).toLowerCase() === nomeDe(c).toLowerCase()) || (c.tipo !== "sen" ? v.cen.find(x => x.tipo === c.tipo) : null) || null; }
function curto(c, v) { if (c.tipo === "sen") return "S" + (v.cen.filter(x => x.tipo === "sen").indexOf(c) + 1); const m = v.cen.filter(x => x.tipo === c.tipo); return TIPOS[c.tipo].curto + (m.length > 1 ? m.indexOf(c) + 1 : ""); }
function corDe(c, v) { if (c.tipo === "esp") return "var(--accent)"; if (c.tipo === "sup" || c.tipo === "inf") return "var(--r-faixa)"; return COR_SEN[v.cen.filter(x => x.tipo === "sen").indexOf(c) % COR_SEN.length]; }
const vDe = (c, sub, i) => c ? num(c.v[sub][i]) : null;
const delta = (c, ant, sub, i) => { const a = vDe(par(c, ant), sub, i), b = vDe(c, sub, i); return a == null || b == null ? null : r2(b - a); };
const rotVer = v => `${dataBr(v.data)} · ${v.autor || "—"}`;
function mudancas(A, B) {
  if (!A || !B) return { txt: "Primeira versão.", maior: null };
  const EB = espDe(B), L = []; let maior = null;
  SUBS.forEach(s => MESES.forEach((m, i) => { const d = delta(EB, A, s.k, i); if (d != null && (!maior || Math.abs(d) > Math.abs(maior.d) + 0.5)) maior = { d, sub: s.k, i, de: vDe(par(EB, A), s.k, i), para: vDe(EB, s.k, i) }; }));
  L.push(maior && Math.abs(maior.d) >= 0.5 ? `esperado ${SUBN[maior.sub]} ${rot(MESES[maior.i])} ${sn(maior.d, 0)}` : "esperado sem mudança");
  const novos = B.cen.filter(c => !par(c, A)), fora = A.cen.filter(c => !par(c, B));
  if (novos.length) L.push(`novo: ${novos.map(nomeDe).join(", ")}`); if (fora.length) L.push(`removido: ${fora.map(nomeDe).join(", ")}`);
  return { txt: L.join(" · "), maior };
}
function validar(cen) {
  const cel = {}, lista = [], nomes = {}; let vazios = 0;
  const marca = (k, nv) => { if (cel[k] !== "erro") cel[k] = nv; };
  cen.forEach(c => { const nm = (c.nome || "").trim().toLowerCase();
    if (!nm) lista.push({ nivel: "aviso", txt: `Cenário sem nome (${TIPOS[c.tipo].nome})` }); else if (nomes[nm]) lista.push({ nivel: "aviso", txt: `Nome repetido: ${esc(c.nome)}` }); nomes[nm] = 1;
    SUBS.forEach(s => c.v[s.k].forEach((x, i) => { const k = chave(c.id, s.k, i), onde = `${esc(nomeDe(c))} · ${s.nome} ${rot(MESES[i])}`;
      if (typeof x === "string") { marca(k, "erro"); lista.push({ nivel: "erro", txt: `${onde}: “${esc(x)}” não é número`, k }); }
      else if (x == null) { marca(k, "vazio"); vazios++; }
      else if (x < PISO - 0.005 || x > TETO + 0.005) { marca(k, "aviso"); lista.push({ nivel: "aviso", txt: `${onde}: ${rs(x)} fora do piso–teto`, k }); } })); });
  ["esp", "sup", "inf"].forEach(t => { const q = cen.filter(c => c.tipo === t).length; if (q > 1) lista.push({ nivel: "aviso", txt: `${q} cenários do tipo ${TIPOS[t].nome}: o resumo usa o primeiro` }); });
  if (!cen.some(c => c.tipo === "esp")) lista.push({ nivel: "aviso", txt: "Sem cenário Esperado: o resumo usa o primeiro cenário da lista" });
  const E = cen.find(c => c.tipo === "esp"), Su = cen.find(c => c.tipo === "sup"), In = cen.find(c => c.tipo === "inf");
  SUBS.forEach(s => MESES.forEach((m, i) => { const e = vDe(E, s.k, i), su = vDe(Su, s.k, i), inf = vDe(In, s.k, i), onde = `${s.nome} ${rot(m)}`;
    if (inf != null && e != null && inf > e + 0.005) { marca(chave(In.id, s.k, i), "aviso"); lista.push({ nivel: "aviso", txt: `${onde}: Inferior (${n(inf, 2)}) acima do Esperado (${n(e, 2)})`, k: chave(In.id, s.k, i) }); }
    if (su != null && e != null && e > su + 0.005) { marca(chave(E.id, s.k, i), "aviso"); lista.push({ nivel: "aviso", txt: `${onde}: Esperado (${n(e, 2)}) acima do Superior (${n(su, 2)})`, k: chave(E.id, s.k, i) }); } }));
  if (vazios) lista.push({ nivel: "aviso", txt: `${vazios} ${vazios === 1 ? "célula vazia" : "células vazias"} (o cenário fica sem valor nesses meses)` });
  lista.sort((a, b) => a.nivel === b.nivel ? 0 : a.nivel === "erro" ? -1 : 1);
  return { cel, lista, erros: lista.filter(x => x.nivel === "erro").length, avisos: lista.filter(x => x.nivel === "aviso").length };
}
let RASC = null;
function rascunho() {
  if (RASC && RASC.base === VIG().id) return RASC;
  const r = LS.json("rascunho", null);
  RASC = r && r.base === VIG().id && Array.isArray(r.cen) && r.cen.length && r.cen.every(c => c && TIPOS[c.tipo] && c.v && SUBS.every(s => Array.isArray(c.v[s.k]))) ? r : { base: VIG().id, cen: clone(VIG().cen) };
  return RASC;
}
const guardarRascunho = () => LS.gravar("rascunho", JSON.stringify(RASC));
function descartarRascunho() { RASC = { base: VIG().id, cen: clone(VIG().cen) }; LS.apagar("rascunho"); }
function alteracoes(cen) {
  const V = VIG(); let cel = 0, texto = 0;
  cen.forEach(c => { const o = V.cen.find(x => x.id === c.id);
    if (!o) { cel += SUBS.reduce((t, s) => t + c.v[s.k].filter(x => x != null).length, 0); texto++; return; }
    if (o.nome !== c.nome || o.tipo !== c.tipo || (o.prem || "") !== (c.prem || "")) texto++;
    SUBS.forEach(s => c.v[s.k].forEach((x, i) => { if (x !== o.v[s.k][i]) cel++; })); });
  const removidos = V.cen.filter(o => !cen.some(c => c.id === o.id)).length;
  return { cel, texto, removidos, total: cel + texto + removidos };
}
function salvarVersao(autor, nota) {
  const R = rascunho(), val = validar(R.cen);
  if (val.erros) return { ok: false, msg: `Corrija ${val.erros} ${val.erros === 1 ? "célula que não é número" : "células que não são números"} antes de salvar.` };
  const cen = clone(R.cen).map(c => ({ ...c, nome: (c.nome || "").trim() || nomeDe(c), prem: (c.prem || "").trim() }));
  const nova = { id: "u" + Date.now(), horizonte: "LP", data: agora(), autor: (autor || "").trim() || "Research", nota: (nota || "").trim(), origem: "navegador", cen };
  if (!nova.nota) nova.nota = "Sem nota. " + mudancas(VIG(), nova).txt.replace(/^./, c => c.toUpperCase()) + ".";
  const salvas = (LS.json("versoes", []) || []).filter(versaoValida); salvas.push(nova);
  LS.gravar("versoes", JSON.stringify(salvas)); LS.gravar("autor", nova.autor);
  carregar(); descartarRascunho(); LS.gravar("verA", VERS[VERS.length - 2].id); LS.gravar("verB", nova.id);
  return { ok: true, versao: nova, aviso: val.avisos };
}
function restaurarExemplo() { ["versoes", "rascunho", "verA", "verB"].forEach(LS.apagar); RASC = null; carregar(); }

/* ---------------- hidrologia, armazenamento e mercado de EXEMPLO (fictícios, semente fixa, como na 08/11) ---------------- */
const HID = (function () {
  let s = 20261119;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
  const r1 = v => Math.round(v * 10) / 10, lim = v => Math.max(3, Math.min(99, v));
  const CLIMA = { SE: [46, 55, 62, 66, 66, 63, 58, 52, 45, 38, 33, 37], S: [62, 59, 56, 55, 60, 68, 75, 77, 75, 72, 67, 63], NE: [48, 58, 65, 69, 69, 66, 61, 54, 46, 39, 35, 39], N: [52, 70, 87, 96, 97, 92, 82, 68, 52, 40, 35, 40] };
  const OFF26 = { SE: -8, S: 7, NE: -11, N: -5 }, ear = {};
  SUBS.forEach(({ k }) => { ear[k] = {}; for (let a = 2001; a <= 2026; a++) { let o = a === 2026 ? OFF26[k] : gauss() * 9; ear[k][a] = CLIMA[k].map(c => { o = o * 0.96 + gauss() * (a === 2026 ? 1 : 2.6); return r1(lim(c + o)); }); } ear[k][2026] = ear[k][2026].slice(0, 11); });
  const ESP = { SE: [85, 88, 92, 95, 96, 98], S: [104, 97, 94, 100, 110, 116], NE: [70, 74, 80, 85, 88, 90], N: [80, 84, 88, 92, 95, 98] };
  const FAT = { esp: () => 1, sup: () => 0.76, inf: () => 1.29, "sen-seca": k => k === "SE" ? 0.9 : 1, "sen-carga": () => 1 };
  return { CLIMA, ear, ena: (c, k) => FAT[c.id] ? ESP[k].map(v => Math.round(v * FAT[c.id](k))) : null, lim, r1 };
})();
const partida = k => HID.ear[k][2026][10];
const pctl = (a, p) => { const o = a.slice().sort((x, y) => x - y), i = (o.length - 1) * p, f = Math.floor(i); return o[f] + (o[Math.min(f + 1, o.length - 1)] - o[f]) * (i - f); };
const histMes = (k, m) => { const v = []; for (let a = 2001; a <= 2025; a++) v.push(HID.ear[k][a][m]); return { min: Math.min(...v), max: Math.max(...v), med: pctl(v, 0.5) }; };
const REC_ANOS = Array.from({ length: 10 }, (_, i) => 2016 + i);
function recomposicao(k) { const p = partida(k);
  const traj = REC_ANOS.map(y => MESES.map((_, j) => HID.lim(p + (j === 0 ? HID.ear[k][y][11] : HID.ear[k][y + 1][j - 1]) - HID.ear[k][y][10])));
  return MESES.map((_, j) => { const c = traj.map(t => t[j]); return { med: HID.r1(c.reduce((s2, v) => s2 + v, 0) / c.length), p10: HID.r1(pctl(c, 0.1)), p90: HID.r1(pctl(c, 0.9)) }; }); }
function earCen(c, k) { const e = HID.ena(c, k); if (!e) return null; let v = partida(k);
  return MESES.map((_, j) => { const m = (11 + j) % 12, ant = (10 + j) % 12; v = HID.lim(v + HID.CLIMA[k][m] - HID.CLIMA[k][ant] + 0.12 * (e[j] - 100) - (c.id === "sen-carga" ? 0.5 : 0)); return HID.r1(v); }); }
const posHist = k => { let c = 0; for (let a = 2001; a <= 2025; a++) if (HID.ear[k][a][10] < partida(k)) c++; return Math.round(c / 25 * 100); };
const MERC = [{ v: 214, o: "produto dez/26" }, { v: 222, o: "produto jan/27" }, { v: 205, o: "produto fev/27" }, { v: 3 * 212 - 222 - 205, o: "implícito: 1T27 a R$ 212 menos jan e fev" }, { v: 188, o: "2T27 (trimestre)" }, { v: 188, o: "2T27 (trimestre)" }];
const MERC_FONTE = "BBCE, fechamento de 14/11/26 (fictício, na base do Mercado)";
let MERC_USR = (() => { const a = LS.json("merc", null); return Array.isArray(a) && a.length === MESES.length ? a.map(v => num(v)) : MESES.map(() => null); })();
const mercV = i => MERC_USR[i] != null ? MERC_USR[i] : MERC[i].v, nMerc = v => n(v, Number.isInteger(v) ? 0 : 2), mercDigitado = () => MERC_USR.some(v => v != null);
function dataCen(c, v) { let i = VERS.indexOf(v), d = v.data; while (i > 0) { const a = par(c, VERS[i - 1]); if (!a || JSON.stringify(a.v) !== JSON.stringify(c.v)) break; d = VERS[i - 1].data; i--; } return d; }
const corEna = v => v == null ? "transparent" : `color-mix(in srgb, ${v >= 100 ? "var(--r-umido)" : "var(--r-seco)"} ${Math.round(Math.min(1, Math.abs(v - 100) / 40) * 55)}%, transparent)`;
const UMIDO = [0, 1, 2, 3, 4], media = a => a.reduce((s2, v) => s2 + v, 0) / a.length;

/* ---------------- inspetor ---------------- */
function detMes(V, sub, i) {
  const ant = antDe(V), E = espDe(V), e = vDe(E, sub, i);
  Hub.detalhe(`${SUBN[sub]} · ${rot(MESES[i])} · R$/MWh`, `<p class="leg">Versão <b>${rotVer(V)}</b>${ant ? ` · Δ contra ${dataBr(ant.data)}` : " · primeira versão"}</p>
    <div class="rolagem"><table><thead><tr><th>Cenário</th><th class="n">PLD</th><th class="n">Δ ant.</th><th class="n">− Esp.</th></tr></thead><tbody>${ordenar(V.cen).map(c => { const x = vDe(c, sub, i), d = delta(c, ant, sub, i);
      return `<tr><th><i class="r-sw" style="background:${corDe(c, V)}"></i>${esc(nomeDe(c))}</th><td class="n">${n(x, 2)}</td><td class="n">${d == null ? (par(c, ant) || !ant ? "—" : "novo") : dl(d, 2)}</td><td class="n">${c === E || x == null || e == null ? "" : sn(x - e, 2)}</td></tr>`; }).join("")}
      <tr><th>Mercado SE (${mercDigitado() ? "digitado" : "exemplo"})</th><td class="n">${sub === "SE" ? nMerc(mercV(i)) : "—"}</td><td></td><td class="n">${sub === "SE" && e != null ? sn(mercV(i) - e, 2) : ""}</td></tr></tbody></table></div>
    <h4 style="margin:0;font-size:0.9rem">Esperado nos quatro submercados</h4>
    <div class="rolagem"><table><thead><tr><th>Sub.</th><th class="n">Esp.</th><th class="n">Δ ant.</th><th class="n">− SE/CO</th></tr></thead><tbody>${SUBS.map(s => { const x = vDe(E, s.k, i), se = vDe(E, "SE", i);
      return `<tr><th>${s.nome}</th><td class="n">${n(x, 2)}</td><td class="n">${ant ? dl(delta(E, ant, s.k, i), 2) : "—"}</td><td class="n">${s.k === "SE" || x == null || se == null ? "" : sn(x - se, 2)}</td></tr>`; }).join("")}</tbody></table></div>
    <p class="leg">${FICT}</p>`);
}
function detCen(c, V) {
  const ant = antDe(V), d = dataCen(c, V), e = HID.ena(c, "SE");
  Hub.detalhe(nomeDe(c), `<p class="leg">${c.tipo !== "sen" ? "Cenário base" : "Sensibilidade"} · atualizado em <b>${dataBr(d)}</b>${d !== V.data ? ` (repetido na rodada de ${dataBr(V.data)})` : ""}</p>${(c.prem || "").trim() ? `<p>${esc(c.prem)}</p>` : ""}
    <h4 style="margin:0;font-size:0.9rem">PLD · R$/MWh</h4><div class="rolagem"><table><thead><tr><th>Sub.</th>${MESES.map(m => `<th class="n">${rot(m)}</th>`).join("")}</tr></thead><tbody>${SUBS.map(s => `<tr><th>${s.nome}</th>${MESES.map((_, i) => `<td class="n">${n(vDe(c, s.k, i))}${ant ? dl(delta(c, ant, s.k, i)) : ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <h4 style="margin:0;font-size:0.9rem">ENA · % MLT</h4>${e ? `<div class="rolagem"><table><tbody>${SUBS.map(s => `<tr><th>${s.nome}</th>${HID.ena(c, s.k).map(v => `<td class="n">${n(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : `<p class="leg">Sem premissa de ENA no cadastro deste cenário.</p>`}
    <p class="leg">${FICT}</p>`);
}
function detEar(k, V) {
  const rec = recomposicao(k), cs = ordenar(V.cen).filter(c => HID.ena(c, k));
  Hub.detalhe(`Armazenamento ${SUBN[k]} · % EARmáx`, `<p class="leg">Partida em 30/11: <b>${n(partida(k), 1)}%</b> · histórico de nov (2001–2025): ${n(histMes(k, 10).min)}–${n(histMes(k, 10).max)}%</p>
    <div class="rolagem"><table><thead><tr><th>Mês</th><th class="n">Hist. mín–máx</th><th class="n">Rec. p10–p90</th><th class="n">Rec. méd.</th>${cs.map(c => `<th class="n">${esc(curto(c, V))}</th>`).join("")}</tr></thead><tbody>${MESES.map((mes, j) => { const hm = histMes(k, (11 + j) % 12);
      return `<tr><th>${rot(mes)}</th><td class="n">${n(hm.min)}–${n(hm.max)}</td><td class="n">${n(rec[j].p10)}–${n(rec[j].p90)}</td><td class="n">${n(rec[j].med)}</td>${cs.map(c => `<td class="n">${n(earCen(c, k)[j], 1)}</td>`).join("")}</tr>`; }).join("")}</tbody></table></div>
    <p class="leg">Recomposição: a partida somada à variação de novembro a cada mês seguinte, em cada ano de ${REC_ANOS[0]} a ${REC_ANOS.at(-1)}. Cenários: armazenamento que resulta da ENA de cada um (regra de exemplo). ${FICT}</p>`);
}

/* ---------------- leque e trajetória do armazenamento ---------------- */
function leque(svg, V, sub) {
  svg.replaceChildren();
  const W = 1040, H = 300, ant = antDe(V), E = espDe(V), Su = doTipo(V, "sup"), In = doTipo(V, "inf"), sens = V.cen.filter(c => c.tipo === "sen");
  const serie = c => MESES.map((_, i) => vDe(c, sub, i)), EA = ant ? par(E, ant) : null, merc = sub === "SE" ? MESES.map((_, i) => mercV(i)) : null;
  const vals = []; [...V.cen, EA].filter(Boolean).forEach(c => serie(c).forEach(x => x != null && vals.push(x))); if (merc) vals.push(...merc);
  const m = { l: 46, r: 120, t: 16, b: 24 }, lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * 0.08 || 10, e = eixo(lo - pad, hi + pad, 5);
  const pX = (W - m.l - m.r) / MESES.length, x = i => m.l + pX * (i + 0.5), y = v => m.t + (H - m.t - m.b) * (1 - (v - e.a) / (e.b - e.a));
  e.t.forEach(t => { S(svg, "line", { x1: m.l, x2: W - m.r, y1: y(t), y2: y(t), stroke: "var(--rule)" }); S(svg, "text", { x: m.l - 6, y: y(t) + 3, "text-anchor": "end" }, n(t)); });
  MESES.forEach((mm, i) => S(svg, "text", { x: x(i), y: H - 6, "text-anchor": "middle" }, rot(mm)));
  if (PISO >= e.a && PISO <= e.b) { S(svg, "line", { x1: m.l, x2: W - m.r, y1: y(PISO), y2: y(PISO), stroke: "var(--ink-3)", "stroke-dasharray": "2 4" }); S(svg, "text", { x: W - m.r - 2, y: y(PISO) - 4, "text-anchor": "end" }, `piso ${n(PISO, 2)}`); }
  if (Su && In) { const ok = MESES.map((_, i) => i).filter(i => vDe(Su, sub, i) != null && vDe(In, sub, i) != null);
    if (ok.length > 1) S(svg, "polygon", { points: [...ok.map(i => `${x(i)},${y(vDe(Su, sub, i))}`), ...ok.slice().reverse().map(i => `${x(i)},${y(vDe(In, sub, i))}`)].join(" "), fill: "var(--faixa)" }); }
  const fins = [];
  const linha = (v, at, rotulo) => { const pts = v.map((t, i) => t == null ? null : [x(i), y(t)]).filter(Boolean); if (!pts.length) return;
    S(svg, "polyline", { points: pts.map(p => p.join(",")).join(" "), fill: "none", "stroke-linejoin": "round", ...at });
    if (rotulo) fins.push({ el: S(svg, "text", { x: pts.at(-1)[0] + 8, y: pts.at(-1)[1] + 3, style: `fill:${at.stroke}` }, rotulo), x: pts.at(-1)[0] + 8, y: pts.at(-1)[1] + 3 }); };
  if (merc) linha(merc, { stroke: "var(--ink-2)", "stroke-width": 1.6, "stroke-dasharray": "6 3" }, "mercado");
  [Su, In].filter(Boolean).forEach(c => linha(serie(c), { stroke: "var(--r-faixa)", "stroke-width": 1.2 }, curto(c, V)));
  sens.forEach(c => linha(serie(c), { stroke: corDe(c, V), "stroke-width": 1.6, "stroke-dasharray": "5 4" }, curto(c, V)));
  if (EA) linha(serie(EA), { stroke: "var(--accent)", "stroke-width": 1.4, "stroke-dasharray": "1 3", opacity: 0.85 }, null);
  if (E) { const se = serie(E); linha(se, { stroke: "var(--accent)", "stroke-width": 2.6 }, "Esperado");
    se.forEach((v, i) => { if (v == null) return; S(svg, "circle", { cx: x(i), cy: y(v), r: 3, fill: "var(--accent)", stroke: "var(--surface)", "stroke-width": 1.5 }); S(svg, "text", { x: x(i), y: y(v) - 8, "text-anchor": "middle", class: "forte halo" }, n(v)); }); }
  const pos = []; fins.sort((a, b) => a.y - b.y).forEach(f => { let yy = f.y; while (pos.some(p => Math.abs(p - yy) < 11)) yy += 11; f.el.setAttribute("y", yy); pos.push(yy); });
  MESES.forEach((mes, i) => { const r = S(svg, "rect", { x: m.l + pX * i + 1, y: m.t, width: pX - 2, height: H - m.t - m.b, class: "hit" });
    Hub.dicaEm(r, () => `<b>${SUBN[sub]} · ${rot(mes)}</b>` + ordenar(V.cen).map(c => { const v = vDe(c, sub, i), d = delta(c, ant, sub, i); return `<br>${esc(nomeDe(c))}: <b>${n(v)}</b>${d != null ? ` (${seta(d)} ${sn(d)})` : ""}`; }).join("") + (merc ? `<br>Mercado: <b>${nMerc(merc[i])}</b>` : ""));
    setK(r, () => detMes(V, sub, i)); });
}
const EAR_X = []; for (let i = 0; i < 17; i++) { const a = 2026 + Math.floor(i / 12), mm = i % 12; EAR_X.push({ a, m: mm, p: `${a}-${String(mm + 1).padStart(2, "0")}` }); }
const I_PART = 10;
function earSub(svg, k, V) {
  svg.replaceChildren();
  const W = 520, H = 200, m = { l: 30, r: 50, t: 10, b: 20 }, nX = EAR_X.length, x = i => m.l + (W - m.l - m.r) * i / (nX - 1), y = v => m.t + (H - m.t - m.b) * (1 - v / 100);
  [0, 25, 50, 75, 100].forEach(t => { S(svg, "line", { x1: m.l, x2: W - m.r, y1: y(t), y2: y(t), stroke: "var(--rule)" }); S(svg, "text", { x: m.l - 4, y: y(t) + 3, "text-anchor": "end" }, t); });
  EAR_X.forEach((p, i) => { if (i % 4 === 0) S(svg, "text", { x: x(i), y: H - 5, "text-anchor": "middle" }, rot(p.p)); });
  const hist = EAR_X.map(p => histMes(k, p.m)), rec = recomposicao(k), obs = HID.ear[k][2026], cs = ordenar(V.cen).filter(c => HID.ena(c, k)), E = cs.find(c => c.tipo === "esp");
  S(svg, "polygon", { points: [...hist.map((h2, i) => `${x(i)},${y(h2.max)}`), ...hist.slice().reverse().map((h2, i) => `${x(nX - 1 - i)},${y(h2.min)}`)].join(" "), fill: "var(--r-hist)" });
  const xs = [I_PART, ...MESES.map((_, j) => I_PART + 1 + j)], p0 = partida(k);
  S(svg, "polygon", { points: [...xs.map((i, q) => `${x(i)},${y(q ? rec[q - 1].p90 : p0)}`), ...xs.slice().reverse().map((i, q) => { const qq = xs.length - 1 - q; return `${x(i)},${y(qq ? rec[qq - 1].p10 : p0)}`; })].join(" "), fill: "var(--faixa)" });
  const lin = (pts, at) => S(svg, "polyline", { points: pts.map(([i, v]) => `${x(i)},${y(v)}`).join(" "), fill: "none", "stroke-linejoin": "round", ...at });
  lin(xs.map((i, q) => [i, q ? rec[q - 1].med : p0]), { stroke: "var(--ink-2)", "stroke-width": 1.3, "stroke-dasharray": "2 3" });
  cs.filter(c => c !== E).forEach(c => lin(xs.map((i, q) => [i, q ? earCen(c, k)[q - 1] : p0]), c.tipo === "sen" ? { stroke: corDe(c, V), "stroke-width": 1.3, "stroke-dasharray": "5 4" } : { stroke: "var(--r-faixa)", "stroke-width": 1.1 }));
  lin(obs.map((v, i) => [i, v]), { stroke: "var(--ink)", "stroke-width": 1.8 });
  if (E) lin(xs.map((i, q) => [i, q ? earCen(E, k)[q - 1] : p0]), { stroke: "var(--accent)", "stroke-width": 2.2 });
  S(svg, "circle", { cx: x(I_PART), cy: y(p0), r: 3.5, fill: "var(--ink)", stroke: "var(--surface)", "stroke-width": 1.5 });
  if (E) S(svg, "text", { x: W - m.r + 4, y: y(earCen(E, k)[5]) + 3, class: "forte", style: "fill:var(--accent)" }, `Esp. ${n(earCen(E, k)[5])}`);
  EAR_X.forEach((p, i) => { const w = (W - m.l - m.r) / (nX - 1), r = S(svg, "rect", { x: x(i) - w / 2, y: m.t, width: w, height: H - m.t - m.b, class: "hit" }), j = i - I_PART - 1;
    Hub.dicaEm(r, () => `<b>${SUBN[k]} · ${rot(p.p)}</b><br>Histórico 2001–2025: ${n(hist[i].min)}–${n(hist[i].max)}%` + (i <= I_PART ? `<br>${i === I_PART ? "Partida (30/11)" : "Observado"}: <b>${n(obs[i], 1)}%</b>` :
      `<br>Recomposição: <b>${n(rec[j].med)}%</b> (p10–p90 ${n(rec[j].p10)}–${n(rec[j].p90)})` + cs.map(c => `<br>${esc(nomeDe(c))}: ${n(earCen(c, k)[j], 1)}%`).join("")));
    setK(r, () => detEar(k, V)); });
}

/* =====================================================================================================================
   ABA 1 · MORNING CALL
   ===================================================================================================================== */
const UI = { subL: "SE", subCad: "SE" };
function ligaNiv(area, mapa) { area.addEventListener("click", e => { const b = e.target.closest("[data-nv]"); if (!b || !mapa[b.dataset.nv]) return;
  area.querySelectorAll(`[data-nv="${b.dataset.nv}"]`).forEach(x => x.setAttribute("aria-pressed", x.dataset.v === b.dataset.v)); mapa[b.dataset.nv](b.dataset.v, b); }); }
const metaR = V => `<p class="meta"><span>Versão vigente: ${dataHoraBr(V.data)} · ${esc(V.autor)}</span><span>${VERS.length} versões desde ${dataBr(VERS[0].data)}</span><span>PLD médio mensal · M+1 a M+6</span>${FSELO}</p>`;
function abaMorning(area) {
  area.classList.add("res");
  const V = VIG(), ant = antDe(V), E = espDe(V), cs = ordenar(V.cen), Su = doTipo(V, "sup"), In = doTipo(V, "inf"), e0 = vDe(E, "SE", 0), d0 = delta(E, ant, "SE", 0), nM = MESES.length;
  const iMin = MESES.reduce((b, _, i) => vDe(E, "SE", i) < vDe(E, "SE", b) ? i : b, 0);
  const celP = (v, d) => `<span class="num">${n(v)}</span>${d === undefined ? "" : dl(d)}`;
  const celE = v => v == null ? "" : `<span class="r-ena" style="background:${corEna(v)}">${n(v)}</span>`;
  const difMerc = i => { const d = mercV(i) - vDe(E, "SE", i); return `<b>${seta(d)} ${n(Math.abs(d), Number.isInteger(d) ? 0 : 2)}</b>`; };
  const linhas = [`<tr class="grupo"><th colspan="${2 * nM + 2}">Esperado · todos os submercados</th></tr>`,
    ...SUBS.map(s => { const e = HID.ena(E, s.k); return `<tr><th>${s.nome}</th>${e.map(v => `<td class="n">${celE(v)}</td>`).join("")}<td class="n">${celE(media(UMIDO.map(j => e[j])))}</td>${MESES.map((_, i) => `<td class="n k${i === 0 ? " r-div" : ""}" ${Hub.k(() => detMes(V, s.k, i))}>${celP(vDe(E, s.k, i), ant ? delta(E, ant, s.k, i) : undefined)}</td>`).join("")}</tr>`; }),
    `<tr class="grupo"><th colspan="${2 * nM + 2}">SE/CO · cenários e mercado</th></tr>`,
    ...cs.map(c => { const e = HID.ena(c, "SE"); return `<tr class="${c === E ? "r-dest" : ""}"><th class="k" ${Hub.k(() => detCen(c, V))}><i class="r-sw" style="background:${corDe(c, V)}"></i>${esc(curto(c, V))}${c.tipo === "sen" ? ` <small class="fraco">${esc(nomeDe(c))}</small>` : ""}</th>${e ? e.map(v => `<td class="n">${celE(v)}</td>`).join("") + `<td class="n">${celE(media(UMIDO.map(j => e[j])))}</td>` : `<td class="n fraco" colspan="${nM + 1}">sem premissa de ENA</td>`}${MESES.map((_, i) => `<td class="n k${i === 0 ? " r-div" : ""}" ${Hub.k(() => detMes(V, "SE", i))}>${celP(vDe(c, "SE", i))}</td>`).join("")}</tr>`; }),
    `<tr class="r-merc"><th>Mercado <small class="fraco">digite</small></th><td colspan="${nM + 1}" class="fraco r-mfonte" id="r-mfonte"></td>${MESES.map((m, i) => `<td class="n${i === 0 ? " r-div" : ""}"><input class="r-merc-in${MERC_USR[i] != null ? " dig" : ""}" data-i="${i}" inputmode="decimal" aria-label="Preço de mercado SE/CO ${rot(m)}" title="Exemplo: ${n(MERC[i].v)} (${MERC[i].o})" value="${nMerc(mercV(i))}"></td>`).join("")}</tr>`,
    `<tr class="r-merc"><th>Mercado − esperado</th><td colspan="${nM + 1}"></td>${MESES.map((_, i) => `<td class="n${i === 0 ? " r-div" : ""}" id="r-dif-${i}">${difMerc(i)}</td>`).join("")}</tr>`];
  const sens = cs.filter(c => c.tipo === "sen" && HID.ena(c, "SE"));
  area.innerHTML = `<section class="cab"><p class="rotulo">Research LP · Morning Call · rodada de ${dataBr(V.data)}</p>
      <h1>SE/CO esperado em ${rs(e0, 0)} em ${rot(MESES[0])}${ant && d0 != null ? ` (${seta(d0)} ${n(Math.abs(d0), 0)} contra ${dataBr(ant.data).slice(0, 5)})` : ""}, na faixa de ${n(vDe(In, "SE", 0))} a ${n(vDe(Su, "SE", 0))}</h1>
      <p class="lead">Exemplo com <b>dados fictícios</b>: o research ainda não envia cenários ao app. O menor esperado do horizonte é ${rot(MESES[iMin])} (${rs(vDe(E, "SE", iMin), 0)}), no período úmido; o mercado de exemplo fica acima do esperado em todos os meses. ENA, armazenamento e mercado são do exemplo, não da Hidrologia nem do Mercado reais.</p>${metaR(V)}</section>
    <div class="tiles">
      ${tile(`Esperado SE/CO · ${rot(MESES[0])}`, `<span class="num">${rs(e0, 0)}</span>`, `${ant && d0 != null ? `${seta(d0)} ${sn(d0, 0)} contra ${dataBr(ant.data).slice(0, 5)} · ` : ""}faixa ${n(vDe(In, "SE", 0))}–${n(vDe(Su, "SE", 0))}`, () => detMes(V, "SE", 0))}
      ${tile(`Mercado SE · ${rot(MESES[0])}`, `<span class="num" id="r-t-merc">${rs(mercV(0), 0)}</span>`, `<span id="r-t-dif">${seta(mercV(0) - e0)} ${n(Math.abs(mercV(0) - e0), 0)} ${mercV(0) >= e0 ? "acima" : "abaixo"} do esperado</span>`, () => detMes(V, "SE", 0))}
      ${tile(`Menor esperado · ${rot(MESES[iMin])}`, `<span class="num">${rs(vDe(E, "SE", iMin), 0)}</span>`, `mercado a ${rs(mercV(iMin), 0)} · NE ${rs(vDe(E, "NE", iMin), 0)}`, () => detMes(V, "SE", iMin))}
      ${tile("Armazenamento SE/CO em 30/11", `<span class="num">${n(partida("SE"), 1)}%</span>`, `${seta(partida("SE") - HID.ear.SE[2025][10])} ${sn(partida("SE") - HID.ear.SE[2025][10], 1)} p.p. contra 30/11/25 (${n(HID.ear.SE[2025][10], 1)}%)`, () => detEar("SE", V))}
    </div>
    <section class="secao">${sec("1", "ENA e preço por submercado, com o mercado ao lado")}
      <div class="rolagem"><table class="r-pe"><colgroup><col class="r-pe-rot">${"<col>".repeat(2 * nM + 1)}</colgroup>
        <thead><tr class="r-blocos"><th></th><th colspan="${nM + 1}">ENA · % MLT</th><th colspan="${nM}" class="r-div">PLD · R$/MWh</th></tr><tr><th>Sub. / cenário</th>${MESES.map(m => `<th class="n">${rot(m)}</th>`).join("")}<th class="n">Úmido</th>${MESES.map((m, j) => `<th class="n${j === 0 ? " r-div" : ""}">${rot(m)}</th>`).join("")}</tr></thead>
        <tbody>${linhas.join("")}</tbody></table></div>
      <p class="leg">${ant ? `▲▼ contra a rodada de ${dataBr(ant.data)}. ` : ""}ENA: laranja abaixo da MLT, azul acima; Úmido: média de dez a abr. Mercado: digite o preço de cada mês (Enter passa ao próximo; vazio volta ao exemplo); o exemplo usa mar/27 implícito do 1T27 e abr–mai/27 pelo 2T27. Mercado − esperado: ▲ mercado acima do esperado. Clique num valor para o detalhe.</p></section>
    <section class="secao">${sec("2", "O leque dos cenários, mês a mês")}
      <div class="barra-f">${filtro("Submercado", niv("subl", SUBS.map(s => [s.k, s.nome]), UI.subL, "Submercado"))}</div>
      <div class="graf"><div class="legenda" id="r-lleg"></div><svg id="r-leque" viewBox="0 0 1040 300" role="img" aria-label="Leque dos cenários"></svg></div>
      <p class="leg">Esperado em destaque, com o valor em cada mês; faixa entre o inferior e o superior; sensibilidades tracejadas; esperado da versão anterior pontilhado; no SE/CO, o mercado (exemplo ou digitado). Clique num mês para ver todos os cenários no inspetor.</p></section>
    <section class="secao">${sec("3", "Armazenamento: de onde os cenários partem e onde chegam")}
      <div class="rolagem"><table class="r-tab"><thead><tr><th>Sub.</th><th class="n">Partida 30/11/26</th><th class="n">30/11/25</th><th class="n">Δ ano</th><th class="n">Na história</th><th class="n">Fim ${rot(MESES[4])} · Esp.</th><th class="n">Sup. – Inf.</th>${sens.map(c => `<th class="n">${esc(curto(c, V))}</th>`).join("")}<th class="n">Recomp. méd.</th><th class="n">p10–p90</th></tr></thead><tbody>${SUBS.map(s => { const p0 = partida(s.k), a25 = HID.ear[s.k][2025][10], rc = recomposicao(s.k)[4], dA = p0 - a25;
        return `<tr><th class="k" ${Hub.k(() => detEar(s.k, V))}>${s.nome}</th><td class="n"><b>${n(p0, 1)}</b></td><td class="n">${n(a25, 1)}</td><td class="n">${seta(dA)} ${sn(dA, 1)}</td><td class="n">acima de ${posHist(s.k)}%</td><td class="n"><b>${n(earCen(E, s.k)[4], 1)}</b></td><td class="n">${n(earCen(Su, s.k)[4])}–${n(earCen(In, s.k)[4])}</td>${sens.map(c => `<td class="n">${n(earCen(c, s.k)[4], 1)}</td>`).join("")}<td class="n">${n(rc.med, 1)}</td><td class="n">${n(rc.p10)}–${n(rc.p90)}</td></tr>`; }).join("")}</tbody></table></div>
      <div class="legenda"><span><i class="l" style="border-color:var(--ink)"></i>2026 observado e partida</span><span><i class="l" style="border-color:var(--accent)"></i>Esperado</span><span><i class="l" style="border-color:var(--r-faixa)"></i>Superior e inferior</span>${sens.map(c => `<span><i class="t" style="border-color:${corDe(c, V)}"></i>${esc(nomeDe(c))}</span>`).join("")}<span><i style="background:var(--r-hist)"></i>Histórico mín–máx</span><span><i style="background:var(--faixa)"></i>Recomposição p10–p90</span></div>
      <div class="g2">${SUBS.map(s => `<div class="graf"><div class="r-ttl"><b>${s.nome}</b> partida <b>${n(partida(s.k), 1)}%</b> <span class="fraco">· 30/11/25 ${n(HID.ear[s.k][2025][10], 1)}% · mediana de nov ${n(histMes(s.k, 10).med, 0)}%</span></div><svg id="r-ear-${s.k}" viewBox="0 0 520 200" role="img" aria-label="Armazenamento ${s.nome}"></svg></div>`).join("")}</div>
      <p class="leg">% EARmáx no fim do mês. Faixa fraca: mínimo a máximo de 2001 a 2025; faixa forte: recomposição (partida + variação de cada ano de ${REC_ANOS[0]} a ${REC_ANOS.at(-1)}), p10 a p90, média pontilhada. Cenários: regra de exemplo (variação média do mês + 0,12 p.p. por p.p. de ENA acima ou abaixo da MLT).</p></section>
    <section class="secao">${sec("4", "Cenários da rodada e quando cada um mudou")}
      <div class="rolagem"><table class="r-tab"><thead><tr><th>Cenário</th><th>Tipo</th><th class="n">Atualizado em</th><th>Premissas</th></tr></thead><tbody>${cs.map(c => { const d = dataCen(c, V);
        return `<tr><th class="k" ${Hub.k(() => detCen(c, V))}><i class="r-sw" style="background:${corDe(c, V)}"></i>${c.tipo === "sen" ? `${esc(curto(c, V))} · ` : ""}${esc(nomeDe(c))}</th><td>${c.tipo !== "sen" ? "Base" : "Sensibilidade"}</td><td class="n ${d !== V.data ? "fraco" : ""}">${dataBr(d)}</td><td class="r-prem">${esc(c.prem || "")}</td></tr>`; }).join("")}</tbody></table></div>
      <p class="leg">Data: rodada em que o cenário mudou pela última vez; em cinza, repetido de uma rodada anterior.</p></section>
    <p class="aviso-pe">${FICT} ENA, armazenamento e curva de mercado também são fictícios; no app, ENA e partida virão do cadastro do research e o histórico, do ONS. Nada aqui entra nas contas das outras funções.</p>`;
  const pintaLeque = () => { const Vv = VIG();
    area.querySelector("#r-lleg").innerHTML = `<span><i class="l" style="border-color:var(--accent)"></i>Esperado</span><span><i style="background:var(--faixa)"></i>Inferior–superior</span>${Vv.cen.filter(c => c.tipo === "sen").map(c => `<span><i class="t" style="border-color:${corDe(c, Vv)}"></i>${esc(nomeDe(c))}</span>`).join("")}${antDe(Vv) ? `<span><i class="t" style="border-color:var(--accent)"></i>Esperado de ${dataBr(antDe(Vv).data)}</span>` : ""}${UI.subL === "SE" ? '<span><i class="t" style="border-color:var(--ink-2)"></i>Mercado</span>' : ""}`;
    leque(area.querySelector("#r-leque"), Vv, UI.subL); };
  pintaLeque(); SUBS.forEach(s => earSub(area.querySelector("#r-ear-" + s.k), s.k, V));
  ligaNiv(area, { subl: v => { UI.subL = v; pintaLeque(); } });
  const fonte = () => { area.querySelector("#r-mfonte").innerHTML = `Mercado: ${mercDigitado() ? `digitado na tela${LS.ler("mercQuando", "") ? ` em ${dataHoraBr(LS.ler("mercQuando", ""))}` : ""} · <button type="button" class="r-link" data-volta>voltar ao exemplo</button>` : MERC_FONTE}`; };
  fonte();
  const gravar = inp => { const i = +inp.dataset.i, v = lerNum(inp.value);
    if (Number.isNaN(v)) { inp.classList.add("erro"); inp.title = "Não é um número: use 214 ou 214,50"; return false; }
    inp.classList.remove("erro"); MERC_USR[i] = v; inp.classList.toggle("dig", v != null); inp.value = nMerc(mercV(i));
    LS.gravar("merc", JSON.stringify(MERC_USR)); LS.gravar("mercQuando", agora());
    area.querySelector("#r-dif-" + i).innerHTML = difMerc(i); Hub.prepara(area.querySelector("#r-dif-" + i));
    if (i === 0) { area.querySelector("#r-t-merc").textContent = rs(mercV(0), 0); area.querySelector("#r-t-dif").innerHTML = `${seta(mercV(0) - e0)} ${n(Math.abs(mercV(0) - e0), 0)} ${mercV(0) >= e0 ? "acima" : "abaixo"} do esperado`; Hub.prepara(area.querySelector("#r-t-dif")); }
    fonte(); if (UI.subL === "SE") pintaLeque(); Hub.atualizarBloco("res"); return true; };
  const ins = [...area.querySelectorAll(".r-merc-in")];
  ins.forEach((inp, i) => { inp.addEventListener("focus", () => inp.select()); inp.addEventListener("change", () => gravar(inp));
    inp.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); if (gravar(inp)) (ins[i + 1] || inp).focus(); } else if (ev.key === "Escape") { inp.value = nMerc(mercV(i)); } }); });
  area.addEventListener("click", ev => { if (!ev.target.closest("[data-volta]")) return; MERC_USR = MESES.map(() => null); LS.apagar("merc"); LS.apagar("mercQuando");
    ins.forEach((inp, i) => { inp.value = nMerc(mercV(i)); inp.classList.remove("dig"); area.querySelector("#r-dif-" + i).innerHTML = difMerc(i); }); fonte(); pintaLeque(); Hub.prepara(area); Hub.atualizarBloco("res"); });
}

/* =====================================================================================================================
   ABA 2 · CADASTRO
   ===================================================================================================================== */
function abaCadastro(area) {
  area.classList.add("res");
  const R = rascunho(); let val = validar(R.cen), msgColar = "";
  area.innerHTML = `<section class="cab"><p class="rotulo">Research LP · Cadastro · sobre a versão de ${dataBr(VIG().data)}</p><h1 id="r-h1"></h1>
      <p class="lead">O research digita (ou cola do Excel) o PLD médio mensal de cada cenário, por submercado, de ${rot(MESES[0])} a ${rot(MESES.at(-1))}. Ao salvar, nasce uma versão nova; as anteriores não mudam. ${SERVIDOR}</p>${metaR(VIG())}</section>
    <div class="tiles" id="r-tiles"></div>
    <section class="secao">${sec("1", "PLD médio mensal por cenário, editável")}
      <div class="barra-f">${filtro("Submercado", niv("subcad", SUBS.map(s => [s.k, s.nome]), UI.subCad, "Submercado"))}<button type="button" class="btn" data-ac="sen">+ Sensibilidade</button><button type="button" class="btn" data-ac="vazio">+ Cenário vazio</button><button type="button" class="btn" data-ac="colar" aria-expanded="false">Colar do Excel…</button></div>
      <div class="r-colar" id="r-colar" hidden><label for="r-colar-txt">Cole linhas copiadas do Excel: <b>nome</b> e até 6 valores (${rot(MESES[0])} a ${rot(MESES.at(-1))}), separados por tabulação. Vale para o submercado aberto; nome que não existe vira sensibilidade nova.</label>
        <textarea id="r-colar-txt" rows="3" spellcheck="false" placeholder="Esperado&#9;186,40&#9;158,10&#9;132,00&#9;121,50&#9;148,00&#9;205,30"></textarea>
        <div class="barra-f"><button type="button" class="btn prim" data-ac="aplicar">Aplicar</button><span class="leg" id="r-colar-msg" aria-live="polite"></span></div></div>
      <div class="rolagem" id="r-cad"></div>
      <p class="leg">Fundo azul-claro: mudou em relação à versão vigente (passe o mouse para ver o valor vigente). Borda vermelha: não é número; tracejada: aviso (fora do piso–teto de ${rs(PISO)} a ${rs(TETO)} ou fora da ordem inferior ≤ esperado ≤ superior). ↑ ↓ e Enter andam entre as linhas; colar do Excel numa célula preenche para a direita e para baixo. Os nomes, tipos e premissas valem para os quatro submercados.</p></section>
    <div class="lado"><section class="secao">${sec("2", "Premissas de cada cenário")}<div class="r-prems" id="r-prems"></div></section>
      <section class="secao">${sec("3", "Validar e salvar a versão")}<div class="bloco"><div id="r-avisos"></div>
        <form class="r-form" id="r-form"><label>Autor<input name="autor" maxlength="60" value="${esc(LS.ler("autor", "Research"))}"></label>
          <label>O que mudou<textarea name="nota" rows="3" maxlength="400" placeholder="Ex.: ENA de dezembro revista para baixo; esperado do SE/CO sobe."></textarea></label>
          <div class="barra-f"><button type="submit" class="btn prim">Salvar como nova versão</button><button type="button" class="btn" data-ac="descartar">Descartar rascunho</button>${VERS.some(v => v.origem === "navegador") ? '<button type="button" class="btn" data-ac="restaurar">Apagar versões salvas e voltar ao exemplo</button>' : ""}</div>
          <p class="leg" id="r-msg" aria-live="polite">Data e hora entram ao salvar. Vigente: ${rotVer(VIG())}.</p></form></div></section></div>
    <p class="aviso-pe">${FICT} ${SERVIDOR}</p>`;
  const pintaTopo = () => { const a = alteracoes(R.cen), V = VIG(), E = R.cen.find(c => c.tipo === "esp") || R.cen[0], EV = par(E, V), x = vDe(E, "SE", 0), d = EV && x != null && vDe(EV, "SE", 0) != null ? x - vDe(EV, "SE", 0) : null;
    area.querySelector("#r-h1").textContent = a.total ? `Rascunho com ${a.total} ${a.total === 1 ? "alteração" : "alterações"} sobre a versão vigente; ${val.erros ? `${val.erros} ${val.erros === 1 ? "erro impede" : "erros impedem"} salvar` : "pronto para salvar"}` : "Rascunho igual à versão vigente: edite os valores para publicar uma versão nova";
    area.querySelector("#r-tiles").innerHTML = tile("Rascunho", `<span class="num">${a.total}</span> ${a.total === 1 ? "alteração" : "alterações"}`, `sobre ${rotVer(V)}`, null) +
      tile("Validação", `<span class="num">${val.erros}</span> ${val.erros === 1 ? "erro" : "erros"} · <span class="num">${val.avisos}</span> ${val.avisos === 1 ? "aviso" : "avisos"}`, val.erros ? "texto que não é número impede salvar" : "avisos não impedem salvar", null) +
      tile(`Esperado SE/CO ${rot(MESES[0])}`, `<span class="num">${x == null ? "—" : rs(x, 2)}</span>`, d == null ? "sem valor na vigente" : `${seta(d)} ${sn(d, 2)} contra a vigente`, null) +
      tile("Cenários no rascunho", `<span class="num">${R.cen.length}</span>`, ordenar(R.cen).map(c => esc(curto(c, { cen: R.cen }))).join(" · "), null);
    Hub.prepara(area.querySelector("#r-tiles")); };
  const pintaAvisos = () => { const b = area.querySelector("#r-avisos");
    b.innerHTML = !val.lista.length ? `<p class="r-ok">✓ Sem erros nem avisos.</p>` : `<ul class="r-avs">${val.lista.slice(0, 8).map(a => `<li class="${a.nivel}" ${a.k ? `data-ir="${esc(a.k)}" tabindex="0" title="Ir para a célula"` : ""}><span class="r-avn">${a.nivel}</span>${a.txt}</li>`).join("")}</ul>${val.lista.length > 8 ? `<p class="leg">e mais ${val.lista.length - 8}.</p>` : ""}`; };
  const marcar = () => { const V = VIG();
    area.querySelectorAll(".r-in").forEach(inp => { const [cid, s, i] = inp.dataset.k.split("|"), st = val.cel[inp.dataset.k], c = R.cen.find(x => x.id === cid), o = V.cen.find(x => x.id === cid);
      inp.classList.toggle("mud", !o || (c && c.v[s][+i] !== o.v[s][+i])); ["erro", "aviso", "vazio"].forEach(k => inp.classList.toggle(k, st === k));
      const ov = o ? o.v[s][+i] : null; inp.title = (o ? `Vigente: ${typeof ov === "number" ? rs(ov) : "—"}` : "Cenário novo") + (st === "erro" ? " · não é número" : st === "aviso" ? " · ver avisos" : ""); }); };
  const mudou = () => { guardarRascunho(); val = validar(R.cen); marcar(); pintaTopo(); pintaAvisos(); };
  const tabela = () => { const sub = UI.subCad, V = VIG(), EV = espDe(V);
    area.querySelector("#r-cad").innerHTML = `<table class="r-cad"><thead><tr><th>Tipo</th><th>Cenário</th>${MESES.map(m => `<th class="n">${rot(m)}</th>`).join("")}<th><span class="r-oculto">Remover</span></th></tr></thead><tbody>${R.cen.map((c, r) => `<tr>
      <td>${niv("tipo-" + r, Object.entries(TIPOS).map(([k, o]) => [k, o.curto]), c.tipo, "Tipo do cenário", `data-r="${r}"`)}</td>
      <td><input class="r-nome" data-r="${r}" data-i="-1" value="${esc(c.nome || "")}" aria-label="Nome do cenário" spellcheck="false"></td>
      ${MESES.map((m, i) => { const x = c.v[sub][i]; return `<td class="n"><input class="r-in" inputmode="decimal" data-k="${chave(c.id, sub, i)}" data-r="${r}" data-i="${i}" value="${typeof x === "string" ? esc(x) : x == null ? "" : n(x, 2)}" aria-label="${esc(nomeDe(c))} · ${SUBN[sub]} ${rot(m)}"></td>`; }).join("")}
      <td><button type="button" class="btn ic" data-rem="${r}" ${R.cen.length < 2 ? "disabled" : ""} aria-label="Remover ${esc(nomeDe(c))}">×</button></td></tr>`).join("")}</tbody>
      <tfoot><tr class="r-ref"><td>Vigente</td><td>${esc(nomeDe(EV))} · ${dataBr(V.data)}</td>${MESES.map((_, i) => `<td class="n">${n(vDe(EV, sub, i), 2)}</td>`).join("")}<td></td></tr></tfoot></table>`;
    marcar(); };
  const premissas = () => { area.querySelector("#r-prems").innerHTML = ordenar(R.cen).map(c => `<label class="r-prem"><span><i class="r-sw" style="background:${corDe(c, { cen: R.cen })}"></i><b>${esc(nomeDe(c))}</b> <span class="fraco">${TIPOS[c.tipo].nome}</span></span><textarea rows="2" maxlength="400" data-prem="${esc(c.id)}" placeholder="Premissas em uma ou duas linhas (ENA, carga, deck, térmicas…)">${esc(c.prem || "")}</textarea></label>`).join(""); };
  const estrutura = () => { guardarRascunho(); val = validar(R.cen); tabela(); premissas(); pintaTopo(); pintaAvisos(); };
  estrutura();
  const cad = area.querySelector("#r-cad");
  cad.addEventListener("input", e => { const t = e.target, r = +t.dataset.r, c = R.cen[r]; if (!c) return;
    if (t.classList.contains("r-nome")) { c.nome = t.value; mudou(); }
    else if (t.classList.contains("r-in")) { const i = +t.dataset.i, v = lerNum(t.value); c.v[UI.subCad][i] = v == null ? null : Number.isNaN(v) ? t.value.trim() : v; mudou(); } });
  cad.addEventListener("focusout", e => { const t = e.target; if (t.classList.contains("r-in")) { const v = R.cen[+t.dataset.r].v[UI.subCad][+t.dataset.i]; if (typeof v === "number") t.value = n(v, 2); }
    if (t.classList.contains("r-nome")) premissas(); });
  cad.addEventListener("keydown", e => { const t = e.target; if (!t.matches("input") || !["ArrowUp", "ArrowDown", "Enter"].includes(e.key)) return;
    const alvo = cad.querySelector(`input[data-r="${+t.dataset.r + (e.key === "ArrowUp" ? -1 : 1)}"][data-i="${t.dataset.i}"]`); if (alvo) { e.preventDefault(); alvo.focus(); alvo.select(); } });
  cad.addEventListener("paste", e => { const t = e.target; if (!t.matches("input[data-r]")) return; const txt = (e.clipboardData || window.clipboardData).getData("text"); if (!/[\t\n]/.test(txt.trim())) return;
    e.preventDefault(); const r0 = +t.dataset.r, i0 = +t.dataset.i;
    txt.replace(/\r/g, "").replace(/\n+$/, "").split("\n").forEach((lin, k) => { const c = R.cen[r0 + k]; if (!c) return; let cols = lin.split("\t"), i = i0;
      if (i0 === -1) { c.nome = cols.shift().trim() || c.nome; i = 0; }
      cols.forEach((tx, j) => { if (i + j >= MESES.length) return; const v = lerNum(tx); c.v[UI.subCad][i + j] = v == null ? null : Number.isNaN(v) ? tx.trim() : v; }); });
    estrutura(); });
  area.querySelector("#r-prems").addEventListener("input", e => { const t = e.target.closest("[data-prem]"); if (!t) return; const c = R.cen.find(x => x.id === t.dataset.prem); if (c) { c.prem = t.value; guardarRascunho(); pintaTopo(); } });
  area.querySelector("#r-avisos").addEventListener("click", e => { const li = e.target.closest("[data-ir]"); if (!li) return; const [, s] = li.dataset.ir.split("|");
    if (s !== UI.subCad) { UI.subCad = s; area.querySelectorAll('[data-nv="subcad"]').forEach(b => b.setAttribute("aria-pressed", b.dataset.v === s)); tabela(); }
    const inp = cad.querySelector(`.r-in[data-k="${CSS.escape(li.dataset.ir)}"]`); if (inp) { inp.focus(); inp.select(); } });
  const mapa = { subcad: v => { UI.subCad = v; tabela(); } };
  area.addEventListener("click", e => {
    const b = e.target.closest("[data-nv]");
    if (b && b.dataset.nv.startsWith("tipo-")) { const c = R.cen[+b.dataset.r]; c.tipo = b.dataset.v; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); mudou(); premissas(); return; }
    if (b && mapa[b.dataset.nv]) { area.querySelectorAll(`[data-nv="${b.dataset.nv}"]`).forEach(x => x.setAttribute("aria-pressed", x.dataset.v === b.dataset.v)); mapa[b.dataset.nv](b.dataset.v); return; }
    const rem = e.target.closest("[data-rem]"); if (rem) { R.cen.splice(+rem.dataset.rem, 1); estrutura(); return; }
    const ac = e.target.closest("[data-ac]"); if (!ac) return;
    const novo = base => { const E = R.cen.find(c => c.tipo === "esp"); R.cen.push({ id: "c" + Date.now().toString(36), tipo: "sen", nome: base ? "Nova sensibilidade" : "Novo cenário", prem: "", v: Object.fromEntries(SUBS.map(s => [s.k, base && E ? E.v[s.k].slice() : MESES.map(() => null)])) }); estrutura(); const ins = cad.querySelectorAll(".r-nome"); ins[ins.length - 1].focus(); ins[ins.length - 1].select(); };
    if (ac.dataset.ac === "sen") novo(true); else if (ac.dataset.ac === "vazio") novo(false);
    else if (ac.dataset.ac === "colar") { const c = area.querySelector("#r-colar"); c.hidden = !c.hidden; ac.setAttribute("aria-expanded", String(!c.hidden)); if (!c.hidden) c.querySelector("textarea").focus(); }
    else if (ac.dataset.ac === "aplicar") { const L = area.querySelector("#r-colar-txt").value.replace(/\r/g, "").split("\n").filter(l => l.trim()); let apl = 0, novos = 0; const ign = [];
      L.forEach((l, k) => { const cols = l.split("\t"); if (cols.length < 2 || (lerNum(cols[0]) != null && !Number.isNaN(lerNum(cols[0])))) { ign.push(k + 1); return; }
        const nome = cols.shift().trim(); let c = R.cen.find(x => nomeDe(x).toLowerCase() === nome.toLowerCase());
        if (!c) { c = { id: "c" + Date.now().toString(36) + k, tipo: "sen", nome, prem: "", v: Object.fromEntries(SUBS.map(s => [s.k, MESES.map(() => null)])) }; R.cen.push(c); novos++; }
        cols.slice(0, MESES.length).forEach((tx, j) => { const v = lerNum(tx); c.v[UI.subCad][j] = v == null ? null : Number.isNaN(v) ? tx.trim() : v; }); apl++; });
      msgColar = apl ? `${apl} ${apl === 1 ? "linha aplicada" : "linhas aplicadas"} em ${SUBN[UI.subCad]}${novos ? `, ${novos} ${novos === 1 ? "cenário novo" : "cenários novos"}` : ""}${ign.length ? `; ignoradas (sem nome): ${ign.join(", ")}` : ""}.` : "Nenhuma linha com nome e valores separados por tabulação.";
      if (apl) estrutura(); area.querySelector("#r-colar-msg").textContent = msgColar; }
    else if (ac.dataset.ac === "descartar") { descartarRascunho(); reMontar(area); }
    else if (ac.dataset.ac === "restaurar") { restaurarExemplo(); reMontar(area); Hub.alertas(); Hub.atualizarBloco("res"); }
  });
  area.querySelector("#r-form").addEventListener("submit", e => { e.preventDefault(); const f = e.target, msg = area.querySelector("#r-msg");
    if (!alteracoes(R.cen).total) { msg.textContent = "Nada mudou em relação à versão vigente."; return; }
    const r = salvarVersao(f.autor.value, f.nota.value); if (!r.ok) { msg.textContent = r.msg; msg.classList.add("r-erro"); return; }
    reMontar(area); Hub.alertas(); Hub.atualizarBloco("res");
    Hub.detalhe("Versão salva", { l: [["Versão", rotVer(r.versao)], ["Avisos", String(r.aviso)], ["Nota", r.versao.nota]], n: `Ela passa a ser a vigente: Morning Call, Mesa e alertas já usam os novos valores. ${SERVIDOR}` }); });
}
function reMontar(area) { area.replaceChildren(); area.className = "area"; abaCadastro(area); Hub.prepara(area); }

/* =====================================================================================================================
   ABA 3 · VERSÕES
   ===================================================================================================================== */
function abaVersoes(area) {
  area.classList.add("res");
  const V = VIG(), ant = antDe(V), mud = mudancas(ant, V);
  let A = verPorId(LS.ler("verA", "")) || ant || V, B = verPorId(LS.ler("verB", "")) || V, sub = "SE";
  const ops = VERS.map(v => [v.id, dataBr(v.data).slice(0, 5)]);
  area.innerHTML = `<section class="cab"><p class="rotulo">Research LP · Versões · ${VERS.length} desde ${dataBr(VERS[0].data)}</p>
      <h1>${mud.maior && ant ? `Maior revisão do esperado na vigente: ${SUBN[mud.maior.sub]} ${rot(MESES[mud.maior.i])} ${sn(mud.maior.d, 0)} (R$ ${n(mud.maior.de, 0)} → ${n(mud.maior.para, 0)})` : "Primeira versão do horizonte"}</h1>
      <p class="lead">Toda vez que o research salva, nasce uma versão; as anteriores não mudam. Escolha duas para comparar (por padrão, a vigente contra a anterior). ${esc(V.nota)}</p>${metaR(V)}</section>
    <div class="tiles" id="r-vtiles"></div>
    <section class="secao">${sec("1", "Duas versões lado a lado")}
      <div class="barra-f">${filtro("A (de)", niv("vera", ops, A.id, "Versão A"))}${filtro("B (para)", niv("verb", ops, B.id, "Versão B"))}${filtro("Submercado", niv("vsub", SUBS.map(s => [s.k, s.nome]), sub, "Submercado"))}</div>
      <div class="rolagem" id="r-dif"></div><p class="leg" id="r-dif-leg"></p></section>
    <div class="lado meio"><section class="secao">${sec("2", "Revisões do esperado, versão a versão")}<div class="graf"><div class="legenda" id="r-evleg"></div><svg id="r-evol" viewBox="0 0 640 260" role="img" aria-label="Revisões do esperado"></svg></div>
        <p class="leg">Cada barra é quanto o esperado mudou de uma versão para a seguinte, no mês e no submercado escolhido (acima de zero: subiu). A vigente em azul.</p></section>
      <section class="secao">${sec("3", "O que mudou de uma para outra")}<div class="bloco"><ol class="versoes-l">${VERS.slice().reverse().map(v => `<li class="${v === V ? "on" : ""} k" ${Hub.k(() => detVer(v))}><span class="q1"><span>${dataHoraBr(v.data)}</span><span>${esc(v.autor)}</span>${v === V ? '<span class="selo">vigente</span>' : ""}${v.origem === "navegador" ? '<span class="selo">navegador</span>' : ""}</span><span class="txt">${esc(v.nota)}</span><span class="fraco" style="font-size:0.82rem">${esc(mudancas(antDe(v), v).txt)}</span></li>`).join("")}</ol></div></section></div>
    <p class="aviso-pe">${FICT} ${SERVIDOR}</p>`;
  const pinta = () => {
    const rotA = dataBr(A.data).slice(0, 5), rotB = dataBr(B.data).slice(0, 5), EB = espDe(B), x0 = vDe(EB, "SE", 0), dx = delta(EB, A, "SE", 0);
    const dif = []; SUBS.forEach(s => MESES.forEach((m, i) => { const d = delta(EB, A, s.k, i); if (d) dif.push({ s: s.k, i, d }); }));
    const maior = dif.reduce((a, x) => !a || Math.abs(x.d) > Math.abs(a.d) ? x : a, null);
    area.querySelector("#r-vtiles").innerHTML = tile(`Esperado SE/CO ${rot(MESES[0])} em ${rotB}`, `<span class="num">${rs(x0, 0)}</span>`, dx == null ? "sem par em A" : `${seta(dx)} ${sn(dx, 0)} contra ${rotA}`, () => detMes(B, "SE", 0)) +
      tile("Células do esperado que mudaram", `<span class="num">${dif.length}</span> de ${SUBS.length * MESES.length}`, `${dif.filter(x => x.d > 0).length} subiram · ${dif.filter(x => x.d < 0).length} caíram`, null) +
      tile("Maior mudança", `<span class="num">${maior ? `${seta(maior.d)} ${n(Math.abs(maior.d), 0)}` : "nenhuma"}</span>`, maior ? `${SUBN[maior.s]} ${rot(MESES[maior.i])}` : "as duas versões são iguais", maior ? () => detMes(B, maior.s, maior.i) : null) +
      tile("Cenários", `<span class="num">${A.cen.length} → ${B.cen.length}</span>`, `${B.cen.filter(c => !par(c, A)).length} novos · ${A.cen.filter(c => !par(c, B)).length} removidos`, null);
    const linhasB = ordenar(B.cen).map(c => ({ c, a: par(c, A) })), fora = A.cen.filter(c => !par(c, B));
    area.querySelector("#r-dif").innerHTML = `<table class="r-tab"><thead><tr><th>Cenário · ${SUBN[sub]}</th>${MESES.map(m => `<th class="n">${rot(m)}</th>`).join("")}</tr></thead><tbody>${linhasB.map(({ c, a }) => `<tr class="${c.tipo === "esp" ? "r-dest" : ""}"><th><i class="r-sw" style="background:${corDe(c, B)}"></i>${esc(nomeDe(c))}${a ? "" : ' <span class="selo">novo</span>'}</th>${MESES.map((_, i) => { const vb = vDe(c, sub, i), va = vDe(a, sub, i); return `<td class="n k" ${Hub.k(() => detMes(B, sub, i))}><span class="num">${n(vb)}</span>${a && va != null && vb != null ? dl(vb - va) : ""}</td>`; }).join("")}</tr>`).join("")}
      ${fora.map(c => `<tr><th><s>${esc(nomeDe(c))}</s> <span class="selo">removido</span></th>${MESES.map((_, i) => `<td class="n fraco"><s>${n(vDe(c, sub, i))}</s></td>`).join("")}</tr>`).join("")}</tbody></table>`;
    const m = mudancas(A, B);
    area.querySelector("#r-dif-leg").textContent = A === B ? "Mesma versão nos dois lados: escolha outra para ver a diferença." : `Valores de ${rotB}; ▲▼ = ${rotB} − ${rotA} em R$/MWh. Nos quatro submercados: ${m.txt}. Cenários casados pelo identificador, depois pelo nome e, para esperado, superior e inferior, pelo tipo.`;
    // revisões
    const pares = VERS.slice(1).map((v, j) => ({ de: VERS[j], para: v })).slice(-5), svg = area.querySelector("#r-evol"), W = 640, H = 260, mg = { l: 40, r: 8, t: 10, b: 24 };
    svg.replaceChildren();
    const tons = ["var(--r-s4)", "var(--r-s3)", "var(--r-s2)", "var(--r-s1)"], cores = pares.map((p, j) => p.para === V ? "var(--accent)" : tons[j % tons.length]);
    area.querySelector("#r-evleg").innerHTML = pares.map((p, j) => `<span><i style="background:${cores[j]}"></i>${dataBr(p.de.data).slice(0, 5)} → ${dataBr(p.para.data).slice(0, 5)}</span>`).join("");
    const D = pares.map(p => MESES.map((_, i) => delta(espDe(p.para), p.de, sub, i) ?? 0)), e = eixo(Math.min(0, ...D.flat()), Math.max(0, ...D.flat()), 4);
    const y = v => mg.t + (H - mg.t - mg.b) * (1 - (v - e.a) / (e.b - e.a)), gw = (W - mg.l - mg.r) / MESES.length, bw = gw * 0.8 / Math.max(1, pares.length);
    e.t.forEach(t => { S(svg, "line", { x1: mg.l, x2: W - mg.r, y1: y(t), y2: y(t), stroke: t === 0 ? "var(--ink-3)" : "var(--rule)" }); S(svg, "text", { x: mg.l - 6, y: y(t) + 3, "text-anchor": "end" }, n(t)); });
    MESES.forEach((mm, i) => { S(svg, "text", { x: mg.l + (i + 0.5) * gw, y: H - 6, "text-anchor": "middle" }, rot(mm));
      pares.forEach((p, j) => { const v = D[j][i], r = S(svg, "rect", { x: mg.l + i * gw + gw * 0.1 + j * bw, y: Math.min(y(v), y(0)), width: bw - 1, height: Math.max(0.5, Math.abs(y(v) - y(0))), fill: cores[j], rx: 1.5 });
        Hub.dicaEm(r, `<b>${SUBN[sub]} · ${rot(mm)}</b><br>${dataBr(p.de.data).slice(0, 5)} → ${dataBr(p.para.data).slice(0, 5)}: ${seta(v)} ${sn(v, 2)}`); }); });
    Hub.prepara(area);
  };
  pinta();
  ligaNiv(area, { vera: v => { A = verPorId(v); LS.gravar("verA", v); pinta(); }, verb: v => { B = verPorId(v); LS.gravar("verB", v); pinta(); }, vsub: v => { sub = v; pinta(); } });
}
function detVer(v) {
  const ant = antDe(v), E = espDe(v);
  Hub.detalhe(`Versão de ${dataHoraBr(v.data)}`, `<dl><dt>Autor</dt><dd>${esc(v.autor)}</dd><dt>Origem</dt><dd>${v.origem === "navegador" ? "salva neste navegador" : "exemplo fictício"}</dd><dt>Anterior</dt><dd>${ant ? dataBr(ant.data) : "—"}</dd></dl><p>${esc(v.nota)}</p><p class="leg">${esc(mudancas(ant, v).txt)}</p>
    <div class="rolagem"><table><thead><tr><th>Esperado</th>${SUBS.map(s => `<th class="n">${s.nome}</th>`).join("")}</tr></thead><tbody>${MESES.map((m, i) => `<tr><th>${rot(m)}</th>${SUBS.map(s => `<td class="n">${n(vDe(E, s.k, i))}${ant ? dl(delta(E, ant, s.k, i)) : ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
}

/* =====================================================================================================================
   ABA 4 · COMO USAR
   ===================================================================================================================== */
function abaComo(area) {
  area.classList.add("res");
  const caps = [
    ["Em uma tela", `<p>O Research guarda os cenários de PLD que o time de research da mesa monta toda semana: o PLD médio mensal, em R$/MWh, de cada submercado (SE/CO, S, NE e N) nos próximos seis meses (M+1 a M+6, hoje ${rot(MESES[0])} a ${rot(MESES.at(-1))}). Cada publicação é uma <b>versão</b>, com data, autor e uma nota do que mudou; a última é a vigente, que alimenta a Morning Call, a Mesa e os alertas.</p><p>Não calcula bandeira nem roda modelo: guarda e compara o que o research cadastrou. <b>Não existe no app</b>: tudo aqui é exemplo fictício.</p>`],
    ["Morning Call", `<p>A rodada vigente numa tela, para a reunião: ENA (à esquerda) e preço (à direita) numa tabela só, com os meses sempre nas mesmas colunas; o esperado dos quatro submercados e, embaixo, o SE/CO em todos os cenários contra o mercado, que se digita na própria tela. Depois, o leque dos cenários, o armazenamento de partida e de fim do período úmido e a data de cada cenário.</p><p><b>Mercado</b>: curva de exemplo no SE/CO; mar/27 = 3 × 1T27 − jan − fev; abr e mai/27 = 2T27. Na 08/11 a referência era o PLD do deck das Bandeiras; aqui ela fica de fora, porque as Bandeiras usam dados reais e não se misturam com o exemplo.</p>`],
    ["Tipos de cenário", `<ul class="lista"><li><b>Esperado</b>: o cenário central, o mais provável. Deve haver um só.</li><li><b>Superior</b> e <b>Inferior</b>: os limites plausíveis (seco e úmido); formam a faixa do leque. Espera-se inferior ≤ esperado ≤ superior; quando não acontece, a tela avisa, sem impedir.</li><li><b>Sensibilidade</b>: o esperado com uma premissa trocada (ex.: “Seca no SE −10% ENA”, “Carga +3%”); aparecem tracejadas e como S1, S2…</li></ul>`],
    ["Como cadastrar", `<ol class="lista"><li>Na aba Cadastro, escolha o submercado. Um cenário por linha, um mês por coluna.</li><li>Digite em R$/MWh, com vírgula (186,40) ou ponto. Fundo azul-claro: mudou em relação à vigente.</li><li>“+ Sensibilidade” parte dos valores do esperado nos quatro submercados; “+ Cenário vazio” cria uma linha em branco; × remove.</li><li>Tipo e nome ficam na linha; as premissas, abaixo.</li><li>Informe o autor e o que mudou e clique em <b>Salvar como nova versão</b>. Sem nota, a tela escreve uma com a maior revisão do esperado.</li></ol><p>O rascunho fica guardado enquanto se edita. ${SERVIDOR}</p>`],
    ["Colar do Excel e validação", `<p><b>Numa célula</b>: cole linhas de valores; a tabulação anda para a direita e cada linha desce um cenário. Colar no nome com a linha inteira troca o nome e preenche a partir de ${rot(MESES[0])}. <b>Colar do Excel…</b>: várias linhas com o nome na primeira coluna; nome novo vira sensibilidade.</p><ul class="lista"><li><b>Erro</b> (borda vermelha): texto que não é número; é o único que impede salvar.</li><li><b>Aviso</b> (tracejado): fora do piso e do teto regulatórios de 2026 (${rs(PISO)} e ${rs(TETO)}), fora da ordem inferior ≤ esperado ≤ superior, nomes vazios ou repetidos.</li><li><b>Vazia</b>: o cenário fica sem valor naquele mês.</li></ul>`],
    ["Versões", `<p>Toda vez que se salva, nasce uma versão nova. A aba Versões compara duas (A e B) no submercado escolhido: cada célula mostra o valor de B e a diferença (▲ subiu, ▼ caiu, = igual). As revisões do esperado, versão a versão, mostram se as semanas seguidas revisam para o mesmo lado.</p>`],
    ["Neste laboratório", `<ul class="lista"><li>As ${EXEMPLO.length} versões de exemplo (${dataBr(EXEMPLO[0].data)} a ${dataBr(EXEMPLO.at(-1).data)}) são fictícias, geradas com semente fixa como na 08/11.</li><li>ENA, armazenamento (histórico 2001–2025 e partida) e mercado também são de exemplo.</li><li>Cadastro e versões salvas ficam no navegador (<code>quantia-13.res.*</code>); “Apagar versões salvas” volta ao exemplo.</li><li>A confirmar com o research: granularidade (PLD médio mensal por submercado), horizonte (M+1 a M+6), quem cadastra e a frequência das versões.</li></ul>`],
  ];
  area.innerHTML = `<section class="cab"><p class="rotulo">Research LP · como usar</p><h1>Cenários de PLD do research: cadastro, Morning Call e versões, num exemplo com dados fictícios</h1>
      <p class="lead">Esta função não existe no app original; mostra como os cenários do research entrariam no hub.</p>${metaR(VIG())}</section>
    <div class="doc"><nav aria-label="Capítulos"><span class="rotulo">Capítulos</span>${caps.map((c, i) => `<a href="#res/como" data-ircap="${i + 1}">${i + 1} · ${c[0]}</a>`).join("")}</nav>
      <article>${caps.map((c, i) => `<section class="cap" id="r-cap-${i + 1}"><span class="n">${i + 1}</span><div><h2>${c[0]}</h2>${c[1]}</div></section>`).join("")}<div class="fim"></div></article></div>`;
  area.querySelectorAll("[data-ircap]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); document.getElementById("r-cap-" + a.dataset.ircap).scrollIntoView({ behavior: "smooth", block: "start" }); }));
}

/* =====================================================================================================================
   MESA, ALERTAS E REGISTRO
   ===================================================================================================================== */
function blocoMesa(el) {
  const V = VIG(), ant = antDe(V), E = espDe(V), Su = doTipo(V, "sup"), In = doTipo(V, "inf"), e0 = vDe(E, "SE", 0), d0 = delta(E, ant, "SE", 0);
  const W = 360, H = 124, x = i => 18 + i * (W - 36) / 5, all = [...MESES.map((_, i) => vDe(Su, "SE", i)), ...MESES.map((_, i) => vDe(In, "SE", i)), ...MESES.map((_, i) => mercV(i))], lo = Math.min(...all) - 10, hi = Math.max(...all) + 10, y = v => H - 18 - (H - 26) * (v - lo) / (hi - lo);
  const pts = f => MESES.map((_, i) => `${x(i).toFixed(1)},${y(f(i)).toFixed(1)}`).join(" ");
  let s = `<polygon points="${pts(i => vDe(Su, "SE", i))} ${MESES.map((_, i) => `${x(5 - i).toFixed(1)},${y(vDe(In, "SE", 5 - i)).toFixed(1)}`).join(" ")}" fill="var(--faixa)"/>`;
  s += `<polyline points="${pts(mercV)}" fill="none" stroke="var(--ink-2)" stroke-width="2" stroke-dasharray="5 3"/><polyline points="${pts(i => vDe(E, "SE", i))}" fill="none" stroke="var(--accent)" stroke-width="2"/>`;
  [0, 3].forEach(i => { s += `<text x="${x(i)}" y="${y(vDe(E, "SE", i)) + 15}" text-anchor="middle" class="forte halo">${n(vDe(E, "SE", i))}</text><text x="${x(i)}" y="${y(mercV(i)) - 6}" text-anchor="middle" class="halo">${nMerc(mercV(i))}</text>`; });
  MESES.forEach((mm, i) => { s += `<text x="${x(i)}" y="${H - 2}" text-anchor="middle">${rot(mm)}</text>`; });
  el.innerHTML = `<p class="resp">Esperado SE ${rot(MESES[0])} <span class="num">${rs(e0, 0)}</span></p>
    <p class="det">${ant && d0 != null ? `${seta(d0)} ${sn(d0, 0)} contra ${dataBr(ant.data).slice(0, 5)} · ` : ""}faixa ${n(vDe(In, "SE", 0))}–${n(vDe(Su, "SE", 0))} · mercado ${nMerc(mercV(0))} ${FSELO}</p>
    <div class="mini"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Esperado e mercado no SE (exemplo fictício)">${s}</svg>
      <div class="legenda"><span><i class="l" style="border-color:var(--accent)"></i>esperado</span><span><i style="background:var(--faixa)"></i>inferior–superior</span><span><i class="t" style="border-color:var(--ink-2)"></i>mercado</span></div></div>`;
  Hub.prepara(el);
}
function alertasRes() {
  const V = VIG(), ant = antDe(V), L = [], quando = dataHoraBr(V.data), m = mudancas(ant, V).maior;
  L.push({ nivel: "info", quando, texto: `[fictício] Versão LP de ${dataBr(V.data)} vigente (${V.autor}): ${V.cen.length} cenários · ${mudancas(ant, V).txt}.`, aba: "versoes" });
  const E = doTipo(V, "esp"), Su = doTipo(V, "sup"), In = doTipo(V, "inf"), inc = [];
  SUBS.forEach(s => MESES.forEach((mm, i) => { const e = vDe(E, s.k, i), su = vDe(Su, s.k, i), inf = vDe(In, s.k, i);
    if (inf != null && e != null && inf > e + 0.005) inc.push(`Inferior acima do Esperado em ${s.nome} ${rot(mm)}`); if (su != null && e != null && e > su + 0.005) inc.push(`Esperado acima do Superior em ${s.nome} ${rot(mm)}`); }));
  if (inc.length) L.push({ nivel: "alto", quando, texto: `[fictício] ${inc[0]}${inc.length > 1 ? ` e mais ${inc.length - 1}` : ""}: confira com o research.`, aba: "cadastro" });
  if (ant && m && Math.abs(m.d) >= 3) L.push({ nivel: "info", quando, texto: `[fictício] Maior revisão do esperado: ${SUBN[m.sub]} ${rot(MESES[m.i])} ${sn(m.d, 0)} (R$ ${n(m.de, 0)} → ${n(m.para, 0)}).`, aba: "versoes" });
  return L;
}
Hub.registrar({
  id: "res", nome: "Research", longo: "Research LP · cenários de PLD (exemplo, dados fictícios)",
  pergunta: "O que o research espera para o PLD? (exemplo fictício)",
  abas: [
    { id: "morning", nome: "Morning Call", montar: abaMorning },
    { id: "cadastro", nome: "Cadastro", montar: abaCadastro },
    { id: "versoes", nome: "Versões", montar: abaVersoes },
    { id: "como", nome: "Como usar", montar: abaComo },
  ],
  bloco: blocoMesa, alertas: alertasRes, metodologia: "como",
});
})(this);
