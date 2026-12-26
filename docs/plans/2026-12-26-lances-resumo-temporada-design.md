# Resumo da temporada do Lances (#311)

O coordenador confirmou o escopo aprovado e a implementação em um PR para `feat/lances-mvp`. As cenas de referência orientam o contrato de dados. A publicação e a interface do Lances pertencem à #312.

## Apuração e preservação

O rollover grava um snapshot por temporada encerrada, na mesma transação que mantém o calendário sob o bloqueio da pelada. Depois de resolver os vínculos pendentes, o job apura as temporadas cujo fim já passou no calendário local e que ainda não têm snapshot, inclusive as encerradas antes da V31. Para essas temporadas antigas, a primeira execução usa os resultados e categorias disponíveis naquele momento. Uma falha reverte o fechamento e libera a tentativa seguinte. A V31 adiciona uma coluna JSONB anulável em `pelada_seasons`. A coluna também permite recuperar uma temporada fechada por uma versão anterior do backend durante a atualização.

A apuração lê sessões finalizadas pelo `season_id`, como o ranking. Usa a data civil já gravada pela pelada, inclusive para a pré-temporada vinculada. Conta partidas com ambos os placares e soma os gols de ambos os times, inclusive gols sem autoria registrada. Conta jogadores com registro de participação e ao menos uma partida jogada uma vez por mês civil. Ambos os recordes usam o mês e ano em `AAAA-MM`, o valor positivo e todos os meses empatados, em ordem cronológica. Sem um valor positivo, o recorde é uma lista vazia. Temporadas sem jogos ainda registram a quantidade de sessões finalizadas.

A apuração de prêmios da #310 determina as categorias habilitadas, contagens e percentuais. O snapshot guarda todos os líderes de cada categoria habilitada e inclui categorias sem vencedores. Guarda os IDs e números, e a consulta resolve os perfis atuais em lote. Vencedores com conta removida mantêm o resultado e aparecem anonimizados. A renovação, alterações tardias de jogos e mudanças de configuração não recalculam snapshots existentes.

## Contrato e verificação

`GET /api/v1/peladas/{id}/seasons/{seasonId}/summary` retorna `PeladaSeasonSummaryDTO` para membros. O serviço consulta a temporada no escopo da pelada. Responde 204 enquanto o snapshot estiver indisponível, 403 para não membros e 404 para temporada de outra pelada. O cliente ganha o tipo, o schema e a chamada à API.

Validar com Maven integral e PostgreSQL 17, lint, build e testes do cliente, verificação de links e revisão diferencial. Cobrir o fechamento na virada civil, a janela do ranking, partidas vazias, empates e deduplicação, reexecução, preservação após renovação, autorização e contagem de queries. Atualizar os guias de API, domínio e cliente e registrar os resultados no documento de evidências do MVP.
