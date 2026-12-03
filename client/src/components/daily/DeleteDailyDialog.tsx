import { Controller } from "react-hook-form"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { useDeleteDailyForm } from "@/components/daily/hooks/useDeleteDailyForm"
import { parseLocalDate } from "@/utils/dates"

interface DeleteDailyDialogProps {
  dailyId: number
  peladaId: number
  dailyDate: string
  onClose: () => void
}

export default function DeleteDailyDialog({ dailyId, peladaId, dailyDate, onClose }: DeleteDailyDialogProps) {
  const { phrase, form, isConfirmed, submit } = useDeleteDailyForm({
    dailyId,
    peladaId,
    onDeleted: onClose,
  })
  const submitting = form.formState.isSubmitting
  const rootError = form.formState.errors.root

  return (
    <ResponsiveDialog open onOpenChange={(open) => !open && !submitting && onClose()}>
      <ResponsiveDialogContent restoreFocus className="max-w-md">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle className="text-heading font-medium text-destructive">Excluir sessão</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Esta ação é irreversível. Todos os dados desta sessão serão permanentemente removidos,
            incluindo resultados, estatísticas e premiações.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <p className="text-body-sm text-muted-foreground">
            Sessão do dia:{" "}
            <span className="font-medium tabular-nums text-foreground">
              {parseLocalDate(dailyDate).toLocaleDateString("pt-BR")}
            </span>
          </p>

          <Controller
            name="confirmation"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid} className="gap-2.5">
                <FieldLabel htmlFor="delete-daily-confirmation" className="font-normal text-foreground">
                  Para confirmar, digite exatamente o texto abaixo:
                </FieldLabel>
                <div className="select-all rounded-inset bg-destructive-muted px-3.5 py-2.5 font-mono text-body-sm text-destructive-soft">
                  {phrase}
                </div>
                <Input
                  {...field}
                  id="delete-daily-confirmation"
                  placeholder="Digite a frase de confirmação"
                  autoComplete="off"
                  aria-invalid={fieldState.invalid}
                  onPaste={(e) => e.preventDefault()}
                />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />

          {rootError && (
            <Alert variant="destructive">
              <AlertDescription>{rootError.message}</AlertDescription>
            </Alert>
          )}

          <ResponsiveDialogFooter className="gap-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button type="submit" variant="destructive" disabled={!isConfirmed || submitting}>
              {submitting ? "Excluindo..." : "Excluir sessão"}
            </Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
