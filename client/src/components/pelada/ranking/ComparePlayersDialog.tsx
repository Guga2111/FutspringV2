import { useState } from "react"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { Card } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { ComparablePlayerStatsCard } from "@/components/pelada/ranking/ComparablePlayerStatsCard"
import { useComparePlayers } from "@/components/pelada/hooks/useComparePlayers"
import type { PeladaMember } from "@/types/pelada"

interface ComparePlayersDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  peladaId: number
  seasonId: number
  members: PeladaMember[]
}

export function ComparePlayersDialog({ open, onOpenChange, peladaId, seasonId, members }: ComparePlayersDialogProps) {
  const [playerAId, setPlayerAId] = useState<number | null>(null)
  const [playerBId, setPlayerBId] = useState<number | null>(null)
  const { loading, error, playerA, playerB } = useComparePlayers(peladaId, playerAId, playerBId, seasonId)

  // Start empty the next time the dialog opens
  function handleOpenChange(next: boolean) {
    if (!next) {
      setPlayerAId(null)
      setPlayerBId(null)
    }
    onOpenChange(next)
  }

  const selected = (playerAId !== null ? 1 : 0) + (playerBId !== null ? 1 : 0)

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogContent restoreFocus className="max-h-[90vh] max-w-xl overflow-y-auto">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle className="text-heading font-medium">Comparar jogadores</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>Números de cada um nesta pelada, lado a lado.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <div className="grid grid-cols-2 gap-3">
          <PlayerSelect
            label="Jogador A"
            value={playerAId}
            members={members.filter((m) => m.id !== playerBId)}
            onChange={setPlayerAId}
          />
          <PlayerSelect
            label="Jogador B"
            value={playerBId}
            members={members.filter((m) => m.id !== playerAId)}
            onChange={setPlayerBId}
          />
        </div>

        {selected < 2 ? (
          <p className="py-6 text-center text-body-sm text-muted-foreground">
            {selected === 0 ? "Selecione dois jogadores para comparar." : "Selecione o segundo jogador."}
          </p>
        ) : loading ? (
          <CompareSkeleton />
        ) : error || !playerA || !playerB ? (
          <p className="py-6 text-center text-body-sm text-muted-foreground">
            Não foi possível carregar a comparação. Escolha os jogadores de novo.
          </p>
        ) : (
          <ComparablePlayerStatsCard playerA={playerA} playerB={playerB} />
        )}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function PlayerSelect({
  label,
  value,
  members,
  onChange,
}: {
  label: string
  value: number | null
  members: PeladaMember[]
  onChange: (id: number) => void
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-label text-muted-foreground">{label}</span>
      <Select value={value?.toString() ?? ""} onValueChange={(v) => onChange(Number(v))}>
        <SelectTrigger aria-label={label}>
          <SelectValue placeholder="Selecionar..." />
        </SelectTrigger>
        <SelectContent>
          {members.map((m) => (
            <SelectItem key={m.id} value={m.id.toString()}>
              {m.username}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function CompareSkeleton() {
  return (
    <Card variant="inset" className="flex flex-col gap-5 p-4">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        {[0, 1].map((i) => (
          <div key={i} className={i === 0 ? "col-start-1 flex flex-col items-center gap-2" : "col-start-3 flex flex-col items-center gap-2"}>
            <Skeleton className="size-16 rounded-full" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-6 w-full" />
        ))}
      </div>
    </Card>
  )
}
