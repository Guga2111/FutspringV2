import { Skeleton } from "@/components/ui/skeleton"

// Shaped like the pelada workspace: banner, summary, and rows
export function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <Skeleton className="h-[190px] w-full rounded-card md:h-[230px]" />
      <Skeleton className="h-10 w-full rounded-full md:w-[340px]" />
      <div className="grid gap-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-12 rounded-xl" />
        ))}
      </div>
    </div>
  )
}
