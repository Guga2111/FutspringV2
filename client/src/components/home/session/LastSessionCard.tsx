import { HugeiconsIcon } from "@hugeicons/react"
import { Award01Icon, FootballIcon, Image01Icon, TrophyIcon } from "@hugeicons/core-free-icons"
import { Card } from "@/components/ui/card"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { StatValue } from "@/components/StatValue"
import { SessionCardHeader } from "@/components/home/session/SessionCardHeader"
import { useImageUrl } from "@/hooks/useImageUrl"
import { cn } from "@/lib/utils"
import type { HomeLastSession } from "@/types/stats"
import { formatSessionSubtitle } from "@/utils/home"

const categories = [
  { key: "artilheiro", label: "Artilheiro", color: "text-highlight-text" },
  { key: "garcom", label: "Garçom", color: "text-brand-text" },
  { key: "puskas", label: "Puskás", color: "" },
  { key: "bolaMurcha", label: "Bola Murcha", color: "" },
] as const

function ChampionPhoto({ filename, won }: { filename: string | null; won: boolean }) {
  const { ref, url } = useImageUrl(filename)
  return (
    <div ref={ref} className="group/photo relative grid aspect-video place-items-center rounded-inset bg-card-elevated">
      {url ? (
        <img src={url} loading="lazy" alt="Os campeões da sessão" className="absolute inset-0 size-full rounded-inset object-cover" />
      ) : (
        <div className="grid justify-items-center gap-1.5 text-caption text-muted-foreground">
          <HugeiconsIcon icon={Image01Icon} className="size-5" aria-hidden />
          Sem foto dos campeões
        </div>
      )}
      {won && (
        <span
          role="img"
          tabIndex={0}
          aria-label="Seu time foi campeão"
          className="group/trophy absolute left-2.5 top-2.5 inline-flex h-8 items-center rounded-full bg-highlight px-2 text-caption font-semibold text-highlight-foreground shadow-card outline-none transition-[padding] duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card group-hover/photo:pl-2.5 group-hover/photo:pr-3 focus-visible:pl-2.5 focus-visible:pr-3 motion-reduce:transition-none"
        >
          <HugeiconsIcon icon={TrophyIcon} className="size-4 shrink-0" aria-hidden />
          <span aria-hidden className="grid grid-cols-[0fr] opacity-0 transition-[grid-template-columns,margin,opacity] duration-200 group-hover/photo:ml-1.5 group-hover/photo:grid-cols-[1fr] group-hover/photo:opacity-100 group-focus-visible/trophy:ml-1.5 group-focus-visible/trophy:grid-cols-[1fr] group-focus-visible/trophy:opacity-100 motion-reduce:transition-none">
            <span className="min-w-0 overflow-hidden whitespace-nowrap">Seu time foi campeão</span>
          </span>
        </span>
      )}
    </div>
  )
}

export function LastSessionCard({ session }: { session: HomeLastSession }) {
  const hasAwards = categories.some(({ key }) => session.awards[key].length > 0)
  return (
    <Card role="region" aria-labelledby="home-last" className="flex flex-col gap-4 p-[var(--card-padding)] xl:rounded-[24px]">
      <SessionCardHeader id="home-last" title="Última sessão" subtitle={formatSessionSubtitle(session.peladaName, session.date)} dailyId={session.id} action="Resumo" />
      <ChampionPhoto filename={session.championImage} won={session.wonSession} />

      <div className="grid grid-cols-2 gap-3" role="group" aria-label="Sua noite">
        <StatValue icon={Award01Icon} value={`${session.wins}/${session.matchesPlayed}`} label="Vitórias" />
        <StatValue icon={FootballIcon} value={`${session.goals}G · ${session.assists}A`} label="Gols e assistências" />
      </div>

      <div className="mt-auto grid gap-2.5">
        <h3 className="text-label text-muted-foreground">Prêmios da noite</h3>
        {hasAwards ? (
          <ul className="grid grid-cols-2 gap-x-2.5 gap-y-3 sm:gap-x-4 sm:gap-y-3.5">
            {categories.map(({ key, label, color }) => {
              const winners = session.awards[key]
              const names = winners.map((winner) => winner.username).join(", ")
              const first = winners[0]
              return (
                <li key={key} className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                  {first ? (
                    <PlayerAvatar userId={first.id} username={first.username} image={first.image} className="size-7 sm:size-8" />
                  ) : (
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-card-elevated text-muted-foreground sm:size-8">
                      <HugeiconsIcon icon={Award01Icon} className="size-4" aria-hidden />
                    </span>
                  )}
                  <div className="grid min-w-0">
                    <p className="truncate text-body-sm font-medium" title={names || undefined}>{names || "Sem vencedor"}</p>
                    <p className={cn("truncate text-caption font-medium text-muted-foreground", color)}>{label}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-caption text-muted-foreground">Nenhum prêmio foi entregue.</p>
        )}
      </div>
    </Card>
  )
}
