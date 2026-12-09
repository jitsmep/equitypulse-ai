export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Hero Skeleton */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="flex items-center gap-2">
              <div className="h-6 w-24 rounded-md bg-slate-800" />
              <div className="h-6 w-32 rounded-full bg-slate-800" />
            </div>
            <div className="h-9 w-3/4 rounded-lg bg-slate-800" />
            <div className="h-10 w-48 rounded-lg bg-slate-800" />
          </div>
          <div className="lg:col-span-4 flex flex-col justify-center space-y-3">
            <div className="h-12 w-full rounded-xl bg-slate-800" />
            <div className="h-4 w-2/3 rounded bg-slate-800" />
            <div className="h-3 w-full rounded-full bg-slate-800" />
          </div>
          <div className="lg:col-span-3">
            <div className="h-44 w-full rounded-xl bg-slate-800" />
          </div>
        </div>
      </div>

      {/* 6 KPI Skeletons */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-32 rounded-xl border border-slate-800/80 bg-slate-900/60 p-5"
          >
            <div className="flex justify-between">
              <div className="h-4 w-28 rounded bg-slate-800" />
              <div className="h-5 w-16 rounded-full bg-slate-800" />
            </div>
            <div className="mt-4 h-8 w-24 rounded bg-slate-800" />
            <div className="mt-3 h-3 w-40 rounded bg-slate-800" />
          </div>
        ))}
      </div>

      {/* Secular Demand & News Skeletons */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-80 rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6 lg:col-span-7" />
        <div className="h-80 rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6 lg:col-span-5" />
      </div>
    </div>
  );
}
