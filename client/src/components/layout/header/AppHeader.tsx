import { useLocation } from "react-router-dom"
import { NotificationBell } from "@/components/notifications/NotificationBell"
import { InvitationsPopover } from "@/components/layout/header/InvitationsPopover"
import { UserMenu } from "@/components/layout/header/UserMenu"
import { useScrollGlass } from "@/components/layout/header/useScrollGlass"

interface AppHeaderProps {
  onContextSlot: (element: HTMLDivElement | null) => void
  onAreasSlot: (element: HTMLDivElement | null) => void
  onSettingsSlot: (element: HTMLDivElement | null) => void
}

export function AppHeader({ onContextSlot, onAreasSlot, onSettingsSlot }: AppHeaderProps) {
  const headerRef = useScrollGlass()
  const { pathname } = useLocation()

  return (
    <header ref={headerRef} className="desktop-app-header sticky top-0 z-30 flex h-[var(--app-header-h)] shrink-0 items-center gap-1 px-3 xl:gap-4 xl:px-7">
      <div aria-hidden className="desktop-app-header-edge" />
      <div aria-hidden className="app-header-glass bg-glass" />
      <div ref={onContextSlot} className="min-w-0 flex-1 text-body font-medium">
        {pathname === "/home" && <span>Início</span>}
      </div>
      <div ref={onAreasSlot} className="shrink-0 empty:hidden" />
      <div className="flex min-w-max flex-1 items-center justify-end xl:gap-1.5">
        <InvitationsPopover key={pathname} />
        <NotificationBell />
        <div ref={onSettingsSlot} className="empty:hidden" />
        <UserMenu />
      </div>
    </header>
  )
}
