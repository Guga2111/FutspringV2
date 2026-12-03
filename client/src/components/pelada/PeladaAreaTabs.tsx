import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { tabsTriggerVariants } from "@/components/ui/tabs-variants"
import { cn } from "@/lib/utils"
import { areaPath, PELADA_AREAS, PRIMARY_PELADA_AREAS, visibleAreas, type PeladaArea, type PeladaRole } from "@/utils/peladaAreas"

export interface PeladaAreaTabsProps {
  peladaId: number | string
  current: PeladaArea | null
  role: PeladaRole
}

export function PeladaAreaTabs(props: PeladaAreaTabsProps) {
  return <PeladaAreaLinks {...props} />
}

export function PeladaAreaLinks({ peladaId, current, role, desktop = false }: PeladaAreaTabsProps & { desktop?: boolean }) {
  const visible = visibleAreas(role)
  const primary = [...PRIMARY_PELADA_AREAS, ...(desktop ? ["awards" as const] : [])].filter((area) => visible.includes(area))
  const more = visible.filter((area) => !primary.includes(area))
  const moreActive = current !== null && more.includes(current)
  const tabClass = cn(
    tabsTriggerVariants({ variant: "text" }),
    desktop ? "header-area-tab" : "min-h-11 px-1.5 text-[13.5px]",
  )

  return (
    <nav aria-label="Áreas da pelada" className={desktop ? "flex items-center xl:gap-1" : "-mx-0.5 flex items-center justify-between gap-0.5 md:hidden"}>
      {primary.map((area) => (
        <Link
          key={area}
          to={areaPath(peladaId, area)}
          aria-label={PELADA_AREAS[area].label}
          aria-current={area === current ? "page" : undefined}
          className={tabClass}
        >
          {area === "overview" ? (
            <>
              {desktop && <span className="hidden lg:inline">Visão geral</span>}
              <span className={desktop ? "lg:hidden" : undefined}>Geral</span>
            </>
          ) : PELADA_AREAS[area].label}
        </Link>
      ))}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            aria-label={moreActive ? `Mais áreas, atual: ${PELADA_AREAS[current].label}` : "Mais áreas"}
            className={cn(tabClass, "group/area w-auto", moreActive && "area-more-current font-medium text-foreground")}
          >
            <span className="area-more-label">Mais</span>
            <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className="w-64" aria-label="Outras áreas da pelada">
          {(["Pelada", "Gestão"] as const).map((group) => {
            const areas = more.filter((area) => PELADA_AREAS[area].group === group)
            if (!areas.length) return null
            return (
              <DropdownMenuGroup key={group}>
                <DropdownMenuLabel className="text-label font-medium text-muted-foreground">{group}</DropdownMenuLabel>
                {areas.map((area) => (
                  <DropdownMenuItem key={area} asChild className="min-h-11 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                    <Link to={areaPath(peladaId, area)} aria-current={area === current ? "page" : undefined}>
                      {PELADA_AREAS[area].label}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  )
}
