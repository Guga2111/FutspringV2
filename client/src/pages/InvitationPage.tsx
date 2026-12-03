import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { Tick02Icon } from "@hugeicons/core-free-icons"
import { InvitationDetails } from "@/components/invitations/InvitationDetails"
import { InvitationPreview } from "@/components/invitations/InvitationPreview"
import { useInvitation } from "@/components/invitations/hooks/useInvitation"
import { useInvitationResponse } from "@/components/invitations/hooks/useInvitationResponse"
import { PageContainer } from "@/components/layout/PageContainer"
import { PageHeader } from "@/components/layout/PageHeader"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/hooks/useAuth"
import { getErrorMessage, getErrorStatus } from "@/lib/errors"
import { invitationStatusLabel, invitationStatusTone, type InvitationStatus } from "@/types/invitation"
import { formatInvitationDate, relativeToNow } from "@/utils/invitations"

// What the page says under the pelada for each state of the invitation
const statusNote: Record<InvitationStatus, string> = {
  PENDING: "Você só passa a fazer parte da pelada depois de aceitar.",
  ACCEPTED: "Você aceitou este convite.",
  DECLINED: "Você recusou este convite. Se mudar de ideia, peça um novo a um admin.",
  CANCELED: "Um admin cancelou este convite.",
  EXPIRED: "Este convite expirou. Peça um novo a um admin da pelada.",
}

const BREADCRUMB = [{ label: "Início", to: "/home" }, { label: "Convite" }]

export default function InvitationPage() {
  const { id = "" } = useParams()
  const { invitation, status, now, loading, error, reload } = useInvitation(id)
  const { pending, respond } = useInvitationResponse()
  const [actionError, setActionError] = useState<string | null>(null)
  const { logout } = useAuth()
  const navigate = useNavigate()

  async function answer(accept: boolean) {
    if (!invitation) return
    setActionError(null)
    const message = await respond(invitation.id, accept)
    if (message) setActionError(message)
    if (message || !accept) reload()
  }

  function changeAccount() {
    logout()
    navigate(`/auth?returnTo=${encodeURIComponent(`/invitations/${id}`)}`)
  }

  const pageTitle = loading || error || !invitation || !status
    ? "Convite"
    : status === "PENDING"
      ? "Convite para você"
      : "Convite para a pelada"

  return (
    <PageContainer width="narrow" className="page-enter">
      <PageHeader breadcrumb={BREADCRUMB} title={pageTitle} />

      {loading ? (
        <Card className="flex flex-col gap-6 p-5 md:p-6" aria-label="Carregando convite" aria-busy>
          <div className="flex items-center gap-4">
            <Skeleton className="size-16 shrink-0 rounded-inset md:size-20" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <Skeleton className="h-32 w-full rounded-inset" />
          <div className="flex flex-col gap-2.5 md:flex-row">
            <Skeleton className="h-12 w-full rounded-full md:w-44" />
            <Skeleton className="h-12 w-full rounded-full md:w-28" />
          </div>
        </Card>
      ) : error || !invitation || !status ? (
        <Card className="flex flex-col gap-4 p-5 md:p-6">
          <Alert variant="destructive">
            <AlertTitle>
              {getErrorStatus(error) === 403 ? "Este convite é de outra conta" : "Convite indisponível"}
            </AlertTitle>
            <AlertDescription className="flex flex-col items-start gap-3">
              {getErrorMessage(error, "Não foi possível carregar o convite. Confira sua conexão.")}
              {getErrorStatus(error) === 403 ? (
                <Button variant="outline" size="sm" onClick={changeAccount}>
                  Entrar com outra conta
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={reload}>
                  Tentar novamente
                </Button>
              )}
            </AlertDescription>
          </Alert>
          <Button asChild variant="ghost" className="-ml-3 self-start px-3 text-muted-foreground hover:text-foreground">
            <Link to="/home">Voltar ao início</Link>
          </Button>
        </Card>
      ) : (
        <Card className="flex flex-col gap-6 p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <InvitationPreview pelada={invitation.pelada} size="lg" />
            <Badge variant="status" className="shrink-0 self-start" tone={invitationStatusTone[status]}>
              {invitationStatusLabel[status]}
            </Badge>
          </div>
          <InvitationDetails
            sender={invitation.sender}
            rows={[
              { label: "Enviado", value: formatInvitationDate(invitation.createdAt) },
              status === "PENDING"
                ? { label: "Expira", value: relativeToNow(invitation.expiresAt, now) }
                : { label: "Validade", value: formatInvitationDate(invitation.expiresAt) },
            ]}
          />
          <p role="status" className="text-body text-muted-foreground">
            {invitation.isMember ? "Você já faz parte desta pelada." : statusNote[status]}
          </p>
          {actionError && (
            <Alert variant="destructive">
              <AlertDescription>{actionError}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
            {invitation.isMember ? (
              <Button asChild variant="brand" size="lg">
                <Link to={`/pelada/${invitation.peladaId}`}>Abrir pelada</Link>
              </Button>
            ) : (
              status === "PENDING" && (
                <>
                  <Button variant="brand" size="lg" disabled={pending !== null} onClick={() => answer(true)}>
                    <HugeiconsIcon icon={Tick02Icon} aria-hidden className="size-4" />
                    {pending?.accept ? "Entrando…" : "Aceitar convite"}
                  </Button>
                  <Button
                    variant="destructive-ghost"
                    size="lg"
                    className="border bg-card-elevated text-foreground"
                    disabled={pending !== null}
                    onClick={() => answer(false)}
                  >
                    {pending && !pending.accept ? "Recusando…" : "Recusar"}
                  </Button>
                </>
              )
            )}
            <Button asChild variant="ghost" size="lg" className="md:ml-auto">
              <Link to="/home">Voltar ao início</Link>
            </Button>
          </div>
        </Card>
      )}
    </PageContainer>
  )
}
