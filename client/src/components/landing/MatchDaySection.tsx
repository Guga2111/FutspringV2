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
      <ol className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4">
        {STAGES.map(({ stage, clause, field }, index) => (
          <li key={stage} className={cn("group flex min-w-0 flex-col px-4 py-10 md:min-h-[84svh] md:px-8", field)}>
            {index === 0 ? (
              <h2 id="como-funciona-title" data-reveal className="max-w-[9ch] font-display text-chapter font-extrabold uppercase">
                Um dia de jogo
              </h2>
            ) : (
              <span
                aria-hidden
                className={index === 1 ? "hidden md:block md:h-[2lh] md:text-chapter" : "hidden xl:block xl:h-[2lh] xl:text-chapter"}
              />
            )}
            <div data-reveal style={revealAt(index)} className="flex flex-1 items-center justify-center py-10">
              <SessionFragment
                stage={stage}
                className="w-full max-w-[280px] motion-safe:transition-transform motion-safe:group-hover:-translate-y-1.5"
              />
            </div>
            <p data-reveal style={revealAt(index + 1)} className="max-w-[16ch] text-heading font-semibold leading-tight md:text-heading-lg">
              {clause}
            </p>
          </li>
        ))}
      </ol>
    </section>
  )
}
