import { useEffect } from "react"
import { useLocation } from "react-router-dom"

// A settings deep link opens once its content is ready. On desktop the nearest scroller is the app frame
// (its scroll padding clears AppHeader). On mobile the card's scroll margin clears MobileHeader.
export function useScrollToHash(ready: boolean) {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!ready || !hash) return
    let id: string
    try {
      id = decodeURIComponent(hash.slice(1))
    } catch {
      return
    }
    const frame = requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ block: "start" })
    })
    return () => cancelAnimationFrame(frame)
  }, [ready, pathname, hash])
}
