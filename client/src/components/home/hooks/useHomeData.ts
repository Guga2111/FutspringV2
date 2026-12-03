import { useEffect, useState } from "react"
import { getHomeSessions, getUserStats } from "@/api/users"
import { useReload } from "@/hooks/useReload"
import type { HomeSessions, StatsDTO } from "@/types/stats"

interface Result<T> {
  userId: number
  data: T | null
  error: boolean
}

// Results belong to the signed-in account. Reloads keep the existing content while each request settles.
function useHomeRead<T>(userId: number | null, load: (userId: number) => Promise<T>) {
  const [result, setResult] = useState<Result<T> | null>(null)
  const { version, reload, settle } = useReload()

  useEffect(() => {
    if (userId == null) return
    let cancelled = false
    load(userId)
      .then((data) => !cancelled && setResult({ userId, data, error: false }))
      .catch(() => !cancelled && setResult((prev) => ({ userId, data: prev?.userId === userId ? prev.data : null, error: true })))
      .finally(() => !cancelled && settle())
    return () => {
      cancelled = true
    }
  }, [userId, load, version, settle])

  const current = result?.userId === userId ? result : null
  return { data: current?.data ?? null, loading: userId != null && current === null, error: current?.error ?? false, reload }
}

export function useHomeData(userId: number | null) {
  return {
    stats: useHomeRead<StatsDTO>(userId, getUserStats),
    sessions: useHomeRead<HomeSessions>(userId, getHomeSessions),
  }
}
