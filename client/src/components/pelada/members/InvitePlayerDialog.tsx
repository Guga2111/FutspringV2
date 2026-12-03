import { useState } from "react"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { toast } from "sonner"
import { invitePlayer } from "@/api/invitations"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { SearchInput } from "@/components/ui/search-input"
import { getErrorMessage } from "@/lib/errors"
import { getPositionLabel, type PublicUser } from "@/types/user"
import { MIN_SEARCH_LENGTH, useUserSearch } from "@/components/pelada/hooks/useUserSearch"

export function InvitePlayerDialog({
  peladaId,
  existingMemberIds,
  onClose,
  onInvited,
}: {
  peladaId: number
  existingMemberIds: Set<number>
  onClose: () => void
  onInvited: () => void
}) {
  const [query, setQuery] = useState("")
  const [adding, setAdding] = useState<number | null>(null)
  const { users, searching, failed, tooShort } = useUserSearch(query)

  async function handleAdd(user: PublicUser) {
    setAdding(user.id)
    try {
      await invitePlayer(peladaId, { userId: user.id })
      toast.success(`Convite enviado para ${user.username}`)
      onInvited()
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível enviar o convite"))
    } finally {
      setAdding(null)
    }
  }

  return (
    <ResponsiveDialog open onOpenChange={(open) => !open && onClose()}>
      <ResponsiveDialogContent restoreFocus className="max-w-md">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle className="text-heading font-medium">Convidar jogador</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>Busque pelo nome de usuário ou pelo e-mail completo.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <SearchInput
          aria-label="Buscar jogador"
          placeholder="Nome ou e-mail completo"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="max-h-64 overflow-y-auto">
          {tooShort && (
            <p className="py-2 text-sm text-muted-foreground">Digite pelo menos {MIN_SEARCH_LENGTH} caracteres.</p>
          )}
          {searching && <p className="py-2 text-sm text-muted-foreground">Buscando...</p>}
          {failed && <p className="py-2 text-sm text-destructive">Não foi possível buscar agora.</p>}
          {users.length > 0 && (
            <ItemGroup aria-label="Jogadores encontrados" className="px-1">
              {users.map((user) => {
                const alreadyMember = existingMemberIds.has(user.id)
                const position = getPositionLabel(user.position)
                return (
                  <Item key={user.id} variant="hover">
                    <ItemMedia>
                      <PlayerAvatar userId={user.id} username={user.username} image={user.image} className="size-8 text-caption" />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle className="break-words">{user.username}</ItemTitle>
                      {position && <ItemDescription>{position}</ItemDescription>}
                    </ItemContent>
                    <ItemActions>
                      {alreadyMember ? (
                        <Badge variant="secondary">Membro</Badge>
                      ) : (
                        <Button size="sm" variant="brand" disabled={adding !== null} onClick={() => handleAdd(user)}>
                          {adding === user.id ? "Enviando..." : "Convidar"}
                        </Button>
                      )}
                    </ItemActions>
                  </Item>
                )
              })}
            </ItemGroup>
          )}
          {!searching && !failed && !tooShort && query.trim() && users.length === 0 && (
            <p className="py-4 text-center text-sm text-muted-foreground">Nenhum usuário encontrado</p>
          )}
        </div>
        <ResponsiveDialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Fechar
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
