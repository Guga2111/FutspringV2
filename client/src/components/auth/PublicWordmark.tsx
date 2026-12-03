import { Link } from "react-router-dom"
import { BrandMark } from "@/components/layout/header/BrandMark"

// Brand link at the top of the public pages (auth screens, /instalar, legal pages): Volt mark + Geist wordmark
export function PublicWordmark() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-[9px] self-start rounded-lg text-title tracking-[-0.025em] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <BrandMark />
      <span>Futspring</span>
    </Link>
  )
}
