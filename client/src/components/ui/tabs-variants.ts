import { cva } from "class-variance-authority"

// Shared by interactive tabs and route links.
export const textTabClass = "min-h-9 gap-1 rounded-full px-3.5 py-2 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:font-medium data-[state=active]:text-foreground data-[state=active]:underline data-[state=active]:decoration-2 data-[state=active]:underline-offset-8 aria-[current=page]:font-medium aria-[current=page]:text-foreground aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"

// Kept apart from tabs.tsx so that file only exports components (fast refresh)
export const tabsListVariants = cva("items-center text-muted-foreground", {
  variants: {
    variant: {
      text: "inline-flex gap-1",
      default: "inline-flex h-10 justify-center rounded-md bg-muted p-1",
      underline: "inline-flex h-11 justify-start gap-4 border-b border-border p-0",
      // redesign: pill bar; full width with equal tabs below md (no horizontal scroll)
      pill: "flex w-full gap-1 rounded-full bg-accent p-1 md:inline-flex md:w-auto",
    },
  },
  defaultVariants: { variant: "default" },
})

export const tabsTriggerVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap font-normal ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-foreground",
  {
    variants: {
      size: { body: "text-body", heading: "text-heading" },
      variant: {
        text: textTabClass,
        default: "font-medium rounded-sm px-3 py-1.5 data-[state=active]:bg-background data-[state=active]:shadow-sm",
        underline: "font-medium -mb-px h-11 border-b-2 border-transparent px-1 py-2 hover:text-foreground data-[state=active]:border-brand",
        pill: "font-medium min-w-0 flex-1 basis-0 truncate rounded-full px-1.5 py-[7px] text-[13px] data-[state=active]:bg-background md:flex-none md:basis-auto md:px-3.5 md:py-1.5 md:text-sm",
      },
    },
    defaultVariants: { variant: "default", size: "body" },
  },
)
