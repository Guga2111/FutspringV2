import { useId, type SVGProps } from "react"
import { cn } from "@/lib/utils"

// The Futspring brand mark: Gerrard kissing the TV camera, as a one-colour pictogram. The master file is
// public/gerrard.svg (GerrardMark.test.tsx keeps both drawings equal). A brand mark, not an interface icon,
// so it is the one exception to "Hugeicons only" (client/docs/design-system.md#brand-mark).
interface GerrardMarkProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  /** Width and height (number in px or a CSS length); a `size-*` class overrides it. */
  size?: number | string
  /** Accessible name in pt-BR; without it (or an `aria-label`) the mark is decorative. */
  title?: string
}

export function GerrardMark({ size = 24, title, className, ...props }: GerrardMarkProps) {
  const titleId = useId()
  const a11y = title !== undefined
    ? { role: "img", "aria-labelledby": titleId }
    : props["aria-label"] !== undefined ? { role: "img" } : { "aria-hidden": true }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      width={size}
      height={size}
      fill="currentColor"
      focusable="false"
      className={cn("shrink-0", className)}
      {...a11y}
      {...props}
    >
      {title !== undefined && <title id={titleId}>{title}</title>}
      <path d="M28 44H92A12 12 0 0 1 104 56V58H146A6 6 0 0 1 152 64V80A6 6 0 0 1 146 86H104V88A12 12 0 0 1 92 100H68V218A6 6 0 0 1 56 218V100H28A12 12 0 0 1 16 88V56A12 12 0 0 1 28 44Z" />
      <path d="M53 28H143A5 5 0 0 1 143 38H70V44H60V38H53A5 5 0 0 1 53 28Z" />
      <circle cx="170" cy="72" r="24" />
      <path fillRule="evenodd" d="M166 98C178 92 200 90 218 98C236 106 244 126 244 150V224H150V132C150 118 156 106 166 98ZM206 130A14 14 0 1 0 206.01 130ZM206 139A5 5 0 1 1 205.99 139ZM206 158A16 16 0 1 0 206.01 158ZM206 168A6 6 0 1 1 205.99 168Z" />
      <path d="M166.22 112.22L116.22 162.22A11 11 0 0 0 131.78 177.78L181.78 127.78A11 11 0 0 0 166.22 112.22ZM134.95 171.02L142.95 85.02A11 11 0 0 0 121.05 82.98L113.05 168.98A11 11 0 0 0 134.95 171.02Z" />
    </svg>
  )
}
