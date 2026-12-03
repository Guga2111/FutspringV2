import { useCallback, useRef, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { getPlatformPelada } from "@/api/platform"
import { PageContainer } from "@/components/layout/PageContainer"
import { PlatformNotFound } from "@/components/platform/PlatformNotFound"
import { PlatformLoadError } from "@/components/platform/PlatformLoadError"
import { PlatformPageHeader } from "@/components/platform/PlatformPageHeader"
import { PlatformPaymentsList } from "@/components/platform/PlatformPaymentsList"
import { RecordPaymentSheet } from "@/components/platform/subscription/RecordPaymentSheet"
import { SubscriptionActionDialog } from "@/components/platform/subscription/SubscriptionActionDialog"
import { SubscriptionCard } from "@/components/platform/subscription/SubscriptionCard"
import { SubscriptionEventList } from "@/components/platform/subscription/SubscriptionEventList"
import { VoidPaymentDialog } from "@/components/platform/subscription/VoidPaymentDialog"
import { usePlatformPeladaActions } from "@/components/platform/hooks/usePlatformPeladaActions"
import { usePlatformRequest } from "@/components/platform/hooks/usePlatformRequest"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { SubscriptionFormAction } from "@/schemas/platform"
import type { PlatformPayment } from "@/types/platform"
import { formatIsoDate } from "@/utils/platform"

export default function AdminPeladaPage() {
  const id = Number(useParams().id)
  if (!Number.isInteger(id)) return <PlatformNotFound />
  return <AdminPeladaDetail key={id} id={id} />
}

// Each route ID owns its read state and the responses from its in-flight commands.
function AdminPeladaDetail({ id }: { id: number }) {
  const fetcher = useCallback(() => getPlatformPelada(id), [id])
  const { data, loading, error, notFound, retry, setData } = usePlatformRequest(fetcher, "Não foi possível carregar a pelada")
  const actions = usePlatformPeladaActions(id, setData)
  const paymentTriggerRef = useRef<HTMLButtonElement>(null)
  const voidTriggerRef = useRef<HTMLButtonElement>(null)
  const [paying, setPaying] = useState(false)
  const [action, setAction] = useState<SubscriptionFormAction | null>(null)
  const [voiding, setVoiding] = useState<PlatformPayment | null>(null)

  if (notFound) return <PlatformNotFound />
  const pelada = data?.pelada
  return (
    <PageContainer className="page-enter">
      <PlatformPageHeader
        area="peladas"
        title={pelada?.name ?? "Pelada"}
        trail={[{ label: pelada?.name ?? "Pelada", truncate: true }]}
        description={
          pelada && (
            <>
              Criada por{" "}
              <Link to={`/profile/${pelada.creator.id}`} className="break-all rounded-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {pelada.creator.username}
              </Link>{" "}
              (<span className="break-all">{pelada.creatorEmail}</span>) · {pelada.memberCount} membros · última sessão{" "}
              {pelada.lastSessionDate ? formatIsoDate(pelada.lastSessionDate) : "nenhuma"}
            </>
          )
        }
      />
      {error && <PlatformLoadError message={error} onRetry={retry} />}
      {loading && (
        <div className="flex flex-col gap-6">
          <Skeleton className="h-[260px] w-full" />
          <Skeleton className="h-[200px] w-full" />
        </div>
      )}
      {data && (
        <>
          {data.subscription ? (
            <SubscriptionCard
              subscription={data.subscription}
              savingFounder={actions.savingFounder}
              paymentTriggerRef={paymentTriggerRef}
              onRecordPayment={() => setPaying(true)}
              onAction={setAction}
              onFounderChange={actions.setFounder}
            />
          ) : (
            <Alert>
              <AlertDescription>Esta pelada não tem assinatura registrada.</AlertDescription>
            </Alert>
          )}
          <div className="grid items-start gap-4 md:gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-title">Pagamentos</CardTitle>
              </CardHeader>
              <CardContent>
                <PlatformPaymentsList
                  payments={data.payments}
                  disablingVoid={actions.savingFounder}
                  onVoid={(payment, trigger) => {
                    voidTriggerRef.current = trigger
                    setVoiding(payment)
                  }}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-title">Histórico</CardTitle>
              </CardHeader>
              <CardContent>
                <SubscriptionEventList events={data.events} />
              </CardContent>
            </Card>
          </div>
          {paying && data.subscription && (
            <RecordPaymentSheet
              triggerRef={paymentTriggerRef}
              subscription={data.subscription}
              onSubmit={actions.recordPayment}
              onClose={() => setPaying(false)}
            />
          )}
          {action && <SubscriptionActionDialog action={action} onSubmit={actions.changeSubscription} onClose={() => setAction(null)} />}
          {voiding && (
            <VoidPaymentDialog
              payment={voiding}
              triggerRef={voidTriggerRef}
              onSubmit={async (reason) => {
                await actions.voidPayment(voiding.id, reason)
                // The Estornar button is removed when the returned payment is voided.
                voidTriggerRef.current = paymentTriggerRef.current
              }}
              onClose={() => setVoiding(null)}
            />
          )}
        </>
      )}
    </PageContainer>
  )
}
