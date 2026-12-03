import { cva, type VariantProps } from "class-variance-authority"

const dot = "before:size-1.5 before:shrink-0 before:rounded-full before:bg-[--badge-tone] before:content-[''] has-[svg]:before:hidden"

export const badgeVariants = cva(
  "inline-flex min-h-6 items-center gap-[5px] whitespace-nowrap [--badge-tone:hsl(var(--muted-foreground))] rounded-full border bg-badge px-2.5 text-label leading-none text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-[13px] [&_svg]:shrink-0 [&_svg]:text-[color:var(--badge-tone)]",
  {
    variants: {
      variant: {
        default: "",
        secondary: "",
        destructive: dot + " [--badge-tone:hsl(var(--destructive-soft))]",
        outline: "bg-transparent",
        status: "",
        mensalista: dot + " [--badge-tone:hsl(var(--info))]",
        diarista: "bg-transparent text-muted-foreground",
        count: "min-h-0 border-transparent bg-brand font-semibold text-brand-foreground",
      },
      tone: {
        neutral: "",
        warning: dot + " [--badge-tone:hsl(var(--warning))]",
        brand: dot + " [--badge-tone:hsl(var(--brand))]",
        highlight: dot + " [--badge-tone:hsl(var(--highlight))]",
        success: dot + " [--badge-tone:hsl(var(--success))]",
        destructive: dot + " [--badge-tone:hsl(var(--destructive-soft))]",
        info: dot + " [--badge-tone:hsl(var(--info))]",
      },
    },
    defaultVariants: { variant: "default", tone: "neutral" },
  }
)

export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>["tone"]>
