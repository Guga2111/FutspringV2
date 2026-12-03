import { SessionFragment, type SessionStage } from "@/components/landing/fragments/SessionFragment"

const STAGES: { stage: SessionStage; clause: string }[] = [
  { stage: "list", clause: "Primeiro, a lista enche sozinha." },
  { stage: "draw", clause: "Depois, o sorteio equilibra." },
  { stage: "live", clause: "Aí, o placar corre." },
  { stage: "final", clause: "No fim, tudo vira ranking." },
]

export function MatchDaySection() {
  return (
    <section id="como-funciona" aria-labelledby="como-funciona-title">
      <h2 id="como-funciona-title" className="mb-6 text-page font-medium md:text-page-lg">
        Um dia de jogo
      </h2>
      <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STAGES.map(({ stage, clause }) => (
          <li key={stage} className="bg-frame flex min-w-0 flex-col gap-4 rounded-frame p-3">
            <p className="px-2 pt-1 text-body-lg font-medium">{clause}</p>
            <SessionFragment stage={stage} className="flex-1" />
          </li>
        ))}
      </ol>
    </section>
  )
}
