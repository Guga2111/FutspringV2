import { useState } from "react"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { ArrowDown01Icon, ChampionIcon, HandHelpingIcon, PaintBrush01Icon, Target02Icon, ThumbsDownIcon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Item, ItemActions, ItemContent, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { cn } from "@/lib/utils"
import type { AwardCategory, AwardWinner, PeladaAwards } from "@/types/pelada"
import { rankStyle } from "@/utils/rank"

// Per category type (AwardsService): its icon and the colour of its leader. Artilheiro in Amber (goals),
// Garçom in Volt (assists), Puskás and Bola Murcha neutral, as in the Home's "Prêmios da noite"
const CATEGORY_STYLE: Record<string, { icon: IconSvgElement; tone: "highlight" | "brand" | "neutral"; text: string }> = {
  ARTILHEIRO: { icon: Target02Icon, tone: "highlight", text: "text-highlight-text" },
  GARCOM: { icon: HandHelpingIcon, tone: "brand", text: "text-brand-text" },
  PUSKAS: { icon: PaintBrush01Icon, tone: "neutral", text: "text-muted-foreground" },
  BOLA_MURCHA: { icon: ThumbsDownIcon, tone: "neutral", text: "text-muted-foreground" },
}
const DEFAULT_STYLE = { icon: ChampionIcon, tone: "neutral", text: "text-muted-foreground" } as const

// the two places under the leader stay on screen; the rest open with "Ver todos"
const VISIBLE_AFTER_LEADER = 2

function times(count: number) {
  return count === 1 ? "vez" : "vezes"
}

function LeaderRow({ winner, category }: { winner: AwardWinner; category: AwardCategory }) {
  const style = CATEGORY_STYLE[category.type] ?? DEFAULT_STYLE
  return (
    <Card variant="inset" tone={style.tone} className="flex items-center gap-3 p-3 md:p-3">
      <PlayerAvatar userId={winner.userId} username={winner.username} image={winner.userImage} className="size-10 text-[13px]" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body font-semibold">{winner.username}</span>
        <span className={cn("inline-flex items-center gap-1 text-caption font-medium", style.text)}>
          <HugeiconsIcon icon={ChampionIcon} className="size-3.5" aria-hidden />
          Líder
        </span>
      </div>
      <span className="flex shrink-0 items-baseline gap-1">
        <span className="text-stat font-medium tabular-nums">{winner.count}</span>
        <span className="text-caption text-muted-foreground">{times(winner.count)}</span>
      </span>
    </Card>
  )
}

function WinnerRow({ winner, place }: { winner: AwardWinner; place: number }) {
  const rank = rankStyle(place)
  return (
    <Item className="min-h-11 gap-3 px-3 py-1.5">
      <span className={cn("w-6 shrink-0 text-center text-body-sm tabular-nums", rank.className)}>{rank.label}</span>
      <ItemMedia>
        <PlayerAvatar userId={winner.userId} username={winner.username} image={winner.userImage} />
      </ItemMedia>
      <ItemContent>
        <ItemTitle className="truncate">{winner.username}</ItemTitle>
      </ItemContent>
      <ItemActions className="text-body-sm tabular-nums text-muted-foreground">
        {winner.count} {times(winner.count)}
      </ItemActions>
    </Item>
  )
}

function CategoryCard({ category }: { category: AwardCategory }) {
  const [open, setOpen] = useState(false)
  const style = CATEGORY_STYLE[category.type] ?? DEFAULT_STYLE
  const [leader, ...others] = category.topWinners
  const visible = others.slice(0, VISIBLE_AFTER_LEADER)
  const hidden = others.slice(VISIBLE_AFTER_LEADER)

  return (
    <Card className="flex flex-col gap-4 p-[var(--card-padding)]">
      <div className="flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-card-elevated text-foreground">
          <HugeiconsIcon icon={style.icon} className="size-4" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-title font-semibold">{category.name}</h2>
          <p className="text-body-sm text-muted-foreground">{category.description}</p>
        </div>
      </div>
      {!leader ? (
        <p className="text-body-sm text-muted-foreground">Ninguém ganhou ainda.</p>
      ) : (
        <Collapsible open={open} onOpenChange={setOpen} className="flex flex-col gap-1">
          <LeaderRow winner={leader} category={category} />
          {others.length > 0 && (
            <ItemGroup aria-label={`Outros vencedores de ${category.name}`}>
              {visible.map((winner, index) => (
                <WinnerRow key={winner.userId} winner={winner} place={index + 2} />
              ))}
              <CollapsibleContent className="flex flex-col">
                {hidden.map((winner, index) => (
                  <WinnerRow key={winner.userId} winner={winner} place={index + 2 + VISIBLE_AFTER_LEADER} />
                ))}
              </CollapsibleContent>
            </ItemGroup>
          )}
          {hidden.length > 0 && (
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="mt-1 self-center text-muted-foreground hover:text-foreground">
                {open ? "Mostrar menos" : `Ver todos (${category.topWinners.length})`}
                <HugeiconsIcon icon={ArrowDown01Icon} className={cn("size-3.5 transition-transform duration-150", open && "rotate-180")} aria-hidden />
              </Button>
            </CollapsibleTrigger>
          )}
        </Collapsible>
      )}
    </Card>
  )
}

export function AwardsTab({ awards }: { awards: PeladaAwards }) {
  return (
    <div className="grid gap-4 md:gap-5 lg:grid-cols-2">
      {awards.categories.map((category) => (
        <CategoryCard key={category.type} category={category} />
      ))}
    </div>
  )
}

export function AwardsSkeleton() {
  return (
    <div className="grid gap-4 md:gap-5 lg:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[236px] rounded-card" />
      ))}
    </div>
  )
}
