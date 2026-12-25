import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { updateInterseasonPolicy } from "@/api/peladas"
import { useSettingsSubmit } from "@/components/pelada-settings/hooks/useSettingsSubmit"
import { interseasonPolicySchema, type InterseasonPolicyValues } from "@/schemas/pelada"
import type { PeladaDetail } from "@/types/pelada"

export function useInterseasonSettings(pelada: PeladaDetail, onSaved: (patch: Partial<PeladaDetail>) => void) {
  const form = useForm<InterseasonPolicyValues>({
    resolver: zodResolver(interseasonPolicySchema),
    defaultValues: { interseasonPolicy: pelada.interseasonPolicy ?? "FRIENDLY" },
  })
  const submit = useSettingsSubmit(
    form,
    async (values) => onSaved(await updateInterseasonPolicy(pelada.id, values)),
    { success: "Classificação atualizada", fallback: "Não foi possível salvar a classificação" },
  )
  return { form, submit }
}
