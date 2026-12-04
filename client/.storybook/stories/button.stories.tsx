import type { Meta, StoryObj } from "@storybook/react-vite"
import { Button } from "@/components/ui/button"

const meta = {
  title: "Componentes/Botão",
  component: Button,
  args: { children: "Confirmar presença", type: "button", variant: "brand" },
  argTypes: {
    children: { control: "text" },
    variant: {
      control: "select",
      options: ["brand", "default", "secondary", "outline", "ghost", "link", "destructive", "destructive-ghost"],
    },
    size: { control: "select", options: ["default", "sm", "lg"] },
    disabled: { control: "boolean" },
  },
  parameters: { controls: { include: ["children", "variant", "size", "disabled"] } },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Primary: Story = { name: "Ação principal" }

export const Disabled: Story = {
  name: "Desabilitado",
  args: { disabled: true },
}
