import { useMemo } from "react"
import { PageContainer } from "@/components/layout/PageContainer"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { BumpAlert } from "@/components/BumpAlert"
import { SeasonRenewalNotice } from "@/components/home/season/SeasonRenewalNotice"
import { LancesBanner } from "@/components/home/season/LancesBanner"
import { HomeBanner } from "@/components/home/HomeBanner"
import { HomeNumbers } from "@/components/home/HomeNumbers"
import { HomeReadError } from "@/components/home/HomeReadError"
import { EnablePushCard } from "@/components/home/EnablePushCard"
import { InstallAppCard } from "@/components/home/InstallAppCard"
import { UpcomingSessionCard } from "@/components/home/session/UpcomingSessionCard"
import { LastSessionCard } from "@/components/home/session/LastSessionCard"
import { SessionCardHeader } from "@/components/home/session/SessionCardHeader"
import { MyPeladaCard } from "@/components/home/MyPeladaCard"
import { useHomeData } from "@/components/home/hooks/useHomeData"
import { useUpcomingAttendance } from "@/components/home/hooks/useUpcomingAttendance"
import { useAuth } from "@/hooks/useAuth"
import { useMyPeladasContext } from "@/hooks/useMyPeladasContext"
import { upcomingSessions } from "@/utils/home"
import { useMyInvitationsContext } from "@/hooks/useMyInvitationsContext"
import { useRefresh } from "@/hooks/useMobileShell"

function SessionPlaceholder({ id, title, loading, message }: { id: string; title: string; loading: boolean; message: string }) {
  return (
    <Card role="region" aria-labelledby={id} className="flex flex-col gap-4 p-[var(--card-padding)] xl:rounded-[24px]">
      <SessionCardHeader id={id} title={title} />
      {loading ? (
        <Skeleton className="aspect-video rounded-inset" aria-label={`Carregando: ${title.toLowerCase()}`} role="status" />
      ) : (
        <p className="grid min-h-24 place-items-center rounded-inset bg-card-elevated px-4 text-center text-body-sm text-muted-foreground">{message}</p>
      )}
    </Card>
  )
}

export default function HomePage() {
  const { user } = useAuth()
  const { peladas, loading, error, reload, openCreatePelada } = useMyPeladasContext()
  const { stats, sessions } = useHomeData(user?.id ?? null)
  const { reload: reloadInvitations } = useMyInvitationsContext()
  useRefresh(() => Promise.all([reload(), reloadInvitations(), stats.reload(), sessions.reload()]))
  const { pendingId, toggle, dismissBump } = useUpcomingAttendance()

  const upcoming = useMemo(() => upcomingSessions(peladas), [peladas])
  const next = upcoming[0]

  return (
    <div className="page-enter flex flex-1 flex-col">
      <PageContainer className="lg:px-6">
        <HomeBanner onCreatePelada={openCreatePelada} />
        {peladas.map((pelada) => pelada.isAdmin && pelada.seasonRenewal && (
          <SeasonRenewalNotice key={pelada.id} pelada={pelada} renewal={pelada.seasonRenewal} />
        ))}
        {peladas.map((pelada) => pelada.lancesEdition && (
          <LancesBanner key={pelada.id} peladaId={pelada.id} peladaName={pelada.name} edition={pelada.lancesEdition} />
        ))}
        {upcoming.map((pelada) =>
          pelada.nextDaily.bump ? (
            <BumpAlert key={pelada.id} bump={pelada.nextDaily.bump} timeZone={pelada.timeZone}
              peladaName={pelada.name} pending={pendingId === pelada.nextDaily.id}
              onDismiss={() => dismissBump(pelada.id, pelada.nextDaily)} />
          ) : null,
        )}
        {error && <HomeReadError message="Não foi possível carregar suas peladas." onRetry={reload} />}

        <HomeNumbers
          stats={stats.data} statsError={stats.error} onRetryStats={stats.reload}
          recent={sessions.data?.recent ?? null} sessionsError={sessions.error} onRetrySessions={sessions.reload}
        />

        <div className="grid min-w-0 items-stretch gap-4 min-[1160px]:grid-cols-2 min-[1160px]:gap-5">
          {next ? (
            <UpcomingSessionCard pelada={next} next={next.nextDaily} pending={pendingId === next.nextDaily.id}
              onToggle={() => toggle(next.id, next.nextDaily)} />
          ) : (
            <SessionPlaceholder id="home-next" title="Próxima sessão" loading={loading}
              message={error ? "A próxima sessão não pôde ser carregada." : "Nenhuma sessão agendada nas suas peladas."} />
          )}
          {sessions.data?.last ? <LastSessionCard session={sessions.data.last} /> : (
            <SessionPlaceholder id="home-last" title="Última sessão" loading={sessions.loading}
              message={sessions.error ? "A última sessão não pôde ser carregada." : "Nenhuma sessão finalizada nas suas peladas."} />
          )}
        </div>

        <section className="grid min-w-0 gap-3.5" aria-labelledby="home-peladas">
          <div className="flex items-baseline gap-2 px-0.5">
            <h2 id="home-peladas" className="text-heading font-medium md:text-heading-lg">Minhas peladas</h2>
            {!loading && !error && <span className="text-body-sm tabular-nums text-muted-foreground">{peladas.length}</span>}
          </div>
          {loading || peladas.length > 0 ? (
            <div className="grid min-w-0 gap-3.5 md:grid-cols-2 md:gap-5">
              {loading
                ? [0, 1].map((i) => <Skeleton key={i} className="h-56 rounded-card" />)
                : peladas.map((pelada) => <MyPeladaCard key={pelada.id} pelada={pelada} />)}
            </div>
          ) : !error && (
            <p className="text-body-sm text-muted-foreground">Você ainda não está em nenhuma pelada. Crie a sua ou entre pelo link de convite de um amigo.</p>
          )}
        </section>
        <InstallAppCard />
        <EnablePushCard />
      </PageContainer>
    </div>
  )
}
