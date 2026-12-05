import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { requestVerificationEmail } from "@/api/auth"
import { applyServerErrors } from "@/lib/form-errors"
import { forgotPasswordSchema, type ForgotPasswordValues } from "@/schemas/auth"

interface VerificationEmailOptions {
  initialEmail?: string
  initialSent?: boolean
}

// Requests or resends the e-mail verification link; the API stays generic to avoid user enumeration
export function useVerificationEmailForm({ initialEmail = "", initialSent = false }: VerificationEmailOptions) {
  const [sent, setSent] = useState(initialSent)
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: initialEmail },
  })

  async function onSubmit({ email }: ForgotPasswordValues) {
    try {
      await requestVerificationEmail(email)
      setSent(true)
    } catch (error) {
      applyServerErrors(form, error, "Não foi possível enviar o link. Tente novamente.")
    }
  }

  return { form, sent, onSubmit: form.handleSubmit(onSubmit) }
}
