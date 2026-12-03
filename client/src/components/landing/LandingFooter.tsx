import { Link } from "react-router-dom"
import { PublicWordmark } from "@/components/auth/PublicWordmark"
import { Button } from "@/components/ui/button"
import { CHAMPION_PHOTOS, LANDING_SECTIONS } from "@/components/landing/content"

const credits = CHAMPION_PHOTOS.flatMap((photo) => (photo.src && photo.credit ? [photo.credit] : []))

export function LandingFooter() {
  return (
    <footer className="mt-16 overflow-hidden rounded-t-frame bg-night px-4 pt-8 text-night-foreground md:mt-24 md:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PublicWordmark />
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="min-h-11">
            <Link to="/auth?tab=register">Criar conta</Link>
          </Button>
          <Button asChild variant="ghost" className="min-h-11">
            <Link to="/auth">Entrar</Link>
          </Button>
        </div>
      </div>

      <nav aria-label="Seções" className="my-4">
        <ul className="flex flex-wrap gap-x-4">
          {LANDING_SECTIONS.map((item) => (
            <li key={item.href}>
              <Button asChild variant="ghost" className="min-h-11 px-1">
                <a href={item.href}>{item.label}</a>
              </Button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-body-sm text-night-muted">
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
