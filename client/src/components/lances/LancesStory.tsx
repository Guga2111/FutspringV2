import { ArrowLeft02Icon, ArrowRight02Icon, PauseIcon, PlayIcon, RefreshIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode, type Ref } from "react"
import { Link, useNavigate } from "react-router-dom"
import { GerrardMark } from "@/components/GerrardMark"
import { LancesCoverFrame } from "@/components/lances/LancesCover"
import { LancesHighlightPortrait } from "@/components/lances/LancesHighlight"
import { useLancesPlayback } from "@/components/lances/hooks/useLancesPlayback"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { useImageUrl } from "@/hooks/useImageUrl"
import type { LancesCover as Cover } from "@/types/pelada"
import { swipeIntent } from "@/utils/gestures"
import { lancesWinnerDetail, lancesWinnerScore, type LancesScene } from "@/utils/lancesScenes"
import "@/components/lances/lances-story.css"

export function LancesReturn({ to, linkRef }: { to: string; linkRef?: Ref<HTMLAnchorElement> }) {
  return (
    <Button asChild variant="secondary" className="shrink-0 underline underline-offset-4">
      <Link ref={linkRef} to={to}><HugeiconsIcon icon={ArrowLeft02Icon} aria-hidden />Voltar</Link>
    </Button>
  )
}

export function LancesStory({ name, back, scenes, cover, initialStep, suspended, editionActions, sceneActions }: {
  name: string
  back: string
  scenes: LancesScene[]
  cover: Cover | null
  initialStep: number
  suspended: boolean
  editionActions?: ReactNode
  sceneActions: (scene: LancesScene) => ReactNode
}) {
  const navigate = useNavigate()
  const backLink = useRef<HTMLAnchorElement>(null)
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null)
  const [held, setHeld] = useState(false)
  const { url: coverUrl, ref: coverRef } = useImageUrl(cover?.image)
  const last = scenes.length - 1
  const durations = scenes.map(({ award }) => award ? 7500 + (award.winners.length - 1) * 2200 : 6000)
  const { step, percent, track, reducedMotion, playing, setPlaying, move, seek } = useLancesPlayback(initialStep, last, held, suspended, durations)
  const scene = scenes[step]

  useLayoutEffect(() => backLink.current?.focus({ preventScroll: true }), [])

  function release(event: PointerEvent<HTMLDivElement>, swipe: boolean) {
    const start = pointer.current
    if (!start || start.id !== event.pointerId) return
    pointer.current = null
    setHeld(false)
    const dx = event.clientX - start.x
    if (swipe && Math.abs(dx) >= 60 && swipeIntent(dx, event.clientY - start.y) === "horizontal") {
      move(-Math.sign(dx))
    }
  }

  function advance() {
    if (step === last) {
      setPlaying(false)
      seek(0)
    } else {
      if (step === 0 && !reducedMotion) setPlaying(true)
      move(1)
    }
  }

  return (
    <main className="lances-story flex min-h-dvh min-w-0 flex-col bg-background" onKeyDown={(event) => {
      if (suspended || event.defaultPrevented || !event.currentTarget.contains(event.target as Node)
          || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key === "Escape") navigate(back)
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault()
        move(event.key === "ArrowLeft" ? -1 : 1)
      }
    }}>
      <header className="lances-story-header">
        <LancesReturn to={back} linkRef={backLink} />
        <span className="min-w-0 break-words text-center text-sm font-semibold">{name}</span>
        <span className="text-right text-xs tabular-nums" aria-hidden>{step + 1} / {scenes.length}</span>
      </header>
      {editionActions}
      <div
        ref={coverRef}
        className="lances-stage flex flex-1 touch-pan-y select-none"
        tabIndex={-1}
        onContextMenu={(event) => event.preventDefault()}
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return
          event.currentTarget.setPointerCapture(event.pointerId)
          pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
          setHeld(true)
        }}
        onPointerUp={(event) => release(event, true)}
        onPointerCancel={(event) => release(event, false)}
        onLostPointerCapture={(event) => release(event, false)}
        aria-live="polite"
      >
        <ScenePoster key={scene.id} scene={scene} cover={cover} coverUrl={coverUrl} />
      </div>
      <footer className="lances-story-footer">
        <div className="relative flex h-9 min-w-0 basis-full items-center md:flex-1">
          <Progress
            ref={track} value={percent} indicatorClassName="bg-brand transition-none" className="h-1 bg-input"
            aria-label="Progresso do Lances" aria-valuenow={Math.round(percent)}
            aria-valuetext={`Cena ${step + 1} de ${scenes.length}`}
          />
          <nav aria-label="Cenas do Lances" className="absolute inset-0 flex">
            {scenes.map(({ id, label }, index) => (
              <Button key={id} size="icon-sm" variant="ghost" className="min-w-0 flex-1 rounded-sm p-0"
                aria-label={label} aria-current={index === step ? "step" : undefined} onClick={() => seek(index)} />
            ))}
          </nav>
        </div>
        {sceneActions(scene)}
        {step > 0 && step < last && !reducedMotion && (
          <Button variant="secondary" size="icon" aria-label={playing ? "Pausar" : "Continuar"}
            onClick={() => setPlaying(!playing)}>
            <HugeiconsIcon icon={playing ? PauseIcon : PlayIcon} aria-hidden />
          </Button>
        )}
        <Button variant="secondary" disabled={step === 0} aria-label="Cena anterior" onClick={() => move(-1)}>
          <HugeiconsIcon icon={ArrowLeft02Icon} aria-hidden />
          <span className="hidden sm:inline">Anterior</span>
        </Button>
        <Button variant="brand" className="flex-1 md:flex-none" onClick={advance}>
          {step === last ? "Rever" : step === 0 && !reducedMotion ? "Dar o play" : "Avançar"}
          <HugeiconsIcon icon={step === last ? RefreshIcon : step === 0 && !reducedMotion ? PlayIcon : ArrowRight02Icon} aria-hidden />
        </Button>
      </footer>
    </main>
  )
}

function ScenePoster({ scene, cover, coverUrl }: { scene: LancesScene; cover: Cover | null; coverUrl?: string }) {
  const { award, seal } = scene
  const tied = (award?.winners.length ?? 0) > 1
  return (
    <article className="lances-poster" data-award={!!award} data-alternate={!!scene.alternate}>
      <div className="lances-art">
        {award ? (
          <ul className="lances-winners" aria-label="Vencedores">
            {award.winners.map((winner, index) => {
              const detail = lancesWinnerDetail(winner)
              return (
                <li key={winner.userId ?? `removed-${index}`} className="min-w-0">
                  <figure>
                    <LancesHighlightPortrait winner={winner} className="w-full text-display" />
                    <figcaption className="mt-2 grid gap-0.5 text-sm tabular-nums [overflow-wrap:anywhere]">
                      {tied && <strong>{winner.username}</strong>}
                      <span className="font-semibold text-[color:var(--lances-accent)]">{lancesWinnerScore(award.type, winner)}</span>
                      {detail && <span>{detail}</span>}
                    </figcaption>
                  </figure>
                </li>
              )
            })}
          </ul>
        ) : coverUrl ? (
          <LancesCoverFrame crop={cover} imageUrl={coverUrl} className="lances-cover h-full w-full rounded-none [&>svg]:hidden" />
        ) : (
          <GerrardMark className="lances-mark" />
        )}
      </div>
      <div className="lances-copy">
        {seal && <div className="lances-seal" aria-hidden><span>{seal.label}</span><b>{seal.value}</b></div>}
        <Badge className="lances-tag" variant="secondary">
          {scene.id === "opening" ? "Retrospectiva" : scene.label}{tied && " · Empate"}
        </Badge>
        <h1 className="lances-heading">
          {scene.heading}
          {scene.accent && <span>{scene.accent}</span>}
        </h1>
        <div className="lances-underline" aria-hidden />
        {!!scene.lines?.length && <ul className="mt-4 space-y-1 text-sm md:text-base">
          {scene.lines.map((line) => <li key={line}>{line}</li>)}
        </ul>}
      </div>
    </article>
  )
}
