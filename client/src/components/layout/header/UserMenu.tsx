import { useNavigate } from "react-router-dom"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { HugeiconsIcon } from "@hugeicons/react"
import { DashboardSquare01Icon, Logout01Icon, Settings01Icon, UserIcon } from "@hugeicons/core-free-icons"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"

const userAvatarClass = "size-7 text-[11px]"

const itemClass = "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring gap-2.5 rounded-md px-2 py-[7px] text-sm [&>svg]:size-4 [&>svg]:text-muted-foreground"

// The account menu at the right of the desktop header.
export function UserMenu() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  if (!user) return null

  function goToProfile() {
    if (!user) return
    navigate(`/profile/${user.id}`)
  }

  function goToSettings() {
    navigate("/settings")
  }

  function goToAdmin() {
    navigate("/admin")
  }

  function handleLogout() {
    logout()
    navigate("/auth", { replace: true })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Menu do usuário" className="shell-icon-button">
          <PlayerAvatar userId={user.id} username={user.username} image={user.image} className={userAvatarClass} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="bottom"
        align="end"
        sideOffset={8}
        className="w-60 p-1"
      >
        <DropdownMenuLabel className="flex items-center gap-2.5 p-2 font-normal">
          <PlayerAvatar userId={user.id} username={user.username} image={user.image} className={userAvatarClass} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold">{user.username}</span>
            <span className="truncate text-xs text-muted-foreground">{user.email}</span>
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="-mx-1 bg-border" />
        <DropdownMenuItem className={itemClass} onSelect={goToProfile}>
          <HugeiconsIcon icon={UserIcon} />
          Perfil
        </DropdownMenuItem>
        {/* the platform operator's panel; the API is the authority (404 to anyone else) */}
        {user.isPlatformAdmin && (
          <DropdownMenuItem className={itemClass} onSelect={goToAdmin}>
            <HugeiconsIcon icon={DashboardSquare01Icon} />
            Admin
          </DropdownMenuItem>
        )}
        <DropdownMenuItem className={itemClass} onSelect={goToSettings}>
          <HugeiconsIcon icon={Settings01Icon} />
          Configurações
        </DropdownMenuItem>
        <DropdownMenuSeparator className="-mx-1 bg-border" />
        <DropdownMenuItem
          className={`${itemClass} text-destructive focus:bg-destructive-muted focus:text-destructive [&>svg]:text-destructive`}
          onSelect={handleLogout}
        >
          <HugeiconsIcon icon={Logout01Icon} />
          Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
