# Redesign "Clean Glass" do Futspring

Status: aprovado pelo dono em 2026-12-02 e atualizado após o design discovery de Início, Ranking, shell e paleta (**Dark-only + Volt**), auditado com `unslop` e `impeccable`. As 13 fatias iniciais foram implementadas. As fatias 14 e 15 registram as revisões do dono sobre a landing pública. Esta spec registra as decisões da migração. A fatia 13 removeu o protótipo de referência, preservado no histórico do Git (seção 2.1.1).

Origem: task Oriens #189. O app hoje parece genérico (componentes, paddings, tipografia, organização das páginas). Este documento define a direção visual nova, as decisões de fundação e a ordem de migração em fatias, uma PR por fatia.

## 1. Resumo

O Futspring sai do visual "Sport-Tech" (cards com borda, títulos em Barlow Condensed, dois temas claro/escuro, capítulos de cor chapada na landing) para um **clean glass dark-only com identidade Volt**: fundo escuro neutro puro com gradiente sutil (`#09090C` → `#101015`, sem halo colorido), sidebar integrada transparente recolhível, o conteúdo dentro de uma moldura translúcida fixa na viewport a partir de md (com rolagem interna e header sticky em cápsula de vidro), cards opacos sem borda com fio superior sutil, listas leves, gráficos de linha fina, hierarquia por tamanho e peso, sem caixa alta. Clima calmo, esportivo, noturno e premium; cor só onde há significado.

Ficam: o Barlow Condensed para placares e números grandes, o comportamento das telas e da navegação mobile.

Muda: **tema escuro único (dark-only)**, paleta da marca (**Volt `#B5E42E`** = `--brand` com texto `#0B0E07` e **Âmbar `#F59E0B`** = `--highlight`, mais esmeralda `#34D399` só em confirmação/financeiro), fonte de texto (Inter → Geist), escala tipográfica, raios, sombras, superfícies, espaçamento, densidade, shell desktop (sidebar integrada + header flutuante + convites em popover), anatomia dos componentes de `components/ui` (badges com borda fina e cor só no ícone/ponto, `ghost` e abas com sublinhado) e o layout interno das páginas, incluindo landing e páginas públicas.

## 2. Referência e decisões do dono

### 2.1 Referência visual

Dashboard de clube de futebol em glass clean (imagem enviada pelo dono, fora do repositório):

- Fundo suave com leve gradiente; o app num painel grande de cantos ~24–28 px, translúcido com blur.
- Header com busca em pílula, abas de texto centralizadas, configurações, sino com contador e avatar.
- Título grande em sans limpa (não condensada), peso médio, com escudo; KPI principal enorme em `tabular-nums`; linha de KPIs secundários com ícone pequeno e seletor de período em pílula.
- Cards brancos ou translúcidos, cantos grandes, sem borda dura e sem sombra pesada; sub-cards tingidos (verde claro entrada, azul claro saída).
- Listas densas: avatar redondo, nome, escudo + sigla, data, valor à direita; rótulos de grupo pequenos e cinza; hover com fundo arredondado, sem divisórias.
- Gráfico de linha fina sem área, grade só vertical, tooltip em pílula escura com avatar e valor.

A direção foi fixada pelo dono (referência + decisões abaixo); por isso a skill impeccable entrou como apoio de método e não houve sorteio de direções alternativas.

### 2.1.1 Protótipo de referência e regra de fidelidade (dois níveis)

O protótipo interativo aprovado no discovery ficava em `docs/plans/clean-glass-prototype/index.html` (desktop `1280 px` + celular `375 px`, tela **Início** com formatos `2 × 5` / `4 × 5` / `6 × 5` e tela **Ranking**, mais shell, sidebar, header flutuante, popover de Convites e animações). A **fatia 13 (Limpeza)** removeu o protótipo. O commit `717db4b770e4e59886d5220f0a1fbb21c3cfb530`, que o adicionou, preserva a pasta e seus arquivos no histórico do Git.

A implementação segue **dois níveis de fidelidade**:

1. **Pixel-perfect — superfícies montadas no protótipo:** reproduzir fielmente o visual, proporções, tokens, espaçamentos, estados, breakpoints (`1280 px` / `375 px`) e animações (seção 7.1) do protótipo histórico:
   - **Fundação e primitives demonstrados (fatia 1):** tokens Dark-only + Volt/Âmbar/Esmeralda, `Card`, `Button` (`brand` Volt e `ghost` sublinhado), `Badge` (pílula neutra com borda `1 px` e cor só no ícone/ponto), `Tabs` sublinhadas, `Table` estilo SofaScore, overlays `--pop` e curvas/durações de movimento.
   - **App shell desktop e mobile (fatia 2):** canvas neutro, sidebar integrada recolhível (`248 / 48 px`), moldura fixa `md:h-dvh` com `clip-path` + rolagem interna, header sticky em cápsula de vidro flutuante, `MobileHeader` sem círculos, `PeladaAreaTabs` e `BottomTabBar` com ícone de campinho (`FootballPitchIcon`).
   - **Popover de Convites (fatias 2/3):** padrão *Decision Inbox* no desktop e no mobile.
   - **Início `/home` (fatia 3):** faixa *Vezes campeão* + gráfico de linha dupla, par gêmeo *Próxima sessão* (Ingresso com mini-campo) + *Última sessão* (foto + troféu expansível + *Sua noite* + *Prêmios*) e *Minhas peladas* em grade *Capa* (*Notched Project Card*).
   - **Ranking `/pelada/:id/ranking` (fatia 5):** ações responsivas (`Ações ▾` na linha do título em `md+`; 3 pílulas expostas abaixo do subtítulo em `< md`), pódio top 3 e tabela fixa SofaScore (`J V G A` + faixa *Você* em Volt).
2. **Baseado no design system — demais telas, dialogs e fluxos:** todas as outras rotas e dialogs do projeto (fatias 4, 6–12, além de `/peladas`, `/notificacoes` e dialogs auxiliares das fatias 3 e 5) **não** exigem protótipo próprio — devem ser construídos derivando diretamente do **design system** estabelecido pelas telas do protótipo e documentado nas seções 4–11 desta spec (paleta, tipografia Geist + Barlow ≥ 24 px, camadas de superfície, raios, sombras, badges, `ghost` sublinhado, abas sublinhadas, overlays `--pop`, gráficos e regras de movimento).

### 2.2 Decisões fixas (não reabrir)

| Tema | Decisão |
|---|---|
| Tema | **Dark-only** (sem modo claro). Superfícies escuras neutras puras (`#09090C`–`#24242B`, sem matiz colorido) e `--muted-fg` mais claro (`#9E9EA8`) para legibilidade mesmo em pelada de domingo sob sol |
| Cores | **Volt `#B5E42E`** (`--brand`, texto `#0B0E07`, contraste 13:1 AAA) para ação principal, marca, pontos confirmados e assistências; **Âmbar `#F59E0B`** (`--highlight`, texto `#0B0E07`, 9:1 AAA) unificando conquista, campeão, artilheiro, 1º lugar e gols; **Esmeralda `#34D399`** (`--success`) só para confirmação ("Você vai") e financeiro; `destructive` para erros/ações destrutivas |
| Barlow Condensed | Fica (`font-display`) para placares, números grandes (≥ 24 px) e numerais da landing |
| Escopo | App, landing, auth, `/instalar` e páginas legais |

### 2.3 Decisões do brainstorming e do design discovery

| # | Pergunta | Escolha | Por quê |
|---|---|---|---|
| 1 | Fonte de texto | **Geist** | Grotesca limpa e premium, variável, bons `tabular-nums`, auto-hospedável (`@fontsource-variable/geist` 5.3.0, OFL-1.1); substitui o Inter genérico |
| 2 | Navegação desktop | **Sidebar integrada (transparente sobre o canvas), recolhível (248 / 48 px)** | Elimina o peso de dois blocos competindo lado a lado e deixa o painel principal arredondado como protagonista. Recolhida, mostra o ícone do app que troca para o botão de abrir no hover, com sublinhado no item ativo |
| 3 | Abas no header e mobile | **Abas centralizadas com sublinhado (`2 px`) na área ativa** | Substitui o `PeladaAreaSelect` no desktop e unifica a linguagem visual com o hover sublinhado dos botões `ghost` e o item ativo da sidebar recolhida |
| 4 | Intensidade do glass | **Contido**: blur só no header flutuante ao rolar, barra de abas mobile e overlays; painel principal translúcido **sem blur** e cards opacos | Evita emendas de blur em superfícies grandes, mantém contraste exato e rolagem leve no celular |
| 5 | Moldura e rolagem desktop | **A partir de md, moldura fixa à viewport (`h-dvh`) com rolagem interna**; abaixo de md, tela cheia | Rolar a janela fazia os cantos de 28 px do painel sumirem e o título vazar acima do header; com rolagem interna os 4 cantos arredondados ficam intactos e o header sticky em cápsula de vidro desliza sobre o conteúdo |
| 6 | Landing | **Reconstruir no clean glass dark-only + Volt** mantendo ordem e conteúdo das seções | Mantém consistência de marca com o app e elimina capítulos claros/chapados que brigam com a identidade |
| 7 | Estratégia de código | **Retemperar no lugar, numa branch de integração (`feat/clean-glass`)** | Ver a seção 3 |
| 8 | Busca em pílula | **Só como estilo das buscas que já existem**, nada no header | O app não tem busca global; UI falsa é proibida |
| 9 | Barra de abas mobile | **Cápsula em vidro** | Revoga a "cápsula sólida" de 2026-11-17; contraste garantido pela seção 6 |
| 10 | Convites | **Ícone de envelope com contador no header + popover em vidro (padrão Decision Inbox)** | Limpa a Home e centraliza resposta rápida (Recusar / Aceitar) no topo em todas as telas |
| 11 | Badges e hover `ghost` | **Badges em pílula neutra com borda `1 px` e cor só no ícone/ponto**; `ghost` sublinha no hover | Elimina manchas pastéis coloridas e caixas cinzas de hover, deixando o Volt e o Âmbar respirarem |
| 12 | Índice da spec | **Linha em "Open planning" do `docs/README.md` nesta mesma PR** | A PR de spec fica completa |

## 3. Estratégia de migração

Escolhida a abordagem A entre três:

- **A, retemperar no lugar (escolhida):** os tokens semânticos existentes mudam de valor, entram poucos tokens novos e os padrões de `Card`, `Tabs`, `Badge` e overlays mudam. A fatia de fundação leva o app inteiro ao clima novo de uma vez; as fatias seguintes cuidam do layout e da anatomia de cada tela.
- B, namespace paralelo opt-in (`glass-*`, `variant="glass"`): respeita a regra 4 do design system à risca, mas deixa dois estilos convivendo por semanas, dobra os tokens e arrisca o legado nunca sair.
- C, tema alternativo atrás de uma classe `.glass`: dois sistemas para testar (contraste e snapshots em dobro) por algo que não vamos manter.

**Exceção registrada à regra 4 do [design-system.md](../../client/docs/design-system.md)** ("`components/ui` changes stay backward compatible: add variants, don't change defaults"): neste redesign pedido pelo dono, a fatia 1 muda os padrões de `Card`, `CardTitle`, `Tabs` e dos overlays. A exceção vale só para as fatias deste plano; depois da fatia 13 a regra volta a valer inteira.

**Branch de integração:** todas as PRs de fatia vão para `feat/clean-glass` (criada a partir de `dev`); só no fim `feat/clean-glass` vai para `dev` numa PR própria. Assim ninguém vê o app meio a meio em `dev` ou produção. Rebase semanal de `feat/clean-glass` sobre `dev` para conter conflitos.

## 4. Tipografia

### 4.1 Famílias

- **Geist Variable** (`@fontsource-variable/geist`, importada em `main.tsx` como o Inter hoje: só os arquivos latinos, via `unicode-range`) vira o `font-sans` de tudo. Sem CDN (CSP: `font-src` cai em `'self'`), nunca como `data:` URI.
- Face de fallback `Geist Fallback` em `index.css`: Arial com `ascent-override` / `descent-override` / `line-gap-override` / `size-adjust` calculados para as métricas da Geist (mesma técnica do `Inter Fallback` atual), para o swap quase não mexer no layout.
- O plugin `preload-inter` de `vite.config.ts` passa a pré-carregar o arquivo latino da Geist (renomear para `preload-sans`).
- `@fontsource-variable/inter` sai do `package.json` na fatia 1.
- Pesos usados: **400** (texto), **500** (títulos, valores, aba ativa), **600** (botões, título de card). Nada de 700+ na Geist.

### 4.2 Onde fica o Barlow Condensed

| Elemento | Antes | Depois |
|---|---|---|
| Placar, gols de uma partida | Barlow | **Barlow** |
| KPI principal (o número enorme de uma tela) | Barlow | **Barlow** (`display` / `display-lg`) |
| Blocos de data, dia da sessão | Barlow | **Barlow** (≥ 24 px) |
| Numerais grandes da landing (placar demo, preços) | Barlow | **Barlow** |
| h1 da página, título de banner, título de seção | Barlow | **Geist 500**, tracking negativo |
| KPIs secundários | Barlow ou Inter | **Geist 500** `tabular-nums` (`text-stat`) |
| Título de card, rótulos, botões, corpo | Inter | **Geist** |

No app, **Barlow Condensed só para números e placares, a partir de 24 px**. Títulos de texto usam Geist. A fatia 14 reintroduz Barlow Condensed nos títulos de exibição da landing.

### 4.3 Escala

Tamanhos fixos em px, razão de ~1.2 (tela de trabalho: escala fixa, não fluida). Os nomes entram em `tailwind.config.js` (`fontSize`) e no `FONT_SIZES` de `src/lib/utils.ts` (senão o `tailwind-merge` descarta `text-<tamanho>` ao lado de `text-<cor>`).

| Nome | Tamanho / altura | Peso / tracking | Família | Uso |
|---|---|---|---|---|
| `label` | 12 / 16 | 500 | Geist | rótulos de grupo e de KPI, cinza, **sem caixa alta** (substitui `overline`) |
| `caption` | 12 / 16 | 400 | Geist | datas, metadados |
| `body-sm` | 13 / 18 | 400 | Geist | meta de linha de lista |
| `body` | 14 / 20 | 400 | Geist | texto padrão |
| `body-lg` | 16 / 24 | 400 | Geist | texto de leitura (legal, landing) |
| `title` | 16 / 22 | 600 | Geist | título de card |
| `stat` | 18 / 24 | 500, `tabular-nums` | Geist | KPIs secundários |
| `heading` | 20 / 26 | 500, −0.01em | Geist | título de seção, aba de card |
| `heading-lg` | 24 / 30 | 500, −0.015em | Geist | título de seção em md+ |
| `page` | 28 / 34 | 500, −0.02em | Geist | h1 abaixo de md |
| `page-lg` | 36 / 42 | 500, −0.02em | Geist | h1 em md+ |
| `score` / `score-lg` | 28 / 36, lh 1 | 700 | Barlow | placares |
| `display` / `display-lg` | 32 / 48, lh 1.05 | 700 | Barlow | KPI principal |
| `hero` | 56, lh 1 | 800 | Barlow | número-herói (campeão, landing) |

- `title` muda de 17 para 16 px e `heading` / `heading-lg` mudam de valor e de família de propósito (abordagem A); `display-lg` vai de 44 para 48.
- A fatia 13 retirou `overline` (11 px, caixa alta) e os tamanhos da landing. A fatia 14 repõe `chapter`, `poster` e `wordmark` para uso exclusivo na landing.
- `PageHeader` passa a renderizar o h1 em `text-page md:text-page-lg font-medium` (Geist).

## 5. Superfícies e cores (Dark-only + Volt)

### 5.1 Camadas

| Camada | Token(s) | Valor (dark-only) | Onde |
|---|---|---|---|
| **Canvas** (fundo da página) | `--canvas-from`, `--canvas-to` + classe `.bg-canvas` | gradiente neutro escuro `#09090C` → `#101015`, **sem halo colorido** | `body` em todas as larguras |
| **Fundo sólido** | `--background` | `#09090C` | piso do contraste, `<meta name="theme-color">`, fallback |
| **Moldura (painel principal)** | `--frame`, `--frame-alpha`, `--frame-solid` | `rgb(21 21 25 / 0.68)` **sem blur** + fio interno `rgb(255 255 255 / 0.07)` | painel principal do app a partir de md |
| **Vidro com blur** | `.bg-glass` (`--frame` / `--pop`) | `blur(24px)` no header flutuante e overlays (`--pop`: `rgb(24 24 30 / 0.96)`), `blur(16px)` na barra mobile | header sticky ao rolar, `MobileHeader` ao rolar, `BottomTabBar`, overlays |
| **Card** | `--card` | `#1A1A1F` **opaco**, sem borda, fio superior `inset 0 1px 0 rgb(255 255 255 / 0.04)` | cards de conteúdo |
| **Sub-card** | `--card-elevated`, `brand-muted`, `success-muted`, `highlight-muted` | `#24242B` (neutro), `#1C2312` (Volt suave), `#261F12` (Âmbar suave), `#0F261F` (Esmeralda suave) | dentro de cards (ingresso, fundo de gráfico, linha do líder no ranking) |
| **Texto** | `--foreground`, `--muted-foreground` | `#F7F7F9` (primário), `#9E9EA8` (secundário — mais claro que `#8F8F99` para leitura em quadra aberta sob sol) | tipografia geral |
| **Acentos** | `--brand`, `--highlight`, `--success` | **Volt `#B5E42E`** (`--brand-foreground: #0B0E07`, 13:1 AAA; hover `#C4ED4E`), **Âmbar `#F59E0B`** (`--highlight-foreground: #0B0E07`, 9:1 AAA; texto `#FBBF24`), **Esmeralda `#34D399`** (só confirmação/financeiro) | CTA, marca, conquistas, gráficos e feedback |

Os cards são opacos e o painel principal não usa blur de propósito: o contraste do texto fica exato, não há emendas de blur em superfícies grandes e o blur fica concentrado onde há conteúdo passando por baixo (header flutuante, barra mobile e overlays).

Os tokens continuam triplets HSL puros em `:root` (tema escuro único — o bloco `.dark` separado e o script/seletor de troca de tema saem na fatia 1/8). A translucidez usa um token numérico separado (`--frame-alpha`), aplicado como `hsl(var(--frame) / var(--frame-alpha))` numa classe `.bg-frame` em `index.css`.

### 5.2 Raios

| Nome | Valor | Uso | Substitui |
|---|---|---|---|
| `rounded-frame` | 28 px | moldura do painel principal, topo de bottom sheets, dialogs | — |
| `rounded-card` | 20 px (< md) / 24 px (md+) | cards | `rounded-hero` (18) e o `rounded-lg` do `Card` |
| `rounded-inset` | 18 px | sub-cards, ingresso, foto da última sessão, capas de peladas | `rounded-tile` (14) nos sub-cards |
| `rounded-control` | 14 px | `Input`, `Select`, `Textarea` | `rounded-md` dos controles |
| `rounded-full` | — | botões (mantido), busca em pílula, badges, tooltip de gráfico | — |

Transição: na fatia 1, `tile` passa a valer 18 px e `hero` 24 px, para o app todo já mudar; cada fatia de tela renomeia os usos (`rounded-tile` está em 56 arquivos, `rounded-hero` em 13) e a fatia 13 remove os nomes antigos.

### 5.3 Sombras e bordas

- As sombras viram variáveis CSS (`--shadow-card`, `--shadow-frame`, `--shadow-menu`, `--shadow-dialog`, `--shadow-fab`), mapeadas em `boxShadow` do Tailwind.
  - Em cards sobre a moldura, a separação vem do fio superior `inset 0 1px 0 rgb(255 255 255 / 0.04)` e da diferença de luminosidade (`#1A1A1F` sobre `#141418`).
  - Overlays (popover, menu, dialog) usam sombra longa escura (`0 22px 48px -16px rgb(0 0 0 / 0.48)`) + borda `1 px` (`--border`) + fio especular no topo.
- `Card` perde a borda. Divisórias decorativas (`--border`) só onde a leitura pede (tabelas largas e cabeçalho de popovers).
- `--input` mantém a borda de 3:1 contra as superfícies (WCAG 1.4.11).

## 6. Acessibilidade e fallback

- **Onde há translucidez com blur:** só header sticky flutuante (ao rolar), cápsula de abas mobile, `MobileHeader` (ao rolar) e overlays (`Popover`, `DropdownMenu`, `Command`, `Dialog`, `Sheet`, `Drawer`, `Tooltip`).
- **Fallback opaco:** com `@supports not (backdrop-filter: blur(1px))` ou `@media (prefers-reduced-transparency: reduce)`, essas camadas usam `--frame-solid` (`#141418`, opaco). O `-webkit-backdrop-filter` sai do autoprefixer.
- **Contraste medido contra o pior fundo:** `src/lib/contrast.ts` ganha composição alfa (camada `frame` com `--frame-alpha` sobre um fundo). Cada par de texto sobre a moldura é verificado sobre **as duas paradas** do canvas (`canvas-from`, `canvas-to`) e sobre `--frame-solid`.
- **Pares em `contrast.test.ts`** (4.5:1 texto, 3:1 UI): `foreground`, `muted-foreground` (`#9E9EA8`), `brand-text` (`#B5E42E`), `highlight-text` (`#FBBF24`) sobre `frame` (composto), `frame-solid` e `card`; `brand-foreground` (`#0B0E07`) sobre `brand` (`#B5E42E`, 13:1); `highlight-foreground` (`#0B0E07`) sobre `highlight` (`#F59E0B`, 9:1); `ring` sobre `frame`.
- **Foco visível obrigatório:** todo item interativo de lista, botão e aba de texto tem `focus-visible:ring-2 ring-ring` (`#B5E42E`). Cliques com mouse no toggle da sidebar limpam foco residual mantendo `:focus-visible` no teclado.
- **Rótulos sem caixa alta** e legíveis (mínimo 12 px nos rótulos de seção e `11 px` apenas na legenda compacta da faixa de stats secundários).
- **Recorte do `backdrop-filter`:** o painel principal (`.colm`) aplica `clip-path: inset(0 round var(--r-frame))` além de `overflow: hidden` para o compositor recortar o `backdrop-filter` do header sticky exatamente nos cantos de 28 px. O blur nunca vai no elemento que contém descendentes `position: fixed` (overlays seguem como portais no `body`).
- O bloco global de `prefers-reduced-motion` continua; o vidro do `MobileHeader` e a expansão do troféu alternam o estado sem animação espacial nesse modo.

## 7. Performance no mobile e movimento

- No máximo **3 camadas de blur visíveis ao mesmo tempo**: desktop = header flutuante + um overlay; mobile = `MobileHeader` + cápsula de abas + uma folha aberta.
- **Nunca** blur em card, painel principal inteiro, linha de lista, avatar ou item repetido.
- Raio do blur ≤ 24 px no desktop e ≤ 16 px abaixo de md.
- **Como medir (fatia 2, repetido nas fatias 12, 14 e 15 para a landing):** trace com playwright-cli a 375 px, CPU 4× mais lenta, rolando `/home` e `/pelada/1/ranking` do começo ao fim, comparado com a mesma medição em `dev`. Aceite: nenhum long animation frame novo acima de 50 ms e tempo médio de frame no máximo 10% pior. O resultado vai na descrição da PR.

### 7.1 Movimento

**Decisão do dono em 2026-12-03 (fatia 15, revisão da fatia 14).** A landing pública segue o formato da versão do dev (`32d0691`), com capítulos em largura cheia, a paleta Clean Glass e os títulos de exibição em Barlow Condensed. O círculo Volt do hero abre com o *shutter* pela direita, o texto e o card sobem e as seções se revelam em cascata ao rolar. Cada entrada acontece uma vez. Com `prefers-reduced-motion: reduce`, o conteúdo aparece de imediato, sem movimento decorativo. As regras da seção 7.1 continuam valendo no restante do app.

Regra geral para interface operacional: movimento serve para **confirmar ação, explicar continuidade de estado ou marcar um momento assinatura** — nunca atrasar o uso em quadra. Curva única de desaceleração natural **`cubic-bezier(0.16, 1, 0.3, 1)`** (sem *bounce* ou mola elástica), **saída mais rápida que entrada**, sem adicionar biblioteca de animação extra (CSS transitions/keyframes nativos).

| Onde | Movimento | Duração / curva |
|---|---|---|
| Troféu campeão (*Última sessão*) | Momento assinatura: círculo Âmbar `32 × 32 px` abre via `grid-template-columns: 0fr → 1fr` no hover/foco/toque da foto para revelar *"Seu time foi campeão"* | `280 ms` (delay `40 ms`) entrada / `180 ms` (`0 ms`) saída |
| Confirmação no mini-campo (*Próxima sessão*) | Ao confirmar presença, o ponto Âmbar do usuário entra com `scale(0.25 → 1.22 → 1)` + um anel Âmbar único que se expande e desaparece (sem pulsar em loop); CTA mantém altura fixa (`40 px`, 0 px de salto) | `360 ms` ponto / `480 ms` anel (`cubic-bezier(0.16, 1, 0.3, 1)`) |
| Sidebar integrada | Recolher/expandir (`248 ↔ 48 px`) + cross-fade entre o ícone do app e `SidebarLeftIcon` no modo recolhido | `220 ms` / `160 ms` |
| Header em vidro ao rolar | Cápsula flutuante (`AppHeader`) entra com `translateY(-6px) scale(0.985) → none` + opacidade e fio especular ao passar de `8 px` de rolagem; `MobileHeader` faz fade de vidro | `280 ms` `cubic-bezier(0.16, 1, 0.3, 1)` |
| Overlays e toque | Popovers (*Convites*, menus) abrem ancorados no gatilho (`transform-origin: top right`, `translateY(-10px) scale(0.94) → none`); *Drawer* mobile segue arrasto nativo; botões com clique tátil `active:scale-[0.98]` | `240 ms` / `100 ms` |
| Card *Capa* (*Minhas peladas*) | Micro-zoom sutil na foto (`scale(1.03)`) + botão `↗` do recorte acendendo em Volt com deslocamento `(1px, -1px)` no hover | `300 ms` / `150 ms` |

- **Fora do sistema (anti-slop):** sem entrada em cascata (`stagger`) de cards ao carregar páginas, sem `animate-pulse` fora do indicador real de sessão **Ao vivo** (`IN_COURSE`), sem `hover:scale` em cards inteiros e sem animar `width`/`height`/`top`/`left` em listas.
- **`prefers-reduced-motion: reduce`:** remove movimento espacial (`transform`, deslocamento, expansão animada), mantendo trocas instantâneas de estado e opacidade para não esconder feedback.

## 8. Espaçamento e densidade

Base de 4 px.

| Onde | Abaixo de md | md+ |
|---|---|---|
| Margem lateral da página | 16 | — (dentro da moldura) |
| Margem da moldura até a janela | — | 12 (lg: 16) |
| Padding interno da moldura | — | 24 (lg: 32) |
| Padding do card | 20 | 24 |
| Padding do sub-card | 16 | 16 |
| Gap dentro do card | 16 | 16 |
| Gap entre cards | 16 | 20 |
| Entre seções da página | 32 | 32 |
| Linha de lista | `py-2.5 px-3`, alvo ≥ 44 px | igual |

- `PageContainer` passa de 1120 px para 1200 px de largura máxima (dentro da moldura) e troca `gap-6` pelo ritmo de seção de 32 px; a largura `narrow` (720) continua.
- Densidade: listas compactas (linha de ~48 px) com respiro entre blocos, não dentro deles. KPIs secundários deixam de ser cards próprios.

## 9. App shell

### 9.1 Desktop (≥ md)

- **Canvas** escuro neutro na tela toda (`md:h-dvh md:overflow-hidden`); **moldura fixa à viewport** com margem de 12 px em volta. Os 4 cantos arredondados (`28 px`) do painel principal ficam **sempre visíveis** enquanto o conteúdo rola internamente (`.colm-scroll`), e `ScrollToTop` / `useScrollToHash` rolam esse container no desktop e `window` no mobile.
- **Sidebar integrada (transparente sobre o canvas)** (`248 px` expandida / `48 px` recolhida, estado em `localStorage.sidebar_open`):
  - Sem caixa fechada em volta; topo alinhado na mesma altura de `68 px` do header; wordmark `Futspring` em `--foreground` com o ícone da marca em Volt (`28 px`) e botão `SidebarLeftIcon` à direita (traço firme `strokeWidth={1.9}`, sem fundo cinza no hover).
  - Item ativo expandido em `--card` com borda fina de `1 px`; itens inativos em `--muted-foreground`. Em *Minhas peladas*, cada item mostra avatar `30 px`, nome + ponto Volt + `confirmados/cap` na primeira linha e dia/horário na segunda; botão `+` (`strokeWidth={2.2}`) sem caixa no hover.
  - **Modo recolhido (`48 px`):** o topo exibe o **ícone do Futspring**, que faz cross-fade para o botão `SidebarLeftIcon` ao passar o mouse/focar; o item ativo usa **sublinhado de `16 × 2 px`** (sem caixa de fundo), e peladas com sessão marcada mostram um ponto Volt no canto do avatar.
- **Header novo `AppHeader`** (`position: sticky; top: 0` dentro do painel principal, `68 px`):
  - Ao rolar, revela uma **cápsula flutuante de vidro** (`inset: 8px 10px; border-radius: 20px` concêntrico com os `28 px` da moldura, `backdrop-filter: blur(24px)`) + degradê suave de `14 px` no topo atrás da cápsula; o painel pai usa `clip-path: inset(0 round var(--r-frame))` para recortar o blur nos cantos.
  - **Esquerda, contexto:** numa pelada, avatar + nome da pelada (link para a visão geral); fora dela, o breadcrumb atual (`Início`, `/settings`, `/admin/**`, perfil).
  - **Centro:** dentro de uma pelada, as **abas das áreas** (Visão geral · Sessões · Membros · Ranking · Prêmios · Mais ▾ com Financeiro, Convites, Configurações, Assinatura), respeitando `visibleAreas(role)` e `access`. Links de rota com `aria-current="page"` e **sublinhado de `2 px`** (offset `8 px`) na aba ativa. Fora da pelada, o centro fica vazio.
  - **Direita:** **ícone de Convites** (envelope com contador + popover em vidro no padrão *Decision Inbox*), o sino com contador (sai do topo da sidebar), a engrenagem da pelada para admins (→ `/pelada/:id/settings`) e o avatar do `UserMenu` (sai do rodapé da sidebar).
- **Corpo da página:** h1 em Geist `page-lg` com as ações da área à direita; logo abaixo, onde fizer sentido, o KPI principal em Barlow e a linha de KPIs secundários.
- O `PeladaAreaSelect` sai; o `PeladaPageHeader` perde o `aside`. Numa pelada, o breadcrumb dá lugar ao contexto do header.
- O botão flutuante do chat (`PeladaChat`) continua, com a cápsula em glass.

### 9.2 Busca em pílula

Decisão do dono (2.3, item 8). A referência tem busca global no header, mas o app não tem busca global e criar uma seria feature nova (regra 5 do [routing.md](../../client/docs/routing.md): nada de UI falsa). A pílula vira o **estilo das buscas que já existem** (membros, `/admin/peladas`, `/admin/usuarios`, filtros do financeiro), não um elemento do header.

### 9.3 Mobile (< md)

**O comportamento não muda** ([navigation.md](../../client/docs/navigation.md#mobile-shell)): abas embaixo, "+", ← com swipe, puxar para atualizar, chat como página, `useMobileHeader`, `MobileHeaderActions`. Muda a aparência e a organização dentro das páginas:

| Elemento | Hoje | Clean glass |
|---|---|---|
| Fundo | `bg-background` chapado | canvas com gradiente em tela cheia, **sem moldura**; cards direto sobre o gradiente |
| `MobileHeader` | `bg-card` sólido com `border-b`, 56 px | mesma barra de 56 px (←, título, ações), **transparente no topo da página e em vidro com blur ao rolar** (mesmo gatilho do título grande), sem linha; botões de ícone **transparentes (sem círculo nem borda, alvo de toque de 40 px)**, igual ao header desktop; no Início, wordmark `Futspring` em `--foreground` (ícone em Volt) + ícone de **Convites** com popover centralizado (`12 px` de margem lateral) |
| `BottomTabBar` | cápsula `bg-card` com `shadow-fab` pesada | mesma cápsula, tamanho, 5 itens (ícone de **Peladas** troca a chuteira por campinho `FootballPitchIcon` / Hugeicons) e "+" em Volt (`#B5E42E` + `#0B0E07`), **em vidro** com sombra suave; aba ativa com fundo arredondado e `brand-text`; contador de Avisos em Volt. Decisão do dono (2.3, item 9): revoga a escolha de "cápsula sólida" do [floating mobile navigation](2026-11-17-floating-mobile-navigation-design.md), com o contraste garantido pela seção 6 |
| Título da página | Barlow `text-heading-lg` | Geist 500, 28 px (`text-page`), sem caixa alta; numa pelada, o avatar da pelada ao lado do nome |
| KPIs (Início "Seus números", perfil, visão geral, financeiro) | cada número num card, em grade | KPI principal em Barlow sob o título (no Início: **Vezes campeão** + média por sessão); secundários numa grade de 2 colunas com ícone pequeno, valor Geist 18 px tabular e rótulo cinza, **sem card** |
| `PeladaAreaTabs` | faixa sublinhada Geral · Sessões · Membros · Ranking · Mais | os mesmos 5 controles com a aba ativa em `foreground` 500 + **sublinhado de `2 px`** (offset `8 px`), demais em `muted-foreground`; o "Mais" abre o mesmo menu; mesmo estilo das abas do header desktop |
| Cards | `rounded-tile` 14 px, borda, branco | 20 px, **sem borda**, sombra quase invisível, padding 20; partes internas viram sub-cards tingidos de 18 px em vez de card dentro de card |
| Listas (membros, ranking, presença, transações) | linhas com divisória | avatar redondo, nome, meta cinza, valor à direita, **sem divisórias**; rótulos de grupo pequenos e cinza ("Mensalistas", "Diaristas"); toque com fundo arredondado; alvo ≥ 44 px |
| Folhas e diálogos (`Drawer` "Criar", `ResponsiveDialog`) | sólidos | mesmo bottom sheet, fundo em vidro, topo com 28 px de raio |
| Espaçamento | `gap-6` e paddings variados | 16 px de margem lateral, 16 entre cards, 32 entre seções |

### 9.4 Regra de 12 arquivos

`components/layout` tem hoje 9 arquivos diretos (mais `mobile/` e `hooks/`). A fatia 2 adiciona `AppHeader.tsx` e `HeaderAreaTabs.tsx` (11). Se a fatia precisar de mais, os arquivos do header vão para `components/layout/header/`, como `layout/mobile/`. A lógica de áreas continua em `utils/peladaAreas.ts`; `HeaderAreaTabs` e `PeladaAreaTabs` compartilham `visibleAreas` / `PRIMARY_PELADA_AREAS`, e só o markup difere. `src/lib/layout.test.ts` continua valendo.

## 10. Componentes (`components/ui`)

Antes de criar qualquer peça, procurar no registry do shadcn (`bunx --bun shadcn@latest search`), com `--dry-run`. Tudo adaptado como manda o design system: Hugeicons, Tailwind 3, tokens semânticos, pt-BR, variantes em `*-variants.ts`.

| Componente | Mudança | Compatibilidade |
|---|---|---|
| `Card` | padrão: `rounded-card border-0 bg-card shadow-card`; `CardHeader` / `CardContent` / `CardFooter` com padding 20 / 24 (md); `CardTitle` vira `text-title font-semibold` (era `text-2xl`). Variantes em `card-variants.ts`: `variant="inset"` com `tone` (`neutral` → `card-elevated`, `brand` → `brand-muted`, `success` → `success-muted`, `highlight` → `highlight-muted`), raio `inset`, sem sombra; `variant="plain"` (sem fundo, para blocos de KPI sobre a moldura) | padrão muda de propósito (seção 3); os `className` com `rounded-tile`, `border` ou `shadow-*` nos 25 arquivos com `<Card` são revistos em cada fatia de tela |
| `Tabs` | `variant="text"` em `tabs-variants.ts`: ativa em `text-foreground font-medium` com **sublinhado de `2 px`** (`underline-offset-8`), demais em `muted-foreground`, sem fundo, foco com anel; `size` `body` (padrão) e `heading` (abas de card). Exportar também a classe para as abas de rota do header e da `PeladaAreaTabs` | `default`, `pill` e `underline` continuam; `underline` pode sair na fatia 13 se nada mais usar |
| `Button` | `variant="brand"` em Volt (`#B5E42E` + `#0B0E07`); `variant="ghost"` troca `hover:bg-accent` por **sublinhado no texto (`1,5 px`, offset `4 px`, sem sublinhar setas)**; botões de ícone no header (desktop e mobile) ficam transparentes sem círculo/borda; `size="icon-sm"` (36 px). Pílula mantida | mudança de hover no `ghost` registrada na exceção da seção 3 |
| `Badge` | **pílula neutra arredondada (`rounded-full`) com borda `1 px` (`--border`)**, fundo `card-elevated`/`card` e texto em `--foreground`; **cor semântica só no ícone (13 px) ou ponto (6 px)** à esquerda (`brand` = Volt, `highlight` = Âmbar, `success` = Esmeralda). Contador do sino/envelope em Volt | substitui o padrão pastel `soft`; exceção intencional para o troféu Âmbar sobre foto |
| `Input` | raio `control` (14 px); busca em pílula: verificar `input-group` no registry; se não servir, `SearchInput` em `components/ui` (ícone de lupa, `rounded-full`, `bg-muted`, 40 px, `aria-label` em pt-BR) | raio muda; API igual |
| Linha de lista | adicionar o **`item`** do registry shadcn (`Item`, `ItemMedia`, `ItemContent`, `ItemTitle`, `ItemDescription`, `ItemActions`, `ItemGroup`) com variante de hover `bg-row-hover rounded-xl` e sem separador; rótulo de grupo em `text-label text-muted-foreground` | novo |
| `Table` | `table-layout: fixed` nas tabelas de classificação com colunas numéricas de largura fixa idêntica, seta de ordenação à esquerda do rótulo (0 px de pulo ao ordenar), fio fino (`border/60`), cabeçalho sem fundo, `text-label` | estilo muda; API igual |
| Overlays (`Popover`, `DropdownMenu`, `Command`, `Dialog`, `Sheet`, `Drawer`, `Tooltip`) | fundo `--pop` (`rgb(24 24 30 / 0.96)`) com `blur(28px)` e fallback, borda `1 px` (`--border`), `rounded-frame` (dialog) / `rounded-card` (popover, menu), sombras novas | estilo muda; API igual |
| `chart` | `ChartTooltipContent` ganha `variant="pill"`: pílula escura (`bg-primary text-primary-foreground`), avatar opcional, valor `tabular-nums`; valores nos pontos opcionais (gols em Âmbar, assistências em Volt) | aditivo; `formatValue` continua |

Composição compartilhada em `components/` (não em `ui`): `StatValue` (ícone pequeno em caixinha + valor `text-stat` neutro + rótulo) para as linhas de KPI secundários, criado na fatia 3. Ícones utilitários da sidebar usam Hugeicons com `strokeWidth={1.9}`–`2.2` para nitidez no escuro.

### 10.1 Composições fechadas no design discovery (Início e Ranking)

Fonte **pixel-perfect**: protótipo histórico (seção 2.1.1) (desktop `1280 px` + celular `375 px`, auditado por `unslop` e `impeccable`):

- **Início (`/home`, fatia 3):**
  1. **Faixa de números (sem card, alinhada pelo topo):** à esquerda, hero KPI **Vezes campeão em todas as peladas** (`StatsDTO.wins` em Barlow + média por sessão `wins / sessionsPlayed`) e 4 stats secundários sem divisórias (**Gols**, **Assistências**, **Vitórias**, **Aproveitamento**); à direita, gráfico de linha dupla das últimas 8 sessões (**Gols** em Âmbar, **Assistências** em Volt), sem título acima — só legenda com médias e valores nos pontos.
  2. **Par gêmeo lado a lado (`Próxima sessão` + `Última sessão`, mesma altura):**
     - **Próxima sessão (Ingresso esportivo):** peça 16:9 com picote; à esquerda data/hora em Barlow + local (sem badge "Amanhã"); no canhoto, **mini-campo escalável de jogadores de linha** (`numberOfTeams × playersPerTeam`, formação automática como 2-1-2 para 5 de linha, goleiro apagado fora da conta, colunas de espera ao lado a partir de 3 times; confirmado em Volt, livre tracejado, usuário em Âmbar). Abaixo: faixa de 2 colunas (**Confirmados `N/cap`** e **Formato `T × P`**), linha com **3 avatares** + 3 nomes (`"e mais N"`), CTA com altura travada em `40 px` (0 px de salto ao alternar entre *Confirmar presença* e *Você vai / Desistir*) e aviso de diaristas centralizado.
     - **Última sessão:** foto 16:9 dos campeões com **troféu Âmbar `32 × 32 px`** (só aparece quando o usuário estava no time campeão; **abre suavemente no hover/foco** para `"Seu time foi campeão"` via grid `0fr → 1fr`). Abaixo: *Sua noite* em **2 colunas** com números neutros (**Vitórias `V/J`** e **`XG · YA` Gols e assistências**) e *Prêmios da noite* em grade 2×2 com avatares (Artilheiro em Âmbar, Garçom em Volt, Puskás e Bola Murcha neutros). Requer dados da última sessão finalizada do usuário na Home.
  3. **Minhas peladas (grade de 2 colunas no desktop, padrão Capa / *Notched Project Card*):** cards individuais sem caixa envolvente, com capa 16:7 (`pelada.image` ou monograma em Barlow), pílula de status no topo esquerdo, **recorte côncavo de 24 px com filetes de 14 px** no canto inferior direito encaixando o botão circular `↗`, nome + badge `Admin` (ícone escudo), horário/local e rodapé com `membros · T × P` e vagas / *Você vai*.
- **Popover de Convites (header desktop e mobile, fatia 2/3):** padrão *Decision Inbox* — cabeçalho com contador e botão `×`, card interno com escudo da pelada + avatar do remetente sobreposto no canto, frase direta (`"Edu te convidou para Racha da Firma"`) + atalho `↗`, metadados de horário/expiração e 2 ações equilibradas (`Recusar` com fundo de card e hover destrutivo, `Aceitar` em Volt).
- **Ranking (`/pelada/:id/ranking`, fatia 5):** pódio top 3 (`1º / 2º / 3º`, com 1º lugar em Âmbar, 2º prata, 3º bronze) + tabela fixa (`table-layout: fixed`) no estilo **SofaScore**: **linhas limpas sem divisórias horizontais** (fio só abaixo do cabeçalho), colunas numéricas **`J V G A` centralizadas e uniformes** com a coluna ordenada destacada em cor (Âmbar em Gols, Volt nas demais) e seta à esquerda da letra (`0 px` de deslocamento ao ordenar), e a linha do usuário (**Você**) marcada com **faixa suave de largura total** + filete lateral de `2 px` em Volt. Ações do Ranking: no **desktop (`md+`)**, botão **`Ações ▾`** alinhado na linha do título *Ranking*; no **mobile (`< md`)**, as 3 ações ficam expostas em **pílulas diretas** (`Comparar · Histórico · Presença`) abaixo do subtítulo. No mobile (`375 px`), as linhas ficam compactas (`44 px`), sem avatar nem badge redundante (deixando o nome folgado ao lado de `J V G A`), e as 5 abas de `PeladaAreaTabs` (`Geral · Sessões · Membros · Ranking · Mais ▾`) cabem inteiras sem corte; no Início mobile, o botão redundante `+ Nova pelada` some (substituído pelo `+` da barra inferior) e a data do ingresso (`Qui, 05 nov`) mantém linha única acima do horário.

## 11. Gráficos

Recharts via `components/ui/chart.tsx`; usos atuais: `PlayerHistoryDialog`, `RevenueChart`, `PerformanceCard`, `EvolutionChart`.

- Linha de 1,5 px (`strokeWidth={1.5}`), `type="monotone"`, cor `var(--color-<key>)` vinda de `--chart-1` / `--chart-2` / `--chart-3` (sem tokens novos).
- **Sem área** e sem gradiente de preenchimento.
- Ponto só no ativo: r 4, preenchido com a cor da série e anel de 2 px na cor do card.
- Grade só vertical (`horizontal={false}`), `stroke` `hsl(var(--border))` com 60% de opacidade.
- Eixos sem linha e sem tick mark; ticks em `text-caption` `muted-foreground`.
- Tooltip `variant="pill"`, com avatar quando o ponto é de um jogador.
- O gráfico fica num `Card variant="inset" tone="neutral"`.
- Regra 27 do frontend continua: uma fonte de cor para config e dados.

## 12. Mapa de telas e fatias

Todas as rotas de `App.tsx` (ver [routing.md](../../client/docs/routing.md)). Uma PR por fatia, contra `feat/clean-glass`. Telas do app usam a **impeccable**; landing e páginas públicas usam a **design-taste-frontend** (uma skill primária por superfície, como manda o [agent-workflow.md](../agent-workflow.md)).

| # | Fatia | Rotas / escopo | Fidelidade | Skill |
|---|---|---|---|---|
| 1 | **Fundação** | dark-only + tokens Volt/Âmbar/Esmeralda (canvas, frame, card, sombras, raios, alfa), remoção do modo claro (`useTheme` / tema único), Geist + fallback + preload, escala + `FONT_SIZES`, `contrast.ts` com alfa e pares dark-only, `components/ui` (seção 10: `ghost` sublinhado, `Badge` borda fina, `Tabs` sublinhado, overlays `--pop`, movimento 7.1) | **Pixel-perfect** (protótipo) | impeccable |
| 2 | **App shell** | canvas neutro, moldura fixa `md:h-dvh` com `clip-path` + rolagem interna (`ScrollToTop`/`useScrollToHash`), sidebar integrada recolhível (`248/48 px`, logo ↔ toggle no hover, sublinhado recolhido), `AppHeader` cápsula flutuante + abas sublinhadas + popover de Convites (*Decision Inbox*) + sino/engrenagem/usuário, `MobileHeader`, `BottomTabBar`, `PeladaAreaTabs`, `PageContainer`, medição de performance (seção 7) | **Pixel-perfect** (protótipo) | impeccable |
| 3 | Início | `/home` (**pixel-perfect**: faixa *Vezes campeão* + gráfico linha dupla, par gêmeo *Próxima sessão* + *Última sessão*, *Minhas peladas* em grade *Capa*, `StatValue`); `/peladas`, `/notificacoes` (design system) | **Pixel-perfect** (`/home`) + Design system | impeccable |
| 4 | Pelada I | `/pelada/:id` (visão geral, banner), `/sessoes`, `/membros`, `/convites`, `/chat` | Design system | impeccable |
| 5 | Pelada II | `/ranking` (**pixel-perfect**: ações responsivas, pódio top 3 + tabela fixa `J V G A`); histórico, comparação, presença, `/premios`, gráficos (design system) | **Pixel-perfect** (`/ranking`) + Design system | impeccable |
| 6 | Sessão | `/daily/:id`: presença, times, resultados ao vivo, resumo final | Design system | impeccable |
| 7 | Financeiro | `/financeiro`, `/financeiro/:listId`, `/financeiro/:listId/paguei` | Design system | impeccable |
| 8 | Conta e gestão | `/profile/:id`, `/settings` (sem `AppearanceCard` de troca claro/escuro), `/pelada/:id/settings`, `/pelada/:id/assinatura` | Design system | impeccable |
| 9 | Admin | `/admin`, `/admin/peladas`, `/admin/peladas/:id`, `/admin/pagamentos`, `/admin/usuarios` | Design system | impeccable |
| 10 | Auth e fluxos públicos | `/auth` (`AuthLayout`, painel do app), `/forgot-password`, `/reset-password`, `/verification-email`, `/verify-email`, `/notifications/unsubscribe`, `/join/:token`, `/invitations/:id`, 404 | Design system | design-taste-frontend |
| 11 | Instalar e legal | `/instalar`, `/termos`, `/privacidade` | Design system | design-taste-frontend |
| 12 | **Landing** | `/`: mesmas seções e ordem (hero, dia de jogo, sorteio, vitrine, galeria, preços, FAQ, fechamento, rodapé); os capítulos chapados (`bg-brand`, `bg-highlight`, `bg-night`) viram superfícies calmas sobre o canvas, cor só onde tem significado; títulos em Geist, numerais em Barlow; fotos reais e conteúdo atuais, sem inventar números ou depoimentos ([PRODUCT.md](../../PRODUCT.md)); medição de performance. A fatia 14 revisa a cor, a tipografia de exibição e o movimento da landing. | Design system | design-taste-frontend |
| 13 | Limpeza | remove `rounded-tile` / `rounded-hero`, `overline`, `chapter` / `poster`, sombras antigas, variantes sem uso e a pasta temporária `docs/plans/clean-glass-prototype/`; nenhum pixel do app deve mudar | — | — |
| 14 | Landing: retomar conceitos da versão anterior | `/`: capítulos em Volt, Âmbar e noite, títulos de exibição, abertura do hero e revelação em cascata. Mantém o conteúdo, a navegação e os refinamentos de acessibilidade da fatia 12. | Referência `211c5fa` e decisão de 2026-12-03 (seção 7.1) | design-taste-frontend |
| 15 | Landing no formato da versão do dev | `/`: círculo do hero recortado pela viewport, quatro etapas de dia de jogo, galeria no capítulo Âmbar, fechamento Volt e rodapé de ponta a ponta. Mantém Geist no texto corrido, acessibilidade, fotos, preços e FAQ da Clean Glass. | `32d0691` com a paleta Clean Glass (2026-12-03) | design-taste-frontend |
| — | Integração | PR `feat/clean-glass` → `dev` | — | — |

Ordem: 1 e 2 primeiro (nessa ordem); 3 a 12 podem vir em qualquer ordem depois da 2, mas 10–12 não dependem do shell e podem andar em paralelo à 3–9; a 13 encerra a migração inicial e as fatias 14 e 15 aplicam as revisões do dono à landing.

Nas fatias da migração inicial, as telas trocam os títulos de Barlow por Geist, os `rounded-tile` / `rounded-hero` pelos nomes novos, os cards de KPI pela linha de KPIs e as listas com divisória pelo `Item`.

## 13. Snapshots visuais (Playwright)

| Fatia | O que muda em `e2e/` |
|---|---|
| 1 | remoção dos 2 projetos claros em `e2e/` (ficam **2 projetos: mobile-dark e desktop-dark**, metade dos PNGs) + regeneração completa com Dark-only + Volt, Geist, raios, cards, badges e overlays |
| 2 | todas as páginas privadas, "sidebar collapsed", o menu "+" e o chat |
| 3–12 | só os PNGs das rotas da fatia (os listados no `pages` de `visual.spec.ts` para elas, mais dialogs da fatia) |
| 13 | nenhum (se mudar, a limpeza alterou algo que não devia) |
| 15 | apenas `landing.png` nos dois projetos |

- Snapshots regenerados só no Docker (`e2e/docker.sh`, `bun run test:visual:update`), revisados no diff da PR.
- O `threshold` 0.02 e `maxDiffPixels` 50 continuam; o blur é determinístico no Chromium do container.
- Se o fallback opaco precisar de cobertura, uma página entra num teste com `prefers-reduced-transparency` emulado (fatia 1).
- Cada fatia roda `/validar-ui` nas suas rotas (375 / 1280, tema escuro único) antes de ser dada como pronta.

## 14. Documentos a atualizar por fatia

| Fatia | Documentos |
|---|---|
| 1 | [design-system.md](../../client/docs/design-system.md): tokens novos (canvas, frame, alfa), raios, sombras por tema, tipografia (Geist, escala, regra 3 nova do Barlow), exceção temporária à regra 4, variantes novas, `item`; [PRODUCT.md](../../PRODUCT.md) "Brand Commitments": a identidade passa a ser **Clean Glass** (esta spec), que substitui o visual Sport-Tech e mantém cores e Barlow; [agent-workflow.md](../agent-workflow.md): "Inter + Barlow Condensed" → "Geist + Barlow Condensed" e "refinement of the incumbent Sport-Tech identity" → Clean Glass; [stack.md](../../client/docs/stack.md) se citar o Inter (a linha desta spec no [docs/README.md](../README.md) já entrou com a própria spec) |
| 2 | [navigation.md](../../client/docs/navigation.md): regra 2 (abas de área no header a partir de md, `PeladaAreaTabs` abaixo), `PeladaPageHeader` sem seletor, sino e usuário no header, glass do mobile shell; [routing.md](../../client/docs/routing.md): "App shell" (moldura, `AppHeader`, sidebar sem sino e sem `UserMenu`); [performance.md](../../client/docs/performance.md): orçamento de blur |
| 3–11 | o que a fatia mudar nos documentos da tela (por exemplo, [finance.md](../../client/docs/finance.md) na 7) |
| 12 | design-system.md (tokens `night` / `paper` e tamanhos da landing, se mudarem) |
| 14 | design-system.md (tokens `night` / `paper`, tamanhos e movimento exclusivos da landing) |
| 15 | design-system.md (composição em largura cheia) e performance.md (recorte, movimento e medição da landing) |
| 13 | design-system.md sem os nomes retirados; remover a exceção à regra 4; mover esta spec para "Design rationale" no `docs/README.md` |

## 15. Fora de escopo

Regras de negócio, busca global, trilho só de ícones sem opção expandida, mistura de bibliotecas de ícones fora do Hugeicons, modo claro (removido na fatia 1), implementação (esta PR só tem o documento). *Nota de API:* o card *Última sessão* na Home (fatia 3) precisa expor a última sessão finalizada do usuário (foto dos campeões, prêmios e resumo individual da noite) — se ainda não vier em `/peladas/my` ou endpoint dedicado, entra junto na fatia 3 com contrato de backend + frontend.

## 16. Riscos

| Risco | Mitigação |
|---|---|
| Churn de snapshots nas fatias 1 e 2 dificulta a revisão | fatias pequenas depois da 2; o revisor olha os PNGs por grupo de tela |
| Blur pesado em Android fraco | 3 camadas no máximo, raio ≤ 16 px no mobile, medição da seção 7 na fatia 2 |
| Texto ilegível sobre o translúcido | composição alfa no `contrast.test.ts` contra o pior fundo; fallback opaco |
| `backdrop-filter` vira bloco de contenção de `fixed` | blur num `::before` da moldura |
| Branch de integração longa conflita com `dev` | rebase semanal; fatias curtas |
| Hover sem divisórias some em telas ruins | foco visível obrigatório; fio fino nas tabelas largas |
| Geist com métricas diferentes mexe em layouts apertados a 375 px | fallback com métricas ajustadas; `/validar-ui` em toda fatia |
| Mudar padrões de `components/ui` quebra telas não migradas | fatia 1 revisa os usos com `className` que brigam com o padrão novo; telas migram logo depois |

## 17. Perguntas em aberto

- **Início, Ranking, shell, popover de Convites, paleta (Dark-only + Volt) e movimento:** fechados no protótipo histórico (implementação **pixel-perfect**, seção 2.1.1).
- As demais telas e dialogs do app (fatias 4, 6–9) derivam diretamente do design system dessas telas (seções 4–11), sem necessidade de protótipo prévio.
- **Landing:** composição definida pelo dono na fatia 15, com referência na versão do dev (`32d0691`) e paleta Clean Glass.
- Valores finais de alfa, blur e sombras são calibrados na fatia 1 com o `/validar-ui` e o `contrast.test.ts`; os números desta spec são o ponto de partida.
