import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { Settings01Icon } from "@hugeicons/core-free-icons"
import { PeladaAvatar } from "@/components/PeladaAvatar"
import { PeladaAreaLinks, type PeladaAreaTabsProps } from "@/components/pelada/PeladaAreaTabs"
import { Button } from "@/components/ui/button"
import { HeaderSlot } from "@/components/layout/header/HeaderSlot"
import { areaPath, canSeeArea } from "@/utils/peladaAreas"

interface HeaderAreaTabsProps extends PeladaAreaTabsProps {
  name: string
  image: string | null
}

export function HeaderAreaTabs({ name, image, ...area }: HeaderAreaTabsProps) {
  return (
    <>
      <HeaderSlot slot="context">
        <Link
          to={areaPath(area.peladaId, "overview")}
          aria-label={`${name}, visão geral`}
          title={name}
          className="header-pelada-context flex w-fit max-w-full items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <PeladaAvatar name={name} image={image} className="size-7 rounded-lg text-[10px]" />
          <span className="truncate">{name}</span>
        </Link>
      </HeaderSlot>
      <HeaderSlot slot="areas">
        <PeladaAreaLinks {...area} desktop />
      </HeaderSlot>
      {canSeeArea("settings", area.role) && (
        <HeaderSlot slot="settings">
          <Button asChild variant="ghost" size="icon" className="shell-icon-button">
            <Link to={areaPath(area.peladaId, "settings")} aria-label="Configurações da pelada">
              <HugeiconsIcon icon={Settings01Icon} className="size-5" />
            </Link>
          </Button>
        </HeaderSlot>
      )}
    </>
  )
}
