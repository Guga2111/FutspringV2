import { SquareLock02Icon } from "@hugeicons/core-free-icons"
import { Link } from "react-router-dom"
import { AuthHeader } from "@/components/auth/AuthHeader"
import { AuthTextField } from "@/components/auth/AuthTextField"
import { BackToLogin } from "@/components/auth/BackToLogin"
import { useResetPasswordForm } from "@/components/auth/hooks/useResetPasswordForm"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { PASSWORD_MIN_LENGTH } from "@/schemas/auth"

// The API error for a bad link (400 "Link inválido ou expirado…") lands on root, next to the way out
export function ResetPasswordForm({ token }: { token: string }) {
  const { form, onSubmit } = useResetPasswordForm(token)
  const { isSubmitting, errors } = form.formState

  return (
    <div className="flex flex-col gap-6">
      <AuthHeader icon={SquareLock02Icon} title="Crie uma nova senha">
        Depois de salvar, você entra de novo com a nova senha em todos os dispositivos.
      </AuthHeader>
      <Card className="p-5 md:p-6">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          <FieldGroup className="gap-4">
            <AuthTextField
              control={form.control}
              name="newPassword"
              id="new-password"
              label="Nova senha"
              type="password"
              autoComplete="new-password"
              placeholder="Crie uma nova senha"
              autoFocus
              description={`Pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`}
            />
            <AuthTextField
              control={form.control}
              name="confirmPassword"
              id="confirm-password"
              label="Confirme a nova senha"
              type="password"
              autoComplete="new-password"
              placeholder="Repita a nova senha"
            />
          </FieldGroup>
          {errors.root && (
            <Alert variant="destructive">
              <AlertDescription>
                {errors.root.message}{" "}
                <Link
                  to="/forgot-password"
                  className="rounded-sm font-medium underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Pedir um novo link
                </Link>
              </AlertDescription>
            </Alert>
          )}
          <Button type="submit" variant="brand" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Salvando…" : "Salvar nova senha"}
          </Button>
        </form>
      </Card>
      <BackToLogin />
    </div>
  )
}
