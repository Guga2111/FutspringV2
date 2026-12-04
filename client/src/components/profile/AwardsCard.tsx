import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { Agreement02Icon, Award01Icon, Medal01Icon, Target02Icon } from "@hugeicons/core-free-icons"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { cn } from "@/lib/utils"
import type { StatsDTO } from "@/types/stats"
import { formatShortDate } from "@/utils/dates"
import { latestDate } from "@/utils/profile"

interface AwardsCardProps {
  stats: StatsDTO
}

interface AwardItem {
  label: string
  count: number
  icon: IconSvgElement
  tone: string
  note?: string
}

export function AwardsCard({ stats }: AwardsCardProps) {
  const lastPuskas = latestDate(stats.puskasDates)
  const items: AwardItem[] = [
    { label: "Artilheiro", count: stats.artilheiroWins ?? 0, icon: Target02Icon, tone: "text-highlight-text" },
    { label: "Garçom", count: stats.garcomWins ?? 0, icon: Agreement02Icon, tone: "text-brand-text" },
    {
      label: "Puskás",
      count: stats.puskasDates?.length ?? 0,
      icon: Award01Icon,
      tone: "text-muted-foreground",
      note: lastPuskas ? `Último em ${formatShortDate(lastPuskas)}` : undefined,
    },
    { label: "Bola Murcha", count: stats.wiltballWins ?? 0, icon: Medal01Icon, tone: "text-muted-foreground" },
  ]

  return (
    <Card className="overflow-hidden">
      <CardHeader className="p-4 pb-3 md:p-5 md:pb-3">
        <CardTitle className="text-title font-semibold">Prêmios</CardTitle>
      </CardHeader>
      <CardContent>
        <ItemGroup className="grid gap-1 sm:grid-cols-2 xl:grid-cols-4">
          {items.map(({ label, count, icon, tone, note }) => (
            <Item key={label} className="px-0">
              <ItemMedia variant="icon">
                <HugeiconsIcon icon={icon} className={tone} aria-hidden />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{label}</ItemTitle>
                {note && <ItemDescription>{note}</ItemDescription>}
              </ItemContent>
              <ItemActions className={cn("text-stat tabular-nums", count === 0 && "text-muted-foreground")}>{count}</ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  )
}
