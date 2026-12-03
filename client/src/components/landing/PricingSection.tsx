import { revealAt, useReveal } from "@/components/landing/hooks/useReveal"
import { useId, useState } from "react"
import { Link } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"
import { LARGE_GROUP_MEMBERS, TRIAL_DAYS, TRIAL_MEMBER_CAP, landingPricing } from "@/utils/subscription"

const MIN_MEMBERS = 10
const MAX_MEMBERS = 60
const START_MEMBERS = 18
const ROSTER = Array.from({ length: MAX_MEMBERS }, (_, i) => i + 1)

// "How many play?": the price depends on the pelada's size, so the visitor sets it. One dot per
// member, the slider, what that size means for the trial and the two plans' prices
export function PricingSection() {
  const ref = useReveal<HTMLElement>()
  const labelId = useId()
  const [members, setMembers] = useState(START_MEMBERS)
  const pricing = landingPricing(members)
  const band = pricing.large ? "large" : "standard"
  const count = members >= MAX_MEMBERS ? `${MAX_MEMBERS}+` : String(members)

  return (
    <section
      id="precos"
      ref={ref}
      aria-labelledby="precos-title"
      className="grid grid-cols-1 gap-14 bg-night px-4 py-24 text-night-foreground md:px-8 md:py-32 lg:grid-cols-12 lg:gap-8"
    >
      <div className="lg:col-span-5">
        <h2 id="precos-title" data-reveal className="font-display text-chapter font-extrabold uppercase">
          Um preço
          <br />
          por pelada
        </h2>
        <p data-reveal style={revealAt(1)} className="mt-6 max-w-[34ch] text-body-lg text-night-muted">
          Quem cria a pelada assina. A galera joga sem pagar nada ao Futspring.
        </p>
        <ul data-reveal style={revealAt(2)} className="mt-5 flex max-w-[40ch] flex-col gap-2 text-body-lg text-night-muted">
          <li>
            A primeira pelada da sua conta tem <strong className="font-semibold text-night-foreground">{TRIAL_DAYS} dias grátis</strong>, com até{" "}
            {TRIAL_MEMBER_CAP} membros.
          </li>
          <li>Pago por Pix, sem cartão.</li>
        </ul>
        <Button
          data-reveal
          style={revealAt(3)}
          asChild
          variant="brand"
          size="lg"
          className="mt-6"
        >
          <Link to="/auth?tab=register">Começar teste grátis</Link>
        </Button>
      </div>

      <Card data-reveal style={revealAt(1)} className="p-5 md:p-6 lg:col-span-6 lg:col-start-7 lg:self-center">
        <div className="flex items-end justify-between gap-4">
          <Label id={labelId} className="text-title font-semibold leading-snug md:text-heading">
            Quantos jogam na sua pelada?
          </Label>
          <p aria-hidden className="shrink-0 text-body text-muted-foreground">
            <span className="font-display text-score font-bold tabular-nums text-foreground md:text-score-lg">{count}</span>{" "}
            membros
          </p>
        </div>

        <div aria-hidden className="mt-5 grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5 md:grid-cols-[repeat(20,minmax(0,1fr))]">
          {ROSTER.map((n) => (
            <span
              key={n}
              className={cn(
                "aspect-square rounded-full motion-safe:transition-colors motion-safe:duration-150 motion-safe:[transition-timing-function:var(--ease-glass)]",
                n <= members ? "bg-brand" : "bg-muted-foreground/35",
              )}
            />
          ))}
        </div>

        <Slider
          className="mt-6 py-2"
          min={MIN_MEMBERS}
          max={MAX_MEMBERS}
          step={1}
          value={[members]}
          onValueChange={([value]) => setMembers(value)}
          trackClassName="bg-muted-foreground/35"
          rangeClassName="bg-brand"
          thumbClassName="size-7 border-brand bg-foreground ring-offset-card"
          thumbProps={{
            "aria-labelledby": labelId,
            "aria-valuetext": `${count} membros`,
          }}
        />
        <div aria-hidden className="mt-2 flex justify-between text-body-sm text-muted-foreground">
          <span>{MIN_MEMBERS}</span>
          <span>{MAX_MEMBERS}+</span>
        </div>

        <p aria-live="polite" className="mt-3 min-h-12 text-body-lg">
          {pricing.fitsTrial
            ? "Cabe no teste grátis."
            : pricing.large
              ? `Acima de ${LARGE_GROUP_MEMBERS} membros vale o preço de pelada grande.`
              : `Acima de ${TRIAL_MEMBER_CAP} membros, a pelada precisa estar assinada.`}
        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <PlanTile name="Mensal" price={pricing.monthly} unit="por mês" band={band} />
          <PlanTile
            name="Anual"
            price={pricing.annual}
            unit="por ano"
            band={band}
            detail={`≈ ${pricing.annualPerMonth} por mês`}
            badge={`${pricing.annualSaving} a menos que 12× o mensal`}
          />
        </div>
      </Card>
    </section>
  )
}

interface PlanTileProps {
  name: string
  price: string
  unit: string
  // the price band: keyed so the numbers fade in again when it changes
  band: string
  detail?: string
  badge?: string
}

function PlanTile({ name, price, unit, band, detail, badge }: PlanTileProps) {
  return (
    <Card variant="inset" className="flex flex-col p-4">
      <h3 className="text-title">{name}</h3>
      <div key={band} className="mt-4 flex flex-1 flex-col motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200 motion-safe:[animation-timing-function:var(--ease-glass)]">
        <p className="font-display text-score font-bold tabular-nums md:text-score-lg">{price}</p>
        <p className="text-body text-muted-foreground">{unit}</p>
        {detail && <p className="mt-3 text-body font-medium">{detail}</p>}
        {badge && (
          <Badge variant="status" tone="brand" className="mt-3 self-start whitespace-normal">
            {badge}
          </Badge>
        )}
      </div>
    </Card>
  )
}
