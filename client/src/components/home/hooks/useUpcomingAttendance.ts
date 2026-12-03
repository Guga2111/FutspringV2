import { useRef, useState } from "react"
import { toast } from "sonner"
import { confirmAttendance, disconfirmAttendance, markBumpsSeen } from "@/api/dailies"
import { useMyPeladasContext } from "@/hooks/useMyPeladasContext"
import { useNotificationsContext } from "@/hooks/useNotificationsContext"
import { useAuth } from "@/hooks/useAuth"
import { getErrorMessage } from "@/lib/errors"
import type { NextDaily } from "@/types/pelada"
import { toggledAttendance } from "@/utils/attendance"

// Confirm / withdraw from a pelada's next session on the Home cards; merged into the shared peladas
export function useUpcomingAttendance() {
  const { user } = useAuth()
  const { reload, updateNextDaily } = useMyPeladasContext()
  const { markBumpRead } = useNotificationsContext()
  const busy = useRef(false)
  const [pendingId, setPendingId] = useState<number | null>(null)

  // Optimistic: the card flips at once, the server's answer replaces it and an error puts it back
  async function toggle(peladaId: number, next: NextDaily) {
    if (busy.current || !user) return
    busy.current = true
    setPendingId(next.id)
    const previous = {
      isConfirmed: next.isConfirmed,
      confirmedCount: next.confirmedCount,
      confirmedPreview: next.confirmedPreview,
    }
    const others = next.confirmedPreview.filter((player) => player.id !== user.id)
    const confirmedPreview = next.isConfirmed ? others : [...others, {
      id: user.id, username: user.username, image: user.image,
    }].slice(0, 3)
    updateNextDaily(peladaId, { ...toggledAttendance(next.isConfirmed, next.confirmedCount), confirmedPreview }, next.id)
    try {
      const updated = next.isConfirmed ? await disconfirmAttendance(next.id) : await confirmAttendance(next.id)
      updateNextDaily(peladaId, { confirmedCount: updated.confirmedPlayerCount, isConfirmed: updated.isConfirmed }, next.id)
      await reload()
    } catch (error) {
      updateNextDaily(peladaId, previous, next.id)
      toast.error(getErrorMessage(error, "Não foi possível atualizar a presença"))
    } finally {
      busy.current = false
      setPendingId(null)
    }
  }

  // Dismisses the caller's "you lost your spot" alert of that session
  async function dismissBump(peladaId: number, next: NextDaily) {
    if (busy.current) return
    busy.current = true
    setPendingId(next.id)
    try {
      await markBumpsSeen(next.id)
      updateNextDaily(peladaId, { bump: null }, next.id)
      markBumpRead(next.id)
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível fechar o aviso"))
    } finally {
      busy.current = false
      setPendingId(null)
    }
  }

  return { pendingId, toggle, dismissBump }
}
