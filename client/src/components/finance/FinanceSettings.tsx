import { useState, type FormEventHandler, type ReactNode } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon, PlusSignIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"
import * as api from "@/api/finance"
import { financeManagersSchema, financePixSchema, financeVisibilitySchema } from "@/schemas/finance"
import type { FinanceController } from "@/components/finance/hooks/useFinance"
import type { PeladaMember } from "@/types/pelada"
import type { FinanceSettings as FinanceSettingsValues, FinanceTemplate, FinanceVisibility } from "@/types/finance"
import { financeClassificationLabel } from "@/types/finance"
import { FinanceInput } from "@/components/finance/FinanceFields"
import { FinanceQrField } from "@/components/finance/FinanceQrField"
import { SettingsRootError } from "@/components/SettingsCard"
import { FinanceMemberChecklist } from "@/components/finance/FinanceMemberChecklist"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { applyServerErrors } from "@/lib/form-errors"
import { cn } from "@/lib/utils"
import { getErrorMessage } from "@/lib/errors"
import { formatFinanceMoney, sumFinanceAmounts } from "@/utils/finance"

interface FinanceSettingsProps {
  peladaId: number
  finance: FinanceController
  members: PeladaMember[]
  onTemplate: (template?: FinanceTemplate) => void
}

const VISIBILITY: Record<FinanceVisibility, { title: string; description: string }> = {
  INDIVIDUAL: {
    title: "Individual",
    description: "Cada membro vê só as próprias cobranças e o Pix para pagar. O caixa fica com os responsáveis.",
  },
  TRANSPARENT: {
    title: "Transparente",
    description: "Os membros veem todas as cobranças publicadas, quem pagou e o saldo do caixa.",
  },
}

// Local Clean Glass card shell for finance settings (keeps the shared SettingsCard untouched until slice 8)
function FinanceSettingsSection({
  id,
  title,
  description,
  children,
  onSubmit,
  footer,
}: {
  id: string
  title: string
  description?: ReactNode
  children?: ReactNode
  onSubmit?: FormEventHandler<HTMLFormElement>
  footer?: ReactNode
}) {
  const body = (
    <>
      {children && <CardContent className="flex flex-col gap-5">{children}</CardContent>}
      {footer}
    </>
  )
  return (
    <Card id={id} className="scroll-mt-20 overflow-hidden md:scroll-mt-6">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      {onSubmit ? (
        <form onSubmit={onSubmit} noValidate>
          {body}
        </form>
      ) : (
        body
      )}
    </Card>
  )
}

function FinanceSettingsFooter({
  dirty,
  submitting,
  onCancel,
  locked = false,
}: {
  dirty: boolean
  submitting: boolean
  onCancel: () => void
  locked?: boolean
}) {
  return (
    <CardFooter className="flex flex-col items-stretch gap-3 border-t border-border/60 bg-card-elevated/40 px-5 py-4 md:flex-row md:items-center md:justify-between md:px-6">
      <p className="text-body-sm text-muted-foreground" aria-live="polite">
        {submitting ? "Salvando..." : dirty ? "Alterações não salvas" : "Tudo salvo."}
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1 md:flex-none" disabled={!dirty || submitting} onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="brand" className="flex-1 md:flex-none" disabled={!dirty || submitting || locked}>
          Salvar alterações
        </Button>
      </div>
    </CardFooter>
  )
}

// The finance settings, one card per subject (Pix, visibility, people, templates), each saving on its own; the audit has its own tab
export function FinanceSettings({ peladaId, finance, members, onTemplate }: FinanceSettingsProps) {
  const overview = finance.overview
  if (!overview) return null
  const settings = overview.settings
  const { manage, appointManagers } = overview.permissions
  return (
    <div className="flex min-w-0 flex-col gap-5">
      {manage && <PixCard peladaId={peladaId} finance={finance} settings={settings} />}
      {manage && <VisibilityCard peladaId={peladaId} finance={finance} settings={settings} />}
      {appointManagers && <ManagersCard peladaId={peladaId} finance={finance} settings={settings} members={members} />}
      {manage && (
        <FinanceSettingsSection
          id="finance-templates"
          title="Modelos de cobrança"
          description="Os valores que você costuma cobrar, para criar cobranças mais rápido."
        >
          <ItemGroup className="-mx-3">
            {overview.templates.map((template) => (
              <Item key={template.id ?? template.classification} variant="hover">
                <ItemContent>
                  <ItemTitle className="flex flex-wrap items-center gap-2">
                    {template.name}
                    {template.id === null && <Badge variant="outline">Sugestão</Badge>}
                  </ItemTitle>
                  <ItemDescription>
                    {financeClassificationLabel[template.classification]} ·{" "}
                    <span className="tabular-nums">
                      {formatFinanceMoney(sumFinanceAmounts(template.components.map((component) => component.amount)))}
                    </span>{" "}
                    por pessoa
                  </ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Button variant="ghost" size="sm" disabled={!finance.writable} onClick={() => onTemplate(template)}>
                    Editar
                  </Button>
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
          <Button variant="outline" className="self-start" disabled={!finance.writable} onClick={() => onTemplate()}>
            <HugeiconsIcon icon={PlusSignIcon} className="size-[15px]" />
            Novo modelo
          </Button>
        </FinanceSettingsSection>
      )}
    </div>
  )
}

interface CardProps {
  peladaId: number
  finance: FinanceController
  settings: FinanceSettingsValues
}

// the settings PUT takes every field: a card sends its own values and the others as they are saved
const saved = (settings: FinanceSettingsValues) => ({
  visibility: settings.visibility,
  pixKey: settings.pixKey ?? "",
  pixRecipient: settings.pixRecipient ?? "",
  qrId: settings.qrId,
})

function PixCard({ peladaId, finance, settings }: CardProps) {
  const defaults = { pixKey: settings.pixKey ?? "", pixRecipient: settings.pixRecipient ?? "" }
  const form = useForm({ resolver: zodResolver(financePixSchema), defaultValues: defaults })

  async function upload(file: File) {
    try {
      await finance.mutate(
        JSON.stringify({ type: "qr", file: { name: file.name, size: file.size, modified: file.lastModified } }),
        "",
        (command) => api.uploadFinanceQr(peladaId, null, command, file),
      )
      toast.success("QR Code salvo")
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível enviar o QR Code"))
    }
  }

  async function removeQr() {
    try {
      const values = { ...saved(settings), qrId: null }
      await finance.mutate(JSON.stringify({ type: "settings", values }), "", (command) => api.saveFinanceSettings(peladaId, command, values))
      toast.success("QR Code removido")
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível remover o QR Code"))
    }
  }

  return (
    <FinanceSettingsSection
      id="finance-pix"
      title="Pix para receber"
      description="Usado nas novas cobranças. As cobranças já criadas mantêm o Pix com que foram criadas."
      onSubmit={form.handleSubmit(async (values) => {
        try {
          const next = { ...saved(settings), ...values }
          await finance.mutate(JSON.stringify({ type: "settings", values: next }), "", (command) => api.saveFinanceSettings(peladaId, command, next))
          form.reset(values)
          toast.success("Pix salvo")
        } catch (error) {
          applyServerErrors(form, error, "Não foi possível salvar o Pix")
        }
      })}
      footer={
        <FinanceSettingsFooter
          dirty={form.formState.isDirty}
          submitting={form.formState.isSubmitting}
          onCancel={() => form.reset(defaults)}
          locked={!finance.writable}
        />
      }
    >
      <FieldGroup>
        <FinanceInput control={form.control} name="pixKey" label="Chave Pix" placeholder="E-mail, telefone, CPF ou chave aleatória" />
        <FinanceInput control={form.control} name="pixRecipient" label="Nome de quem recebe" placeholder="Como aparece no app do banco" />
      </FieldGroup>
      <FinanceQrField peladaId={peladaId} qrId={settings.qrId} busy={finance.locked} onUpload={upload} onRemove={removeQr} />
      <SettingsRootError message={form.formState.errors.root?.message} />
    </FinanceSettingsSection>
  )
}

function VisibilityCard({ peladaId, finance, settings }: CardProps) {
  const defaults = { visibility: settings.visibility }
  const form = useForm({ resolver: zodResolver(financeVisibilitySchema), defaultValues: defaults })
  return (
    <FinanceSettingsSection
      id="finance-visibility"
      title="O que os membros veem"
      description="Os responsáveis financeiros sempre veem tudo."
      onSubmit={form.handleSubmit(async (values) => {
        try {
          const next = { ...saved(settings), ...values }
          await finance.mutate(JSON.stringify({ type: "settings", values: next }), "", (command) => api.saveFinanceSettings(peladaId, command, next))
          form.reset(values)
          toast.success("Visibilidade salva")
        } catch (error) {
          applyServerErrors(form, error, "Não foi possível salvar a visibilidade")
        }
      })}
      footer={
        <FinanceSettingsFooter
          dirty={form.formState.isDirty}
          submitting={form.formState.isSubmitting}
          onCancel={() => form.reset(defaults)}
          locked={!finance.writable}
        />
      }
    >
      <Controller
        control={form.control}
        name="visibility"
        render={({ field }) => (
          <RadioGroup value={field.value} onValueChange={field.onChange} className="gap-3" aria-label="Visibilidade do financeiro">
            {(Object.keys(VISIBILITY) as FinanceVisibility[]).map((value) => (
              <FieldLabel
                key={value}
                htmlFor={`finance-visibility-${value}`}
                className="flex w-full cursor-pointer items-start gap-3 rounded-inset border border-border/80 bg-card-elevated/40 p-4 font-normal transition-colors hover:bg-row-hover has-[[data-state=checked]]:border-brand/60 has-[[data-state=checked]]:bg-brand-muted"
              >
                <RadioGroupItem value={value} id={`finance-visibility-${value}`} className="mt-0.5" />
                <span className="flex flex-col gap-1">
                  <span className="font-medium text-foreground">{VISIBILITY[value].title}</span>
                  <span className="text-body-sm text-muted-foreground">{VISIBILITY[value].description}</span>
                </span>
              </FieldLabel>
            ))}
          </RadioGroup>
        )}
      />
      <SettingsRootError message={form.formState.errors.root?.message} />
    </FinanceSettingsSection>
  )
}

function ManagersCard({ peladaId, finance, settings, members }: CardProps & { members: PeladaMember[] }) {
  const defaults = { userIds: settings.managerIds }
  const form = useForm({ resolver: zodResolver(financeManagersSchema), defaultValues: defaults })
  // every member can be a responsável, admins included (being admin doesn't give access to the money);
  // the saved responsáveis first, so they are easy to untick; the order stays put while ticking
  const candidates = [...members].sort((a, b) => Number(settings.managerIds.includes(b.id)) - Number(settings.managerIds.includes(a.id)))
  // the member list is long: it opens on demand, with the current choice summarized above it
  const [open, setOpen] = useState(false)
  const userIds = useWatch({ control: form.control, name: "userIds" })
  const chosen = candidates.filter((member) => userIds.includes(member.id)).map((member) => member.username)
  return (
    <FinanceSettingsSection
      id="finance-managers"
      title="Responsáveis financeiros"
      description="Só eles criam cobranças, recebem, mexem no caixa e veem o histórico. Ser admin não dá acesso ao dinheiro: designe-se se for cuidar dele. Responsáveis também podem designar outros."
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await finance.mutate(JSON.stringify({ type: "managers", values }), "", (command) => api.saveFinanceManagers(peladaId, command, values.userIds))
          form.reset(values)
          toast.success("Responsáveis atualizados")
        } catch (error) {
          applyServerErrors(form, error, "Não foi possível salvar os responsáveis")
        }
      })}
      footer={
        <FinanceSettingsFooter
          dirty={form.formState.isDirty}
          submitting={form.formState.isSubmitting}
          onCancel={() => form.reset(defaults)}
          locked={!finance.writable}
        />
      }
    >
      <Collapsible open={open} onOpenChange={setOpen} className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-body">
            {chosen.length === 0 ? (
              <span className="text-muted-foreground">Nenhum responsável escolhido.</span>
            ) : (
              <>
                <span className="text-muted-foreground">{chosen.length === 1 ? "Responsável: " : `${chosen.length} responsáveis: `}</span>
                {chosen.join(", ")}
              </>
            )}
          </p>
          <CollapsibleTrigger asChild>
            <Button type="button" variant="outline" size="sm">
              {open ? "Recolher" : "Escolher responsáveis"}
              <HugeiconsIcon icon={ArrowDown01Icon} className={cn("transition-transform", open && "rotate-180")} />
            </Button>
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent>
          <Controller
            control={form.control}
            name="userIds"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FinanceMemberChecklist
                  idPrefix="finance-manager"
                  members={candidates}
                  selected={field.value}
                  onChange={field.onChange}
                  describe={(member) => (member.isAdmin ? "Admin" : "")}
                />
              </Field>
            )}
          />
        </CollapsibleContent>
        {/* outside the collapsible, so the "pick at least one" error shows with the list closed too */}
        <FieldError errors={[form.formState.errors.userIds]} />
      </Collapsible>
      <SettingsRootError message={form.formState.errors.root?.message} />
    </FinanceSettingsSection>
  )
}
