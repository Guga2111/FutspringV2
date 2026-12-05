import type { RankingDTO } from "@/types/daily"

// How a position in a table is shown in the attendance ranking and the live and final league tables: the podium
// as "1º" in gold / silver / bronze, the rest as a plain number. The pelada ranking has its own podium above the
// table, so its table shows every position the same way
const MEDALS = ["text-gold", "text-silver", "text-bronze"] as const

export interface RankStyle {
  label: string
  className: string
}

// onPodium is false when the top positions earned nothing yet (attendance with no session played)
export function rankStyle(position: number, onPodium = true): RankStyle {
  if (onPodium && position >= 1 && position <= MEDALS.length) {
    return { label: `${position}º`, className: `font-bold ${MEDALS[position - 1]}` }
  }
  return { label: String(position), className: "text-subtle-foreground" }
}

export type RankingCol = "matchesPlayed" | "wins" | "goals" | "assists"
export type SortDir = "asc" | "desc"

// The pelada ranking's stat columns, in table order (J V G A)
export const RANKING_COLUMNS: { col: RankingCol; short: string; label: string; unit: [string, string] }[] = [
  { col: "matchesPlayed", short: "J", label: "Jogos", unit: ["jogo", "jogos"] },
  { col: "wins", short: "V", label: "Vitórias", unit: ["vitória", "vitórias"] },
  { col: "goals", short: "G", label: "Gols", unit: ["gol", "gols"] },
  { col: "assists", short: "A", label: "Assistências", unit: ["assistência", "assistências"] },
]

function column(col: RankingCol) {
  return RANKING_COLUMNS.find((c) => c.col === col) ?? RANKING_COLUMNS[0]
}

// By one stat; ties keep the order the API sent (the sort is stable)
export function sortRanking(rows: RankingDTO[], col: RankingCol, dir: SortDir): RankingDTO[] {
  return [...rows].sort((a, b) => (dir === "desc" ? b[col] - a[col] : a[col] - b[col]))
}

// Clicking the sorted column flips it; another column starts from the highest
export function nextSort(current: { col: RankingCol; dir: SortDir }, col: RankingCol): { col: RankingCol; dir: SortDir } {
  return current.col === col ? { col, dir: current.dir === "desc" ? "asc" : "desc" } : { col, dir: "desc" }
}

// The three best in the sorted stat, whatever the direction of the table
export function rankingPodium(rows: RankingDTO[], col: RankingCol): RankingDTO[] {
  return sortRanking(rows, col, "desc").slice(0, 3)
}

// "gol" for one, "gols" otherwise
export function statUnit(col: RankingCol, value: number): string {
  const [one, many] = column(col).unit
  return value === 1 ? one : many
}

// The ranking's subtitle: "12 classificados, ordenados por gols"
export function rankingSummary(count: number, col: RankingCol, dir: SortDir): string {
  const players = `${count} ${count === 1 ? "classificado" : "classificados"}`
  const order = `ordenados por ${column(col).label.toLowerCase()}`
  return `${players}, ${order}${dir === "asc" ? ", do menor para o maior" : ""}`
}
