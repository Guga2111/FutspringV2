import { HugeiconsIcon } from "@hugeicons/react"
import { Cancel01Icon, PlusSignIcon } from "@hugeicons/core-free-icons"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { ResultsMatchCard } from "@/components/daily/live/ResultsMatchCard"
import { useResultsForm, type ResultsMode } from "@/components/daily/hooks/useResultsForm"
import { useIsMobile } from "@/hooks/useIsMobile"
import { cn } from "@/lib/utils"
import type { DailyDetail } from "@/types/daily"

interface ResultsDialogProps {
  daily: DailyDetail
  mode: ResultsMode
  onClose: () => void
  onSaved: (updated: DailyDetail) => void
}

const DESCRIPTION = "Marque os times, o placar e, se quiser, quem fez os gols e as assistências."

// ResponsiveDialog: a Dialog from md, a bottom sheet below; mounted when opened so every open starts from the saved data
export function ResultsDialog({ daily, mode, onClose, onSaved }: ResultsDialogProps) {
  const isMobile = useIsMobile()
  const { form, fieldArray, firstNumber, addMatch, submit } = useResultsForm(daily, mode, onSaved)
  const submitting = form.formState.isSubmitting
  const count = fieldArray.fields.length
  const close = () => !submitting && onClose()
  const title = mode === "edit" ? "Editar resultados" : "Lançar resultados"

  const body = (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className={cn("flex items-start gap-3", isMobile ? "pb-3 pl-4 pr-3 pt-4" : "px-6 pb-4 pt-6")}>
        <div className="flex flex-1 flex-col gap-1">
          <ResponsiveDialogTitle className="text-heading font-medium">{title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription className="text-body-sm text-muted-foreground">{DESCRIPTION}</ResponsiveDialogDescription>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Fechar"
          onClick={close}
          className="shrink-0 text-muted-foreground hover:bg-row-hover hover:text-foreground hover:no-underline [&_svg]:size-[18px]"
        >
          <HugeiconsIcon icon={Cancel01Icon} aria-hidden />
        </Button>
      </div>

      <div className={cn("flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto", isMobile ? "px-4 pb-4" : "px-6 pb-5")}>
        {fieldArray.fields.map((field, index) => (
          <ResultsMatchCard
            key={field.id}
            daily={daily}
            index={index}
            number={firstNumber + index}
            control={form.control}
            setValue={form.setValue}
            compact={isMobile}
            canRemove={count > 1}
            onRemove={() => fieldArray.remove(index)}
          />
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={addMatch}
          className="h-11 shrink-0 gap-2 rounded-inset border-dashed border-border bg-transparent text-muted-foreground hover:bg-row-hover hover:text-foreground"
        >
          <HugeiconsIcon icon={PlusSignIcon} className="size-4" strokeWidth={2.2} aria-hidden />
          Adicionar partida
        </Button>
        {form.formState.errors.root && (
          <Alert variant="destructive">
            <AlertDescription>{form.formState.errors.root.message}</AlertDescription>
          </Alert>
        )}
        {form.formState.errors.matches?.message && (
          <Alert variant="destructive">
            <AlertDescription>{form.formState.errors.matches.message}</AlertDescription>
          </Alert>
        )}
      </div>

      <div
        className={cn(
          "flex items-center justify-end gap-2 border-t border-border/60",
          isMobile ? "p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]" : "px-6 py-4",
        )}
      >
        {!isMobile && (
          <span className="mr-auto text-body-sm tabular-nums text-muted-foreground">
            {count} {count === 1 ? "partida" : "partidas"}
          </span>
        )}
        <Button type="button" variant="ghost" onClick={close} className={cn(isMobile && "flex-1")}>
          Cancelar
        </Button>
        <Button type="submit" variant="brand" disabled={submitting} className={cn("whitespace-nowrap", isMobile && "flex-1")}>
          {submitting ? "Salvando…" : "Salvar resultados"}
        </Button>
      </div>
    </form>
  )

  return (
    <ResponsiveDialog open onOpenChange={(open) => !open && close()}>
      <ResponsiveDialogContent
        restoreFocus
        bare
        className="flex max-h-[calc(100vh-32px)] w-[min(720px,calc(100%-24px))] max-w-none flex-col gap-0 overflow-hidden p-0 [&>button:last-child]:hidden"
      >
        {body}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
