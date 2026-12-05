import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import type { PlatformAttention, PlatformOverview } from "@/types/platform"
import { formatBillingDate } from "@/utils/platform"

function Group({ title, items, dateLabel }: { title: string; items: PlatformAttention[]; dateLabel: string }) {
  if (items.length === 0) return null
  return (
    <section className="flex flex-col gap-1">
      <h3 className="text-label text-muted-foreground">{title} ({items.length})</h3>
      <ItemGroup role="list" className="-mx-1">
        {items.map((item) => (
          <div role="listitem" key={item.id}>
            <Item asChild variant="hover">
              <Link to={`/admin/peladas/${item.id}`}>
                <ItemContent>
                  <ItemTitle className="break-words">{item.name}</ItemTitle>
                  <ItemDescription>{dateLabel} {formatBillingDate(item.date)}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <HugeiconsIcon aria-hidden icon={ArrowRight01Icon} className="size-4 text-muted-foreground" />
                </ItemActions>
              </Link>
            </Item>
          </div>
        ))}
      </ItemGroup>
    </section>
  )
}

export function AttentionList({ overview }: { overview: PlatformOverview }) {
  const pastDue = overview.counts.PAST_DUE
  const empty = overview.pixClaimed.length === 0 && overview.trialsEndingSoon.length === 0 && pastDue === 0
  return (
    <Card>
      <CardHeader>
        <CardTitle>Precisa de você</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {empty ? (
          <p className="text-body text-muted-foreground">Nada pendente agora.</p>
        ) : (
          <>
            <Group title="Pix informados" items={overview.pixClaimed} dateLabel="Informado em" />
            <Group title="Testes vencendo" items={overview.trialsEndingSoon} dateLabel="Até" />
            {pastDue > 0 && (
              <Item asChild variant="hover" className="-mx-1">
                <Link to="/admin/peladas?estado=PAST_DUE">
                  <ItemContent>
                    <ItemTitle>{pastDue} {pastDue === 1 ? "pelada em atraso" : "peladas em atraso"}</ItemTitle>
                  </ItemContent>
                  <ItemActions>
                    <HugeiconsIcon aria-hidden icon={ArrowRight01Icon} className="size-4 text-muted-foreground" />
                  </ItemActions>
                </Link>
              </Item>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
