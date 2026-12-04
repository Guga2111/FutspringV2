import { useCallback, useEffect, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowHorizontalIcon, CalendarAdd01Icon, HistoryIcon, Home01Icon, Tick02Icon, UserAdd01Icon, UserIcon, UserMinus01Icon } from "@hugeicons/core-free-icons"
import { useNavigate } from "react-router-dom"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"
import { RemovePlayerDialog } from "@/components/pelada/ranking/RemovePlayerDialog"
import type { RankingActions } from "@/components/pelada/ranking/RankingHeader"
import { MOD_KEY } from "@/lib/keyboard"
import type { PeladaMember } from "@/types/pelada"

const mod = MOD_KEY

interface RankingCommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  actions: RankingActions
  members: PeladaMember[]
  creatorId: number | null
  isAdmin: boolean
  onCreateSession?: () => void
  onInvitePlayer?: () => void
  onRemovePlayer?: (member: PeladaMember) => void
}

// ⌘K on the Ranking page: the ranking's actions, the admin's shortcuts and the members' profiles.
// Its keyboard shortcuts only listen while the page is open; ⌘J / ⌘I / ⌘P… while the palette is open
export function RankingCommandPalette({
  open,
  onOpenChange,
  actions,
  members,
  creatorId,
  isAdmin,
  onCreateSession,
  onInvitePlayer,
  onRemovePlayer,
}: RankingCommandPaletteProps) {
  const navigate = useNavigate()
  const [removeOpen, setRemoveOpen] = useState(false)

  // close the palette first; the next dialog opens on the following frame, after the palette gave the focus back
  const run = useCallback((fn: () => void) => {
    onOpenChange(false)
    requestAnimationFrame(fn)
  }, [onOpenChange])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [open, onOpenChange])

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return
      switch (e.key.toLowerCase()) {
        case "j":
          e.preventDefault()
          run(actions.compare)
          break
        case "i":
          e.preventDefault()
          run(actions.history)
          break
        case "p":
          e.preventDefault()
          run(actions.attendance)
          break
        case "a":
          if (isAdmin && onInvitePlayer) { e.preventDefault(); run(onInvitePlayer) }
          break
        case "r":
          if (isAdmin && onRemovePlayer) { e.preventDefault(); run(() => setRemoveOpen(true)) }
          break
        case "e":
          if (isAdmin && onCreateSession) { e.preventDefault(); run(onCreateSession) }
          break
        case "h":
          e.preventDefault()
          run(() => navigate("/home"))
          break
      }
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [open, run, actions, isAdmin, onInvitePlayer, onRemovePlayer, onCreateSession, navigate])

  return (
    <>
      <CommandDialog open={open} onOpenChange={onOpenChange}>
        <CommandInput placeholder="Digite um comando ou pesquise..." />
        <CommandList>
          <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>

          <CommandGroup heading="Jogadores">
            <CommandItem onSelect={() => run(actions.compare)}>
              <HugeiconsIcon icon={ArrowHorizontalIcon} />
              Comparar jogadores
              <CommandShortcut>{mod}J</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => run(actions.history)}>
              <HugeiconsIcon icon={HistoryIcon} />
              Histórico do jogador
              <CommandShortcut>{mod}I</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => run(actions.attendance)}>
              <HugeiconsIcon icon={Tick02Icon} />
              Ranking de presença
              <CommandShortcut>{mod}P</CommandShortcut>
            </CommandItem>
            {isAdmin && onInvitePlayer && (
              <CommandItem onSelect={() => run(onInvitePlayer)}>
                <HugeiconsIcon icon={UserAdd01Icon} />
                Convidar jogador
                <CommandShortcut>{mod}A</CommandShortcut>
              </CommandItem>
            )}
            {isAdmin && onRemovePlayer && (
              <CommandItem
                onSelect={() => run(() => setRemoveOpen(true))}
                className="text-destructive data-[selected=true]:text-destructive"
              >
                <HugeiconsIcon icon={UserMinus01Icon} />
                Remover jogador
                <CommandShortcut className="text-destructive">{mod}R</CommandShortcut>
              </CommandItem>
            )}
          </CommandGroup>

          {isAdmin && onCreateSession && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Sessões">
                <CommandItem onSelect={() => run(onCreateSession)}>
                  <HugeiconsIcon icon={CalendarAdd01Icon} />
                  Nova sessão
                  <CommandShortcut>{mod}E</CommandShortcut>
                </CommandItem>
              </CommandGroup>
            </>
          )}

          <CommandSeparator />
          <CommandGroup heading="Perfis">
            {members.map((m) => (
              <CommandItem key={m.id} onSelect={() => run(() => navigate(`/profile/${m.id}`))}>
                <HugeiconsIcon icon={UserIcon} />
                {m.username}
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />
          <CommandGroup heading="Navegação">
            <CommandItem onSelect={() => run(() => navigate("/home"))}>
              <HugeiconsIcon icon={Home01Icon} />
              Início
              <CommandShortcut>{mod}H</CommandShortcut>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>

      {onRemovePlayer && (
        <RemovePlayerDialog
          open={removeOpen}
          onOpenChange={setRemoveOpen}
          members={members.filter((m) => m.id !== creatorId)}
          onConfirm={(member) => {
            setRemoveOpen(false)
            onRemovePlayer(member)
          }}
        />
      )}
    </>
  )
}
