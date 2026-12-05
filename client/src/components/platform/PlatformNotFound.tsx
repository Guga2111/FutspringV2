import { Link } from "react-router-dom"
import { PageContainer } from "@/components/layout/PageContainer"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"

export function PlatformNotFound() {
  return (
    <PageContainer width="narrow" className="gap-5 pt-12 md:pt-20">
      <p aria-hidden className="font-display text-hero font-bold tabular-nums text-brand-text">404</p>
      <PageHeader title="Bola fora" description="Essa página saiu pela linha de fundo. O link pode estar errado ou a página não existe mais." />
      <Button asChild variant="brand" className="self-start">
        <Link to="/home">Voltar para o início</Link>
      </Button>
    </PageContainer>
  )
}
