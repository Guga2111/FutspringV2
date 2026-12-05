import { revealAt, useReveal } from "@/components/landing/hooks/useReveal"
import { MembershipBadge } from "@/components/MembershipBadge"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { ATTENDANCE } from "@/components/landing/content"
import { Card } from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button-variants"
import { cn } from "@/lib/utils"

export function ShowcaseSection() {
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} aria-labelledby="gestao-title" className="grid grid-cols-1 md:grid-cols-2">
      <div className="flex min-w-0 flex-col bg-card-elevated text-foreground md:min-h-[92svh]">
        <h2 id="gestao-title" data-reveal className="px-4 pt-8 font-display text-chapter font-extrabold uppercase md:px-8">
          Quem vai,
          <br />
          quem pagou
        </h2>
        <div data-reveal style={revealAt(1)} className="flex flex-1 items-start justify-end px-4 pt-8 md:pl-[22%] md:pr-0">
          <AttendanceFragment />
        </div>
        <PanelFoot
          name="Lista de presença"
          fact="Mensalistas garantem a vaga. Diaristas confirmam a partir de 24 horas antes."
          factClassName="text-muted-foreground"
        />
      </div>

      <div className="flex min-w-0 flex-col bg-night text-night-foreground md:min-h-[92svh]">
        <div data-reveal style={revealAt(2)} className="flex flex-1 items-start justify-center px-4 pt-12 md:pt-[22svh]">
          <PixFragment />
        </div>
        <PanelFoot
          name="Financeiro"
          fact="Cobranças com a chave Pix da pelada, quem já pagou e o caixa do grupo."
          factClassName="text-night-muted"
        />
      </div>
    </section>
  )
}

function PanelFoot({ name, fact, factClassName }: { name: string; fact: string; factClassName: string }) {
  return (
    <div data-reveal style={revealAt(3)} className="px-4 pb-8 pt-6 md:px-8">
      <h3 className="text-heading font-medium">{name}</h3>
      <p className={cn("mt-1 max-w-[44ch] text-body-lg", factClassName)}>{fact}</p>
    </div>
  )
}

function AttendanceFragment() {
  return (
    <Card
      data-ui
      role="img"
      aria-label="Lista de presença com 5 confirmados em ordem de confirmação, mensalistas e diaristas"
      className="w-full max-w-[460px] p-4 md:rounded-r-none md:p-6"
    >
      <div className="flex items-center justify-between">
        <p className="text-title">Confirmados</p>
        <span className="text-body-sm text-muted-foreground">5 de 10</span>
      </div>
      <ul className="mt-4 flex flex-col gap-1">
        {ATTENDANCE.map((row) => (
          <li key={row.id} className="flex items-center gap-3 py-1.5">
            <PlayerAvatar userId={row.id} username={row.name} image={null} className="size-8 text-caption md:size-9" />
            <span className="flex-1 text-body font-medium">{row.name}</span>
            <MembershipBadge isMensalista={row.isMensalista} />
            <span className="hidden w-auto shrink-0 text-right text-body-sm text-muted-foreground lg:block">{row.at}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 rounded-inset bg-card-elevated px-3 py-2 text-body-sm">
        <strong className="font-semibold">Márcio</strong> perdeu a vaga para um mensalista
      </p>
    </Card>
  )
}

function PixFragment() {
  return (
    <Card
      data-ui
      role="img"
      aria-label="Cobrança de novembro: R$ 60,00 por pessoa, 9 de 14 pagos, chave Pix da pelada"
      className="w-full max-w-[380px] p-4 md:p-6"
    >
      <p className="text-title">Mensalidade de novembro</p>
      <p className="mt-1 text-body-sm text-muted-foreground">Vence 10/11 · R$ 60,00 por pessoa</p>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <div className="rounded-inset bg-success-muted px-3 py-3">
          <p className="text-body-sm text-success">Recebido</p>
          <p className="font-display text-score font-bold tabular-nums">R$ 540</p>
        </div>
        <div className="rounded-inset bg-card-elevated px-3 py-3">
          <p className="text-body-sm text-muted-foreground">A receber</p>
          <p className="font-display text-score font-bold tabular-nums">R$ 300</p>
        </div>
      </div>
      <div className="mt-4 rounded-inset bg-card-elevated px-3 py-3">
        <p className="text-body-sm text-muted-foreground">Chave Pix</p>
        <p className="mt-0.5 text-body font-medium">pelada.quinta@email.com</p>
      </div>
      <span className={cn(buttonVariants({ variant: "outline" }), "mt-4 w-full")}>Receber todos (5)</span>
    </Card>
  )
}
