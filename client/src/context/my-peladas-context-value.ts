import { createContext } from "react"
import type { NextDaily, PeladaResponse, PeladaSeasonRenewal } from "@/types/pelada"

// The user's peladas, loaded once by AppLayout for the sidebar and the Home page
export interface MyPeladasContextValue {
  peladas: PeladaResponse[]
  loading: boolean
  error: boolean
  // resolves when the list answered (errors go to `error`)
  reload: () => Promise<void>
  // merge a mutation's result into the next session, optionally requiring it to still be the same daily
  updateNextDaily: (peladaId: number, patch: Partial<NextDaily>, expectedDailyId?: number) => void
  updateSeasonRenewal: (peladaId: number, seasonRenewal: PeladaSeasonRenewal | null) => void
  openCreatePelada: () => void
}

export const MyPeladasContext = createContext<MyPeladasContextValue | null>(null)
