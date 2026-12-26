import { useId } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"
import { LancesHighlightPortrait } from "@/components/lances/LancesHighlight"
import { GalleryPhotoChoice, type EditableWinner, type GalleryPhoto } from "@/components/lances/HighlightPhotoChoice"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup } from "@/components/ui/field"
import { Skeleton } from "@/components/ui/skeleton"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup } from "@/components/ui/toggle-group"
import { useImageUrl } from "@/hooks/useImageUrl"
import { defaultLancesCrop, lancesHighlightPhotoSchema, type LancesHighlightPhotoValues } from "@/schemas/pelada"
import type { AwardType } from "@/types/pelada"

const cropFields = [
  { name: "zoom", label: "Zoom", min: 100, max: 300 },
  { name: "x", label: "Posição horizontal", min: 0, max: 100 },
  { name: "y", label: "Posição vertical", min: 0, max: 100 },
] as const

export function LancesHighlightGallery({
  winner, awardType, gallery, loading, failed, disabled, retry, onSave,
}: {
  winner: EditableWinner
  awardType: AwardType
  gallery: GalleryPhoto[]
  loading: boolean
  failed: boolean
  disabled: boolean
  retry: () => Promise<void>
  onSave: (values: LancesHighlightPhotoValues) => Promise<void>
}) {
  const id = useId()
  const stored = gallery.find((daily) => daily.championImage === winner.photo?.image)
  const form = useForm<LancesHighlightPhotoValues>({
    resolver: zodResolver(lancesHighlightPhotoSchema),
    defaultValues: {
      ...defaultLancesCrop, ...winner.photo, awardType, userId: winner.userId,
      image: stored?.championImage ?? null, dailyId: stored?.id ?? null,
    },
  })
  const { isSubmitting, errors, isDirty } = form.formState
  const [image, x, y, zoom] = useWatch({ control: form.control, name: ["image", "x", "y", "zoom"] })
  const { url, failed: imageFailed, ref } = useImageUrl(image)
  const selected = gallery.find((daily) => daily.championImage === image)
  const photo = selected ? { image: selected.championImage, x, y, zoom } : null
  const missing = image !== null && (!selected || imageFailed)
  const busy = disabled || isSubmitting

  const resetCrop = () => {
    cropFields.forEach(({ name }) => form.setValue(name, defaultLancesCrop[name], { shouldDirty: true }))
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={form.handleSubmit(onSave)}>
      <h3 className="break-words text-title font-semibold">Mais fotos e recorte · {winner.username}</h3>
      {loading && <Skeleton className="h-24 w-full" />}
      {failed && (
        <Alert variant="destructive">
          <AlertDescription>Não foi possível carregar a galeria.</AlertDescription>
          <Button type="button" size="sm" variant="outline" onClick={retry}>Tentar de novo</Button>
        </Alert>
      )}
      {!loading && !failed && gallery.length === 0 && (
        <p className="text-sm text-muted-foreground">Nenhuma foto na galeria da pelada.</p>
      )}
      {missing && <Alert><AlertDescription>Esta foto ficou indisponível. Escolha outra ou volte à seleção automática.</AlertDescription></Alert>}
      <FieldGroup className="gap-4">
        {photo && (
          <div ref={ref} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-4">
            <LancesHighlightPortrait winner={{ ...winner, photo, photoUnavailable: false }} className="w-full text-title" />
            <FieldGroup className="gap-2">
              {cropFields.map(({ name, label, min, max }) => (
                <Controller key={name} name={name} control={form.control} render={({ field }) => (
                  <Field className="gap-1">
                    <span id={`${id}-${name}`} className="text-sm">{label}</span>
                    <Slider
                      min={min} max={max} value={[field.value]} onValueChange={([value]) => field.onChange(value)}
                      disabled={busy || missing} className="py-2"
                      thumbProps={{ "aria-labelledby": `${id}-${name}`, "aria-valuetext": `${field.value}%` }}
                    />
                  </Field>
                )} />
              ))}
              <Button type="button" size="sm" variant="outline" disabled={busy || missing} onClick={resetCrop}>Redefinir</Button>
            </FieldGroup>
          </div>
        )}
        {!!gallery.length && (
          <Field data-invalid={!!errors.image}>
            <ToggleGroup
              type="single" aria-label="Galeria de fotos das sessões" value={image ?? ""}
              className="grid max-h-60 grid-cols-3 gap-3 overflow-y-auto p-1" disabled={busy}
              onValueChange={(value) => {
                const next = gallery.find((daily) => daily.championImage === value)
                if (!next) return
                form.setValue("image", next.championImage, { shouldDirty: true })
                form.setValue("dailyId", next.id, { shouldDirty: true })
                resetCrop()
              }}
            >
              {gallery.map((daily) => <GalleryPhotoChoice key={daily.id} daily={daily} showDate />)}
            </ToggleGroup>
            <FieldError errors={[errors.image]} />
          </Field>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="brand" disabled={busy || !isDirty || !url || missing}>
            {busy ? "Salvando…" : "Salvar foto"}
          </Button>
          <Button type="button" variant="outline" disabled={busy} onClick={() => {
            form.setValue("image", null)
            form.setValue("dailyId", null)
            resetCrop()
            void form.handleSubmit(onSave)()
          }}>
            Usar seleção automática
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
