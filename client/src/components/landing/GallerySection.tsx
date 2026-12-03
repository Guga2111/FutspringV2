import { revealAt, useReveal } from "@/components/landing/hooks/useReveal"
import { PhotoSlot } from "@/components/landing/fragments/PhotoSlot"
import { CHAMPION_PHOTOS } from "@/components/landing/content"
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel"
import { cn } from "@/lib/utils"

const PRINTS = [
  { photo: CHAMPION_PHOTOS[4], rotation: "-rotate-[6deg]" },
  { photo: CHAMPION_PHOTOS[0], rotation: "rotate-[5deg]" },
]

export function GallerySection() {
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} aria-labelledby="campeoes-title" className="rounded-frame bg-highlight px-4 py-8 text-highlight-foreground md:px-8 md:py-12">
      <div className="grid items-center gap-6 md:grid-cols-2 md:gap-8">
        <div>
          <h2 id="campeoes-title" data-reveal className="font-display text-chapter font-extrabold uppercase">
            Campeões da semana
          </h2>
          <p data-reveal style={revealAt(1)} className="mt-3 max-w-[40ch] text-body-lg">
            Cada sessão finalizada guarda a foto do time campeão, a tabela e os prêmios da noite.
          </p>
        </div>
        <div className="flex justify-center gap-3 px-2 py-3 md:gap-6">
          {PRINTS.map(({ photo, rotation }, index) => (
            <figure
              key={photo.alt}
              data-champion-print
              data-reveal
              style={revealAt(index + 1)}
              className={cn("aspect-[3/4] w-[44%] max-w-44 overflow-hidden rounded-inset bg-paper p-1.5 shadow-card", rotation)}
            >
              <PhotoSlot photo={photo} className="rounded-control" />
            </figure>
          ))}
        </div>
      </div>

      <Carousel
        opts={{ align: "start", breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } } }}
        className="mt-8"
        aria-label="Fotos dos campeões"
        aria-roledescription="carrossel"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-heading font-medium">Toda semana tem foto nova</h3>
          <div className="flex shrink-0 gap-2">
            <CarouselPrevious className="static size-11 translate-y-0 border-0 bg-night text-night-foreground hover:bg-night/90 hover:text-night-foreground focus-visible:ring-night focus-visible:ring-offset-highlight" />
            <CarouselNext className="static size-11 translate-y-0 border-0 bg-night text-night-foreground hover:bg-night/90 hover:text-night-foreground focus-visible:ring-night focus-visible:ring-offset-highlight" />
          </div>
        </div>
        <CarouselContent>
          {CHAMPION_PHOTOS.map((photo) => (
            <CarouselItem key={photo.alt} aria-roledescription="foto" className="basis-[78%] sm:basis-1/2 lg:basis-1/3">
              <figure>
                <div className="aspect-[4/3] overflow-hidden rounded-inset bg-background">
                  <PhotoSlot photo={photo} className="object-contain" />
                </div>
                <figcaption className="mt-2 text-body">
                  <span className="font-semibold">{photo.date}</span> · {photo.caption}
                </figcaption>
              </figure>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </section>
  )
}
