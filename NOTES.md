# Tá On?

Painel em pt-BR para as seis regiões de VALORANT, com arte SVG original, detalhe em `/regiao/[id]` e dados normalizados em `GET /api/status`.

O servidor consulta cada região em paralelo, com limite de 5 segundos e cache de 60 segundos por região. A página consulta a API a cada minuto enquanto estiver visível. Os horários usam São Paulo na renderização inicial e o fuso do navegador depois.

O histórico inclui apenas itens encerrados ou arquivados ainda presentes na fonte. A previsão destaca o texto do último comunicado datado quando reconhece um horário explícito de retorno. Nenhum prazo é calculado.

Sem domínio informado, os metadados usam localhost. A variável `SITE_URL` define a origem absoluta para os links canônicos e de compartilhamento no build.

Validação com `npm run lint`, `npm test` e `npm run build`. A direção visual está em `DESIGN.md`.
