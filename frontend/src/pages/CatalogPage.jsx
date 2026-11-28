import React, { useEffect, useState, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useProducts from '../hooks/useProducts';
import ProductGrid from '../components/catalog/ProductGrid';
import FilterSidebar from '../components/catalog/FilterSidebar';
import SearchBar from '../components/catalog/SearchBar';
import Breadcrumb from '../components/ui/Breadcrumb';
import Button from '../components/ui/Button';
import useSEO from '../hooks/useSEO';
import { FiSliders, FiX, FiArrowDown, FiCheck } from 'react-icons/fi';
import themeConfig from '../config/theme';
import { isDemoMode } from '../api/demo/demoAdapter';
import { prioritizeProductsWithPhotos } from '../utils/productImages';

const PAGE_LIMIT = 12;

const SORT_OPTIONS = [
  { value: '', label: 'Destacados' },
  { value: 'discount_desc', label: 'Mayor descuento' },
  { value: 'price_asc', label: 'Precio: menor a mayor' },
  { value: 'price_desc', label: 'Precio: mayor a menor' },
  { value: 'newest', label: 'Más recientes' },
  { value: 'best_selling', label: 'Más vendidos' },
];

const formatSlugLabel = (slug = '') => {
  if (!slug) return '';
  const map = {
    mujer: 'Mujer',
    hombre: 'Hombre',
    ninas: 'Niñas',
    ninos: 'Niños',
    sandalias: 'Sandalias',
    zapatillas: 'Zapatillas',
    'botas-y-borcegos': 'Botas y borcegos',
    'zapatos-y-mocasines': 'Zapatos y mocasines',
    ojotas: 'Ojotas',
  };
  const key = String(slug).trim().toLowerCase();
  if (map[key]) return map[key];
  const cleaned = key.replace(/-/g, ' ');
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
};

const CatalogPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, loading, fetchProducts, pagination } = useProducts();
  const [displayedProducts, setDisplayedProducts] = useState([]);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [isMobileSortOpen, setIsMobileSortOpen] = useState(false);
  const isFirstRender = useRef(true);

  const [filters, setFilters] = useState(() => {
    const init = {};
    if (searchParams.get('category')) init.category = searchParams.get('category');
    if (searchParams.get('subcategory')) init.subcategory = searchParams.get('subcategory');
    if (searchParams.get('size')) init.size = searchParams.get('size');
    if (searchParams.get('color')) init.color = searchParams.get('color');
    if (searchParams.get('search')) init.search = searchParams.get('search');
    if (searchParams.get('minPrice')) init.minPrice = searchParams.get('minPrice');
    if (searchParams.get('maxPrice')) init.maxPrice = searchParams.get('maxPrice');
    if (searchParams.get('sort')) init.sort = searchParams.get('sort');
    if (searchParams.get('onlyOffers') === 'true') init.onlyOffers = 'true';
    if (searchParams.get('page')) init.page = Number(searchParams.get('page'));
    return init;
  });

  // Sincronizar filtros cuando cambian por links del Header / Footer / Búsqueda
  useEffect(() => {
    const urlCategory = searchParams.get('category') || undefined;
    const urlSubcategory = searchParams.get('subcategory') || undefined;
    const urlSize = searchParams.get('size') || undefined;
    const urlColor = searchParams.get('color') || undefined;
    const urlSearch = searchParams.get('search') || undefined;
    const urlSort = searchParams.get('sort') || undefined;
    const urlOnlyOffers = searchParams.get('onlyOffers') === 'true' ? 'true' : undefined;

    if (
      urlCategory !== filters.category ||
      urlSubcategory !== filters.subcategory ||
      urlSize !== filters.size ||
      urlColor !== filters.color ||
      urlSearch !== filters.search ||
      urlSort !== filters.sort ||
      urlOnlyOffers !== filters.onlyOffers
    ) {
      setFilters((prev) => ({
        ...prev,
        category: urlCategory,
        subcategory: urlSubcategory,
        size: urlSize,
        color: urlColor,
        search: urlSearch,
        sort: urlSort,
        onlyOffers: urlOnlyOffers,
        page: 1,
      }));
    }
  }, [searchParams]);

  useEffect(() => {
    if (!isMobileSortOpen) return undefined;
    const onEsc = (e) => {
      if (e.key === 'Escape') setIsMobileSortOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isMobileSortOpen]);

  const categoryLabel = filters.category ? formatSlugLabel(filters.category) : null;
  const subcategoryLabel = filters.subcategory ? formatSlugLabel(filters.subcategory) : null;
  const pageTitle =
    subcategoryLabel ||
    categoryLabel ||
    (filters.onlyOffers === 'true' ? 'Ofertas' : 'Catálogo');

  useSEO({
    title: `${pageTitle} | ${themeConfig.brand.name}`,
    description: `Explorá nuestro catálogo de ${
      pageTitle !== 'Catálogo' ? pageTitle.toLowerCase() : 'calzado para mujer, hombre, niñas y niños'
    } en Formosa.`,
  });

  const activeFiltersCount =
    (filters.onlyOffers ? 1 : 0) +
    (filters.category ? 1 : 0) +
    (filters.subcategory ? 1 : 0) +
    (filters.size ? 1 : 0) +
    (filters.color ? 1 : 0) +
    (filters.minPrice || filters.maxPrice ? 1 : 0);

  const isDemoDefaultSort = isDemoMode() && !filters.sort;

  useEffect(() => {
    const urlParams = { ...filters };
    delete urlParams.page;
    Object.keys(urlParams).forEach((key) => {
      if (urlParams[key] === '' || urlParams[key] === undefined || urlParams[key] === null) {
        delete urlParams[key];
      }
    });

    if (!isFirstRender.current) {
      setSearchParams(urlParams, { replace: true });
    }
    isFirstRender.current = false;

    const apiParams = isDemoDefaultSort
      ? {
          ...urlParams,
          page: 1,
          limit: 100,
        }
      : {
          ...urlParams,
          page: filters.page || 1,
          limit: PAGE_LIMIT,
        };
    fetchProducts(apiParams);
  }, [filters, fetchProducts, setSearchParams, isDemoDefaultSort]);

  // Acumulación progresiva de productos al pulsar "Ver más"
  useEffect(() => {
    if (loading) return;
    if (isDemoDefaultSort) {
      const prioritized = prioritizeProductsWithPhotos(products);
      const visibleLimit = (filters.page || 1) * PAGE_LIMIT;
      setDisplayedProducts(prioritized.slice(0, visibleLimit));
    } else if ((pagination.page || 1) <= 1) {
      setDisplayedProducts(products);
    } else {
      setDisplayedProducts((prev) => {
        const seen = new Set(prev.map((p) => p.id || p._id));
        const next = [...prev];
        for (const item of products) {
          const itemId = item.id || item._id;
          if (!seen.has(itemId)) {
            seen.add(itemId);
            next.push(item);
          }
        }
        return next;
      });
    }
    setHasLoadedOnce(true);
  }, [products, loading, pagination.page, isDemoDefaultSort, filters.page]);

  const handleSearch = (query) => {
    setFilters((prev) => ({ ...prev, search: query || undefined, page: 1 }));
  };

  const removeFilterKey = (key) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: undefined, page: 1 };
      if (key === 'category') next.subcategory = undefined;
      return next;
    });
  };

  const clearAllFilters = () => {
    setFilters({});
  };

  const handleLoadMore = () => {
    const nextPage = (filters.page || 1) + 1;
    setFilters((prev) => ({ ...prev, page: nextPage }));
  };

  const totalCount = isDemoDefaultSort
    ? products.length
    : pagination.total || displayedProducts.length;
  const hasMore = displayedProducts.length < totalCount;
  const isInitialLoading = !hasLoadedOnce || (loading && (filters.page || 1) <= 1);
  const isLoadingMore = loading && (filters.page || 1) > 1;

  const breadcrumbItems = [
    { label: 'Inicio', to: '/' },
    ...(categoryLabel || subcategoryLabel
      ? [{ label: 'Catálogo', to: '/catalogo' }]
      : [{ label: filters.onlyOffers === 'true' ? 'Ofertas' : 'Catálogo' }]),
    ...(categoryLabel
      ? [
          subcategoryLabel
            ? { label: categoryLabel, to: `/catalogo?category=${filters.category}` }
            : { label: categoryLabel },
        ]
      : []),
    ...(subcategoryLabel ? [{ label: subcategoryLabel }] : []),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Breadcrumb discreto */}
      <Breadcrumb items={breadcrumbItems} className="mb-3" />

      {/* Encabezado */}
      <div className="pb-6 border-b border-border flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[32px] font-semibold text-content">{pageTitle}</h1>
          <p className="text-sm text-content-secondary mt-1 tabular-nums">
            {totalCount} {totalCount === 1 ? 'producto' : 'productos'}
          </p>
        </div>

        <div className="w-full md:w-72">
          <SearchBar initialQuery={filters.search} onSearch={handleSearch} />
        </div>
      </div>

      {/* Barra móvil: Filtrar (n) + Ordenar */}
      <div className="lg:hidden grid grid-cols-2 gap-2.5 mt-4">
        <button
          type="button"
          onClick={() => setIsMobileFiltersOpen(true)}
          className="min-h-[44px] px-3.5 rounded-[10px] border border-border-strong bg-surface text-sm font-medium text-content inline-flex items-center justify-center gap-2 hover:border-content transition-colors"
        >
          <FiSliders size={15} />
          <span>
            Filtrar{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setIsMobileSortOpen(true)}
          className="min-h-[44px] px-3.5 rounded-[10px] border border-border-strong bg-surface text-sm font-medium text-content inline-flex items-center justify-center gap-2 hover:border-content transition-colors"
        >
          <FiArrowDown size={15} />
          <span>Ordenar</span>
        </button>
      </div>

      {/* Chips de filtros activos */}
      {(activeFiltersCount > 0 || filters.search) && (
        <div className="flex flex-wrap items-center gap-2 mt-4">
          {filters.onlyOffers && (
            <span className="inline-flex items-center gap-1.5 text-xs bg-brand text-white px-3 py-1 rounded-full font-medium">
              Solo ofertas
              <button
                type="button"
                onClick={() => removeFilterKey('onlyOffers')}
                aria-label="Quitar filtro Solo ofertas"
                className="hover:opacity-80"
              >
                <FiX size={12} />
              </button>
            </span>
          )}

          {filters.category && (
            <span className="inline-flex items-center gap-1.5 text-xs bg-surface-elevated text-content px-3 py-1 rounded-full border border-border font-medium">
              {categoryLabel}
              <button
                type="button"
                onClick={() => removeFilterKey('category')}
                aria-label={`Quitar categoría ${categoryLabel}`}
                className="text-content-secondary hover:text-content"
              >
                <FiX size={12} />
              </button>
            </span>
          )}

          {filters.subcategory && (
            <span className="inline-flex items-center gap-1.5 text-xs bg-surface-elevated text-content px-3 py-1 rounded-full border border-border font-medium">
              {subcategoryLabel}
              <button
                type="button"
                onClick={() => removeFilterKey('subcategory')}
                aria-label={`Quitar subcategoría ${subcategoryLabel}`}
                className="text-content-secondary hover:text-content"
              >
                <FiX size={12} />
              </button>
            </span>
          )}

          {filters.size && (
            <span className="inline-flex items-center gap-1.5 text-xs bg-surface-elevated text-content px-3 py-1 rounded-full border border-border font-medium">
              Talle {filters.size}
              <button
                type="button"
                onClick={() => removeFilterKey('size')}
                aria-label={`Quitar talle ${filters.size}`}
                className="text-content-secondary hover:text-content"
              >
                <FiX size={12} />
              </button>
            </span>
          )}

          {filters.color && (
            <span className="inline-flex items-center gap-1.5 text-xs bg-surface-elevated text-content px-3 py-1 rounded-full border border-border font-medium">
              Color {filters.color}
              <button
                type="button"
                onClick={() => removeFilterKey('color')}
                aria-label={`Quitar color ${filters.color}`}
                className="text-content-secondary hover:text-content"
              >
                <FiX size={12} />
              </button>
            </span>
          )}

          {(filters.minPrice || filters.maxPrice) && (
            <span className="inline-flex items-center gap-1.5 text-xs bg-surface-elevated text-content px-3 py-1 rounded-full border border-border font-medium">
              ${filters.minPrice || '0'} – ${filters.maxPrice || '∞'}
              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    minPrice: undefined,
                    maxPrice: undefined,
                    page: 1,
                  }))
                }
                aria-label="Quitar rango de precio"
                className="text-content-secondary hover:text-content"
              >
                <FiX size={12} />
              </button>
            </span>
          )}

          {filters.search && (
            <span className="inline-flex items-center gap-1.5 text-xs bg-surface-elevated text-content px-3 py-1 rounded-full border border-border font-medium">
              “{filters.search}”
              <button
                type="button"
                onClick={() => removeFilterKey('search')}
                aria-label="Quitar búsqueda"
                className="text-content-secondary hover:text-content"
              >
                <FiX size={12} />
              </button>
            </span>
          )}

          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-medium text-content underline underline-offset-4 hover:text-brand-deep ml-1"
          >
            Limpiar todo
          </button>
        </div>
      )}

      {/* Grilla + Sidebar 240px */}
      <div className="flex flex-col lg:flex-row gap-8 mt-6 lg:mt-8">
        <FilterSidebar
          filters={filters}
          setFilters={setFilters}
          isOpen={isMobileFiltersOpen}
          onClose={() => setIsMobileFiltersOpen(false)}
          totalCount={totalCount}
        />

        <div className="flex-1 min-w-0">
          <h2 className="sr-only">Listado de productos</h2>
          {/* Desktop: contador + select de orden */}
          <div className="hidden lg:flex items-center justify-between mb-6">
            <span className="text-sm text-content-secondary tabular-nums">
              {totalCount} {totalCount === 1 ? 'producto' : 'productos'}
            </span>

            <select
              aria-label="Ordenar productos"
              className="min-h-[40px] rounded-[10px] border border-border-strong text-sm text-content focus:border-brand focus:ring-1 focus:ring-brand py-1.5 pl-3 pr-9 bg-surface"
              value={filters.sort || ''}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sort: e.target.value || undefined,
                  page: 1,
                }))
              }
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value || 'default'} value={opt.value}>
                  Ordenar: {opt.label}
                </option>
              ))}
            </select>
          </div>

          <ProductGrid
            products={displayedProducts}
            loading={isInitialLoading}
            columns={3}
            skeletonCount={PAGE_LIMIT}
            onClearFilters={clearAllFilters}
          />

          {/* Paginación "Ver más" */}
          {!isInitialLoading && totalCount > 0 && (
            <div className="mt-10 pt-6 border-t border-border flex flex-col items-center gap-3">
              <p className="text-xs text-content-secondary tabular-nums">
                Mostrando {displayedProducts.length} de {totalCount}{' '}
                {totalCount === 1 ? 'producto' : 'productos'}
              </p>

              {hasMore && (
                <Button
                  variant="secondary"
                  size="md"
                  onClick={handleLoadMore}
                  loading={isLoadingMore}
                >
                  Ver más
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sheet móvil de ordenamiento */}
      {isMobileSortOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Ordenar productos"
        >
          <div
            className="fixed inset-0 bg-content/45 backdrop-blur-[2px]"
            onClick={() => setIsMobileSortOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed inset-x-0 bottom-0 bg-surface rounded-t-[16px] shadow-overlay border-t border-border z-10 p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <h3 className="text-base font-semibold text-content">Ordenar por</h3>
              <button
                type="button"
                onClick={() => setIsMobileSortOpen(false)}
                className="min-h-[44px] min-w-[44px] -mr-2 inline-flex items-center justify-center text-content-secondary hover:text-content rounded-[10px]"
                aria-label="Cerrar ordenamiento"
              >
                <FiX size={20} />
              </button>
            </div>
            <div className="divide-y divide-border">
              {SORT_OPTIONS.map((opt) => {
                const selected = (filters.sort || '') === opt.value;
                return (
                  <button
                    key={opt.value || 'default'}
                    type="button"
                    onClick={() => {
                      setFilters((prev) => ({
                        ...prev,
                        sort: opt.value || undefined,
                        page: 1,
                      }));
                      setIsMobileSortOpen(false);
                    }}
                    className={`w-full min-h-[44px] py-2.5 flex items-center justify-between text-sm ${
                      selected ? 'font-semibold text-brand-deep' : 'text-content'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {selected && <FiCheck size={16} className="text-brand-deep" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CatalogPage;
