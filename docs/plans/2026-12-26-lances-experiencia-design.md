# Experiência navegável do Lances (#316)

O coordenador confirmou a direção A e autorizou a implementação a partir de `be95e4eee3baef99168b1cb0b04d803242ebcbe3`. A edição abre em uma tela dedicada, com cinza liso, Volt e Amber, display do app, recorte diagonal no desktop e controles shadcn. O link Voltar leva ao histórico.

A sequência usa o snapshot publicado ou a prévia autorizada. Abertura, sessões e partidas, gols e encerramento sempre aparecem. Os recordes aparecem quando há dados e preservam todos os meses empatados. Cada prêmio com vencedores tem uma cena com os retratos individuais, as pontuações e o enquadramento salvo, com o selo em espaço próprio. O Playmaker guarda gols e assistências dos vencedores na mesma apuração do total. Snapshots existentes conservam a pontuação e apresentam a composição quando registrada. O JSON existente aceita o campo adicional sem migração.

O leitor tem avanço contínuo após Dar o play, seleção direta, setas, pausa persistente e gestos horizontais. Segurar o pôster, ocultar a aba ou abrir uma sobreposição pausa o relógio na posição atual. Movimento reduzido inicia em modo manual. O fechamento de uma sobreposição devolve o foco ao acionador, com a cena montada para a integração de compartilhamento da #317. Publicação e edição de fotos conservam os controles e permissões existentes.

Validar a navegação e as cenas com dados sintéticos no escuro em 375 e 1280 px. Rodar regressão visual, lint, build, Vitest, Maven com PostgreSQL 17, verificação de links e differential-review para o novo campo do resumo. Registrar resultados nas [evidências](2026-12-24-lances-mvp-evidence.md).
