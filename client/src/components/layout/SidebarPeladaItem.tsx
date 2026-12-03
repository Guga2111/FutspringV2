import { Link } from "react-router-dom"
import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar"
import { PeladaAvatar } from "@/components/PeladaAvatar"
import { formatNextSessionShort } from "@/utils/dates"
import type { PeladaResponse } from "@/types/pelada"

export function SidebarPeladaItem({ pelada, isActive }: { pelada: PeladaResponse; isActive: boolean }) {
  const next = pelada.nextDaily
  const day = next ? formatNextSessionShort(next) : "Sem sessão marcada"
  const label = next ? `${pelada.name}, ${day}, ${next.confirmedCount} de ${next.capacity} vagas confirmadas` : `${pelada.name}, ${day}`
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive} tooltip={label} className="app-sidebar-link app-sidebar-pelada h-auto">
        <Link to={`/pelada/${pelada.id}`} aria-label={label} aria-current={isActive ? "page" : undefined}>
          <span className="app-sidebar-slot relative">
            <PeladaAvatar name={pelada.name} image={pelada.image} className="app-sidebar-avatar size-full rounded-[9px] text-[11px]" />
            {next && <span aria-hidden className="app-sidebar-session-dot absolute -right-0.5 -top-0.5 size-2 rounded-full bg-brand ring-2 ring-[hsl(var(--canvas-from))]" />}
          </span>
          <span className="app-sidebar-label flex min-w-0 flex-1 flex-col gap-px">
            <span className="flex items-center justify-between gap-2">
              <span className="truncate text-[13.5px] font-medium leading-[18px] text-foreground">{pelada.name}</span>
              {next && (
                <span className="flex shrink-0 items-center gap-[5px] text-caption tabular-nums text-muted-foreground">
                  <span aria-hidden className="size-[5px] rounded-full bg-brand" />
                  {next.confirmedCount}/{next.capacity}
                </span>
              )}
            </span>
            <span className="truncate text-caption font-normal text-muted-foreground">{day}</span>
          </span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}
