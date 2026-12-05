import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

export function HomeReadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Alert variant="destructive" className="flex flex-wrap items-center justify-between gap-2">
      <AlertDescription>{message}</AlertDescription>
      <Button variant="outline" size="sm" onClick={onRetry}>Tentar novamente</Button>
    </Alert>
  )
}
