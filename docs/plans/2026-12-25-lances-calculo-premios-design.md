# Apuração de prêmios da sessão e da temporada (#310)

Aprovado para execução no escopo do Oriens #310 sobre a integração de #307 a #309.

A apuração usa os resultados registrados e uma regra de pontuação por categoria. Artilheiro, Garçom e Playmaker usam gols, assistências e a soma dos dois, respectivamente. A prévia da finalização considera somente jogadores dos times e mostra todos os líderes com pontuação positiva. As escolhas do grupo para Puskás e Bola Murcha continuam gravadas na sessão. A finalização preserva os registros históricos de Artilheiro e Garçom e os substitui ao reapurar. Playmaker é derivado dos resultados armazenados, inclusive para sessões anteriores.

Prêmios usa consultas agrupadas das sessões finalizadas. Além dos gols e das assistências, apura vitórias em partidas, títulos da sessão e presença. O percentual usa o total de sessões finalizadas no escopo, como o ranking de presença, e não é calculado sem denominador. O histórico geral inclui amistosos. O recorte por temporada usa o vínculo gravado, inclusive na pré-temporada. A mesma apuração alimenta os destaques reutilizáveis pela retrospectiva. A publicação do Lances pertence a uma tarefa posterior.

A tela mantém o seletor e os cartões existentes. Os colíderes aparecem juntos e cada categoria exibe a unidade do seu critério. O cabeçalho preserva a contagem de premiações de sessão gravadas. Na finalização, o bloco da referência usa o acento da marca e informa os destaques habilitados da sessão. A configuração da pelada controla a exibição sem apagar resultados ou escolhas passadas.

Não é necessária migration. Validar os oito critérios, empates, escolha manual, sessão sem dados, reapuração, escopo por temporada e autorização. Rodar o backend com PostgreSQL 17, os checks do cliente, a regressão visual e a validação escura a 375 e 1280 px.
