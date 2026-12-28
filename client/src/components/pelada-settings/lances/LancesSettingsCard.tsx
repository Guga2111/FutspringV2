import { Link } from "react-router-dom"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { getLancesSettings, updateLancesSettings } from "@/api/peladas"
import { usePeladaRead } from "@/components/pelada/hooks/usePeladaRead"
import { useSettingsSubmit } from "@/components/pelada-settings/hooks/useSettingsSubmit"
import { SettingsCard, SettingsCardFooter, SettingsRootError } from "@/components/SettingsCard"
import { Button } from "@/components/ui/button"
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { lancesSettingsSchema } from "@/schemas/pelada"
import type { LancesSettings } from "@/types/pelada"
import { areaPath } from "@/utils/peladaAreas"

const switches = [
  { name: "autoPublish", label: "Publicar automaticamente", description: "No fim da temporada, sem revisão." },
  { name: "notifyMembers", label: "Avisar os membros", description: "A turma recebe um aviso na publicação." },
] as const

interface Props {
  peladaId: number
  locked: boolean
}

export function LancesSettingsCard({ peladaId, locked }: Props) {
  const { data, loading, refetch } = usePeladaRead(getLancesSettings, peladaId, undefined)
  const editionsLink = (
    <Button variant="secondary" size="sm" asChild>
      <Link to={areaPath(peladaId, "lances")}>Ver edições</Link>
    </Button>
  )
  if (data) return <SettingsForm settings={data} peladaId={peladaId} locked={locked} editionsLink={editionsLink} />

  return (
    <SettingsCard id="lances" title="Lances" titleAside={editionsLink}>
      {loading ? <Skeleton className="h-24 w-full" /> : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">Não foi possível carregar as opções de publicação.</p>
          <Button variant="outline" size="sm" onClick={refetch}>Tentar de novo</Button>
        </div>
      )}
    </SettingsCard>
  )
}

function SettingsForm({ settings, peladaId, locked, editionsLink }: Props & {
  settings: LancesSettings
  editionsLink: React.ReactNode
}) {
  const form = useForm<LancesSettings>({ resolver: zodResolver(lancesSettingsSchema), defaultValues: settings })
  const submit = useSettingsSubmit(form, async (values) => {
    await updateLancesSettings(peladaId, values)
  }, { success: "Opções do Lances salvas", fallback: "Não foi possível salvar as opções do Lances" })
  const { isDirty, isSubmitting, errors } = form.formState

  return (
    <SettingsCard
      id="lances"
      title="Lances"
      titleAside={editionsLink}
      description={locked ? "A pelada está em modo somente leitura." : undefined}
      onSubmit={submit}
      footer={!locked && (
        <SettingsCardFooter dirty={isDirty} submitting={isSubmitting} onCancel={() => form.reset()} />
      )}
    >
      <FieldGroup className="gap-3">
        {switches.map(({ name, label, description }, index) => (
          <Controller key={name} name={name} control={form.control} render={({ field, fieldState }) => {
            const id = `lances-${name}`
            return (
              <>
                {index > 0 && <Separator />}
                <Field orientation="horizontal" data-invalid={fieldState.invalid} className="items-center">
                  <FieldContent>
                    <FieldLabel htmlFor={id}>{label}</FieldLabel>
                    <FieldDescription id={`${id}-description`}>{description}</FieldDescription>
                    <FieldError errors={[fieldState.error]} />
                  </FieldContent>
                  <Switch
                    id={id}
                    ref={field.ref}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    onBlur={field.onBlur}
                    aria-describedby={`${id}-description`}
                    aria-invalid={fieldState.invalid}
                    disabled={locked || isSubmitting}
                  />
                </Field>
              </>
            )
          }} />
        ))}
      </FieldGroup>
      <SettingsRootError message={errors.root?.message} />
    </SettingsCard>
  )
}
