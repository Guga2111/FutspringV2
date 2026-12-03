import { useImageUrl } from "@/hooks/useImageUrl"
import { HugeiconsIcon } from "@hugeicons/react"
import { ChampionIcon, Upload01Icon } from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { TeamColorDot } from "@/components/daily/teams/TeamColorDot"
import { championSummary } from "@/utils/finishedSession"
import type { DailyDetail } from "@/types/daily"
import { isWritable } from "@/utils/subscription"
import { SUBSCRIPTION_NOTICE_ID } from "@/components/pelada/SubscriptionNotice"

interface ChampionHeroProps {
  daily: DailyDetail
  uploadLoading: boolean
  onChangePhoto: () => void
}

// Champion photo and the champion team card (stacks below 1100 px)
export function ChampionHero({ daily, uploadLoading, onChangePhoto }: ChampionHeroProps) {
  const { url: photo, ref } = useImageUrl(daily.championImage)
  const champion = championSummary(daily)
  const statsById = new Map(daily.playerStats.map((s) => [s.userId, s]))

  const writable = isWritable(daily.subscription)
  const notice = writable ? undefined : SUBSCRIPTION_NOTICE_ID
  const uploadButton = daily.isAdmin && (
    <Button
      variant="outline"
      size="sm"
      disabled={uploadLoading || !writable}
      aria-describedby={notice}
      onClick={onChangePhoto}
      className="self-start"
    >
      <HugeiconsIcon icon={Upload01Icon} className="size-4" aria-hidden />
      {uploadLoading ? "Enviando…" : "Enviar foto do campeão"}
    </Button>
  )

  // without a photo there is no empty frame: the champion card takes the whole row, and admins get the upload there
  if (!photo) {
    if (!champion) return daily.championImage ? <div ref={ref}>{uploadButton}</div> : uploadButton || null
    return (
      <Card
        ref={ref}
        role="region"
        aria-label="Time campeão"
        className="grid grid-cols-1 gap-6 p-[var(--card-padding)] md:grid-cols-2 md:gap-8"
      >
        <div className="flex flex-col gap-5">
          <ChampionTitle champion={champion} />
          <ChampionStats champion={champion} />
          {uploadButton}
        </div>
        <ChampionPlayers champion={champion} statsById={statsById} />
      </Card>
    )
  }

  return (
    <section ref={ref} className="grid grid-cols-1 gap-4 md:gap-5 min-[1100px]:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
      <div className="relative min-h-[220px] overflow-hidden rounded-card bg-card-elevated md:min-h-[340px]">
        <img
          src={photo}
          alt="Foto do time campeão"
          className="absolute inset-0 size-full object-cover"
          style={{ objectPosition: "center 45%" }}
        />
        <div className="bg-photo-overlay absolute inset-0" />
        <span className="absolute bottom-3.5 left-4 flex items-center gap-1.5 text-caption font-semibold text-foreground">
          <HugeiconsIcon icon={ChampionIcon} className="size-3.5 text-gold" aria-hidden />
          Foto do campeão
        </span>
        {daily.isAdmin && (
          <Button
            variant="secondary"
            size="sm"
            disabled={uploadLoading || !writable}
            aria-describedby={notice}
            onClick={onChangePhoto}
            className="bg-pop absolute right-3 top-3 h-8 border px-3 text-body-sm font-medium text-foreground shadow-menu hover:bg-card-elevated"
          >
            <HugeiconsIcon icon={Upload01Icon} className="size-3.5" aria-hidden />
            {uploadLoading ? "Enviando…" : "Trocar foto"}
          </Button>
        )}
      </div>

      {champion && (
        <Card role="region" aria-label="Time campeão" className="flex flex-col gap-5 p-[var(--card-padding)]">
          <ChampionTitle champion={champion} />
          <ChampionStats champion={champion} />
          <ChampionPlayers champion={champion} statsById={statsById} />
        </Card>
      )}
    </section>
  )
}

type Champion = NonNullable<ReturnType<typeof championSummary>>
type PlayerStat = DailyDetail["playerStats"][number]

function ChampionTitle({ champion }: { champion: Champion }) {
  return (
    <div className="flex flex-col items-start gap-2.5">
      <Badge variant="status" tone="highlight">
        <HugeiconsIcon icon={ChampionIcon} aria-hidden />
        Time campeão
      </Badge>
      <div className="flex items-center gap-2.5">
        <TeamColorDot color={champion.team.color} className="size-3.5" />
        <h2 className="text-heading font-medium md:text-heading-lg">{champion.team.name}</h2>
      </div>
    </div>
  )
}

function ChampionStats({ champion }: { champion: Champion }) {
  return (
    <dl className="grid grid-cols-3 gap-4">
      {(
        [
          ["Pontos", String(champion.entry.points)],
          ["V–E–D", `${champion.entry.wins}–${champion.entry.draws}–${champion.entry.losses}`],
          ["Aproveit.", `${champion.winRate}%`],
        ] as const
      ).map(([label, value]) => (
        <div key={label} className="flex min-w-0 flex-col-reverse gap-0.5">
          <dt className="truncate text-label text-muted-foreground">{label}</dt>
          <dd className="text-stat font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function ChampionPlayers({ champion, statsById }: { champion: Champion; statsById: Map<number, PlayerStat> }) {
  return (
    <ItemGroup aria-label="Jogadores do time campeão" className="-mx-2.5">
      {champion.team.players.map((player) => {
        const s = statsById.get(player.id)
        return (
          <Item key={player.id} variant="hover" className="min-h-11 gap-2.5 px-2.5 py-1.5">
            <ItemMedia>
              <PlayerAvatar
                userId={player.id}
                username={player.username}
                image={player.image}
                deleted={player.isDeleted}
                className="size-8 text-caption"
              />
            </ItemMedia>
            <ItemContent>
              <ItemTitle className="truncate">{player.username}</ItemTitle>
            </ItemContent>
            <ItemActions className="text-caption tabular-nums text-muted-foreground">
              {s?.goals ?? 0} G · {s?.assists ?? 0} A
            </ItemActions>
          </Item>
        )
      })}
    </ItemGroup>
  )
}
