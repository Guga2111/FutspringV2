import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon, Calendar03Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import type { usePeladaSeasons } from "@/components/pelada/hooks/usePeladaSeasons"
import type { PeladaSeason } from "@/types/pelada"
import { parseLocalDate } from "@/utils/dates"

const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" })

function seasonName({ startsOn, endsOn }: PeladaSeason) {
  const start = startsOn.slice(0, 4)
  const end = endsOn.slice(0, 4)
  return start === end ? start : `${start}–${end}`
}

function seasonDates({ startsOn, endsOn }: PeladaSeason) {
  return `${dateFormat.format(parseLocalDate(startsOn))} a ${dateFormat.format(parseLocalDate(endsOn))}`
}

export function SeasonSelector({ scope }: { scope: ReturnType<typeof usePeladaSeasons> }) {
  if (scope.loading) return <Skeleton className="h-11 w-32 rounded-full md:h-10" />

  if (scope.failed) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-2 text-body-sm text-muted-foreground">
        Não foi possível carregar as temporadas.
        <Button variant="outline" size="sm" onClick={() => void scope.refetch()}>Tentar novamente</Button>
      </div>
    )
  }

  const { season, defaultSeason } = scope
  const seasons = [...new Map([
    ...(defaultSeason ? [[defaultSeason.id, defaultSeason] as const] : []),
    ...scope.seasons.map((item) => [item.id, item] as const),
  ]).values()]

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            className="h-11 min-w-32 justify-between gap-2 md:h-10"
            aria-label={season ? `Selecionar temporada, ${seasonName(season)}` : "Selecionar temporada, histórico geral"}
          >
            <HugeiconsIcon icon={Calendar03Icon} className="size-4 text-brand-text" aria-hidden />
            {season ? seasonName(season) : "Histórico geral"}
            <HugeiconsIcon icon={ArrowDown01Icon} className="size-4 text-muted-foreground" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-[min(18rem,var(--radix-dropdown-menu-content-available-height))] min-w-56 overflow-y-auto">
          <DropdownMenuRadioGroup
            aria-label="Temporadas"
            value={String(scope.seasonId)}
            onValueChange={(value) => scope.select(seasons.find((item) => String(item.id) === value) ?? null)}
          >
            {seasons.map((item) => (
              <DropdownMenuRadioItem key={item.id} value={String(item.id)} className="min-h-11">
                <span className="flex flex-col">
                  <span>Temporada {seasonName(item)}</span>
                  <span className="text-caption text-muted-foreground">{seasonDates(item)}</span>
                </span>
              </DropdownMenuRadioItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuRadioItem value="0" className="min-h-11">Histórico geral</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          {scope.hasMore && (
            <DropdownMenuItem
              disabled={scope.loadingMore}
              onSelect={(event) => {
                event.preventDefault()
                void scope.loadMore()
              }}
            >
              {scope.moreFailed ? "Tentar carregar temporadas novamente" : "Carregar temporadas anteriores"}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <span role="status" className="text-body-sm text-muted-foreground">
        {season ? `${scope.interseason ? "Intervalo · " : ""}${seasonDates(season)}` : "Todas as sessões finalizadas"}
      </span>
    </div>
  )
}
