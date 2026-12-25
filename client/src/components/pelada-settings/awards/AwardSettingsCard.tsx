import { zodResolver } from "@hookform/resolvers/zod"
import { useId } from "react"
import { useController, useForm } from "react-hook-form"
import { updateAwardSettings } from "@/api/peladas"
import { useSettingsSubmit } from "@/components/pelada-settings/hooks/useSettingsSubmit"
import { SettingsCard, SettingsCardFooter, SettingsRootError } from "@/components/SettingsCard"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { awardSettingsSchema } from "@/schemas/pelada"
import { AWARD_TYPES, type AwardSettings, type AwardType, type PeladaDetail } from "@/types/pelada"

const CRITERIA: Record<AwardType, { label: string; description: string }> = {
  ARTILHEIRO: { label: "Artilheiro", description: "Mais gols" },
  GARCOM: { label: "Garçom", description: "Mais assistências" },
  PLAYMAKER: { label: "Playmaker", description: "Gols + assistências" },
  PUSKAS: { label: "Puskás", description: "Gols mais bonitos" },
  BOLA_MURCHA: { label: "Bola Murcha", description: "Escolha da turma" },
  MAIOR_VENCEDOR: { label: "Maior vencedor", description: "Vitórias em partidas" },
  MAIS_PRESENTE: { label: "Mais presente", description: "Sessões disputadas" },
  REI_DA_PELADA: { label: "Rei da pelada", description: "Títulos de sessão" },
}

const GROUPS: ReadonlyArray<{ title: string; types: readonly AwardType[] }> = [
  { title: "Sessão e temporada", types: ["ARTILHEIRO", "GARCOM", "PLAYMAKER", "PUSKAS", "BOLA_MURCHA"] },
  { title: "Só na temporada", types: ["MAIOR_VENCEDOR", "MAIS_PRESENTE", "REI_DA_PELADA"] },
]

interface AwardSettingsCardProps {
  pelada: PeladaDetail
  onSaved: (patch: Partial<PeladaDetail>) => void
}

export function AwardSettingsCard({ pelada, onSaved }: AwardSettingsCardProps) {
  const id = useId()
  const form = useForm<AwardSettings>({
    resolver: zodResolver(awardSettingsSchema),
    defaultValues: { enabledAwards: pelada.enabledAwards ?? ["ARTILHEIRO", "GARCOM"] },
  })
  const { field, fieldState } = useController({ name: "enabledAwards", control: form.control })
  const { isDirty, isSubmitting, errors } = form.formState
  const locked = pelada.subscription?.writable === false
  const submit = useSettingsSubmit(
    form,
    async (values) => onSaved(await updateAwardSettings(pelada.id, values)),
    { success: "Prêmios atualizados", fallback: "Não foi possível salvar os prêmios" },
  )

  return (
    <SettingsCard
      id="premios"
      title="Prêmios da pelada"
      titleAside={<p className="shrink-0 text-caption tabular-nums text-muted-foreground">{field.value.length} de {AWARD_TYPES.length} ativos</p>}
      description="Escolha quais destaques aparecem no ranking e no Lances."
      onSubmit={submit}
      footer={!locked && (
        <SettingsCardFooter dirty={isDirty} submitting={isSubmitting} onCancel={() => form.reset()} />
      )}
    >
      <FieldGroup className="gap-3">
        {GROUPS.map(({ title, types }) => (
          <FieldSet key={title} className="gap-0" disabled={locked || isSubmitting}>
            <FieldLegend variant="label" className="mb-0 text-muted-foreground">{title}</FieldLegend>
            {types.map((type, index) => {
              const switchId = `${id}-${type}`
              const { label, description } = CRITERIA[type]
              return (
                <div key={type}>
                  {index > 0 && <Separator />}
                  <Field orientation="horizontal" data-disabled={locked || isSubmitting} className="min-h-14">
                    <div className="flex min-w-0 flex-1 flex-col">
                      <FieldLabel htmlFor={switchId} className="font-semibold">{label}</FieldLabel>
                      <FieldDescription id={`${switchId}-criterion`} className="text-body-sm">{description}</FieldDescription>
                    </div>
                    <Switch
                      id={switchId}
                      aria-describedby={`${switchId}-criterion`}
                      aria-invalid={fieldState.invalid}
                      ref={type === "ARTILHEIRO" ? field.ref : undefined}
                      onBlur={field.onBlur}
                      checked={field.value.includes(type)}
                      onCheckedChange={(checked) => field.onChange(AWARD_TYPES.filter((option) =>
                        option === type ? checked : field.value.includes(option),
                      ))}
                      disabled={locked || isSubmitting}
                    />
                  </Field>
                </div>
              )
            })}
          </FieldSet>
        ))}
        {locked && <FieldDescription>A pelada está em modo somente leitura.</FieldDescription>}
        {!locked && field.value.length === 0 && <FieldDescription>Nenhum prêmio vai aparecer no ranking e no Lances.</FieldDescription>}
        <FieldError errors={[fieldState.error]} />
      </FieldGroup>
      <SettingsRootError message={errors.root?.message} />
    </SettingsCard>
  )
}
