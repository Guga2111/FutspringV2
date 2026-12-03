import { createContext } from "react"

export const HeaderSlotsContext = createContext<{
  context: HTMLElement | null
  areas: HTMLElement | null
  settings: HTMLElement | null
} | null>(null)
