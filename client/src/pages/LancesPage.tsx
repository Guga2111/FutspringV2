import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { getLancesEditions } from "@/api/peladas"
import { editionLabel, editionPeriod } from "@/components/lances/editionLabels"
import { LancesEditionView } from "@/components/lances/LancesEditionView"
import { usePeladaRead } from "@/components/pelada/hooks/usePeladaRead"
import { usePeladaWorkspace } from "@/components/pelada/hooks/usePeladaWorkspace"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { areaPath } from "@/utils/peladaAreas"

export default function LancesPage() {
  const { seasonId } = useParams<{ seasonId: string }>()
  const { pelada } = usePeladaWorkspace()
  return seasonId === undefined
    ? <Editions key={pelada.id} />
    : <LancesEditionView key={`${pelada.id}:${seasonId}`} seasonId={seasonId} />
}

function Editions() {
  const { pelada, isAdmin } = usePeladaWorkspace()
  const [page, setPage] = useState(0)
  const { data, loading, failed, refetch } = usePeladaRead(getLancesEditions, pelada.id, page)
  const path = areaPath(pelada.id, "lances")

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
          {data.editions.map((edition) => (
            <Item key={edition.seasonId} variant="hover" className="border border-border" asChild>
              <Link to={`${path}/${edition.seasonId}`}>
                <ItemContent>
                  <ItemTitle>{editionLabel(edition)}</ItemTitle>
                  <ItemDescription>{editionPeriod(edition)}</ItemDescription>
                </ItemContent>
                {edition.publishedAt === null && <Badge variant="secondary">Rascunho</Badge>}
              </Link>
            </Item>
          ))}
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
