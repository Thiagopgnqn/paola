import React from 'react';
import ProductCard from './ProductCard';
import { ProductCardSkeleton } from '../ui/Skeleton';
import Button from '../ui/Button';

const ProductGrid = ({
  products,
  loading,
  columns = 4,
  skeletonCount: customSkeletonCount = null,
  onClearFilters,
  mobileCarousel = false,
  hideNewBadge = false,
}) => {
  const gridColsClass =
    columns === 3
      ? 'grid-cols-2 md:grid-cols-3'
      : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4';

  if (loading) {
    const skeletonCount = customSkeletonCount ?? (columns === 3 ? 6 : 8);
    return (
      <div className={`grid ${gridColsClass} gap-3 sm:gap-4 lg:gap-6`}>
        {[...Array(skeletonCount)].map((_, idx) => (
          <ProductCardSkeleton key={idx} />
        ))}
      </div>
    );
  }

  if (!products || products.length === 0) {
    return (
      <div className="w-full py-16 px-4 text-center rounded-[12px] border border-border bg-surface">
        <svg
          className="w-10 h-10 mx-auto mb-3 text-content-secondary/50"
          viewBox="0 0 40 40"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 25.5V16c0-.8.7-1.4 1.5-1.1 2.4.9 4.5 1.4 6.5 1.4 2.2 0 4-1.3 5-3.3.4-.8 1.4-.9 2-.3l9.2 8.7c2 .5 3.8 1.7 4.4 3.6.3.9-.3 1.9-1.3 2H7.5A1.5 1.5 0 0 1 6 25.5Z" />
          <path d="M6 28.5h28.5a1.5 1.5 0 0 1 0 3H7.5a1.5 1.5 0 0 1-1.5-1.5v-1.5Z" />
        </svg>
        <h3 className="text-base font-semibold text-content mb-1">
          No encontramos calzados para esta selección
        </h3>
        <p className="text-content-secondary text-sm max-w-sm mx-auto leading-relaxed">
          Probá ajustando los filtros activos o explorando otro talle o color.
        </p>
        {typeof onClearFilters === 'function' && (
          <div className="mt-5">
            <Button variant="secondary" size="sm" onClick={onClearFilters}>
              Limpiar filtros
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (mobileCarousel) {
    return (
      <div className="flex sm:grid sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pb-2 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0">
        {products.map((product) => (
          <div
            key={product.id || product._id}
            className="w-[46%] shrink-0 snap-start sm:w-auto sm:shrink"
          >
            <ProductCard product={product} hideNewBadge={hideNewBadge} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`grid ${gridColsClass} gap-3 sm:gap-4 lg:gap-6`}>
      {products.map((product) => (
        <ProductCard
          key={product.id || product._id}
          product={product}
          hideNewBadge={hideNewBadge}
        />
      ))}
    </div>
  );
};

export default ProductGrid;
