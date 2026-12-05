import { Link, useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { getErrorMessage } from "@/lib/errors"
import { PageContainer } from "@/components/layout/PageContainer"
import ImportFromMessageModal from "@/components/daily/ImportFromMessageModal"
import { useAuth } from "@/hooks/useAuth"
import { Input } from "@/components/ui/input"
import DetailSkeleton from "@/components/daily/DetailSkeleton"
import TeamsSection from "@/components/daily/teams/TeamsSection"
import { ResultsDialog } from "@/components/daily/live/ResultsDialog"
import FinalizeModal from "@/components/daily/live/FinalizeModal"
import DeleteDailyDialog from "@/components/daily/DeleteDailyDialog"
import StatusConfirmDialog from "@/components/daily/StatusConfirmDialog"
import { TeamsEditorSheet } from "@/components/daily/teams/TeamsEditorSheet"
import { dailyTeamPendencies, pendencyLines } from "@/utils/teamDraft"
import LiveSessionCard from "@/components/daily/live/LiveSessionCard"
import { LiveLeagueTable } from "@/components/daily/live/LiveLeagueTable"
import { SavedMatchesList } from "@/components/daily/live/SavedMatchesList"
import { LiveTeamsSection } from "@/components/daily/live/LiveTeamsSection"
import { ChampionHero } from "@/components/daily/finished/ChampionHero"
import { DailyAwardsGrid } from "@/components/daily/finished/DailyAwardsGrid"
import { FinishedSessionTabs } from "@/components/daily/finished/FinishedSessionTabs"
import { DailyHeader } from "@/components/daily/DailyHeader"
import { AttendanceSummaryCard } from "@/components/daily/AttendanceSummaryCard"
import { AttendanceList } from "@/components/daily/AttendanceList"
import { BumpAlert } from "@/components/BumpAlert"
import { SubscriptionNotice } from "@/components/pelada/SubscriptionNotice"
import { useDailyDetail } from "@/components/daily/hooks/useDailyDetail"
import { useMobileHeader, useRefresh } from "@/hooks/useMobileShell"
import { areaPath } from "@/utils/peladaAreas"
import { useDailyModals } from "@/components/daily/hooks/useDailyModals"
import { useDailyActions } from "@/components/daily/hooks/useDailyActions"
import { IMAGE_ACCEPT } from "@/schemas/upload"
import { isDailyOpen } from "@/types/daily"

export default function DailyDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  // Route and account identity own the reads, optimistic mutations and all open dialogs.
  return <DailySession key={`${user?.id}:${id}`} dailyId={Number(id)} />
}

function DailySession({ dailyId }: { dailyId: number }) {
  const { user } = useAuth()
  const { daily, setDaily, loading, accessDenied, error, refetch } = useDailyDetail(dailyId)
  // ← without history goes to the pelada's sessions; the "+" preselects the pelada
  useMobileHeader({ parent: daily ? areaPath(daily.peladaId, "sessions") : undefined, peladaId: daily?.peladaId })
  useRefresh(refetch)

  const {
    resultsMode, openResults, closeResults,
    finalizeOpen, openFinalize, closeFinalize,
    importOpen, openImport, closeImport,
    statusDialog, setStatusDialog,
    deleteOpen, setDeleteOpen,
    teamsEditorOpen, openTeamsEditor, closeTeamsEditor,
    attendanceOpen, setAttendanceOpen,
    fileInputRef,
  } = useDailyModals()

  const actions = useDailyActions({ daily, setDaily, refetch })

  async function handleStatusConfirm() {
    if (!statusDialog) return
    if (await actions.changeStatus(statusDialog.targetStatus)) setStatusDialog(null)
  }

  async function handleSortTeams() {
    // the attendance list collapses once the teams are drawn
    if (await actions.handleSortTeams()) setAttendanceOpen(false)
  }

  function handleChampionUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) void actions.uploadChampion(file)
    e.target.value = ""
  }

  if (loading) return <DetailSkeleton />

  if (accessDenied) {
    return (
      <PageContainer width="narrow">
        <Card className="flex flex-col items-center gap-3 p-8 text-center">
          <h2 className="text-heading font-medium">Acesso negado</h2>
          <p className="text-body-sm text-muted-foreground">Você não faz parte desta pelada.</p>
          <Button variant="outline" asChild className="mt-1">
            <Link to="/home">Voltar ao início</Link>
          </Button>
        </Card>
      </PageContainer>
    )
  }

  if (error || daily == null) {
    return (
      <PageContainer>
        <Alert variant="destructive" className="rounded-card bg-card shadow-card">
          <AlertDescription className="flex flex-col items-start gap-3">
            <p>{getErrorMessage(error, "Não foi possível carregar a sessão")}</p>
            <Button variant="outline" onClick={() => void refetch()}>Tentar novamente</Button>
          </AlertDescription>
        </Alert>
      </PageContainer>
    )
  }

  const isCurrentUserConfirmed = user != null && daily.confirmedPlayers.some((p) => p.id === user.id)
  const open = isDailyOpen(daily.status)
  const preStart = open || daily.status === "CANCELED"

  return (
    <div className="page-enter flex flex-1 flex-col">
      <PageContainer>
        <DailyHeader
          daily={daily}
          onImportFromMessage={openImport}
          onConfirmDaily={() =>
            setStatusDialog({
              targetStatus: "CONFIRMED",
              title: "Confirmar sessão",
              description: "A sessão passa a confirmada. A lista de presença continua aberta até a sessão começar.",
              variant: "brand",
            })
          }
          onStartSession={() => {
            // short teams and confirmed players without a team don"t block, but the admin reads them first
            const details = pendencyLines(dailyTeamPendencies(daily), daily.playersPerTeam)
            setStatusDialog({
              targetStatus: "IN_COURSE",
              title: "Iniciar sessão",
              description: details.length > 0
                ? "Há pendências nos times. A sessão fica ao vivo e a presença e os times não podem mais mudar."
                : "A sessão fica ao vivo e a presença e os times não podem mais mudar.",
              details,
              confirmLabel: details.length > 0 ? "Iniciar mesmo assim" : undefined,
            })
          }}
          onCancelDaily={() =>
            setStatusDialog({
              targetStatus: "CANCELED",
              title: "Cancelar sessão",
              description: "A sessão será cancelada. Essa ação não pode ser desfeita.",
            })
          }
          onEditResults={() => openResults("edit")}
          onFinalizeDaily={openFinalize}
          onChangeChampionPhoto={() => fileInputRef.current?.click()}
          onDeleteDaily={() => setDeleteOpen(true)}
        />

        <SubscriptionNotice
          peladaId={daily.peladaId}
          subscription={daily.subscription}
          isCreator={user != null && daily.creatorId === user.id}
          timeZone={daily.timeZone}
        />

        {daily.myBump && (
          <BumpAlert
            bump={daily.myBump}
            timeZone={daily.timeZone}
            pending={actions.dismissBumpLoading}
            onDismiss={actions.dismissBump}
          />
        )}

        {preStart && (
          <>
            {open && (
              <AttendanceSummaryCard
                daily={daily}
                isConfirmed={isCurrentUserConfirmed}
                pending={actions.confirmLoading}
                onToggle={() => actions.toggleAttendance(isCurrentUserConfirmed)}
              />
            )}
            <AttendanceList
              daily={daily}
              open={attendanceOpen ?? daily.teams.length === 0}
              onOpenChange={setAttendanceOpen}
              canManage={daily.isAdmin && open}
              togglingId={actions.adminToggleLoading}
              confirmAllPending={actions.confirmAllLoading}
              onConfirm={(userId) => actions.adminToggle(userId, true)}
              onUnconfirm={(userId) => actions.adminToggle(userId, false)}
              onConfirmAll={actions.confirmAll}
            />
            <TeamsSection
              daily={daily}
              sortLoading={actions.sortLoading}
              swapLoading={actions.swapLoading}
              selectedPlayer={actions.selectedPlayer}
              onSortTeams={handleSortTeams}
              onPlayerClick={actions.handlePlayerClick}
              currentUserId={user?.id ?? null}
              onTeamNameChange={actions.changeTeamName}
              onTeamColorChange={actions.changeTeamColor}
              onEditTeams={openTeamsEditor}
            />
          </>
        )}

        {daily.status === "IN_COURSE" && (
          <>
            <LiveSessionCard daily={daily} onEnterResults={() => openResults("add")} onFinalize={openFinalize} />
            <section className="grid grid-cols-1 items-start gap-4 md:gap-5 min-[1100px]:grid-cols-2">
              <LiveLeagueTable daily={daily} />
              <SavedMatchesList daily={daily} />
            </section>
            <LiveTeamsSection daily={daily} />
          </>
        )}

        {daily.status === "FINISHED" && (
          <>
            <ChampionHero
              daily={daily}
              uploadLoading={actions.uploadLoading}
              onChangePhoto={() => fileInputRef.current?.click()}
            />
            <DailyAwardsGrid daily={daily} />
            <FinishedSessionTabs daily={daily} />
          </>
        )}
      </PageContainer>

      {/* Champion photo picker, opened from the header menu */}
      {daily.status === "FINISHED" && daily.isAdmin && (
        <Input ref={fileInputRef} type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={handleChampionUpload} />
      )}

      {resultsMode && (
        <ResultsDialog
          daily={daily}
          mode={resultsMode}
          onClose={closeResults}
          onSaved={(updated) => {
            setDaily(updated)
            closeResults()
          }}
        />
      )}

      {finalizeOpen && (
        <FinalizeModal
          daily={daily}
          onClose={closeFinalize}
          onSuccess={(updated) => {
            setDaily(updated)
            closeFinalize()
          }}
        />
      )}

      {importOpen && (
        <ImportFromMessageModal
          daily={daily}
          onClose={closeImport}
          onSuccess={(updated) => {
            setDaily(updated)
            closeImport()
          }}
        />
      )}

      {teamsEditorOpen && daily.isAdmin && open && (
        <TeamsEditorSheet daily={daily} onSave={actions.saveTeams} refetch={refetch} onClose={closeTeamsEditor} />
      )}

      {statusDialog && (
        <StatusConfirmDialog
          title={statusDialog.title}
          description={statusDialog.description}
          details={statusDialog.details}
          confirmLabel={statusDialog.confirmLabel}
          variant={statusDialog.variant}
          loading={actions.statusLoading}
          onConfirm={handleStatusConfirm}
          onClose={() => setStatusDialog(null)}
        />
      )}

      {deleteOpen && daily.isAdmin && (
        <DeleteDailyDialog
          dailyId={daily.id}
          peladaId={daily.peladaId}
          dailyDate={daily.dailyDate}
          onClose={() => setDeleteOpen(false)}
        />
      )}
    </div>
  )
}
