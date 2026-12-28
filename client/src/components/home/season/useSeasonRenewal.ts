import { useRef, useState } from "react"
import { toast } from "sonner"
import { updateSeasonRenewal } from "@/api/peladas"
import { useMyPeladasContext } from "@/hooks/useMyPeladasContext"
import { getErrorMessage, getErrorStatus } from "@/lib/errors"
import type { UpdateSeasonRenewalValues } from "@/schemas/pelada"

export function useSeasonRenewal(peladaId: number) {
  const { reload, updateSeasonRenewal: mergeRenewal } = useMyPeladasContext()
  const [pending, setPending] = useState(false)
  const submitting = useRef(false)

  async function save(values: UpdateSeasonRenewalValues) {
    if (submitting.current) return
    submitting.current = true
    setPending(true)
    try {
      const renewal = await updateSeasonRenewal(peladaId, values)
      mergeRenewal(peladaId, renewal)
      toast.success("Período confirmado")
      void reload()
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  async function refreshConflict(error: unknown) {
    if (getErrorStatus(error) !== 409) return
    toast.error(getErrorMessage(error, "O período disponível mudou. Confira as datas atuais."))
    await reload()
  }

  return { pending, save, refreshConflict }
}
