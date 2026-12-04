import { HugeiconsIcon } from "@hugeicons/react"
import { FootballPitchIcon, Location01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { StatValue } from "@/components/StatValue"
import { SessionCardHeader } from "@/components/home/session/SessionCardHeader"
import { TicketPitch } from "@/components/home/session/TicketPitch"
import { useSelfConfirm } from "@/hooks/useSelfConfirm"
import { cn } from "@/lib/utils"
import { formatInZone } from "@/utils/dates"
import { formatCardDate, formatSessionSubtitle } from "@/utils/home"
import { isWritable, READ_ONLY_HINT } from "@/utils/subscription"
import type { NextDaily, PeladaResponse } from "@/types/pelada"
import "@/components/home/session/ticket.css"

interface UpcomingSessionCardProps {
  pelada: PeladaResponse
  next: NextDaily
  pending: boolean
  onToggle: () => void
}

export function UpcomingSessionCard({ pelada, next, pending, onToggle }: UpcomingSessionCardProps) {
  const { numberOfTeams, playersPerTeam, timeZone } = pelada
  const preview = next.confirmedPreview
  const rest = Math.max(0, next.confirmedCount - preview.length)
  const date = formatCardDate(next.date)
  const confirm = useSelfConfirm(next, timeZone)
  const locked = !isWritable(pelada.subscription)
  const confirmLabel = locked ? READ_ONLY_HINT : confirm.closedLabel ?? "Confirmar presença"
  const when = next.diaristaOpensAt ? `Diaristas confirmam a partir de ${formatInZone(next.diaristaOpensAt, timeZone)}` : null

  return (
    <Card role="region" aria-labelledby="home-next" className="flex flex-col gap-4 p-[var(--card-padding)] xl:rounded-[24px]">
      <SessionCardHeader id="home-next" title="Próxima sessão" subtitle={formatSessionSubtitle(pelada.name, next.date)} dailyId={next.id} action="Sessão" />

      <div className={cn(
        "home-ticket relative grid aspect-video grid-cols-[minmax(0,1fr)_var(--ticket-stub)] grid-rows-[minmax(0,1fr)] rounded-inset bg-card-elevated",
        numberOfTeams > 2 ? "[--ticket-stub:44%]" : "[--ticket-stub:31%]",
      )}>
        <div className="flex min-w-0 flex-col justify-center gap-2 px-3 py-3.5 sm:px-[18px]">
          <div className="flex flex-col items-start gap-x-3 gap-y-1 font-display sm:flex-row sm:flex-wrap sm:items-baseline font-extrabold leading-none">
            <time className="whitespace-nowrap text-[26px] xl:text-[44px]" dateTime={next.date}>{date}</time>
            <span className="whitespace-nowrap text-[34px] text-brand-text xl:text-[44px]">{next.time.slice(0, 5)}</span>
          </div>
          {pelada.address && (
            <div className="flex min-w-0 items-center gap-1.5 text-caption text-muted-foreground">
              <HugeiconsIcon icon={Location01Icon} className="size-4 shrink-0" aria-hidden />
              <span className="line-clamp-2" title={pelada.address}>{pelada.address}</span>
            </div>
          )}
        </div>
        <div className="grid min-w-0 place-items-center border-l-2 border-dashed border-border px-2 py-2.5 sm:px-3.5 sm:py-3">
          <TicketPitch teams={numberOfTeams} players={playersPerTeam} confirmed={next.confirmedCount} isConfirmed={next.isConfirmed} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3" role="group" aria-label="Presença">
        <StatValue icon={Tick02Icon} value={`${next.confirmedCount}/${next.capacity}`} label="Confirmados" />
        <StatValue icon={FootballPitchIcon} value={`${numberOfTeams} × ${playersPerTeam}`} label="Formato" />
      </div>

      <div className="mt-auto grid gap-3">
        <div className="flex h-8 min-w-0 items-center gap-3">
          {preview.length > 0 && (
            <div className="flex shrink-0 items-center" aria-hidden>
              {preview.map((player) => (
                <PlayerAvatar key={player.id} userId={player.id} username={player.username} image={player.image}
                  className="size-8 ring-2 ring-card [&:not(:first-child)]:-ml-1.5" />
              ))}
            </div>
          )}
          <p className="line-clamp-2 text-body-sm leading-4 text-muted-foreground">
            {preview.length > 0 && <span className="font-medium text-foreground">{preview.map((player) => player.username).join(", ")}</span>}
            {rest > 0 && (preview.length ? ` e mais ${rest}` : `${rest} confirmados`)}
            {next.confirmedCount === 0 && "Nenhuma presença confirmada"}
          </p>
        </div>
        <div className="flex h-10 items-center justify-between gap-2">
          {next.isConfirmed && (
            <Badge variant="status" tone="success">
              <HugeiconsIcon icon={Tick02Icon} aria-hidden /> Você vai
            </Badge>
          )}
          <Button
            key="attendance"
            variant={next.isConfirmed ? "destructive-ghost" : locked || confirm.closedLabel ? "outline" : "brand"}
            className={cn("h-10", !next.isConfirmed && "w-full")}
            aria-disabled={pending || undefined}
            disabled={!next.isConfirmed && (locked || confirm.closedLabel != null)}
            onClick={() => { if (!pending) onToggle() }}
          >
            {next.isConfirmed ? "Desistir" : confirmLabel}
          </Button>
        </div>
        <p className="min-h-4 text-center text-caption text-muted-foreground">{!next.isConfirmed && confirm.hint ? confirm.hint : when}</p>
      </div>
    </Card>
  )
}
