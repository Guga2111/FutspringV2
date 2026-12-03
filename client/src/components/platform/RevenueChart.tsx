import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import type { MonthRevenue } from "@/types/platform"
import { formatFinanceMoney } from "@/utils/finance"
import { revenueChartData, type RevenuePoint } from "@/utils/platform"

const chartConfig = {
  value: { label: "Receita", color: "hsl(var(--chart-1))" },
} satisfies ChartConfig

// The last 12 months of payments (voided ones left out), the current month last.
export function RevenueChart({ months }: { months: MonthRevenue[] }) {
  const data = revenueChartData(months)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Receita dos últimos 12 meses (R$)</CardTitle>
      </CardHeader>
      <CardContent>
        <Card variant="inset" tone="neutral" className="p-2">
          {data.length === 0 ? (
            <p className="grid h-[220px] place-items-center text-body text-muted-foreground">Sem dados de receita no período.</p>
          ) : (
            <ChartContainer config={chartConfig} className="aspect-auto h-[220px] w-full text-caption text-muted-foreground">
              <LineChart data={data} title="Receita por mês, em reais" accessibilityLayer margin={{ left: 0, right: 12, top: 8 }}>
                <CartesianGrid horizontal={false} stroke="hsl(var(--border) / .6)" />
                <YAxis tickLine={false} axisLine={false} width={44} tickMargin={4} tick={{ fill: "currentColor" }} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} tick={{ fill: "currentColor" }} />
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent variant="pill" formatValue={(item) => formatFinanceMoney((item.payload as RevenuePoint).total)} />}
                />
                <Line
                  dataKey="value"
                  type="monotone"
                  stroke="var(--color-value)"
                  strokeWidth={1.5}
                  dot={false}
                  activeDot={{ r: 4, fill: "var(--color-value)", stroke: "hsl(var(--card))", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ChartContainer>
          )}
        </Card>
      </CardContent>
    </Card>
  )
}
