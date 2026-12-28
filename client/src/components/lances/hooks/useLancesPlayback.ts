import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"

const reducedMotionQuery = "(prefers-reduced-motion: reduce)"

function subscribeToMotion(callback: () => void) {
  const query = window.matchMedia(reducedMotionQuery)
  query.addEventListener("change", callback)
  return () => query.removeEventListener("change", callback)
}

function prefersReducedMotion() {
  return window.matchMedia(reducedMotionQuery).matches
}

function subscribeToVisibility(callback: () => void) {
  document.addEventListener("visibilitychange", callback)
  return () => document.removeEventListener("visibilitychange", callback)
}

function isHidden() {
  return document.hidden
}

export function useLancesPlayback(initialStep: number, last: number, held: boolean, suspended: boolean, durations: number[]) {
  const [position, setPosition] = useState(initialStep)
  const [playing, setPlaying] = useState(false)
  const reducedMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion)
  const hidden = useSyncExternalStore(subscribeToVisibility, isHidden)
  const track = useRef<HTMLDivElement>(null)
  const clock = useRef<Animation | null>(null)
  const step = Math.min(position, last)
  const percent = (step / last) * 100
  const duration = durations[step]
  const paused = step === 0 || !playing || reducedMotion || hidden || held || suspended

  useLayoutEffect(() => {
    const indicator = track.current?.firstElementChild
    if (!indicator || step === 0 || step === last || reducedMotion) return
    const animation = indicator.animate(
      [percent, ((step + 1) / last) * 100].map((value) => ({ transform: `translateX(${value - 100}%)` })),
      { duration, fill: "both" },
    )
    animation.pause()
    clock.current = animation
    return () => {
      animation.onfinish = null
      animation.cancel()
      clock.current = null
    }
  }, [step, last, percent, duration, reducedMotion])

  useLayoutEffect(() => {
    const animation = clock.current
    if (!animation) return
    if (paused) {
      animation.onfinish = null
      animation.pause()
    } else {
      animation.onfinish = () => setPosition(step + 1)
      animation.play()
    }
  }, [paused, step, last, duration, reducedMotion])

  function move(offset: number) {
    setPosition((current) => Math.min(last, Math.max(0, Math.min(current, last) + offset)))
  }

  return { step, percent, track, reducedMotion, playing, setPlaying, move, seek: setPosition }
}
