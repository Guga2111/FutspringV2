import { Link } from "react-router-dom"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { LancesCover } from "@/components/lances/LancesCover"
import { LancesHighlightPortrait } from "@/components/lances/LancesHighlight"
import { LancesHighlightPhotos } from "@/components/lances/LancesHighlightPhotos"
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { SUBSCRIPTION_NOTICE_ID } from "@/components/pelada/SubscriptionNotice"
import { awardTypeLabel, type PeladaSeasonSummary } from "@/types/pelada"
import { parseLocalDate } from "@/utils/dates"
import { areaPath } from "@/utils/peladaAreas"

export function LancesEditionView({ seasonId }: { seasonId: string }) {
  const { pelada, isAdmin, writable } = usePeladaWorkspace()
  const id = Number(seasonId)
  const valid = /^\d+$/.test(seasonId) && Number.isSafeInteger(id) && id > 0
  const { summary, loading, failed, refetch, publishedAt, saving, publish } = useLancesEdition(pelada.id, valid ? id : null)
  const isDraft = summary != null && publishedAt === null
  const ready = summary != null && (!isDraft || isAdmin)

  return (
    <div className="flex flex-col gap-4">
      <Button variant="outline" size="sm" className="self-start" asChild>
        <Link to={areaPath(pelada.id, "lances")}>Todas as edições</Link>
      </Button>
      {loading ? <Skeleton className="h-48 w-full" /> : failed ? (
        <Alert variant="destructive" className="flex flex-wrap items-center gap-3">
          <AlertDescription>Não foi possível carregar a edição.</AlertDescription>
          <Button variant="outline" size="sm" onClick={refetch}>Tentar de novo</Button>
        </Alert>
      ) : !ready ? (
        <Alert><AlertDescription>Edição indisponível.</AlertDescription></Alert>
      ) : (
        <>
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {summary.cover && <LancesCover cover={summary.cover} className="w-20 sm:w-32" />}
              <div className="min-w-0">
                <h2 className="break-words text-heading font-medium">{editionLabel(summary)}</h2>
                <p className="text-sm text-muted-foreground">
                  {summary.title && <span>{editionYears(summary)} · </span>}
                  {editionPeriod(summary)}
                </p>
              </div>
            </div>
            {isDraft && (
              <div className="flex flex-wrap items-center gap-3">
                <Badge tone="warning">Prévia para admins</Badge>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="brand"
                      disabled={!writable || saving}
                      aria-describedby={writable ? undefined : SUBSCRIPTION_NOTICE_ID}
                    >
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
          </header>
          <EditionSummary summary={summary} isAdmin={isAdmin} refetch={refetch} />
        </>
      )}
    </div>
  )
}

function EditionSummary({ summary, isAdmin, refetch }: {
  summary: PeladaSeasonSummary
  isAdmin: boolean
  refetch: () => Promise<void>
}) {
  const stats = [
    { label: "Sessões", value: summary.sessions },
    { label: "Partidas", value: summary.matches },
    { label: "Gols", value: summary.goals },
  ]
  const records = [
    { label: "Gols no mês", entries: summary.goalRecords },
    { label: "Jogadores no mês", entries: summary.playerRecords },
  ]

  return (
    <Card>
      <CardHeader><CardTitle>Resumo da temporada</CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-5">
        <dl className="grid grid-cols-3 gap-3">
          {stats.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-heading font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {(summary.goalRecords.length > 0 || summary.playerRecords.length > 0) && (
          <>
            <Separator />
            <section className="flex flex-col gap-3">
              <h3 className="text-body font-semibold">Recordes</h3>
              <dl className="grid gap-3 sm:grid-cols-2">
                {records.filter(({ entries }) => entries.length > 0).map(({ label, entries }) => (
                  <div key={label}>
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    {entries.map(({ month, count }) => (
                      <dd key={month} className="text-sm tabular-nums">
                        {count} · {format(parseLocalDate(`${month}-01`), "MMMM 'de' yyyy", { locale: ptBR })}
                      </dd>
                    ))}
                  </div>
                ))}
              </dl>
            </section>
          </>
        )}
        {summary.awards.length > 0 && (
          <>
            <Separator />
            <section className="flex flex-col gap-3">
              <h3 className="text-body font-semibold">Prêmios</h3>
              <dl className="grid gap-3 sm:grid-cols-2">
                {summary.awards.map((award) => (
                  <div key={award.type} className="flex min-w-0 flex-col gap-2">
                    <dt className="text-sm text-muted-foreground">{awardTypeLabel[award.type]}</dt>
                    {award.winners.length === 0 && <dd className="text-sm">Sem vencedor</dd>}
                    {award.winners.map((winner, index) => (
                      <dd key={winner.userId ?? `removed-${index}`} className="flex items-center gap-2 text-sm tabular-nums">
                        <LancesHighlightPortrait winner={winner} className="w-11 text-xs" />
                        <span className="min-w-0 break-words">
                          {winner.username} · {winner.count}{winner.attendancePercentage === null ? "" : ` (${winner.attendancePercentage}%)`}
                        </span>
                      </dd>
                    ))}
                    {isAdmin && award.winners.some((winner) => winner.userId !== null) && (
                      <dd><LancesHighlightPhotos summary={summary} award={award} onSaved={refetch} /></dd>
                    )}
                  </div>
                ))}
              </dl>
            </section>
          </>
        )}
      </CardContent>
    </Card>
  )
}
