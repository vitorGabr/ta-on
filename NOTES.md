# Tá On?

Painel em pt-BR para as seis regiões de VALORANT, com detalhe em `/regiao/[id]` e dados normalizados em `GET /api/status`. A direção de arte está em `DESIGN.md`.

## Revisão de 12/12/2026

- **Horários de volta.** O painel preserva o texto da Riot. Só destaca o horário literal quando a última atualização pública tem data confiável e a mensagem inteira expressa um retorno ou uma janela de indisponibilidade em um dos formatos reconhecidos em português ou inglês. Uma autoria explícita de terceiros impede o destaque. Não se calcula o retorno pela duração, pelo início, pela data do aviso ou por `archive_at`.
- **Limites do destaque.** Mensagens ambíguas ou fora dos formatos reconhecidos podem conter horários sem destaque. Nesses casos o painel diz “Nenhum horário de volta identificado no último comunicado”. Uma atualização sem tradução continua na cronologia com `message: null`. Datas empatadas ou ausentes não promovem um aviso anterior. O histórico e os dados desatualizados ficam sem destaque.
- **Qualidade dos dados.** “Operando” exige duas listas válidas sem ocorrências ativas. Listas ausentes ou inválidas geram `dados_parciais` quando há itens aproveitáveis e `sem_dados` nos demais casos. Uma manutenção com fase desconhecida recebe o estado genérico `manutencao`. Um incidente de gravidade desconhecida mantém `severity: null` e ignora `maintenance_status`.
- **Consultas.** O servidor consulta as regiões em paralelo, com limite de 5 segundos. Cada processo compartilha as consultas simultâneas e guarda respostas completas por até 60 segundos por região. Falhas e respostas parciais têm `fetchedAt: null` e podem ser consultadas de novo imediatamente. A API usa `Cache-Control: no-store` para evitar uma segunda camada de cache.
- **Painel.** A página visível consulta a API a cada minuto. O botão distingue uma resposta em cache de uma consulta renovada. Uma falha conserva o último registro disponível da região, com a data original e um aviso. Uma resposta mais antiga de outra instância não substitui um registro recente.
- **Acessibilidade.** A conexão aparece por escrito também no celular. O botão mantém o foco durante a consulta. A região de anúncios informa mudanças de estado e o resultado de ações manuais. O carregamento mantém o landmark `main`, os comunicados têm títulos navegáveis, as ilustrações repetidas são decorativas e o controle de expansão usa um identificador gerado por `useId`.

## Validação local

`npm run lint`, `npm test` (76 testes) e `npm run build` passaram. A suíte cobre os exemplos da revisão, falhas de rede, expiração e recuperação do cache, dados malformados, foco e anúncios no DOM. A conferência no Chrome local incluiu a página inicial entre 320 e 1440 px, a página da Europa, navegação por teclado e falha simultânea das seis regiões. A validação de anúncios foi feita pelo DOM, sem um leitor de tela real.

Os horários de publicação usam São Paulo na renderização inicial e o fuso do navegador depois. O histórico inclui os itens encerrados ou arquivados que a fonte ainda fornece. `SITE_URL` define a origem dos links canônicos e de compartilhamento. Na ausência dessa variável, o build usa o domínio do projeto na Vercel ou localhost em ambiente local.
