import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowUpRight01Icon, FootballPitchIcon, Shield01Icon, Tick02Icon, UserMultipleIcon } from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { useImageUrl } from "@/hooks/useImageUrl"
import { dayOfWeekLabel } from "@/lib/constants"
import { cn, getInitials, getPeladaColor } from "@/lib/utils"
import { formatCardDate, spotsLabel } from "@/utils/home"
import type { PeladaResponse } from "@/types/pelada"
import "@/components/home/cover.css"

export function MyPeladaCard({ pelada }: { pelada: PeladaResponse }) {
  const { url, ref } = useImageUrl(pelada.image)
  const next = pelada.nextDaily
  const schedule = [`${dayOfWeekLabel(pelada.dayOfWeek)}, ${pelada.timeOfDay.slice(0, 5)}`, pelada.address].filter(Boolean).join(" · ")
  return (
    <Link to={`/pelada/${pelada.id}`}
      className="group grid min-w-0 grid-rows-[auto_1fr] gap-3 rounded-card bg-card p-2.5 text-left shadow-card transition-[transform,box-shadow] hover:shadow-menu focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:hover:-translate-y-px"
    >
      <div className="relative">
        <div ref={ref} className="relative grid aspect-[16/7] place-items-center overflow-hidden rounded-inset bg-card-elevated">
          {url ? (
            <img src={url} alt="" loading="lazy"
              className="absolute inset-0 size-full object-cover object-[center_32%] transition-transform duration-300 motion-safe:group-hover:scale-[1.03]" />
          ) : (
            <>
              <span className={cn("absolute inset-0 opacity-15", getPeladaColor(pelada.name))} />
              <span aria-hidden className="relative select-none font-display text-[64px] font-extrabold leading-none text-muted-foreground/70">
                {getInitials(pelada.name)}
              </span>
            </>
          )}
          <Badge variant="status" tone={next ? "brand" : "neutral"} className="absolute left-2.5 top-2.5 bg-card/90">
            {next ? `${formatCardDate(next.date)} · ${next.confirmedCount}/${next.capacity}` : "Sem sessão"}
          </Badge>
        </div>
        <span className="home-cover-notch" aria-hidden>
          <span className="grid size-9 place-items-center rounded-full bg-card-elevated transition-colors group-hover:bg-brand group-hover:text-brand-foreground group-focus-visible:bg-brand group-focus-visible:text-brand-foreground">
            <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" />
          </span>
        </span>
      </div>
      <div className="grid min-w-0 gap-2.5 px-2 pb-2 pt-1">
        <div className="grid min-w-0 gap-[3px]">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-title font-semibold" title={pelada.name}>{pelada.name}</span>
            {pelada.isAdmin && (
              <Badge variant="status" tone="brand" className="shrink-0">
                <HugeiconsIcon icon={Shield01Icon} aria-hidden /> Admin
              </Badge>
            )}
          </div>
          <span className="truncate text-caption text-muted-foreground" title={schedule}>{schedule}</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t pt-2 text-caption text-muted-foreground">
          <span className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
            <span className="inline-flex items-center gap-1.5"><HugeiconsIcon icon={UserMultipleIcon} className="size-4" aria-hidden />{pelada.memberCount} membros</span>
            <span className="inline-flex items-center gap-1.5"><HugeiconsIcon icon={FootballPitchIcon} className="size-4" aria-hidden />{pelada.numberOfTeams} × {pelada.playersPerTeam}</span>
          </span>
          {next?.isConfirmed ? (
            <Badge variant="status" tone="success">
              <HugeiconsIcon icon={Tick02Icon} aria-hidden /> Você vai
            </Badge>
          ) : (
            <span>{next ? spotsLabel(next.confirmedCount, next.capacity) : "Aguardando agendamento"}</span>
          )}
        </div>
      </div>
    </Link>
  )
}
