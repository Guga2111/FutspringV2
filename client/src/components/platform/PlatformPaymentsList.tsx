import { Link } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { cn } from "@/lib/utils"
import type { PlatformPayment } from "@/types/platform"
import { subscriptionPlanLabel } from "@/types/subscription"
import { formatFinanceMoney } from "@/utils/finance"
import { formatBillingDate, formatIsoDate } from "@/utils/platform"

interface PlatformPaymentsListProps {
  payments: PlatformPayment[]
  showPelada?: boolean
  disablingVoid?: boolean
  onVoid?: (payment: PlatformPayment, trigger: HTMLButtonElement) => void
}

// Recorded payments, newest first. A voided one stays listed with its reason.
export function PlatformPaymentsList({ payments, showPelada, disablingVoid, onVoid }: PlatformPaymentsListProps) {
  if (payments.length === 0) return <p className="text-body text-muted-foreground">Nenhum pagamento registrado.</p>
  return (
    <ItemGroup className="-mx-1">
      {payments.map((payment) => {
        const voided = payment.voidedAt !== null
        const label = showPelada ? payment.peladaName : subscriptionPlanLabel[payment.plan]
        return (
          <Item key={payment.id} className="flex-wrap items-start gap-y-0">
            <ItemContent className="basis-40">
              <ItemTitle className="break-words">
                {showPelada && payment.peladaId ? (
                  <Link to={`/admin/peladas/${payment.peladaId}`} className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {label}
                  </Link>
                ) : (
                  <>{label}{showPelada && " (excluída)"}</>
                )}
              </ItemTitle>
              {showPelada && (
                <ItemDescription className="break-words">{payment.payerName} · {subscriptionPlanLabel[payment.plan]}</ItemDescription>
              )}
              <ItemDescription className="break-words">
                Pago em {formatIsoDate(payment.paidOn)} · vale até {formatBillingDate(payment.periodEnd)}
                {payment.recordedBy && ` · registrado por ${payment.recordedBy.username}`}
              </ItemDescription>
              {payment.note && <ItemDescription className="break-words">{payment.note}</ItemDescription>}
              {voided && payment.voidReason && <ItemDescription className="break-words">Motivo do estorno: {payment.voidReason}</ItemDescription>}
            </ItemContent>
            <ItemActions className="ml-auto flex-col items-end gap-1">
              <span className={cn("text-body font-medium tabular-nums", voided ? "text-muted-foreground line-through" : "text-success")}>
                {formatFinanceMoney(payment.amount)}
              </span>
              {voided && <Badge variant="status" tone="destructive">Estornado</Badge>}
              {onVoid && !voided && (
                <Button variant="ghost" size="sm" disabled={disablingVoid} onClick={(event) => onVoid(payment, event.currentTarget)}>
                  Estornar
                </Button>
              )}
            </ItemActions>
          </Item>
        )
      })}
    </ItemGroup>
  )
}
