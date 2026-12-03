import { cva } from "class-variance-authority"

// Shared by interactive tabs and route links.
export const textTabClass = "min-h-9 gap-1 rounded-full px-3.5 py-2 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:font-medium data-[state=active]:text-foreground data-[state=active]:underline data-[state=active]:decoration-2 data-[state=active]:underline-offset-8 aria-[current=page]:font-medium aria-[current=page]:text-foreground aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"

// Kept apart from tabs.tsx so that file only exports components (fast refresh)
export const tabsListVariants = cva("items-center text-muted-foreground", {
  variants: {
    variant: {
      text: "inline-flex gap-1",
      default: "inline-flex h-10 justify-center rounded-md bg-muted p-1",
    },
  },
  defaultVariants: { variant: "default" },
})

export const tabsTriggerVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap font-normal text-body ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-foreground",
  {
    variants: {
      variant: {
        text: textTabClass,
        default: "font-medium rounded-sm px-3 py-1.5 data-[state=active]:bg-background data-[state=active]:shadow-sm",
      },
    },
    defaultVariants: { variant: "default" },
  },
)
