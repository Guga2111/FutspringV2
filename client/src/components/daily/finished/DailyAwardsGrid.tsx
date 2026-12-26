import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { FlashIcon, HandHelpingIcon, PaintBrush01Icon, Target02Icon, ThumbsDownIcon } from "@hugeicons/core-free-icons"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Card } from "@/components/ui/card"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { cn } from "@/lib/utils"
import { bestStatLabel } from "@/utils/finishedSession"
import type { DailyDetail } from "@/types/daily"

interface AwardCardData {
  title: string
  icon: IconSvgElement
  // icon tile background + icon color (Artilheiro in Amber, Garçom in Volt, Puskás/Bola Murcha neutral)
  tone: string
  detailClass: string
  detail: string | null
  winnerIds: number[]
  winnerNames: string[]
}

function AwardCard({ award, daily }: { award: AwardCardData; daily: DailyDetail }) {
  const Icon = award.icon
  const players = new Map(daily.teams.flatMap((t) => t.players.map((p) => [p.id, p] as const)))
  const single = award.winnerIds.length === 1 ? players.get(award.winnerIds[0]) : undefined
  return (
    <Card className="flex flex-col gap-3.5 p-4 md:p-5">
      <div className="flex items-center gap-2.5">
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", award.tone)}>
          <HugeiconsIcon icon={Icon} className="size-4" strokeWidth={2.2} aria-hidden />
        </span>
        <h3 className="text-body font-semibold">{award.title}</h3>
        {award.detail && <span className={cn("ml-auto text-caption font-medium tabular-nums", award.detailClass)}>{award.detail}</span>}
      </div>
      {award.winnerNames.length === 0 ? (
        <span className="text-body-sm text-muted-foreground">Sem vencedor</span>
      ) : (
        <div className="flex items-center gap-2.5">
          {single ? (
            <PlayerAvatar
              userId={single.id}
              username={single.username}
              image={single.image}
              deleted={single.isDeleted}
              className="size-9 text-caption"
            />
          ) : (
            <Avatar className="size-9 shrink-0 text-caption">
              <AvatarFallback className="bg-avatar-fallback font-semibold">+{award.winnerNames.length}</AvatarFallback>
            </Avatar>
          )}
          <span className={cn("min-w-0 text-title font-semibold", single ? "truncate" : "break-words")} title={award.winnerNames.join(", ")}>
            {award.winnerNames.join(", ")}
          </span>
        </div>
      )}
    </Card>
  )
}

export function DailyAwardsGrid({ daily }: { daily: DailyDetail }) {
  const { award } = daily
  if (!award) return null
  const playmaker = daily.automaticAwards.find((row) => row.type === "PLAYMAKER")
  const cards: AwardCardData[] = [
    {
      title: "Artilheiro",
      icon: Target02Icon,
      tone: "bg-highlight-muted text-highlight-text",
      detailClass: "text-highlight-text",
      detail: bestStatLabel(daily.playerStats, award.artilheiroWinnerIds, "goals"),
      winnerIds: award.artilheiroWinnerIds,
      winnerNames: award.artilheiroWinnerNames,
    },
    {
      title: "Garçom",
      icon: HandHelpingIcon,
      tone: "bg-brand-muted text-brand-text",
      detailClass: "text-brand-text",
      detail: bestStatLabel(daily.playerStats, award.garcomWinnerIds, "assists"),
      winnerIds: award.garcomWinnerIds,
      winnerNames: award.garcomWinnerNames,
    },
    {
      title: "Puskás",
      icon: PaintBrush01Icon,
      tone: "bg-card-elevated text-foreground",
      detailClass: "text-muted-foreground",
      detail: "gol mais bonito",
      winnerIds: award.puskasWinnerIds,
      winnerNames: award.puskasWinnerNames,
    },
    {
      title: "Bola Murcha",
      icon: ThumbsDownIcon,
      tone: "bg-card-elevated text-muted-foreground",
      detailClass: "text-muted-foreground",
      detail: "votação",
      winnerIds: award.wiltballWinnerIds,
      winnerNames: award.wiltballWinnerNames,
    },
  ]
  if (playmaker) {
    const names = new Map(daily.teams.flatMap((team) => team.players.map((player) => [player.id, player.username])))
    cards.splice(2, 0, {
      title: "Playmaker",
      icon: FlashIcon,
      tone: "bg-brand-muted text-brand-text",
      detailClass: "text-brand-text",
      detail: playmaker.score > 0 ? `${playmaker.score} G+A` : null,
      winnerIds: playmaker.winnerIds,
      winnerNames: playmaker.winnerIds.flatMap((id) => names.get(id) ?? []),
    })
  }
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-heading font-medium md:text-heading-lg">Prêmios</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5">
        {cards.map((card) => (
          <AwardCard key={card.title} award={card} daily={daily} />
        ))}
      </div>
    </section>
  )
}
