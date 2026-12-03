import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import type { PlatformEvent } from "@/types/platform"
import { eventLine, formatBillingDate } from "@/utils/platform"

export function SubscriptionEventList({ events }: { events: PlatformEvent[] }) {
  if (events.length === 0) return <p className="text-body text-muted-foreground">Nenhum evento.</p>
  return (
    <ItemGroup className="-mx-1">
      {events.map((event) => (
        <Item key={event.id}>
          <ItemContent>
            <ItemTitle className="break-words">{eventLine(event)}</ItemTitle>
            <ItemDescription className="break-words">
              {formatBillingDate(event.createdAt)}
              {event.note && ` · ${event.note}`}
            </ItemDescription>
          </ItemContent>
        </Item>
      ))}
    </ItemGroup>
  )
}
