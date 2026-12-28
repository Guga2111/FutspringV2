import type { FormEventHandler, ReactNode, RefObject } from "react"
import { AlertDialogContent } from "@/components/ui/alert-dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface SettingsCardProps {
  // anchor of the "Nesta página" index
  id: string
  title: string
  titleAside?: ReactNode
  description?: ReactNode
  children?: ReactNode
  // a card with a form gets its own footer (SettingsCardFooter) inside the <form>
  onSubmit?: FormEventHandler<HTMLFormElement>
  footer?: ReactNode
  destructive?: boolean
}

export function SettingsCard({ id, title, titleAside, description, children, onSubmit, footer, destructive }: SettingsCardProps) {
  const body = (
    <>
      {children && <CardContent className="flex flex-col gap-5">{children}</CardContent>}
      {footer}
    </>
  )
  return (
    <Card id={id} className="scroll-mt-20 md:scroll-mt-6">
      <CardHeader>
        {titleAside ? (
          <div className="flex items-baseline justify-between gap-3">
            <CardTitle className={cn(destructive && "text-destructive")}>{title}</CardTitle>
            {titleAside}
          </div>
        ) : (
          <CardTitle className={cn(destructive && "text-destructive")}>{title}</CardTitle>
        )}
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      {onSubmit ? (
        <form onSubmit={onSubmit} noValidate>
          {body}
        </form>
      ) : (
        body
      )}
    </Card>
  )
}

interface SettingsCardFooterProps {
  dirty: boolean
  submitting: boolean
  onCancel: () => void
  // saving isn't allowed now (a read-only pelada): Salvar stays disabled, Cancelar still undoes the edit
  locked?: boolean
}

// "Tudo salvo." until a field changes; Cancelar puts the saved values back
export function SettingsCardFooter({ dirty, submitting, onCancel, locked = false }: SettingsCardFooterProps) {
  return (
    <CardFooter className="flex flex-col items-stretch gap-3 md:flex-row md:items-center md:justify-between">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {submitting ? "Salvando..." : dirty ? "Alterações não salvas" : "Tudo salvo."}
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="ghost" className="flex-1 md:flex-none" disabled={!dirty || submitting} onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="brand" className="flex-1 md:flex-none" disabled={!dirty || submitting || locked}>
          Salvar alterações
        </Button>
      </div>
    </CardFooter>
  )
}

export function SettingsRootError({ message }: { message: string | undefined }) {
  if (!message) return null
  return (
    <Alert variant="destructive">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

// A labelled group of cards on a settings page ("Conta", "Zona de perigo")
export function SettingsGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-label font-medium text-muted-foreground">{label}</h2>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  )
}


// A destructive settings confirmation stays centered and returns focus to its opening action.
export function SettingsAlertContent({ triggerRef, children }: { triggerRef: RefObject<HTMLButtonElement | null>; children: ReactNode }) {
  return (
    <AlertDialogContent
      className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto"
      onCloseAutoFocus={(event) => {
        const trigger = triggerRef.current
        if (!trigger || trigger.disabled) return
        event.preventDefault()
        trigger.focus({ preventScroll: true })
      }}
    >
      {children}
    </AlertDialogContent>
  )
}
