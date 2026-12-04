import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { Notification01Icon } from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { NotificationPanel } from "@/components/notifications/NotificationPanel"
import { useNotificationsContext } from "@/hooks/useNotificationsContext"
import type { NotificationResponse } from "@/types/notification"

function bellLabel(count: number | null): string {
  if (!count) return "Notificações"
  return `Notificações, ${count} ${count === 1 ? "não lida" : "não lidas"}`
}

// Bell with the unread count in the desktop header (md and up), opening the panel in a Popover. Below md the "Avisos" tab
// and /notificacoes take its place.
export function NotificationBell() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const { unreadCount, refresh, markRead } = useNotificationsContext()

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (next) refresh()
  }

  function openPreferences() {
    setOpen(false)
    navigate("/settings#notificacoes")
  }

  function handleSelect(notification: NotificationResponse, href: string | null) {
    markRead(notification)
    if (!href) return
    setOpen(false)
    navigate(href)
  }

  const trigger = (
    <Button
      variant="ghost"
      size="icon"
      aria-label={bellLabel(unreadCount)}
      className="shell-icon-button relative"
    >
      <HugeiconsIcon icon={Notification01Icon} className="size-5" />
      {!!unreadCount && (
        <Badge variant="count" aria-hidden className="shell-icon-count">
          {unreadCount > 9 ? "9+" : unreadCount}
        </Badge>
      )}
    </Button>
  )

  const title = <span className="text-[15px] font-semibold">Notificações</span>

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        side="bottom"
        sideOffset={10}
        align="end"
        aria-label="Notificações"
        className="flex max-h-[min(560px,calc(100vh-96px))] w-[380px] max-w-[calc(100vw-32px)] flex-col overflow-hidden p-0"
      >
        <NotificationPanel
          title={title}
          onSelect={handleSelect}
          onOpenPreferences={openPreferences}
          className="flex min-h-0 flex-1 flex-col"
        />
      </PopoverContent>
    </Popover>
  )
}
