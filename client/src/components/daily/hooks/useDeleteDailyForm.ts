import { useMemo } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { deleteDaily } from "@/api/dailies"
import { applyServerErrors } from "@/lib/form-errors"
import { makeDeleteDailySchema, type DeleteDailyValues } from "@/schemas/daily"
import { areaPath } from "@/utils/peladaAreas"

const CONFIRMATION_PHRASES = [
  "excluir esta sessão",
  "confirmo a exclusão",
  "remover permanentemente",
  "deletar sessão",
  "tenho certeza disso",
]

function pickConfirmationPhrase(): string {
  return CONFIRMATION_PHRASES[Math.floor(Math.random() * CONFIRMATION_PHRASES.length)]
}

interface Options {
  dailyId: number
  peladaId: number
  onDeleted: () => void
}

// Mounted only while DeleteDailyDialog is open, so every open gets a fresh confirmation phrase and clean form state.
export function useDeleteDailyForm({ dailyId, peladaId, onDeleted }: Options) {
  const navigate = useNavigate()
  const phrase = useMemo(() => pickConfirmationPhrase(), [])
  const schema = useMemo(() => makeDeleteDailySchema(phrase), [phrase])

  const form = useForm<DeleteDailyValues>({
    resolver: zodResolver(schema),
    defaultValues: { confirmation: "" },
  })

  const typed = useWatch({ control: form.control, name: "confirmation" })
  const isConfirmed = typed === phrase

  const submit = form.handleSubmit(async () => {
    try {
      await deleteDaily(dailyId)
      onDeleted()
      toast.success("Sessão excluída")
      navigate(areaPath(peladaId, "sessions"))
    } catch (error) {
      applyServerErrors(form, error, "Não foi possível excluir a sessão")
    }
  })

  return { phrase, form, isConfirmed, submit }
}
