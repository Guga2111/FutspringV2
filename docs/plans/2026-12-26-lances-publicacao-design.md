# Publicação do Lances (#312)

O coordenador confirmou o escopo e os desenhos aprovados para implementação em um PR para `feat/lances-mvp`. A configuração segue as duas chaves independentes da cena `/componentes/publicacao`, com publicação automática e avisos inicialmente ligados. Os controles de fotos pertencem a outra tarefa.

## Publicação e acesso

A V32 adiciona a configuração na pelada, a data de publicação na edição e a referência à edição no aviso. O estado da edição deriva do snapshot e da data de publicação. Uma edição com snapshot e sem data é um rascunho. A publicação automática acontece na mesma transação do rollover que apura o snapshot. O processo continua independente do avanço do calendário. Uma edição já apurada antes da atualização é publicada pelo próximo rollover elegível. Reativar a automação torna rascunhos existentes elegíveis para o próximo rollover.

A prévia e a publicação manual exigem administrador da pelada. O comando manual devolve 409 enquanto o snapshot não estiver disponível. A publicação é irreversível e uma repetição devolve a data da primeira publicação. O bloqueio da pelada serializa a mudança de configuração, o rollover e a publicação manual. A publicação usa o snapshot armazenado e mantém as regras de renovação.

## Contratos e interface

- `GET/PUT /api/v1/peladas/{id}/lances/settings` consulta ou grava as duas chaves. As duas operações são exclusivas de admins.
- `GET /api/v1/peladas/{id}/lances` lista as edições publicadas com paginação e inclui rascunhos para admins.
- `GET /api/v1/peladas/{id}/seasons/{seasonId}/summary` retorna o snapshot com as datas e a publicação. Para um membro comum o rascunho se comporta como uma edição indisponível (204), inclusive ao abrir um link direto.
- `POST /api/v1/peladas/{id}/seasons/{seasonId}/publish` publica a edição. As duas escritas de admin respeitam o modo somente leitura.
- `/pelada/:id/lances` e `/pelada/:id/lances/:seasonId` abrem a lista de edições e a página de resultado ou prévia. As configurações ficam na seção Lances das configurações da pelada. O aviso aponta diretamente para a edição.

## Avisos e validação

O evento de publicação grava um aviso de caixa de entrada por membro ativo (inclusive o admin que publicou), na transação da publicação. O fluxo existente o envia por STOMP após o commit e guarda o estado de leitura por destinatário. A data de publicação impede reenvio, inclusive após expiração da caixa de entrada. Um índice único no banco reforça o vínculo edição/destinatário. O aviso é interno ao app.

Verificar com PostgreSQL 17 os quatro cruzamentos de configuração, concorrência, reprocessamento, rascunho no link direto, escopo da pelada, leitura por destinatário e a sessão que termina depois da virada. Rodar Maven, lint, build, Vitest, links, regressão visual e `/validar-ui` em 375 e 1280 px no escuro. Revisar com differential-review e registrar em [evidências](2026-12-24-lances-mvp-evidence.md).
