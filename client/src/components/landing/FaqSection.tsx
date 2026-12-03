import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { FAQ } from "@/components/landing/content"

export function FaqSection() {
  return (
    <section id="perguntas" aria-labelledby="perguntas-title" className="grid gap-6 md:grid-cols-3 md:gap-8">
      <h2 id="perguntas-title" className="text-page font-medium md:text-page-lg">
        Perguntas da galera
      </h2>
      <Accordion type="single" collapsible className="flex flex-col gap-2 md:col-span-2">
        {FAQ.map((item) => (
          <AccordionItem
            key={item.id}
            value={item.id}
            className="rounded-inset border-0 bg-card data-[state=open]:bg-card-elevated"
          >
            <AccordionTrigger className="min-h-14 gap-4 rounded-inset px-5 py-4 text-left text-body-lg decoration-[1.5px] underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:px-6 motion-reduce:[&>svg]:transition-none">
              {item.question}
            </AccordionTrigger>
            <AccordionContent className="max-w-[65ch] px-5 text-body-lg text-muted-foreground md:px-6">
              {item.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  )
}
