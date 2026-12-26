import { useEffect, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { customizeLancesEdition } from "@/api/peladas"
import { applyServerErrors } from "@/lib/form-errors"
import { defaultLancesCrop, lancesAppearanceSchema, type LancesAppearanceValues } from "@/schemas/pelada"
import type { LancesEdition } from "@/types/pelada"

export function useLancesAppearance(
  peladaId: number,
  edition: LancesEdition,
  onSaved: (edition: LancesEdition) => void,
) {
  const { x, y, zoom } = edition.cover ?? defaultLancesCrop
  const form = useForm<LancesAppearanceValues>({
    resolver: zodResolver(lancesAppearanceSchema),
    defaultValues: { title: edition.title ?? "", source: "KEEP", dailyId: null, x, y, zoom },
  })
  const values = useWatch({ control: form.control })
  const [upload, setUpload] = useState<{ file: File; url: string }>()
  const submitting = useRef(false)
  useEffect(() => () => {
    if (upload) URL.revokeObjectURL(upload.url)
  }, [upload])

  function selectCover(source: LancesAppearanceValues["source"], dailyId: number | null = null) {
    form.setValue("source", source)
    form.setValue("dailyId", dailyId)
    form.setValue("x", defaultLancesCrop.x)
    form.setValue("y", defaultLancesCrop.y)
    form.setValue("zoom", defaultLancesCrop.zoom)
    form.clearErrors("root")
    if (source !== "UPLOAD") setUpload(undefined)
  }

  function selectFile(file: File) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024 || file.size === 0) {
      form.setError("root.file", { message: "Escolha uma imagem JPG, PNG ou WebP de até 5 MB." })
      return
    }
    selectCover("UPLOAD")
    setUpload({ file, url: URL.createObjectURL(file) })
  }

  const save = form.handleSubmit(async (values) => {
    if (submitting.current) return
    submitting.current = true
    try {
      const updated = await customizeLancesEdition(peladaId, edition.seasonId, values, upload?.file)
      onSaved(updated)
      toast.success("Edição personalizada")
    } catch (error) {
      applyServerErrors(form, error, "Não foi possível salvar a edição.")
    } finally {
      submitting.current = false
    }
  })

  return { form, values, selectCover, selectFile, localImage: upload?.url, save }
}
