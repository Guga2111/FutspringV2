import { useState } from "react"
import { createPortal } from "react-dom"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { AwardsSkeleton, AwardsTab } from "@/components/pelada/ranking/AwardsTab"
import { SeasonSelector } from "@/components/pelada/ranking/SeasonSelector"
import { usePeladaWorkspace } from "@/components/pelada/hooks/usePeladaWorkspace"

export default function PeladaAwardsPage() {
  const w = usePeladaWorkspace()
  const [retrying, setRetrying] = useState(false)
  const { awards, awardsLoading: loading, awardsFailed: failed } = w

  const retry = async () => {
    setRetrying(true)
    try {
      await w.refetchAwards()
    } finally {
      setRetrying(false)
    }
  }

  const empty = !awards || awards.categories.length === 0
  const header = (
    <header className="flex flex-col gap-1.5">
      <h1 className="text-page font-medium md:text-page-lg">Prêmios</h1>
      {loading ? (
        <Skeleton className="h-5 w-64" />
      ) : (
        !failed &&
        !empty && (
          <p className="text-body text-muted-foreground">
            {awards.totalCategories} {awards.totalCategories === 1 ? "categoria" : "categorias"} ·{" "}
            {awards.totalAwardsDistributed} {awards.totalAwardsDistributed === 1 ? "prêmio distribuído" : "prêmios distribuídos"}
          </p>
        )
      )}
    </header>
  )

  let content
  if (loading) {
    content = <AwardsSkeleton />
  } else if (failed) {
    content = (
      <Card className="flex flex-col items-center gap-3 p-8 text-center">
        <p className="text-body text-muted-foreground">Não foi possível carregar os prêmios.</p>
        <Button variant="outline" size="sm" disabled={retrying} onClick={retry}>
          Tentar novamente
        </Button>
      </Card>
    )
  } else if (empty) {
    content = (
      <Card className="p-8 text-center text-body text-muted-foreground">
        Nenhum prêmio distribuído neste período.
      </Card>
    )
  } else {
    content = <AwardsTab awards={awards} />
  }

  return (
    <>
      {w.headerSlot && createPortal(header, w.headerSlot)}
      <SeasonSelector scope={w.seasons} />
      {!w.seasons.failed && content}
    </>
  )
}
