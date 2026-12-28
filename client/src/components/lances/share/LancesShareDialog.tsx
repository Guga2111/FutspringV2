import { ArrowLeft02Icon, Copy01Icon, Download04Icon, Link01Icon, Share08Icon, WhatsappIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useEffect, useMemo, useRef, useState, type RefObject } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useAuth } from "@/hooks/useAuth"
import type { PeladaSeasonSummary } from "@/types/pelada"
import { cn } from "@/lib/utils"
import { lancesFormats, lancesShareLink, lancesShareText, type LancesFormat, type LancesShareCard } from "@/utils/lancesShare"
import { renderLancesCard } from "@/components/lances/share/renderLancesCard"

interface ShareProps {
  peladaId: number
  name: string
  summary: PeladaSeasonSummary
  cards: LancesShareCard[]
  initial: { card: string; format: LancesFormat }
  returnFocus: RefObject<HTMLButtonElement | null>
  onClose: () => void
}

export function LancesShareDialog(props: ShareProps) {
  const { user } = useAuth()
  if (!user || !props.summary.publishedAt) return null
  return <ShareDialog key={user.id} {...props} userId={user.id} />
}

function ShareDialog({ userId, cards, initial, returnFocus, onClose, ...edition }: ShareProps & { userId: number }) {
  const [selection, setSelection] = useState(initial.card)
  const [format, setFormat] = useState(initial.format)
  const close = useRef<HTMLButtonElement>(null)
  const card = cards.find(({ id }) => id === selection) ?? cards[0]

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent
        className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-5xl overflow-y-auto p-3 sm:p-6"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          close.current?.focus({ preventScroll: true })
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          returnFocus.current?.focus({ preventScroll: true })
        }}
      >
        <DialogDescription className="sr-only">Escolha o cartão e o formato para enviar ao grupo da pelada.</DialogDescription>
        <SharePreview {...edition} userId={userId} card={card} format={format}>
          <DialogClose asChild>
            <Button ref={close} variant="link" className="self-start px-0 text-foreground underline underline-offset-4">
              <HugeiconsIcon icon={ArrowLeft02Icon} aria-hidden />Voltar à retrospectiva
            </Button>
          </DialogClose>
          <DialogTitle className="font-display text-4xl font-extrabold uppercase md:text-5xl">
            Manda pra turma!
          </DialogTitle>
          <Select value={card.id} onValueChange={setSelection}>
            <SelectTrigger aria-label="Escolher cartão"><SelectValue /></SelectTrigger>
            <SelectContent className="max-w-[calc(100vw-2.5rem)]">
              <SelectGroup>
                {cards.map(({ id, label }) => <SelectItem key={id} value={id} className="[overflow-wrap:anywhere]">{label}</SelectItem>)}
              </SelectGroup>
            </SelectContent>
          </Select>
          <ToggleGroup type="single" role="radiogroup" aria-label="Formato do cartão"
            className="grid w-full grid-cols-2 rounded-inset bg-card-elevated p-1" size="sm"
            value={format} onValueChange={(value) => { if (value === "feed" || value === "story") setFormat(value) }}>
            <ToggleGroupItem value="feed" className="rounded-control data-[state=on]:bg-background">Feed · 4:5</ToggleGroupItem>
            <ToggleGroupItem value="story" className="rounded-control data-[state=on]:bg-background">Story · 9:16</ToggleGroupItem>
          </ToggleGroup>
        </SharePreview>
      </DialogContent>
    </Dialog>
  )
}

interface ImageRequest {
  userId: number
  name: string
  summary: PeladaSeasonSummary
  card: LancesShareCard
  format: LancesFormat
}
type ImageState = { request: ImageRequest } & ({ file: File; url: string } | { failed: true })

function SharePreview({ userId, peladaId, name, summary, card, format, children }: {
  userId: number; peladaId: number; name: string; summary: PeladaSeasonSummary; card: LancesShareCard
  format: LancesFormat; children: React.ReactNode
}) {
  const [result, setResult] = useState<ImageState>()
  const [feedback, setFeedback] = useState<{ request: ImageRequest; message: string; manual?: { label: string; value: string } }>()
  const [sharing, setSharing] = useState(false)
  const request = useMemo(() => ({ userId, name, summary, card, format }), [userId, name, summary, card, format])
  const activeResult = result?.request === request ? result : undefined
  const status = feedback?.request === request ? feedback : undefined
  const manual = status?.manual
  const image = activeResult && "file" in activeResult ? activeResult : undefined
  const failed = activeResult && "failed" in activeResult
  const link = lancesShareLink(window.location.origin, peladaId, summary.seasonId, card, format)
  const description = lancesShareText(name, summary, card)
  const message = `${description}\n\n${link}`
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(message)}`
  const native = image && typeof navigator.share === "function" && navigator.canShare?.({ files: [image.file] })

  useEffect(() => {
    const controller = new AbortController()
    let url: string | undefined
    void renderLancesCard(request, controller.signal).then((file) => {
      if (controller.signal.aborted) return
      url = URL.createObjectURL(file)
      setResult({ request, file, url })
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ request, failed: true })
    })
    return () => {
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [request])

  async function send() {
    if (!image || !native || sharing) return
    setSharing(true)
    setFeedback(undefined)
    try {
      await navigator.share({ files: [image.file] })
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setFeedback({ request, message: "O compartilhamento falhou. Baixe a imagem para enviar ao grupo." })
      }
    } finally {
      setSharing(false)
    }
  }

  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setFeedback({ request, message: `${label} copiado.` })
    } catch {
      setFeedback({ request, message: "Selecione e copie o conteúdo manualmente.", manual: { label, value } })
    }
  }

  return (
    <section className="grid min-w-0 items-center gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-8">
      <div className={cn("mx-auto grid w-full place-items-center overflow-hidden rounded-inset border bg-background",
        format === "story"
          ? "aspect-[9/16] max-w-48 md:w-[min(100%,calc((100dvh-6rem)*9/16))] md:max-w-sm"
          : "aspect-[4/5] max-w-60 md:w-[min(100%,calc((100dvh-6rem)*4/5))] md:max-w-lg")}>
        {image ? (
          <img src={image.url} alt={description} className="size-full" width={1080} height={lancesFormats[format]} />
        ) : failed ? (
          <p className="px-4 text-center text-sm text-muted-foreground">Prévia da imagem indisponível.</p>
        ) : (
          <Skeleton className="size-full rounded-none" aria-label="Preparando prévia do cartão" />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-2 sm:gap-3">
        {children}
        {native && (
          <Button variant="brand" disabled={sharing} onClick={send}>
            <HugeiconsIcon icon={Share08Icon} aria-hidden />Compartilhar imagem
          </Button>
        )}
        {image ? (
          <Button variant={native ? "secondary" : "brand"} asChild>
            <a href={image.url} download={image.file.name}><HugeiconsIcon icon={Download04Icon} aria-hidden />Baixar imagem</a>
          </Button>
        ) : (
          <Button variant="brand" disabled>
            <HugeiconsIcon icon={Download04Icon} aria-hidden />{failed ? "Imagem indisponível" : "Preparando imagem…"}
          </Button>
        )}
        {whatsapp.length <= 2000 ? (
          <Button variant="secondary" asChild>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer">
              <HugeiconsIcon icon={WhatsappIcon} aria-hidden />Enviar texto pelo WhatsApp
            </a>
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">A mensagem é longa. Use Copiar texto para enviar pelo WhatsApp.</p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => { void copy("Texto", message) }}>
            <HugeiconsIcon icon={Copy01Icon} aria-hidden />Copiar texto
          </Button>
          <Button variant="secondary" onClick={() => { void copy("Link", link) }}>
            <HugeiconsIcon icon={Link01Icon} aria-hidden />Copiar link
          </Button>
        </div>
        {manual && (
          <Textarea aria-label={manual.label} readOnly rows={3} value={manual.value} onFocus={(event) => event.currentTarget.select()} />
        )}
        {failed && <p role="alert" className="text-xs text-muted-foreground">Não foi possível gerar o PNG. Use as opções de texto.</p>}
        <p role="status" className="text-xs text-muted-foreground">{status?.message || "O link abre para membros da pelada."}</p>
      </div>
    </section>
  )
}
