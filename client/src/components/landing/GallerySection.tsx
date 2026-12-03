import { revealAt, useReveal } from "@/components/landing/hooks/useReveal"
import { PhotoSlot } from "@/components/landing/fragments/PhotoSlot"
import { CHAMPION_PHOTOS } from "@/components/landing/content"
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel"
import { cn } from "@/lib/utils"

const PRINTS = [
  { photo: CHAMPION_PHOTOS[4], position: "-rotate-[6deg] md:left-[3%] md:top-[12%]" },
  { photo: CHAMPION_PHOTOS[0], position: "rotate-[5deg] md:bottom-[12%] md:right-[3%]" },
]

export function GallerySection() {
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} aria-labelledby="campeoes-title" className="overflow-hidden bg-highlight text-highlight-foreground">
      <div className="relative flex min-h-[78svh] flex-col items-center justify-center gap-10 px-4 py-20 md:min-h-[100svh] md:px-8">
        <h2 id="campeoes-title" data-reveal className="text-center font-display text-[19vw] font-extrabold uppercase leading-[0.85] md:text-[12vw]">
          Campeões
          <br />
          da semana
        </h2>
        <div className="flex gap-4 md:contents">
          {PRINTS.map(({ photo, position }, index) => (
            <figure
              key={photo.alt}
              data-champion-print
              data-reveal
              style={revealAt(index + 1)}
              className={cn("aspect-[3/4] w-[40vw] bg-paper p-2 motion-safe:transition-transform motion-safe:hover:rotate-0 md:absolute md:w-[16vw]", position)}
            >
              <PhotoSlot photo={photo} />
            </figure>
          ))}
        </div>
        <p data-reveal style={revealAt(3)} className="max-w-[34ch] self-start text-body-lg font-medium md:absolute md:bottom-8 md:left-8 md:text-lg">
          Cada sessão finalizada guarda a foto do time campeão, a tabela e os prêmios da noite.
        </p>
      </div>

      <Carousel
        opts={{ align: "start", breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } } }}
        className="px-4 pb-24 md:px-8 md:pb-32"
        aria-label="Fotos dos campeões"
        aria-roledescription="carrossel"
      >
        <div className="mb-6 flex items-end justify-between gap-4">
          <h3 className="text-heading font-semibold md:text-heading-lg">Toda semana tem foto nova</h3>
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
