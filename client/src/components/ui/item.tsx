import type { ComponentProps } from "react"
import { Slot } from "@radix-ui/react-slot"
import type { VariantProps } from "class-variance-authority"
import { itemMediaVariants, itemVariants } from "@/components/ui/item-variants"
import { cn } from "@/lib/utils"

function ItemGroup({ className, ...props }: ComponentProps<"div">) {
  return <div role="list" data-slot="item-group" className={cn("flex flex-col", className)} {...props} />
}

function Item({
  className,
  variant,
  asChild = false,
  ...props
}: ComponentProps<"div"> & VariantProps<typeof itemVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "div"
  return <Component role={asChild ? undefined : "listitem"} data-slot="item" className={cn(itemVariants({ variant }), className)} {...props} />
}

function ItemMedia({ className, variant, ...props }: ComponentProps<"div"> & VariantProps<typeof itemMediaVariants>) {
  return <div data-slot="item-media" className={cn(itemMediaVariants({ variant }), className)} {...props} />
}

function ItemContent({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="item-content" className={cn("flex min-w-0 flex-1 flex-col gap-0.5", className)} {...props} />
}

function ItemTitle({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="item-title" className={cn("text-body font-medium", className)} {...props} />
}

function ItemDescription({ className, ...props }: ComponentProps<"p">) {
  return <p data-slot="item-description" className={cn("text-body-sm text-muted-foreground", className)} {...props} />
}

function ItemActions({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="item-actions" className={cn("flex shrink-0 items-center gap-2", className)} {...props} />
}

export { Item, ItemGroup, ItemMedia, ItemContent, ItemTitle, ItemDescription, ItemActions }
