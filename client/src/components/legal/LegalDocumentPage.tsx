import { Fragment } from "react"
import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { PublicWordmark } from "@/components/auth/PublicWordmark"
import type { LegalBlock, LegalDocument } from "@/components/legal/content"
import { Button } from "@/components/ui/button"
import { cardVariants } from "@/components/ui/card-variants"
import { LEGAL_EFFECTIVE_DATE, LEGAL_VERSION } from "@/lib/legal"
import { cn } from "@/lib/utils"

const PLACEHOLDER = /(\[[^\]]+\])/

// a [PLACEHOLDER] still waiting for the owner's value stands out on the page
function Text({ children }: { children: string }) {
  return children.split(PLACEHOLDER).map((part, index) =>
    PLACEHOLDER.test(part) ? (
      <mark key={index} className="whitespace-nowrap rounded bg-warning/20 px-1 text-foreground">
        {part}
      </mark>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  )
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string") {
    return (
      <p>
        <Text>{block}</Text>
      </p>
    )
  }
  return (
    <ul className="list-disc space-y-2 pl-5 marker:text-muted-foreground">
      {block.map((item) => (
        <li key={item} className="pl-1">
          <Text>{item}</Text>
        </li>
      ))}
    </ul>
  )
}

const linkClass =
  "rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

interface LegalDocumentPageProps {
  document: LegalDocument
  // the other document, linked at the end
  other: { to: string; label: string }
}

// Public page of the terms of use or the privacy policy on the dark canvas: wordmark, Geist title, version, an index
// of anchored sections (so a section can be linked; a card below lg, a sticky column from lg) and a reading column
export function LegalDocumentPage({ document, other }: LegalDocumentPageProps) {
  return (
    <div className="page-enter min-h-dvh">
      <div className="mx-auto w-full max-w-[720px] px-4 py-6 md:px-8 md:py-8 lg:max-w-[968px]">
        <header>
          <PublicWordmark />
        </header>

        <main className="mt-10 flex flex-col gap-10 pb-16 md:mt-14 lg:grid lg:grid-cols-[208px_minmax(0,1fr)] lg:gap-x-16 lg:gap-y-12">
          <div className="flex flex-col gap-3 lg:col-start-2 lg:row-start-1">
            <h1 className="text-page font-medium md:text-page-lg">{document.title}</h1>
            <p className="text-caption tabular-nums text-muted-foreground">
              Vigente desde {LEGAL_EFFECTIVE_DATE} · versão {LEGAL_VERSION}
            </p>
            <p className="text-body-lg text-muted-foreground">
              <Text>{document.intro}</Text>
            </p>
          </div>

          <nav
            aria-label="Nesta página"
            className={cn(
              cardVariants(),
              "p-5 md:p-6 lg:sticky lg:top-8 lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:self-start lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none",
            )}
          >
            <p className="mb-3 text-label text-muted-foreground">Nesta página</p>
            <ol className="grid list-decimal gap-x-6 gap-y-2 pl-5 text-body tabular-nums marker:text-muted-foreground md:grid-cols-2 lg:grid-cols-1">
              {document.sections.map((section) => (
                <li key={section.id} className="pl-1">
                  <a href={`#${section.id}`} className={cn(linkClass, "text-foreground lg:text-muted-foreground lg:hover:text-foreground lg:focus-visible:text-foreground")}>
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="flex flex-col gap-10 lg:col-start-2 lg:row-start-2">
            {document.sections.map((section, index) => (
              <section key={section.id} id={section.id} className="flex scroll-mt-8 flex-col gap-3">
                <h2 className="text-heading font-medium">
                  <span className="tabular-nums text-muted-foreground">{index + 1}.</span> {section.title}
                </h2>
                <div className="flex flex-col gap-4 text-body-lg text-foreground">
                  {section.blocks.map((block) => (
                    <Block key={typeof block === "string" ? block : block.join("|")} block={block} />
                  ))}
                </div>
              </section>
            ))}
          </div>

          <footer className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3 lg:col-start-2 lg:row-start-3">
            <Button asChild variant="outline" size="lg" className="w-full md:w-auto">
              <Link to={other.to}>
                {other.label}
                <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="lg" className="w-full text-muted-foreground hover:text-foreground md:w-auto">
              <Link to="/">Voltar ao início</Link>
            </Button>
          </footer>
        </main>
      </div>
    </div>
  )
}
