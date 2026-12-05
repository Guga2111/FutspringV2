import { Calendar03Icon, Clock01Icon, LockKeyIcon, Tick02Icon, UserMultiple02Icon } from "@hugeicons/core-free-icons"
import { Link } from "react-router-dom"
import { StatValue } from "@/components/StatValue"
import type { PlatformOverview } from "@/types/platform"
import { formatFinanceMoney } from "@/utils/finance"

export function OverviewKpis({ overview }: { overview: PlatformOverview }) {
  const { counts, users } = overview
  const states = [
    { label: "Pagantes", state: "ACTIVE", icon: Tick02Icon },
    { label: "Em teste", state: "TRIAL", icon: Calendar03Icon },
    { label: "Em atraso", state: "PAST_DUE", icon: Clock01Icon },
    { label: "Somente leitura", state: "READ_ONLY", icon: LockKeyIcon },
  ] as const

  return (
    <section aria-label="Indicadores da plataforma" className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] lg:items-center">
      <div className="flex flex-col gap-1">
        <p className="text-label text-muted-foreground">Receita do mês</p>
        <p className="font-display text-display font-bold tabular-nums text-success md:text-display-lg">
          {formatFinanceMoney(overview.revenueThisMonth)}
        </p>
        <p className="text-caption text-muted-foreground">Recorrente {formatFinanceMoney(overview.recurringEstimate)}/mês</p>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 xl:grid-cols-5">
        {states.map(({ label, state, icon }) => (
          <div key={state} className="min-w-0">
            <Link
              to={`/admin/peladas?estado=${state}`}
              className="block rounded-control underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <StatValue icon={icon} value={counts[state]} label={label} />
            </Link>
            {state === "READ_ONLY" && (
              <p className="ml-9 mt-1 text-caption text-muted-foreground">
                {counts.PENDING} {counts.PENDING === 1 ? "pendente" : "pendentes"}
              </p>
            )}
          </div>
        ))}
        <div className="min-w-0">
          <StatValue icon={UserMultiple02Icon} value={users.total} label="Usuários" />
          <p className="ml-9 mt-1 text-caption text-muted-foreground">+{users.last30Days} em 30 dias</p>
        </div>
      </div>
    </section>
  )
}
