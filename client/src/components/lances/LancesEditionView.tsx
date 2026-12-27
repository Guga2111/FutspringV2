import { Share08Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useMemo, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { LancesHighlightPhotos } from "@/components/lances/LancesHighlightPhotos"
import { LancesReturn, LancesStory } from "@/components/lances/LancesStory"
import { editionLabel, editionPeriod, editionYears } from "@/components/lances/editionLabels"
import { useLancesEdition } from "@/components/lances/useLancesEdition"
import { LancesShareDialog } from "@/components/lances/share/LancesShareDialog"
import { usePeladaWorkspace } from "@/components/pelada/hooks/usePeladaWorkspace"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { SUBSCRIPTION_NOTICE_ID, SubscriptionNotice } from "@/components/pelada/SubscriptionNotice"
import { lancesScenes } from "@/utils/lancesScenes"
import { lancesShareCards, lancesShareTarget } from "@/utils/lancesShare"
import { areaPath } from "@/utils/peladaAreas"

export function LancesEditionView({ seasonId }: { seasonId: string }) {
  const { pelada, isAdmin, isCreator, writable } = usePeladaWorkspace()
  const id = Number(seasonId)
  const valid = /^\d+$/.test(seasonId) && Number.isSafeInteger(id) && id > 0
  const { summary, loading, failed, refetch, publishedAt, saving, publish } = useLancesEdition(pelada.id, valid ? id : null)
  const [publishing, setPublishing] = useState(false)
  const [editingPhoto, setEditingPhoto] = useState(false)
  const [shareCard, setShareCard] = useState<string | null>(null)
  const shareTrigger = useRef<HTMLButtonElement>(null)
  const [search, setSearch] = useSearchParams()
  const publishedSummary = useMemo(() => summary && publishedAt ? { ...summary, publishedAt } : null, [summary, publishedAt])
  const cards = useMemo(() => publishedSummary ? lancesShareCards(publishedSummary) : [], [publishedSummary])
  const linked = lancesShareTarget(publishedAt ?? null, cards, search)
  const share = linked ? { card: linked.card.id, format: linked.format } : shareCard ? { card: shareCard, format: "feed" as const } : null
  const isDraft = summary != null && publishedAt === null
  const back = areaPath(pelada.id, "lances")

  function closeShare() {
    setShareCard(null)
    if (linked) {
      const next = new URLSearchParams(search)
      next.delete("cartao")
      next.delete("formato")
      setSearch(next, { replace: true, preventScrollReset: true })
    }
  }

  if (!summary || (isDraft && !isAdmin)) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-col items-start gap-4 p-4">
        <LancesReturn to={back} />
        {loading ? <Skeleton className="h-96 w-full" /> : failed ? (
          <Alert variant="destructive" className="flex flex-wrap items-center gap-3">
            <AlertDescription>Não foi possível carregar a edição.</AlertDescription>
            <Button variant="outline" size="sm" onClick={refetch}>Tentar de novo</Button>
          </Alert>
        ) : <Alert><AlertDescription>Edição indisponível.</AlertDescription></Alert>}
      </main>
    )
  }

  const scenes = lancesScenes(summary, editionLabel(summary), editionYears(summary), editionPeriod(summary))
  const editionActions = isAdmin && (isDraft || !writable) ? (
    <div className="space-y-2 bg-background px-[4%] pb-3">
      <SubscriptionNotice peladaId={pelada.id} subscription={pelada.subscription} isCreator={isCreator} timeZone={pelada.timeZone} />
      {isDraft && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Badge tone="warning">Prévia para admins</Badge>
          <AlertDialog open={publishing} onOpenChange={setPublishing}>
            <AlertDialogTrigger asChild>
              <Button variant="secondary" size="sm" disabled={!writable || saving}
                aria-describedby={writable ? undefined : SUBSCRIPTION_NOTICE_ID}>
                {saving ? "Publicando…" : "Publicar edição"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Publicar esta edição?</AlertDialogTitle>
                <AlertDialogDescription>
                  A edição ficará disponível para os membros da pelada. Depois de publicada, ela continua disponível no Lances.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={publish}>Publicar</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
    </div>
  ) : null

  return (
    <>
      <LancesStory
        name={pelada.name} back={back} scenes={scenes} cover={summary.cover}
        initialStep={Math.max(0, scenes.findIndex(({ id }) => id === linked?.card.award?.type))}
        suspended={editingPhoto || publishing || saving || !!(publishedSummary && share)}
        editionActions={editionActions}
        sceneActions={({ award }) => (
          <>
            {isAdmin && award && (
              <LancesHighlightPhotos key={award.type} summary={{ ...summary, publishedAt: publishedAt ?? null }} award={award}
                onSaved={refetch} open={editingPhoto} onOpenChange={setEditingPhoto} />
            )}
            {publishedSummary && (
              <Button ref={shareTrigger} variant="secondary" aria-haspopup="dialog"
                onClick={() => setShareCard(award?.type ?? "resumo")}>
                <HugeiconsIcon icon={Share08Icon} aria-hidden />Compartilhar
              </Button>
            )}
          </>
        )}
      />
      {publishedSummary && share && (
        <LancesShareDialog key={linked ? `${linked.card.id}:${linked.format}` : "share"} peladaId={pelada.id} name={pelada.name}
          summary={publishedSummary} cards={cards} initial={share} returnFocus={shareTrigger} onClose={closeShare} />
      )}
    </>
  )
}
