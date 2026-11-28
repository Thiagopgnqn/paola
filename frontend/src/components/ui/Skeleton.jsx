import React from 'react';

export const Skeleton = ({ className = '', ...props }) => {
  return (
    <div
      className={`animate-pulse bg-surface-hover rounded-[12px] ${className}`}
      {...props}
    />
  );
};

export const ProductCardSkeleton = () => {
  return (
    <div className="flex flex-col" aria-hidden="true">
      <Skeleton className="aspect-[4/5] w-full rounded-[12px]" />
      <div className="pt-2.5 space-y-2">
        <Skeleton className="h-4 w-4/5 rounded-[6px]" />
        <Skeleton className="h-4 w-1/3 rounded-[6px]" />
        <div className="flex items-center gap-1.5 pt-0.5">
          <Skeleton className="w-3.5 h-3.5 rounded-full" />
          <Skeleton className="w-3.5 h-3.5 rounded-full" />
          <Skeleton className="w-3.5 h-3.5 rounded-full" />
        </div>
      </div>
    </div>
  );
};

export const FilterSidebarSkeleton = () => (
  <div className="space-y-5 min-h-[640px]" aria-hidden="true">
    <Skeleton className="h-11 w-full rounded-[10px]" />
    <div className="space-y-2.5 pt-2 border-t border-border">
      <Skeleton className="h-5 w-24 rounded-[6px]" />
      <Skeleton className="h-9 w-full rounded-[8px]" />
      <Skeleton className="h-9 w-full rounded-[8px]" />
      <Skeleton className="h-9 w-full rounded-[8px]" />
      <Skeleton className="h-9 w-full rounded-[8px]" />
    </div>
    <div className="space-y-2.5 pt-2 border-t border-border">
      <Skeleton className="h-5 w-16 rounded-[6px]" />
      <div className="grid grid-cols-4 gap-1.5">
        {[...Array(8)].map((_, i) => (
          <Skeleton key={i} className="h-11 w-full rounded-[10px]" />
        ))}
      </div>
    </div>
    <div className="space-y-2.5 pt-2 border-t border-border">
      <Skeleton className="h-5 w-16 rounded-[6px]" />
      <div className="flex flex-wrap gap-2">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-10 w-10 rounded-full" />
        ))}
      </div>
    </div>
  </div>
);

export const ProductPageSkeleton = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10" aria-hidden="true">
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,58%)_minmax(0,42%)] gap-8 lg:gap-10 items-start">
      <div className="flex gap-3">
        <div className="hidden lg:flex flex-col gap-2.5 w-[72px] shrink-0">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="w-[72px] aspect-[4/5] rounded-[10px]" />
          ))}
        </div>
        <Skeleton className="flex-1 aspect-[4/5] w-full rounded-[12px]" />
      </div>
      <div className="space-y-5">
        <Skeleton className="h-4 w-48 rounded-[6px]" />
        <Skeleton className="h-9 w-3/4 rounded-[8px]" />
        <Skeleton className="h-9 w-40 rounded-[8px]" />
        <div className="space-y-2.5 pt-2">
          <Skeleton className="h-4 w-28 rounded-[6px]" />
          <div className="flex gap-2.5">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="w-11 h-11 rounded-full" />
            ))}
          </div>
        </div>
        <div className="space-y-2.5 pt-2">
          <Skeleton className="h-4 w-32 rounded-[6px]" />
          <div className="flex flex-wrap gap-2">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="w-12 h-11 rounded-[10px]" />
            ))}
          </div>
        </div>
        <Skeleton className="h-12 w-full rounded-[10px]" />
        <Skeleton className="h-11 w-full rounded-[10px]" />
      </div>
    </div>
  </div>
);

export default Skeleton;
