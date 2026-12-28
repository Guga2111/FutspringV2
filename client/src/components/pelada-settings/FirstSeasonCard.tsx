import { Controller } from "react-hook-form"
import { FirstSeasonEndField } from "@/components/pelada/FirstSeasonEndField"
import { useFirstSeasonSettings } from "@/components/pelada-settings/hooks/useFirstSeasonSettings"
import { SettingsCard, SettingsCardFooter, SettingsRootError } from "@/components/SettingsCard"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import type { PeladaDetail, PeladaFirstSeason } from "@/types/pelada"
import { formatRangeLabel, parseLocalDate } from "@/utils/dates"

interface FirstSeasonCardProps {
  peladaId: number
  season: PeladaFirstSeason
  locked: boolean
  onSaved: (patch: Partial<PeladaDetail>) => void
}

export function FirstSeasonCard({ peladaId, season, locked, onSaved }: FirstSeasonCardProps) {
  const { form, submit } = useFirstSeasonSettings(peladaId, season, onSaved)
  const { isDirty, isSubmitting, errors } = form.formState
  const period = formatRangeLabel({ from: parseLocalDate(season.startsOn), to: parseLocalDate(season.endsOn) })

  return (
    <SettingsCard id="temporadas" title="Primeira temporada" description={period}>
      {locked ? (
        <p className="text-sm text-muted-foreground">A pelada está em modo somente leitura.</p>
      ) : season.editable === false ? (
        <p className="text-sm text-muted-foreground">Período fechado para edição.</p>
      ) : (
        <Collapsible>
          <CollapsibleTrigger asChild>
            <Button type="button" variant="secondary" size="sm">Editar período</Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <form noValidate onSubmit={submit} className="mt-4 flex flex-col gap-4">
              <Controller
                name="firstSeasonEndsOn"
                control={form.control}
                render={({ field, fieldState }) => (
                  <FirstSeasonEndField
                    id="settings-first-season-end"
                    startsOn={season.startsOn}
                    {...field}
                    error={fieldState.error}
                  />
                )}
              />
              <SettingsRootError message={errors.root?.message} />
              <SettingsCardFooter dirty={isDirty} submitting={isSubmitting} onCancel={() => form.reset()} />
            </form>
          </CollapsibleContent>
        </Collapsible>
      )}
    </SettingsCard>
  )
}
