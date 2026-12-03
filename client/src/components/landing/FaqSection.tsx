import { revealAt, useReveal } from "@/components/landing/hooks/useReveal"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { FAQ } from "@/components/landing/content"

export function FaqSection() {
  const ref = useReveal<HTMLElement>()
  return (
    <section id="perguntas" ref={ref} aria-labelledby="perguntas-title" className="grid gap-6 md:grid-cols-3 md:gap-8">
      <h2 id="perguntas-title" data-reveal className="font-display text-chapter font-extrabold uppercase">
        Perguntas da galera
      </h2>
      <Accordion data-reveal style={revealAt(1)} type="single" collapsible className="flex flex-col gap-2 md:col-span-2">
        {FAQ.map((item) => (
          <AccordionItem
            key={item.id}
            value={item.id}
            className="rounded-inset border-0 bg-card data-[state=open]:bg-brand data-[state=open]:text-brand-foreground"
          >
            <AccordionTrigger className="min-h-14 gap-4 rounded-inset px-5 py-4 text-left text-body-lg decoration-[1.5px] underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring data-[state=open]:focus-visible:ring-night md:px-6 motion-reduce:[&>svg]:transition-none">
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
