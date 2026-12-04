import { useEffect, useRef } from "react"
import { appScrollContainer } from "@/lib/appScroll"

export function useScrollGlass() {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const header = ref.current
    if (!header) return
    const scroller = appScrollContainer()
    const target = scroller ?? window
    const update = () => {
      const scrolled = (scroller?.scrollTop ?? window.scrollY) > 8
      if (header.hasAttribute("data-scrolled") !== scrolled) header.toggleAttribute("data-scrolled", scrolled)
    }
    update()
    target.addEventListener("scroll", update, { passive: true })
    return () => target.removeEventListener("scroll", update)
  }, [])

  return ref
}
