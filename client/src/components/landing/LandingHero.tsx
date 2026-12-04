import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { SessionFragment } from "@/components/landing/fragments/SessionFragment"
import { LANDING_SECTIONS } from "@/components/landing/content"

export function LandingHero() {
  return (
    <header className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-background md:[--pitch-radius:min(60vh,37.5vw)]">
      <nav aria-label="Principal" className="flex items-center justify-between gap-4 px-4 py-5 md:px-8">
        <Link to="/" className="rounded-sm font-display text-heading font-extrabold uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring md:text-heading-lg">
          Futspring
        </Link>
        <div className="flex items-center gap-3 rounded-full bg-background">
          <ul className="hidden items-center gap-1 md:flex">
            {LANDING_SECTIONS.map((item) => (
              <li key={item.href}>
                <Button asChild variant="ghost" className="min-h-11">
                  <a href={item.href}>{item.label}</a>
                </Button>
              </li>
            ))}
          </ul>
          <Button asChild variant="outline" className="min-h-11">
            <Link to="/auth">Entrar</Link>
          </Button>
        </div>
      </nav>

      <div className="grid flex-1 grid-cols-1 content-start gap-10 px-4 pb-10 pt-[8svh] md:grid-cols-12 md:content-center md:px-8 md:pt-0">
        <div className="md:col-span-6">
          <h1 className="landing-rise font-display text-poster font-extrabold uppercase">
            Sua pelada,
            <br />
            organizada.
          </h1>
          <p className="landing-rise mt-8 max-w-[34rem] text-body-lg leading-relaxed [animation-delay:120ms] md:max-w-[min(34rem,35vw)] md:text-xl">
            Lista de presença, sorteio de times, placar e ranking num lugar só, sem copiar e colar lista no
            grupo.
          </p>
          <div className="landing-rise mt-8 flex flex-wrap items-center gap-x-4 gap-y-3 [animation-delay:200ms]">
            <Button asChild variant="brand" size="lg" className="min-h-12 px-8 text-base">
              <Link to="/auth?tab=register">Criar minha pelada</Link>
            </Button>
            <Button asChild variant="ghost" size="lg" className="px-2">
              <Link to="/auth">Já tenho conta</Link>
            </Button>
          </div>
        </div>

        <div className="relative flex items-start justify-center md:static md:col-span-5 md:col-start-8 md:items-center md:justify-start">
          <div aria-hidden className="landing-shutter absolute left-1/2 -top-6 -z-10 size-[130vw] -translate-x-1/2 md:left-[calc(78%-var(--pitch-radius))] md:top-[calc(55%-var(--pitch-radius))] md:size-[calc(2*var(--pitch-radius))] md:translate-x-0">
            <div className="size-full rounded-full bg-brand" />
          </div>
          <SessionFragment stage="list" className="landing-rise w-full max-w-[340px] [animation-delay:500ms]" />
        </div>
      </div>
    </header>
  )
}
