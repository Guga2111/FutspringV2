import { Controller } from "react-hook-form"
import type { DailyDetail, PlayerDTO } from "@/types/daily"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { useFinalizeForm } from "@/components/daily/hooks/useFinalizeForm"

const automaticAwardLabels = {
  ARTILHEIRO: "Artilheiro",
  GARCOM: "Garçom",
  PLAYMAKER: "Playmaker",
} as const

interface FinalizeModalProps {
  daily: DailyDetail
  onClose: () => void
  onSuccess: (updated: DailyDetail) => void
}

interface PlayerCheckboxListProps {
  name: string
  legend: string
  players: PlayerDTO[]
  value: number[]
  onChange: (ids: number[]) => void
  invalid: boolean
  error?: { message?: string }
}

function PlayerCheckboxList({ name, legend, players, value, onChange, invalid, error }: PlayerCheckboxListProps) {
  function toggle(playerId: number) {
    onChange(value.includes(playerId) ? value.filter((id) => id !== playerId) : [...value, playerId])
  }

  return (
    <FieldSet className="gap-2" data-invalid={invalid}>
      <FieldLegend variant="label" className="mb-0 text-label text-muted-foreground">
        {legend}
        {value.length > 0 && (
          <span className="ml-2 text-caption font-normal text-muted-foreground">
            ({value.length} selecionado{value.length > 1 ? "s" : ""})
          </span>
        )}
      </FieldLegend>
      <Card variant="inset" tone="neutral" className="max-h-48 overflow-y-auto p-1.5">
        <div className="flex flex-col gap-0.5">
          {players.map((p) => {
            const id = `${name}-${p.id}`
            return (
              <Field key={p.id} orientation="horizontal" className="min-h-10 rounded-xl px-2.5 py-1.5 transition-colors hover:bg-row-hover">
                <Checkbox
                  id={id}
                  checked={value.includes(p.id)}
                  onCheckedChange={() => toggle(p.id)}
                  aria-invalid={invalid}
                />
                <FieldLabel htmlFor={id} className="flex flex-1 cursor-pointer items-center gap-2 font-normal text-foreground">
                  <PlayerAvatar userId={p.id} username={p.username} image={p.image} deleted={p.isDeleted} className="size-6 text-[10px]" />
                  <span className="truncate">{p.username}</span>
                </FieldLabel>
              </Field>
            )
          })}
        </div>
      </Card>
      <FieldError errors={[error]} />
    </FieldSet>
  )
}

export default function FinalizeModal({ daily, onClose, onSuccess }: FinalizeModalProps) {
  const { form, sessionPlayers, submit } = useFinalizeForm(daily, onSuccess)
  const submitting = form.formState.isSubmitting
  const rootError = form.formState.errors.root
  const hasAutomaticWinners = daily.automaticAwards.some((award) => award.winnerIds.length > 0)

  return (
    <ResponsiveDialog open onOpenChange={(open) => !open && !submitting && onClose()}>
      <ResponsiveDialogContent restoreFocus className="max-h-[calc(100dvh-2rem)] max-w-md overflow-y-auto">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle className="text-heading font-medium">Finalizar sessão</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Escolha os premiados; as estatísticas e o ranking serão calculados.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          {daily.automaticAwards.length > 0 && (
            <section aria-label="Destaques automáticos" className="flex flex-col gap-1 border-l border-brand pl-3">
              <h3 className="text-body-sm font-semibold">Ao finalizar a sessão</h3>
              {!hasAutomaticWinners && (
                <p className="text-body-sm text-muted-foreground">
                  {daily.automaticAwards.map((award) => automaticAwardLabels[award.type]).join(" · ")}
                </p>
              )}
              <p className="text-body-sm">Os gols e as assistências definem esses prêmios automaticamente.</p>
              {hasAutomaticWinners && (
                <dl className="mt-1 flex flex-col gap-1 text-body-sm">
                  {daily.automaticAwards.map((award) => {
                    const names = sessionPlayers.filter((player) => award.winnerIds.includes(player.id))
                      .map((player) => player.username)
                    return (
                      <div key={award.type} className="flex flex-wrap gap-x-2">
                        <dt className="font-medium">{automaticAwardLabels[award.type]}</dt>
                        <dd className="min-w-0 break-words text-muted-foreground">{names.join(", ") || "Sem vencedor"}</dd>
                      </div>
                    )
                  })}
                </dl>
              )}
            </section>
          )}
          <Controller
            name="puskasWinnerIds"
            control={form.control}
            render={({ field, fieldState }) => (
              <PlayerCheckboxList
                name="puskas"
                legend="Puskás"
                players={sessionPlayers}
                value={field.value}
                onChange={field.onChange}
                invalid={fieldState.invalid}
                error={fieldState.error}
              />
            )}
          />
          <Controller
            name="wiltballWinnerIds"
            control={form.control}
            render={({ field, fieldState }) => (
              <PlayerCheckboxList
                name="bola-murcha"
                legend="Bola Murcha"
                players={sessionPlayers}
                value={field.value}
                onChange={field.onChange}
                invalid={fieldState.invalid}
                error={fieldState.error}
              />
            )}
          />
          {rootError && (
            <Alert variant="destructive">
              <AlertDescription>{rootError.message}</AlertDescription>
            </Alert>
          )}
          <ResponsiveDialogFooter className="gap-2">
            <Button type="button" variant="ghost" disabled={submitting} onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="brand" disabled={submitting}>
              {submitting ? "Finalizando..." : "Finalizar"}
            </Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
