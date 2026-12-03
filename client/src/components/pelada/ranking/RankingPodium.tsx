import { HugeiconsIcon } from "@hugeicons/react"
import { TrophyIcon } from "@hugeicons/core-free-icons"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { cn } from "@/lib/utils"
import type { RankingDTO } from "@/types/daily"
import { RANKING_COLUMNS, statUnit, type RankingCol } from "@/utils/rank"

// 1st in the middle in Amber and tallest, 2nd on the left in silver, 3rd on the right in bronze
const PLACES = [
  {
    column: "col-start-2",
    avatar: "size-[72px] text-[21px]",
    base: "h-[120px] bg-highlight text-highlight-foreground md:h-[150px]",
  },
  {
    column: "col-start-1",
    avatar: "size-14 text-[17px]",
    base: "h-[88px] bg-card-elevated text-silver md:h-[110px]",
  },
  {
    column: "col-start-3",
    avatar: "size-14 text-[17px]",
    base: "h-16 bg-card-elevated text-bronze md:h-20",
  },
] as const

// The three best in the sorted stat (sorting the table by another column changes the podium)
export function RankingPodium({ podium, col }: { podium: RankingDTO[]; col: RankingCol }) {
  const label = RANKING_COLUMNS.find((c) => c.col === col)?.label.toLowerCase() ?? ""
  return (
    <ol aria-label={`Pódio de ${label}`} className="mx-auto grid w-full grid-cols-3 items-end gap-2 md:max-w-[640px] md:gap-4">
      {podium.map((player, index) => {
        const place = PLACES[index]
        const value = player[col]
        return (
          <li key={player.userId} className={cn("row-start-1 flex min-w-0 flex-col items-center gap-2", place.column)}>
            <div className="flex w-full min-w-0 flex-col items-center gap-1.5 text-center">
              {index === 0 && <HugeiconsIcon icon={TrophyIcon} className="h-[25px] w-5 text-highlight-text" aria-hidden />}
              <PlayerAvatar userId={player.userId} username={player.username} image={player.userImage} className={cn("ring-2 ring-card", place.avatar)} />
              <span className="max-w-full truncate text-body font-semibold">{player.username}</span>
              <span className="flex items-baseline gap-1">
                <span className="font-display text-display leading-none tabular-nums">{value}</span>
                <span className="text-caption text-muted-foreground">{statUnit(col, value)}</span>
              </span>
            </div>
            <div className={cn("grid w-full justify-items-center rounded-[16px_16px_6px_6px] pt-2.5", place.base)}>
              <span className="font-display text-display leading-none">
                {index + 1}º<span className="sr-only"> lugar</span>
              </span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
