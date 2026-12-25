import { useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { AttendanceRankingDialog } from "@/components/pelada/ranking/AttendanceRankingDialog"
import { ComparePlayersDialog } from "@/components/pelada/ranking/ComparePlayersDialog"
import { RankingCommandPalette } from "@/components/pelada/ranking/RankingCommandPalette"
import { RankingHeader, type RankingActions } from "@/components/pelada/ranking/RankingHeader"
import { RankingPodium } from "@/components/pelada/ranking/RankingPodium"
import { RankingTable } from "@/components/pelada/ranking/RankingTable"
import { SeasonSelector } from "@/components/pelada/ranking/SeasonSelector"
import { usePeladaWorkspace } from "@/components/pelada/hooks/usePeladaWorkspace"
import { nextSort, rankingPodium, rankingSummary, sortRanking, type RankingCol, type SortDir } from "@/utils/rank"

export default function PeladaRankingPage() {
  const w = usePeladaWorkspace()
  const [sort, setSort] = useState<{ col: RankingCol; dir: SortDir }>({ col: "goals", dir: "desc" })
  const [dialog, setDialog] = useState<"compare" | "attendance" | null>(null)
  const [commandsOpen, setCommandsOpen] = useState(false)
  const [retrying, setRetrying] = useState(false)

  const sorted = useMemo(() => sortRanking(w.ranking, sort.col, sort.dir), [w.ranking, sort])
  const podium = useMemo(() => rankingPodium(w.ranking, sort.col), [w.ranking, sort.col])

  const { openHistory } = w
  const actions = useMemo<RankingActions>(
    () => ({
      compare: () => setDialog("compare"),
      history: () => openHistory(null),
      attendance: () => setDialog("attendance"),
    }),
    [openHistory],
  )

  const retry = async () => {
    setRetrying(true)
    try {
      await w.refetchRanking()
    } finally {
      setRetrying(false)
    }
  }

  const loading = w.rankingLoading
  const failed = w.rankingFailed
  const header = (
    <RankingHeader
      title="Ranking"
      loading={loading}
      // nothing to sum up while the ranking failed or nobody played yet: the content says so
      summary={failed || sorted.length === 0 ? undefined : rankingSummary(sorted.length, sort.col, sort.dir)}
      actions={actions}
      onOpenCommands={() => setCommandsOpen(true)}
    />
  )

  let content
  if (loading) {
    content = <RankingSkeleton />
  } else if (failed) {
    content = (
      <Card className="flex flex-col items-center gap-3 p-8 text-center">
        <p className="text-body text-muted-foreground">Não foi possível carregar o ranking.</p>
        <Button variant="outline" size="sm" disabled={retrying} onClick={retry}>
          Tentar novamente
        </Button>
      </Card>
    )
  } else if (sorted.length === 0) {
    content = (
      <Card className="p-8 text-center text-body text-muted-foreground">
        Nenhum jogador classificado neste período.
      </Card>
    )
  } else {
    content = (
      <div className="flex flex-col gap-8">
        <RankingPodium podium={podium} col={sort.col} />
        <RankingTable
          ranking={sorted}
          sort={sort}
          onSort={(col) => setSort((prev) => nextSort(prev, col))}
          currentUserId={w.currentUserId}
          onOpenHistory={openHistory}
        />
      </div>
    )
  }

  return (
    <>
      {w.headerSlot && createPortal(header, w.headerSlot)}
      <SeasonSelector scope={w.seasons} />
      {!w.seasons.failed && content}

      {/* its ⌘K shortcut only listens while this page is open */}
      <RankingCommandPalette
        open={commandsOpen}
        onOpenChange={setCommandsOpen}
        actions={actions}
        members={w.pelada.members}
        creatorId={w.pelada.creatorId}
        isAdmin={w.isAdmin}
        // a read-only pelada can't create sessions: the command is left out
        onCreateSession={w.writable ? w.openCreateSession : undefined}
        onInvitePlayer={w.openInvite}
        onRemovePlayer={w.confirmRemove}
      />
      {w.seasons.seasonId !== null && (
        <>
          <ComparePlayersDialog
            open={dialog === "compare"}
            onOpenChange={(open) => setDialog(open ? "compare" : null)}
            peladaId={w.pelada.id}
            seasonId={w.seasons.seasonId}
            members={w.pelada.members}
          />
          <AttendanceRankingDialog
            open={dialog === "attendance"}
            onOpenChange={(open) => setDialog(open ? "attendance" : null)}
            peladaId={w.pelada.id}
            seasonId={w.seasons.seasonId}
          />
        </>
      )}
    </>
  )
}

// Shaped like the podium and the table
function RankingSkeleton() {
  return (
    <div className="flex flex-col gap-8">
      <div className="mx-auto grid w-full grid-cols-3 items-end gap-2 md:max-w-[640px] md:gap-4">
        {["h-[217px] md:h-[239px]", "h-[296px] md:h-[326px]", "h-[193px] md:h-[209px]"].map((height) => (
          <Skeleton key={height} className={`${height} rounded-[16px_16px_6px_6px]`} />
        ))}
      </div>
      <Card className="flex flex-col gap-1 p-4">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex h-9 items-center gap-3">
            <Skeleton className="h-4 w-6" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-32 md:w-72" />
          </div>
        ))}
      </Card>
    </div>
  )
}
