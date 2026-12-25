# Filtro de temporada no ranking e nos prêmios (#308)

As áreas Ranking e Prêmios compartilham a seleção dentro da pelada. O seletor abre na temporada vigente no fuso da pelada. Em um intervalo, mantém a última edição iniciada e exibe as datas oficiais e o aviso de intervalo. Antes da primeira edição, apresenta o período programado. O seletor também permite visitar edições anteriores e o histórico geral.

A implementação estende os endpoints de ranking, prêmios, presença, comparação e histórico individual com um parâmetro opcional `seasonId`. A ausência preserva o contrato anterior, inclusive a janela de seis meses da presença. O valor 0 seleciona o histórico geral. O endpoint de consulta das temporadas retorna os períodos por pelada em páginas e informa a edição padrão. A API verifica a associação do usuário à pelada antes de resolver o período e confere o pertencimento de cada temporada e jogador solicitados.

Foram consideradas consultas por datas e por vínculo persistido. O vínculo da #307 foi escolhido porque já resolve a pré-temporada na edição correta, inclusive fora das datas oficiais. As consultas agrupam as sessões finalizadas pelo vínculo `season_id`. O histórico geral inclui amistosos e sessões ainda sem vínculo. A presença usa as mesmas sessões como denominador. O ranking geral reaproveita o agregado já mantido pelo fluxo de finalização.

Um único PR para `feat/lances-mvp` atualiza a API, os tipos e os guias do frontend e backend. Os testes cobrem vazio, troca de ano, intervalo, isolamento e consultas agrupadas. A revisão visual usa o tema escuro a 375 e 1280 px. A entrega utiliza o esquema existente e as evidências ficam no [registro do MVP](2026-12-24-lances-mvp-evidence.md).
