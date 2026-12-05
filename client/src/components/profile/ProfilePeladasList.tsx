import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon, Shield01Icon } from "@hugeicons/core-free-icons"
import { PeladaAvatar } from "@/components/PeladaAvatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { dayOfWeekLabel } from "@/lib/constants"
import type { PeladaResponse } from "@/types/pelada"

interface ProfilePeladasListProps {
  peladas: PeladaResponse[]
  loading: boolean
  isOwnProfile: boolean
}

// The user's peladas (or the ones the viewer shares with them) as link rows
export function ProfilePeladasList({ peladas, loading, isOwnProfile }: ProfilePeladasListProps) {
  return (
    <Card>
      <CardHeader className="p-4 pb-2 md:p-5 md:pb-2">
        <CardTitle className="text-title font-semibold">{isOwnProfile ? "Peladas" : "Peladas em comum"}</CardTitle>
      </CardHeader>
      <CardContent className="p-2 pt-0 md:p-3 md:pt-0">
        {loading ? (
          <div className="grid gap-1 md:grid-cols-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3 p-2">
                <Skeleton className="size-11 rounded-inset" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : peladas.length === 0 ? (
          <p className="px-2 pb-2 text-body text-muted-foreground md:px-2">
            {isOwnProfile ? "Você ainda não está em nenhuma pelada." : "Vocês não têm peladas em comum."}
          </p>
        ) : (
          <ul className="grid gap-1 md:grid-cols-2">
            {peladas.map((pelada) => (
              <li key={pelada.id}>
                <Item asChild variant="hover">
                  <Link to={`/pelada/${pelada.id}`}>
                    <ItemMedia>
                      <PeladaAvatar name={pelada.name} image={pelada.image} className="size-10 rounded-inset text-body" />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle className="flex min-w-0 items-center gap-2">
                        <span className="truncate">{pelada.name}</span>
                        {/* isAdmin describes the caller's role */}
                        {isOwnProfile && pelada.isAdmin && (
                          <Badge variant="status" tone="brand">
                            <HugeiconsIcon icon={Shield01Icon} aria-hidden />
                            Admin
                          </Badge>
                        )}
                      </ItemTitle>
                      <ItemDescription className="truncate">
                        {dayOfWeekLabel(pelada.dayOfWeek)} · {pelada.timeOfDay} ·{" "}
                        {pelada.memberCount === 1 ? "1 membro" : `${pelada.memberCount} membros`}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <HugeiconsIcon icon={ArrowRight01Icon} className="size-4 text-muted-foreground" aria-hidden />
                    </ItemActions>
                  </Link>
                </Item>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
