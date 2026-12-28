import { useRef, useState } from "react"
import { toast } from "sonner"
import { selectLancesHighlightPhoto } from "@/api/peladas"
import { getErrorStatus } from "@/lib/errors"
import type { LancesHighlightPhotoValues } from "@/schemas/pelada"

export function useLancesHighlightPhoto(
  peladaId: number,
  seasonId: number,
  refetch: () => Promise<void>,
  refetchDailies: () => Promise<void>,
) {
  const pending = useRef(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async (values: LancesHighlightPhotoValues) => {
    if (pending.current) return false
    pending.current = true
    setSaving(true)
    setError(null)
    try {
      await selectLancesHighlightPhoto(peladaId, seasonId, values)
      await refetch()
      toast.success("Foto do destaque atualizada")
      return true
    } catch (err) {
      const missing = getErrorStatus(err) === 404
      setError(missing ? "A foto ou o vencedor ficou indisponível. Atualize a seleção." : "Não foi possível salvar a foto. Tente de novo.")
      if (missing) await refetchDailies()
      return false
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  return { save, saving, error, clearError: () => setError(null) }
}
