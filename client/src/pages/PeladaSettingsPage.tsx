import type { ReactNode } from "react"
import { PageContainer } from "@/components/layout/PageContainer"
import { Link, useParams } from "react-router-dom"
import { AwardSettingsCard } from "@/components/pelada-settings/awards/AwardSettingsCard"
import { AutomationCard } from "@/components/pelada-settings/AutomationCard"
import { DangerZone } from "@/components/pelada-settings/DangerZone"
import { FirstSeasonCard } from "@/components/pelada-settings/FirstSeasonCard"
import { usePeladaSettings } from "@/components/pelada-settings/hooks/usePeladaSettings"
import { InterseasonCard } from "@/components/pelada-settings/InterseasonCard"
import { LancesSettingsCard } from "@/components/pelada-settings/lances/LancesSettingsCard"
import { InfoCard } from "@/components/pelada-settings/InfoCard"
import { PeladaPageHeader } from "@/components/pelada/PeladaPageHeader"
import { LocationCard } from "@/components/pelada-settings/LocationCard"
import { ScheduleCard } from "@/components/pelada-settings/ScheduleCard"
import { SettingsNav, type SettingsSection } from "@/components/pelada-settings/SettingsNav"
import { SlotsCard } from "@/components/pelada-settings/SlotsCard"
import { SettingsCard, SettingsGroup } from "@/components/SettingsCard"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useMobileHeader } from "@/hooks/useMobileShell"
import { useAuth } from "@/hooks/useAuth"
import { useScrollToHash } from "@/hooks/useScrollToHash"
import { areaPath, peladaRole } from "@/utils/peladaAreas"

const SECTIONS: SettingsSection[] = [
  { id: "informacoes", label: "Informações" },
  { id: "horario", label: "Horário" },
  { id: "local", label: "Local" },
  { id: "vagas", label: "Vagas" },
  { id: "automacao", label: "Automação" },
  { id: "temporadas", label: "Temporadas" },
  { id: "premios", label: "Prêmios" },
  { id: "lances", label: "Lances" },
  { id: "transferir", label: "Transferir pelada" },
  { id: "excluir", label: "Excluir pelada" },
]

export default function PeladaSettingsPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const { pelada, nextDaily, loading, accessDenied, error, merge, retry } = usePeladaSettings(id)

  useMobileHeader({ title: pelada?.name, pelada: pelada ? { image: pelada.image } : undefined })

  const isAdmin = pelada?.members.find((m) => m.id === user?.id)?.isAdmin ?? false
  const isCreator = pelada != null && user != null && pelada.creatorId === user.id
  // e.g. #transferir from the account deletion's pending items
  useScrollToHash(!loading && pelada !== null)

  let content: ReactNode
  if (loading) {
    content = <SettingsSkeleton />
  } else if (accessDenied || (pelada && !isAdmin)) {
    content = (
      <div className="flex flex-col items-center justify-center gap-2 py-24 text-center">
        <h2 className="text-heading font-medium">Acesso negado</h2>
        <p className="text-muted-foreground">
          {accessDenied ? "Você não faz parte desta pelada." : "Apenas os admins podem alterar as configurações da pelada."}
        </p>
        {pelada && (
          <Button variant="outline" className="mt-4" asChild>
            <Link to={areaPath(pelada.id, "overview")}>Voltar para a pelada</Link>
          </Button>
        )}
      </div>
    )
  } else if (error || !pelada) {
    content = (
      <Alert variant="destructive" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <AlertDescription>Não foi possível carregar a pelada.</AlertDescription>
        <Button variant="outline" size="sm" onClick={retry}>
          Tentar de novo
        </Button>
      </Alert>
    )
  } else {
    // key: after a transfer or another pelada, the forms start from the saved values
    content = (
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_200px]">
        <div className="flex min-w-0 flex-col gap-8" key={pelada.id}>
          <SettingsGroup label="Pelada">
            <InfoCard pelada={pelada} onSaved={merge} />
            <ScheduleCard pelada={pelada} onSaved={merge} />
            <LocationCard pelada={pelada} onSaved={merge} />
          </SettingsGroup>
          <SettingsGroup label="Sessões">
            <SlotsCard pelada={pelada} nextDaily={nextDaily} onSaved={merge} />
            <AutomationCard pelada={pelada} onSaved={merge} />
          </SettingsGroup>
          <SettingsGroup label="Temporadas">
            {pelada.firstSeason ? (
              <FirstSeasonCard
                peladaId={pelada.id}
                season={pelada.firstSeason}
                locked={pelada.subscription?.writable === false}
                onSaved={merge}
              />
            ) : (
              <SettingsCard id="temporadas" title="Primeira temporada" description="Nenhuma primeira temporada configurada." />
            )}
            <InterseasonCard pelada={pelada} onSaved={merge} />
          </SettingsGroup>
          <SettingsGroup label="Prêmios">
            <AwardSettingsCard pelada={pelada} onSaved={merge} />
          </SettingsGroup>
          <LancesSettingsCard peladaId={pelada.id} locked={pelada.subscription?.writable === false} />
          <SettingsGroup label="Zona de perigo">
            <DangerZone pelada={pelada} isCreator={isCreator} onTransferred={merge} />
          </SettingsGroup>
        </div>
        <aside className="hidden lg:block">
          <div className="sticky top-[calc(var(--app-header-h)+1.5rem)]">
            <SettingsNav sections={SECTIONS} />
          </div>
        </aside>
      </div>
    )
  }

  return (
    <div className="page-enter flex flex-1 flex-col">
      <PageContainer>
        {id && (
          <PeladaPageHeader
            peladaId={id}
            peladaName={pelada?.name ?? null}
            peladaImage={pelada?.image ?? null}
            current="settings"
            role={peladaRole(isAdmin, isCreator)}
            title="Configurações"
            description="Gerencie as informações, o horário e as vagas da pelada. Preferências são salvas automaticamente; os demais blocos têm botão próprio."
          />
        )}
        {content}
      </PageContainer>
    </div>
  )
}

// Shaped like the page: cards with a header, fields and a footer, and the index from lg
function SettingsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_200px]">
      <div className="flex flex-col gap-4">
        <Skeleton className="h-3 w-16" />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-56 w-full rounded-card" />
        ))}
      </div>
      <div className="hidden flex-col gap-2 lg:flex">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-8 w-full rounded-md" />
        ))}
      </div>
    </div>
  )
}
