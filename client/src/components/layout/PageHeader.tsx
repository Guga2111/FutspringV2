import type { ReactNode } from "react"
import { HeaderSlot } from "@/components/layout/header/HeaderSlot"
import { PeladaBreadcrumb, type BreadcrumbEntry } from "@/components/pelada/PeladaBreadcrumb"

interface PageHeaderProps {
  breadcrumb?: BreadcrumbEntry[]
  // omitted when another element holds the page's h1 (the pelada overview's banner)
  title?: ReactNode
  description?: ReactNode
  // the page's main action, at the right of the title
  actions?: ReactNode
}

// Page title and actions, with the desktop breadcrumb rendered in AppHeader.
export function PageHeader({ breadcrumb, title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-3">
      {!!breadcrumb?.length && (
        <HeaderSlot slot="context">
          <PeladaBreadcrumb items={breadcrumb} />
        </HeaderSlot>
      )}
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title && <h1 className="text-page font-medium md:text-page-lg">{title}</h1>}
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {description && <p className="max-w-2xl text-sm text-muted-foreground md:text-base">{description}</p>}
    </header>
  )
}
