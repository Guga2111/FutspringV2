import { forwardRef } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Search01Icon } from "@hugeicons/core-free-icons"
import { Input } from "@/components/ui/input"
import type { InputProps } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type SearchInputProps = Omit<InputProps, "type"> & { "aria-label": string }

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(({ className, ...props }, ref) => (
  <div className="relative min-w-0">
    <HugeiconsIcon
      icon={Search01Icon}
      aria-hidden
      className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
    />
    <Input ref={ref} type="search" className={cn("rounded-full bg-muted pl-9", className)} {...props} />
  </div>
))
SearchInput.displayName = "SearchInput"
