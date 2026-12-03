import { Badge } from "@/components/ui/badge"
import { subscriptionStatusLabel, subscriptionStatusTone, type SubscriptionStatus } from "@/types/subscription"

export function SubscriptionStatusBadge({ status }: { status: SubscriptionStatus }) {
  return (
    <Badge variant="status" tone={subscriptionStatusTone[status]}>
      {subscriptionStatusLabel[status]}
    </Badge>
  )
}
