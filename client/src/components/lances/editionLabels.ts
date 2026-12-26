import { format } from "date-fns"
import type { LancesEdition } from "@/types/pelada"
import { parseLocalDate } from "@/utils/dates"

function editionYear(date: string) {
  return date.slice(0, 4)
}

export function editionYears(edition: Pick<LancesEdition, "startsOn" | "endsOn">) {
  const firstYear = editionYear(edition.startsOn)
  const lastYear = editionYear(edition.endsOn)
  return firstYear === lastYear ? firstYear : `${firstYear}–${lastYear}`
}

export function editionLabel(edition: LancesEdition) {
  return edition.title || `Temporada ${editionYears(edition)}`
}

export function editionPeriod(edition: LancesEdition) {
  return `${format(parseLocalDate(edition.startsOn), "dd/MM/yyyy")} a ${format(parseLocalDate(edition.endsOn), "dd/MM/yyyy")}`
}
