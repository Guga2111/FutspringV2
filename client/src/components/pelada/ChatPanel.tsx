import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { cn } from "@/lib/utils"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { MAX_MESSAGE_LENGTH, usePeladaChat } from "@/components/pelada/hooks/usePeladaChat"

const relativeTime = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" })

function formatRelativeTime(sentAt: string): string {
  const diffSec = Math.floor((Date.now() - new Date(sentAt).getTime()) / 1000)
  if (diffSec < 60) return "agora"
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return relativeTime.format(-diffMin, "minute")
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return relativeTime.format(-diffHour, "hour")
  return relativeTime.format(-Math.floor(diffHour / 24), "day")
}

interface ChatPanelProps {
  peladaId: number
  currentUserId: number | null
  // page (the /pelada/:id/chat route): 44 px input with 16 px text so iOS doesn't zoom, above the home bar
  size?: "panel" | "page"
}

// Messages and composer of the pelada chat: in PeladaChat's floating panel (desktop) and on the chat page
export function ChatPanel({ peladaId, currentUserId, size = "panel" }: ChatPanelProps) {
  const { messages, loading, connectionState, send } = usePeladaChat(peladaId)
  const [inputValue, setInputValue] = useState("")
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const wasNearBottomRef = useRef(true)

  // Remember whether the reader was at the bottom before new messages render
  useLayoutEffect(() => {
    const container = scrollContainerRef.current
    if (!container) return
    const onScroll = () => {
      wasNearBottomRef.current =
        container.scrollTop + container.clientHeight >= container.scrollHeight - 100
    }
    container.addEventListener("scroll", onScroll)
    return () => container.removeEventListener("scroll", onScroll)
  }, [])

  // Stick to the bottom on first load and on new messages while the reader is at the bottom
  useEffect(() => {
    const container = scrollContainerRef.current
    if (container && !loading && wasNearBottomRef.current) {
      container.scrollTop = container.scrollHeight
    }
  }, [loading, messages.length])

  const sendMessage = () => {
    const content = inputValue.trim()
    if (content && send(content)) setInputValue("")
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {connectionState === "reconnecting" && (
        <p className="shrink-0 bg-card-elevated px-4 py-2 text-center text-caption text-muted-foreground">Reconectando...</p>
      )}
      {connectionState === "failed" && (
        <Alert variant="destructive" className="mx-4 mt-3 w-auto shrink-0 px-4 py-2 text-center">
          <AlertDescription className="text-body-sm">Sem conexão com o chat. Atualize a página para tentar de novo.</AlertDescription>
        </Alert>
      )}

      <div ref={scrollContainerRef} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-4">
        {loading ? (
          [0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-start gap-2">
              <Skeleton className="size-7 shrink-0 rounded-full" />
              <div className="flex flex-1 flex-col gap-1">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-4 w-40" />
              </div>
            </div>
          ))
        ) : messages.length === 0 ? (
          connectionState !== "failed" && <p className="m-auto text-body text-muted-foreground">Nenhuma mensagem ainda.</p>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.sender.id === currentUserId
            return (
              <div key={msg.id} className={cn("flex items-end gap-2", isOwn ? "flex-row-reverse" : "flex-row")}>
                {!isOwn && (
                  <PlayerAvatar userId={msg.sender.id} username={msg.sender.username} image={msg.sender.image} deleted={msg.sender.isDeleted} className="text-caption" />
                )}
                <div className={cn("flex min-w-0 max-w-[80%] flex-col", isOwn ? "items-end" : "items-start")}>
                  {!isOwn && <span className="mb-1 max-w-full break-words text-label text-muted-foreground">{msg.sender.username}</span>}
                  <div
                    className={cn(
                      "max-w-full whitespace-pre-wrap break-words rounded-inset px-3 py-2 text-body",
                      isOwn ? "rounded-br-sm bg-brand-muted text-foreground" : "rounded-bl-sm bg-card-elevated text-foreground",
                    )}
                  >
                    {msg.content}
                  </div>
                  <time dateTime={msg.sentAt} className="mt-1 text-caption text-muted-foreground" title={new Date(msg.sentAt).toLocaleString("pt-BR")}>
                    {formatRelativeTime(msg.sentAt)}
                  </time>
                </div>
              </div>
            )
          })
        )}
      </div>

      <form
        className={cn("flex shrink-0 gap-2 border-t border-border/60 p-4", size === "page" && "bg-card pb-[calc(1rem+env(safe-area-inset-bottom))]")}
        onSubmit={(e) => {
          e.preventDefault()
          sendMessage()
        }}
      >
        <Input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Escreva uma mensagem…"
          aria-label="Mensagem"
          maxLength={MAX_MESSAGE_LENGTH}
          className={cn(
            "min-w-0 flex-1 bg-background",
            size === "page" ? "h-11 text-body-lg" : "h-10",
          )}
        />
        <Button
          type="submit"
          variant="brand"
          disabled={!inputValue.trim()}
          className={cn("font-semibold", size === "page" ? "h-11" : "h-10")}
        >
          Enviar
        </Button>
      </form>
    </div>
  )
}
