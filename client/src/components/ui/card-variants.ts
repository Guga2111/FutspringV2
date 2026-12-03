import { cva } from "class-variance-authority"

export const cardVariants = cva("min-w-0 text-card-foreground [--card-padding:20px] md:[--card-padding:24px]", {
  variants: {
    variant: {
      default: "rounded-card border-0 bg-card shadow-card",
      inset: "rounded-inset [--card-padding:16px] md:[--card-padding:16px]",
      plain: "bg-transparent [--card-padding:0px] md:[--card-padding:0px]",
    },
    tone: { neutral: "", brand: "", success: "", highlight: "" },
  },
  compoundVariants: [
    { variant: "inset", tone: "neutral", className: "bg-card-elevated" },
    { variant: "inset", tone: "brand", className: "bg-brand-muted" },
    { variant: "inset", tone: "success", className: "bg-success-muted" },
    { variant: "inset", tone: "highlight", className: "bg-highlight-muted" },
  ],
  defaultVariants: { variant: "default", tone: "neutral" },
})
