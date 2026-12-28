import { useOutletContext } from "react-router-dom"
import type { RankingDTO } from "@/types/daily"
import type { usePeladaSeasons } from "@/components/pelada/hooks/usePeladaSeasons"
import type { usePeladaActions } from "@/components/pelada/hooks/usePeladaActions"
import type { usePeladaDetail } from "@/components/pelada/hooks/usePeladaDetail"
import type { PeladaDetail, PeladaMember, PeladaAwards } from "@/types/pelada"
import type { BulkMemberAction } from "@/utils/bulkMemberActions"
import type { PeladaRole } from "@/utils/peladaAreas"

// What the pelada layout (PeladaDetailPage) shares with the area pages through <Outlet context>.
// The area pages only render once the pelada has loaded, so `pelada` is never null here.
export type PeladaWorkspace = Omit<ReturnType<typeof usePeladaDetail>, "pelada"> &
  ReturnType<typeof usePeladaActions> & {
    pelada: PeladaDetail
    seasons: ReturnType<typeof usePeladaSeasons>
    ranking: RankingDTO[]
    rankingLoading: boolean
    rankingFailed: boolean
    refetchRanking: () => Promise<void>
    awards: PeladaAwards | null
    awardsLoading: boolean
    awardsFailed: boolean
    refetchAwards: () => Promise<void>
    isAdmin: boolean
    isCreator: boolean
    // creator ⊇ admin ⊇ member: which areas the caller sees
    role: PeladaRole
    // false while the pelada is read-only (subscription): its sporting and finance writes are disabled
    writable: boolean
    currentUserId: number | null
    // goes up after an invitation is sent, so the Convites page reloads its list
    invitationVersion: number
    openInvite: () => void
    openCreateSession: () => void
    confirmRemove: (member: PeladaMember) => void
    openStars: (member: PeladaMember) => void
    openHistory: (userId: number | null) => void
    runBulkAction: (action: BulkMemberAction, targets: PeladaMember[], stars?: number) => Promise<boolean>
    // Ranking and Prêmios write their own header (its subtitle and actions read the page's state): they portal it
    // here, in the place of the layout's title. null until the slot mounts, and on the other areas
    headerSlot: HTMLElement | null
  }

export function usePeladaWorkspace(): PeladaWorkspace {
  return useOutletContext<PeladaWorkspace>()
}
