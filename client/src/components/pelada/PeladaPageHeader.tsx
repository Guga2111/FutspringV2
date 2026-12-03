import type { ReactNode, Ref } from "react"
import { PageHeader } from "@/components/layout/PageHeader"
import { HeaderAreaTabs } from "@/components/layout/header/HeaderAreaTabs"
import { PeladaAreaTabs, type PeladaAreaTabsProps } from "@/components/pelada/PeladaAreaTabs"
import { canSeeArea } from "@/utils/peladaAreas"

interface PeladaPageHeaderProps extends PeladaAreaTabsProps {
  peladaName: string | null
  peladaImage: string | null
  title?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  // where an area page that writes its own header (title, subtitle, actions that read its state) portals it,
  // in the place of the title, so its spacing matches the other areas
  headerSlot?: Ref<HTMLDivElement>
}

export function PeladaPageHeader({ peladaName, peladaImage, title, description, actions, headerSlot, ...areas }: PeladaPageHeaderProps) {
  const showAreas = peladaName !== null && areas.current !== null && canSeeArea(areas.current, areas.role)

  return (
    <div className="flex flex-col gap-2 md:gap-0">
      {showAreas && (
        <>
          <HeaderAreaTabs {...areas} name={peladaName} image={peladaImage} />
          <PeladaAreaTabs {...areas} />
        </>
      )}
      {(title || description || actions) && <PageHeader title={title} description={description} actions={actions} />}
      {headerSlot && <div ref={headerSlot} className="empty:hidden" />}
    </div>
  )
}
