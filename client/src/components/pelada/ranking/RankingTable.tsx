import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { Clock04Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableSortButton } from "@/components/ui/table"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { cn } from "@/lib/utils"
import type { RankingDTO } from "@/types/daily"
import { rankStyle } from "@/utils/rank"

export type RankingCol = "goals" | "assists" | "matchesPlayed" | "wins"

interface RankingTableProps {
  ranking: RankingDTO[]
  isLoading: boolean
  sortConfig: { col: RankingCol; dir: "asc" | "desc" }
  onSort: (col: RankingCol) => void
  onOpenHistory: (userId: number) => void
}

const COLUMNS: { col: RankingCol; label: string; name: string }[] = [
  { col: "matchesPlayed", label: "J", name: "Jogos" },
  { col: "wins", label: "V", name: "Vitórias" },
  { col: "goals", label: "G", name: "Gols" },
  { col: "assists", label: "A", name: "Assistências" },
]

// Every column fits at 375 px (no horizontal scroll): narrow fixed columns on mobile
const cell = "px-1.5 py-1.5 md:px-3"

export function RankingTable({ ranking, isLoading, sortConfig, onSort, onOpenHistory }: RankingTableProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-2 rounded-xl border p-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="size-7 shrink-0 rounded-full" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    )
  }

  if (ranking.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-input p-10 text-center text-sm text-subtle-foreground">
        Sem dados de ranking ainda.
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border">
      <Table variant="ranking">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={cn(cell, "h-auto w-[26px] text-center text-xs font-normal text-subtle-foreground md:w-11")}>#</TableHead>
            <TableHead className={cn(cell, "h-auto text-xs font-normal text-subtle-foreground")}>Jogador</TableHead>
            <TableHead className={cn(cell, "h-auto w-7 md:w-10")}>
              <span className="sr-only">Histórico</span>
            </TableHead>
            {COLUMNS.map(({ col, label, name }) => {
              const active = sortConfig.col === col
              return (
                <TableHead
                  key={col}
                  aria-sort={active ? (sortConfig.dir === "desc" ? "descending" : "ascending") : "none"}
                  className="w-[42px] px-0 text-center md:w-[76px] md:px-2"
                >
                  <TableSortButton
                    onClick={() => onSort(col)}
                    direction={active ? sortConfig.dir : undefined}
                    aria-label={`Ordenar por ${name.toLowerCase()}`}
                  >
                    {label}
                  </TableSortButton>
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {ranking.map((row, idx) => (
            <TableRow key={row.userId} className={idx === 0 ? "bg-highlight-muted hover:bg-highlight-muted" : undefined}>
              <TableCell className={cn(cell, "text-center tabular-nums", rankStyle(idx + 1).className)}>{rankStyle(idx + 1).label}</TableCell>
              <TableCell className={cell}>
                <div className="flex min-w-0 items-center gap-2.5">
                  <PlayerAvatar userId={row.userId} username={row.username} image={row.userImage} className="hidden sm:inline-flex" />
                  <Link to={`/profile/${row.userId}`} className="truncate font-medium hover:underline">
                    {row.username}
                  </Link>
                </div>
              </TableCell>
              <TableCell className={cn(cell, "px-0 md:px-1.5")}>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Ver histórico de ${row.username}`}
                  onClick={() => onOpenHistory(row.userId)}
                  className="size-7 text-subtle-foreground hover:bg-secondary hover:text-foreground"
                >
                  <HugeiconsIcon icon={Clock04Icon} className="size-[15px]" />
                </Button>
              </TableCell>
              {COLUMNS.map(({ col }) => (
                <TableCell
                  key={col}
                  className={cn(
                    cell,
                    "text-center text-body-sm",
                    sortConfig.col === col && (col === "goals" ? "font-semibold text-highlight-text" : "font-semibold text-brand-text"),
                  )}
                >
                  {row[col]}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
