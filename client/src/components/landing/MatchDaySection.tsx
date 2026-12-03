import { revealAt, useReveal } from "@/components/landing/hooks/useReveal"
import { SessionFragment, type SessionStage } from "@/components/landing/fragments/SessionFragment"
import { cn } from "@/lib/utils"

const STAGES: { stage: SessionStage; clause: string; field: string }[] = [
  { stage: "list", clause: "Primeiro, a lista enche sozinha.", field: "bg-brand-muted text-foreground" },
  { stage: "draw", clause: "Depois, o sorteio equilibra.", field: "bg-brand text-brand-foreground" },
  { stage: "live", clause: "Aí, o placar corre.", field: "bg-highlight text-highlight-foreground" },
  { stage: "final", clause: "No fim, tudo vira ranking.", field: "bg-night text-night-foreground" },
]

export function MatchDaySection() {
  const ref = useReveal<HTMLElement>()
  return (
    <section id="como-funciona" ref={ref} aria-labelledby="como-funciona-title">
      <h2 id="como-funciona-title" data-reveal className="mb-6 font-display text-chapter font-extrabold uppercase">
        Um dia de jogo
      </h2>
      <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STAGES.map(({ stage, clause, field }, index) => (
          <li key={stage} data-reveal style={revealAt(index + 1)} className={cn("flex min-w-0 flex-col gap-4 rounded-frame p-3", field)}>
            <p className="px-2 pt-1 text-body-lg font-medium">{clause}</p>
            <SessionFragment stage={stage} className="flex-1" />
          </li>
        ))}
      </ol>
    </section>
  )
}
