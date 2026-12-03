import { Link } from "react-router-dom"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { buttonVariants } from "@/components/ui/button-variants"
import { cn } from "@/lib/utils"

// "First step, already open": the closing line beside the app's own create-pelada sheet
export function ClosingSection() {
  return (
    <section
      aria-labelledby="comecar-title"
      className="bg-frame grid items-center gap-8 rounded-frame p-5 md:grid-cols-2 md:gap-12 md:p-8 lg:p-12"
    >
      <div>
        <h2 id="comecar-title" className="text-page font-medium md:text-page-lg">
          Monte a sua pelada
        </h2>
        <p className="mt-6 max-w-[36ch] text-body-lg text-muted-foreground">
          Crie a conta, dê um nome à pelada, escolha o dia e mande o convite para a galera. Leva um minuto.
        </p>
        <Button
          asChild
          size="lg"
          variant="brand"
          className="mt-6"
        >
          <Link to="/auth?tab=register">Criar minha pelada</Link>
        </Button>
      </div>

      <Card
        data-ui
        role="img"
        aria-label="Formulário de nova pelada: nome Pelada de Quinta, quinta-feira às 20:00, 2 times de 5"
        className="mx-auto w-full max-w-[440px] p-5 md:p-6"
      >
        <p className="text-title">Nova pelada</p>
        <p className="mt-1 text-body text-muted-foreground">Você vira o admin e pode convidar a galera depois.</p>
        <FakeField label="Nome" value="Pelada de Quinta" />
        <div className="grid grid-cols-2 gap-3">
          <FakeField label="Dia" value="Quinta-feira" />
          <FakeField label="Horário" value="20:00" />
        </div>
        <p className="mt-4 text-body font-medium">Times</p>
        <div className="mt-2 grid grid-cols-2 gap-1 rounded-full bg-card-elevated p-1 text-body">
          <span className="rounded-full bg-primary py-2 text-center font-medium text-primary-foreground">2 times de 5</span>
          <span className="py-2 text-center text-muted-foreground">3 times de 5</span>
        </div>
        <span className={cn(buttonVariants({ variant: "outline" }), "mt-6 h-11 w-full")}>Criar pelada</span>
      </Card>
    </section>
  )
}

function FakeField({ label, value }: { label: string; value: string }) {
  return (
    <div className="mt-4">
      <p className="text-body font-medium">{label}</p>
      <p className="mt-2 flex h-10 items-center rounded-control bg-card-elevated px-3 text-body">{value}</p>
    </div>
  )
}
