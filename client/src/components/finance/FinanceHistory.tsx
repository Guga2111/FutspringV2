import { useState } from "react"
import { format } from "date-fns"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { ArrowDownLeft01Icon, ArrowTurnBackwardIcon, ArrowUpRight01Icon, Wallet01Icon } from "@hugeicons/core-free-icons"
import type { FinanceController } from "@/components/finance/hooks/useFinance"
import { useFinanceHistory } from "@/components/finance/hooks/useFinanceHistory"
import { financeMovementLabel, financeMethodLabel, financeAuditGroupLabel, financeAuditGroupOperations } from "@/types/finance"
import type { FinanceAudit, FinanceAuditGroup, FinanceMovement, FinanceMovementKind } from "@/types/finance"
import type { PeladaMember } from "@/types/pelada"
import { FINANCE_HISTORY_PAGE_SIZE, reverseFinanceMovement, type FinanceHistoryFilter } from "@/api/finance"
import { ListPagination } from "@/components/ListPagination"
import { DateRangeFilter } from "@/components/DateRangeFilter"
import type { FinanceReasonAction } from "@/components/finance/FinanceReasonForm"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { FinanceFormError } from "@/components/finance/FinanceFields"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { cn } from "@/lib/utils"
import { formatFinanceMoney } from "@/utils/finance"
import { auditTitle, auditChanges, auditSubject } from "@/utils/financeAudit"
import { formatInZone, formatShortDate, type DateRange } from "@/utils/dates"

type AuditGroupFilter = "ALL" | FinanceAuditGroup
const MAX_CHANGES = 4

const MOVEMENT_ICONS: Record<FinanceMovementKind, IconSvgElement> = {
  OPENING: Wallet01Icon,
  RECEIPT: ArrowDownLeft01Icon,
  INCOME: ArrowDownLeft01Icon,
  EXPENSE: ArrowUpRight01Icon,
  REFUND: ArrowUpRight01Icon,
  REVERSAL: ArrowTurnBackwardIcon,
}

interface FinanceHistoryProps {
  peladaId: number
  kind: "cash" | "audit"
  finance: FinanceController
  // the pelada's zone, for the audit's date and time
  timeZone: string
  members: PeladaMember[]
  onReason: (action: FinanceReasonAction) => void
}

const isoDay = (day: Date) => format(day, "yyyy-MM-dd")

// The cash statement (kind cash) or the audit (kind audit, the Histórico tab), filtered by period and, for the audit, by type
export function FinanceHistory({ peladaId, kind, finance, timeZone, members, onReason }: FinanceHistoryProps) {
  const [range, setRange] = useState<DateRange | undefined>(undefined)
  const [group, setGroup] = useState<AuditGroupFilter>("ALL")
  const filter: FinanceHistoryFilter = {
    from: range?.from ? isoDay(range.from) : undefined,
    to: range?.from ? isoDay(range.to ?? range.from) : undefined,
    operations: kind === "audit" && group !== "ALL" ? financeAuditGroupOperations[group] : undefined,
  }
  const filtered = Boolean(range?.from) || (kind === "audit" && group !== "ALL")
  const history = useFinanceHistory(peladaId, kind, finance.overview?.revision ?? 0, filter)
  const clear = () => { setRange(undefined); setGroup("ALL") }
  // a reversal names the entry it cancels when that entry is on the same page
  const reversedOf = (originalId: number) => {
    const items: (FinanceMovement | FinanceAudit)[] = history.data?.items ?? []
    const original = items.find(entry => entry.id === originalId)
    return original && "kind" in original ? `Anula: ${original.description}` : "Anula um lançamento anterior"
  }
  const total = history.data?.total ?? 0
  const emptyText = filtered
    ? kind === "cash" ? "Nenhum lançamento neste período" : "Nenhuma alteração neste período"
    : kind === "cash" ? "Nenhum lançamento no caixa ainda." : "Nenhuma alteração registrada ainda."
  return <section className="flex min-w-0 flex-col gap-4" aria-label={kind === "cash" ? "Extrato" : "Histórico de alterações"}>
    {kind === "cash" ? (
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-title font-semibold">Extrato do caixa</h3>
          <DateRangeFilter value={range} onChange={setRange} />
        </div>
        {range?.from && history.data && <p className="text-body-sm text-muted-foreground">{total} {total === 1 ? "lançamento" : "lançamentos"} no período</p>}
      </div>
    ) : (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ToggleGroup type="single" variant="chip" size="chip" value={group} onValueChange={value => { if (value) setGroup(value as AuditGroupFilter) }} className="flex-wrap justify-start" aria-label="Tipo de alteração">
          <ToggleGroupItem value="ALL">Todos</ToggleGroupItem>
          {(Object.keys(financeAuditGroupLabel) as FinanceAuditGroup[]).map(key => <ToggleGroupItem key={key} value={key}>{financeAuditGroupLabel[key]}</ToggleGroupItem>)}
        </ToggleGroup>
        <DateRangeFilter value={range} onChange={setRange} />
      </div>
    )}
    {history.error ? <><FinanceFormError message={history.error} /><Button className="self-start" variant="outline" onClick={history.retry}>Tentar de novo</Button></>
      : !history.data ? <Card className="flex flex-col gap-3 p-4 md:p-5"><Skeleton className="h-12 w-full rounded-inset" /><Skeleton className="h-12 w-full rounded-inset" /><Skeleton className="h-12 w-full rounded-inset" /></Card>
      : history.data.items.length === 0 ? (
        <Card className="flex flex-col items-start gap-3 p-5 md:p-6">
          <p className="text-body text-muted-foreground">{emptyText}</p>
          {filtered && <Button variant="outline" size="sm" onClick={clear}>Limpar filtros</Button>}
        </Card>
      )
      : (
        <Card className="p-2 md:p-3">
          <ItemGroup>
            {history.data.items.map(item => (
              "kind" in item ? (
                <CashMovementItem
                  key={item.id}
                  item={item}
                  peladaId={peladaId}
                  manage={Boolean(finance.overview?.permissions.manage)}
                  locked={finance.locked}
                  reversedLabel={item.originalId !== null ? reversedOf(item.originalId) : null}
                  onReason={onReason}
                />
              ) : (
                <Item key={item.id} className="flex-col items-stretch gap-2.5 px-3 py-3.5">
                  <AuditItem entry={item} members={members} timeZone={timeZone} />
                </Item>
              )
            ))}
          </ItemGroup>
        </Card>
      )}
    {history.data && <ListPagination page={history.page} total={total} size={FINANCE_HISTORY_PAGE_SIZE} noun={kind === "cash" ? ["lançamento", "lançamentos"] : ["registro", "registros"]} onPage={history.setPage} />}
  </section>
}

function CashMovementItem({
  item,
  peladaId,
  manage,
  locked,
  reversedLabel,
  onReason,
}: {
  item: FinanceMovement
  peladaId: number
  manage: boolean
  locked: boolean
  reversedLabel: string | null
  onReason: (action: FinanceReasonAction) => void
}) {
  const positive = !item.amount.startsWith("-") && item.amount !== "0.00"
  const inflow = positive && (item.kind === "RECEIPT" || item.kind === "INCOME" || item.kind === "OPENING")
  const Icon = MOVEMENT_ICONS[item.kind]
  const canReverse = manage && !item.reversed && item.kind !== "REVERSAL"
  return (
    <Item variant="hover" className="items-start gap-3 py-3">
      <ItemMedia
        variant="icon"
        className={cn(
          "mt-0.5",
          item.reversed ? "text-muted-foreground" : inflow ? "bg-success-muted text-success" : "text-muted-foreground",
        )}
      >
        <HugeiconsIcon icon={Icon} aria-hidden />
      </ItemMedia>
      <ItemContent className="gap-1">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <ItemTitle className="flex flex-wrap items-center gap-2 break-words">
              <span className={cn(item.reversed && "text-muted-foreground line-through")}>{item.description}</span>
              {item.reversed && <Badge variant="status" tone="neutral">Anulado</Badge>}
            </ItemTitle>
            <ItemDescription className="mt-0.5">
              {financeMovementLabel[item.kind]} · {formatShortDate(item.effectiveDate)} · {financeMethodLabel[item.method]}
              {item.category ? ` · ${item.category}` : ""}
              {item.dailyLabel ? ` · Sessão ${item.dailyLabel}` : ""}
            </ItemDescription>
            {reversedLabel && <p className="mt-0.5 text-caption text-muted-foreground">{reversedLabel}</p>}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <p
              className={cn(
                "text-right text-body font-semibold tabular-nums",
                item.reversed ? "text-muted-foreground line-through" : inflow ? "text-success" : "text-foreground",
              )}
            >
              {formatFinanceMoney(item.amount)}
            </p>
            {canReverse && (
              <Button
                size="sm"
                variant="ghost"
                className="h-auto px-0 py-0.5 text-caption font-medium text-muted-foreground hover:text-foreground"
                disabled={locked}
                onClick={() =>
                  onReason({
                    title: "Anular lançamento",
                    description: "Use para corrigir um registro equivocado. Para dinheiro devolvido, use Devolver no participante.",
                    signature: `reverse:${item.id}`,
                    run: command => reverseFinanceMovement(peladaId, item.id, command),
                  })
                }
              >
                Anular lançamento
              </Button>
            )}
          </div>
        </div>
      </ItemContent>
    </Item>
  )
}

// "Leal · Recebimento registrado", what it touched, when (pelada's zone), the reason and what changed; the raw JSON stays one tap away
function AuditItem({ entry, members, timeZone }: { entry: FinanceAudit; members: PeladaMember[]; timeZone: string }) {
  const subject = auditSubject(entry)
  const changes = auditChanges(entry, members)
  return <>
    <div className="flex min-w-0 flex-col gap-0.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <p className="break-words text-body">
          <span className="font-semibold">{entry.actorName}</span>
          <span className="text-muted-foreground"> · </span>
          {auditTitle(entry)}
        </p>
        <p className="shrink-0 text-caption tabular-nums text-muted-foreground">{formatInZone(entry.createdAt, timeZone)}</p>
      </div>
      {subject && <p className="break-words text-body-sm text-muted-foreground">{subject}</p>}
    </div>
    {entry.reason && (
      <p className="break-words rounded-control bg-card-elevated px-3 py-2 text-body-sm">
        <span className="font-medium">Motivo:</span> {entry.reason}
      </p>
    )}
    {changes.length > 0 && <ul className="flex flex-col gap-1 text-body-sm">
      {changes.slice(0, MAX_CHANGES).map((change, i) => <li key={`${change.label}-${i}`} className="break-words">
        <span className={change.before || change.after ? "text-muted-foreground" : undefined}>{change.label}</span>
        {change.before !== undefined ? <>: <span className="tabular-nums">{change.before} → {change.after}</span></> : change.after !== undefined ? <>: <span className="tabular-nums">{change.after}</span></> : null}
      </li>)}
      {changes.length > MAX_CHANGES && <li className="text-muted-foreground">e mais {changes.length - MAX_CHANGES}</li>}
    </ul>}
    {(entry.beforeData || entry.afterData) && (
      <Collapsible>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="-ml-3 h-8 text-caption text-muted-foreground hover:text-foreground">Ver dados técnicos</Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-2">
          <div className="flex min-w-0 flex-col gap-2 rounded-control bg-card-elevated p-3 font-mono text-caption text-muted-foreground">
            <p className="break-all"><span className="text-foreground">Antes:</span> {entry.beforeData ?? "—"}</p>
            <p className="break-all"><span className="text-foreground">Depois:</span> {entry.afterData ?? "—"}</p>
          </div>
        </CollapsibleContent>
      </Collapsible>
    )}
  </>
}
