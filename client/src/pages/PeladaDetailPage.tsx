import { lazy, Suspense, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { BubbleChatIcon, PlusSignIcon, Settings01Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { PageContainer } from "@/components/layout/PageContainer"
import { Link, Outlet, useLocation, useNavigate, useParams } from "react-router-dom"
import { MobileHeaderActions, MobileHeaderLink } from "@/components/layout/mobile/MobileHeaderActions"
import type { PeladaMember } from "@/types/pelada"
import type { BulkMemberAction } from "@/utils/bulkMemberActions"
import { useAuth } from "@/hooks/useAuth"
import { useIsMobile } from "@/hooks/useIsMobile"
import { useMobileHeader, useRefresh } from "@/hooks/useMobileShell"
import { getPeladaAwards, getRanking } from "@/api/peladas"
import { usePeladaSeasons } from "@/components/pelada/hooks/usePeladaSeasons"
import { usePeladaRead } from "@/components/pelada/hooks/usePeladaRead"
import { usePeladaDetail } from "@/components/pelada/hooks/usePeladaDetail"
import { usePeladaActions } from "@/components/pelada/hooks/usePeladaActions"
import type { PeladaWorkspace } from "@/components/pelada/hooks/usePeladaWorkspace"
import { PeladaChat } from "@/components/pelada/PeladaChat"
import { HeaderAreaTabs } from "@/components/layout/header/HeaderAreaTabs"
import { PeladaPageHeader } from "@/components/pelada/PeladaPageHeader"
import { DetailSkeleton } from "@/components/pelada/DetailSkeleton"
import { InvitePlayerDialog } from "@/components/pelada/members/InvitePlayerDialog"
import { ConfirmRemoveDialog } from "@/components/pelada/members/ConfirmRemoveDialog"
import { CreateSessionDialog } from "@/components/pelada/sessions/CreateSessionDialog"
import { SetPlayerStarsDialog } from "@/components/pelada/members/SetPlayerStarsDialog"
import { SUBSCRIPTION_NOTICE_ID, SubscriptionNotice } from "@/components/pelada/SubscriptionNotice"
import { isWritable } from "@/utils/subscription"
import { areaFromPath, areaPath, isLancesEditionPath, PELADA_AREAS, peladaRole } from "@/utils/peladaAreas"
import { createIntent, isChatPath } from "@/utils/mobileNav"
import { cn } from "@/lib/utils"

// Lazy so recharts only downloads when the dialog is first opened
const PlayerHistoryDialog = lazy(() =>
  import("@/components/pelada/ranking/PlayerHistoryDialog").then((m) => ({
    default: m.PlayerHistoryDialog,
  })),
)

// Layout of /pelada/:id and its area pages: loads the pelada once, owns the header, the shared dialogs and the chat.
// Below md the chat is its own page (/pelada/:id/chat), rendered here without the header, the notice and the areas.
export default function PeladaDetailPage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const { pathname } = location
  const chat = isChatPath(pathname)
  const lancesEdition = isLancesEditionPath(pathname)
  const area = areaFromPath(pathname) ?? "overview"
  // these areas write their own header into the layout's slot (the overview's banner holds its own h1)
  const ownHeader = area === "ranking" || area === "awards"
  const { user: currentUser } = useAuth()
  const isMobile = useIsMobile()

  const detail = usePeladaDetail(id)
  const { pelada, loading, accessDenied, refetchDailies, mergeDaily, mergeMembers, dropMembers } = detail
  const seasons = usePeladaSeasons(pelada?.id, ownHeader)
  const ranking = usePeladaRead(getRanking, pelada?.id, area === "members" ? undefined : area === "ranking" ? seasons.seasonId : null)
  const awards = usePeladaRead(getPeladaAwards, pelada?.id, area === "awards" ? seasons.seasonId : null)
  const actions = usePeladaActions(pelada, refetchDailies, mergeDaily, mergeMembers, dropMembers)

  const [invitationVersion, setInvitationVersion] = useState(0)
  const [showInvitePlayer, setShowInvitePlayer] = useState(false)
  const [confirmRemoveMember, setConfirmRemoveMember] = useState<PeladaMember | null>(null)
  const [starsMember, setStarsMember] = useState<PeladaMember | null>(null)
  const [showCreateSession, setShowCreateSession] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyMounted, setHistoryMounted] = useState(false)
  const [historyUserId, setHistoryUserId] = useState<number | null>(null)
  const [headerSlot, setHeaderSlot] = useState<HTMLDivElement | null>(null)

  const openHistory = (userId: number | null) => {
    setHistoryUserId(userId)
    setHistoryMounted(true)
    setHistoryOpen(true)
  }

  const isAdmin = pelada?.members.find((m) => m.id === currentUser?.id)?.isAdmin ?? false
  const isCreator = pelada != null && currentUser != null && pelada.creatorId === currentUser.id
  const role = peladaRole(isAdmin, isCreator)
  const writable = isWritable(pelada?.subscription)

  // the mobile header: the pelada's name (and the member count in the chat); pull to refresh reads it all again
  const memberCount = pelada?.members.length ?? 0
  useMobileHeader({
    title: pelada?.name,
    pelada: pelada ? { image: pelada.image } : undefined,
    subtitle: chat && pelada ? `${memberCount} ${memberCount === 1 ? "membro" : "membros"}` : undefined,
  })
  useRefresh(async () => {
    await Promise.all([detail.refetch(), ownHeader && seasons.refetch(), ranking.refetch(), awards.refetch()])
  })

  // the "+" of the mobile tabs opens a form here through the router state, once: closing it clears the state
  const intent = pelada ? createIntent(location.state) : null
  const intentSession = intent === "session" && area === "sessions" && isAdmin && writable
  const intentInvite = intent === "invite" && area === "members" && isAdmin
  const clearIntent = () => {
    if (intent) navigate(`${pathname}${location.search}`, { replace: true, state: null })
  }
  const closeCreateSession = () => {
    setShowCreateSession(false)
    clearIntent()
  }
  const closeInvite = () => {
    setShowInvitePlayer(false)
    clearIntent()
  }

  const runBulkAction = (action: BulkMemberAction, targets: PeladaMember[], stars?: number) => {
    const run: Record<BulkMemberAction, () => Promise<boolean>> = {
      makeAdmin: () => actions.bulkSetAdmin(targets, true),
      removeAdmin: () => actions.bulkSetAdmin(targets, false),
      makeMensalista: () => actions.bulkSetMensalista(targets, true),
      makeDiarista: () => actions.bulkSetMensalista(targets, false),
      setStars: () => (stars === undefined ? Promise.resolve(false) : actions.bulkSetStars(targets, stars)),
      remove: () => actions.bulkRemove(targets),
    }
    return run[action]()
  }

  // Close the dialog before the request, so the member leaves the list with no overlay open
  const handleRemoveConfirm = () => {
    if (!confirmRemoveMember) return
    setConfirmRemoveMember(null)
    void actions.removeMember(confirmRemoveMember)
  }

  let content
  if (loading) {
    content = <DetailSkeleton />
  } else if (accessDenied) {
    content = (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <h2 className="mb-2 text-xl font-semibold">Acesso negado</h2>
        <p className="text-muted-foreground">Você não faz parte desta pelada.</p>
        {lancesEdition && <Button asChild variant="link"><Link to="/peladas">Voltar para Peladas</Link></Button>}
      </div>
    )
  } else if (!pelada) {
    content = (
      <div className="flex items-center justify-center py-24">
        <p className="text-muted-foreground">Pelada não encontrada.</p>
        {lancesEdition && <Button asChild variant="link"><Link to="/peladas">Voltar para Peladas</Link></Button>}
      </div>
    )
  } else {
    const workspace: PeladaWorkspace = {
      ...detail,
      ...actions,
      pelada,
      seasons,
      ranking: ranking.data ?? [],
      rankingLoading: ranking.loading || (ownHeader && seasons.loading),
      rankingFailed: ranking.failed,
      refetchRanking: ranking.refetch,
      awards: awards.data,
      awardsLoading: awards.loading || seasons.loading,
      awardsFailed: awards.failed,
      refetchAwards: awards.refetch,
      isAdmin,
      isCreator,
      role,
      writable,
      currentUserId: currentUser?.id ?? null,
      invitationVersion,
      openInvite: () => setShowInvitePlayer(true),
      openCreateSession: () => setShowCreateSession(true),
      confirmRemove: setConfirmRemoveMember,
      openStars: setStarsMember,
      openHistory,
      runBulkAction,
      headerSlot: ownHeader ? headerSlot : null,
    }
    if (lancesEdition) {
      return <Suspense fallback={<DetailSkeleton />}><Outlet context={workspace} /></Suspense>
    }
    // the area's main action sits in the header, at the right of the title (admins only)
    const headerAction =
      isAdmin && area === "members" ? (
        <Button variant="brand" onClick={() => setShowInvitePlayer(true)} className="h-9 gap-1.5 px-4 font-semibold">
          <HugeiconsIcon icon={PlusSignIcon} className="size-[15px]" strokeWidth={2.2} />
          Convidar jogador
        </Button>
      ) : isAdmin && area === "sessions" ? (
        <Button
          variant="brand"
          disabled={!writable}
          aria-describedby={writable ? undefined : SUBSCRIPTION_NOTICE_ID}
          onClick={() => setShowCreateSession(true)}
          className="h-9 gap-1.5 px-4 font-semibold"
        >
          <HugeiconsIcon icon={PlusSignIcon} className="size-[15px]" strokeWidth={2.2} />
          Nova sessão
        </Button>
      ) : null
    // the chat button is fixed in the corner (from md): leave room under the content so it never covers the last row
    const showChat = !isMobile && area !== "invitations" && area !== "finance" && area !== "subscription"
    const mobileActions = (
      <MobileHeaderActions>
        <MobileHeaderLink to={`/pelada/${pelada.id}/chat`} label="Chat da pelada" icon={BubbleChatIcon} />
        {isAdmin && <MobileHeaderLink to={`/pelada/${pelada.id}/settings`} label="Configurações da pelada" icon={Settings01Icon} />}
      </MobileHeaderActions>
    )
    content = chat ? (
      <main className="flex h-[calc(100dvh-3.5rem-env(safe-area-inset-top))] min-h-0 flex-col md:mx-auto md:h-[calc(100dvh-var(--app-header-h)-2*var(--app-frame-margin))] md:w-full md:max-w-[720px] md:px-8 md:py-6">
        <HeaderAreaTabs peladaId={pelada.id} name={pelada.name} image={pelada.image} current={null} role={role} />
        {/* from md (a shared link) the page says whose chat it is; below md the mobile header does */}
        <div className="hidden items-center justify-between gap-3 pb-3 md:flex">
          <div className="flex min-w-0 flex-col">
            <h1 className="truncate text-page font-medium md:text-page-lg">Chat · {pelada.name}</h1>
            <span className="text-body-sm text-muted-foreground">{memberCount} membros</span>
          </div>
          <Button asChild variant="ghost">
            <Link to={areaPath(pelada.id, "overview")}>Voltar para a pelada</Link>
          </Button>
        </div>
        <h1 className="sr-only md:hidden">Chat · {pelada.name}</h1>
        <div className="flex min-h-0 flex-1 flex-col md:overflow-hidden md:rounded-card md:bg-card md:shadow-card">
          <Suspense fallback={<DetailSkeleton />}>
            <Outlet context={workspace} />
          </Suspense>
        </div>
      </main>
    ) : (
      <PageContainer className={cn(showChat && "md:pb-24")}>
        {mobileActions}
        <PeladaPageHeader
          peladaId={pelada.id}
          peladaName={pelada.name}
          peladaImage={pelada.image}
          current={area}
          role={role}
          title={area === "overview" || ownHeader ? undefined : PELADA_AREAS[area].label}
          actions={headerAction}
          headerSlot={ownHeader ? setHeaderSlot : undefined}
        />
        {/* the Assinatura area shows the state itself */}
        {area !== "subscription" && (
          <SubscriptionNotice
            peladaId={pelada.id}
            subscription={pelada.subscription}
            isCreator={isCreator}
            timeZone={pelada.timeZone}
          />
        )}
        <Suspense fallback={<DetailSkeleton />}>
          <Outlet context={workspace} />
        </Suspense>

        {/* hidden where it could cover invitation or finance controls */}
        {showChat && (
          <PeladaChat
            peladaId={pelada.id}
            peladaName={pelada.name}
            memberCount={pelada.members.length}
            currentUserId={currentUser?.id ?? null}
          />
        )}
      </PageContainer>
    )
  }

  return (
    <div className="page-enter flex flex-1 flex-col">
      {content}

      {pelada && historyMounted && (area !== "ranking" || seasons.seasonId !== null) && (
        <Suspense fallback={null}>
          <PlayerHistoryDialog
            open={historyOpen}
            onOpenChange={setHistoryOpen}
            peladaId={pelada.id}
            members={pelada.members}
            initialUserId={historyUserId}
            seasonId={area === "ranking" ? seasons.seasonId ?? undefined : undefined}
          />
        </Suspense>
      )}

      {(showInvitePlayer || intentInvite) && pelada && (
        <InvitePlayerDialog
          peladaId={pelada.id}
          existingMemberIds={new Set(pelada.members.map((m) => m.id))}
          onClose={closeInvite}
          onInvited={() => setInvitationVersion((v) => v + 1)}
        />
      )}

      {confirmRemoveMember && (
        <ConfirmRemoveDialog
          member={confirmRemoveMember}
          onConfirm={handleRemoveConfirm}
          onClose={() => setConfirmRemoveMember(null)}
        />
      )}

      {starsMember && (
        <SetPlayerStarsDialog
          description={`Nível de ${starsMember.username} nesta pelada, usado para equilibrar os times no sorteio.`}
          defaultStars={starsMember.stars}
          requireChange
          onClose={() => setStarsMember(null)}
          onSave={(stars) => actions.setMemberStars(starsMember, stars)}
        />
      )}

      {(showCreateSession || intentSession) && pelada && (
        <CreateSessionDialog
          peladaId={pelada.id}
          defaultTime={pelada.timeOfDay}
          onClose={closeCreateSession}
          onCreated={refetchDailies}
        />
      )}
    </div>
  )
}
