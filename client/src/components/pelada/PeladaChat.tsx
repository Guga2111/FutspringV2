import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { BubbleChatIcon, Cancel01Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ChatPanel } from "@/components/pelada/ChatPanel"

interface PeladaChatProps {
  peladaId: number
  peladaName: string
  memberCount: number
  currentUserId: number | null
}

const fabClass = "fixed bottom-[calc(var(--app-frame-margin)+1rem)] right-[calc(var(--app-frame-margin)+1rem)] z-40 size-[54px] rounded-full shadow-fab [&_svg]:size-[22px]"

// Floating chat button with its panel, from md. Below md the chat is a page (/pelada/:id/chat), opened from the
// icon in the mobile header, as in WhatsApp
export function PeladaChat({ peladaId, peladaName, memberCount, currentUserId }: PeladaChatProps) {
  const [open, setOpen] = useState(false)

  const closeButton = (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Fechar chat"
      onClick={() => setOpen(false)}
      className="shrink-0 text-muted-foreground hover:text-foreground"
    >
      <HugeiconsIcon icon={Cancel01Icon} />
    </Button>
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={open ? "Fechar chat" : "Abrir chat"} className={`${fabClass} bg-frame ring-1 ring-border hover:bg-card-elevated`}>
          <HugeiconsIcon icon={BubbleChatIcon} />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        sideOffset={16}
        alignOffset={8}
        aria-label="Chat da pelada"
        className="flex h-[min(34rem,var(--radix-popover-content-available-height))] w-[400px] max-w-[calc(100vw-48px)] flex-col overflow-hidden p-0"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3">
          <div className="flex min-w-0 flex-col">
            <span className="text-heading font-medium">Chat</span>
            <span className="truncate text-caption text-muted-foreground">
              {peladaName} · {memberCount} {memberCount === 1 ? "membro" : "membros"}
            </span>
          </div>
          {closeButton}
        </div>
        <ChatPanel peladaId={peladaId} currentUserId={currentUserId} />
      </PopoverContent>
    </Popover>
  )
}
