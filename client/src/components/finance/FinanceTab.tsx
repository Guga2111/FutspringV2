import { useCallback, useState } from "react"
import { useLocation, useNavigate, useParams } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon, InformationCircleIcon, PlusSignIcon, RefreshIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"
import * as api from "@/api/finance"
import type { PeladaMember } from "@/types/pelada"
import type { DailyListItem } from "@/types/daily"
import type { FinanceCharge, FinanceNotice, FinanceTemplate, FinanceList, FinanceMovementKind, FinanceListScope } from "@/types/finance"
import { financeListScopeLabel, financeListStatusLabel, financeListStatusTone } from "@/types/finance"
import { ListPagination } from "@/components/ListPagination"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import type { FinancePaymentValues } from "@/schemas/finance"
import { useFinance } from "@/components/finance/hooks/useFinance"
import { useRefresh } from "@/hooks/useMobileShell"
import { createIntent } from "@/utils/mobileNav"
import { FinanceListDetail } from "@/components/finance/collection/FinanceListDetail"
import { FinanceCreateForm } from "@/components/finance/collection/FinanceCreateForm"
import { FinanceListForm } from "@/components/finance/collection/FinanceListForm"
import { FinancePaymentForm } from "@/components/finance/charge/FinancePaymentForm"
import { FinanceParticipantsForm } from "@/components/finance/collection/FinanceParticipantsForm"
import { FinanceChargeForm } from "@/components/finance/charge/FinanceChargeForm"
import { FinanceBulkChargeForm } from "@/components/finance/charge/FinanceBulkChargeForm"
import { FinanceChargeDetails } from "@/components/finance/charge/FinanceChargeDetails"
import { FinanceReplacementForm } from "@/components/finance/charge/FinanceReplacementForm"
import { FinanceCashForm } from "@/components/finance/FinanceCashForm"
import { FinanceHistory } from "@/components/finance/FinanceHistory"
import { FinanceSettings } from "@/components/finance/FinanceSettings"
import { FinanceReasonForm, type FinanceReasonAction } from "@/components/finance/FinanceReasonForm"
import { FinanceFormError } from "@/components/finance/FinanceFields"
import { FinanceTour, FinanceTourButton } from "@/components/finance/FinanceTour"
import { formatFinanceMoney } from "@/utils/finance"
import { getErrorMessage } from "@/lib/errors"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Item } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { formatShortDate } from "@/utils/dates"
import { areaPath } from "@/utils/peladaAreas"

type EditorAction = { kind: "create" } | { kind: "list"; list?: FinanceList; template?: FinanceTemplate } | { kind: "participants" } | { kind: "details"; charge: FinanceCharge } | { kind: "charge"; charge: FinanceCharge } | { kind: "bulkAdjust"; charges: FinanceCharge[]; onDone: () => void } | { kind: "replace"; charge: FinanceCharge } | { kind: "cash"; cashKind: Extract<FinanceMovementKind, "EXPENSE" | "INCOME" | "OPENING"> } | { kind: "payment"; charge: FinanceCharge; action: FinancePaymentValues["action"]; notice?: FinanceNotice }
type Editor = EditorAction & { revision: number }

// timeZone: the pelada's, for the dates and times of payments and notices
// writable: false while the pelada is read-only (subscription): reading stays, every write control is disabled
export function FinanceTab({ peladaId, userId, members, dailies, timeZone, writable }: { peladaId: number; userId: number | null; members: PeladaMember[]; dailies: DailyListItem[]; timeZone: string; writable: boolean }) {
  // the open collection lives in the URL (/financeiro/:listId): back/forward, reload and the WhatsApp link open it
  const { listId } = useParams<{ listId: string }>()
  const selected = listId && /^\d+$/.test(listId) ? Number(listId) : null
  const navigate = useNavigate()
  const select = useCallback((id: number | null) => {
    if (id === selected) return
    const base = areaPath(peladaId, "finance")
    navigate(id === null ? base : `${base}/${id}`)
  }, [navigate, peladaId, selected])
  const finance = useFinance(peladaId, selected, select, writable)
  useRefresh(finance.refresh)
  // "Nova cobrança" from the mobile "+": the creation opens once the list is ready (closing it clears the request)
  const location = useLocation()
  const chargeIntent = createIntent(location.state) === "charge"
  const [tabState, setTabState] = useState("collections")
  // a collection in the URL is always shown on the collections tab
  const tab = selected !== null ? "collections" : tabState
  const setTab = (next: string) => {
    setTabState(next)
    if (next !== "collections" && selected !== null) navigate(areaPath(peladaId, "finance"), { replace: true })
  }
  const [editor, setEditor] = useState<Editor | null>(null)
  const [reason, setReason] = useState<(FinanceReasonAction & { revision: number }) | null>(null)
  const overview = finance.overview
  const detail = finance.detail
  const open = (action: EditorAction) => setEditor({ ...action, revision: editor?.revision ?? overview?.revision ?? 0 })
  const close = () => {
    setEditor(null)
    if (chargeIntent) navigate(location.pathname, { replace: true, state: null })
  }
  const askReason = (action: FinanceReasonAction) => { close(); setReason({ ...action, revision: editor?.revision ?? overview?.revision ?? 0 }) }
  const formFinance = { ...finance, mutate: (signature: string, message: string, action: Parameters<typeof finance.mutate>[2]) => finance.mutate(signature, message, action, editor?.revision ?? reason?.revision) }
  const payment = (charge: FinanceCharge, action: FinancePaymentValues["action"], notice?: FinanceNotice) => open({ kind: "payment", charge, action, notice })
  async function simple(action: api.FinanceListAction) {
    if (!detail) return
    try { await finance.mutate(`${action}:${detail.collection.id}`, "", command => api.financeListAction(peladaId, detail.collection.id, action, command)); toast.success("Cobrança atualizada") }
    catch (error) { toast.error(getErrorMessage(error, "Não foi possível atualizar a cobrança")) }
  }
  const manage = Boolean(overview?.permissions.manage)
  // admins who aren't responsáveis see the member view; they only reach the settings to appoint responsáveis
  const appointOnly = Boolean(overview?.permissions.appointManagers) && !manage
  const intentCreate = chargeIntent && editor === null && manage && finance.ready && !finance.locked && selected === null
  // the tour points at the collections list, so it brings it on screen first
  const prepareTour = () => { setEditor(null); setReason(null); setTab("collections"); finance.select(null) }
  const collectionRow = (list: FinanceList) => {
    const settled = list.totals.outstanding === "0.00"
    return (
      <li key={list.id}>
        <Item asChild variant="hover">
          <Button
            variant="ghost"
            className="h-auto w-full justify-between gap-4 rounded-xl px-3 py-3 text-left font-normal hover:no-underline"
            onClick={() => finance.select(list.id)}
          >
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="whitespace-normal text-body font-medium text-foreground">{list.name}</span>
                <Badge variant="status" tone={financeListStatusTone[list.status]}>{financeListStatusLabel[list.status]}</Badge>
              </span>
              <span className="mt-1.5 block whitespace-normal text-body-sm text-muted-foreground">
                {manage
                  ? `${formatFinanceMoney(list.totals.received)} recebidos${list.totals.pendingNotices > 0 ? ` · ${list.totals.pendingNotices} para conferir` : ""}`
                  : `${formatFinanceMoney(list.totals.received)} pago${list.dueDate ? ` · vence ${formatShortDate(list.dueDate)}` : ""}`}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className={cn("block text-body font-semibold tabular-nums", settled ? "text-success" : "text-foreground")}>
                {!manage && settled ? "Pago" : formatFinanceMoney(list.totals.outstanding)}
              </span>
              <span className="mt-0.5 block text-caption text-muted-foreground">
                {manage ? "a receber" : settled ? "tudo certo" : "a pagar"}
              </span>
            </span>
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Button>
        </Item>
      </li>
    )
  }
  const balance = overview?.balance ?? "0.00"
  const balanceNegative = balance.startsWith("-")
  const balancePositive = !balanceNegative && balance !== "0.00"
  const scopeEmpty: Record<FinanceListScope, { title: string; text: string }> = manage
    ? {
        ACTIVE: { title: "Nenhuma cobrança em aberto", text: "Defina um valor, escolha as pessoas e publique a cobrança." },
        ARCHIVED: { title: "Nenhuma cobrança encerrada", text: "Cobranças encerradas ou canceladas aparecem aqui." },
      }
    : {
        ACTIVE: { title: "Tudo certo por aqui", text: "Quando houver uma cobrança para você, ela aparecerá aqui." },
        ARCHIVED: { title: "Nada encerrado ainda", text: "Suas cobranças encerradas aparecem aqui." },
      }
  return <div className="flex min-w-0 flex-col gap-6">
    {!overview ? finance.error ? <><FinanceFormError message={finance.error} /><Button className="self-start" variant="outline" onClick={finance.refresh}>Tentar de novo</Button></> : <div className="flex flex-col gap-5"><Skeleton className="h-9 w-72 rounded-full" /><Skeleton className="h-44 w-full rounded-card" /></div> : <>
      <FinanceTour manage={manage} viewCash={overview.permissions.viewCash} canAutoStart={tab === "collections" && finance.selected === null && !editor && !intentCreate && !reason}>
      <Tabs value={tab} onValueChange={setTab} className="min-w-0">
        <div className="mb-5 flex items-center justify-between gap-1 md:gap-2">
          {/* min-w-0 + horizontal scroll: at 375 px all four tabs fit beside the two icon buttons and scroll only on narrower screens */}
          <TabsList variant="text" className="-ml-1 min-w-0 gap-0.5 overflow-x-auto scrollbar-none md:-ml-3.5 md:gap-1">
            <TabsTrigger variant="text" className="px-1 text-body-sm md:px-3.5 md:text-body" value="collections" onClick={() => finance.select(null)}>
              {manage ? "Cobranças" : "Minhas cobranças"}
            </TabsTrigger>
            {overview.permissions.viewCash && <TabsTrigger variant="text" className="px-1 text-body-sm md:px-3.5 md:text-body" value="cash" data-tour="cash-tab">Caixa</TabsTrigger>}
            {manage && <TabsTrigger variant="text" className="px-1 text-body-sm md:px-3.5 md:text-body" value="history">Histórico</TabsTrigger>}
            {(manage || appointOnly) && <TabsTrigger variant="text" className="px-1 text-body-sm md:px-3.5 md:text-body" value="settings" data-tour="settings-tab">Configurações</TabsTrigger>}
          </TabsList>
          <div className="flex shrink-0 items-center">
            <FinanceTourButton onPrepare={prepareTour} />
            <Button variant="ghost" size="icon-sm" className="size-8 md:size-9" disabled={finance.pending} onClick={finance.refresh} aria-label="Atualizar financeiro"><HugeiconsIcon icon={RefreshIcon} className="size-4" /></Button>
          </div>
        </div>
        {finance.error && <FinanceFormError message={finance.error} />}
        {appointOnly && tab !== "settings" && (
          <Alert className="mb-6 rounded-card border-0 bg-card p-5 shadow-card [&>svg]:left-5 [&>svg]:top-5">
            <HugeiconsIcon icon={InformationCircleIcon} className="size-4 text-muted-foreground" />
            <AlertTitle>Você não é responsável financeiro</AlertTitle>
            <AlertDescription className="flex flex-col items-start gap-3 text-muted-foreground">
              Por isso você vê o financeiro como os outros membros. Para criar cobranças, receber e ver o histórico, designe-se como responsável.
              <Button variant="outline" size="sm" onClick={() => setTab("settings")}>Escolher responsáveis</Button>
            </AlertDescription>
          </Alert>
        )}
        <TabsContent value="collections" className="mt-0 flex flex-col gap-5">
          {finance.selected === null ? <>
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-heading font-medium md:text-heading-lg">{manage ? "Cobranças da pelada" : "Minhas cobranças"}</h2>
                <p className="mt-1 text-body-sm text-muted-foreground">{manage ? "Abra uma cobrança para receber ou conferir pagamentos." : "Veja o que falta pagar, pague com Pix e informe o pagamento."}</p>
              </div>
              {manage && <Button variant="brand" data-tour="new-collection" onClick={() => open({ kind: "create" })} disabled={finance.locked}><HugeiconsIcon icon={PlusSignIcon} className="size-[15px]" strokeWidth={2.2} />Nova cobrança</Button>}
            </header>
            <ToggleGroup type="single" variant="chip" size="chip" data-tour="scope" value={finance.scope} onValueChange={value => { if (value) finance.setScope(value as FinanceListScope) }} className="justify-start" aria-label="Situação das cobranças">
              {(Object.keys(financeListScopeLabel) as FinanceListScope[]).map(scope => <ToggleGroupItem key={scope} value={scope}>{financeListScopeLabel[scope]}</ToggleGroupItem>)}
            </ToggleGroup>
            {overview.lists.length === 0 ? (
              <Card data-tour="collections" className="flex flex-col items-start gap-3 p-5 md:p-6">
                <h3 className="text-title font-semibold">{scopeEmpty[finance.scope].title}</h3>
                <p className="text-body-sm text-muted-foreground">{scopeEmpty[finance.scope].text}</p>
                {manage && finance.scope === "ACTIVE" && <Button variant="outline" size="sm" disabled={!finance.writable} onClick={() => open({ kind: "create" })}>Criar cobrança</Button>}
              </Card>
            ) : <Card data-tour="collections" className="p-2 md:p-3"><ul className="flex flex-col">{overview.lists.map(collectionRow)}</ul></Card>}
            <ListPagination page={finance.page} total={overview.total} size={api.FINANCE_LISTS_PAGE_SIZE} noun={["cobrança", "cobranças"]} disabled={finance.pending} onPage={finance.setPage} />
          </> : finance.detailError ? <><FinanceFormError message={finance.detailError} /><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={finance.refresh}>Tentar de novo</Button><Button variant="ghost" onClick={() => finance.select(null)}>Voltar às cobranças</Button></div></> : !detail ? <Skeleton className="h-64 w-full rounded-card" /> : <FinanceListDetail key={detail.collection.id} peladaId={peladaId} userId={userId} timeZone={timeZone} finance={finance} members={members} onBulkAdjust={(charges, onDone) => open({ kind: "bulkAdjust", charges, onDone })} onEdit={() => open({ kind: "list", list: detail.collection })} onParticipants={() => open({ kind: "participants" })} onDetails={charge => open({ kind: "details", charge })} onPayment={payment} onReason={askReason} onSimple={action => { void simple(action) }} />}
        </TabsContent>
        {overview.permissions.viewCash && <TabsContent value="cash" className="mt-0 flex flex-col gap-7">
          <header><h2 className="text-heading font-medium md:text-heading-lg">Caixa da pelada</h2><p className="mt-1 text-body-sm text-muted-foreground">Dinheiro que já entrou e saiu.</p></header>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-label text-muted-foreground">Saldo disponível registrado</p>
              <p className={cn("mt-1 font-display text-display font-bold tabular-nums md:text-display-lg", balancePositive ? "text-success" : balanceNegative ? "text-destructive-soft" : "text-foreground")}>
                {formatFinanceMoney(balance)}
              </p>
            </div>
            {manage && <div className="flex flex-wrap items-center gap-2"><Button variant="brand" disabled={!finance.writable} onClick={() => open({ kind: "cash", cashKind: "EXPENSE" })}><HugeiconsIcon icon={PlusSignIcon} className="size-[15px]" strokeWidth={2.2} />Despesa</Button><Button variant="outline" disabled={!finance.writable} onClick={() => open({ kind: "cash", cashKind: "INCOME" })}>Outra entrada</Button><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" disabled={!finance.writable}>Mais</Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuGroup><DropdownMenuItem onClick={() => open({ kind: "cash", cashKind: "OPENING" })}>Registrar saldo inicial</DropdownMenuItem></DropdownMenuGroup></DropdownMenuContent></DropdownMenu></div>}
          </div>
          {tab === "cash" && <FinanceHistory peladaId={peladaId} kind="cash" finance={finance} timeZone={timeZone} members={members} onReason={askReason} />}
        </TabsContent>}
        {(manage || appointOnly) && <TabsContent value="settings" className="mt-0 flex flex-col gap-6">
          <header><h2 className="text-heading font-medium md:text-heading-lg">Configurações do financeiro</h2><p className="mt-1 text-body-sm text-muted-foreground">{manage ? "Pix, visibilidade, responsáveis e modelos de cobrança." : "Escolha quem cuida do dinheiro da pelada."}</p></header>
          {tab === "settings" && <FinanceSettings key={overview.revision} peladaId={peladaId} finance={finance} members={members} onTemplate={template => open({ kind: "list", template })} />}
        </TabsContent>}
        {manage && <TabsContent value="history" className="mt-0 flex flex-col gap-6">
          <header><h2 className="text-heading font-medium md:text-heading-lg">Histórico de alterações</h2><p className="mt-1 text-body-sm text-muted-foreground">Quem criou, recebeu, corrigiu ou cancelou cada coisa no financeiro, com o motivo.</p></header>
          {tab === "history" && <FinanceHistory peladaId={peladaId} kind="audit" finance={finance} timeZone={timeZone} members={members} onReason={askReason} />}
        </TabsContent>}
      </Tabs>
      </FinanceTour>
    </>}
    {(editor?.kind === "create" || intentCreate) && <FinanceCreateForm peladaId={peladaId} finance={formFinance} members={members} dailies={dailies} onClose={close} />}
    {editor?.kind === "list" && <FinanceListForm peladaId={peladaId} finance={formFinance} list={editor.list} template={editor.template} asTemplate={!editor.list} dailies={dailies} onClose={close} />}
    {editor?.kind === "participants" && detail && <FinanceParticipantsForm peladaId={peladaId} finance={formFinance} detail={detail} members={members} dailies={dailies} onClose={close} />}
    {editor?.kind === "payment" && detail && <FinancePaymentForm peladaId={peladaId} finance={formFinance} list={detail.collection} charge={editor.charge} action={editor.action} notice={editor.notice} onClose={close} />}
    {editor?.kind === "details" && detail && <FinanceChargeDetails peladaId={peladaId} userId={userId} timeZone={timeZone} finance={formFinance} list={detail.collection} charge={editor.charge} onClose={close} onPayment={payment} onAdjust={() => open({ kind: "charge", charge: editor.charge })} onReplace={() => open({ kind: "replace", charge: editor.charge })} onReason={askReason} />}
    {editor?.kind === "charge" && detail && <FinanceChargeForm peladaId={peladaId} finance={formFinance} list={detail.collection} charge={editor.charge} onClose={close} />}
    {editor?.kind === "bulkAdjust" && detail && <FinanceBulkChargeForm peladaId={peladaId} finance={formFinance} list={detail.collection} charges={editor.charges} onAdjusted={editor.onDone} onClose={close} />}
    {editor?.kind === "replace" && detail && <FinanceReplacementForm peladaId={peladaId} finance={formFinance} list={detail.collection} charge={editor.charge} members={members} excluded={detail.charges.filter(c => !c.canceled).map(c => c.userId)} onClose={close} />}
    {editor?.kind === "cash" && <FinanceCashForm peladaId={peladaId} finance={formFinance} kind={editor.cashKind} dailies={dailies} onClose={close} />}
    {reason && <FinanceReasonForm finance={formFinance} action={reason} onClose={() => setReason(null)} />}
  </div>
}
