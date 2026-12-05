import { Link, useLocation } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { Home01Icon, PlusSignIcon, SidebarLeftIcon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
} from "@/components/ui/sidebar"
import { useSidebar } from "@/components/ui/sidebar-context"
import { BrandMark } from "@/components/layout/header/BrandMark"
import { SidebarPeladaItem } from "@/components/layout/SidebarPeladaItem"
import { useMyPeladasContext } from "@/hooks/useMyPeladasContext"
import { isPeladaPath } from "@/utils/peladaAreas"

export function AppSidebar() {
  const { pathname } = useLocation()
  const { peladas, loading, openCreatePelada } = useMyPeladasContext()
  const { open, state, toggleSidebar } = useSidebar()
  const home = pathname === "/home"
  const toggleLabel = open ? "Recolher menu" : "Expandir menu"

  return (
    <Sidebar collapsible="none" data-sidebar="sidebar" data-state={state} className="app-sidebar bg-transparent">
      <nav aria-label="Navegação principal" className="flex min-h-0 flex-1 flex-col gap-1">
        <SidebarHeader className="app-sidebar-top">
          <Link to="/home" className="app-sidebar-label flex min-w-0 items-center gap-[9px] rounded-lg text-title tracking-[-0.025em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <BrandMark />
            <span className="truncate">Futspring</span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={(event) => {
              if (event.detail > 0) event.currentTarget.blur()
              toggleSidebar()
            }}
            aria-label={toggleLabel}
            aria-expanded={open}
            aria-controls="app-sidebar-links"
            title={toggleLabel}
            className="app-sidebar-toggle relative size-8 shrink-0 rounded-[10px] text-muted-foreground hover:text-foreground"
          >
            <span className="app-sidebar-toggle-logo"><BrandMark /></span>
            <span className="app-sidebar-toggle-icon">
              <HugeiconsIcon icon={SidebarLeftIcon} className="size-[17px]" strokeWidth={1.9} />
            </span>
          </Button>
        </SidebarHeader>

        <SidebarContent id="app-sidebar-links" className="app-sidebar-content gap-1 p-0.5">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={home} tooltip="Início" className="app-sidebar-link h-auto">
                <Link to="/home" aria-label="Início" aria-current={home ? "page" : undefined}>
                  <span className="app-sidebar-slot">
                    <HugeiconsIcon icon={Home01Icon} className="size-5" strokeWidth={1.9} />
                  </span>
                  <span className="app-sidebar-label">Início</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>

          <div className="app-sidebar-section">
            <span className="app-sidebar-label text-label text-muted-foreground">Minhas peladas</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={openCreatePelada}
              aria-label="Nova pelada"
              title="Nova pelada"
              className="app-sidebar-add size-[26px] shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
            >
              <HugeiconsIcon icon={PlusSignIcon} className="size-[15px]" strokeWidth={2.2} />
            </Button>
          </div>
          <SidebarMenu>
            {loading
              ? Array.from({ length: 3 }, (_, i) => (
                  <SidebarMenuItem key={i}>
                    <SidebarMenuSkeleton showIcon className="app-sidebar-skeleton h-[52px]" />
                  </SidebarMenuItem>
                ))
              : peladas.map((pelada) => (
                  <SidebarPeladaItem key={pelada.id} pelada={pelada} isActive={isPeladaPath(pathname, pelada.id)} />
                ))}
          </SidebarMenu>
        </SidebarContent>
      </nav>
    </Sidebar>
  )
}
