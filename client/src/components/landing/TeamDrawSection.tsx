import { revealAt, useReveal } from "@/components/landing/hooks/useReveal"
import { useMemo, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ShuffleIcon } from "@hugeicons/core-free-icons"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { StarCount } from "@/components/landing/fragments/StarCount"
import { DRAW_PLAYERS } from "@/components/landing/content"
import { drawTeams } from "@/utils/landingTeamDraw"

const TEAM_NAMES = ["Time Azul", "Time Laranja"]

// the first draw is fixed (no shuffle), so the server render and the screenshots match
const firstDraw = () => 0

// The page's live thing: ten sample players and the app's own balancing rule
export function TeamDrawSection() {
  const ref = useReveal<HTMLElement>()
  const [round, setRound] = useState(0)
  const teams = useMemo(() => drawTeams(DRAW_PLAYERS, TEAM_NAMES.length, round === 0 ? firstDraw : Math.random), [round])

  return (
    <section
      id="sorteio"
      ref={ref}
      aria-labelledby="sorteio-title"
      className="grid grid-cols-1 gap-12 bg-background px-4 py-24 md:grid-cols-12 md:px-8 md:py-32"
    >
      <div className="md:col-span-5">
        <h2 id="sorteio-title" data-reveal className="font-display text-chapter font-extrabold uppercase">
          Times justos,
          <br />
          sem discussão
        </h2>
        <p data-reveal style={revealAt(1)} className="mt-6 max-w-[38ch] text-body-lg text-muted-foreground">
          Cada jogador tem de 1 a 5 estrelas na pelada. O sorteio embaralha quem tem as mesmas estrelas e
          entrega times com a mesma força, do mais forte para o mais fraco. Teste com a galera ao lado.
        </p>
        <ul data-reveal style={revealAt(2)} className="mt-8 flex max-w-[28rem] flex-wrap gap-2">
          {DRAW_PLAYERS.map((player) => (
            <li key={player.id} className="flex items-center gap-2 rounded-full bg-card-elevated px-3 py-1.5 text-body">
              {player.name}
              <StarCount stars={player.stars} className="text-body-sm font-semibold" />
            </li>
          ))}
        </ul>
      </div>

      <div data-reveal style={revealAt(1)} className="min-w-0 md:col-span-6 md:col-start-7">
        <Card data-ui className="p-4 md:p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {TEAM_NAMES.map((name, t) => (
              <Card key={name} variant="inset" className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-title">{name}</h3>
                  <StarCount stars={teams[t].stars} className="font-display text-score font-bold" iconClassName="size-5" />
                </div>
                <ul key={round} className="mt-3 flex flex-col gap-1 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200 motion-safe:[animation-timing-function:var(--ease-glass)]">
                  {teams[t].players.map((player) => (
                    <li key={player.id} className="flex items-center justify-between gap-2 py-1.5 text-body-lg">
                      {player.name}
                      <StarCount stars={player.stars} className="text-body text-muted-foreground" />
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
          <Button
            variant="brand"
            size="lg"
            onClick={() => setRound((r) => r + 1)}
            className="mt-4 w-full"
          >
            <HugeiconsIcon icon={ShuffleIcon} className="size-5" />
            {round === 0 ? "Sortear times" : "Sortear de novo"}
          </Button>
          <p aria-live="polite" className="sr-only">
            {TEAM_NAMES.map((name, t) => `${name}: ${teams[t].stars} estrelas`).join(", ")}
          </p>
        </Card>
      </div>
    </section>
  )
}
