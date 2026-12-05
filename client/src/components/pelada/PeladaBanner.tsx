import { useImageUrl } from "@/hooks/useImageUrl"
import { HugeiconsIcon } from "@hugeicons/react"
import { Bookmark01Icon, Calendar03Icon, Clock01Icon, Location01Icon, Settings01Icon, UserGroupIcon, TimeQuarterPassIcon } from "@hugeicons/core-free-icons"
import { Link } from "react-router-dom"
import { PeladaAvatar } from "@/components/PeladaAvatar"
import { StatValue } from "@/components/StatValue"
import { Button } from "@/components/ui/button"
import { dayOfWeekLabel } from "@/lib/constants"
import type { PeladaDetail } from "@/types/pelada"

interface PeladaBannerProps {
  pelada: PeladaDetail
  isCurrentUserAdmin: boolean
}

export function PeladaBanner({ pelada, isCurrentUserAdmin }: PeladaBannerProps) {
  const { url: imageUrl, ref } = useImageUrl(pelada.image)
  return (
    <section className="flex flex-col gap-4">
      <div ref={ref} className="overflow-hidden rounded-card bg-card shadow-card">
        {imageUrl && (
          <img src={imageUrl} alt="" className="aspect-[16/5] w-full object-cover object-[center_22%]" />
        )}
        <div className="flex flex-col gap-4 p-5 md:p-6">
          <div className="flex items-center gap-3">
            <PeladaAvatar name={pelada.name} image={pelada.image} className="size-11 shrink-0 rounded-inset" />
            <h1 className="min-w-0 flex-1 break-words text-page font-medium md:text-page-lg">{pelada.name}</h1>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-body-sm text-muted-foreground [&_svg]:size-4 [&_svg]:shrink-0">
            <span className="flex min-w-0 items-center gap-1.5 break-words">
              <HugeiconsIcon icon={Calendar03Icon} />
              {dayOfWeekLabel(pelada.dayOfWeek)}
            </span>
            <span className="flex min-w-0 items-center gap-1.5 break-words">
              <HugeiconsIcon icon={Clock01Icon} />
              {pelada.timeOfDay}
            </span>
            {pelada.duration && (
              <span className="flex min-w-0 items-center gap-1.5 break-words">
                <HugeiconsIcon icon={TimeQuarterPassIcon} />
                <span className="min-w-0 break-words">{`${pelada.duration} h`}</span>
              </span>
            )}
            {pelada.address && (
              <span className="flex min-w-0 items-center gap-1.5 break-words">
                <HugeiconsIcon icon={Location01Icon} />
                <span className="min-w-0 break-words">{pelada.address}</span>
              </span>
            )}
            {pelada.reference && (
              <span className="flex min-w-0 items-center gap-1.5 break-words">
                <HugeiconsIcon icon={Bookmark01Icon} />
                <span className="min-w-0 break-words">{pelada.reference}</span>
              </span>
            )}
            {pelada.members && (
              <span className="flex min-w-0 items-center gap-1.5 break-words">
                <HugeiconsIcon icon={UserGroupIcon} />
                <span className="min-w-0 break-words">
                  {pelada.members.length}
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
