import { PageContainer } from "@/components/layout/PageContainer"
import { Skeleton } from "@/components/ui/skeleton"

// Same shape as the loaded page: header, numbers strip, tabs and the first cards
export function ProfileSkeleton() {
  return (
    <PageContainer className="gap-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:gap-5">
        <Skeleton className="size-20 rounded-full md:size-24" />
        <div className="flex flex-col gap-2 md:pb-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-5 w-56" />
        </div>
      </div>
      <Skeleton className="h-[88px] w-full rounded-inset md:h-10" />
      <Skeleton className="h-10 w-full rounded-control md:w-80" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-[120px] rounded-card lg:col-span-3" />
        <Skeleton className="h-[340px] rounded-card" />
        <Skeleton className="h-[340px] rounded-card lg:col-span-2" />
      </div>
    </PageContainer>
  )
}
