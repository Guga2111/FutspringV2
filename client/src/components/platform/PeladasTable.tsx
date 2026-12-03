import { Link } from "react-router-dom"
import type { ReactNode } from "react"
import { Badge } from "@/components/ui/badge"
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { SubscriptionStatusBadge } from "@/components/platform/SubscriptionStatusBadge"
import type { PlatformPeladaItem } from "@/types/platform"
import { formatBillingDate, formatIsoDate } from "@/utils/platform"

const validity = (item: PlatformPeladaItem) => (item.validUntil ? formatBillingDate(item.validUntil) : "—")
const lastSession = (item: PlatformPeladaItem) => (item.lastSessionDate ? formatIsoDate(item.lastSessionDate) : "Nenhuma")

interface Column {
  header: string
  className?: string
  cell: (item: PlatformPeladaItem) => ReactNode
}

const columns: Column[] = [
  {
    header: "Pelada",
    className: "pl-4",
    cell: (item) => (
      <Link to={`/admin/peladas/${item.id}`} className="rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {item.name}
        {item.founder && <span className="ml-1.5 text-caption text-muted-foreground">· Fundadora</span>}
      </Link>
    ),
  },
  { header: "Criador", className: "w-[16%]", cell: (item) => <span className="text-muted-foreground">{item.creator.username}</span> },
  { header: "Membros", className: "w-20 text-center", cell: (item) => <span className="tabular-nums">{item.memberCount}</span> },
  {
    header: "Estado",
    className: "w-[22%]",
    cell: (item) => (
      <span className="flex flex-wrap items-center gap-1.5">
        <SubscriptionStatusBadge status={item.status} />
        {item.pixClaimedAt && <Badge variant="status" tone="warning">Pix informado</Badge>}
      </span>
    ),
  },
  { header: "Validade", className: "w-28", cell: (item) => <span className="tabular-nums">{validity(item)}</span> },
  { header: "Última sessão", className: "w-28 pr-4", cell: (item) => <span className="tabular-nums text-muted-foreground">{lastSession(item)}</span> },
]

// The page of peladas (sorted and paged by the server): a table from md, link rows below
export function PeladasTable({ items }: { items: PlatformPeladaItem[] }) {
  return (
    <Card className="min-w-0 p-2 md:p-0">
      <Table variant="ranking" aria-label="Peladas da plataforma" className="hidden min-w-[720px] md:table">
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column.header} scope="col" className={column.className}>{column.header}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              {columns.map((column) => (
                <TableCell key={column.header} className={`break-words ${column.className ?? ""}`}>{column.cell(item)}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ItemGroup className="md:hidden">
        {items.map((item) => (
          <div role="listitem" key={item.id}>
            <Item asChild variant="hover">
              <Link to={`/admin/peladas/${item.id}`}>
                <ItemContent>
                  <ItemTitle className="break-words">{item.name}</ItemTitle>
                  <ItemDescription className="break-words">
                    {item.creator.username} · {item.memberCount} membros · validade {validity(item)}
                  </ItemDescription>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <SubscriptionStatusBadge status={item.status} />
                    {item.pixClaimedAt && <Badge variant="status" tone="warning">Pix informado</Badge>}
                  </div>
                </ItemContent>
              </Link>
            </Item>
          </div>
        ))}
      </ItemGroup>
    </Card>
  )
}
