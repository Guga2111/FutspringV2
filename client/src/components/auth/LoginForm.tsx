import { Link } from "react-router-dom"
import { AuthTextField } from "@/components/auth/AuthTextField"
import { useLoginForm } from "@/components/auth/hooks/useAuthForms"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"

export function LoginForm({ returnTo }: { returnTo: string }) {
  const { form, onSubmit } = useLoginForm(returnTo)
  const { isSubmitting, errors } = form.formState

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FieldGroup className="gap-4">
        <AuthTextField
          control={form.control}
          name="email"
          id="login-email"
          label="E-mail"
          type="email"
          autoComplete="email"
          placeholder="voce@email.com"
        />
        <AuthTextField
          control={form.control}
          name="password"
          id="login-password"
          label="Senha"
          type="password"
          autoComplete="current-password"
          placeholder="Sua senha"
          labelAction={
            <Link
              to="/forgot-password"
              className="rounded-sm text-body-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Esqueceu a senha?
            </Link>
          }
        />
      </FieldGroup>
      {errors.root && (
        <Alert variant="destructive">
          <AlertDescription>{errors.root.message}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-3">
        <Button type="submit" variant="brand" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Entrando…" : "Entrar"}
        </Button>
        <Link
          to="/verification-email"
          className="self-center rounded-sm text-body-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Verificar meu e-mail
        </Link>
      </div>
    </form>
  )
}
