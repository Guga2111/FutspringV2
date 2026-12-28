import { useRef, useState } from "react"
import { toast } from "sonner"
import { getPeladaSeasonSummary, publishLancesEdition } from "@/api/peladas"
import { usePeladaRead } from "@/components/pelada/hooks/usePeladaRead"
import { useMyPeladasContext } from "@/hooks/useMyPeladasContext"

async function getEdition(peladaId: number, seasonId?: number) {
  return { summary: seasonId === undefined ? null : await getPeladaSeasonSummary(peladaId, seasonId) }
}

export function useLancesEdition(peladaId: number, seasonId: number | null) {
  const { reload: reloadHome } = useMyPeladasContext()
  const read = usePeladaRead(getEdition, peladaId, seasonId)
  const [saving, setSaving] = useState(false)
  const [publishedAt, setPublishedAt] = useState<string | null>(null)
  const submitting = useRef(false)
  const summary = read.data?.summary

  const publish = async () => {
    if (seasonId === null || submitting.current) return
    submitting.current = true
    setSaving(true)
    try {
      const edition = await publishLancesEdition(peladaId, seasonId)
      setPublishedAt(edition.publishedAt)
      void reloadHome()
      toast.success("Edição publicada")
    } catch {
      toast.error("Não foi possível publicar a edição. Tente de novo.")
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  return { ...read, summary, publishedAt: publishedAt ?? summary?.publishedAt, publish, saving }
}
