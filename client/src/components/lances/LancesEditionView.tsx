import { useState } from "react"
import { LancesHighlightPhotos } from "@/components/lances/LancesHighlightPhotos"
import { LancesReturn, LancesStory } from "@/components/lances/LancesStory"
import { editionLabel, editionPeriod, editionYears } from "@/components/lances/editionLabels"
import { useLancesEdition } from "@/components/lances/useLancesEdition"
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
import { areaPath } from "@/utils/peladaAreas"

export function LancesEditionView({ seasonId }: { seasonId: string }) {
  const { pelada, isAdmin, isCreator, writable } = usePeladaWorkspace()
  const id = Number(seasonId)
  const valid = /^\d+$/.test(seasonId) && Number.isSafeInteger(id) && id > 0
  const { summary, loading, failed, refetch, publishedAt, saving, publish } = useLancesEdition(pelada.id, valid ? id : null)
  const [publishing, setPublishing] = useState(false)
  const [editingPhoto, setEditingPhoto] = useState(false)
  const isDraft = summary != null && publishedAt === null
  const back = areaPath(pelada.id, "lances")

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
    <LancesStory
      name={pelada.name} back={back} scenes={scenes} cover={summary.cover}
      suspended={editingPhoto || publishing || saving}
      editionActions={editionActions}
      sceneActions={({ award }) => isAdmin && award && (
        <LancesHighlightPhotos key={award.type} summary={{ ...summary, publishedAt: publishedAt ?? null }} award={award}
          onSaved={refetch} open={editingPhoto} onOpenChange={setEditingPhoto} />
      )}
    />
  )
}
