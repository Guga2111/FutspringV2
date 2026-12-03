import { useState, type ReactNode } from "react"
import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import { UserAdd01Icon } from "@hugeicons/core-free-icons"
import { cancelInvitation } from "@/api/invitations"
import { useInvitations } from "@/components/invitations/hooks/useInvitations"
import { InvitationList } from "@/components/invitations/InvitationList"
import { ConfirmActionDialog } from "@/components/ConfirmActionDialog"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useNowUntil } from "@/hooks/useNowUntil"
import { getErrorMessage } from "@/lib/errors"
import type { Invitation } from "@/types/invitation"

type ListState = ReturnType<typeof useInvitations>

function ListBody({ list, empty, onCancel, disabled }: { list: ListState; empty: ReactNode; onCancel?: (i: Invitation) => void; disabled?: boolean }) {
  // the pending rows say "expira em 5 dias"
  const now = useNowUntil(null)
  if (list.loading) {
    return (
      <div className="flex flex-col gap-3 p-3 md:p-4" aria-hidden>
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 rounded-inset" />)}
      </div>
    )
  }
  if (list.error && list.items.length === 0) {
    return (
      <div className="p-3 md:p-4">
        <Alert variant="destructive">
          <AlertDescription>
            Não foi possível carregar os convites.{" "}
            <Button variant="link" className="h-auto p-0" onClick={list.reload}>Tentar novamente</Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }
  if (list.items.length === 0) return <div className="flex flex-col items-start gap-3 p-3 md:p-4">{empty}</div>
  return (
    <>
      <InvitationList items={list.items} now={now} onCancel={onCancel} disabled={disabled} />
      {list.hasMore && (
        <div className="flex justify-center pt-4">
          <Button variant="outline" size="sm" disabled={list.loadingMore} onClick={list.loadMore}>
            {list.loadingMore ? "Carregando…" : "Carregar mais"}
          </Button>
        </div>
      )}
    </>
  )
}

// Mounted only while its tab is open (Radix unmounts inactive content), so opening it refetches
function HistoryTab({ peladaId, version }: { peladaId: number; version: number }) {
  const list = useInvitations(peladaId, false, version)
  return <ListBody list={list} empty={<p className="text-body text-muted-foreground">Nenhum convite encerrado ainda.</p>} />
}

export function InvitationsCard({ peladaId, version, onInvite }: { peladaId: number; version: number; onInvite: () => void }) {
  const pending = useInvitations(peladaId, true, version)
  const [canceling, setCanceling] = useState<Invitation | null>(null)
  const [busy, setBusy] = useState(false)

  async function cancel() {
    if (!canceling) return
    setBusy(true)
    try {
      await cancelInvitation(peladaId, canceling.id)
      setCanceling(null)
      toast.success("Convite cancelado")
      pending.reload()
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível cancelar o convite"))
    } finally {
      setBusy(false)
    }
  }

  const count = pending.loading || pending.error || pending.items.length === 0 ? null : `${pending.items.length}${pending.hasMore ? "+" : ""}`

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-col gap-3 space-y-0 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle className="text-title font-semibold">Convites individuais</CardTitle>
          <CardDescription>Convide uma conta cadastrada. O jogador decide se quer entrar.</CardDescription>
        </div>
        <Button variant="brand" onClick={onInvite} className="w-full shrink-0 md:w-auto">
          <HugeiconsIcon icon={UserAdd01Icon} className="size-[15px]" strokeWidth={2.2} />
          Convidar jogador
        </Button>
      </CardHeader>

      <Tabs defaultValue="pending">
        <TabsList variant="text" className="mx-3 md:mx-4" aria-label="Situação dos convites">
          <TabsTrigger variant="text" value="pending" className="gap-2">
            Pendentes
            {count && (
              <Badge variant="secondary" className="min-h-5 tabular-nums">
                {count}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger variant="text" value="history">Histórico</TabsTrigger>
        </TabsList>
        <TabsContent value="pending" className="mt-2 px-2 pb-3 md:px-3 md:pb-4">
          <ListBody
            list={pending}
            onCancel={setCanceling}
            disabled={busy}
            empty={<p className="text-body text-muted-foreground">Nenhum convite pendente.</p>}
          />
        </TabsContent>
        <TabsContent value="history" className="mt-2 px-2 pb-3 md:px-3 md:pb-4">
          <HistoryTab peladaId={peladaId} version={version} />
        </TabsContent>
      </Tabs>

      {canceling && (
        <ConfirmActionDialog
          title="Cancelar convite?"
          description={`O convite de ${canceling.recipient.username} deixa de valer para entrar na pelada.`}
          confirmLabel="Cancelar convite"
          pendingLabel="Cancelando…"
          cancelLabel="Manter convite"
          variant="destructive"
          loading={busy}
          onConfirm={cancel}
          onClose={() => setCanceling(null)}
        />
      )}
    </Card>
  )
}
