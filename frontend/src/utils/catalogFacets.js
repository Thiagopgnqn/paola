import { sortSizes } from './colorSwatches';

const parseMultiValue = (raw) =>
  raw
    ? String(raw)
        .split(',')
        .map((v) => v.trim().toLowerCase())
        .filter(Boolean)
    : [];

const matchesCategoryToken = (cat, token) => {
  if (!cat) return false;
  return (
    cat.id?.toLowerCase() === token ||
    cat.slug?.toLowerCase() === token ||
    cat.name?.toLowerCase() === token ||
    cat.parentId?.toLowerCase() === token ||
    cat.parent?.slug?.toLowerCase() === token ||
    cat.parent?.name?.toLowerCase() === token
  );
};

const matchesSubcategoryToken = (cat, token) => {
  if (!cat) return false;
  return (
    cat.id?.toLowerCase() === token ||
    cat.slug?.toLowerCase() === token ||
    cat.slug?.toLowerCase().endsWith(`-${token}`) ||
    cat.name?.toLowerCase() === token
  );
};

export const isProductOnOffer = (product) =>
  Boolean(
    (product?.pricing && Number(product.pricing.savingsAmount || 0) > 0) ||
      (Array.isArray(product?.activePromotions) && product.activePromotions.length > 0)
  );

/**
 * Evalúa si un producto cumple todos los filtros activos, excluyendo opcionalmente uno
 * (`excludeKey`: 'category' | 'subcategory' | 'size' | 'color' | 'price' | 'search' | 'onlyOffers').
 */
export function matchesProductFilters(product, filters = {}, excludeKey = null) {
  if (!product || product.active === false) return false;
  const excludeSet = new Set(Array.isArray(excludeKey) ? excludeKey : excludeKey ? [excludeKey] : []);

  if (!excludeSet.has('category') && filters.category) {
    const tokens = parseMultiValue(filters.category);
    if (tokens.length > 0 && !tokens.some((t) => matchesCategoryToken(product.category, t))) {
      return false;
    }
  }

  if (!excludeSet.has('subcategory') && filters.subcategory) {
    const tokens = parseMultiValue(filters.subcategory);
    if (tokens.length > 0 && !tokens.some((t) => matchesSubcategoryToken(product.category, t))) {
      return false;
    }
  }

  const sizeTokens = !excludeSet.has('size') ? parseMultiValue(filters.size || filters.talle) : [];
  const colorTokens = !excludeSet.has('color') ? parseMultiValue(filters.color) : [];

  if (sizeTokens.length > 0 || colorTokens.length > 0) {
    const variants = Array.isArray(product.variants) ? product.variants : [];
    const hasMatchingVariant = variants.some((v) => {
      if (v.active === false || Number(v.stock || 0) <= 0) return false;
      const matchSize =
        sizeTokens.length === 0 ||
        (v.size && sizeTokens.includes(String(v.size).trim().toLowerCase()));
      const matchColor =
        colorTokens.length === 0 ||
        (v.color && colorTokens.some((c) => String(v.color).toLowerCase().includes(c)));
      return matchSize && matchColor;
    });
    if (!hasMatchingVariant) return false;
  }

  if (!excludeSet.has('price')) {
    const minP = filters.minPrice !== undefined && filters.minPrice !== '' ? parseFloat(filters.minPrice) : null;
    const maxP = filters.maxPrice !== undefined && filters.maxPrice !== '' ? parseFloat(filters.maxPrice) : null;
    const prodPrice = Number(product.price || 0);
    if (minP !== null && Number.isFinite(minP) && prodPrice < minP) return false;
    if (maxP !== null && Number.isFinite(maxP) && prodPrice > maxP) return false;
  }

  if (!excludeSet.has('search') && filters.search) {
    const q = String(filters.search).trim().toLowerCase();
    if (q) {
      const matchMain =
        product.name?.toLowerCase().includes(q) ||
        product.description?.toLowerCase().includes(q) ||
        product.sku?.toLowerCase().includes(q) ||
        product.category?.name?.toLowerCase().includes(q);
      const matchVar = (product.variants || []).some(
        (v) =>
          v.sku?.toLowerCase().includes(q) ||
          v.color?.toLowerCase().includes(q) ||
          String(v.size || '').toLowerCase().includes(q)
      );
      if (!matchMain && !matchVar) return false;
    }
  }

  if (!excludeSet.has('onlyOffers') && (filters.onlyOffers === 'true' || filters.onSale === 'true')) {
    if (!isProductOnOffer(product)) return false;
  }

  return true;
}

/**
 * Calcula facetas contextuales disjuntivas:
 * cada dimensión (Talle, Color, Categoría, Subcategoría) se agrega sobre los productos
 * que cumplen todos los OTROS filtros activos. Los valores sin resultados no se devuelven.
 */
export function computeContextualFacets(products = [], categories = [], activeFilters = {}) {
  const activeProducts = products.filter((p) => p && p.active !== false);

  const selectedColors = parseMultiValue(activeFilters.color);
  const selectedSizes = parseMultiValue(activeFilters.size || activeFilters.talle);

  // 1) Talles sobre productos que cumplen todo excepto `size`
  const sizeCountsMap = new Map();
  const sizeEligible = activeProducts.filter((p) => matchesProductFilters(p, activeFilters, 'size'));
  for (const p of sizeEligible) {
    const seenForProduct = new Set();
    for (const v of p.variants || []) {
      if (v.active === false || Number(v.stock || 0) <= 0) continue;
      if (selectedColors.length > 0) {
        const vColor = String(v.color || '').trim().toLowerCase();
        if (!vColor || !selectedColors.some((c) => vColor.includes(c))) continue;
      }
      const sVal = String(v.size || '').trim();
      if (sVal && !seenForProduct.has(sVal)) {
        seenForProduct.add(sVal);
        sizeCountsMap.set(sVal, (sizeCountsMap.get(sVal) || 0) + 1);
      }
    }
  }

  const orderedSizeKeys = sortSizes(Array.from(sizeCountsMap.keys()));
  const sizes = orderedSizeKeys.map((value) => ({
    value,
    count: sizeCountsMap.get(value) || 0,
  }));

  // 2) Colores sobre productos que cumplen todo excepto `color`
  const colorCountsMap = new Map();
  const colorEligible = activeProducts.filter((p) => matchesProductFilters(p, activeFilters, 'color'));
  for (const p of colorEligible) {
    const seenForProduct = new Set();
    for (const v of p.variants || []) {
      if (v.active === false || Number(v.stock || 0) <= 0) continue;
      if (selectedSizes.length > 0) {
        const vSize = String(v.size || '').trim().toLowerCase();
        if (!vSize || !selectedSizes.includes(vSize)) continue;
      }
      const cVal = String(v.color || '').trim();
      if (cVal && !seenForProduct.has(cVal)) {
        seenForProduct.add(cVal);
        colorCountsMap.set(cVal, (colorCountsMap.get(cVal) || 0) + 1);
      }
    }
  }

  const colors = Array.from(colorCountsMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0], 'es'))
    .map(([value, count]) => ({ value, count }));

  // 3) Categorías raíz sobre productos que cumplen todo excepto `category` y `subcategory`
  const catEligible = activeProducts.filter((p) =>
    matchesProductFilters(p, activeFilters, ['category', 'subcategory'])
  );
  const subEligible = activeProducts.filter((p) =>
    matchesProductFilters(p, activeFilters, 'subcategory')
  );

  const rootCats = categories.filter((c) => !c.parentId);
  const categoryFacets = [];
  const subcategoryFacets = [];

  for (const root of rootCats) {
    const rootCount = catEligible.filter((p) =>
      matchesCategoryToken(p.category, String(root.slug || root.id).toLowerCase())
    ).length;

    const childList = Array.isArray(root.children)
      ? root.children
      : categories.filter((c) => c.parentId === root.id);

    const childrenWithCounts = [];
    for (const sub of childList) {
      const subToken = String(sub.slug || sub.id).toLowerCase();
      const subCount = subEligible.filter((p) => matchesSubcategoryToken(p.category, subToken)).length;
      if (subCount > 0) {
        childrenWithCounts.push({
          id: sub.id,
          name: sub.name,
          slug: sub.slug,
          parentId: root.id,
          count: subCount,
        });
        subcategoryFacets.push({
          id: sub.id,
          name: sub.name,
          slug: sub.slug,
          parentId: root.id,
          parentSlug: root.slug,
          count: subCount,
        });
      }
    }

    if (rootCount > 0 || filtersMatchesCat(activeFilters.category, root)) {
      categoryFacets.push({
        id: root.id,
        name: root.name,
        slug: root.slug,
        count: rootCount,
        children: childrenWithCounts,
      });
    }
  }

  return {
    sizes,
    colors,
    categories: categoryFacets,
    subcategories: subcategoryFacets,
  };
}

function filtersMatchesCat(activeCat, root) {
  if (!activeCat) return false;
  const tokens = parseMultiValue(activeCat);
  return tokens.some(
    (t) =>
      root.id?.toLowerCase() === t ||
      root.slug?.toLowerCase() === t ||
      root.name?.toLowerCase() === t
  );
}
