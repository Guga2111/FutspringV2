# Primeira temporada na criação da pelada

A tarefa #305 segue o protótipo `/componentes/primeira` e a posição de Temporadas nas configurações B. O campo fica junto aos dados principais da criação. O calendário abre com 31 de dezembro selecionado, permite escolher a partir de hoje e mostra o início local e a duração em dias corridos. Nas configurações, o período fica entre Sessões e Zona de perigo. O admin pode editar a data final.

O servidor calcula a data inicial no fuso IANA da pelada a partir do relógio da aplicação. O início e a última data no formulário são inclusivos, então a criação em 31 de dezembro pode produzir uma temporada de um dia. O banco mantém o intervalo semiaberto da V26. Clientes anteriores que omitem o fim recebem 31 de dezembro. A atualização usa o ano da data inicial gravada e mantém o início, inclusive após mudança de fuso.

A pelada, seus vínculos iniciais e a primeira temporada são gravados na mesma transação. A V27 identifica a temporada de criação e garante que há no máximo uma por pelada. Peladas existentes exibem o estado sem primeira temporada configurada. As temporadas históricas da V26 preservam seus períodos. O serviço restringe a edição ao admin da própria pelada e exige uma assinatura gravável.
