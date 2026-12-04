import { useState } from "react"
import { Link, useLocation, useNavigate, useParams } from "react-router-dom"
import { toast } from "sonner"
import { joinInviteLink } from "@/api/invitations"
import { AuthLayout } from "@/components/auth/AuthLayout"
import { InvitationPreview } from "@/components/invitations/InvitationPreview"
import { useInvitePreview } from "@/components/invitations/hooks/useInvitePreview"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/hooks/useAuth"
import { getErrorMessage, getErrorStatus } from "@/lib/errors"

// Public preview of a share link. It never joins by itself: a logged-in visitor confirms with "Entrar na pelada".
export default function JoinPeladaPage() {
  const { token = "" } = useParams()
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const { preview, loading, error, memberPeladaId, retry } = useInvitePreview(token, user?.id ?? null)
  const [joining, setJoining] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const here = encodeURIComponent(location.pathname + location.search + location.hash)

  async function join() {
    setJoining(true)
    setActionError(null)
    try {
      const joined = await joinInviteLink(token)
      toast.success("Você entrou na pelada")
      navigate(`/pelada/${joined.peladaId}`, { replace: true })
    } catch (err) {
      setActionError(getErrorMessage(err, "Não foi possível entrar. Confira sua conexão e tente novamente."))
    } finally {
      setJoining(false)
    }
  }

  return (
    <AuthLayout>
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1.5">
          <h1 className="text-page font-medium md:text-page-lg">Bora jogar?</h1>
          <p className="text-body text-muted-foreground md:text-body-lg">
            {memberPeladaId ? "Você já faz parte desta pelada." : "Você recebeu um link para entrar nesta pelada."}
          </p>
        </header>

        {loading ? (
          <Card className="flex flex-col gap-5 p-5 md:p-6" aria-label="Carregando convite" aria-busy>
            <div className="flex items-center gap-4">
              <Skeleton className="size-16 shrink-0 rounded-inset md:size-20" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-6 w-44" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
            <Skeleton className="h-12 w-full rounded-full" />
          </Card>
        ) : error || !preview ? (
          <Card className="flex flex-col gap-4 p-5 md:p-6">
            <Alert variant="destructive">
              <AlertTitle>{getErrorStatus(error) === 410 ? "Link expirado ou revogado" : "Convite indisponível"}</AlertTitle>
              <AlertDescription className="flex flex-col items-start gap-3">
                {getErrorStatus(error) === 410
                  ? "Peça um link novo a um admin da pelada."
                  : getErrorMessage(error, "Não foi possível carregar o convite. Confira sua conexão.")}
                {getErrorStatus(error) !== 410 && (
                  <Button variant="outline" size="sm" onClick={retry}>
                    Tentar novamente
                  </Button>
                )}
              </AlertDescription>
            </Alert>
            <Button asChild variant="ghost" className="-ml-3 self-start px-3 text-muted-foreground hover:text-foreground">
              <Link to={user ? "/home" : "/"}>{user ? "Voltar para o início" : "Ir para a página inicial"}</Link>
            </Button>
          </Card>
        ) : (
          <Card className="flex flex-col gap-5 p-5 md:p-6">
            <Card variant="inset" tone="neutral" className="p-4">
              <InvitationPreview pelada={preview} size="lg" />
            </Card>
            {actionError && (
              <Alert variant="destructive">
                <AlertDescription>{actionError}</AlertDescription>
              </Alert>
            )}
            {memberPeladaId ? (
              <div className="flex flex-col gap-3">
                <Badge variant="status" tone="success" className="self-start">
                  Você já é membro
                </Badge>
                <Button asChild variant="brand" size="lg" className="w-full">
                  <Link to={`/pelada/${memberPeladaId}`}>Abrir pelada</Link>
                </Button>
              </div>
            ) : user ? (
              <div className="flex flex-col gap-3">
                <p className="text-body-sm text-muted-foreground">
                  Confirme abaixo para entrar como membro desta pelada.
                </p>
                <Button variant="brand" size="lg" className="w-full" disabled={joining} onClick={join}>
                  {joining ? "Entrando…" : "Entrar na pelada"}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-body-sm text-muted-foreground">Entre ou crie sua conta para confirmar a entrada.</p>
                <div className="flex flex-col gap-2.5">
                  <Button asChild variant="brand" size="lg" className="w-full">
                    <Link to={`/auth?tab=login&returnTo=${here}`}>Entrar</Link>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="w-full">
                    <Link to={`/auth?tab=register&returnTo=${here}`}>Criar conta</Link>
                  </Button>
                </div>
              </div>
            )}
          </Card>
        )}
      </div>
    </AuthLayout>
  )
}
