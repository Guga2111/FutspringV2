import { useState } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { ArrowDown01Icon, Calendar03Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { ControllerRenderProps, FieldError as FormError } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { latestFirstSeasonEnd, type UpdateFirstSeasonValues } from "@/schemas/pelada"
import { parseLocalDate } from "@/utils/dates"

interface FirstSeasonEndFieldProps extends Pick<
  ControllerRenderProps<UpdateFirstSeasonValues, "firstSeasonEndsOn">,
  "value" | "onChange" | "onBlur" | "ref"
> {
  id: string
  startsOn: string
  error?: FormError
  description?: string
}

export function FirstSeasonEndField({ id, startsOn, value, onChange, onBlur, ref, error, description }: FirstSeasonEndFieldProps) {
  const [open, setOpen] = useState(false)
  const start = parseLocalDate(startsOn)
  const last = parseLocalDate(latestFirstSeasonEnd(startsOn))
  const end = parseLocalDate(value)

  return (
    <Field data-invalid={Boolean(error)} className="gap-3">
      <FieldLabel htmlFor={id}>Fim da primeira temporada</FieldLabel>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            ref={ref}
            onBlur={onBlur}
            type="button"
            variant="secondary"
            size="lg"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : description ? `${id}-help` : undefined}
            className="w-full justify-start px-4"
          >
            <HugeiconsIcon icon={Calendar03Icon} className="size-4 text-brand" />
            {format(end, "dd MMM yyyy", { locale: ptBR })}
            <HugeiconsIcon icon={ArrowDown01Icon} className="ml-auto size-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="p-0" align="start" aria-label="Calendário da primeira temporada">
          <Calendar
            mode="single"
            required
            locale={ptBR}
            selected={end}
            defaultMonth={end < start || end > last ? last : end}
            startMonth={start}
            endMonth={last}
            disabled={[{ before: start }, { after: last }]}
            onSelect={(date) => {
              onChange(format(date, "yyyy-MM-dd"))
              setOpen(false)
            }}
            autoFocus
          />
        </PopoverContent>
      </Popover>
      {error && <FieldError id={`${id}-error`} errors={[error]} />}
      {description && <FieldDescription id={`${id}-help`}>{description}</FieldDescription>}
    </Field>
  )
}
