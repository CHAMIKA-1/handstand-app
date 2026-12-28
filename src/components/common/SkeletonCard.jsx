export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <div className={`pro-card rounded-2xl p-4 space-y-3 overflow-hidden ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="h-3.5 w-28 rounded-full shimmer-bar" />
        <div className="h-5 w-16 rounded-full shimmer-bar" />
      </div>
      <div className="h-5 w-3/4 rounded-lg shimmer-bar" />
      {Array.from({ length: Math.max(1, lines - 1) }).map((_, idx) => (
        <div
          key={idx}
          className={`h-3 rounded-lg shimmer-bar ${idx % 2 === 0 ? 'w-full' : 'w-2/3'}`}
        />
      ))}
    </div>
  );
}

export function PageLoadingSkeleton() {
  return (
    <div className="space-y-4 pb-6" aria-label="Loading screen">
      <SkeletonCard lines={2} />
      <SkeletonCard lines={4} />
      <SkeletonCard lines={3} />
    </div>
  );
}

export function WorkoutSkeleton() {
  return (
    <div className="space-y-4 pb-6" aria-label="Loading workout plan">
      <div className="pro-card rounded-2xl p-3.5 flex items-center gap-3">
        <div className="w-11 h-11 rounded-full shimmer-bar shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 w-36 rounded-lg shimmer-bar" />
          <div className="h-2.5 w-48 rounded-lg shimmer-bar" />
        </div>
      </div>
      <SkeletonCard lines={4} />
      <SkeletonCard lines={2} />
      <SkeletonCard lines={2} />
    </div>
  );
}

export function StrengthSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading strength routine">
      <SkeletonCard lines={3} />
      <SkeletonCard lines={4} />
      <SkeletonCard lines={3} />
    </div>
  );
}
