import { useId, useState } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  ResponsiveDialog, ResponsiveDialogContent, ResponsiveDialogDescription,
  ResponsiveDialogHeader, ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { getErrorStatus } from "@/lib/errors"
import { applyServerErrors } from "@/lib/form-errors"
import { cn } from "@/lib/utils"
import { makeSeasonRenewalSchema, type UpdateSeasonRenewalValues } from "@/schemas/pelada"
import type { PeladaSeasonRenewal } from "@/types/pelada"
import { parseLocalDate } from "@/utils/dates"

type Endpoint = "startsOn" | "endsOn"
const endpoints = { startsOn: "Início", endsOn: "Fim" } as const

interface SeasonRenewalDialogProps {
  renewal: PeladaSeasonRenewal
  pending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (values: UpdateSeasonRenewalValues) => Promise<void>
  onConflict: (error: unknown) => Promise<void>
}

export function SeasonRenewalDialog({ renewal, pending, onOpenChange, onSave, onConflict }: SeasonRenewalDialogProps) {
  const id = useId()
  const [active, setActive] = useState<Endpoint>("startsOn")
  const [month, setMonth] = useState(() => parseLocalDate(renewal.startsOn))
  const form = useForm<UpdateSeasonRenewalValues>({
    resolver: zodResolver(makeSeasonRenewalSchema(renewal.earliestStart)),
    defaultValues: {
      seasonId: renewal.seasonId,
      revision: renewal.revision,
      startsOn: renewal.startsOn,
      endsOn: renewal.endsOn,
    },
  })
  const [startsOn, endsOn] = useWatch({ control: form.control, name: ["startsOn", "endsOn"] })
  const busy = pending || form.formState.isSubmitting
  const submit = form.handleSubmit(async (values) => {
    try {
      await onSave(values)
      onOpenChange(false)
    } catch (error) {
      if (getErrorStatus(error) === 409) {
        await onConflict(error)
      } else {
        applyServerErrors(form, error, "Não foi possível salvar o período.")
      }
    }
  })

  function selectDay(day: Date) {
    const value = format(day, "yyyy-MM-dd")
    form.setValue(active, value, { shouldValidate: true })
    if (active === "startsOn" && value > endsOn) {
      form.setValue("endsOn", value, { shouldValidate: true })
    }
  }

  function useSuggestion() {
    form.setValue("startsOn", renewal.suggestedStart, { shouldValidate: true })
    form.setValue("endsOn", renewal.suggestedEnd, { shouldValidate: true })
    setActive("startsOn")
    setMonth(parseLocalDate(renewal.suggestedStart))
  }

  return (
    <ResponsiveDialog open onOpenChange={(open) => { if (!busy) onOpenChange(open) }}>
      <ResponsiveDialogContent className="max-w-sm gap-4" restoreFocus>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Próxima temporada</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>Selecione o início e o fim da próxima temporada.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form className="grid gap-3" onSubmit={submit} noValidate>
          <FieldGroup className="grid grid-cols-2 items-start gap-2">
            {(Object.keys(endpoints) as Endpoint[]).map((name) => (
              <Controller key={name} name={name} control={form.control} render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="gap-1">
                  <Button
                    id={`${id}-${name}`}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    type="button"
                    variant="secondary"
                    disabled={busy}
                    aria-pressed={active === name}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={fieldState.invalid ? `${id}-${name}-error` : undefined}
                    onClick={() => {
                      setActive(name)
                      setMonth(parseLocalDate(field.value))
                    }}
                    className={cn("h-auto flex-col items-start gap-0.5 px-4 py-2.5", active === name && "ring-2 ring-brand ring-offset-2 ring-offset-background")}
                  >
                    <FieldLabel asChild className="text-xs text-muted-foreground"><span>{endpoints[name]}</span></FieldLabel>
                    <span>{format(parseLocalDate(field.value), "dd MMM yyyy", { locale: ptBR })}</span>
                  </Button>
                  {fieldState.error && <FieldError id={`${id}-${name}-error`} errors={[fieldState.error]} />}
                </Field>
              )} />
            ))}
          </FieldGroup>
          <Calendar
            labels={{
              labelGrid: () => `Calendário · ${endpoints[active]}`,
              labelNav: () => "Navegação do calendário",
              labelPrevious: () => "Mês anterior",
              labelNext: () => "Próximo mês",
              labelDayButton: (day, modifiers) => {
                const date = format(day, "PPPP", { locale: ptBR })
                return `${modifiers.today ? "Hoje, " : ""}${date}${modifiers.selected ? ", selecionado" : ""}`
              },
            }}
            className="relative mx-auto w-fit max-w-full px-0"
            classNames={{
              nav: "absolute inset-x-0 top-3 z-10 flex items-center justify-between",
              month: "flex flex-col gap-2",
              weekday: "w-10 text-center text-xs font-medium text-muted-foreground",
              week: "mt-1 flex w-full",
              day: "relative p-0 text-center text-sm focus-within:z-10",
              day_button: "size-10 rounded-md text-sm hover:bg-foreground/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand",
              selected: "",
              range_start: "rounded-md bg-brand text-brand-foreground",
              range_end: "rounded-md bg-brand text-brand-foreground",
              range_middle: "bg-brand/10 text-brand",
              today: "font-semibold",
            }}
            mode="range"
            locale={ptBR}
            fixedWeeks
            month={month}
            onMonthChange={setMonth}
            startMonth={parseLocalDate(renewal.earliestStart)}
            endMonth={new Date(9999, 11)}
            disabled={busy || { before: parseLocalDate(active === "startsOn" ? renewal.earliestStart : startsOn) }}
            selected={{ from: parseLocalDate(startsOn), to: parseLocalDate(endsOn) }}
            onSelect={(_, day) => selectDay(day)}
          />
          <FieldError errors={[form.formState.errors.root]} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            {renewal.suggestedStart >= renewal.earliestStart && (
              <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={useSuggestion}>Usar sugestão</Button>
            )}
            <Button type="submit" variant="brand" className="ml-auto" disabled={busy}>
              <HugeiconsIcon icon={Tick02Icon} data-icon="inline-start" aria-hidden />
              {busy ? "Confirmando…" : "Confirmar datas"}
            </Button>
          </div>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
