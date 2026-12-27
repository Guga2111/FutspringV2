import { Suspense, useCallback, useEffect, useMemo, useState } from "react"
import { Outlet, useLocation } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { WifiDisconnected01Icon } from "@hugeicons/core-free-icons"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { SidebarProvider } from "@/components/ui/sidebar"
import { MyPeladasContext, type MyPeladasContextValue } from "@/context/my-peladas-context-value"
import { MyInvitationsContext } from "@/context/my-invitations-context-value"
import { NotificationsContext } from "@/context/notifications-context-value"
import { useMyInvitations } from "@/hooks/useMyInvitations"
import { useMyPeladas } from "@/hooks/useMyPeladas"
import { useNotifications } from "@/hooks/useNotifications"
import { useAuth } from "@/hooks/useAuth"
import { useOnline } from "@/hooks/useOnline"
import { syncPushSubscription } from "@/hooks/usePushSubscription"
import { CreatePeladaSheet } from "@/components/pelada/CreatePeladaSheet"
import { AppHeader } from "@/components/layout/header/AppHeader"
import { HeaderSlotsContext } from "@/components/layout/header/header-slots"
import { AppSidebar } from "@/components/layout/AppSidebar"
import { MobileShell } from "@/components/layout/mobile/MobileShell"
import { useIsMobile } from "@/hooks/useIsMobile"
import { RealtimeProvider } from "@/components/layout/RealtimeProvider"
import { isLancesEditionPath } from "@/utils/peladaAreas"

const SIDEBAR_OPEN_KEY = "sidebar_open"

function readSidebarOpen(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_OPEN_KEY) !== "false"
  } catch {
    return true
  }
}

function saveSidebarOpen(open: boolean) {
  try {
    localStorage.setItem(SIDEBAR_OPEN_KEY, String(open))
  } catch {
    // storage unavailable: the sidebar just opens expanded next time
  }
}

const pageFallback = <div className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">Carregando…</div>

// Shell of every private page: from md the sidebar with the user's peladas, below md the mobile shell (header,
// bottom tabs, gestures; the sidebar isn't mounted there), and the page in <Outlet/>.
// Opens the user's realtime connection and loads the peladas, the notifications and the pending invitations once, shared through contexts.
export function AppLayout() {
  return (
    <RealtimeProvider>
      <AppShell />
    </RealtimeProvider>
  )
}

// Inside RealtimeProvider, so the notifications can subscribe to the user's queue
function AppShell() {
  const { pathname } = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(readSidebarOpen)
  const [createOpen, setCreateOpen] = useState(false)
  const [headerContext, setHeaderContext] = useState<HTMLDivElement | null>(null)
  const [headerAreas, setHeaderAreas] = useState<HTMLDivElement | null>(null)
  const [headerSettings, setHeaderSettings] = useState<HTMLDivElement | null>(null)
  const headerSlots = useMemo(
    () => ({ context: headerContext, areas: headerAreas, settings: headerSettings }),
    [headerContext, headerAreas, headerSettings],
  )
  const { peladas, loading, error, reload, updateNextDaily, updateSeasonRenewal } = useMyPeladas()
  // A bump notification read in the panel also clears the "Você perdeu a vaga" alert on Home
  const clearBumps = useCallback(
    (dailyId: number | null) => {
      for (const p of peladas) {
        if (p.nextDaily?.bump && (dailyId === null || p.nextDaily.id === dailyId)) updateNextDaily(p.id, { bump: null })
      }
    },
    [peladas, updateNextDaily],
  )
  const notifications = useNotifications(clearBumps)
  const invitations = useMyInvitations()
  const online = useOnline()
  const isMobile = useIsMobile()
  const { user } = useAuth()
  const userId = user?.id

  // the app opened for this user: this device's push subscription goes to the server again (best effort)
  useEffect(() => {
    if (userId !== undefined) syncPushSubscription().catch(() => undefined)
  }, [userId])

  const contextValue = useMemo<MyPeladasContextValue>(
    () => ({ peladas, loading, error, reload, updateNextDaily, updateSeasonRenewal, openCreatePelada: () => setCreateOpen(true) }),
    [peladas, loading, error, reload, updateNextDaily, updateSeasonRenewal],
  )

  const handleSidebarOpenChange = useCallback((open: boolean) => {
    setSidebarOpen(open)
    saveSidebarOpen(open)
  }, [])

  const offlineNotice = !online && (
    <Alert role="status" className="rounded-none border-x-0 border-t-0 px-4 py-2 [&>svg]:top-2.5">
      <HugeiconsIcon icon={WifiDisconnected01Icon} className="size-4" />
      <AlertDescription>Sem conexão. Algumas informações podem não carregar.</AlertDescription>
    </Alert>
  )

  return (
    <MyPeladasContext.Provider value={contextValue}>
      <NotificationsContext.Provider value={notifications}>
        <MyInvitationsContext.Provider value={invitations}>
          {isLancesEditionPath(pathname) ? (
            <>
              {offlineNotice}
              <Suspense fallback={pageFallback}><Outlet /></Suspense>
            </>
          ) : (
            <HeaderSlotsContext.Provider value={headerSlots}>
              <SidebarProvider open={sidebarOpen} onOpenChange={handleSidebarOpenChange} className="app-shell">
                {!isMobile && <AppSidebar />}
                <div className="app-frame flex min-w-0 flex-1 flex-col">
                  <div data-app-scroll className="app-scroll flex min-w-0 flex-1 flex-col">
                    {!isMobile && (
                      <AppHeader
                        onContextSlot={setHeaderContext}
                        onAreasSlot={setHeaderAreas}
                        onSettingsSlot={setHeaderSettings}
                      />
                  )}
                  <MobileShell>
                      {offlineNotice}
                    <Suspense fallback={pageFallback}>
                      <Outlet />
                    </Suspense>
                  </MobileShell>
                </div>
              </div>
            </SidebarProvider>
          </HeaderSlotsContext.Provider>
          )}
          {createOpen && (
            <CreatePeladaSheet
              onClose={() => setCreateOpen(false)}
              onCreated={() => {
                setCreateOpen(false)
                void reload()
              }}
            />
          )}
        </MyInvitationsContext.Provider>
      </NotificationsContext.Provider>
    </MyPeladasContext.Provider>
  )
}
