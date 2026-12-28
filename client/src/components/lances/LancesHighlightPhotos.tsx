import { useState } from "react"
import { Image01Icon, PlayIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { LancesHighlightCard, LancesHighlightPortrait } from "@/components/lances/LancesHighlight"
import { GalleryPhotoChoice, type EditableWinner, type GalleryPhoto } from "@/components/lances/HighlightPhotoChoice"
import { LancesHighlightGallery } from "@/components/lances/LancesHighlightGallery"
import { editionLabel } from "@/components/lances/editionLabels"
import { useLancesHighlightPhoto } from "@/components/lances/hooks/useLancesHighlightPhoto"
import { usePeladaWorkspace } from "@/components/pelada/hooks/usePeladaWorkspace"
import { SUBSCRIPTION_NOTICE_ID } from "@/components/pelada/SubscriptionNotice"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useImageUrl } from "@/hooks/useImageUrl"
import { defaultLancesCrop, type LancesHighlightPhotoValues } from "@/schemas/pelada"
import { awardTypeLabel, type PeladaSeasonSummary } from "@/types/pelada"

export function LancesHighlightPhotos({
  summary, award, onSaved, open, onOpenChange,
}: {
  summary: PeladaSeasonSummary
  award: PeladaSeasonSummary["awards"][number]
  onSaved: () => Promise<void>
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { writable } = usePeladaWorkspace()
  const [saving, setSaving] = useState(false)
  const winners = award.winners.filter((winner): winner is EditableWinner => winner.userId !== null)
  if (!winners.length) return null
  const label = awardTypeLabel[award.type]

  return (
    <Sheet open={open} onOpenChange={(next) => {
      if (!saving) onOpenChange(next)
    }}>
      <SheetTrigger asChild>
        <Button
          variant="outline" size="sm"
          disabled={!writable} aria-describedby={writable ? undefined : SUBSCRIPTION_NOTICE_ID}
          aria-label={`Editar fotos de ${label}`}
        >
          <HugeiconsIcon icon={Image01Icon} aria-hidden />
          Editar fotos
        </Button>
      </SheetTrigger>
      {open && (
        <SheetContent className="flex h-dvh w-full flex-col gap-0 p-0 sm:max-w-md">
          <SheetHeader className="gap-2 border-b p-5 pr-12 text-left">
            <SheetTitle>Fotos dos destaques</SheetTitle>
            <SheetDescription>{editionLabel(summary)} · {label}</SheetDescription>
          </SheetHeader>
          <HighlightEditor
            summary={summary} awardType={award.type} winners={winners} onSaved={onSaved} onSaving={setSaving}
          />
        </SheetContent>
      )}
    </Sheet>
  )
}

function HighlightEditor({
  summary, awardType, winners, onSaved, onSaving,
}: {
  summary: PeladaSeasonSummary
  awardType: PeladaSeasonSummary["awards"][number]["type"]
  winners: EditableWinner[]
  onSaved: () => Promise<void>
  onSaving: (saving: boolean) => void
}) {
  const { pelada, dailies, dailiesLoading, dailiesFailed, refetchDailies, writable } = usePeladaWorkspace()
  const [active, setActive] = useState(winners[0].userId)
  const [view, setView] = useState<"quick" | "preview" | number>("quick")
  const galleryWinner = typeof view === "number" ? winners.find((winner) => winner.userId === view) : undefined
  const current = winners.find((winner) => winner.userId === active) ?? winners[0]
  const gallery = dailies.filter((daily): daily is GalleryPhoto => daily.status === "FINISHED" && !!daily.championImage)
  const suggestions = gallery.slice(0, 4)
  const mutation = useLancesHighlightPhoto(pelada.id, summary.seasonId, onSaved, refetchDailies)
  const disabled = mutation.saving || !writable

  const save = async (values: LancesHighlightPhotoValues) => {
    if (disabled) return false
    onSaving(true)
    try {
      const saved = await mutation.save(values)
      if (saved) setActive(values.userId)
      return saved
    } finally {
      onSaving(false)
    }
  }

  const changeView = (next: typeof view) => {
    mutation.clearError()
    setView(next)
  }

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
        {mutation.error && <Alert variant="destructive"><AlertDescription>{mutation.error}</AlertDescription></Alert>}
        {view === "preview" ? (
          <LancesHighlightCard awardType={awardType} winner={current} />
        ) : galleryWinner ? (
          <LancesHighlightGallery
            key={galleryWinner.userId}
            winner={galleryWinner} awardType={awardType} gallery={gallery} loading={dailiesLoading}
            failed={dailiesFailed} retry={refetchDailies} disabled={disabled}
            onSave={async (values) => { if (await save(values)) changeView("quick") }}
          />
        ) : (
          winners.map((winner) => (
            <QuickPhotos
              key={winner.userId} winner={winner} label={awardTypeLabel[awardType]} suggestions={suggestions}
              disabled={disabled}
              onSelect={(daily) => save({
                ...defaultLancesCrop, awardType, userId: winner.userId,
                dailyId: daily?.id ?? null, image: daily?.championImage ?? null,
              })}
              onMore={() => changeView(winner.userId)}
            />
          ))
        )}
      </div>
      <SheetFooter className="flex flex-row items-center justify-between gap-2 border-t p-4 sm:justify-between">
        {view === "quick" ? (
          <Button variant="secondary" disabled={mutation.saving} onClick={() => changeView("preview")}>
            <HugeiconsIcon icon={PlayIcon} aria-hidden />
            Prévia
          </Button>
        ) : (
          <Button variant="secondary" disabled={mutation.saving} onClick={() => changeView("quick")}>Voltar às fotos</Button>
        )}
        {summary.publishedAt ? <Badge tone="success">Publicado</Badge> : <Badge variant="secondary">Rascunho</Badge>}
      </SheetFooter>
    </>
  )
}

function QuickPhotos({
  winner, label, suggestions, disabled, onSelect, onMore,
}: {
  winner: EditableWinner
  label: string
  suggestions: GalleryPhoto[]
  disabled: boolean
  onSelect: (photo: GalleryPhoto | undefined) => Promise<boolean>
  onMore: () => void
}) {
  const selected = winner.photo?.image
  const { failed: photoFailed, ref: photoRef } = useImageUrl(selected)
  const { url: profileUrl, ref: profileRef } = useImageUrl(winner.profileImage)
  const unavailable = winner.photoUnavailable || photoFailed
  const status = unavailable ? "Foto indisponível · seleção automática"
    : selected ? "Foto da galeria"
      : profileUrl ? "Automático · foto do perfil" : "Automático · iniciais"
  return (
    <section className="flex flex-col items-start gap-2">
      <div ref={photoRef}>
        <h3 className="break-words text-sm font-medium">{label} · {winner.username}</h3>
        <p ref={profileRef} className="text-sm text-muted-foreground" aria-live="polite">{status}</p>
      </div>
      <ToggleGroup
        type="single" aria-label={`Sugestões para ${winner.username}`} disabled={disabled}
        value={unavailable ? "unavailable" : selected ?? "auto"} className="flex-wrap justify-start gap-2"
        onValueChange={(value) => {
          if (value) void onSelect(suggestions.find((daily) => daily.championImage === value))
        }}
      >
        <ToggleGroupItem
          value="auto" aria-label="Seleção automática"
          className="relative size-14 overflow-hidden rounded-inset p-0 data-[state=on]:ring-2 data-[state=on]:ring-brand"
        >
          <LancesHighlightPortrait winner={{ ...winner, photo: null, photoUnavailable: false }} className="w-full" />
          <span className="absolute inset-x-0 bottom-0 bg-overlay/90 text-xs text-foreground">Auto</span>
        </ToggleGroupItem>
        {suggestions.map((daily) => <GalleryPhotoChoice key={daily.id} daily={daily} />)}
      </ToggleGroup>
      <Button variant="ghost" size="sm" className="-ml-2.5" disabled={disabled} onClick={onMore}>
        <HugeiconsIcon icon={Image01Icon} aria-hidden />
        Mais fotos e recorte
      </Button>
    </section>
  )
}
