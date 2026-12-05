import { useLayoutEffect } from "react"
import { useLocation } from "react-router-dom"
import { appScrollContainer } from "@/lib/appScroll"

export default function ScrollToTop() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    const container = appScrollContainer()
    if (container) container.scrollTo(0, 0)
    else window.scrollTo(0, 0)
  }, [pathname])
  return null
}
