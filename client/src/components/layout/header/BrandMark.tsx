import { HugeiconsIcon } from "@hugeicons/react"
import { FootballIcon } from "@hugeicons/core-free-icons"

export function BrandMark() {
  return (
    <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-[9px] bg-brand text-brand-foreground">
      <HugeiconsIcon icon={FootballIcon} className="size-4" strokeWidth={1.9} />
    </span>
  )
}
