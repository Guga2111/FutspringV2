import { Link, useLocation, useSearchParams } from "react-router-dom"
import { AppDownloadLinks, AppDownloadPanel } from "@/components/auth/AppDownload"
import { AuthLayout } from "@/components/auth/AuthLayout"
import { LoginForm } from "@/components/auth/LoginForm"
import { RegisterForm } from "@/components/auth/RegisterForm"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card } from "@/components/ui/card"
import { textTabClass } from "@/components/ui/tabs-variants"
import { cn } from "@/lib/utils"
import { authReturnTo } from "@/utils/authReturn"

type Tab = "login" | "register"

const TABS: { id: Tab; label: string }[] = [
  { id: "login", label: "Entrar" },
  { id: "register", label: "Criar conta" },
]

const copy: Record<Tab, { title: string; description: string; switchPrompt: string; switchLabel: string; other: Tab }> = {
  login: {
    title: "Entrar no Futspring",
    description: "Suas peladas, jogos e números num só lugar.",
    switchPrompt: "Novo por aqui?",
    switchLabel: "Criar conta",
    other: "register",
  },
  register: {
    title: "Crie sua conta",
    description: "Presença, times, resultados e ranking da pelada.",
    switchPrompt: "Já tem conta?",
    switchLabel: "Entrar",
    other: "login",
  },
}

// The tab lives in ?tab= and the destination in ?returnTo= (kept when switching)
export default function AuthPage() {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const returnTo = authReturnTo(searchParams.get("returnTo"), location.state)
  const tab: Tab = searchParams.get("tab") === "register" ? "register" : "login"
  const text = copy[tab]

  function tabSearch(target: Tab) {
    const next = new URLSearchParams(searchParams)
    next.set("tab", target)
    next.set("returnTo", returnTo)
    if (target === "register") next.delete("expired")
    return next.toString()
  }

  return (
    <AuthLayout aside={<AppDownloadPanel />}>
      <div className="flex flex-col gap-5">
        <header className="flex flex-col gap-2">
          <h1 className="text-page font-medium md:text-page-lg">{text.title}</h1>
          <p className="text-body text-muted-foreground md:text-body-lg">{text.description}</p>
        </header>

        <nav aria-label="Acesso à conta" className="-ml-3.5 flex items-center gap-1">
          {TABS.map(({ id, label }) => (
            <Link
              key={id}
              to={{ search: tabSearch(id) }}
              replace
              state={location.state}
              aria-current={tab === id ? "page" : undefined}
              className={cn(textTabClass, "inline-flex items-center text-body")}
            >
              {label}
            </Link>
          ))}
        </nav>

        {searchParams.get("expired") === "1" && (
          <Alert role="status" className="rounded-inset border-border bg-card-elevated">
            <AlertDescription>Sua sessão expirou. Entre novamente para continuar.</AlertDescription>
          </Alert>
        )}

        <Card className="p-5 md:p-6">
          {tab === "login" ? <LoginForm returnTo={returnTo} /> : <RegisterForm returnTo={returnTo} />}
        </Card>

        <p className="text-body text-muted-foreground">
          {text.switchPrompt}{" "}
          <Link
            to={{ search: tabSearch(text.other) }}
            replace
            state={location.state}
            className="rounded-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {text.switchLabel}
          </Link>
        </p>

        <AppDownloadLinks />
      </div>
    </AuthLayout>
  )
}
