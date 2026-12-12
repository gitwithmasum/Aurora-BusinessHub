export default function ModulesLoading() {
  return (
    <div className="aurora-fade-slide space-y-5" aria-busy="true" aria-label="Loading module">
      <div className="aurora-glass flex items-center justify-between rounded-[26px] p-5">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 animate-pulse rounded-2xl bg-white/10" />
          <div className="space-y-2">
            <div className="h-5 w-48 animate-pulse rounded-lg bg-white/10" />
            <div className="h-3 w-72 animate-pulse rounded-lg bg-white/[0.06]" />
          </div>
        </div>
        <div className="hidden gap-2 sm:flex">
          <div className="h-8 w-24 animate-pulse rounded-full bg-white/10" />
          <div className="h-8 w-28 animate-pulse rounded-full bg-white/10" />
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="aurora-glass rounded-[22px] p-4 space-y-2.5">
            <div className="h-3 w-24 animate-pulse rounded bg-white/10" />
            <div className="h-7 w-32 animate-pulse rounded bg-white/15" />
            <div className="h-3 w-28 animate-pulse rounded bg-white/[0.06]" />
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="aurora-glass h-64 animate-pulse rounded-[24px] lg:col-span-2" />
        <div className="aurora-glass h-64 animate-pulse rounded-[24px]" />
      </div>
    </div>
  );
}
