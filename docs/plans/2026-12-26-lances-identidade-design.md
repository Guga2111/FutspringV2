# Identidade das edições do Lances (#313)

O coordenador aprovou o escopo e as referências de histórico em 375 e 1280 px. A lista mantém a miniatura, o título, o período e a ação da referência. Admins também podem personalizar cada edição pronta, publicada ou em rascunho. A abertura da edição usa a mesma identidade. Banner e compartilhamento consomem o contrato em suas próprias tarefas.

## Persistência e contrato

A V33 adiciona título opcional, arquivo de capa e enquadramento à temporada. Um título vazio volta ao rótulo pelo ano ou pelos anos do período. O enquadramento usa posição horizontal e vertical em percentuais de 0 a 100 e zoom de 100 a 300. O histórico, a publicação e o resumo devolvem título e capa com esses parâmetros.

A edição é salva num único PUT multipart em `/api/v1/peladas/{id}/seasons/{seasonId}/appearance`. Os campos indicam manter, remover, copiar a foto de uma sessão da mesma pelada, ou enviar um arquivo. A foto da galeria vira uma cópia independente. JPG, PNG e WebP enviados seguem o decodificador existente, com limite de 5 MB. O navegador mantém a prévia local até salvar. O download passa pelo endpoint de imagens privadas, com acesso de membro à capa publicada e de admin à do rascunho. A transação serializa a edição com a publicação, remove a nova cópia no rollback e descarta a anterior após commit.

## Verificação

Cobrir cancelamento, recarregamento, ausência de capa, validação de formato, tamanho e título, edição independente, fotos de outra pelada, permissões de download e substituição. Rodar a suíte Maven com PostgreSQL 17, lint, build, Vitest, links, regressão visual e validar-ui em 375 e 1280 px no tema escuro. Registrar os resultados nas [evidências do MVP](2026-12-24-lances-mvp-evidence.md) e revisar o diff antes de abrir o PR para a integração.
