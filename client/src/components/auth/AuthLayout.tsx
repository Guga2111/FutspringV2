import type { ReactNode } from "react"
import { PublicWordmark } from "@/components/auth/PublicWordmark"

interface AuthLayoutProps {
  children: ReactNode
  aside?: ReactNode
}

// Shell of the public auth screens and /instalar: calm dark canvas, Futspring wordmark, left-aligned content column
// and, from lg up, a framed side panel: `aside` in a Clean Glass frame (app download on /auth) or the framed photo.
export function AuthLayout({ children, aside }: AuthLayoutProps) {
  return (
    <div className="page-enter flex min-h-dvh">
      <div className="flex min-w-0 flex-1 flex-col px-4 py-6 md:px-8 md:py-8">
        <PublicWordmark />
        <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-6 lg:py-8">
          {children}
        </main>
      </div>
      {aside ? (
        <aside className="hidden lg:flex lg:w-[48%] lg:shrink-0 lg:p-4">
          <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-frame bg-frame p-10 shadow-[inset_0_0_0_1px_var(--frame-line),var(--shadow-frame)]">
            <div className="flex w-full max-w-[420px] flex-col">{aside}</div>
          </div>
        </aside>
      ) : (
        <div aria-hidden className="hidden lg:flex lg:w-[48%] lg:shrink-0 lg:p-4">
          <div className="relative flex-1 overflow-hidden rounded-frame">
            <img src="/pele.jpg" alt="" className="absolute inset-0 size-full object-cover" />
            <div className="pointer-events-none absolute inset-0 rounded-frame shadow-[inset_0_0_0_1px_var(--frame-line)]" />
          </div>
        </div>
      )}
    </div>
  )
}
