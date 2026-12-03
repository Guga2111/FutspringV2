import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { BrandMark } from "@/components/layout/header/BrandMark"

interface AuthLayoutProps {
  children: ReactNode
  aside?: ReactNode
  // Temporary flag for slice 11 (/instalar) so its visual snapshots stay unchanged in slice 10
  legacy?: boolean
}

// Shell of the public auth screens: calm dark canvas, Futspring wordmark, left-aligned content column and,
// from lg up, a framed side panel: `aside` in a Clean Glass frame (app download on /auth) or the framed photo.
export function AuthLayout({ children, aside, legacy = false }: AuthLayoutProps) {
  if (legacy) {
    return (
      <div className="page-enter flex min-h-screen bg-background">
        <div className="flex flex-1 flex-col px-4 py-8 md:px-8">
          <Link to="/" className="flex items-center gap-2 self-start">
            <img src="/logo-64.webp" alt="" width={32} height={32} className="size-8 rounded-full object-cover" />
            <span className="text-xl font-bold text-brand-text">Futspring</span>
          </Link>
          <div className="flex flex-1 flex-col items-center justify-center gap-6">{children}</div>
        </div>
        {aside ? (
          <div className="relative hidden flex-1 items-center justify-center py-12 pl-24 pr-8 lg:flex">
            <div aria-hidden className="absolute inset-0 bg-card [clip-path:polygon(18%_0,100%_0,100%_100%,0_100%)]" />
            <div className="relative flex w-full justify-center">{aside}</div>
          </div>
        ) : (
          <div className="relative hidden flex-1 overflow-hidden lg:block">
            <img src="/pele.jpg" alt="" className="absolute inset-0 size-full object-cover" />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="page-enter flex min-h-dvh">
      <div className="flex min-w-0 flex-1 flex-col px-4 py-6 md:px-8 md:py-8">
        <Link
          to="/"
          className="inline-flex items-center gap-[9px] self-start rounded-lg text-title tracking-[-0.025em] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <BrandMark />
          <span>Futspring</span>
        </Link>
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
