import { useRef, useState } from "react"
import { ImageAdd01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Controller } from "react-hook-form"
import { LancesCoverFrame } from "@/components/lances/LancesCover"
import { editionYears } from "@/components/lances/editionLabels"
import { useLancesAppearance } from "@/components/lances/hooks/useLancesAppearance"
import { usePeladaWorkspace } from "@/components/pelada/hooks/usePeladaWorkspace"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { useImageUrl } from "@/hooks/useImageUrl"
import { defaultLancesCrop } from "@/schemas/pelada"
import { format } from "date-fns"
import { parseLocalDate } from "@/utils/dates"
import type { LancesEdition } from "@/types/pelada"

interface AppearanceDialogProps {
  edition: LancesEdition
  onSaved: (edition: LancesEdition) => void
}

export function LancesAppearanceDialog({ edition, onSaved }: AppearanceDialogProps) {
  const { writable } = usePeladaWorkspace()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!saving) setOpen(next) }}>
      <DialogTrigger asChild>
        <Button
          variant="secondary"
          size="icon-sm"
          className="absolute bottom-1 right-1"
          disabled={!writable}
          aria-label={`Personalizar edição de ${editionYears(edition)}`}
        >
          <HugeiconsIcon icon={ImageAdd01Icon} aria-hidden />
        </Button>
      </DialogTrigger>
      {open && (
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-1rem)] max-w-lg overflow-y-auto p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>Personalizar edição</DialogTitle>
            <DialogDescription>Escolha o título e a capa de {editionYears(edition)}.</DialogDescription>
          </DialogHeader>
          <AppearanceForm
            edition={edition}
            onSaved={(updated) => {
              onSaved(updated)
              setOpen(false)
            }}
            onCancel={() => setOpen(false)}
            onSaving={setSaving}
          />
        </DialogContent>
      )}
    </Dialog>
  )
}

const cropFields = [
  { name: "zoom", label: "Zoom", min: 100, max: 300 },
  { name: "x", label: "Posição horizontal", min: 0, max: 100 },
  { name: "y", label: "Posição vertical", min: 0, max: 100 },
] as const

function AppearanceForm({
  edition,
  onSaved,
  onCancel,
  onSaving,
}: AppearanceDialogProps & { onCancel: () => void; onSaving: (saving: boolean) => void }) {
  const { pelada, dailies, dailiesLoading } = usePeladaWorkspace()
  const { form, values, selectCover, selectFile, localImage, save } = useLancesAppearance(pelada.id, edition, onSaved)
  const { isSubmitting, errors } = form.formState
  const fileInput = useRef<HTMLInputElement>(null)
  const gallery = dailies.filter((daily) => daily.status === "FINISHED" && daily.championImage)
  const galleryImage = gallery.find((daily) => daily.id === values.dailyId)?.championImage
  const storedImage = values.source === "GALLERY" ? galleryImage : values.source === "KEEP" ? edition.cover?.image : null
  const { url, ref } = useImageUrl(storedImage)
  const imageUrl = values.source === "UPLOAD" ? localImage : url
  const crop = {
    x: values.x ?? defaultLancesCrop.x,
    y: values.y ?? defaultLancesCrop.y,
    zoom: values.zoom ?? defaultLancesCrop.zoom,
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={async (event) => {
      onSaving(true)
      try {
        await save(event)
      } finally {
        onSaving(false)
      }
    }}>
      <FieldGroup className="gap-4">
        <Field data-invalid={!!errors.title}>
          <FieldLabel htmlFor="edition-title">Título</FieldLabel>
          <Input
            id="edition-title"
            maxLength={32}
            placeholder={`Temporada ${editionYears(edition)}`}
            disabled={isSubmitting}
            aria-invalid={!!errors.title}
            aria-describedby="edition-title-help"
            {...form.register("title")}
          />
          <FieldDescription id="edition-title-help">{values.title?.length ?? 0}/32 · Em branco, vale o ano da temporada.</FieldDescription>
          <FieldError errors={[errors.title]} />
        </Field>
        <Field>
          <FieldLabel htmlFor="edition-gallery">Foto da galeria</FieldLabel>
          <Select
            value={values.dailyId?.toString() ?? ""}
            onValueChange={(value) => selectCover("GALLERY", Number(value))}
            disabled={isSubmitting || gallery.length === 0}
          >
            <SelectTrigger id="edition-gallery">
              <SelectValue placeholder={dailiesLoading ? "Carregando galeria…" : gallery.length ? "Escolher foto de uma sessão" : "Nenhuma foto na galeria"} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {gallery.map((daily) => (
                  <SelectItem key={daily.id} value={String(daily.id)}>{format(parseLocalDate(daily.dailyDate), "dd/MM/yyyy")}</SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field data-invalid={!!errors.root?.file}>
          <Button
            type="button"
            variant="outline"
            className="self-start"
            disabled={isSubmitting}
            aria-describedby="edition-cover-help"
            onClick={() => fileInput.current?.click()}
          >
            Enviar foto
          </Button>
          <Input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={isSubmitting}
            aria-label="Arquivo da capa"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) selectFile(file)
              event.target.value = ""
            }}
          />
          <FieldDescription id="edition-cover-help">JPG, PNG ou WebP de até 5 MB.</FieldDescription>
          <FieldError errors={[errors.root?.file]} />
        </Field>
        <FieldGroup className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-4">
          <Field>
            <span className="text-body-sm font-medium">Prévia da capa</span>
            <LancesCoverFrame imageRef={ref} imageUrl={imageUrl} crop={crop} />
            {(storedImage || localImage) && (
              <Button type="button" variant="outline" size="sm" disabled={isSubmitting} onClick={() => selectCover("REMOVE")}>
                Remover capa
              </Button>
            )}
          </Field>
          {imageUrl && (
            <FieldGroup className="gap-4">
              {cropFields.map(({ name, label, min, max }) => (
                <Controller key={name} name={name} control={form.control} render={({ field }) => (
                  <Field className="gap-2">
                    <span className="text-body-sm" id={`edition-${name}-label`}>{label}</span>
                    <Slider
                      min={min}
                      max={max}
                      value={[field.value]}
                      onValueChange={([value]) => field.onChange(value)}
                      disabled={isSubmitting}
                      className="py-2"
                      thumbProps={{ "aria-labelledby": `edition-${name}-label`, "aria-valuetext": `${field.value}%` }}
                    />
                  </Field>
                )} />
              ))}
            </FieldGroup>
          )}
        </FieldGroup>
        <FieldError errors={[errors.root]} />
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="outline" disabled={isSubmitting} onClick={onCancel}>Cancelar</Button>
        <Button type="submit" variant="brand" disabled={isSubmitting || !!errors.root?.file}>{isSubmitting ? "Salvando…" : "Salvar edição"}</Button>
      </DialogFooter>
    </form>
  )
}
