import { useMemo } from "react"
import { Link } from "react-router-dom"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { ArrowRight01Icon, Award01Icon, Calendar03Icon, CreditCardIcon, LeftToRightListNumberIcon, MailAdd01Icon, PlusSignIcon, Settings01Icon, UserGroupIcon, Wallet01Icon } from "@hugeicons/core-free-icons"
import { NextSessionCard } from "@/components/pelada/sessions/NextSessionCard"
import { PeladaBanner } from "@/components/pelada/PeladaBanner"
import { SessionRow } from "@/components/pelada/sessions/SessionHistoryList"
import { usePeladaWorkspace } from "@/components/pelada/hooks/usePeladaWorkspace"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { areaPath, PELADA_AREAS, visibleAreas, type PeladaArea } from "@/utils/peladaAreas"
import { pickNextSession, pickRecentSessions } from "@/utils/sessions"
import { SUBSCRIPTION_NOTICE_ID } from "@/components/pelada/SubscriptionNotice"

const RECENT_LIMIT = 3

const AREA_ICONS: Record<Exclude<PeladaArea, "overview">, IconSvgElement> = {
  members: UserGroupIcon,
  sessions: Calendar03Icon,
  ranking: LeftToRightListNumberIcon,
  awards: Award01Icon,
  finance: Wallet01Icon,
  invitations: MailAdd01Icon,
  settings: Settings01Icon,
  subscription: CreditCardIcon,
}

// What is happening now: the next session, the latest sessions, and a way into every area
export default function PeladaOverviewPage() {
  const w = usePeladaWorkspace()
  const nextSession = useMemo(() => pickNextSession(w.dailies, w.pelada.timeZone), [w.dailies, w.pelada.timeZone])
  const recent = useMemo(
    () => pickRecentSessions(w.dailies, nextSession?.id ?? null, RECENT_LIMIT, w.pelada.timeZone),
    [w.dailies, nextSession, w.pelada.timeZone],
  )
  const shortcuts = visibleAreas(w.role).filter((area): area is Exclude<PeladaArea, "overview"> => area !== "overview")
  const sessionsPath = areaPath(w.pelada.id, "sessions")

  return (
    <div className="flex flex-col gap-8">
      <PeladaBanner pelada={w.pelada} isCurrentUserAdmin={w.isAdmin} />

      {w.dailiesLoading ? (
        <Skeleton className="h-[116px] w-full rounded-card" />
      ) : (
        <NextSessionCard
          daily={nextSession}
          timeZone={w.pelada.timeZone}
          isAdmin={w.isAdmin}
          readOnly={!w.writable}
          attendancePending={w.attendancePending}
          onToggleAttendance={w.toggleAttendance}
        />
      )}

      <section className="flex min-w-0 flex-col gap-3" aria-labelledby="overview-recent">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <h2 id="overview-recent" className="text-heading font-medium md:text-heading-lg">Atividade recente</h2>
          {recent.length > 0 && (
            <Button variant="ghost" className="shrink-0 px-0 text-body-sm" asChild>
              <Link to={sessionsPath}>Ver todas as sessões</Link>
            </Button>
          )}
        </div>
        {w.dailiesLoading ? (
          <Skeleton className="h-48 w-full rounded-card" />
        ) : recent.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-card bg-card p-5 text-body text-muted-foreground shadow-card">
            <span>Nenhuma sessão realizada ainda. Os resultados das sessões aparecem aqui.</span>
            {w.isAdmin && (
              <Button
                variant="outline"
                disabled={!w.writable}
                aria-describedby={w.writable ? undefined : SUBSCRIPTION_NOTICE_ID}
                onClick={w.openCreateSession}
                className="h-[34px] gap-1.5 px-3.5"
              >
                <HugeiconsIcon icon={PlusSignIcon} className="size-3.5" strokeWidth={2.2} />
                Nova sessão
              </Button>
            )}
          </div>
        ) : (
          <ul className="flex flex-col">
            {recent.map((daily) => (
              <SessionRow key={daily.id} daily={daily} />
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="overview-areas">
        <h2 id="overview-areas" className="text-heading font-medium md:text-heading-lg">Áreas da pelada</h2>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map((area) => {
            const Icon = AREA_ICONS[area]
            return (
              <li key={area}>
                <Item asChild variant="hover">
                  <Link to={areaPath(w.pelada.id, area)}>
                    <ItemMedia variant="icon" className="text-muted-foreground">
                      <HugeiconsIcon icon={Icon} aria-hidden />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle>{PELADA_AREAS[area].label}</ItemTitle>
                      <ItemDescription>{PELADA_AREAS[area].description}</ItemDescription>
                    </ItemContent>
                    <HugeiconsIcon icon={ArrowRight01Icon} className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </Item>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
