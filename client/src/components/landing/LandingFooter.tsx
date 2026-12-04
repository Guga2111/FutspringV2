import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { CHAMPION_PHOTOS, LANDING_SECTIONS } from "@/components/landing/content"

const credits = CHAMPION_PHOTOS.flatMap((photo) => (photo.src && photo.credit ? [photo.credit] : []))

export function LandingFooter() {
  return (
    <footer className="overflow-hidden bg-night px-4 pt-20 text-night-foreground md:px-8 md:pt-28">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <ul className="md:col-span-5">
          <li>
            <Button asChild variant="ghost" className="min-h-11 px-0 text-[26px] font-semibold md:h-auto md:py-1 md:text-4xl">
              <Link to="/auth?tab=register">Criar conta</Link>
            </Button>
          </li>
          <li>
            <Button asChild variant="ghost" className="min-h-11 px-0 text-[26px] font-semibold md:h-auto md:py-1 md:text-4xl">
              <Link to="/auth">Entrar</Link>
            </Button>
          </li>
        </ul>
        <nav aria-label="Seções" className="md:col-span-5 md:col-start-8">
          <ul>
            {LANDING_SECTIONS.map((item) => (
              <li key={item.href}>
                <Button asChild variant="ghost" className="min-h-11 px-0 text-base">
                  <a href={item.href}>{item.label}</a>
                </Button>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-body-sm text-night-muted md:mt-16">
        <p>© {new Date().getFullYear()} Futspring. Feito para quem joga pelada com os amigos.</p>
        {credits.length > 0 && <p>Fotos: {credits.join(" · ")}</p>}
        <nav aria-label="Documentos" className="flex flex-wrap gap-x-4">
          <Button asChild variant="ghost" className="min-h-11 px-1">
            <Link to="/termos">Termos</Link>
          </Button>
          <Button asChild variant="ghost" className="min-h-11 px-1">
            <Link to="/privacidade">Privacidade</Link>
          </Button>
        </nav>
        <Button asChild variant="ghost" className="min-h-11 px-1">
          <a href="#top">Voltar ao topo</a>
        </Button>
      </div>

      <p aria-hidden className="-mb-[0.12em] mt-10 select-none text-center font-display text-wordmark font-extrabold uppercase">
        Futspring
      </p>
    </footer>
  )
}
