export function appScrollContainer(): HTMLElement | null {
  return window.matchMedia("(min-width: 768px)").matches
    ? document.querySelector<HTMLElement>("[data-app-scroll]")
    : null
}
