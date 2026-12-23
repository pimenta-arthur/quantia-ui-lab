# quantia-ui-lab
Laboratório de front-end isolado do Quantia Energia App. Responder sempre em português do Brasil.
- Só estático (HTML/CSS/JS, sem build nem dependências); dados sempre fictícios.
- Nunca escrever em outros repositórios. Ler também não, com duas exceções autorizadas pelo Arthur:
  **só leitura** do front-end de `~/projects/quant-energia-app` (15/11/26), para recriar as páginas aqui com dados
  fictícios; e **escrita** no padrão Mesa (18/11/26), que nasceu daqui, só para levar a ele o que for aprovado
  (regras do CLAUDE.md de lá). O padrão está na pasta `quantia-padrao-mesa/` (submódulo git com o repositório
  público): editar lá dentro, commitar e enviar no próprio submódulo e depois atualizar o ponteiro aqui.
  Terceira exceção (01/12/26): **leitura dos dados reais** do quant-energia-app (os JSON que o front-end lê), só
  para a variante `variantes/13-classica-hub-app/`. Em 05/12/26 o Arthur decidiu publicar a 13 inteira, com os
  dados reais, neste repositório público (escolha dele, depois do aviso). Fora da 13, dados sempre fictícios.
  Quarta exceção (17/12/26): **escrita** no `~/projects/quantia-energia-hub` (repositório público próprio), para onde
  a variante 14 foi levada como produto. A 14 fica congelada aqui (marcação `v14-widget-completa`); o hub evolui lá,
  com as regras do CLAUDE.md de lá. Referência de funcionalidades é sempre o quant-energia-app (porta 8000).
  Quinta exceção (22/12/26): **só leitura** do `~/projects/chuva-afluencia-analytics` (página `web/chuva/` e os dados que
  ela lê), para trazer a página da chuva ao hub. Nada é escrito lá.
  `padrao/` é cópia congelada, não editar: variações vão em `variantes/<NN-nome>/tema.css`.
- Seguir `padrao/GUIA.md` (tokens como variáveis em `:root`, com tema escuro; português com acentuação; números pt-BR).
- Nova variante: copiar `variantes/_modelo` e registrar em `index.html`.
- O formato Mesa (variante 08) virou o padrão `quantia-padrao-mesa` (repositório próprio). Aqui ficam os experimentos;
  o que for aprovado para todos os projetos é levado ao padrão (GUIA, catálogo, núcleo e demo juntos).
