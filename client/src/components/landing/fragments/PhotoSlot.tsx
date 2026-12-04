import type { LandingPhoto } from "@/components/landing/content"
import { cn } from "@/lib/utils"

export function PhotoSlot({ photo, className }: { photo: LandingPhoto; className?: string }) {
  if (photo.src) {
    return (
      <img
        src={photo.src}
        alt={photo.alt}
        width={900}
        height={1200}
        loading="lazy"
        decoding="async"
        className={cn("block h-full w-full object-cover", className)}
      />
    )
  }
  return (
    <div
      role="img"
      aria-label={photo.alt}
      className={cn("flex h-full w-full items-end bg-card-elevated p-5 text-foreground", className)}
    >
      <span aria-hidden className="text-body-lg font-semibold">
        {photo.stand}
      </span>
    </div>
  )
}
