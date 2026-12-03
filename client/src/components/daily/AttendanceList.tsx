import { useMemo, useState, type ReactNode } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon, UserAdd01Icon, UserMinus01Icon } from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Item, ItemActions, ItemContent, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { MembershipBadge } from "@/components/MembershipBadge"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { StarRow } from "@/components/StarRow"
import { cn } from "@/lib/utils"
import { sortByConfirmation, splitAttendance } from "@/utils/attendance"
import { formatInZone } from "@/utils/dates"
import { PositionBadge } from "@/components/PositionBadge"
import type { DailyDetail, PlayerDTO } from "@/types/daily"
import { isWritable } from "@/utils/subscription"
import { SUBSCRIPTION_NOTICE_ID } from "@/components/pelada/SubscriptionNotice"

interface AttendanceListProps {
  daily: DailyDetail
  open: boolean
  onOpenChange: (open: boolean) => void
  // admin actions only while attendance is open (SCHEDULED/CONFIRMED)
  canManage: boolean
  togglingId: number | null
  confirmAllPending: boolean
  onConfirm: (userId: number) => void
  onUnconfirm: (userId: number) => void
  onConfirmAll: () => void
}

export function AttendanceList({
  daily,
  open,
  onOpenChange,
  canManage,
  togglingId,
  confirmAllPending,
  onConfirm,
  onUnconfirm,
  onConfirmAll,
}: AttendanceListProps) {
  // a read-only pelada (subscription) can't confirm anyone; removing someone stays possible
  const writable = isWritable(daily.subscription)
  // Confirmed in confirmation order: the ones past the capacity are the last to arrive
  const { confirmed, pending } = useMemo(() => {
    const split = splitAttendance(daily.peladaMembers, daily.confirmedPlayers)
    return { confirmed: sortByConfirmation(daily.confirmedPlayers), pending: split.pending }
  }, [daily.peladaMembers, daily.confirmedPlayers])
  const [bumpsOpen, setBumpsOpen] = useState(false)

  return (
    <Collapsible open={open} onOpenChange={onOpenChange} className="flex flex-col gap-4">
      <CollapsibleTrigger className="group flex min-h-11 w-full flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <HugeiconsIcon
          icon={ArrowRight01Icon}
          className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-150", open && "rotate-90")}
          aria-hidden
        />
        <h2 className="text-heading font-medium md:text-heading-lg">Lista de presença</h2>
        <span className="text-body-sm tabular-nums text-muted-foreground">
          {confirmed.length} confirmados · {pending.length} pendentes
        </span>
        <span className="ml-auto text-body-sm text-muted-foreground decoration-[1.5px] underline-offset-4 group-hover:text-foreground group-hover:underline">
          {open ? "Recolher" : "Expandir"}
        </span>
      </CollapsibleTrigger>

      <CollapsibleContent className="grid grid-cols-1 items-start gap-4 md:gap-5 min-[1100px]:grid-cols-2">
        <Card className="flex flex-col gap-3 p-[var(--card-padding)]">
          <div className="flex min-h-9 items-center gap-2">
            <span className="size-2 rounded-full bg-success-strong" aria-hidden />
            <h3 className="text-title font-semibold">Confirmados</h3>
            <span className="text-body-sm tabular-nums text-muted-foreground">{confirmed.length}</span>
          </div>
          {confirmed.length === 0 ? (
            <p className="py-6 text-center text-body-sm text-muted-foreground">Ninguém confirmou ainda.</p>
          ) : (
            <ItemGroup aria-label="Jogadores confirmados" className="-mx-2.5">
              {confirmed.map((player, index) => (
                <AttendanceRow key={player.id} player={player} overCapacity={index >= daily.capacity}>
                  {canManage && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remover presença de ${player.username}`}
                      disabled={togglingId === player.id}
                      onClick={() => onUnconfirm(player.id)}
                      className="size-8 text-muted-foreground hover:bg-destructive-muted hover:text-destructive-soft hover:no-underline"
                    >
                      <HugeiconsIcon icon={UserMinus01Icon} className="size-4" aria-hidden />
                    </Button>
                  )}
                </AttendanceRow>
              ))}
            </ItemGroup>
          )}
        </Card>

        <Card className="flex flex-col gap-3 p-[var(--card-padding)]">
          <div className="flex min-h-9 items-center gap-2">
            <span className="size-2 rounded-full bg-faint-foreground/70" aria-hidden />
            <h3 className="text-title font-semibold">Não confirmados</h3>
            <span className="text-body-sm tabular-nums text-muted-foreground">{pending.length}</span>
            {canManage && pending.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                disabled={confirmAllPending || !writable}
                aria-describedby={writable ? undefined : SUBSCRIPTION_NOTICE_ID}
                onClick={onConfirmAll}
                className="ml-auto"
              >
                Confirmar todos
              </Button>
            )}
          </div>
          {pending.length === 0 ? (
            <p className="py-6 text-center text-body-sm text-muted-foreground">Todos os membros confirmaram.</p>
          ) : (
            <ItemGroup aria-label="Jogadores não confirmados" className="-mx-2.5">
              {pending.map((player) => (
                <AttendanceRow key={player.id} player={player} muted>
                  {canManage && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Confirmar ${player.username}`}
                      disabled={togglingId === player.id || !writable}
                      aria-describedby={writable ? undefined : SUBSCRIPTION_NOTICE_ID}
                      onClick={() => onConfirm(player.id)}
                      className="size-8 text-muted-foreground hover:bg-success-muted hover:text-success hover:no-underline"
                    >
                      <HugeiconsIcon icon={UserAdd01Icon} className="size-4" aria-hidden />
                    </Button>
                  )}
                </AttendanceRow>
              ))}
            </ItemGroup>
          )}
        </Card>

        {daily.bumps.length > 0 && (
          <Card className="overflow-hidden p-0 min-[1100px]:col-span-2">
            <Collapsible open={bumpsOpen} onOpenChange={setBumpsOpen}>
              <CollapsibleTrigger className="flex min-h-12 w-full items-center gap-2.5 px-5 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:px-6">
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-150", bumpsOpen && "rotate-90")}
                  aria-hidden
                />
                <span className="text-title font-semibold">Perderam a vaga</span>
                <span className="text-body-sm tabular-nums text-muted-foreground">{daily.bumps.length}</span>
              </CollapsibleTrigger>
              <CollapsibleContent className="px-2 pb-3 md:px-3">
                <ItemGroup aria-label="Jogadores que perderam a vaga">
                  {daily.bumps.map((bump) => (
                    <Item key={`${bump.user.id}-${bump.bumpedAt}`} className="min-h-10 flex-wrap gap-x-2 gap-y-0.5 py-2 text-body-sm">
                      <span className="font-medium text-foreground">{bump.user.username}</span>
                      <span className="text-muted-foreground">perdeu a vaga para {bump.bumpedBy.username} (mensalista)</span>
                      <span className="ml-auto text-caption tabular-nums text-muted-foreground">
                        {formatInZone(bump.bumpedAt, daily.timeZone)}
                      </span>
                    </Item>
                  ))}
                </ItemGroup>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        )}
      </CollapsibleContent>
    </Collapsible>
  )
}

interface AttendanceRowProps {
  player: PlayerDTO
  muted?: boolean
  // confirmed after the session was already full (admin confirmations, mensalistas without a diarista to bump)
  overCapacity?: boolean
  children?: ReactNode
}

function AttendanceRow({ player, muted = false, overCapacity = false, children }: AttendanceRowProps) {
  return (
    <Item variant="hover" className="gap-2.5 px-2.5 py-2">
      <ItemMedia>
        <PlayerAvatar
          userId={player.id}
          username={player.username}
          image={player.image}
          deleted={player.isDeleted}
          className="size-8 text-caption"
        />
      </ItemMedia>
      <ItemContent className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
        <ItemTitle className={cn("min-w-0 truncate", muted && "font-normal text-muted-foreground")}>
          {player.username}
        </ItemTitle>
        <MembershipBadge isMensalista={player.isMensalista ?? false} className="shrink-0" />
        {overCapacity && (
          <Badge variant="status" tone="destructive" className="shrink-0">
            acima do limite
          </Badge>
        )}
        <PositionBadge position={player.position} className="hidden sm:inline-flex" />
      </ItemContent>
      <ItemActions className="gap-1.5">
        <StarRow stars={player.stars} muted={muted} />
        {children}
      </ItemActions>
    </Item>
  )
}
