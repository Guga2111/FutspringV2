import { Toaster } from "sonner"

// Sonner renders light toasts unless told otherwise, so it follows the app theme here
export function ThemedToaster() {
  // top-center: bottom-right would cover the chat button
  return <Toaster position="top-center" theme="dark" />
}
