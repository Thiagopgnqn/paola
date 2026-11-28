import React, { useState, useEffect } from 'react';
import Button from '../ui/Button';
import { FilterSidebarSkeleton } from '../ui/Skeleton';
import client from '../../api/client';
import { getColorSwatchBackground, isLightSwatch, sortSizes } from '../../utils/colorSwatches';
import { FiX, FiChevronDown } from 'react-icons/fi';

const normalizeFacetList = (list = []) =>
  (Array.isArray(list) ? list : [])
    .map((item) =>
      typeof item === 'string'
        ? { value: item, count: null }
        : { value: item.value, count: item.count ?? null }
    )
    .filter((item) => item.value);

const FilterGroup = ({ title, isOpen, onToggle, children }) => (
  <div className="py-4 border-b border-border">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isOpen}
      className="w-full min-h-[44px] flex items-center justify-between text-left text-sm font-semibold text-content hover:text-brand-deep transition-colors"
    >
      <span>{title}</span>
      <FiChevronDown
        size={16}
        className={`text-content-secondary transition-transform duration-150 ${
          isOpen ? 'rotate-180' : ''
        }`}
      />
    </button>
    {isOpen && <div className="pt-2">{children}</div>}
  </div>
);

const FilterSidebar = ({ filters, setFilters, isOpen, onClose }) => {
  const [categories, setCategories] = useState([]);
  const [facetCategories, setFacetCategories] = useState(null);
  const [variantFacets, setVariantFacets] = useState({
    sizes: [],
    colors: [],
  });
  const [loadingFacets, setLoadingFacets] = useState(true);
  const [openGroups, setOpenGroups] = useState({
    category: true,
    size: true,
    color: true,
    price: true,
  });

  useEffect(() => {
    let active = true;
    const fetchCategories = async () => {
      try {
        const catRes = await client.get('/categories');
        if (active && Array.isArray(catRes.data)) {
          setCategories(catRes.data);
        }
      } catch (err) {
        console.error('Error al cargar categorías:', err);
      }
    };
    fetchCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const fetchContextualFacets = async () => {
      try {
        const params = {};
        if (filters.category) params.category = filters.category;
        if (filters.subcategory) params.subcategory = filters.subcategory;
        if (filters.size) params.size = filters.size;
        if (filters.color) params.color = filters.color;
        if (filters.minPrice) params.minPrice = filters.minPrice;
        if (filters.maxPrice) params.maxPrice = filters.maxPrice;
        if (filters.search) params.search = filters.search;
        if (filters.onlyOffers === 'true') params.onlyOffers = 'true';

        const facetRes = await client.get('/products/filters', { params });
        if (!active) return;

        if (facetRes.data) {
          const rawSizes = normalizeFacetList(facetRes.data.sizes);
          const countBySize = new Map(rawSizes.map((s) => [s.value, s.count]));
          const sortedSizeNames = sortSizes(rawSizes.map((s) => s.value));
          const sortedSizes = sortedSizeNames.map((value) => ({
            value,
            count: countBySize.get(value) ?? null,
          }));

          setVariantFacets({
            sizes: sortedSizes,
            colors: normalizeFacetList(facetRes.data.colors),
          });
          if (Array.isArray(facetRes.data.categories)) {
            setFacetCategories(facetRes.data.categories);
          }
        }
      } catch (err) {
        console.error('Error al cargar facetas:', err);
      } finally {
        if (active) setLoadingFacets(false);
      }
    };
    fetchContextualFacets();
    return () => {
      active = false;
    };
  }, [
    filters.category,
    filters.subcategory,
    filters.size,
    filters.color,
    filters.minPrice,
    filters.maxPrice,
    filters.search,
    filters.onlyOffers,
  ]);

  const [localMinPrice, setLocalMinPrice] = useState(filters.minPrice || '');
  const [localMaxPrice, setLocalMaxPrice] = useState(filters.maxPrice || '');

  useEffect(() => {
    setLocalMinPrice(filters.minPrice || '');
    setLocalMaxPrice(filters.maxPrice || '');
  }, [filters.minPrice, filters.maxPrice]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const toggleGroup = (key) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCategorySelect = (slug) => {
    setFilters((prev) => {
      const isSame = prev.category === slug && !prev.subcategory;
      return {
        ...prev,
        category: isSame ? undefined : slug,
        subcategory: undefined,
        page: 1,
      };
    });
  };

  const handleSubcategorySelect = (parentSlug, subSlug) => {
    setFilters((prev) => {
      const isSame = prev.subcategory === subSlug;
      return {
        ...prev,
        category: parentSlug,
        subcategory: isSame ? undefined : subSlug,
        page: 1,
      };
    });
  };

  const toggleFacet = (field, value) => {
    setFilters((prev) => ({
      ...prev,
      [field]: prev[field] === value ? undefined : value,
      page: 1,
    }));
  };

  const applyPrices = () => {
    setFilters((prev) => ({
      ...prev,
      minPrice: localMinPrice || undefined,
      maxPrice: localMaxPrice || undefined,
      page: 1,
    }));
  };

  const clearFilters = () => {
    setLocalMinPrice('');
    setLocalMaxPrice('');
    setFilters({});
    onClose?.();
  };

  const isOffersOnly = filters.onlyOffers === 'true';

  // Priorizar categorías contextuales (ocultando subcategorías sin resultados)
  const displayCategories =
    Array.isArray(facetCategories) && facetCategories.length > 0 ? facetCategories : categories;

  // Asegurar que si hay talle o color activo quede visible para poder desmarcarlo aunque dé 0
  const displayedSizes = [...variantFacets.sizes];
  if (filters.size && !displayedSizes.some((s) => s.value === filters.size)) {
    displayedSizes.push({ value: filters.size, count: 0 });
  }

  const displayedColors = [...variantFacets.colors];
  if (filters.color && !displayedColors.some((c) => c.value === filters.color)) {
    displayedColors.push({ value: filters.color, count: 0 });
  }

  const content =
    loadingFacets && displayCategories.length === 0 ? (
      <FilterSidebarSkeleton />
    ) : (
      <div className="divide-y-0 min-h-[640px]">
        {/* Toggle simple Solo ofertas */}
        <div className="pb-4 border-b border-border">
          <button
            type="button"
            role="switch"
            aria-checked={isOffersOnly}
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                onlyOffers: isOffersOnly ? undefined : 'true',
                page: 1,
              }))
            }
            className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left"
          >
            <span className="text-sm font-medium text-content">Solo ofertas</span>
            <span
              aria-hidden="true"
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-150 ${
                isOffersOnly ? 'bg-brand' : 'bg-border-strong'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-150 mt-0.5 ${
                  isOffersOnly ? 'translate-x-5 ml-0.5' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Categorías y subcategorías contextuales */}
        <FilterGroup
          title="Categoría"
          isOpen={openGroups.category}
          onToggle={() => toggleGroup('category')}
        >
          <div className="space-y-1">
            {displayCategories.map((cat) => {
              const isSelected =
                filters.category === cat.slug || filters.category === cat.name;
              const childrenList = Array.isArray(cat.children) ? cat.children : [];
              const catCount =
                cat.count !== undefined ? cat.count : cat._count?.products;

              return (
                <div key={cat.id}>
                  <button
                    type="button"
                    onClick={() => handleCategorySelect(cat.slug)}
                    className={`w-full min-h-[44px] px-2.5 py-1.5 rounded-[10px] text-sm text-left flex items-center justify-between transition-colors ${
                      isSelected && !filters.subcategory
                        ? 'bg-surface-elevated text-brand-deep font-medium'
                        : 'text-content-secondary hover:text-content hover:bg-surface-hover/60'
                    }`}
                  >
                    <span>{cat.name}</span>
                    {catCount !== undefined && (
                      <span className="text-xs text-content-secondary tabular-nums">
                        {catCount}
                      </span>
                    )}
                  </button>

                  {childrenList.length > 0 && isSelected && (
                    <div className="pl-3 ml-2 border-l border-border space-y-1 py-1">
                      {childrenList.map((sub) => {
                        const isSubSelected =
                          filters.subcategory === sub.slug || filters.subcategory === sub.name;
                        const subCount =
                          sub.count !== undefined ? sub.count : sub._count?.products;
                        if (subCount === 0 && !isSubSelected) return null;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => handleSubcategorySelect(cat.slug, sub.slug)}
                            className={`w-full min-h-[40px] px-2.5 py-1 rounded-[8px] text-xs text-left flex items-center justify-between transition-colors ${
                              isSubSelected
                                ? 'bg-brand text-white font-medium'
                                : 'text-content-secondary hover:text-content hover:bg-surface-hover/60'
                            }`}
                          >
                            <span>{sub.name}</span>
                            {subCount !== undefined && (
                              <span
                                className={`tabular-nums ${
                                  isSubSelected ? 'text-white/90' : 'text-content-secondary'
                                }`}
                              >
                                {subCount}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </FilterGroup>

        {/* Talle contextual */}
        {displayedSizes.length > 0 && (
          <FilterGroup
            title="Talle"
            isOpen={openGroups.size}
            onToggle={() => toggleGroup('size')}
          >
            <div className="grid grid-cols-3 gap-1.5">
              {displayedSizes.map(({ value: size, count }) => {
                const isSelected = filters.size === size;
                const isZero = count === 0;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={isZero && !isSelected}
                    onClick={() => toggleFacet('size', size)}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] px-2 rounded-[10px] text-xs font-medium tabular-nums border transition-colors flex items-center justify-center gap-1 ${
                      isSelected
                        ? 'bg-brand text-white border-brand'
                        : isZero
                        ? 'bg-surface-hover/40 text-content-secondary/50 border-border cursor-not-allowed'
                        : 'bg-surface text-content border-border-strong hover:border-content'
                    }`}
                  >
                    <span>{size}</span>
                    {count !== null && (
                      <span
                        className={`text-[11px] ${
                          isSelected ? 'text-white/85' : 'text-content-secondary'
                        }`}
                      >
                        ({count})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </FilterGroup>
        )}

        {/* Color contextual */}
        {displayedColors.length > 0 && (
          <FilterGroup
            title={filters.color ? `Color: ${filters.color}` : 'Color'}
            isOpen={openGroups.color}
            onToggle={() => toggleGroup('color')}
          >
            <div className="flex flex-wrap gap-1">
              {displayedColors.map(({ value: color, count }) => {
                const isSelected = filters.color === color;
                const swatchBg = getColorSwatchBackground(color);
                const lightSwatch = isLightSwatch(color);
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => toggleFacet('color', color)}
                    aria-pressed={isSelected}
                    aria-label={
                      count !== null
                        ? `Filtrar por color ${color} (${count})`
                        : `Filtrar por color ${color}`
                    }
                    title={count !== null ? `${color} (${count})` : color}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <span
                      className={`w-6 h-6 rounded-full block transition-transform ${
                        lightSwatch
                          ? 'border border-border-strong'
                          : 'border border-black/15'
                      } ${
                        isSelected
                          ? 'ring-2 ring-brand ring-offset-2 scale-105'
                          : 'hover:scale-105'
                      }`}
                      style={{ background: swatchBg }}
                    />
                  </button>
                );
              })}
            </div>
          </FilterGroup>
        )}

        {/* Precio */}
        <FilterGroup
          title="Precio"
          isOpen={openGroups.price}
          onToggle={() => toggleGroup('price')}
        >
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-xs text-content-secondary">
                  $
                </span>
                <input
                  type="number"
                  placeholder="Mín"
                  aria-label="Precio mínimo"
                  className="w-full min-h-[44px] pl-6 pr-2 py-1.5 text-xs rounded-[10px] border border-border-strong bg-surface text-content placeholder:text-content-secondary focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                  value={localMinPrice}
                  onChange={(e) => setLocalMinPrice(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && applyPrices()}
                />
              </div>
              <span className="text-content-secondary text-xs">–</span>
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-xs text-content-secondary">
                  $
                </span>
                <input
                  type="number"
                  placeholder="Máx"
                  aria-label="Precio máximo"
                  className="w-full min-h-[44px] pl-6 pr-2 py-1.5 text-xs rounded-[10px] border border-border-strong bg-surface text-content placeholder:text-content-secondary focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                  value={localMaxPrice}
                  onChange={(e) => setLocalMaxPrice(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && applyPrices()}
                />
              </div>
            </div>
            <Button variant="secondary" size="sm" fullWidth onClick={applyPrices}>
              Aplicar
            </Button>
          </div>
        </FilterGroup>

        <div className="pt-4">
          <button
            type="button"
            onClick={clearFilters}
            className="min-h-[44px] w-full text-xs font-medium text-content-secondary underline underline-offset-4 hover:text-content transition-colors"
          >
            Limpiar filtros
          </button>
        </div>
      </div>
    );

  return (
    <>
      {/* Bottom Sheet Móvil */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filtros del catálogo"
        >
          <div
            className="fixed inset-0 bg-content/45 backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />

          <div className="fixed inset-x-0 bottom-0 max-h-[85svh] bg-surface rounded-t-[16px] shadow-overlay flex flex-col border-t border-border z-10">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h3 className="text-base font-semibold text-content">Filtrar</h3>
              <button
                type="button"
                className="min-h-[44px] min-w-[44px] -mr-2 inline-flex items-center justify-center text-content-secondary hover:text-content rounded-[10px]"
                onClick={onClose}
                aria-label="Cerrar filtros"
              >
                <FiX size={20} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1">{content}</div>

            <div className="p-4 border-t border-border bg-surface">
              <Button variant="primary" fullWidth size="md" onClick={onClose}>
                Ver resultados
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar Desktop 240px */}
      <aside className="hidden lg:block lg:w-60 shrink-0" aria-label="Filtros">
        <div className="sticky top-16">{content}</div>
      </aside>
    </>
  );
};

export default FilterSidebar;
