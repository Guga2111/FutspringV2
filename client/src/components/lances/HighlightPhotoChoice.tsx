import { Image01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { format } from "date-fns"
import { ToggleGroupItem } from "@/components/ui/toggle-group"
import { useImageUrl } from "@/hooks/useImageUrl"
import { cn } from "@/lib/utils"
import type { DailyListItem } from "@/types/daily"
import type { LancesWinner } from "@/types/pelada"
import { parseLocalDate } from "@/utils/dates"

export type GalleryPhoto = DailyListItem & { championImage: string }
export type EditableWinner = LancesWinner & { userId: number }

function galleryPhotoLabel(daily: GalleryPhoto) {
  return `Foto da sessão de ${format(parseLocalDate(daily.dailyDate), "dd/MM/yyyy")}`
}

export function GalleryPhotoChoice({ daily, showDate }: { daily: GalleryPhoto; showDate?: boolean }) {
  const { url, failed, ref } = useImageUrl(daily.championImage)
  const label = galleryPhotoLabel(daily)
  return (
    <ToggleGroupItem
      ref={ref} value={daily.championImage} disabled={failed} aria-label={failed ? `${label} indisponível` : label}
      className={cn("flex overflow-hidden rounded-inset p-0 data-[state=on]:ring-2 data-[state=on]:ring-brand",
        showDate ? "h-auto w-full flex-col gap-1 pb-1" : "size-14")}
    >
      <span className="grid aspect-square w-full place-items-center bg-card-elevated">
        {url ? <img src={url} alt="" className="aspect-square size-full object-cover" /> : <HugeiconsIcon icon={Image01Icon} aria-hidden />}
      </span>
      {showDate && <span className="text-xs">{format(parseLocalDate(daily.dailyDate), "dd/MM/yy")}</span>}
    </ToggleGroupItem>
  )
}
