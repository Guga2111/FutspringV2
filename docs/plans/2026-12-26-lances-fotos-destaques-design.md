# Fotos dos destaques do Lances (#314)

O coordenador aprovou o escopo autônomo e as referências de `/componentes/fotos` em 375 e 1280 px. Na edição pronta, admins abrem as fotos por prêmio. Cada vencedor tem a opção automática e sugestões da galeria. Em “Mais fotos e recorte”, a galeria completa e os controles de posição e zoom operam sobre uma única foto. A prévia abre no destaque editado, inclusive em caso de empate. A publicação segue disponível com a seleção automática.

## Contrato e persistência

A V34 adiciona a seleção editorial à temporada. Cada substituição identifica o prêmio, o vencedor do snapshot e a foto de uma sessão finalizada da pelada. A seleção guarda uma referência ao original e sua posição horizontal e vertical (0–100), com zoom (100–300). O nome esperado da imagem evita selecionar outra foto quando a sessão muda durante a edição. Redefinir volta ao centro sem zoom. A seleção automática apaga a substituição.

O PUT de `highlight-photo` exige admin, temporada pronta e pelada gravável. O bloqueio da pelada serializa as escritas com a publicação. A leitura da edição conserva o escopo de rascunho e usa a autorização existente do download. Uma referência removida volta ao perfil autorizado ou às iniciais. O retrato do destaque usa a mesma geometria na prévia e no cartão. A navegação completa e o disparo da exportação ficam com #316 e #317.

## Validação

Cobrir galeria vazia, retirada da foto, empate, escopo por temporada, prêmio e vencedor, rascunho, publicação automática e manual, papéis e isolamento de mídia. Rodar Maven com PostgreSQL 17, lint, build, Vitest, links, regressão visual e validar-ui em 375 e 1280 px. Registrar os resultados nas [evidências do MVP](2026-12-24-lances-mvp-evidence.md) e revisar o diff antes do PR.
