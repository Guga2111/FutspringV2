import { useContext, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { HeaderSlotsContext } from "@/components/layout/header/header-slots"

export function HeaderSlot({ slot, children }: { slot: "context" | "areas" | "settings"; children: ReactNode }) {
  const target = useContext(HeaderSlotsContext)?.[slot]
  return target ? createPortal(children, target) : null
}
