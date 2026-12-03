import { cva } from "class-variance-authority"

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-body font-semibold ring-offset-background transition-[background-color,color,transform] duration-150 motion-safe:active:scale-[0.98] active:duration-tap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "decoration-[1.5px] underline-offset-4 hover:underline [&_svg]:shrink-0",
        link: "text-primary underline-offset-4 hover:underline",
        // the main action: Volt with its dark foreground
        brand: "bg-brand text-brand-foreground hover:bg-brand-hover",
        // a secondary action that undoes something ("Desistir"): red text, no fill (destructive-soft keeps 4.5:1)
        "destructive-ghost": "text-destructive-soft hover:bg-destructive-muted hover:text-destructive-soft",
      },
      size: {
        default: "h-10 px-[18px]",
        sm: "h-9 px-3.5 text-body-sm",
        lg: "h-12 px-[22px] text-[15px]",
        icon: "size-10",
        "icon-sm": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)
