import { useCallback, useEffect, useRef, useState } from "react"

export function useSeasonStatistics<T>(
  request: (peladaId: number, seasonId?: number) => Promise<T>,
  peladaId: number | undefined,
  seasonId: number | null | undefined,
) {
  const key = peladaId !== undefined && seasonId !== null ? `${peladaId}:${seasonId}` : null
  const [result, setResult] = useState<{ key: string; data: T | null } | null>(null)
  const pending = useRef<AbortController | null>(null)
  const cancel = useCallback(() => pending.current?.abort(), [])

  const refetch = useCallback(async () => {
    if (key === null || peladaId === undefined || seasonId === null) return
    cancel()
    const requestScope = new AbortController()
    pending.current = requestScope
    await request(peladaId, seasonId).then(
      (data) => {
        if (!requestScope.signal.aborted) setResult({ key, data })
      },
      () => {
        if (!requestScope.signal.aborted) setResult({ key, data: null })
      },
    )
  }, [request, key, peladaId, seasonId, cancel])

  useEffect(() => {
    void refetch()
    return cancel
  }, [refetch, cancel])

  const current = result?.key === key ? result : null
  return {
    data: current?.data ?? null,
    loading: key !== null && current === null,
    failed: current !== null && current.data === null,
    refetch,
  }
}
