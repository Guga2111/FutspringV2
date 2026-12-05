import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import {
  type ColumnDef,
  type PaginationState,
  type SortingState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon } from "@hugeicons/core-free-icons"
import { ListPagination } from "@/components/ListPagination"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableSortButton } from "@/components/ui/table"
import type { MatchHistoryRow } from "@/types/stats"
import { parseLocalDate } from "@/utils/dates"
import { sessionResultLabel, toSessionResult } from "@/utils/profile"

interface MatchHistoryTableProps {
  matchHistory: MatchHistoryRow[]
  loading: boolean
}

const PAGE_SIZE = 10
const ALL_PELADAS = "all"

function ResultBadge({ result }: { result: string }) {
  const value = toSessionResult(result)
  return (
    <Badge variant="status" tone={value === "W" ? "highlight" : "neutral"}>
      {sessionResultLabel[value]}
    </Badge>
  )
}

const winPct = (row: MatchHistoryRow) => (row.matchesPlayed > 0 ? Math.round((row.wins / row.matchesPlayed) * 100) : 0)

function sortableHeader(label: string, short = label): ColumnDef<MatchHistoryRow>["header"] {
  return ({ column }) => {
    const sorted = column.getIsSorted()
    return (
      <TableSortButton
        aria-label={label}
        title={label}
        direction={sorted || undefined}
        onClick={() => column.toggleSorting(sorted === "asc")}
      >
        {short}
      </TableSortButton>
    )
  }
}

const numericCell = (value: number | string) => <span className="block text-center tabular-nums">{value}</span>
const tableLink = "block truncate rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

const columns: ColumnDef<MatchHistoryRow>[] = [
  {
    accessorKey: "date",
    header: sortableHeader("Data"),
    cell: ({ row }) => (
      <Link
        to={`/daily/${row.original.dailyId}`}
        className={tableLink}
      >
        {format(parseLocalDate(row.original.date), "dd/MM/yyyy")}
      </Link>
    ),
    enableHiding: false,
  },
  {
    accessorKey: "peladaName",
    header: sortableHeader("Pelada"),
    cell: ({ row }) => (
      <Link
        to={`/pelada/${row.original.peladaId}`}
        className={tableLink}
        title={row.original.peladaName}
      >
        {row.original.peladaName}
      </Link>
    ),
  },
  { accessorKey: "result", header: sortableHeader("Resultado"), cell: ({ row }) => <ResultBadge result={row.original.result} /> },
  { accessorKey: "goals", header: sortableHeader("Gols", "G"), cell: ({ row }) => numericCell(row.original.goals) },
  { accessorKey: "assists", header: sortableHeader("Assistências", "A"), cell: ({ row }) => numericCell(row.original.assists) },
  { accessorKey: "matchesPlayed", header: sortableHeader("Partidas", "J"), cell: ({ row }) => numericCell(row.original.matchesPlayed) },
  { accessorKey: "wins", header: sortableHeader("Vitórias", "V"), cell: ({ row }) => numericCell(row.original.wins) },
  { id: "winPct", accessorFn: winPct, header: sortableHeader("% Vitória", "% V"), cell: ({ row }) => numericCell(`${winPct(row.original)}%`) },
]

const COLUMN_WIDTHS: Record<string, string> = { date: "w-28", result: "w-28", goals: "w-10", assists: "w-10", matchesPlayed: "w-10", wins: "w-10", winPct: "w-14" }

const COLUMN_LABELS: Record<string, string> = {
  peladaName: "Pelada",
  result: "Resultado",
  goals: "Gols",
  assists: "Assistências",
  matchesPlayed: "Partidas",
  wins: "Vitórias",
  winPct: "% Vitória",
}

// the phone has no column headers, so its sort is a Select over the same sorting state
const MOBILE_SORTS = {
  recent: { label: "Mais recentes", sorting: [{ id: "date", desc: true }] },
  oldest: { label: "Mais antigas", sorting: [{ id: "date", desc: false }] },
  goals: { label: "Mais gols", sorting: [{ id: "goals", desc: true }] },
  assists: { label: "Mais assistências", sorting: [{ id: "assists", desc: true }] },
} satisfies Record<string, { label: string; sorting: SortingState }>
type MobileSort = keyof typeof MOBILE_SORTS

function mobileSortOf(sorting: SortingState): MobileSort | undefined {
  const [first] = sorting
  return (Object.keys(MOBILE_SORTS) as MobileSort[]).find((key) => {
    const [option] = MOBILE_SORTS[key].sorting
    return first && option.id === first.id && option.desc === first.desc
  })
}

// The sessions the user played: a sortable table from lg, a list of link rows on a phone; both paged by 10
export function MatchHistoryTable({ matchHistory, loading }: MatchHistoryTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "date", desc: true }])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: PAGE_SIZE })
  const [peladaId, setPeladaId] = useState(ALL_PELADAS)

  const peladas = useMemo(() => {
    const byId = new Map<number, string>()
    for (const row of matchHistory) byId.set(row.peladaId, row.peladaName)
    return [...byId].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
  }, [matchHistory])

  const rows = useMemo(
    () => (peladaId === ALL_PELADAS ? matchHistory : matchHistory.filter((row) => String(row.peladaId) === peladaId)),
    [matchHistory, peladaId],
  )

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, columnVisibility, pagination },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  const pageRows = table.getRowModel().rows

  function changePelada(value: string) {
    setPeladaId(value)
    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
  }

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 p-4 pb-3 md:p-5 md:pb-3">
        <CardTitle className="text-title font-semibold">Histórico de sessões</CardTitle>
        {!loading && matchHistory.length > 0 && (
          <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">
            {peladas.length > 1 && (
              <Select value={peladaId} onValueChange={changePelada}>
                <SelectTrigger className="h-9 min-w-0 flex-1 lg:w-[200px] lg:flex-none" aria-label="Filtrar por pelada">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value={ALL_PELADAS}>Todas as peladas</SelectItem>
                    {peladas.map((pelada) => (
                      <SelectItem key={pelada.id} value={String(pelada.id)}>
                        {pelada.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
            <Select
              value={mobileSortOf(sorting) ?? ""}
              onValueChange={(value) => setSorting(MOBILE_SORTS[value as MobileSort].sorting)}
            >
              <SelectTrigger className="h-9 min-w-0 flex-1 lg:hidden" aria-label="Ordenar por">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {(Object.keys(MOBILE_SORTS) as MobileSort[]).map((key) => (
                    <SelectItem key={key} value={key}>
                      {MOBILE_SORTS[key].label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="hidden lg:inline-flex">
                  Colunas
                  <HugeiconsIcon icon={ArrowDown01Icon} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  {table
                    .getAllColumns()
                    .filter((column) => column.getCanHide())
                    .map((column) => (
                      <DropdownMenuCheckboxItem
                        key={column.id}
                        checked={column.getIsVisible()}
                        onCheckedChange={(value) => column.toggleVisibility(!!value)}
                      >
                        {COLUMN_LABELS[column.id] ?? column.id}
                      </DropdownMenuCheckboxItem>
                    ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </CardHeader>

      <CardContent className="flex flex-col gap-4 p-0 pb-4 md:pb-5">
        {loading ? (
          <div className="flex flex-col gap-2 px-4 md:px-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className="px-4 text-body text-muted-foreground md:px-5">Sem histórico de sessões.</p>
        ) : (
          <>
            {/* phone: one link row per session */}
            <ul className="grid gap-0.5 px-2 lg:hidden">
              {pageRows.map((row) => {
                const item = row.original
                const date = parseLocalDate(item.date)
                return (
                  <li key={row.id}>
                    <Item asChild variant="hover">
                      <Link to={`/daily/${item.dailyId}`}>
                        <ItemMedia className="w-11 flex-col rounded-inset bg-card-elevated py-1">
                          <span className="text-stat tabular-nums">{format(date, "dd")}</span>
                          <span className="text-caption text-muted-foreground">{format(date, "MMM", { locale: ptBR })}</span>
                        </ItemMedia>
                        <ItemContent className="items-start">
                          <ItemTitle className="w-full truncate">{item.peladaName}</ItemTitle>
                          <ResultBadge result={item.result} />
                        </ItemContent>
                        <ItemActions>
                          <dl className="flex shrink-0 gap-3 text-right">
                              {[
                                ["G", item.goals, "Gols"],
                                ["A", item.assists, "Assistências"],
                                ["P", item.matchesPlayed, "Partidas"],
                              ].map(([short, value, label]) => (
                                <div key={short} className="flex w-6 flex-col items-end">
                                  <dt className="text-caption text-muted-foreground">
                                    <abbr title={String(label)} className="no-underline">{short}</abbr>
                                  </dt>
                                  <dd className="text-body font-semibold tabular-nums">{value}</dd>
                                </div>
                              ))}
                          </dl>
                        </ItemActions>
                      </Link>
                    </Item>
                  </li>
                )
              })}
            </ul>

            <div className="hidden px-4 lg:block">
              <Table variant="ranking">
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id} className="hover:bg-transparent">
                      {headerGroup.headers.map((header) => (
                        <TableHead
                          key={header.id}
                          className={COLUMN_WIDTHS[header.column.id]}
                          aria-sort={header.column.getIsSorted() === "asc" ? "ascending" : header.column.getIsSorted() === "desc" ? "descending" : undefined}
                        >
                          {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {pageRows.map((row) => (
                    <TableRow key={row.id} className="hover:bg-row-hover">
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {rows.length > PAGE_SIZE && (
              <div className="px-4 md:px-5">
                <ListPagination
                  page={pagination.pageIndex}
                  total={rows.length}
                  size={PAGE_SIZE}
                  noun={["sessão", "sessões"]}
                  onPage={(page) => setPagination((prev) => ({ ...prev, pageIndex: page }))}
                />
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
