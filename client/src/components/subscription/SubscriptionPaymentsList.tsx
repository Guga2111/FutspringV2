import { Card } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { subscriptionPlanLabel, type CreatorSubscriptionPayment } from "@/types/subscription"
import { formatFinanceMoney } from "@/utils/finance"
import { formatBillingDate, formatIsoDate } from "@/utils/platform"

export function SubscriptionPaymentsList({ payments }: { payments: CreatorSubscriptionPayment[] }) {
  return (
    <section aria-labelledby="subscription-payments" className="flex flex-col gap-3">
      <h2 id="subscription-payments" className="text-heading font-medium">Pagamentos anteriores</h2>
      <Card className="p-2">
        {payments.length === 0 ? (
          <p className="px-3 py-2 text-body-sm text-muted-foreground">Nenhum pagamento ainda.</p>
        ) : (
          <ItemGroup aria-labelledby="subscription-payments" className="gap-0.5">
            {payments.map((payment) => (
              <Item key={`${payment.paidOn}-${payment.periodEnd}`}>
                <ItemContent>
                  <ItemTitle>{formatIsoDate(payment.paidOn)} · {subscriptionPlanLabel[payment.plan]}</ItemTitle>
                  <ItemDescription>Válido até {formatBillingDate(payment.periodEnd)}</ItemDescription>
                </ItemContent>
                <ItemActions className="font-medium tabular-nums">{formatFinanceMoney(payment.amount)}</ItemActions>
              </Item>
            ))}
          </ItemGroup>
        )}
      </Card>
    </section>
  )
}
