import type { RouteId } from '../types/emulation';

interface SkeletonBlockProps {
  className?: string;
}

export function SkeletonBlock({ className = '' }: SkeletonBlockProps) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-lg bg-surface-container skeleton-shimmer ${className}`}
    />
  );
}

export function CardGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-9 w-9 rounded-lg" />
          </div>
          <SkeletonBlock className="h-8 w-20" />
          <SkeletonBlock className="h-3.5 w-36" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <SkeletonBlock className="h-9 w-56" />
          <SkeletonBlock className="h-9 w-36" />
          <SkeletonBlock className="h-9 w-36" />
        </div>
        <SkeletonBlock className="h-9 w-32" />
      </div>
      <div className="divide-y divide-outline-variant">
        <div className="px-4 py-3 bg-surface-container-low/60 grid grid-cols-5 gap-4">
          <SkeletonBlock className="h-4 w-20" />
          <SkeletonBlock className="h-4 w-32" />
          <SkeletonBlock className="h-4 w-24" />
          <SkeletonBlock className="h-4 w-28" />
          <SkeletonBlock className="h-4 w-16 ml-auto" />
        </div>
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="px-4 py-4 grid grid-cols-5 gap-4 items-center">
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-4 w-40" />
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-6 w-24 rounded-full" />
            <SkeletonBlock className="h-4 w-20 ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col items-center gap-4">
        <SkeletonBlock className="h-24 w-24 rounded-2xl" />
        <SkeletonBlock className="h-5 w-40" />
        <SkeletonBlock className="h-4 w-28" />
        <div className="w-full pt-4 border-t border-outline-variant flex flex-col gap-3">
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-3/4" />
        </div>
      </div>
      <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-5">
        <SkeletonBlock className="h-6 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SkeletonBlock className="h-11 w-full" />
          <SkeletonBlock className="h-11 w-full" />
          <SkeletonBlock className="h-11 w-full" />
          <SkeletonBlock className="h-11 w-full" />
        </div>
        <SkeletonBlock className="h-24 w-full" />
      </div>
    </div>
  );
}

export function PageSkeleton({ route }: { route: RouteId }) {
  if (
    route === 'profile' ||
    route === 'subject-detail' ||
    route === 'personnel-detail' ||
    route === 'user-form' ||
    route === 'criterion-form' ||
    route === 'personnel-form'
  ) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true" aria-label="Đang tải dữ liệu">
        <DetailSkeleton />
      </div>
    );
  }

  if (route === 'dashboard' || route === 'classification' || route === 'report') {
    return (
      <div className="flex flex-col gap-6" aria-busy="true" aria-label="Đang tải dữ liệu">
        <CardGridSkeleton count={4} />
        <TableSkeleton rows={5} />
      </div>
    );
  }

  if (route === 'settings' || route === 'thresholds') {
    return (
      <div className="flex flex-col gap-6" aria-busy="true" aria-label="Đang tải dữ liệu">
        <CardGridSkeleton count={3} />
        <DetailSkeleton />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Đang tải dữ liệu">
      <TableSkeleton rows={6} />
    </div>
  );
}
