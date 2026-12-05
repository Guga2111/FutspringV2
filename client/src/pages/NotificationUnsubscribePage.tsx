import { Link, useSearchParams } from "react-router-dom"
import { Alert02Icon, MailRemove01Icon, MailValidation01Icon } from "@hugeicons/core-free-icons"
import { AuthHeader } from "@/components/auth/AuthHeader"
import { AuthLayout } from "@/components/auth/AuthLayout"
import { useEmailUnsubscribe } from "@/components/notification-settings/hooks/useEmailUnsubscribe"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { notificationCategoryLabel } from "@/types/notification"

// Opened from the "Desativar" link in a notification e-mail: /notifications/unsubscribe?token=…. Public: the
// token is the authorization, so it works logged out
export default function NotificationUnsubscribePage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get("token")

  return <AuthLayout>{token ? <UnsubscribeCard key={token} token={token} /> : <MissingTokenCard />}</AuthLayout>
}

function ManagePreferencesButton({ variant }: { variant: "brand" | "ghost" }) {
  return (
    <Button asChild variant={variant} size="lg" className="w-full">
      <Link to="/settings#notificacoes">Gerenciar preferências</Link>
    </Button>
  )
}

function UnsubscribeCard({ token }: { token: string }) {
  const { preference, loading, error, pending, unsubscribe } = useEmailUnsubscribe(token)

  if (loading) {
    return (
      <div className="flex flex-col gap-6" aria-busy>
        <div className="flex flex-col gap-3">
          <Skeleton className="size-10 rounded-inset" />
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-5 w-80 max-w-full" />
        </div>
        <Card className="flex flex-col gap-4 p-5 md:p-6" aria-label="Atualizando preferências de e-mail">
          <Skeleton className="h-16 w-full rounded-inset" />
          <Skeleton className="h-12 w-full rounded-full" />
        </Card>
      </div>
    )
  }

  if (error || !preference) {
    return (
      <div className="flex flex-col gap-6">
        <AuthHeader icon={Alert02Icon} tone="destructive" title="Link inválido">
          Abra o link exatamente como chegou no e-mail ou escolha seus e-mails nas preferências.
        </AuthHeader>
        <Card className="flex flex-col gap-4 p-5 md:p-6">
          {error && error !== "Link inválido" && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <ManagePreferencesButton variant="brand" />
        </Card>
      </div>
    )
  }

  const label = notificationCategoryLabel[preference.category] ?? preference.category
  const Icon = preference.emailEnabled ? MailValidation01Icon : MailRemove01Icon

  return (
    <div className="flex flex-col gap-6">
      <AuthHeader
        icon={Icon}
        tone={preference.emailEnabled ? "success" : "neutral"}
        title={preference.emailEnabled ? "E-mails reativados" : "E-mails desativados"}
      >
        {preference.emailEnabled
          ? "Você volta a receber esses e-mails."
          : "Você não vai mais receber esses e-mails. As notificações dentro do app continuam."}
      </AuthHeader>
      <Card className="flex flex-col gap-5 p-5 md:p-6">
        <Card variant="inset" tone="neutral" aria-live="polite" className="flex items-center justify-between gap-3 p-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-label text-muted-foreground">Categoria</span>
            <span className="truncate text-body font-medium text-foreground">{label}</span>
          </div>
          <Badge variant="status" tone={preference.emailEnabled ? "success" : "neutral"} className="shrink-0">
            {preference.emailEnabled ? "Ativo" : "Desativado"}
          </Badge>
        </Card>
        <div className="flex flex-col gap-2">
          {preference.emailEnabled ? (
            <Button variant="outline" size="lg" className="w-full" disabled={pending} onClick={unsubscribe}>
              {pending ? "Salvando…" : "Desativar de novo"}
            </Button>
          ) : (
            <Button asChild variant="brand" size="lg" className="w-full">
              <Link to="/settings#notificacoes">Entrar para reativar e-mails</Link>
            </Button>
          )}
          <ManagePreferencesButton variant="ghost" />
        </div>
      </Card>
    </div>
  )
}

function MissingTokenCard() {
  return (
    <div className="flex flex-col gap-6">
      <AuthHeader icon={Alert02Icon} tone="destructive" title="Link incompleto">
        Abra o link exatamente como chegou no e-mail, ou escolha seus e-mails nas preferências.
      </AuthHeader>
      <Card className="p-5 md:p-6">
        <ManagePreferencesButton variant="brand" />
      </Card>
    </div>
  )
}
