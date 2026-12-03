import { Link } from "react-router-dom"
import { PublicWordmark } from "@/components/auth/PublicWordmark"
import { Button } from "@/components/ui/button"
import { SessionFragment } from "@/components/landing/fragments/SessionFragment"
import { LANDING_SECTIONS } from "@/components/landing/content"

export function LandingHero() {
  return (
    <header>
      <nav aria-label="Principal" className="flex items-center justify-between gap-4 py-4">
        <PublicWordmark />
        <div className="flex items-center gap-3">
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

      <div className="grid items-center gap-8 pb-12 pt-10 lg:grid-cols-2 md:gap-12 md:py-20 lg:py-24">
        <div>
          <h1 className="landing-rise font-display text-poster font-extrabold uppercase">
            Sua pelada,
            <br />
            organizada.
          </h1>
          <p className="landing-rise mt-5 max-w-[44ch] [animation-delay:120ms] text-body-lg text-muted-foreground md:text-lg">
            Lista de presença, sorteio de times, placar e ranking num lugar só, sem copiar e colar lista no
            grupo.
          </p>
          <div className="landing-rise mt-6 flex flex-wrap items-center gap-2 [animation-delay:200ms]">
            <Button asChild variant="brand" size="lg">
              <Link to="/auth?tab=register">Criar minha pelada</Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <Link to="/auth">Já tenho conta</Link>
            </Button>
          </div>
        </div>

        <div className="relative isolate grid place-items-center overflow-hidden p-4 md:min-h-96 md:p-8">
          <div aria-hidden className="landing-shutter absolute left-1/2 top-0 -z-10 size-[120%] -translate-x-1/2 md:top-auto">
            <div className="size-full rounded-full bg-brand" />
          </div>
          <SessionFragment stage="list" className="landing-rise w-full max-w-sm [animation-delay:500ms]" />
        </div>
      </div>
    </header>
  )
}
