import { CartesianGrid, LabelList, Line, LineChart, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { parseLocalDate } from "@/utils/dates"
import { homeAverage } from "@/utils/home"
import type { HomeSessionPoint } from "@/types/stats"

const series = [
  { key: "goals", label: "Gols", color: "hsl(var(--chart-2))" },
  { key: "assists", label: "Assistências", color: "hsl(var(--chart-1))" },
] as const
const shortDate = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" })
const fullDate = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" })
const config: ChartConfig = Object.fromEntries(series.map(({ key, label, color }) => [key, { label, color }]))

export function HomeTrend({ sessions }: { sessions: HomeSessionPoint[] }) {
  if (!sessions.length) {
    return <p className="text-body-sm text-muted-foreground">Seu gráfico aparece depois da primeira sessão finalizada.</p>
  }

  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-caption text-muted-foreground">
        {series.map(({ key, label, color }) => (
          <span key={key} className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3.5 rounded-full" style={{ backgroundColor: color }} aria-hidden />
            {label}
            <span className="font-medium tabular-nums text-foreground">
              {homeAverage(sessions.reduce((total, point) => total + point[key], 0), sessions.length)}
            </span>
          </span>
        ))}
        <span>média por sessão</span>
      </div>
      <ChartContainer config={config} className="aspect-[56/17] w-full text-muted-foreground [&_.recharts-surface:focus-visible]:rounded-inset [&_.recharts-surface:focus-visible]:outline [&_.recharts-surface:focus-visible]:outline-ring">
        <LineChart
          data={sessions}
          title="Gols e assistências nas últimas oito sessões"
          accessibilityLayer
          margin={{ top: 12, right: 8, bottom: 0, left: 8 }}
        >
          <CartesianGrid horizontal={false} syncWithTicks stroke="hsl(var(--border) / .6)" />
          <XAxis
            dataKey="id" axisLine={false} tickLine={false} interval={0} tickMargin={4} height={22} padding={{ left: 8, right: 8 }}
            tickFormatter={(id: number) => {
              const date = sessions.find((session) => session.id === id)?.date
              return date ? shortDate.format(parseLocalDate(date)) : ""
            }}
            tick={{ fill: "currentColor", className: "text-[8px] md:text-[10px]" }}
          />
          <YAxis hide domain={[0, (max: number) => Math.ceil((max + 1) / 5) * 5]} padding={{ bottom: 14 }} />
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent variant="pill" />}
            labelFormatter={(id) => {
              const date = sessions.find((session) => session.id === id)?.date
              return date ? fullDate.format(parseLocalDate(date)) : ""
            }}
          />
          {series.map(({ key }) => {
            const color = `var(--color-${key})`
            return (
              <Line key={key} type="monotone" dataKey={key} stroke={color} strokeWidth={1.5}
                dot={sessions.length === 1 ? { r: 4, fill: color } : false}
                activeDot={{ r: 4, fill: color, stroke: "hsl(var(--card))", strokeWidth: 2 }}
                isAnimationActive={false}
              >
                <LabelList dataKey={key} content={({ index, viewBox }) => {
                  const point = index == null ? undefined : sessions[index]
                  if (!point || !viewBox || !("x" in viewBox) || viewBox.x == null || viewBox.y == null) return ""
                  const below = key === "goals" ? point.goals < point.assists : point.assists <= point.goals
                  return (
                    <text x={viewBox.x} y={viewBox.y + (below ? 12 : -6)} fill={color} textAnchor="middle"
                      className="text-[9px] font-semibold tabular-nums md:text-[11px]">
                      {point[key]}
                    </text>
                  )
                }} />
              </Line>
            )
          })}
        </LineChart>
      </ChartContainer>
    </div>
  )
}
