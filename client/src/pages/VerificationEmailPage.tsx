import { useLocation, useSearchParams } from "react-router-dom"
import { MailValidation01Icon } from "@hugeicons/core-free-icons"
import { AuthHeader } from "@/components/auth/AuthHeader"
import { AuthLayout } from "@/components/auth/AuthLayout"
import { AuthTextField } from "@/components/auth/AuthTextField"
import { BackToLogin } from "@/components/auth/BackToLogin"
import { useVerificationEmailForm } from "@/components/auth/hooks/useVerificationEmailForm"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { authReturnTo } from "@/utils/authReturn"

export default function VerificationEmailPage() {
  const location = useLocation()
  const [params] = useSearchParams()
  const state = location.state as { email?: string; sent?: boolean } | null
  const returnTo = authReturnTo(params.get("returnTo"), null)
  const { form, sent, onSubmit } = useVerificationEmailForm({
    initialEmail: state?.email,
    initialSent: state?.sent,
  })
  const { errors, isSubmitting } = form.formState

  return (
    <AuthLayout>
      <div className="flex flex-col gap-6">
        <AuthHeader icon={MailValidation01Icon} tone={sent ? "success" : "brand"} title="Verifique seu e-mail">
          Confirme seu endereço antes de entrar no Futspring. O link vale por 30 minutos.
        </AuthHeader>

        {sent && (
          <Card variant="inset" tone="success" role="status" className="p-4 text-body text-foreground">
            Se houver uma conta aguardando verificação, enviamos um link. Confira também o spam. Você pode pedir outro
            após um minuto.
          </Card>
        )}

        <Card className="p-5 md:p-6">
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
            <FieldGroup>
              <AuthTextField
                control={form.control}
                name="email"
                id="verification-email"
                label="E-mail"
                type="email"
                autoComplete="email"
                placeholder="voce@email.com"
              />
            </FieldGroup>
            {errors.root && (
              <Alert variant="destructive">
                <AlertDescription>{errors.root.message}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" variant="brand" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Enviando…" : sent ? "Enviar outro link" : "Enviar link"}
            </Button>
          </form>
        </Card>

        <BackToLogin to={`/auth?tab=login&returnTo=${encodeURIComponent(returnTo)}`} />
      </div>
    </AuthLayout>
  )
}
