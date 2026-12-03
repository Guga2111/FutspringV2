import { Alert02Icon } from "@hugeicons/core-free-icons"
import { Link, useSearchParams } from "react-router-dom"
import { AuthHeader } from "@/components/auth/AuthHeader"
import { AuthLayout } from "@/components/auth/AuthLayout"
import { BackToLogin } from "@/components/auth/BackToLogin"
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

// Opened from the e-mail link: /reset-password?token=…
export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get("token")

  return <AuthLayout>{token ? <ResetPasswordForm token={token} /> : <MissingTokenCard />}</AuthLayout>
}

function MissingTokenCard() {
  return (
    <div className="flex flex-col gap-6">
      <AuthHeader icon={Alert02Icon} tone="destructive" title="Link incompleto">
        Abra o link exatamente como chegou no e-mail ou peça um novo para redefinir a senha.
      </AuthHeader>
      <Card className="flex flex-col gap-3 p-5 md:p-6">
        <Button asChild variant="brand" size="lg" className="w-full">
          <Link to="/forgot-password">Pedir um novo link</Link>
        </Button>
      </Card>
      <BackToLogin />
    </div>
  )
}
