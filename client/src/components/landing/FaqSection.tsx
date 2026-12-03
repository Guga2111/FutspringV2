import { revealAt, useReveal } from "@/components/landing/hooks/useReveal"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { FAQ } from "@/components/landing/content"

export function FaqSection() {
  const ref = useReveal<HTMLElement>()
  return (
    <section id="perguntas" ref={ref} aria-labelledby="perguntas-title" className="grid grid-cols-1 gap-10 bg-background px-4 py-24 md:grid-cols-12 md:px-8 md:py-32">
      <div className="md:col-span-4">
        <h2 id="perguntas-title" data-reveal className="font-display text-chapter font-extrabold uppercase md:sticky md:top-24">
          Perguntas
          <br />
          da galera
        </h2>
      </div>
      <Accordion data-reveal style={revealAt(1)} type="single" collapsible className="flex flex-col gap-2 md:col-span-8">
        {FAQ.map((item) => (
          <AccordionItem
            key={item.id}
            value={item.id}
            className="rounded-inset border-0 bg-card data-[state=open]:bg-brand data-[state=open]:text-brand-foreground"
          >
            <AccordionTrigger className="min-h-16 gap-4 md:min-h-[72px] rounded-inset px-5 py-4 text-left text-body-lg decoration-[1.5px] underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring data-[state=open]:focus-visible:ring-night md:px-6 motion-reduce:[&>svg]:transition-none">
              {item.question}
            </AccordionTrigger>
            <AccordionContent className="max-w-[65ch] px-5 text-body-lg md:px-6">
              {item.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  )
}
