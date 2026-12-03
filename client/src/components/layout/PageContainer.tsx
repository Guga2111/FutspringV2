import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface PageContainerProps {
  // default: the app's content column (1200px); narrow: a single settings card (720px)
  width?: "default" | "narrow"
  className?: string
  children: ReactNode
}

// The <main> of every private page: one max width, one pair of side margins, one vertical rhythm,
// so the left edge and the title don't jump when moving between pages
export function PageContainer({ width = "default", className, children }: PageContainerProps) {
  return (
    <main
      className={cn(
        // below md the bottom tabs (and the phone's home bar) cover the end of the page: room for them
        "mx-auto flex w-full min-w-0 flex-col gap-8 px-4 pb-[calc(1.5rem+var(--mobile-tabbar-h))] pt-2 md:px-6 md:pb-9 md:pt-3 lg:px-8",
        width === "narrow" ? "max-w-[720px]" : "max-w-[1200px]",
        className,
      )}
    >
      {children}
    </main>
  )
}
