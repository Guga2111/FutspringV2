import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { HistoryIcon } from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableSortButton } from "@/components/ui/table"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { cn } from "@/lib/utils"
import type { RankingDTO } from "@/types/daily"
import { RANKING_COLUMNS, type RankingCol, type SortDir } from "@/utils/rank"

interface RankingTableProps {
  ranking: RankingDTO[]
  sort: { col: RankingCol; dir: SortDir }
  onSort: (col: RankingCol) => void
  currentUserId: number | null
  onOpenHistory: (userId: number) => void
}

// Fixed layout: the stat columns share one width, so the numbers line up and nothing moves when the sort changes.
// The prototype's three widths: below md the rows are compact (44 px) without the avatar, the "Você" badge and the
// history column; from md (the frame beside the open sidebar) 44 px stat columns; from lg the 76 px ones
const position = "w-10 pl-3.5 pr-1.5 md:w-[46px] md:pl-[18px] lg:w-[54px]"
const stat = "w-[42px] px-0.5 text-center md:w-11 md:px-1 lg:w-[76px] lg:px-2"
const history = "hidden w-14 pl-3 pr-[18px] text-right md:table-cell lg:w-16 lg:pl-4"

export function RankingTable({ ranking, sort, onSort, currentUserId, onOpenHistory }: RankingTableProps) {
  return (
    <Card className="overflow-hidden pt-1.5">
      <Table variant="ranking" aria-label="Classificação">
        <TableHeader className="[&_tr]:border-border">
          <TableRow className="hover:bg-transparent">
            <TableHead className={cn(position, "h-[39px] py-0")}>#</TableHead>
            <TableHead className="h-[39px] px-1.5 py-0">Jogador</TableHead>
            {RANKING_COLUMNS.map(({ col, short, label }) => {
              const active = sort.col === col
              return (
                <TableHead
                  key={col}
                  aria-sort={active ? (sort.dir === "desc" ? "descending" : "ascending") : "none"}
                  className={cn(stat, "h-[39px] py-0")}
                >
                  <TableSortButton
                    onClick={() => onSort(col)}
                    direction={active ? sort.dir : undefined}
                    title={label}
                    aria-label={`Ordenar por ${label.toLowerCase()}`}
                    className="-my-1 h-6"
                  >
                    {short}
                  </TableSortButton>
                </TableHead>
              )
            })}
            <TableHead className={cn(history, "h-[39px] py-0")}>
              <span className="sr-only">Histórico</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ranking.map((row, index) => {
            const you = row.userId === currentUserId
            return (
              <TableRow key={row.userId} className={cn(you && "bg-brand/10 hover:bg-brand/[0.14]")}>
                <TableCell className={cn(position, "text-[13px] font-bold text-muted-foreground", you && "shadow-[inset_2px_0_0_hsl(var(--brand))]")}>
                  {index + 1}º
                </TableCell>
                <TableCell className="px-1.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <PlayerAvatar userId={row.userId} username={row.username} image={row.userImage} className="hidden size-8 md:inline-flex" />
                    <Link
                      to={`/profile/${row.userId}`}
                      className="min-w-0 truncate rounded-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {row.username}
                    </Link>
                    {you && (
                      <Badge tone="brand" className="hidden h-5 min-h-5 shrink-0 px-2 md:inline-flex">
                        Você
                      </Badge>
                    )}
                  </div>
                </TableCell>
                {RANKING_COLUMNS.map(({ col }) => (
                  <TableCell
                    key={col}
                    className={cn(
                      stat,
                      "text-[13.5px] text-foreground/[0.82]",
                      sort.col === col && cn("font-semibold", col === "goals" ? "text-highlight-text" : "text-brand-text"),
                    )}
                  >
                    {row[col]}
                  </TableCell>
                ))}
                <TableCell className={history}>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Ver histórico de ${row.username}`}
                    onClick={() => onOpenHistory(row.userId)}
                    className="size-8 text-muted-foreground hover:bg-card-elevated hover:text-foreground"
                  >
                    <HugeiconsIcon icon={HistoryIcon} className="size-4" />
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </Card>
  )
}
