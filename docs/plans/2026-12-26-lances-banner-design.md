# Banner do Lances na home (#315)

A proposta B aprovada mantém o título e a ação sobre o fundo do card e a capa no recorte diagonal à direita. A home identifica a pelada e o ano, reutiliza o título e o enquadramento salvos e oferece o histórico de edições. A alternativa usa o nome da temporada e o fundo neutro com ícone de imagem. O aviso de renovação mantém sua posição e seus controles próprios.

Cada pelada exibe a edição pronta mais recente disponível para a pessoa, pela data de início da temporada. Admins podem abrir a prévia e membros podem reviver edições publicadas. Quando uma edição mais nova ainda é rascunho, membros continuam vendo a última publicada. A home omite o banner quando não há edição visível.

O resumo de `GET /peladas/my` inclui os metadados da edição com uma consulta em lote que verifica associação e publicação. O banner, a lista de edições e o aviso de publicação abrem a mesma rota com o ID exato da temporada. A capa segue a autorização do endpoint privado de arquivos. A integração reaproveita o esquema existente.

A validação cobre a home em tema escuro a 375 e 1280 px, o aviso de renovação ao lado de uma retrospectiva, múltiplas peladas, a ausência de edição e os três caminhos até uma edição. As consultas e a restrição por associação e papel são verificadas nos testes do servidor.
