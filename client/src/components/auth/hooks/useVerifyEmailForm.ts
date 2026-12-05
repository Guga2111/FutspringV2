import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { verifyEmail } from "@/api/auth"
import { applyServerErrors } from "@/lib/form-errors"
import { verifyEmailSchema, type VerifyEmailValues } from "@/schemas/auth"

// Verifies the account e-mail only on explicit submission with the account password; never stores the token
export function useVerifyEmailForm(token: string | null) {
  const [verified, setVerified] = useState(false)
  const form = useForm<VerifyEmailValues>({
    resolver: zodResolver(verifyEmailSchema),
    defaultValues: { password: "" },
  })

  async function onSubmit({ password }: VerifyEmailValues) {
    if (!token) return
    try {
      await verifyEmail({ token, password })
      setVerified(true)
      form.reset()
    } catch (error) {
      applyServerErrors(form, error, "Não foi possível verificar seu e-mail.")
    }
  }

  return { form, verified, onSubmit: form.handleSubmit(onSubmit) }
}
