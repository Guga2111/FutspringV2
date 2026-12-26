import { useState } from "react"
import { PlayIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Link, useParams } from "react-router-dom"
import { getLancesEditions } from "@/api/peladas"
import { LancesAppearanceDialog } from "@/components/lances/LancesAppearanceDialog"
import { LancesCover } from "@/components/lances/LancesCover"
import { editionLabel, editionPeriod, editionYears } from "@/components/lances/editionLabels"
import { LancesEditionView } from "@/components/lances/LancesEditionView"
import { usePeladaRead } from "@/components/pelada/hooks/usePeladaRead"
import { usePeladaWorkspace } from "@/components/pelada/hooks/usePeladaWorkspace"
import { useMyPeladasContext } from "@/hooks/useMyPeladasContext"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { lancesEditionPath } from "@/utils/peladaAreas"

export default function LancesPage() {
  const { seasonId } = useParams<{ seasonId: string }>()
  const { pelada } = usePeladaWorkspace()
  return seasonId === undefined
    ? <Editions key={pelada.id} />
    : <LancesEditionView key={`${pelada.id}:${seasonId}`} seasonId={seasonId} />
}

function Editions() {
  const { pelada, isAdmin } = usePeladaWorkspace()
  const { reload: reloadHome } = useMyPeladasContext()
  const [page, setPage] = useState(0)
  const { data, loading, failed, refetch } = usePeladaRead(getLancesEditions, pelada.id, page)

  return (
    <section className="flex flex-col gap-4" aria-label="Edições do Lances">
      {isAdmin && (
        <Button className="self-start" variant="outline" size="sm" asChild>
          <Link to={`/pelada/${pelada.id}/settings#lances`}>Configurar publicação</Link>
        </Button>
      )}
      {loading && <Skeleton className="h-28 w-full" />}
      {failed && (
        <Card><CardContent className="flex flex-wrap items-center gap-3 pt-5">
          <p className="text-sm text-muted-foreground">Não foi possível carregar as edições.</p>
          <Button variant="outline" size="sm" onClick={refetch}>Tentar de novo</Button>
        </CardContent></Card>
      )}
      {data?.editions.length === 0 && (
        <Card><CardContent className="pt-5 text-sm text-muted-foreground">
          {isAdmin ? "As edições ficam disponíveis aqui depois do fechamento da temporada." : "Nenhuma edição publicada."}
        </CardContent></Card>
      )}
      {!!data?.editions.length && (
        <ItemGroup className="gap-2">
          {data.editions.map((edition, index) => {
            const draft = edition.publishedAt === null
            return (
              <Item key={edition.seasonId} className="gap-3 border border-border p-2 sm:p-3">
                <div className="relative">
                  <LancesCover cover={edition.cover} className="w-16 sm:w-32" />
                  {isAdmin && (
                    <LancesAppearanceDialog edition={edition} onSaved={() => { void Promise.all([refetch(), reloadHome()]) }} />
                  )}
                </div>
                <ItemContent>
                  <ItemTitle className="break-words">{editionLabel(edition)}</ItemTitle>
                  <ItemDescription>
                    {edition.title && <span>{editionYears(edition)} · </span>}
                    {editionPeriod(edition)}
                  </ItemDescription>
                  {draft && <Badge variant="secondary" className="self-start">Rascunho</Badge>}
                </ItemContent>
                <ItemActions>
                  <Button asChild variant={page === 0 && index === 0 ? "brand" : "secondary"} size="sm">
                    <Link to={lancesEditionPath(pelada.id, edition.seasonId)}>
                      {!draft && <HugeiconsIcon icon={PlayIcon} aria-hidden className="hidden sm:block" />}
                      {draft ? "Pré-visualizar" : "Reviver"}
                    </Link>
                  </Button>
                </ItemActions>
              </Item>
            )
          })}
        </ItemGroup>
      )}
      {(page > 0 || data?.hasMore) && (
        <nav aria-label="Páginas de edições" className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}>Anterior</Button>
          <Button variant="outline" size="sm" disabled={!data?.hasMore || loading} onClick={() => setPage(page + 1)}>Próxima</Button>
        </nav>
      )}
    </section>
  )
}
