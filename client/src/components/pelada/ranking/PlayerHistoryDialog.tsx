import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { format, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"
import { HugeiconsIcon } from "@hugeicons/react"
import { LinkSquare02Icon, TrophyIcon } from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { cn } from "@/lib/utils"
import { usePlayerPeladaHistory } from "@/components/pelada/hooks/usePlayerPeladaHistory"
import type { PeladaMember, PlayerPeladaHistoryRow } from "@/types/pelada"

interface PlayerHistoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  peladaId: number
  seasonId?: number
  members: PeladaMember[]
  // null opens the dialog with the player selector empty
  initialUserId: number | null
}

// How many of the most recent sessions to request from the backend; "all" requests every session
const PERIODS = [
  { value: "5", label: "Últimas 5" },
  { value: "10", label: "Últimas 10" },
  { value: "20", label: "Últimas 20" },
  { value: "all", label: "Todas" },
] as const
type Period = (typeof PERIODS)[number]["value"]

function summarize(rows: PlayerPeladaHistoryRow[]) {
  return rows.reduce(
    (acc, row) => ({
      sessions: acc.sessions + 1,
      matches: acc.matches + row.matchesPlayed,
      goals: acc.goals + row.goals,
      assists: acc.assists + row.assists,
      matchWins: acc.matchWins + row.wins,
      titles: acc.titles + (row.wonSession ? 1 : 0),
    }),
    { sessions: 0, matches: 0, goals: 0, assists: 0, matchWins: 0, titles: 0 },
  )
}

// Goals in Amber and assists in Volt, as everywhere in the app; one colour source for the lines and the legend
const SERIES = [
  { key: "goals", label: "Gols", color: "hsl(var(--chart-2))" },
  { key: "assists", label: "Assistências", color: "hsl(var(--chart-1))" },
] as const
const chartConfig: ChartConfig = Object.fromEntries(SERIES.map(({ key, label, color }) => [key, { label, color }]))

function formatDay(date: string) {
  return format(parseISO(date), "dd MMM", { locale: ptBR })
}

function formatDayWithYear(date: string) {
  return format(parseISO(date), "dd MMM, yyyy", { locale: ptBR })
}

function formatFullDate(date: string) {
  return format(parseISO(date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })
}

export function PlayerHistoryDialog({ open, onOpenChange, peladaId, seasonId, members, initialUserId }: PlayerHistoryDialogProps) {
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent restoreFocus className="max-h-[90vh] max-w-2xl overflow-y-auto">
        {open && (
          // Remounts on every open, so the selector starts from initialUserId
          <PlayerHistoryContent
            peladaId={peladaId}
            seasonId={seasonId}
            members={members}
            initialUserId={initialUserId}
            onNavigate={() => onOpenChange(false)}
          />
        )}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

interface PlayerHistoryContentProps {
  peladaId: number
  seasonId?: number
  members: PeladaMember[]
  initialUserId: number | null
  onNavigate: () => void
}

function PlayerHistoryContent({ peladaId, seasonId, members, initialUserId, onNavigate }: PlayerHistoryContentProps) {
  const navigate = useNavigate()
  const [userId, setUserId] = useState<number | null>(initialUserId)
  const [period, setPeriod] = useState<Period>("5")
  const limit = period === "all" ? null : Number(period)
  // rows come from the backend already limited to the period, newest first
  const { rows, totalSessions, loading, fetching, error, retry } = usePlayerPeladaHistory(peladaId, userId, limit, seasonId)

  const player = members.find((m) => m.id === userId) ?? null
  const summary = useMemo(() => summarize(rows), [rows])
  const chartData = useMemo(
    () => [...rows].reverse().map((row) => ({ date: row.date, goals: row.goals, assists: row.assists })),
    [rows],
  )

  const openDaily = (dailyId: number) => {
    onNavigate()
    navigate(`/daily/${dailyId}`)
  }

  // Jogos = partidas jogadas, Vitórias = partidas vencidas, Títulos = sessões vencidas
  const totals = [
    { label: "Sessões", value: summary.sessions },
    { label: "Jogos", value: summary.matches },
    { label: "Gols", value: summary.goals },
    { label: "Assistências", value: summary.assists },
    { label: "Vitórias", value: summary.matchWins },
    { label: "Títulos", value: summary.titles },
  ]

  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle className="text-heading font-medium">Histórico do jogador</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>Desempenho sessão a sessão nesta pelada.</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select value={userId?.toString() ?? ""} onValueChange={(value) => setUserId(Number(value))}>
          <SelectTrigger className="sm:flex-1" aria-label="Selecionar jogador">
            <SelectValue placeholder="Selecione um jogador..." />
          </SelectTrigger>
          <SelectContent>
            {members.map((member) => (
              <SelectItem key={member.id} value={member.id.toString()}>
                <span className="flex items-center gap-2">
                  <span aria-hidden>
                    <PlayerAvatar userId={member.id} username={member.username} image={member.image} className="size-5 text-[9px]" />
                  </span>
                  {member.username}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {player && (
          <Button variant="ghost" size="sm" asChild className="self-start sm:self-auto">
            <Link to={`/profile/${player.id}`} onClick={onNavigate}>
              <HugeiconsIcon icon={LinkSquare02Icon} className="size-4" />
              Ver perfil
            </Link>
          </Button>
        )}
      </div>

      {userId === null ? (
        <p className="py-8 text-center text-body-sm text-muted-foreground">Selecione um jogador para ver o histórico.</p>
      ) : loading ? (
        <HistorySkeleton />
      ) : error ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="text-body-sm text-muted-foreground">Não foi possível carregar o histórico.</p>
          <Button variant="outline" size="sm" onClick={retry}>
            Tentar novamente
          </Button>
        </div>
      ) : totalSessions === 0 && !fetching ? (
        <p className="py-8 text-center text-body-sm text-muted-foreground">Nenhuma sessão finalizada ainda.</p>
      ) : (
        <div className={cn("flex flex-col gap-5 transition-opacity", fetching && "opacity-60")} aria-busy={fetching}>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="text-body-sm text-muted-foreground">
              {rows.length === totalSessions
                ? totalSessions === 1
                  ? "1 sessão"
                  : `Todas as ${totalSessions} sessões`
                : `Últimas ${rows.length} de ${totalSessions} sessões`}
            </span>
            <Tabs value={period} onValueChange={(value) => setPeriod(value as Period)}>
              <TabsList variant="text" aria-label="Período" className="-mx-2 flex-wrap gap-0">
                {PERIODS.map((p) => (
                  <TabsTrigger variant="text" key={p.value} value={p.value} className="min-h-8 px-2 text-body-sm">
                    {p.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

          <dl className="grid grid-cols-3 gap-x-4 gap-y-4 sm:grid-cols-6">
            {totals.map(({ label, value }) => (
              <div key={label} className="flex min-w-0 flex-col-reverse gap-0.5">
                <dt className="truncate text-label text-muted-foreground">{label}</dt>
                <dd className="text-stat font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>

          {chartData.length >= 2 && player && <HistoryChart data={chartData} player={player} />}

          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-2">Data</TableHead>
                <TableHead className="w-9 px-1 text-center sm:w-10" title="Jogos">J</TableHead>
                <TableHead className="w-9 px-1 text-center sm:w-10" title="Vitórias">V</TableHead>
                <TableHead className="w-9 px-1 text-center sm:w-10" title="Gols">G</TableHead>
                <TableHead className="w-9 px-1 text-center sm:w-10" title="Assistências">A</TableHead>
                <TableHead className="w-[96px] px-1 sm:w-[104px] sm:px-2">
                  <span className="sr-only">Resultado</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.dailyId} className="cursor-pointer" onClick={() => openDaily(row.dailyId)}>
                  <TableCell className="whitespace-nowrap px-2">
                    <Link
                      to={`/daily/${row.dailyId}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        onNavigate()
                      }}
                      className="rounded-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {formatDayWithYear(row.date)}
                    </Link>
                  </TableCell>
                  <TableCell className="px-1 text-center text-body-sm">{row.matchesPlayed}</TableCell>
                  <TableCell className="px-1 text-center text-body-sm">{row.wins}</TableCell>
                  <TableCell className="px-1 text-center text-body-sm">{row.goals}</TableCell>
                  <TableCell className="px-1 text-center text-body-sm">{row.assists}</TableCell>
                  <TableCell className="px-1 text-right sm:px-2">
                    {row.wonSession && (
                      <Badge tone="highlight">
                        <HugeiconsIcon icon={TrophyIcon} aria-hidden />
                        Campeão
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  )
}

// Spec section 11: 1.5 px monotone lines without area, a dot only on the active point, vertical grid,
// axes without lines or tick marks, the pill tooltip with the player's avatar, on an inset card
function HistoryChart({ data, player }: { data: { date: string; goals: number; assists: number }[]; player: PeladaMember }) {
  return (
    <Card variant="inset" className="grid gap-3 p-4 pb-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-muted-foreground">
        {SERIES.map(({ key, label, color }) => (
          <span key={key} className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3.5 rounded-full" style={{ backgroundColor: color }} aria-hidden />
            {label}
          </span>
        ))}
        <span>por sessão</span>
      </div>
      <ChartContainer config={chartConfig} className="aspect-auto h-[168px] w-full text-muted-foreground">
        <LineChart data={data} title="Gols e assistências por sessão" accessibilityLayer margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid horizontal={false} stroke="hsl(var(--border) / .6)" />
          <XAxis
            dataKey="date"
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            minTickGap={24}
            tick={{ fill: "currentColor" }}
            tickFormatter={(value: string) => formatDay(value)}
          />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={28} tick={{ fill: "currentColor" }} />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                variant="pill"
                avatar={<PlayerAvatar userId={player.id} username={player.username} image={player.image} className="size-5 text-[9px]" />}
                labelFormatter={(value) => formatFullDate(String(value))}
              />
            }
          />
          {SERIES.map(({ key }) => (
            <Line
              key={key}
              dataKey={key}
              type="monotone"
              stroke={`var(--color-${key})`}
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 4, fill: `var(--color-${key})`, stroke: "hsl(var(--card))", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ChartContainer>
    </Card>
  )
}

function HistorySkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-11 rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-[212px] w-full rounded-inset" />
      <div className="flex flex-col gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    </div>
  )
}
