import { useCallback, useEffect, useRef, useState } from "react"
import { getPeladaSeasons } from "@/api/peladas"
import type { PeladaSeason, PeladaSeasonCatalog } from "@/types/pelada"

export function usePeladaSeasons(peladaId: number | undefined, enabled: boolean) {
  const [result, setResult] = useState<{ peladaId: number; catalog: PeladaSeasonCatalog | null } | null>(null)
  const [selection, setSelection] = useState<{ peladaId: number; season: PeladaSeason | null } | null>(null)
  const [more, setMore] = useState<{ catalog: PeladaSeasonCatalog; page: number; seasons: PeladaSeason[]; hasMore: boolean } | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreFailed, setMoreFailed] = useState(false)
  const revision = useRef(0)

  const current = result?.peladaId === peladaId ? result : null
  const catalog = current?.catalog ?? null
  const extra = more?.catalog === catalog ? more : null
  const selected = selection?.peladaId === peladaId ? selection : null
  const season = selected ? selected.season : catalog?.defaultSeason ?? null

  const refetch = useCallback(async () => {
    if (peladaId === undefined) return
    const attempt = ++revision.current
    try {
      const catalog = await getPeladaSeasons(peladaId)
      if (revision.current === attempt) {
        setResult({ peladaId, catalog })
        setLoadingMore(false)
        setMoreFailed(false)
      }
    } catch {
      if (revision.current === attempt) {
        setResult({ peladaId, catalog: null })
        setLoadingMore(false)
        setMoreFailed(false)
      }
    }
  }, [peladaId])

  useEffect(() => {
    if (enabled && current === null) void refetch()
  }, [enabled, current, refetch])

  useEffect(() => () => {
    revision.current++
  }, [peladaId])

  const loadMore = async () => {
    if (!catalog || peladaId === undefined || loadingMore) return
    const page = (extra?.page ?? 0) + 1
    const attempt = revision.current
    setLoadingMore(true)
    setMoreFailed(false)
    try {
      const next = await getPeladaSeasons(peladaId, page)
      if (revision.current === attempt) {
        setMore({ catalog, page, seasons: [...(extra?.seasons ?? []), ...next.seasons], hasMore: next.hasMore })
      }
    } catch {
      if (revision.current === attempt) setMoreFailed(true)
    } finally {
      if (revision.current === attempt) setLoadingMore(false)
    }
  }

  const select = (next: PeladaSeason | null) => {
    if (peladaId === undefined) return
    setSelection(next?.id === catalog?.defaultSeason?.id ? null : { peladaId, season: next })
  }

  return {
    seasonId: catalog ? season?.id ?? 0 : null,
    season,
    defaultSeason: catalog?.defaultSeason ?? null,
    interseason: catalog?.interseason && season?.id === catalog.defaultSeason?.id,
    seasons: [...(catalog?.seasons ?? []), ...(extra?.seasons ?? [])],
    hasMore: extra?.hasMore ?? catalog?.hasMore ?? false,
    loadingMore,
    moreFailed,
    failed: current !== null && catalog === null,
    loading: current === null,
    refetch,
    select,
    loadMore,
  }
}
