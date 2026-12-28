import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useImageUrl } from "@/hooks/useImageUrl"
import { cn, getInitials } from "@/lib/utils"
import { defaultLancesCrop } from "@/schemas/pelada"
import { awardTypeLabel, type AwardType, type LancesWinner } from "@/types/pelada"

export function LancesHighlightPortrait({ winner, className }: { winner: LancesWinner; className?: string }) {
  const { url, failed, ref } = useImageUrl(winner.photo?.image)
  const { url: profileUrl, failed: profileFailed, ref: profileRef } = useImageUrl(winner.profileImage)
  const { x, y, zoom } = winner.photo ?? defaultLancesCrop
  const position = `${x}% ${y}%`

  return (
    <div ref={ref} className={cn("relative aspect-square shrink-0 overflow-hidden rounded-inset bg-card-elevated", className)}>
      <Avatar ref={profileRef} className="size-full rounded-none">
        <AvatarFallback className="rounded-none font-semibold">{getInitials(winner.username)}</AvatarFallback>
        <AvatarImage src={profileUrl} alt="" className="object-cover" />
      </Avatar>
      {url && (
        <Avatar className="absolute inset-0 size-full rounded-none bg-transparent">
          <AvatarImage
            src={url}
            alt=""
            className="object-cover"
            style={{ objectPosition: position, transformOrigin: position, transform: `scale(${zoom / 100})` }}
          />
        </Avatar>
      )}
      {(failed || winner.photoUnavailable) && <span className="sr-only">Foto escolhida indisponível.</span>}
      {profileFailed && !url && <span className="sr-only">Foto do perfil indisponível.</span>}
    </div>
  )
}

// Both the scene and the share card use the same square portrait and crop.
export function LancesHighlightCard({ awardType, winner }: { awardType: AwardType; winner: LancesWinner }) {
  return (
    <figure className="mx-auto flex w-full max-w-64 flex-col gap-3 text-center">
      <LancesHighlightPortrait winner={winner} className="w-full text-display" />
      <figcaption className="flex flex-col gap-1">
        <span className="text-sm font-medium text-highlight">{awardTypeLabel[awardType]}</span>
        <span className="break-words text-heading font-semibold">{winner.username}</span>
      </figcaption>
    </figure>
  )
}
