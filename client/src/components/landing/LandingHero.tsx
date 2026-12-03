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

      <div className="grid items-center gap-8 pb-12 pt-10 md:grid-cols-2 md:gap-12 md:py-20 lg:py-24">
        <div>
          <h1 className="text-page-lg font-medium md:text-5xl md:tracking-tight">
            Sua pelada,
            <br />
            organizada.
          </h1>
          <p className="mt-5 max-w-[44ch] text-body-lg text-muted-foreground md:text-lg">
            Lista de presença, sorteio de times, placar e ranking num lugar só, sem copiar e colar lista no
            grupo.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Button asChild variant="brand" size="lg">
              <Link to="/auth?tab=register">Criar minha pelada</Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <Link to="/auth">Já tenho conta</Link>
            </Button>
          </div>
        </div>

        <div className="bg-frame grid place-items-center rounded-frame p-4 shadow-frame md:min-h-96 md:p-8">
          <SessionFragment stage="list" className="w-full max-w-sm" />
        </div>
      </div>
    </header>
  )
}
