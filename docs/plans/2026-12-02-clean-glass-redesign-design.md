# Redesign "Clean Glass" do Futspring

Status: aprovado pelo dono em 2026-12-02 (seções 1, 2 e 3 e o detalhamento do mobile, no chat). Só especificação: nenhum código, token ou tela muda nesta PR.

Origem: task Oriens #189. O app hoje parece genérico (componentes, paddings, tipografia, organização das páginas). Este documento define a direção visual nova, as decisões de fundação e a ordem de migração em fatias, uma PR por fatia.

## 1. Resumo

O Futspring sai do visual "Sport-Tech" (cards com borda, títulos em Barlow Condensed, capítulos de cor chapada na landing) para um **clean glass**: fundo de página suave com gradiente, o app dentro de uma moldura translúcida a partir de md, cards opacos sem borda e com sombra quase invisível, sub-cards tingidos pela cor do significado, listas leves sem divisórias, gráficos de linha fina, hierarquia por tamanho e peso, sem caixa alta. Clima calmo, arejado, premium; cor só onde há significado.

Ficam: as três cores da marca com os papéis atuais (Electric Blue `#0799D5` = `--brand`, Midnight, Cantaloupe `#FF7356` = `--highlight`), o Barlow Condensed para números e placares, o modo escuro (com glass próprio sobre Midnight) e todo o comportamento das telas e da navegação mobile.

Muda: fonte de texto (Inter → Geist), escala tipográfica, raios, sombras, superfícies, espaçamento, densidade, o header do desktop, a anatomia dos componentes de `components/ui` e o layout interno das páginas, incluindo landing e páginas públicas.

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

### 2.2 Decisões fixas (não reabrir)

| Tema | Decisão |
|---|---|
| Cores | Só Electric Blue (`--brand`), Midnight/preto e Cantaloupe (`--highlight`), com os papéis atuais. Tokens de feedback (`success`, `warning`, `destructive`, `info`, `gold`) continuam como estão |
| Barlow Condensed | Fica (`font-display`) para placares, números grandes e numerais da landing |
| Escopo | App, landing, auth, `/instalar` e páginas legais |
| Modo escuro | Mantido, com glass próprio sobre Midnight (não é a inversão do claro) |

### 2.3 Decisões do brainstorming

| # | Pergunta | Escolha | Por quê |
|---|---|---|---|
| 1 | Fonte de texto | **Geist** | Grotesca limpa e premium, variável, bons `tabular-nums`, auto-hospedável (`@fontsource-variable/geist` 5.3.0, OFL-1.1); a mais próxima do título da referência. O Inter fazia parte da sensação de genérico |
| 2 | Navegação desktop | **Manter a sidebar atual, restilizada em glass** (sem trilho de ícones) | A lista "Minhas peladas" com a próxima sessão é útil e já existe; um trilho só de ícones esconderia essa informação |
| 3 | Abas no header | **Dentro de uma pelada, as abas centralizadas são as áreas** | Substitui o `PeladaAreaSelect` (um `Select` escondia as áreas); o mobile continua com `PeladaAreaTabs` |
| 4 | Intensidade do glass | **Contido**: blur só na moldura, header, barra de abas mobile e overlays; cards opacos | Contraste exato e rolagem leve no celular |
| 5 | Moldura | **A partir de md**; abaixo de md, tela cheia sem moldura | No celular a moldura só gasta largura |
| 6 | Landing | **Reconstruir no clean glass** mantendo ordem e conteúdo das seções | Os capítulos de cor chapada brigam com o clima calmo |
| 7 | Estratégia de código | **Retemperar no lugar, numa branch de integração** | Ver a seção 3 |
| 8 | Busca em pílula | **Só como estilo das buscas que já existem**, nada no header | O app não tem busca global; um campo no header que não faz nada seria UI falsa. Busca global, se vier, é outra spec |
| 9 | Barra de abas mobile | **Cápsula em vidro** | Revoga a "cápsula sólida" de 2026-11-17; contraste garantido pela seção 6 |
| 10 | Índice da spec | **Linha em "Open planning" do `docs/README.md` nesta mesma PR** | A PR de spec fica completa; decisão do dono, fora do escopo de escrita original da task |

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

Regra nova (substitui a regra 3 do design system): **Barlow Condensed só para números e placares, a partir de 24 px**. Abaixo disso a condensada briga com a Geist. Títulos de texto sempre na Geist.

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
- `overline` (11 px, caixa alta), `chapter` e `poster` (landing) são retirados na fatia 13; `wordmark` fica a critério da fatia 12.
- `PageHeader` passa a renderizar o h1 em `text-page md:text-page-lg font-medium` (Geist).

## 5. Superfícies

### 5.1 Camadas

| Camada | Token(s) | Claro | Escuro | Onde |
|---|---|---|---|---|
| **Canvas** (fundo da página) | `--canvas-from`, `--canvas-to` + classe `.bg-canvas` | gradiente frio neutro off-white → mist, com halo radial de Electric Blue a ~4% no canto superior | Midnight `#09090C` → midnight-900, halo azul a ~6% | `body` em todas as larguras |
| **Fundo sólido** | `--background` (mantido) | mist | Midnight | piso do contraste, `<meta name="theme-color">`, fallback |
| **Moldura** | `--frame`, `--frame-alpha`, `--frame-solid` | branco a 60% + blur 24 px + fio interno branco a 70% | surface-800 a 65% + blur 24 px + fio branco a 6% no topo | painel do app a partir de md; header sticky; cápsula de abas mobile; overlays |
| **Card** | `--card` (retemperado) | branco **opaco** | surface-750 **opaco** | cards de conteúdo |
| **Sub-card tingido** | reaproveita `card-elevated`, `brand-muted`, `success-muted`, `highlight-muted` | tons claros atuais | tons escuros atuais | dentro de cards: entradas (success), saídas/info (brand), conquista (highlight), fundo de gráfico (neutro) |

Os cards são opacos de propósito: o contraste do texto fica exato, e o blur não se multiplica por card. O efeito glass vem da moldura translúcida sobre o canvas e da diferença sutil entre moldura e card.

Os tokens continuam triplets HSL puros; a translucidez usa um token numérico separado (`--frame-alpha`), aplicado como `hsl(var(--frame) / var(--frame-alpha))` numa classe `.bg-frame` em `index.css`.

### 5.2 Raios

| Nome | Valor | Uso | Substitui |
|---|---|---|---|
| `rounded-frame` | 28 px | moldura do app, topo de bottom sheets, dialogs | — |
| `rounded-card` | 20 px (< md) / 24 px (md+) | cards | `rounded-hero` (18) e o `rounded-lg` do `Card` |
| `rounded-inset` | 18 px | sub-cards, linhas de lista com hover (12 px nas linhas) | `rounded-tile` (14) nos sub-cards |
| `rounded-control` | 14 px | `Input`, `Select`, `Textarea` | `rounded-md` dos controles |
| `rounded-full` | — | botões (mantido), busca em pílula, badges, tooltip de gráfico | — |

Transição: na fatia 1, `tile` passa a valer 18 px e `hero` 24 px, para o app todo já mudar; cada fatia de tela renomeia os usos (`rounded-tile` está em 56 arquivos, `rounded-hero` em 13) e a fatia 13 remove os nomes antigos.

### 5.3 Sombras e bordas

- As sombras viram variáveis CSS por tema (`--shadow-card`, `--shadow-frame`, `--shadow-menu`, `--shadow-dialog`, `--shadow-fab`), mapeadas em `boxShadow` do Tailwind. As atuais (45–60% de preto) são pesadas demais no claro.
  - Claro: sombras longas e de baixa opacidade, tingidas de slate (por exemplo, card: `0 1px 2px rgb(15 23 42 / 0.04), 0 12px 32px -16px rgb(15 23 42 / 0.10)`; valores finais na fatia 1, aprovados no `/validar-ui`).
  - Escuro: quase sem sombra; a separação vem de um fio `inset 0 1px 0 rgb(255 255 255 / 0.04)` e da diferença de luminosidade.
- `Card` perde a borda. Divisórias decorativas (`--border`) só onde a leitura pede (tabelas largas).
- `--input` mantém a borda de 3:1 contra as superfícies (WCAG 1.4.11): a acessibilidade vence a referência.

## 6. Acessibilidade e fallback

- **Onde há translucidez:** só moldura, header sticky, cápsula de abas mobile, `MobileHeader` (depois de rolar) e overlays (`Popover`, `DropdownMenu`, `Command`, `Dialog`, `Sheet`, `Drawer`, `Tooltip`).
- **Fallback opaco:** com `@supports not (backdrop-filter: blur(1px))` ou `@media (prefers-reduced-transparency: reduce)`, essas camadas usam `--frame-solid` (opaco, mesma família de cor). O `-webkit-backdrop-filter` sai do autoprefixer.
- **Contraste medido contra o pior fundo:** `src/lib/contrast.ts` ganha composição alfa (camada `frame` com `--frame-alpha` sobre um fundo). Cada par de texto sobre a moldura é verificado sobre **as duas paradas** do canvas (`canvas-from`, `canvas-to`) e sobre `--frame-solid`, nos dois temas. O halo da marca é tênue o bastante para ficar entre as paradas; se a fatia 1 o tornar mais forte, a cor do halo entra como terceira parada no teste.
- **Pares novos em `contrast.test.ts`** (4.5:1 texto, 3:1 UI): `foreground`, `muted-foreground`, `brand-text`, `highlight-text` sobre `frame` (composto) e sobre `frame-solid`; `foreground` / `muted-foreground` sobre `canvas-from` e `canvas-to`; `primary-foreground` sobre `primary` no tooltip em pílula (já existe); `ring` sobre `frame`; `brand-foreground` sobre `brand` no contador do sino (já existe).
- **Foco visível obrigatório:** o hover suave sem divisórias some em telas ruins, então todo item interativo de lista e aba de texto tem `focus-visible:ring-2 ring-ring`.
- **Rótulos sem caixa alta** e com 12 px no mínimo, em `muted-foreground` (já passa 4.5:1 nos dois temas).
- **Bloco de contenção:** `backdrop-filter` num elemento faz dele o bloco de contenção dos descendentes `position: fixed` (o botão do chat, `SelectionBar`). Por isso o blur da moldura vai num `::before` absoluto atrás do conteúdo, nunca no elemento que contém a página. Overlays já são portais no `body`.
- O bloco global de `prefers-reduced-motion` continua; o vidro do `MobileHeader` aparece sem transição nesse modo.

## 7. Performance no mobile

- No máximo **3 camadas de blur visíveis ao mesmo tempo**: desktop = moldura + header + um overlay; mobile = `MobileHeader` + cápsula de abas + uma folha aberta.
- **Nunca** blur em card, linha de lista, avatar ou item repetido.
- Raio do blur ≤ 24 px no desktop e ≤ 16 px abaixo de md.
- **Como medir (fatia 2, repetido na fatia 12 para a landing):** trace com playwright-cli a 375 px, CPU 4× mais lenta, rolando `/home` e `/pelada/1/ranking` do começo ao fim, comparado com a mesma medição em `dev`. Aceite: nenhum long animation frame novo acima de 50 ms e tempo médio de frame no máximo 10% pior. O resultado vai na descrição da PR.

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

- **Canvas** na tela toda; **moldura** com `rounded-frame` e margem de 12/16 px. A página rola a janela e a moldura cresce com o conteúdo (sem scroll interno), então `ScrollToTop`, restauração de rolagem e links com hash (`useScrollToHash`) não mudam.
- **Sidebar atual mantida** (264 / 64 px, colapsável, estado em `localStorage.sidebar_open`), agora transparente sobre a moldura, sem borda; item ativo com fundo suave arredondado. Ficam o logo, "Início" (com o contador de convites) e "Minhas peladas" com o "+".
- **Header novo `AppHeader`** (sticky no topo da coluna de conteúdo, glass):
  - **Esquerda, contexto:** numa pelada, avatar + nome da pelada (link para a visão geral); fora dela, o breadcrumb atual (`/settings`, `/admin/**`, perfil).
  - **Centro:** dentro de uma pelada, as **abas das áreas** (Visão geral · Sessões · Membros · Ranking · Prêmios · Mais ▾ com Financeiro, Convites, Configurações, Assinatura), respeitando `visibleAreas(role)` e `access`. São links de rota com `aria-current="page"` (não Tabs do shadcn). Fora da pelada, o centro fica vazio.
  - **Direita:** o sino com contador (sai do topo da sidebar), a engrenagem da pelada para admins (→ `/pelada/:id/settings`, como no mobile) e o avatar do `UserMenu` (sai do rodapé da sidebar, com os mesmos itens).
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
| `MobileHeader` | `bg-card` sólido com `border-b`, 56 px | mesma barra de 56 px (←, título, ações), **transparente no topo da página e em vidro com blur ao rolar** (mesmo gatilho do título grande), sem linha; botões de ícone viram círculos glass de 40 px; o logo no Início continua |
| `BottomTabBar` | cápsula `bg-card` com `shadow-fab` pesada | mesma cápsula, tamanho, 5 itens e "+" azul, **em vidro** com sombra suave; aba ativa com fundo arredondado e `brand-text`; contador de Avisos azul. Decisão do dono (2.3, item 9): revoga a escolha de "cápsula sólida" do [floating mobile navigation](2026-11-17-floating-mobile-navigation-design.md), com o contraste garantido pela seção 6 |
| Título da página | Barlow `text-heading-lg` | Geist 500, 28 px (`text-page`), sem caixa alta; numa pelada, o avatar da pelada ao lado do nome |
| KPIs (Início "Seus números", perfil, visão geral, financeiro) | cada número num card, em grade | KPI principal em Barlow 32 px sob o título; secundários numa grade de 2 colunas com ícone pequeno, valor Geist 18 px tabular e rótulo cinza de 12 px, **sem card**; seletor de período em pílula |
| `PeladaAreaTabs` | faixa sublinhada Geral · Sessões · Membros · Ranking · Mais | os mesmos 5 controles em "aba de texto" (ativa em `foreground` 500, demais em `muted-foreground`, sem sublinhado); o "Mais" abre o mesmo menu; mesmo estilo das abas do header desktop |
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
| `Tabs` | `variant="text"` em `tabs-variants.ts`: só texto, ativa em `text-foreground font-medium`, demais em `muted-foreground`, sem fundo nem sublinhado, foco com anel; `size` `body` (padrão) e `heading` (abas de card, "Transferências / Próximas"). Exportar também a classe para as abas de rota do header e da `PeladaAreaTabs` | `default`, `pill` e `underline` continuam; `underline` pode sair na fatia 13 se nada mais usar |
| `Button` | `variant="glass"` (fundo `frame`, para ícones do header e do `MobileHeader`); `size="icon-sm"` (36 px). Pílula mantida | aditivo |
| `Badge` | `variant="soft"` com `tone` (neutral, brand, highlight, success); contador do sino em `brand` | aditivo |
| `Input` | raio `control` (14 px); busca em pílula: verificar `input-group` no registry; se não servir, `SearchInput` em `components/ui` (ícone de lupa, `rounded-full`, `bg-muted`, 40 px, `aria-label` em pt-BR) | raio muda; API igual |
| Linha de lista | adicionar o **`item`** do registry shadcn (`Item`, `ItemMedia`, `ItemContent`, `ItemTitle`, `ItemDescription`, `ItemActions`, `ItemGroup`) com variante de hover `bg-row-hover rounded-xl` e sem separador; rótulo de grupo em `text-label text-muted-foreground` | novo |
| `Table` | linhas com fio fino (`border/60`), cabeçalho sem fundo, `text-label` | estilo muda; API igual |
| Overlays (`Popover`, `DropdownMenu`, `Command`, `Dialog`, `Sheet`, `Drawer`, `Tooltip`) | fundo `frame` com blur e fallback, `rounded-frame` (dialog) / `rounded-card` (popover, menu), sombras novas | estilo muda; API igual |
| `chart` | `ChartTooltipContent` ganha `variant="pill"`: pílula escura (`bg-primary text-primary-foreground`), avatar opcional, valor `tabular-nums` | aditivo; `formatValue` continua |

Composição compartilhada em `components/` (não em `ui`): `StatValue` (ícone pequeno + valor `text-stat` + rótulo `text-label`) para as linhas de KPI secundários, criado na fatia 3 se nenhum componente atual servir.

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

| # | Fatia | Rotas / escopo | Skill |
|---|---|---|---|
| 1 | **Fundação** | tokens (canvas, frame, card, sombras, raios, alfa), Geist + fallback + preload, escala + `FONT_SIZES`, `contrast.ts` com alfa e pares novos, `components/ui` (seção 10), overlays em glass | impeccable |
| 2 | **App shell** | canvas, moldura, sidebar glass, `AppHeader` + abas de área + sino/engrenagem/usuário, `PeladaPageHeader` sem seletor, `MobileHeader`, `BottomTabBar`, `PeladaAreaTabs`, `PageContainer`, medição de performance (seção 7) | impeccable |
| 3 | Início | `/home`, `/peladas`, `/notificacoes`; `StatValue` | impeccable |
| 4 | Pelada I | `/pelada/:id` (visão geral, banner), `/sessoes`, `/membros`, `/convites`, `/chat` | impeccable |
| 5 | Pelada II | `/ranking` (histórico, comparação, presença), `/premios`, gráficos | impeccable |
| 6 | Sessão | `/daily/:id`: presença, times, resultados ao vivo, resumo final | impeccable |
| 7 | Financeiro | `/financeiro`, `/financeiro/:listId`, `/financeiro/:listId/paguei` | impeccable |
| 8 | Conta e gestão | `/profile/:id`, `/settings`, `/pelada/:id/settings`, `/pelada/:id/assinatura` | impeccable |
| 9 | Admin | `/admin`, `/admin/peladas`, `/admin/peladas/:id`, `/admin/pagamentos`, `/admin/usuarios` | impeccable |
| 10 | Auth e fluxos públicos | `/auth` (`AuthLayout`, painel do app), `/forgot-password`, `/reset-password`, `/verification-email`, `/verify-email`, `/notifications/unsubscribe`, `/join/:token`, `/invitations/:id`, 404 | design-taste-frontend |
| 11 | Instalar e legal | `/instalar`, `/termos`, `/privacidade` | design-taste-frontend |
| 12 | **Landing** | `/`: mesmas seções e ordem (hero, dia de jogo, sorteio, vitrine, galeria, preços, FAQ, fechamento, rodapé); os capítulos chapados (`bg-brand`, `bg-highlight`, `bg-night`) viram superfícies calmas sobre o canvas, cor só onde tem significado; títulos em Geist, numerais em Barlow; fotos reais e conteúdo atuais, sem inventar números ou depoimentos ([PRODUCT.md](../../PRODUCT.md)); medição de performance | design-taste-frontend |
| 13 | Limpeza | remove `rounded-tile` / `rounded-hero`, `overline`, `chapter` / `poster`, sombras antigas, variantes sem uso; nenhum pixel deve mudar | — |
| — | Integração | PR `feat/clean-glass` → `dev` | — |

Ordem: 1 e 2 primeiro (nessa ordem); 3 a 12 podem vir em qualquer ordem depois da 2, mas 10–12 não dependem do shell e podem andar em paralelo à 3–9; a 13 por último.

Cada fatia de tela também troca os títulos de Barlow por Geist, os `rounded-tile` / `rounded-hero` pelos nomes novos, os cards de KPI pela linha de KPIs e as listas com divisória pelo `Item`.

## 13. Snapshots visuais (Playwright)

| Fatia | O que muda em `e2e/` |
|---|---|
| 1 | praticamente todos os PNGs dos quatro projetos (mobile/desktop × claro/escuro): fonte, raios, cards, overlays |
| 2 | todas as páginas privadas, "sidebar collapsed", o menu "+" e o chat |
| 3–12 | só os PNGs das rotas da fatia (os listados no `pages` de `visual.spec.ts` para elas, mais dialogs da fatia) |
| 13 | nenhum (se mudar, a limpeza alterou algo que não devia) |

- Snapshots regenerados só no Docker (`e2e/docker.sh`, `bun run test:visual:update`), revisados no diff da PR.
- O `threshold` 0.02 e `maxDiffPixels` 50 continuam; o blur é determinístico no Chromium do container.
- Se o fallback opaco precisar de cobertura, uma página entra num teste com `prefers-reduced-transparency` emulado (fatia 1).
- Cada fatia roda `/validar-ui` nas suas rotas (375 / 1280 × claro / escuro) antes de ser dada como pronta.

## 14. Documentos a atualizar por fatia

| Fatia | Documentos |
|---|---|
| 1 | [design-system.md](../../client/docs/design-system.md): tokens novos (canvas, frame, alfa), raios, sombras por tema, tipografia (Geist, escala, regra 3 nova do Barlow), exceção temporária à regra 4, variantes novas, `item`; [PRODUCT.md](../../PRODUCT.md) "Brand Commitments": a identidade passa a ser **Clean Glass** (esta spec), que substitui o visual Sport-Tech e mantém cores e Barlow; [agent-workflow.md](../agent-workflow.md): "Inter + Barlow Condensed" → "Geist + Barlow Condensed" e "refinement of the incumbent Sport-Tech identity" → Clean Glass; [stack.md](../../client/docs/stack.md) se citar o Inter (a linha desta spec no [docs/README.md](../README.md) já entrou com a própria spec) |
| 2 | [navigation.md](../../client/docs/navigation.md): regra 2 (abas de área no header a partir de md, `PeladaAreaTabs` abaixo), `PeladaPageHeader` sem seletor, sino e usuário no header, glass do mobile shell; [routing.md](../../client/docs/routing.md): "App shell" (moldura, `AppHeader`, sidebar sem sino e sem `UserMenu`); [performance.md](../../client/docs/performance.md): orçamento de blur |
| 3–11 | o que a fatia mudar nos documentos da tela (por exemplo, [finance.md](../../client/docs/finance.md) na 7) |
| 12 | design-system.md (tokens `night` / `paper` e tamanhos da landing, se mudarem) |
| 13 | design-system.md sem os nomes retirados; remover a exceção à regra 4; mover esta spec para "Design rationale" no `docs/README.md` |

## 15. Fora de escopo

Backend, API, regras de negócio, mudança das cores da marca, busca global, trilho de ícones, ícones novos fora do Hugeicons, implementação (esta PR só tem o documento).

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

- As outras inspirações que o dono ia mandar ainda não chegaram; entram na fatia da tela correspondente.
- A direção exata da landing (composição das seções, uso do halo e das fotos) sai da rodada da design-taste-frontend na fatia 12, dentro das regras desta spec.
- Valores finais de alfa, blur e sombras são calibrados na fatia 1 com o `/validar-ui` e o `contrast.test.ts`; os números desta spec são o ponto de partida.
