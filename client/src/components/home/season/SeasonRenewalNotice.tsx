import { useId, useState } from "react"
import { format } from "date-fns"
import { Calendar03Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { getErrorMessage, getErrorStatus } from "@/lib/errors"
import type { PeladaResponse, PeladaSeasonRenewal } from "@/types/pelada"
import { parseLocalDate } from "@/utils/dates"
import { SeasonRenewalDialog } from "@/components/home/season/SeasonRenewalDialog"
import { useSeasonRenewal } from "@/components/home/season/useSeasonRenewal"

export function SeasonRenewalNotice({ pelada, renewal }: { pelada: PeladaResponse; renewal: PeladaSeasonRenewal }) {
  const titleId = useId()
  const [open, setOpen] = useState(false)
  const { pending, save, refreshConflict } = useSeasonRenewal(pelada.id)
  const { seasonId, revision, confirmed, startsOn, endsOn } = renewal
  const writable = pelada.subscription?.writable !== false

  async function confirm() {
    try {
      await save({ seasonId, revision, startsOn, endsOn })
    } catch (error) {
      if (getErrorStatus(error) === 409) {
        await refreshConflict(error)
      } else {
        toast.error(getErrorMessage(error, "Não foi possível confirmar o período."))
      }
    }
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-1 py-1">
      <div className="flex min-w-0 items-center gap-3">
        <HugeiconsIcon icon={confirmed ? Tick02Icon : Calendar03Icon} className="size-5 shrink-0 text-brand" aria-hidden />
        <div className="min-w-0">
          <h2 id={titleId} className="break-words text-body-sm font-semibold">
            {confirmed ? "Período confirmado" : "Próxima temporada"} · {pelada.name}
          </h2>
          <p className="text-body-sm tabular-nums text-muted-foreground">
            {format(parseLocalDate(startsOn), "dd/MM/yyyy")} a {format(parseLocalDate(endsOn), "dd/MM/yyyy")}
          </p>
        </div>
      </div>
      {writable && (
        <div className="flex flex-wrap items-center gap-2">
          {!confirmed && (
            <Button size="sm" variant="brand" onClick={confirm} disabled={pending}>
              <HugeiconsIcon icon={Tick02Icon} data-icon="inline-start" aria-hidden />
              {pending && !open ? "Confirmando…" : "Confirmar datas"}
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)} disabled={pending}>
            Alterar datas
          </Button>
        </div>
      )}
      {open && (
        <SeasonRenewalDialog
          key={`${seasonId}:${revision}`}
          renewal={renewal}
          pending={pending}
          onOpenChange={setOpen}
          onSave={save}
          onConflict={async (error) => {
            setOpen(false)
            await refreshConflict(error)
          }}
        />
      )}
    </section>
  )
}
