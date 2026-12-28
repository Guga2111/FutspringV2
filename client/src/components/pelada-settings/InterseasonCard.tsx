import { Controller } from "react-hook-form"
import { useInterseasonSettings } from "@/components/pelada-settings/hooks/useInterseasonSettings"
import { SettingsCard, SettingsCardFooter, SettingsRootError } from "@/components/SettingsCard"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import type { InterseasonPolicy, PeladaDetail } from "@/types/pelada"

const OPTIONS: { value: InterseasonPolicy; label: string; effect: string }[] = [
  { value: "FRIENDLY", label: "Amistosos", effect: "Entram só no histórico geral." },
  { value: "PRESEASON", label: "Pré-temporada", effect: "Pontuam na próxima temporada e no geral." },
]

interface InterseasonCardProps {
  pelada: PeladaDetail
  onSaved: (patch: Partial<PeladaDetail>) => void
}

export function InterseasonCard({ pelada, onSaved }: InterseasonCardProps) {
  const { form, submit } = useInterseasonSettings(pelada, onSaved)
  const { isDirty, isSubmitting, errors } = form.formState
  const locked = pelada.subscription?.writable === false

  return (
    <SettingsCard
      id="jogos-entre-temporadas"
      title="Jogos entre temporadas"
      onSubmit={submit}
      footer={!locked && (
        <SettingsCardFooter dirty={isDirty} submitting={isSubmitting} onCancel={() => form.reset()} />
      )}
    >
      <Controller
        name="interseasonPolicy"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <RadioGroup
              aria-label="Jogos entre temporadas"
              aria-describedby="interseason-effect"
              aria-invalid={fieldState.invalid}
              disabled={locked || isSubmitting}
              value={field.value}
              onValueChange={field.onChange}
              className="md:grid-cols-2"
            >
              {OPTIONS.map(({ value, label, effect }) => {
                const id = `interseason-${value}`
                return (
                  <FieldLabel
                    key={value}
                    htmlFor={id}
                    className="w-full items-center gap-3 rounded-inset border border-input p-3 has-[[data-state=checked]]:border-brand has-[[data-state=checked]]:bg-brand-muted"
                  >
                    <RadioGroupItem
                      id={id}
                      value={value}
                      ref={field.value === value ? field.ref : undefined}
                      onBlur={field.onBlur}
                      aria-labelledby={`${id}-label`}
                      aria-describedby={`${id}-effect`}
                      className="shrink-0"
                    />
                    <span className="flex flex-col gap-1">
                      <span id={`${id}-label`}>{label}</span>
                      <span id={`${id}-effect`} className="font-normal text-muted-foreground">{effect}</span>
                    </span>
                  </FieldLabel>
                )
              })}
            </RadioGroup>
            <FieldDescription id="interseason-effect">
              {locked ? "A pelada está em modo somente leitura." : "A escolha vale apenas para os próximos jogos criados."}
            </FieldDescription>
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />
      <SettingsRootError message={errors.root?.message} />
    </SettingsCard>
  )
}
