import { GerrardMark } from "@/components/GerrardMark"

export function BrandMark() {
  return (
    <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-[9px] bg-brand text-brand-foreground">
      <GerrardMark className="size-6" />
    </span>
  )
}
