# Variante 09 · Mesa com modo leitura

A 08 (o app como terminal de uma tela) com uma chave **Leitura | Mesa** no topo (tecla `M`), lembrada por pessoa.
Motivo: quem não é da mesa achou o terminal puro menos amigável que as páginas antigas, em especial para ler
metodologia e fundamentos; a mesa quer manter o terminal, que junta tudo e usa a tela inteira.

**Mesa** é a 08 sem mudança. **Leitura** (o padrão para quem chega) muda só a camada de leitura, com os mesmos dados,
tabelas e gráficos, e as telas de dados continuam na largura toda:
- **frase-resposta** no topo da tela, gerada dos dados (piloto: MESA, BAND 1 Monitor, RES 1 Morning Call);
- **títulos em frase** nos painéis (piloto: BAND-1 a 4, RES-12 a 15), sem o código do painel;
- **nomes no lugar de códigos** nas barras de funções e de telas; sem fita, sem comando e sem a lista de atalhos;
- texto em **IBM Plex Sans** (números continuam em mono, alinhados) e corpo maior;
- **metodologia como documento**: capítulos numerados e separados, coluna de leitura e índice que acompanha a rolagem;
- **guia de primeira visita** em três passos, que some quando a pessoa clica em "Entendi".

API nova (mesa.js): `Mesa.painel({ …, leitura: "título em frase" })`, `telas: [{ …, frase: () => "html" }]`,
`html[data-modo]` e `html[data-tela]`.

Próximos passos, se a direção for aprovada: frases e títulos nas demais telas; fundamentos e metodologia da HYD, NEN
e RISK (telas próprias, ainda no formato da 08) como documento; teste com quem deu o retorno.
