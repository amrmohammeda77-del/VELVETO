import type { CSSProperties } from 'react';

interface ProductCardSkeletonProps {
  index?: number;
}

export function ProductCardSkeleton({ index = 0 }: ProductCardSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      style={{ '--stagger': Math.min(index, 8) } as CSSProperties}
      className="card-enter flex flex-col bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] rounded-xl overflow-hidden"
    >
      <div className="skeleton-shimmer aspect-[4/3] bg-[#E5EDF7] dark:bg-[#131A28]" />

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="skeleton-shimmer h-3 w-28 rounded bg-[#E5EDF7] dark:bg-[#162033]" />
            <div className="skeleton-shimmer h-3 w-14 rounded bg-[#E5EDF7] dark:bg-[#162033]" />
          </div>
          <div className="skeleton-shimmer h-5 w-3/4 rounded bg-[#D8E2EE] dark:bg-[#1D273B]" />
          <div className="skeleton-shimmer h-3 w-1/2 rounded bg-[#E5EDF7] dark:bg-[#162033]" />
        </div>

        <div className="pt-3 border-t border-[#E7EEF6] dark:border-[#1D273B] flex items-center justify-between gap-3">
          <div className="skeleton-shimmer h-5 w-24 rounded bg-[#D8E2EE] dark:bg-[#1D273B]" />
          <div className="skeleton-shimmer h-9 w-24 rounded-lg bg-[#E5EDF7] dark:bg-[#162033]" />
        </div>
      </div>
    </div>
  );
}

export function CatalogSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading catalog"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
    >
      <aside className="hidden lg:block lg:col-span-3 p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-5">
        <div className="flex items-center justify-between">
          <div className="skeleton-shimmer h-4 w-24 rounded bg-[#D8E2EE] dark:bg-[#1D273B]" />
          <div className="skeleton-shimmer h-3 w-16 rounded bg-[#E5EDF7] dark:bg-[#162033]" />
        </div>
        <div className="space-y-2">
          <div className="skeleton-shimmer h-3 w-20 rounded bg-[#E5EDF7] dark:bg-[#162033]" />
          <div className="skeleton-shimmer h-10 w-full rounded-lg bg-[#E5EDF7] dark:bg-[#131A28]" />
        </div>
        <div className="space-y-2">
          <div className="skeleton-shimmer h-3 w-16 rounded bg-[#E5EDF7] dark:bg-[#162033]" />
          <div className="grid grid-cols-2 gap-1.5">
            <div className="skeleton-shimmer h-9 rounded-lg bg-[#E5EDF7] dark:bg-[#131A28]" />
            <div className="skeleton-shimmer h-9 rounded-lg bg-[#E5EDF7] dark:bg-[#131A28]" />
            <div className="skeleton-shimmer h-9 rounded-lg bg-[#E5EDF7] dark:bg-[#131A28]" />
            <div className="skeleton-shimmer h-9 rounded-lg bg-[#E5EDF7] dark:bg-[#131A28]" />
          </div>
        </div>
        <div className="space-y-2">
          <div className="skeleton-shimmer h-3 w-24 rounded bg-[#E5EDF7] dark:bg-[#162033]" />
          <div className="skeleton-shimmer h-10 w-full rounded-lg bg-[#E5EDF7] dark:bg-[#131A28]" />
        </div>
        <div className="space-y-2 pt-2 border-t border-[#E7EEF6] dark:border-[#1D273B]">
          <div className="skeleton-shimmer h-3.5 w-28 rounded bg-[#E5EDF7] dark:bg-[#162033]" />
          <div className="skeleton-shimmer h-3.5 w-24 rounded bg-[#E5EDF7] dark:bg-[#162033]" />
        </div>
      </aside>

      <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <ProductCardSkeleton key={idx} index={idx} />
        ))}
      </div>
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading product"
      className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-10"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        <div className="lg:col-span-6 space-y-4">
          <div className="skeleton-shimmer aspect-[4/3] rounded-xl bg-[#E5EDF7] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B]" />
          <div className="flex gap-2.5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="skeleton-shimmer w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-[#E5EDF7] dark:bg-[#131A28]"
              />
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3 border-b border-[#D8E2EE] dark:border-[#1D273B] pb-5">
            <div className="skeleton-shimmer h-3.5 w-36 rounded bg-[#E5EDF7] dark:bg-[#162033]" />
            <div className="skeleton-shimmer h-9 w-2/3 rounded bg-[#D8E2EE] dark:bg-[#1D273B]" />
            <div className="skeleton-shimmer h-3.5 w-40 rounded bg-[#E5EDF7] dark:bg-[#162033]" />
          </div>
          <div className="space-y-2">
            <div className="skeleton-shimmer h-4 w-full rounded bg-[#E5EDF7] dark:bg-[#162033]" />
            <div className="skeleton-shimmer h-4 w-5/6 rounded bg-[#E5EDF7] dark:bg-[#162033]" />
          </div>
          <div className="skeleton-shimmer h-8 w-32 rounded bg-[#D8E2EE] dark:bg-[#1D273B]" />
          <div className="flex gap-2.5">
            <div className="skeleton-shimmer h-14 w-28 rounded-lg bg-[#E5EDF7] dark:bg-[#131A28]" />
            <div className="skeleton-shimmer h-14 w-28 rounded-lg bg-[#E5EDF7] dark:bg-[#131A28]" />
          </div>
          <div className="flex gap-3 pt-2">
            <div className="skeleton-shimmer h-12 w-32 rounded-lg bg-[#E5EDF7] dark:bg-[#131A28]" />
            <div className="skeleton-shimmer h-12 flex-1 rounded-lg bg-[#D8E2EE] dark:bg-[#1D273B]" />
            <div className="skeleton-shimmer h-12 w-12 rounded-lg bg-[#E5EDF7] dark:bg-[#131A28]" />
          </div>
        </div>
      </div>
    </div>
  );
}
