// Verificação das variantes no Chrome headless pelo protocolo de depuração (sem dependências).
// Uso: node ferramentas/verificar.mjs <base> <larguras 1600,390> <dark|light> <dirCapturas|-> <url…>
// Por tela: "over" = rolagem horizontal da página (px), "nan" = NaN/undefined no texto, ERROS = exceções de JS.
// Limite de 25 s por tela. Se o Chrome travar, encerre pelo PID (o pkill -f chrome-cdp também casa com o próprio shell
// que o chama e o derruba): pgrep -f "user-data-dir=.*chrome-cdp" | xargs kill
// Opcional: PRE="<expressão JS>" roda na página antes; CLICAR="<seletor CSS>" clica no primeiro elemento que casar antes de medir e capturar.
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
const [base, largs, tema, capDir, ...urls] = process.argv.slice(2);
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORTA = 9333 + Math.floor(Math.random() * 500);
const dirDados = `${tmpdir()}/chrome-cdp-${PORTA}`;
const proc = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", `--remote-debugging-port=${PORTA}`, `--user-data-dir=${dirDados}`, "about:blank"], { stdio: "ignore" });
const espera = ms => new Promise(r => setTimeout(r, ms));
let wsUrl;
for (let i = 0; i < 60 && !wsUrl; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORTA}/json/list`)).json(); wsUrl = l.find(t => t.type === "page")?.webSocketDebuggerUrl; } catch { } if (!wsUrl) await espera(200); }
const ws = new WebSocket(wsUrl); await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pend = new Map(); let excecoes = [];
ws.addEventListener("message", ev => { const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") excecoes.push(m.params.exceptionDetails.exception?.description?.split("\n")[0] || m.params.exceptionDetails.text);
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/favicon/.test(m.params.entry.url || "")) excecoes.push("log: " + m.params.entry.text); });
const cdp = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await cdp("Runtime.enable"); await cdp("Page.enable"); await cdp("Log.enable");
await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `try { localStorage.setItem("quantia-tema", "${tema}"); } catch (e) {}` });
const CHECAGEM = `(async () => { const d = document, W = d.documentElement.clientWidth;
  const over = d.documentElement.scrollWidth - W;
  const txt = (d.querySelector("main") || d.body).innerText; const nan = (txt.match(/NaN|undefined|\\[object/g) || []).length;
  return { over, nan, tema: d.documentElement.dataset.theme || "-" }; })()`;
if (capDir !== "-") mkdirSync(capDir, { recursive: true });
for (const L of largs.split(",").map(Number)) for (const u of urls) {
  excecoes = [];
  await cdp("Emulation.setDeviceMetricsOverride", { width: L, height: L < 600 ? 844 : 950, deviceScaleFactor: 1, mobile: L < 600 });
  await cdp("Page.navigate", { url: "about:blank" }); await espera(100);
  await cdp("Page.navigate", { url: base + u }); await espera(3500);
  if (process.env.PRE) { const pr = await cdp("Runtime.evaluate", { expression: process.env.PRE, awaitPromise: true, returnByValue: true }); const v = pr.result?.result?.value; if (v != null && v !== "ok") console.log(`   PRE → ${typeof v === "string" ? v : JSON.stringify(v)}`); await espera(1200); }
  if (process.env.CLICAR) { await cdp("Runtime.evaluate", { expression: `(() => { const e = document.querySelector(${JSON.stringify(process.env.CLICAR)}); if (e) { e.scrollIntoView({ block: "center" }); e.click(); } return !!e; })()`, returnByValue: true }); await espera(1200); }
  const r = await Promise.race([cdp("Runtime.evaluate", { expression: CHECAGEM, returnByValue: true, awaitPromise: true }), espera(25000).then(() => ({ travou: true }))]);
  if (r.travou) { console.log(`${L} ${u}: TRAVOU`); proc.kill("SIGKILL"); process.exit(3); }
  await espera(400);
  console.log(`${L} ${u}: ${JSON.stringify(r.result.result?.value ?? r.result)}${excecoes.length ? " ERROS " + excecoes.join(" | ") : ""}`);
  if (capDir !== "-") { const c = await cdp("Page.captureScreenshot", { format: "png" }); writeFileSync(`${capDir}/${L}-${tema}-${u.replace(/[^\w]+/g, "_")}.png`, Buffer.from(c.result.data, "base64")); }
}
ws.close(); proc.kill(); await espera(300); try { rmSync(dirDados, { recursive: true, force: true }); } catch { }
