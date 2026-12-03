import { PlayerAvatar } from "@/components/PlayerAvatar"
import { Card } from "@/components/ui/card"
import type { PublicUser } from "@/types/user"

// Who invited and when, under an invitation's pelada (the invitation page)
export function InvitationDetails({ sender, rows }: { sender: PublicUser; rows: { label: string; value: string }[] }) {
  return (
    <Card variant="inset" tone="neutral" className="p-4">
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <dt className="text-label text-muted-foreground">Convidado por</dt>
          <dd className="flex items-center gap-2 text-body font-medium text-foreground">
            <PlayerAvatar
              userId={sender.id}
              username={sender.username}
              image={sender.image}
              deleted={sender.isDeleted}
              className="size-7 text-caption"
            />
            {sender.username}
          </dd>
        </div>
        {rows.map((row) => (
          <div key={row.label} className="flex flex-col gap-1">
            <dt className="text-label text-muted-foreground">{row.label}</dt>
            <dd className="text-body font-medium tabular-nums text-foreground">{row.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
