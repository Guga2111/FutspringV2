import { Link, useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { CalendarCheckIn01Icon, CalendarRemove01Icon, Delete02Icon, MoreHorizontalIcon, ShieldCheckIcon, ShieldOffIcon, StarIcon, UserIcon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { Item, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { StarRow } from "@/components/StarRow"
import { cn } from "@/lib/utils"
import { PositionBadge } from "@/components/PositionBadge"
import type { PeladaMember } from "@/types/pelada"

export interface MemberStats {
  matchesPlayed: number
  goals: number
  assists: number
}

interface MemberRowProps {
  member: PeladaMember
  stats: MemberStats
  // admin/remove actions (not on the creator's row)
  canManage: boolean
  // any admin sets any member's stars, the creator's and their own included
  canSetStars: boolean
  isToggling: boolean
  // dimmed and inert while a removal or a bulk request on this member runs
  isRemoving: boolean
  // "Limite atingido (8/8)" when no more mensalistas fit; null when this member can be made one
  mensalistaLimitHint: string | null
  onToggleAdmin: () => void
  onRemove: () => void
  onSetStars: () => void
  onToggleMensalista: () => void
  // selection mode (bulk actions): checkbox, the whole row toggles it and the ⋯ menu is hidden
  selectable?: boolean
  selected?: boolean
  onToggleSelected?: () => void
}

export function MemberRow({
  member,
  stats,
  canManage,
  canSetStars,
  isToggling,
  isRemoving,
  mensalistaLimitHint,
  onToggleAdmin,
  onRemove,
  onSetStars,
  onToggleMensalista,
  selectable = false,
  selected = false,
  onToggleSelected,
}: MemberRowProps) {
  const navigate = useNavigate()

  return (
    <Item
      variant="hover"
      aria-busy={isRemoving}
      onClick={selectable && !isRemoving ? onToggleSelected : undefined}
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1 md:grid-cols-[minmax(0,1fr)_auto_auto]",
        selectable && "cursor-pointer select-none",
        selected && "bg-brand-muted",
        isRemoving && "pointer-events-none opacity-50",
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {selectable && (
          <Checkbox
            checked={selected}
            disabled={isRemoving}
            onCheckedChange={onToggleSelected}
            onClick={(event) => event.stopPropagation()}
            aria-label={`Selecionar ${member.username}`}
            className="shrink-0"
          />
        )}
        <ItemMedia>
          <PlayerAvatar userId={member.id} username={member.username} image={member.image} className="size-10 text-body-sm" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            {selectable || isRemoving ? (
              <span className="min-w-0 break-words">{member.username}</span>
            ) : (
              <Link to={`/profile/${member.id}`} className="min-w-0 break-words rounded-sm hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {member.username}
              </Link>
            )}
            {member.isAdmin && (
              <Badge variant="status">
                <HugeiconsIcon icon={ShieldCheckIcon} aria-hidden />
                Admin
              </Badge>
            )}
          </ItemTitle>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <StarRow stars={member.stars} />
            <PositionBadge position={member.position} />
          </div>
        </ItemContent>
      </div>
      <dl className="col-span-2 row-start-2 ml-[50px] flex flex-wrap gap-x-4 text-caption text-muted-foreground md:col-span-1 md:col-start-2 md:row-start-1 md:ml-0 md:grid md:grid-cols-3 md:gap-2">
        {(
          [
            ["Jogos", stats.matchesPlayed],
            ["Gols", stats.goals],
            ["Assist.", stats.assists],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="flex flex-row-reverse gap-1 md:min-w-12 md:flex-col-reverse md:items-center md:gap-0">
            <dt>{label}</dt>
            <dd className="font-medium tabular-nums text-foreground md:text-stat">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="col-start-2 row-start-1 md:col-start-3">
        {!selectable && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Ações de ${member.username}`}
                disabled={isToggling || isRemoving}
                className="size-11 shrink-0 text-muted-foreground"
              >
                <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onSelect={() => navigate(`/profile/${member.id}`)}>
                <HugeiconsIcon icon={UserIcon} className="mr-2 size-4 text-muted-foreground" />
                Ver perfil
              </DropdownMenuItem>
              {canSetStars && (
                <DropdownMenuItem onSelect={onSetStars}>
                  <HugeiconsIcon icon={StarIcon} className="mr-2 size-4 text-muted-foreground" />
                  Definir estrelas
                </DropdownMenuItem>
              )}
              {canSetStars && (
                <DropdownMenuItem
                  onSelect={onToggleMensalista}
                  disabled={isToggling || (!member.isMensalista && mensalistaLimitHint !== null)}
                >
                  {member.isMensalista ? (
                    <HugeiconsIcon icon={CalendarRemove01Icon} className="mr-2 size-4 text-muted-foreground" />
                  ) : (
                    <HugeiconsIcon icon={CalendarCheckIn01Icon} className="mr-2 size-4 text-muted-foreground" />
                  )}
                  <span className="flex flex-col">
                    {member.isMensalista ? "Tornar diarista" : "Tornar mensalista"}
                    {!member.isMensalista && mensalistaLimitHint && (
                      <span className="text-xs text-muted-foreground">{mensalistaLimitHint}</span>
                    )}
                  </span>
                </DropdownMenuItem>
              )}
              {canManage && (
                <>
                  <DropdownMenuItem onSelect={onToggleAdmin} disabled={isToggling}>
                    {member.isAdmin ? (
                      <HugeiconsIcon icon={ShieldOffIcon} className="mr-2 size-4 text-muted-foreground" />
                    ) : (
                      <HugeiconsIcon icon={ShieldCheckIcon} className="mr-2 size-4 text-muted-foreground" />
                    )}
                    {member.isAdmin ? "Remover admin" : "Tornar admin"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-border" />
                  <DropdownMenuItem onSelect={onRemove} className="text-destructive focus:bg-destructive-muted focus:text-destructive">
                    <HugeiconsIcon icon={Delete02Icon} className="mr-2 size-4" />
                    Remover
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </Item>
  )
}
