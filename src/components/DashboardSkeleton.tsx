function ShimmerBlock({ className }: { className: string }) {
  return (
    <div
      className={`animate-shimmer rounded-lg bg-gradient-to-r from-slate-200/80 via-slate-100 to-slate-200/80 dark:from-zinc-800/80 dark:via-zinc-700/50 dark:to-zinc-800/80 ${className}`}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* 3-Column Bento Hero Skeleton */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="card-editorial space-y-5 rounded-2xl p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <ShimmerBlock className="h-5 w-16" />
              <ShimmerBlock className="h-5 w-14" />
            </div>
            <div className="flex gap-2">
              <ShimmerBlock className="h-6 w-16 rounded-full" />
              <ShimmerBlock className="h-6 w-16 rounded-full" />
            </div>
          </div>
          <div className="space-y-2">
            <ShimmerBlock className="h-7 w-3/4" />
            <ShimmerBlock className="h-4 w-1/2" />
            <ShimmerBlock className="mt-3 h-10 w-40" />
          </div>
          <ShimmerBlock className="h-24 w-full rounded-xl" />
        </div>

        <div className="card-editorial flex flex-col items-center justify-between rounded-2xl p-5 lg:col-span-3">
          <ShimmerBlock className="h-4 w-32 self-start" />
          <ShimmerBlock className="h-32 w-32 rounded-full" />
          <ShimmerBlock className="h-6 w-36 rounded-full" />
        </div>

        <div className="card-editorial flex flex-col justify-between rounded-2xl p-5 lg:col-span-4">
          <div className="flex justify-between">
            <ShimmerBlock className="h-4 w-36" />
            <ShimmerBlock className="h-4 w-20 rounded-full" />
          </div>
          <div className="space-y-4">
            <ShimmerBlock className="h-9 w-full" />
            <ShimmerBlock className="h-9 w-full" />
            <ShimmerBlock className="h-9 w-full" />
          </div>
          <ShimmerBlock className="h-3 w-2/3" />
        </div>
      </div>

      {/* 6 KPI Card Shimmers */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="card-editorial space-y-4 rounded-2xl p-5">
            <div className="flex justify-between">
              <ShimmerBlock className="h-4 w-28" />
              <ShimmerBlock className="h-5 w-16 rounded-full" />
            </div>
            <ShimmerBlock className="h-8 w-24" />
            <div className="space-y-2">
              <ShimmerBlock className="h-1.5 w-full rounded-full" />
              <ShimmerBlock className="h-3 w-44" />
            </div>
          </div>
        ))}
      </div>

      {/* Thesis + 2-Column News Shimmers */}
      <div className="card-editorial space-y-3 rounded-2xl p-6">
        <ShimmerBlock className="h-4 w-40" />
        <ShimmerBlock className="h-4 w-full" />
        <ShimmerBlock className="h-4 w-5/6" />
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="card-editorial space-y-3 rounded-2xl p-5">
            <div className="flex justify-between">
              <ShimmerBlock className="h-4 w-28" />
              <ShimmerBlock className="h-5 w-16 rounded-full" />
            </div>
            <ShimmerBlock className="h-5 w-full" />
            <ShimmerBlock className="h-4 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
