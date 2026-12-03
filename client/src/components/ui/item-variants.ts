import { cva } from "class-variance-authority"

export const itemVariants = cva(
  "group/item flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2.5 text-body outline-none focus-visible:ring-2 focus-visible:ring-ring",
  {
    variants: {
      variant: {
        default: "",
        hover: "transition-colors hover:bg-row-hover focus-visible:bg-row-hover",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

export const itemMediaVariants = cva("flex shrink-0 items-center justify-center", {
  variants: {
    variant: {
      default: "",
      icon: "size-8 rounded-lg bg-card-elevated [&_svg]:size-4",
      image: "size-10 overflow-hidden rounded-full [&_img]:size-full [&_img]:object-cover",
    },
  },
  defaultVariants: { variant: "default" },
})
