import type { Meta, StoryObj } from "@storybook/react-vite"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const meta = {
  title: "Componentes/Abas",
  parameters: { controls: { disable: true } },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Text: Story = {
  name: "Com sublinhado",
  render: () => (
    <Tabs defaultValue="overview">
      <TabsList aria-label="Sessão" variant="text">
        <TabsTrigger value="overview" variant="text">Visão geral</TabsTrigger>
        <TabsTrigger value="attendance" variant="text">Confirmados</TabsTrigger>
      </TabsList>
      <TabsContent className="px-3 text-body" value="overview">Quarta-feira, às 19h</TabsContent>
      <TabsContent className="px-3 text-body" value="attendance">2 de 12 vagas preenchidas</TabsContent>
    </Tabs>
  ),
}
