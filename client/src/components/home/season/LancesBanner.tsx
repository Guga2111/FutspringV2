import { PlayIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Link } from "react-router-dom"
import { editionLabel, editionYears } from "@/components/lances/editionLabels"
import { LancesCover } from "@/components/lances/LancesCover"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { LancesEdition } from "@/types/pelada"
import { areaPath, lancesEditionPath } from "@/utils/peladaAreas"

export function LancesBanner({ peladaId, peladaName, edition }: {
  peladaId: number
  peladaName: string
  edition: LancesEdition
}) {
  const years = editionYears(edition)
  const title = editionLabel(edition)
  const accentStart = title.lastIndexOf(" ") + 1
  const action = edition.publishedAt === null ? "Ver prévia" : "Reviver"

  return (
    <Card className="relative min-w-0 overflow-hidden" role="region" aria-label={`Lances · ${peladaName}`}>
      <LancesCover
        cover={edition.cover}
        className="absolute inset-y-0 left-[38%] right-0 aspect-auto rounded-none [clip-path:polygon(25%_0,100%_0,100%_100%,14%_100%)] md:[clip-path:polygon(23%_0,100%_0,100%_100%,0_100%)]"
      />
      <div className="relative flex min-h-44 w-[46%] flex-col items-start justify-center gap-2 py-4 pl-4 pr-2 md:min-h-56 md:w-[38%] md:p-6">
        <p className="text-body-sm font-medium">Lances · {years}</p>
        <h2 className="max-w-full break-words font-display text-[1.875rem] font-extrabold uppercase italic leading-[0.95] md:text-5xl">
          {title.slice(0, accentStart)}<span className="text-brand">{title.slice(accentStart)}</span>
        </h2>
        <p className="max-w-full break-words text-body-sm text-muted-foreground">{peladaName}</p>
        <div className="mt-1 flex flex-col items-start gap-x-4 md:flex-row md:flex-wrap">
          <Button variant="brand" size="sm" className="min-h-11" asChild>
            <Link to={lancesEditionPath(peladaId, edition.seasonId)} aria-label={`${action} · ${peladaName} · ${years}`}>
              <HugeiconsIcon icon={PlayIcon} aria-hidden />
              {action}
            </Link>
          </Button>
          <Button variant="ghost" size="sm" className="min-h-11 px-0 text-muted-foreground" asChild>
            <Link to={areaPath(peladaId, "lances")} aria-label={`Ver histórico do Lances · ${peladaName}`}>Ver histórico</Link>
          </Button>
        </div>
      </div>
    </Card>
  )
}
