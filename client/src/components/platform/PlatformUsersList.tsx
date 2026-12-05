import { Link } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { Card } from "@/components/ui/card"
import type { PlatformUserItem } from "@/types/platform"
import { formatBillingDate } from "@/utils/platform"

// Every account, newest first: sign-up, peladas created (to the panel's page), how many it plays in, the trial
export function PlatformUsersList({ users }: { users: PlatformUserItem[] }) {
  return (
    <Card className="p-2 md:p-3">
      <ItemGroup>
        {users.map((user) => (
          <Item key={user.id}>
            <ItemContent>
              <ItemTitle className="flex flex-wrap items-center gap-2 break-words">
                <span className="font-medium">{user.username}</span>
                {user.isDeleted && (
                  <Badge variant="status">
                    Excluída
                  </Badge>
                )}
              </ItemTitle>
              <ItemDescription className="break-all">{user.email}</ItemDescription>
              <span className="text-caption text-muted-foreground">
                {user.createdAt ? `Cadastro em ${formatBillingDate(user.createdAt)}` : "Cadastro sem data"} · participa de{" "}
                {user.memberOf} {user.memberOf === 1 ? "pelada" : "peladas"} ·{" "}
                {user.trialUsedAt ? `teste usado em ${formatBillingDate(user.trialUsedAt)}` : "teste não usado"}
              </span>
              {user.peladasCreated.length > 0 && (
                <span className="flex flex-wrap gap-x-3 gap-y-1 text-caption">
                  <span className="text-muted-foreground">Criou:</span>
                  {user.peladasCreated.map((pelada) => (
                    <Link key={pelada.id} to={`/admin/peladas/${pelada.id}`} className="break-all rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      {pelada.name}
                    </Link>
                  ))}
                </span>
              )}
            </ItemContent>
          </Item>
        ))}
      </ItemGroup>
    </Card>
  )
}
