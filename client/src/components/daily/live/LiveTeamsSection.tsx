import { useMemo } from "react"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { TeamCard, TeamPlayerRow } from "@/components/daily/teams/TeamCard"
import { TeamColorDot } from "@/components/daily/teams/TeamColorDot"
import { playerTotals } from "@/utils/liveSession"
import type { DailyDetail } from "@/types/daily"

// Teams during the live session, with each player's goals and assists so far
export function LiveTeamsSection({ daily }: { daily: DailyDetail }) {
  const totals = useMemo(() => playerTotals(daily.matches), [daily.matches])
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-heading font-medium md:text-heading-lg">Times</h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-4 md:gap-5">
        {daily.teams.map((team) => (
          <TeamCard
            key={team.id}
            title={
              <>
                <TeamColorDot color={team.color} className="size-3" />
                <h3 className="truncate text-title font-semibold">{team.name}</h3>
              </>
            }
          >
            {team.players.map((player) => {
              const t = totals.get(player.id)
              return (
                <TeamPlayerRow key={player.id}>
                  <PlayerAvatar
                    userId={player.id}
                    username={player.username}
                    image={player.image}
                    deleted={player.isDeleted}
                    className="size-8 text-caption"
                  />
                  <span className="min-w-0 flex-1 truncate text-body font-medium">{player.username}</span>
                  {t && (
                    <span className="text-caption tabular-nums text-muted-foreground">
                      {t.goals} G · {t.assists} A
                    </span>
                  )}
                </TeamPlayerRow>
              )
            })}
          </TeamCard>
        ))}
      </div>
    </section>
  )
}
