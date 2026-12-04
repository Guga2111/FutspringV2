import { Controller } from "react-hook-form"
import { HugeiconsIcon } from "@hugeicons/react"
import { Alert02Icon, CheckmarkCircle02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useImportFromMessage } from "@/components/daily/hooks/useImportFromMessage"
import type { ImportResolutionValues } from "@/schemas/daily"
import type { DailyDetail, PlayerDTO } from "@/types/daily"

type ImportPlayer = ImportResolutionValues["teams"][number]["players"][number]

const SKIP = "__skip__"

interface Props {
  daily: DailyDetail
  onClose: () => void
  onSuccess: (updated: DailyDetail) => void
}

interface ImportPlayerRowProps {
  player: ImportPlayer
  onChange: (player: ImportPlayer) => void
  error?: string
  members: PlayerDTO[]
  linkedIds: Set<number>
}

// One name of the message: linked (✓ member, change), skipped (Desfazer) or waiting for a member or "Ignorar".
// Keep rawName and the "Trocar jogador" button in the same parent row container.
function ImportPlayerRow({ player, onChange, error, members, linkedIds }: ImportPlayerRowProps) {
  const set = (matchedUserId: number | null, skipped: boolean) => onChange({ ...player, matchedUserId, skipped })

  return (
    <div className="flex min-h-9 flex-wrap items-center gap-2 rounded-xl px-2 py-1 text-body-sm transition-colors hover:bg-row-hover">
      <span className="w-24 shrink-0 truncate text-muted-foreground">{player.rawName}</span>
      <span className="flex w-16 shrink-0 items-center gap-1.5 text-caption tabular-nums text-muted-foreground">
        {player.totalGoals > 0 && <span className="font-medium text-highlight-text">{player.totalGoals}G</span>}
        {player.totalAssists > 0 && <span className="font-medium text-brand-text">{player.totalAssists}A</span>}
      </span>
      {player.matchedUserId !== null ? (
        <span className="flex items-center gap-1.5 text-caption font-medium text-foreground">
          <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-3.5 shrink-0 text-brand-text" aria-hidden />
          {members.find((m) => m.id === player.matchedUserId)?.username}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground hover:bg-card hover:text-foreground hover:no-underline"
            aria-label="Trocar jogador"
            onClick={() => set(null, false)}
          >
            <HugeiconsIcon icon={PencilEdit02Icon} className="size-3.5" aria-hidden />
          </Button>
        </span>
      ) : player.skipped ? (
        <span className="flex items-center gap-2 text-caption text-muted-foreground">
          Ignorado
          <Button type="button" variant="ghost" size="sm" className="h-auto px-0 py-0 text-caption text-foreground" onClick={() => set(null, false)}>
            Desfazer
          </Button>
        </span>
      ) : (
        <span className="flex items-center gap-1.5">
          <HugeiconsIcon icon={Alert02Icon} className="size-3.5 shrink-0 text-destructive-soft" aria-hidden />
          <Select onValueChange={(value) => (value === SKIP ? set(null, true) : set(Number(value), false))}>
            <SelectTrigger
              className="h-8 w-44 text-caption"
              aria-label={`Jogador para ${player.rawName}`}
              aria-invalid={error !== undefined}
            >
              <SelectValue placeholder="Selecionar jogador..." />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {members
                  .filter((m) => !linkedIds.has(m.id))
                  .map((m) => (
                    <SelectItem key={m.id} value={String(m.id)}>
                      {m.username}
                    </SelectItem>
                  ))}
                <SelectItem value={SKIP}>Ignorar jogador</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </span>
      )}
      {error && <FieldError className="w-full text-caption">{error}</FieldError>}
    </div>
  )
}

export default function ImportFromMessageModal({ daily, onClose, onSuccess }: Props) {
  const { step, back, parsed, members, linkedIds, messageForm, resolutionForm, analyze, submit } = useImportFromMessage(
    daily,
    onSuccess,
  )
  const submitting = resolutionForm.formState.isSubmitting
  const rootError = resolutionForm.formState.errors.root

  return (
    <ResponsiveDialog open onOpenChange={(open) => !open && !submitting && onClose()}>
      <ResponsiveDialogContent restoreFocus className="flex max-h-[90vh] max-w-2xl flex-col">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle className="text-heading font-medium">Importar da mensagem</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {step === 1 ? "Passo 1 de 2: cole a mensagem" : "Passo 2 de 2: confirme os jogadores"}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {step === 1 || !parsed ? (
            <form id="import-message" onSubmit={analyze} noValidate>
              <Controller
                name="message"
                control={messageForm.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="session-message" className="font-normal text-muted-foreground">
                      Cole a mensagem do WhatsApp com os times, jogadores e resultados.
                    </FieldLabel>
                    <Textarea
                      {...field}
                      id="session-message"
                      className="h-64 resize-none font-mono"
                      placeholder={"Azul 🔵\n\nLeal⚽️⚽️⚽️🅰️\nSouto ⚽️🅰️\nFerraz\n\nBranco ⚪️\n\nPedrão ⚽️\n\nAzul 2 x 0 Branco"}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </form>
          ) : (
            <form id="import-resolution" onSubmit={submit} noValidate className="flex flex-col gap-4">
              {parsed.teams.map((team, teamIdx) => (
                <Card key={team.colorName} variant="inset" tone="neutral" className="flex flex-col gap-2 p-3.5">
                  <div className="flex items-center gap-2 px-2">
                    <span
                      className="inline-block size-3 shrink-0 rounded-full border border-team-dot-border"
                      style={{ backgroundColor: team.colorHex }}
                      aria-hidden
                    />
                    <span className="text-body font-semibold">{team.colorName}</span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {team.players.map((_, playerIdx) => (
                      <Controller
                        // the parsed names have no id; the list is fixed until the message is parsed again
                        key={`${team.colorName}-${playerIdx}`}
                        name={`teams.${teamIdx}.players.${playerIdx}`}
                        control={resolutionForm.control}
                        render={({ field, fieldState }) => (
                          <ImportPlayerRow
                            player={field.value}
                            onChange={field.onChange}
                            error={fieldState.error?.message}
                            members={members}
                            linkedIds={linkedIds}
                          />
                        )}
                      />
                    ))}
                  </div>
                </Card>
              ))}

              <div className="flex flex-col gap-2">
                <p className="text-label text-muted-foreground">Resultados</p>
                {parsed.matches.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {parsed.matches.map((m, i) => (
                      <Badge key={`${i}-${m.team1ColorName}-${m.team2ColorName}`} variant="secondary" className="tabular-nums">
                        {m.team1ColorName} {m.team1Score} × {m.team2Score} {m.team2ColorName}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="flex items-center gap-1.5 text-caption text-muted-foreground">
                    <HugeiconsIcon icon={Alert02Icon} className="size-3.5 shrink-0" aria-hidden />
                    Nenhum resultado encontrado na mensagem. Você pode lançar os resultados depois.
                  </p>
                )}
              </div>

              {rootError && (
                <Alert variant="destructive">
                  <AlertDescription>{rootError.message}</AlertDescription>
                </Alert>
              )}
            </form>
          )}
        </div>

        <ResponsiveDialogFooter className="gap-2 sm:justify-between">
          <div>
            {step === 2 && (
              <Button type="button" variant="outline" onClick={back} disabled={submitting} className="w-full sm:w-auto">
                Voltar
              </Button>
            )}
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            {step === 1 ? (
              <Button type="submit" form="import-message" variant="brand">
                Analisar mensagem
              </Button>
            ) : (
              <Button type="submit" form="import-resolution" variant="brand" disabled={submitting}>
                {submitting ? "Importando..." : "Confirmar e importar"}
              </Button>
            )}
          </div>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
