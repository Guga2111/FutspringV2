import { Link, useSearchParams } from "react-router-dom"
import { Alert02Icon, MailValidation01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { AuthHeader } from "@/components/auth/AuthHeader"
import { AuthLayout } from "@/components/auth/AuthLayout"
import { AuthTextField } from "@/components/auth/AuthTextField"
import { BackToLogin } from "@/components/auth/BackToLogin"
import { useVerifyEmailForm } from "@/components/auth/hooks/useVerifyEmailForm"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"

export default function VerifyEmailPage() {
  const [params] = useSearchParams()
  const token = params.get("token")
  const { form, verified, onSubmit } = useVerifyEmailForm(token)
  const { errors, isSubmitting } = form.formState

  if (!token) {
    return (
      <AuthLayout>
        <div className="flex flex-col gap-6">
          <AuthHeader icon={Alert02Icon} tone="destructive" title="Link incompleto">
            O link está incompleto. Peça um novo e-mail de verificação.
          </AuthHeader>
          <Card className="flex flex-col gap-3 p-5 md:p-6">
            <Button asChild variant="brand" size="lg" className="w-full">
              <Link to="/verification-email">Pedir um novo link</Link>
            </Button>
          </Card>
          <BackToLogin />
        </div>
      </AuthLayout>
    )
  }

  if (verified) {
    return (
      <AuthLayout>
        <div className="flex flex-col gap-6">
          <AuthHeader icon={Tick02Icon} tone="success" title="E-mail verificado">
            Agora você pode entrar na sua conta.
          </AuthHeader>
          <Card role="status" className="flex flex-col gap-4 p-5 md:p-6">
            <p className="text-body text-muted-foreground">
              Seu endereço foi confirmado com sucesso. Use seu e-mail e senha para acessar suas peladas.
            </p>
            <Button asChild variant="brand" size="lg" className="w-full">
              <Link to="/auth?tab=login">Entrar</Link>
            </Button>
          </Card>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <div className="flex flex-col gap-6">
        <AuthHeader icon={MailValidation01Icon} title="Confirme seu e-mail">
          Informe a senha da sua conta para confirmar este endereço.
        </AuthHeader>

        <Card className="p-5 md:p-6">
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
            <FieldGroup>
              <AuthTextField
                control={form.control}
                name="password"
                id="verify-password"
                label="Senha da conta"
                type="password"
                autoComplete="current-password"
                placeholder="Sua senha"
                autoFocus
                labelAction={
                  <Link
                    to="/forgot-password"
                    className="rounded-sm text-body-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Esqueci minha senha
                  </Link>
                }
              />
            </FieldGroup>
            {errors.root && (
              <Alert variant="destructive">
                <AlertDescription>{errors.root.message}</AlertDescription>
              </Alert>
            )}
            <div className="flex flex-col gap-2.5">
              <Button type="submit" variant="brand" size="lg" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Verificando…" : "Verificar e-mail"}
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full">
                <Link to="/verification-email">Pedir um novo link</Link>
              </Button>
            </div>
          </form>
        </Card>

        <BackToLogin />
      </div>
    </AuthLayout>
  )
}
