import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon, PlusSignIcon } from "@hugeicons/core-free-icons"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { PageContainer } from "@/components/layout/PageContainer"
import { PageHeader } from "@/components/layout/PageHeader"
import { PeladaAvatar } from "@/components/PeladaAvatar"
import { useMyPeladasContext } from "@/hooks/useMyPeladasContext"
import { useRefresh } from "@/hooks/useMobileShell"
import type { PeladaResponse } from "@/types/pelada"
import { formatNextSessionShort } from "@/utils/dates"

function PeladaRow({ pelada }: { pelada: PeladaResponse }) {
  const next = pelada.nextDaily
  return (
    <li>
      <Item asChild variant="hover" className="min-h-[68px] gap-3">
        <Link to={`/pelada/${pelada.id}`}>
          <ItemMedia>
            <PeladaAvatar name={pelada.name} image={pelada.image} className="size-11 rounded-full text-sm" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle className="flex min-w-0 items-center gap-2">
              <span className="truncate">{pelada.name}</span>
              {pelada.isAdmin && <Badge variant="status" tone="brand" className="shrink-0">Admin</Badge>}
            </ItemTitle>
            <ItemDescription className="flex min-w-0 gap-1">
              <span className="truncate">{formatNextSessionShort(next)}</span>
              {next && (
                <span className="shrink-0 tabular-nums">
                  <span aria-hidden>· {next.confirmedCount}/{next.capacity}</span>
                  <span className="sr-only">, {next.confirmedCount} de {next.capacity} vagas confirmadas</span>
                </span>
              )}
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-4 text-muted-foreground" aria-hidden />
          </ItemActions>
        </Link>
      </Item>
    </li>
  )
}

// /peladas: the caller's peladas as a list of conversations (the "Peladas" tab of the mobile shell; it works at any
// width, but the desktop's sidebar already lists them). Data from MyPeladasContext, no request of its own.
export default function PeladasPage() {
  const { peladas, loading, error, reload, openCreatePelada } = useMyPeladasContext()
  useRefresh(reload)

  return (
    <div className="page-enter flex flex-1 flex-col">
      <PageContainer width="narrow">
        <PageHeader breadcrumb={[{ label: "Início", to: "/home" }, { label: "Peladas" }]} title="Peladas" />

        {error && (
          <Alert variant="destructive">
            <AlertDescription className="flex flex-col items-start gap-3">
              Não foi possível carregar suas peladas.
              <Button variant="outline" size="sm" onClick={() => void reload()}>
                Tentar novamente
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="flex flex-col gap-1" aria-hidden>
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3 px-3 py-2.5">
                <Skeleton className="size-11 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3.5 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {peladas.length === 0 && !error && (
              <p className="px-3 text-body text-muted-foreground">
                Você ainda não está em nenhuma pelada. Crie a sua ou entre pelo link de convite de um amigo.
              </p>
            )}
            <ul className="flex flex-col gap-0.5" aria-label="Suas peladas">
              {peladas.map((pelada) => (
                <PeladaRow key={pelada.id} pelada={pelada} />
              ))}
              <li>
                <Item asChild variant="hover" className="min-h-[68px] w-full gap-3 text-left">
                  <button type="button" onClick={openCreatePelada}>
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-card-elevated">
                      <HugeiconsIcon icon={PlusSignIcon} className="size-4" aria-hidden />
                    </span>
                    <span className="font-medium">Criar pelada</span>
                  </button>
                </Item>
              </li>
            </ul>
          </>
        )}
      </PageContainer>
    </div>
  )
}
