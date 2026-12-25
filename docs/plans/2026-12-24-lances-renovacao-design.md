# Fechamento e renovação de temporadas

A tarefa #306 usa o aviso de `/componentes/aviso` na home. No último dia da temporada, no fuso da pelada, os admins já podem confirmar o período sugerido ou alterar as duas datas. A antecipação dá uma janela de decisão também para temporadas que terminam em 31 de dezembro. Após salvar, o aviso fica como “Período confirmado”, com edição disponível até o início do novo período.

A rotina fecha a temporada a partir da meia-noite local seguinte ao último dia. O marcador de fechamento é gravado uma vez, preservando a inclusão de todo o último dia no intervalo. A proposta é calculada a partir do período vigente ou recém-encerrado. Quando chega 1º de janeiro seguinte sem decisão, a rotina grava o período padrão. O último dia conserva o mês e o dia do período anterior, com 28 de fevereiro como alternativa em ano não bissexto. A rotina recupera viradas ocorridas durante uma interrupção e continua independente de publicação e assinatura.

O mesmo bloqueio da pelada serializa o fechamento, a edição da primeira temporada e as decisões dos admins. O servidor confere o ID e a revisão da temporada apresentados na home antes de gravar. O início precisa ser posterior ao fim anterior e não pode estar no passado. A primeira temporada fica sem edição depois do fechamento, da passagem do limite local ou da confirmação da sucessora. O banco mantém a garantia existente contra sobreposição.

A V28 adiciona metadados de fechamento e de confirmação. O fechamento não altera resultados, totais ou vínculos de sessões. A atribuição de novos jogos segue na #307.
