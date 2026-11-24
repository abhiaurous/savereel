export function SkeletonLoader() {
  return (
    <div className="w-full max-w-hero mx-auto mt-8 p-6 rounded-card border border-border bg-surface animate-pulse">
      <div className="flex flex-col sm:flex-row gap-5">
        {/* Thumbnail skeleton */}
        <div className="w-full sm:w-60 aspect-video bg-border/60 rounded-card shrink-0" />

        {/* Info skeleton */}
        <div className="flex-1 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="w-20 h-4 bg-border/60 rounded-pill" />
            <div className="w-full h-5 bg-border/60 rounded-card" />
            <div className="w-3/4 h-5 bg-border/60 rounded-card" />
          </div>

          <div className="flex items-center gap-3">
            <div className="w-28 h-3.5 bg-border/60 rounded-card" />
            <div className="w-16 h-3.5 bg-border/60 rounded-card" />
          </div>
        </div>
      </div>

      {/* Tabs & Format list skeleton */}
      <div className="mt-6 pt-5 border-t border-border space-y-3">
        <div className="flex gap-2">
          <div className="w-24 h-8 bg-border/60 rounded-card" />
          <div className="w-24 h-8 bg-border/60 rounded-card" />
        </div>

        <div className="space-y-2 pt-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-12 bg-bg border border-border rounded-card flex items-center justify-between px-4"
            >
              <div className="w-28 h-3.5 bg-border/60 rounded-card" />
              <div className="w-20 h-3.5 bg-border/60 rounded-card" />
              <div className="w-24 h-7 bg-border/60 rounded-card" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
