import { useRef, useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { Button } from "@/components/ui/button"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"

function SessionDetails() {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <>
      <Button ref={triggerRef} type="button" variant="brand" onClick={() => setOpen(true)}>
        Ver detalhes da sessão
      </Button>
      <ResponsiveDialog open={open} onOpenChange={setOpen}>
        <ResponsiveDialogContent restoreFocus={triggerRef}>
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>Detalhes da sessão</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>Quarta-feira, às 19h, na Quadra da Vila.</ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <ResponsiveDialogFooter>
            <Button type="button" variant="brand" onClick={() => setOpen(false)}>Entendi</Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </>
  )
}

const meta = {
  title: "Componentes/Diálogo responsivo",
  component: SessionDetails,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof SessionDetails>

export default meta
type Story = StoryObj<typeof meta>

export const Interactive: Story = { name: "Detalhes da sessão" }
