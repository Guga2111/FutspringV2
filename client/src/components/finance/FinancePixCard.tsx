import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { CheckmarkCircle02Icon, Copy01Icon, QrCodeIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"
import { useFinanceImageUrl } from "@/components/finance/hooks/useFinanceImageUrl"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { formatFinanceMoney } from "@/utils/finance"

interface FinancePixCardProps {
  peladaId: number
  pixKey: string | null
  pixRecipient: string | null
  qrId: number | null
  // what the viewer still has to pay; omitted for managers
  amount?: string | null
  // "inset" when nested inside another Card or a Sheet
  variant?: "default" | "inset"
  className?: string
}

// How to pay a collection: the QR Code on screen (tap to enlarge), the Pix key with a copy button and the recipient.
// Renders nothing when the collection has neither a key nor a QR Code.
export function FinancePixCard({ peladaId, pixKey, pixRecipient, qrId, amount, variant = "default", className }: FinancePixCardProps) {
  const [zoom, setZoom] = useState(false)
  const [copied, setCopied] = useState(false)
  const qr = useFinanceImageUrl(peladaId, qrId)
  if (!pixKey && qrId === null) return null

  async function copyKey() {
    if (!pixKey) return
    try {
      await navigator.clipboard.writeText(pixKey)
      setCopied(true)
      toast.success("Chave Pix copiada")
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("Não foi possível copiar. Selecione a chave e copie manualmente.")
    }
  }

  return (
    <Card
      variant={variant}
      tone="neutral"
      className={cn(
        "flex flex-col gap-5 sm:flex-row sm:items-center",
        variant === "inset" ? "p-4 md:p-5" : "p-5 md:p-6",
        className,
      )}
    >
      <section aria-label="Pagamento por Pix" className="flex min-w-0 flex-1 flex-col gap-5 sm:flex-row sm:items-center">
        {qrId !== null && (
          <div className="flex shrink-0 flex-col items-center gap-2">
            {/* QR Codes need a light quiet zone to scan, so the frame uses paper */}
            <Button
              type="button"
              variant="ghost"
              className="h-auto rounded-inset bg-paper p-2.5 hover:bg-paper hover:no-underline"
              onClick={() => setZoom(true)}
              disabled={!qr.url}
              aria-label="Ampliar QR Code"
            >
              {qr.url ? (
                <img src={qr.url} alt="QR Code Pix" width={144} height={144} className="size-36 object-contain" />
              ) : qr.error ? (
                <span className="flex size-36 items-center justify-center whitespace-normal p-2 text-center text-caption text-destructive">{qr.error}</span>
              ) : (
                <Skeleton className="size-36 rounded-lg" />
              )}
            </Button>
            {qr.url && <span className="text-caption text-muted-foreground">Toque para ampliar</span>}
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <p className="flex items-center gap-1.5 text-label text-success">
            <HugeiconsIcon icon={QrCodeIcon} className="size-4" aria-hidden />
            Pague com Pix
          </p>
          {amount && (
            <div>
              <p className="font-display text-display font-bold tabular-nums">{formatFinanceMoney(amount)}</p>
              <p className="text-caption text-muted-foreground">falta pagar</p>
            </div>
          )}
          {pixKey && (
            <div className="flex flex-col gap-1.5">
              <span className="text-label text-muted-foreground">Chave Pix</span>
              <div
                className={cn(
                  "flex items-center gap-2 rounded-control py-1.5 pl-3 pr-1.5",
                  variant === "inset" ? "bg-card" : "bg-card-elevated",
                )}
              >
                <span className={cn("min-w-0 flex-1 select-all break-all font-medium", variant === "inset" ? "text-body-sm" : "text-body")}>{pixKey}</span>
                <Button type="button" size="sm" variant="brand" className="shrink-0" onClick={copyKey}>
                  <HugeiconsIcon icon={copied ? CheckmarkCircle02Icon : Copy01Icon} className="size-4" aria-hidden />
                  {copied ? "Copiada" : "Copiar"}
                </Button>
              </div>
            </div>
          )}
          {pixRecipient && (
            <p className="text-body-sm text-muted-foreground">
              Recebedor: <span className="font-medium text-foreground">{pixRecipient}</span>
            </p>
          )}
        </div>
        <ResponsiveDialog open={zoom} onOpenChange={setZoom}>
          <ResponsiveDialogContent className="max-w-sm" restoreFocus>
            <ResponsiveDialogHeader>
              <ResponsiveDialogTitle>QR Code Pix</ResponsiveDialogTitle>
              <ResponsiveDialogDescription>Abra o app do seu banco e escaneie o código.</ResponsiveDialogDescription>
            </ResponsiveDialogHeader>
            {qr.url && (
              <div className="rounded-inset bg-paper p-4">
                <img src={qr.url} alt="QR Code Pix ampliado" className="h-auto w-full object-contain" />
              </div>
            )}
          </ResponsiveDialogContent>
        </ResponsiveDialog>
      </section>
    </Card>
  )
}
