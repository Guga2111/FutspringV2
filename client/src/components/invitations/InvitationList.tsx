import { HugeiconsIcon } from "@hugeicons/react"
import { MoreHorizontalIcon } from "@hugeicons/core-free-icons"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { invitationStatusLabel, invitationStatusTone, type Invitation } from "@/types/invitation"
import { formatInvitationDate, invitationTimeLabel } from "@/utils/invitations"

interface InvitationListProps {
  items: Invitation[]
  now: Date
  // pending rows only; history rows have no actions
  onCancel?: (invitation: Invitation) => void
  disabled?: boolean
}

function StatusBadge({ invitation }: { invitation: Invitation }) {
  return (
    <Badge variant="status" tone={invitationStatusTone[invitation.status]}>
      {invitationStatusLabel[invitation.status]}
    </Badge>
  )
}

function RowMenu({ invitation, onCancel, disabled }: { invitation: Invitation; onCancel: (i: Invitation) => void; disabled?: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" disabled={disabled} aria-label={`Ações do convite de ${invitation.recipient.username}`}>
          <HugeiconsIcon icon={MoreHorizontalIcon} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem className="text-destructive-soft focus:text-destructive-soft" onSelect={() => onCancel(invitation)}>
          Cancelar convite
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function InvitationList({ items, now, onCancel, disabled }: InvitationListProps) {
  return (
    <ItemGroup>
      {items.map((invitation) => {
        const { recipient, sender } = invitation
        return (
          <Item variant="hover" key={invitation.id} className="sm:gap-4">
            <ItemMedia>
              <PlayerAvatar userId={recipient.id} username={recipient.username} image={recipient.image} deleted={recipient.isDeleted} className="size-10 text-caption" />
            </ItemMedia>
            <ItemContent>
              <ItemTitle className="break-words">{recipient.username}</ItemTitle>
              <ItemDescription className="break-words">
                Por {sender.username} · {invitationTimeLabel(invitation, now).toLowerCase()}
              </ItemDescription>
            </ItemContent>
            <ItemActions className="flex-wrap justify-end gap-1.5">
              <time dateTime={invitation.createdAt} className="mr-2 hidden text-caption tabular-nums text-muted-foreground md:inline">
                {formatInvitationDate(invitation.createdAt)}
              </time>
              <StatusBadge invitation={invitation} />
              {onCancel && invitation.status === "PENDING" && (
                <RowMenu invitation={invitation} onCancel={onCancel} disabled={disabled} />
              )}
            </ItemActions>
          </Item>
        )
      })}
    </ItemGroup>
  )
}
