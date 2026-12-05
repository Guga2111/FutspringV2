import { useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowUpRight01Icon, Calendar03Icon, Cancel01Icon, Mail01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { useInvitationResponse } from "@/components/invitations/hooks/useInvitationResponse"
import { PeladaAvatar } from "@/components/PeladaAvatar"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { useMyInvitationsContext } from "@/hooks/useMyInvitationsContext"
import { useNowUntil } from "@/hooks/useNowUntil"
import { cn } from "@/lib/utils"
import { formatInvitationDate, relativeToNow } from "@/utils/invitations"

export function InvitationsPopover({ mobile = false }: { mobile?: boolean }) {
  const [open, setOpen] = useState(false)
  const inbox = useMyInvitationsContext()
  const { pending, respond } = useInvitationResponse()
  const { items, hasMore } = inbox
  const count = items.length
  const pendingLabel = count ? `${count}${hasMore ? "+" : ""} ${count === 1 && !hasMore ? "pendente" : "pendentes"}` : null

  async function answer(id: number, accept: boolean) {
    const error = await respond(id, accept)
    if (error) {
      toast.error(error)
      void inbox.reload()
    } else if (accept) {
      setOpen(false)
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="shell-icon-button relative" aria-label={pendingLabel ? `Convites, ${pendingLabel}` : "Convites"}>
          <HugeiconsIcon icon={Mail01Icon} className="size-5" />
          {pendingLabel && <Badge variant="count" aria-hidden className="shell-icon-count">{count}{hasMore ? "+" : ""}</Badge>}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        sideOffset={10}
        align={mobile ? "center" : "end"}
        alignOffset={mobile ? 0 : -8}
        collisionPadding={12}
        aria-label="Convites"
        className={cn(
          "flex max-h-[var(--radix-popover-content-available-height)] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-[22px] p-0",
          mobile ? "w-[calc(100vw-24px)]" : "w-[380px]",
        )}
      >
        <div className="flex items-center justify-between gap-2.5 border-b pb-3 pl-4 pr-3.5 pt-[13px]">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold">Convites</h2>
            {pendingLabel && <Badge tone="brand">{pendingLabel}</Badge>}
          </div>
          <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Fechar convites" className="size-7 rounded-lg text-muted-foreground hover:text-foreground">
            <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
          </Button>
        </div>
        <InvitationInbox inbox={inbox} pending={pending} answer={answer} close={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  )
}

function InvitationInbox({ inbox, pending, answer, close }: {
  inbox: ReturnType<typeof useMyInvitationsContext>
  pending: ReturnType<typeof useInvitationResponse>["pending"]
  answer: (id: number, accept: boolean) => Promise<void>
  close: () => void
}) {
  const now = useNowUntil(null)

  return (
    <div className="flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain p-3">
      {inbox.loading && <Skeleton className="h-32 shrink-0 rounded-inset" aria-label="Carregando convites" />}
      {inbox.error && (
        <Alert variant="destructive">
          <AlertDescription>
            Não foi possível carregar os convites.{" "}
            <Button variant="link" className="h-auto p-0" onClick={() => void inbox.reload()}>Tentar novamente</Button>
          </AlertDescription>
        </Alert>
      )}
      {!inbox.loading && !inbox.error && inbox.items.length === 0 && (
        <div role="status" className="grid justify-items-center gap-2 px-2.5 py-4 text-center">
          <span className="grid size-9 place-items-center rounded-full border bg-card-elevated text-muted-foreground">
            <HugeiconsIcon icon={Mail01Icon} className="size-4" />
          </span>
          <p className="font-semibold">Nenhum convite pendente</p>
        </div>
      )}
      {inbox.items.map(({ id, pelada, sender, createdAt, expiresAt }) => (
        <Card key={id} variant="inset" className="grid shrink-0 gap-3.5 rounded-2xl border border-border/70 p-3.5">
          <div className="flex min-w-0 items-start gap-3">
            <div aria-hidden className="relative size-11 shrink-0">
              <PeladaAvatar name={pelada.name} image={pelada.image} className="size-11 rounded-xl text-body" />
              <PlayerAvatar userId={sender.id} username={sender.username} image={sender.image} deleted={sender.isDeleted} className="absolute -bottom-1 -right-1 size-5 text-[9px] ring-2 ring-card-elevated" />
            </div>
            <div className="grid min-w-0 flex-1 gap-[5px]">
              <p className="break-words text-[13.5px] leading-[19px] text-muted-foreground">
                <strong className="font-semibold text-foreground">{sender.username}</strong> te convidou para <strong className="font-semibold text-foreground">{pelada.name}</strong>
              </p>
              <div className="flex flex-wrap items-center gap-x-1.5 text-caption text-muted-foreground">
                <HugeiconsIcon icon={Calendar03Icon} className="size-[13px]" />
                <time dateTime={createdAt}>{formatInvitationDate(createdAt)}</time>
                <span aria-hidden>·</span>
                <span>Expira {relativeToNow(expiresAt, now)}</span>
              </div>
            </div>
            <Button asChild variant="ghost" size="icon-sm" className="-mr-1 -mt-0.5 size-7 shrink-0 rounded-lg text-muted-foreground hover:text-foreground motion-safe:hover:translate-x-px motion-safe:hover:-translate-y-px">
              <Link to={`/invitations/${id}`} aria-label={`Ver detalhes do convite para ${pelada.name}`} onClick={close}>
                <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" />
              </Link>
            </Button>
          </div>
          <div className="grid grid-cols-[1fr_1.35fr] gap-2">
            <Button variant="destructive-ghost" size="sm" className="border bg-card text-foreground" disabled={pending !== null} onClick={() => void answer(id, false)}>
              {pending?.id === id && !pending.accept ? "Recusando…" : "Recusar"}
            </Button>
            <Button variant="brand" size="sm" disabled={pending !== null} onClick={() => void answer(id, true)}>
              <HugeiconsIcon icon={Tick02Icon} className="size-4" /> {pending?.id === id && pending.accept ? "Entrando…" : "Aceitar"}
            </Button>
          </div>
        </Card>
      ))}
      {inbox.hasMore && (
        <Button variant="outline" className="self-center" disabled={inbox.loadingMore} onClick={() => void inbox.loadMore()}>
          {inbox.loadingMore ? "Carregando…" : "Carregar mais convites"}
        </Button>
      )}
    </div>
  )
}
