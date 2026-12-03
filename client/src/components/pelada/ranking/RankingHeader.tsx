import { useRef, type ReactNode } from "react"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { ArrowDown01Icon, ArrowHorizontalIcon, CommandIcon, HistoryIcon, Tick02Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { MOD_KEY } from "@/lib/keyboard"
import { cn } from "@/lib/utils"

export interface RankingActions {
  compare: () => void
  history: () => void
  attendance: () => void
}

interface RankingHeaderProps {
  title: string
  // the subtitle (none when the ranking could not load)
  summary?: ReactNode
  loading: boolean
  actions: RankingActions
  onOpenCommands: () => void
}

const ACTIONS: { key: keyof RankingActions; chip: string; item: string; icon: IconSvgElement }[] = [
  { key: "compare", chip: "Comparar", item: "Comparar jogadores", icon: ArrowHorizontalIcon },
  { key: "history", chip: "Histórico", item: "Histórico do jogador", icon: HistoryIcon },
  { key: "attendance", chip: "Presença", item: "Ranking de presença", icon: Tick02Icon },
]

// the "Ações" trigger and the mobile pills: a 34 px neutral pill with a thin border and a muted icon
const pill =
  "h-[34px] shrink-0 gap-1.5 border border-border bg-badge px-3 font-medium text-foreground hover:border-foreground/20 hover:bg-card-elevated hover:no-underline [&_svg]:size-3.5 [&_svg]:text-muted-foreground"

// Title, subtitle and the ranking's three actions: an "Ações" menu on the title row from md, three direct pills
// under the subtitle below it
export function RankingHeader({ title, summary, loading, actions, onOpenCommands }: RankingHeaderProps) {
  // a menu item opens its dialog once the menu has closed and given the focus back to "Ações", so the dialog
  // returns it there
  const pending = useRef<(() => void) | null>(null)
  const runAfterClose = () => {
    const run = pending.current
    pending.current = null
    if (run) requestAnimationFrame(run)
  }

  return (
    <header className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-page font-medium md:text-page-lg">{title}</h1>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className={cn(pill, "hidden text-[13px] md:inline-flex")}>
              Ações
              <HugeiconsIcon icon={ArrowDown01Icon} aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8} className="w-60" onCloseAutoFocus={runAfterClose}>
            {ACTIONS.map(({ key, item, icon }) => (
              <DropdownMenuItem key={key} className="min-h-10 gap-2.5 px-2.5" onSelect={() => (pending.current = actions[key])}>
                <HugeiconsIcon icon={icon} className="size-4 text-muted-foreground" aria-hidden />
                {item}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="min-h-10 gap-2.5 px-2.5" onSelect={() => (pending.current = onOpenCommands)}>
              <HugeiconsIcon icon={CommandIcon} className="size-4 text-muted-foreground" aria-hidden />
              Todos os comandos
              <DropdownMenuShortcut>{MOD_KEY}K</DropdownMenuShortcut>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {loading ? <Skeleton className="h-5 w-56" /> : summary && <p className="text-body text-muted-foreground">{summary}</p>}
      {/* 4 px of room around the pills for their focus ring, without moving them */}
      <div className="scrollbar-none -mx-4 -mb-0.5 mt-1 flex gap-2 overflow-x-auto px-4 py-1 md:hidden">
        {ACTIONS.map(({ key, chip, icon }) => (
          <Button key={key} variant="ghost" className={cn(pill, "text-[12.5px]")} onClick={actions[key]}>
            <HugeiconsIcon icon={icon} aria-hidden />
            {chip}
          </Button>
        ))}
      </div>
    </header>
  )
}
