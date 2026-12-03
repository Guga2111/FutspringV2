import { useMemo, useState } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import type { ProfileDTO } from "@/types/user"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { TimelinePoint } from "@/types/stats"
import { parseLocalDate } from "@/utils/dates"
import {
  filterTimeline,
  timelineRangeLabel,
  timelineTotals,
  type TimelineMetric,
  type TimelineRange,
} from "@/utils/profile"

interface EvolutionChartProps {
  profile: ProfileDTO
  timelinePoints: TimelinePoint[]
  loading: boolean
}

// goals carry the highlight across the app, assists the brand
const chartConfig = {
  goals: { label: "Gols", color: "hsl(var(--chart-2))" },
  assists: { label: "Assistências", color: "hsl(var(--chart-1))" },
} satisfies ChartConfig

const SERIES = ["goals", "assists"] as const satisfies readonly TimelineMetric[]

const RANGES: TimelineRange[] = ["7d", "30d", "90d"]

// Goals and assists per session date as two lines; the header's totals are the legend
export function EvolutionChart({ profile, timelinePoints, loading }: EvolutionChartProps) {
  const [range, setRange] = useState<TimelineRange>("90d")

  const data = useMemo(() => filterTimeline(timelinePoints, range, new Date()), [timelinePoints, range])
  const totals = useMemo(() => timelineTotals(data), [data])

  return (
    <Card className="flex flex-col overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 p-4 pb-3 md:p-5 md:pb-3">
        <CardTitle className="text-title font-semibold">Evolução</CardTitle>
        <ToggleGroup
          type="single"
          variant="chip"
          size="chip"
          value={range}
          onValueChange={(value) => value && setRange(value as TimelineRange)}
          aria-label="Período"
        >
          {RANGES.map((item) => (
            <ToggleGroupItem key={item} value={item}>
              {timelineRangeLabel[item]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </CardHeader>

      <dl className="flex flex-wrap gap-x-6 gap-y-2 px-4 md:px-5">
        {SERIES.map((item) => (
          <div key={item} className="flex items-center gap-2">
            <dt className="flex items-center gap-1.5 text-caption text-muted-foreground">
              <span aria-hidden className="h-0.5 w-3.5 rounded-full" style={{ backgroundColor: chartConfig[item].color }} />
              {chartConfig[item].label}
            </dt>
            <dd className="text-stat tabular-nums">{loading ? "–" : totals[item]}</dd>
          </div>
        ))}
      </dl>

      <CardContent className="flex-1 px-4 pb-4 pt-3 md:px-5 md:pb-5">
        {loading ? (
          <Skeleton className="h-[220px] w-full" />
        ) : data.length === 0 ? (
          <p className="flex h-[220px] items-center justify-center text-body text-muted-foreground">
            Sem partidas nos últimos {timelineRangeLabel[range]}.
          </p>
        ) : (
          <Card variant="inset" tone="neutral" className="p-2">
            <ChartContainer config={chartConfig} className="aspect-auto h-[220px] w-full text-caption text-muted-foreground">
              <LineChart data={data} title="Gols e assistências por sessão" accessibilityLayer margin={{ left: 0, right: 12, top: 8 }}>
                <CartesianGrid horizontal={false} stroke="hsl(var(--border) / .6)" />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} tickMargin={4} tick={{ fill: "currentColor" }} />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={24}
                  tick={{ fill: "currentColor" }}
                  tickFormatter={(value: string) => format(parseLocalDate(value), "dd/MM")}
                />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      variant="pill"
                      avatar={<PlayerAvatar userId={profile.id} username={profile.username} image={profile.image} className="size-5 text-[9px]" />}
                      labelFormatter={(value) => format(parseLocalDate(String(value)), "EEE, dd/MM/yyyy", { locale: ptBR })}
                    />
                  }
                />
                {SERIES.map((item) => (
                  <Line
                    key={item}
                    dataKey={item}
                    type="monotone"
                    stroke={`var(--color-${item})`}
                    strokeWidth={1.5}
                    dot={false}
                    activeDot={{ r: 4, fill: `var(--color-${item})`, stroke: "hsl(var(--card))", strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ChartContainer>
          </Card>
        )}
      </CardContent>
    </Card>
  )
}
