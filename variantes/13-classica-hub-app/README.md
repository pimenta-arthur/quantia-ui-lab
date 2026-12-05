# 13 · Clássica hub (app)

> Contém **dados reais** do quant-energia-app (data/serving, cópia de 01/12/26). Publicado no repositório público por decisão do Arthur em 05/12/26.

> **Contém DADOS REAIS** (`dados/` é cópia do que o app `quant-energia-app` serve em `/dados/<função>/`).

O visual e a navegação da 12 (Clássica hub) com o **conteúdo e as contas reais** do app, recontados para o hub.
Abrir em `http://127.0.0.1:8787/variantes/13-classica-hub-app/index.html` (precisa do servidor: os dados vêm por `fetch`).

## Arquivos
| Arquivo | Papel |
|---|---|
| `index.html` | casca: topo (0 Mesa, 1–6 funções), linha de abas, área, inspetor; carrega `casca.js`, as contas do app e as funções |
| `casca.css` | visual da 12 (tokens em `:root`, tema escuro) + acréscimos da 13 |
| `casca.js` | roteamento `#<func>/<aba>`, teclas, inspetor (Alertas/Detalhe), ajuda `?`, comando `/`, tema, Mesa, API `Hub` |
| `funcoes/<id>.js` (+ `.css`) | uma função do hub; hoje só `nen` (Pricing) |
| `app/<função>/*.js` | contas copiadas do app, **sem alteração** |
| `dados/<função>/` | JSON/JS reais do app |
| `INVENTARIO.md` | inventário do app função por função |

## API da casca (`window.Hub`)
```js
Hub.registrar({
  id: "band" | "risk" | "nen" | "hyd" | "mkt" | "res",   // posição e tecla fixas (1–6)
  nome, longo, pergunta, chip,                           // opcionais
  abas: [{ id, nome, montar(area, ctx) }],                // até 4; montar pode ser async (erro aparece na aba)
  bloco(el, ctx),                                         // corpo do bloco da Mesa
  alertas(),                                              // → [{ nivel: "alto"|"info", texto, quando?, aba? }]
  metodologia: "metodologia",                             // aba da tecla M
  comando(args, ctx),                                     // "/nen 2027" → comando(["2027"])
});
// ctx = { id, aba, area, remontar() }
Hub.detalhe(titulo, html | fn(el) | { l: [[rótulo, valor]], n })   // abre o inspetor em Detalhe
Hub.k(fn | { t, l, n })            // → 'data-k="…"' para tornar um elemento clicável (td.k navega com setas/Enter)
Hub.carregar("pricing_descolamento/meta.json")   // fetch de ./dados/… com cache; erro claro se faltar o arquivo
Hub.carregarScript("forecast_bandeiras/produto_dados.js")
Hub.dicaEm(el, html | fn)          // dica em HTML (data-dica="texto" também funciona)
Hub.alertas(), Hub.atualizarBloco(id), Hub.ir(hash), Hub.rota(), Hub.prepara(raiz)
Hub.u                              // esc, n, dn, sn, rs, pct, rot, rotLongo, dataBr, MES, parseNum, eixo, S, ls, copiar…
```
Nova função: criar `funcoes/<id>.js` e incluir `<script src>` em `index.html` depois das contas. Sem registro, a função
aparece na barra e na Mesa "em construção".

## Pricing (`funcoes/nen.js`)
Abas: **Descolamento · Compra e venda · Realizado e fundamentos · Metodologia**. Contas: `ContaDescolamento`
(`descolamento_conta.js`) e `CVC` (`compra_venda_conta.js`) do app; as funções de página do app (`cotarProduto`,
`calcComp`, `linhaProduto`, `painelBacktest`…) estão portadas em `criarCalc` com o submercado como parâmetro, e
`criarCalc` roda em node para conferência. A curva do SE é **uma só** para as duas abas (o app guardava duas):
`localStorage` `quantia-13.nen.curva`; a política, `quantia-13.nen.politica`. Abre vazia, como o app.
