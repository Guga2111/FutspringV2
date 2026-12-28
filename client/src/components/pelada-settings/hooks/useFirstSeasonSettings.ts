import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { updateFirstSeason } from "@/api/peladas"
import { useSettingsSubmit } from "@/components/pelada-settings/hooks/useSettingsSubmit"
import { makeUpdateFirstSeasonSchema, type UpdateFirstSeasonValues } from "@/schemas/pelada"
import type { PeladaDetail, PeladaFirstSeason } from "@/types/pelada"

export function useFirstSeasonSettings(peladaId: number, season: PeladaFirstSeason, onSaved: (patch: Partial<PeladaDetail>) => void) {
  const form = useForm<UpdateFirstSeasonValues>({
    resolver: zodResolver(makeUpdateFirstSeasonSchema(season.startsOn)),
    defaultValues: { firstSeasonEndsOn: season.endsOn },
  })
  const submit = useSettingsSubmit(
    form,
    async (values) => onSaved({ firstSeason: await updateFirstSeason(peladaId, values) }),
    { success: "Período atualizado", fallback: "Não foi possível salvar o período" },
  )
  return { form, submit }
}
