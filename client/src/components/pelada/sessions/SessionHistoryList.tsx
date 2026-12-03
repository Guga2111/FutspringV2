import { useImageUrl } from "@/hooks/useImageUrl"
import { useMemo } from "react"
import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon, GridViewIcon, LeftToRightListBulletIcon, UserGroupIcon } from "@hugeicons/core-free-icons"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { SessionGallery } from "@/components/pelada/sessions/SessionGallery"
import { useSessionsView, type SessionsView } from "@/components/pelada/hooks/useSessionsView"
import { DailyStatusBadge } from "@/components/daily/DailyStatusBadge"

import { parseLocalDate, weekdayShort } from "@/utils/dates"
import { formatLongDate, formatSessionMeta, groupDailiesByMonth } from "@/utils/sessions"
import type { DailyListItem } from "@/types/daily"

interface SessionHistoryListProps {
  dailies: DailyListItem[]
  isLoading: boolean
}

// Every session except the next one: grouped by month (list) or the finished ones as photos (gallery)
export function SessionHistoryList({ dailies, isLoading }: SessionHistoryListProps) {
  const [view, setView] = useSessionsView()
  const months = useMemo(() => groupDailiesByMonth(dailies), [dailies])
  const finishedCount = dailies.filter((d) => d.status === "FINISHED").length
  const countLabel =
    finishedCount === dailies.length
      ? `${finishedCount} ${finishedCount === 1 ? "sessão finalizada" : "sessões finalizadas"}`
      : `${dailies.length} ${dailies.length === 1 ? "sessão" : "sessões"}`

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="whitespace-nowrap text-heading font-medium md:text-heading-lg">
          Histórico <span className="text-body-sm font-normal text-muted-foreground">· {countLabel}</span>
        </h2>
        <div className="flex items-center gap-2">
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={view}
            onValueChange={(value) => value && setView(value as SessionsView)}
            aria-label="Modo de visualização"
            className="gap-0.5"
          >
            <ToggleGroupItem value="list" aria-label="Ver em lista" className="h-[34px] min-w-[34px] px-2">
              <HugeiconsIcon icon={LeftToRightListBulletIcon} />
            </ToggleGroupItem>
            <ToggleGroupItem value="gallery" aria-label="Ver em galeria" className="h-[34px] min-w-[34px] px-2">
              <HugeiconsIcon icon={GridViewIcon} />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      {view === "gallery" ? (
        <SessionGallery dailies={dailies} isLoading={isLoading} />
      ) : isLoading ? (
        <Skeleton className="h-48 w-full rounded-card" />
      ) : months.length === 0 ? (
        <div className="rounded-card bg-card p-8 text-center text-body text-muted-foreground shadow-card">
          Nenhuma sessão ainda.
        </div>
      ) : (
        months.map((month) => (
          <div key={month.key} className="flex flex-col gap-2">
            <h3 className="text-label text-muted-foreground">{month.label}</h3>
            <ul className="flex flex-col">
              {month.dailies.map((daily) => (
                <SessionRow key={daily.id} daily={daily} />
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  )
}

export function SessionRow({ daily }: { daily: DailyListItem }) {
  const { url: photo, ref } = useImageUrl(daily.championImage)
  return (
    <li>
      <Item asChild variant="hover">
        <Link to={`/daily/${daily.id}`}>
          <ItemMedia className="w-9 flex-col text-muted-foreground">
            <span className="font-display text-score font-bold tabular-nums text-foreground">{String(parseLocalDate(daily.dailyDate).getDate()).padStart(2, "0")}</span>
            <span className="text-caption">{weekdayShort(daily.dailyDate)}</span>
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{formatLongDate(daily.dailyDate)}</ItemTitle>
            <ItemDescription>{formatSessionMeta(daily)}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <DailyStatusBadge status={daily.status} />
            <span className="hidden w-11 items-center justify-end gap-1.5 text-body-sm tabular-nums text-muted-foreground md:flex">
              <HugeiconsIcon icon={UserGroupIcon} className="size-3.5" aria-label="Jogadores" />
              {daily.confirmedPlayerCount}
            </span>
            <span ref={ref} className="hidden size-10 shrink-0 md:block">
              {photo && (
                <img
                  src={photo}
                  alt="Foto do campeão"
                  loading="lazy"
                  width={40}
                  height={40}
                  className="size-full rounded-lg object-cover object-[center_55%]"
                />
              )}
            </span>
            <HugeiconsIcon icon={ArrowRight01Icon} className="hidden size-4 text-muted-foreground sm:block" aria-hidden />
          </ItemActions>
        </Link>
      </Item>
    </li>
  )
}
