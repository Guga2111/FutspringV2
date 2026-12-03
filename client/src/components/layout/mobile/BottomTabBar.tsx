import { useEffect } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { Home01Icon, Notification01Icon, PlusSignIcon, FootballPitchIcon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { useAuth } from "@/hooks/useAuth"
import { useNotificationsContext } from "@/hooks/useNotificationsContext"
import { useVirtualKeyboard } from "@/hooks/useVirtualKeyboard"
import { isChatPath, isTabRoot, tabForPath, tabRoot, type MobileTab } from "@/utils/mobileNav"
import { cn } from "@/lib/utils"

const TAB_LABEL: Record<MobileTab, string> = {
  home: "Início",
  peladas: "Peladas",
  notifications: "Avisos",
  profile: "Perfil",
}

const TAB_ICON: Record<Exclude<MobileTab, "profile">, IconSvgElement> = {
  home: Home01Icon,
  peladas: FootballPitchIcon,
  notifications: Notification01Icon,
}

function unreadLabel(count: number | null): string | null {
  if (!count) return null
  return count > 20 ? "20+" : String(count)
}

// Route navigation needs real links and a separate create action, rather than shadcn's in-page Tabs widget.
// Floating below md; --mobile-tabbar-h reserves its full footprint, including the bottom gap and safe area.
export function BottomTabBar({ onCreate }: { onCreate: () => void }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { unreadCount } = useNotificationsContext()
  const keyboard = useVirtualKeyboard()
  const userId = user?.id ?? null
  const active = tabForPath(pathname, userId)
  const hidden = keyboard || isChatPath(pathname)

  useEffect(() => {
    const root = document.documentElement
    if (hidden) root.dataset.tabbar = "hidden"
    else delete root.dataset.tabbar
    return () => {
      delete root.dataset.tabbar
    }
  }, [hidden])

  if (hidden) return null

  // the active tab again: back to its own page, or to the top of it (Instagram, X)
  function handleTab(event: React.MouseEvent, tab: MobileTab) {
    if (tab !== active) return
    event.preventDefault()
    if (isTabRoot(pathname, userId)) {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" })
    } else {
      navigate(tabRoot(tab, userId))
    }
  }

  const unread = unreadLabel(unreadCount)

  function tab(name: MobileTab) {
    const current = active === name
    const label = name === "notifications" && unread ? `${TAB_LABEL[name]}, ${unreadCount} não lidas` : TAB_LABEL[name]
    return (
      <Link
        key={name}
        to={tabRoot(name, userId)}
        aria-current={current ? "page" : undefined}
        aria-label={label}
        onClick={(event) => handleTab(event, name)}
        className={cn(
          "flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] leading-[14px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          current ? "bg-accent/60 font-medium text-brand-text" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground active:bg-muted",
        )}
      >
        <div className="relative flex size-6 items-center justify-center">
          {name === "profile" && user ? (
            <PlayerAvatar
              userId={user.id}
              username={user.username}
              image={user.image}
              className={cn("size-6 text-[10px]", current && "ring-2 ring-brand")}
            />
          ) : name !== "profile" ? (
            <HugeiconsIcon icon={TAB_ICON[name]} className="size-[22px]" strokeWidth={current ? 2.2 : 1.5} />
          ) : null}
          {name === "notifications" && unread && (
            <Badge
              variant="count"
              aria-hidden
              className="shell-icon-count -right-1.5 -top-1"
            >
              {unread}
            </Badge>
          )}
        </div>
        <span aria-hidden>{TAB_LABEL[name]}</span>
      </Link>
    )
  }

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mobile-app-dock rounded-full bg-glass px-1.5 md:hidden"
    >
      <div className="flex h-16 items-center">
        {tab("home")}
        {tab("peladas")}
        <div className="flex flex-1 items-center justify-center">
          {/* a 44 px brand circle inside a 48 px target */}
          <Button
            variant="ghost"
            size="icon"
            aria-label="Criar"
            aria-haspopup="dialog"
            onClick={onCreate}
            className="h-[52px] w-full"
          >
            <span className="flex size-11 items-center justify-center rounded-full bg-brand text-brand-foreground transition-colors hover:bg-brand-hover [&_svg]:size-[22px]">
              <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2.2} />
            </span>
          </Button>
        </div>
        {tab("notifications")}
        {tab("profile")}
      </div>
    </nav>
  )
}
