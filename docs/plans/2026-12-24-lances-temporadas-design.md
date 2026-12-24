# Temporadas por pelada e migração do histórico

A tarefa #304 cria a base de temporadas no PostgreSQL. O coordenador aprovou este desenho para um único PR com destino a `feat/lances-mvp`.

## Períodos e atribuição

Cada temporada pertence a uma pelada e tem início inclusivo e fim exclusivo. A base aceita períodos configuráveis, adjacentes e separados por lacunas. O PostgreSQL rejeita períodos vazios, invertidos ou sobrepostos na mesma pelada. A sessão tem um vínculo opcional, com chave estrangeira composta que exige a mesma pelada. A nulabilidade permite lacunas, e o vínculo pode apontar explicitamente para a próxima temporada em fluxos de pré-temporada.

A V26 cria uma temporada de ano civil para cada ano com sessão já existente em cada pelada. `dailies.daily_date` guarda a data civil local usada no agendamento. A migração extrai seu ano sem reconverter a data pelo fuso atual da pelada. IDs, resultados e totais gerais são preservados. Depois do backfill, novas sessões entram no histórico geral e ficam temporariamente sem temporada, inclusive quando gravadas pelo binário anterior. A atribuição de novas sessões, os comandos de gestão, as consultas por temporada e a interface ficam nas tarefas seguintes.

## Duplicatas

A chave de uma sessão usa pelada, data e horário local. `HH:mm` equivale a `HH:mm:00`, e outros segundos continuam distintos. A criação manual aceita os dois formatos, o agendador usa a data local e o horário da configuração da pelada, e o seed usa os mesmos campos. Não existe comando de reagendamento. Edições de status, resultados, imagem e configuração da pelada preservam a chave da sessão.

Um índice único simples impediria a migração de grupos duplicados já existentes. Uma tabela de reservas manteria estado adicional por horário. A validação apenas em Java exigiria coordenar todos os escritores e suas transações. A migração usa uma restrição de exclusão do PostgreSQL com `btree_gist`, também usado para os períodos. Cada sessão de um grupo duplicado preexistente ocupa um intervalo unitário distinto no índice. Uma sessão nova ou movida ocupa o intervalo inteiro para aquele horário. Assim, a chave fica reservada até a última sessão antiga sair daquele horário. Um gatilho mantém a exceção legada vinculada à chave original. A criação manual e o agendador usam a trava de linha existente da pelada para serializar as gravações e conferir a autorização ou configuração vigente.

## Contratos e validação

A tarefa não acrescenta rotas, DTOs ou telas. A criação continua condicionada à permissão de admin e à assinatura gravável, com resposta 409 para horário ocupado. As leituras continuam sujeitas à relação de membro. A tabela de temporadas usa segurança por linha e não tem políticas para papéis de cliente. A migração, as restrições e o modelo relacional são documentados em [Database schema and migrations](../../core/docs/migrations.md) e [Domain model](../../core/docs/domain-model.md).

Os testes em PostgreSQL 17 cobrem banco vazio, histórico anterior com resultados, viradas de ano em fusos opostos, intervalos e lacunas, vínculos entre peladas, preservação de duplicatas existentes, horários equivalentes e gravações concorrentes. Os testes HTTP verificam a criação, os conflitos e o isolamento entre peladas. O [registro de evidências](2026-12-24-lances-mvp-evidence.md) acompanha a entrega.
