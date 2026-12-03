import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { Notification01Icon, NotificationBlock01Icon, NotificationOff01Icon, SmartPhone01Icon } from "@hugeicons/core-free-icons"
import type { IconSvgElement } from "@hugeicons/react"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { PushSubscriptionState } from "@/hooks/usePushSubscription"
import type { PushStatus } from "@/types/push"

type PlainStatus = Exclude<PushStatus, "denied">

const STATUS_VIEW: Record<PlainStatus, { icon: IconSvgElement; text: string }> = {
  active: { icon: Notification01Icon, text: "Notificações ativas neste aparelho" },
  inactive: { icon: Notification01Icon, text: "Receba avisos de sessão, vaga e times no celular" },
  needsInstall: { icon: SmartPhone01Icon, text: "No iPhone, as notificações só chegam no app instalado" },
  unconfigured: { icon: NotificationOff01Icon, text: "Este navegador não recebe notificações" },
  unsupported: { icon: NotificationOff01Icon, text: "Este navegador não recebe notificações" },
}

// "Neste aparelho": Web Push on this device (usePushSubscription), above the per-category switches
export function DevicePushBlock({ push }: { push: PushSubscriptionState }) {
  const { status, pending, enable, disable } = push

  if (status === null) return <Skeleton className="h-[52px] w-full rounded-inset" />

  if (status === "denied") {
    return (
      <Item role="alert" className="items-start rounded-inset bg-card-elevated">
        <ItemMedia variant="icon">
          <HugeiconsIcon icon={NotificationBlock01Icon} className="text-warning" aria-hidden />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>As notificações estão bloqueadas</ItemTitle>
          <ItemDescription>No iPhone: Ajustes → Notificações → Futspring → Permitir Notificações.</ItemDescription>
          <ItemDescription>No Android: toque no cadeado (ou ⓘ) ao lado do endereço → Permissões → Notificações.</ItemDescription>
        </ItemContent>
      </Item>
    )
  }

  const { icon, text } = STATUS_VIEW[status]
  return (
    <Item role="group" aria-label="Notificações neste aparelho" className="flex-wrap items-center rounded-inset bg-card-elevated">
      <ItemMedia variant="icon">
        <HugeiconsIcon icon={icon} aria-hidden className={status === "active" ? "text-success" : "text-muted-foreground"} />
      </ItemMedia>
      <ItemContent className="min-w-[10rem]">
        <ItemTitle>{text}</ItemTitle>
      </ItemContent>
      {status === "active" && (
        <Button variant="outline" size="sm" className="ml-auto" disabled={pending} onClick={() => void disable()}>
          Desativar neste aparelho
        </Button>
      )}
      {status === "inactive" && (
        <Button variant="brand" size="sm" className="ml-auto" disabled={pending} onClick={() => void enable()}>
          Ativar notificações
        </Button>
      )}
      {status === "needsInstall" && (
        <Button asChild variant="outline" size="sm" className="ml-auto">
          <Link to="/instalar">Como instalar</Link>
        </Button>
      )}
    </Item>
  )
}
