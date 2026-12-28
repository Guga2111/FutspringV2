import { Image01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useImageUrl } from "@/hooks/useImageUrl"
import { defaultLancesCrop } from "@/schemas/pelada"
import { cn } from "@/lib/utils"
import type { LancesCover as Cover, LancesCrop } from "@/types/pelada"

export function LancesCover({ cover, className }: { cover: Cover | null; className?: string }) {
  const { url, ref } = useImageUrl(cover?.image)
  return <LancesCoverFrame imageUrl={url} crop={cover} imageRef={ref} className={className} />
}

export function LancesCoverFrame({
  imageUrl,
  crop,
  imageRef,
  className,
}: {
  imageUrl?: string
  crop: LancesCrop | null
  imageRef?: (element: HTMLDivElement | null) => void
  className?: string
}) {
  const { x, y, zoom } = crop ?? defaultLancesCrop
  const position = `${x}% ${y}%`
  return (
    <div
      ref={imageRef}
      className={cn("relative grid aspect-[5/4] shrink-0 place-items-center overflow-hidden rounded-inset bg-card-elevated", className)}
    >
      <HugeiconsIcon icon={Image01Icon} aria-hidden="true" className="size-5 text-muted-foreground" />
      {imageUrl && (
        <img
          src={imageUrl}
          alt=""
          className="absolute inset-0 size-full object-cover"
          style={{ objectPosition: position, transformOrigin: position, transform: `scale(${zoom / 100})` }}
        />
      )}
    </div>
  )
}
