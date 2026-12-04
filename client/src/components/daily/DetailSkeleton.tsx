import { PageContainer } from "@/components/layout/PageContainer"
import { Skeleton } from "@/components/ui/skeleton"

// Shaped like the session page: header, attendance card, list
export default function DetailSkeleton() {
  return (
    <PageContainer>
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-9 w-72 max-w-full rounded-lg md:h-10" />
        <Skeleton className="h-4 w-52" />
      </div>
      <Skeleton className="h-[156px] w-full rounded-card" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-7 w-56 rounded-lg" />
        <div className="grid grid-cols-1 gap-4 md:gap-5 min-[1100px]:grid-cols-2">
          <Skeleton className="h-64 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      </div>
    </PageContainer>
  )
}
