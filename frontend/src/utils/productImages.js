import imagesManifest from '../api/demo/images-manifest.json';
import { isDemoMode } from '../api/demo/demoAdapter';
import { normalizeColorSlug } from './colorSwatches';

const brandImages = imagesManifest?.brand || {};

function buildLookupMap(productsMap) {
  const map = new Map();
  for (const [key, entry] of Object.entries(productsMap || {})) {
    map.set(key.toLowerCase(), entry);
  }
  return map;
}

const defaultLookup = buildLookupMap(imagesManifest?.products);

export function findManifestEntryByKey(key, manifestOverride = null) {
  if (!key) return null;
  const normalized = String(key).trim().toLowerCase();
  if (!normalized) return null;
  const map = manifestOverride ? buildLookupMap(manifestOverride) : defaultLookup;
  return map.get(normalized) || null;
}

export function findColorImageFromMap(colorImages, colorName) {
  if (!colorImages || !colorName) return null;
  if (colorImages[colorName]) return colorImages[colorName];
  const targetSlug = normalizeColorSlug(colorName);
  for (const [key, url] of Object.entries(colorImages)) {
    if (normalizeColorSlug(key) === targetSlug && url) {
      return url;
    }
  }
  return null;
}

function resolveColorKey(product, selectedVariant, options = {}) {
  const colorName = options.color || selectedVariant?.color || null;
  if (!colorName) return null;
  const colorSlug = normalizeColorSlug(colorName);
  if (!colorSlug) return null;
  const skuBase = (product?.sku || '').trim();
  return skuBase ? `${skuBase}-${colorSlug}` : null;
}

function buildResultFromManifest(entry, useThumb = false) {
  if (!entry) return null;
  const main = useThumb ? entry.thumb || entry.main : entry.main || entry.thumb;
  if (!main) return null;
  const thumb = entry.thumb || main;
  const srcSet = entry.thumb && entry.main ? `${entry.thumb} 400w, ${entry.main} 800w` : undefined;
  const gallery =
    Array.isArray(entry.gallery) && entry.gallery.length > 0
      ? entry.gallery.map((g) => ({
          main: g.main,
          thumb: g.thumb || g.main,
          srcSet: g.thumb && g.main ? `${g.thumb} 400w, ${g.main} 800w` : undefined,
        }))
      : [{ main, thumb, srcSet }];
  return { main, thumb, srcSet, gallery };
}

function buildResultFromDirectUrl(url) {
  if (!url) return null;
  return {
    main: url,
    thumb: url,
    srcSet: undefined,
    gallery: [{ main: url, thumb: url }],
  };
}

/**
 * Resuelve el objeto de imagen `{ main, thumb, srcSet, gallery }` siguiendo el orden de prioridad:
 * 1. Imagen propia de la variante por su SKU (compatibilidad).
 * 2. Imagen del color `{sku_base}-{colorslug}` (o `product.colorImages[color]`).
 * 3. Imagen genérica del modelo `{sku_base}` (`product.imageUrl` o manifest `{sku_base}`).
 * 4. null (se muestra ProductPlaceholder).
 * Cambiar el talle manteniendo el mismo color devuelve la misma imagen y galería.
 */
export function resolveProductImage(product, selectedVariant = null, options = {}) {
  if (!product && !selectedVariant) return null;

  const { useThumb = false, manifestOverride = null, color = null } = options;
  const variantSku = selectedVariant?.sku || null;
  const activeColor = color || selectedVariant?.color || null;
  const variantDirectUrl = selectedVariant?.imageUrl || null;
  const productDirectUrl = product?.imageUrl || null;
  const colorDirectUrl = findColorImageFromMap(product?.colorImages, activeColor);
  const colorManifestKey = resolveColorKey(product, selectedVariant, { color: activeColor });

  // 1. Imagen específica por SKU de variante (compatibilidad)
  if (!isDemoMode() && variantDirectUrl) {
    return buildResultFromDirectUrl(variantDirectUrl);
  }
  const variantEntry = findManifestEntryByKey(variantSku, manifestOverride);
  if (variantEntry) {
    return buildResultFromManifest(variantEntry, useThumb);
  }
  if (isDemoMode() && variantDirectUrl) {
    return buildResultFromDirectUrl(variantDirectUrl);
  }

  // 2. Imagen por color ({sku_base}-{colorslug}) o mapa colorImages
  if (!isDemoMode() && colorDirectUrl) {
    return buildResultFromDirectUrl(colorDirectUrl);
  }
  const colorEntry = findManifestEntryByKey(colorManifestKey, manifestOverride);
  if (colorEntry) {
    return buildResultFromManifest(colorEntry, useThumb);
  }
  if (isDemoMode() && colorDirectUrl) {
    return buildResultFromDirectUrl(colorDirectUrl);
  }

  // 3. Imagen genérica del modelo ({sku_base})
  if (!isDemoMode() && productDirectUrl) {
    return buildResultFromDirectUrl(productDirectUrl);
  }
  const productEntry = findManifestEntryByKey(product?.sku, manifestOverride);
  if (productEntry) {
    return buildResultFromManifest(productEntry, useThumb);
  }
  if (isDemoMode() && productDirectUrl) {
    return buildResultFromDirectUrl(productDirectUrl);
  }

  // 4. Fallback si no hay color ni variante seleccionados (ej. tarjetas de catálogo)
  if (!selectedVariant && !activeColor && Array.isArray(product?.variants)) {
    const seenColors = new Set();
    for (const v of product.variants) {
      if (v.active === false) continue;
      if (v.color && !seenColors.has(v.color)) {
        seenColors.add(v.color);
        const mappedColorUrl = findColorImageFromMap(product?.colorImages, v.color);
        if (mappedColorUrl) return buildResultFromDirectUrl(mappedColorUrl);
        const cKey = resolveColorKey(product, v, { color: v.color });
        const cEntry = findManifestEntryByKey(cKey, manifestOverride);
        if (cEntry) return buildResultFromManifest(cEntry, useThumb);
      }
      if (v.imageUrl) return buildResultFromDirectUrl(v.imageUrl);
      const vEntry = findManifestEntryByKey(v.sku, manifestOverride);
      if (vEntry) return buildResultFromManifest(vEntry, useThumb);
    }
  }

  return null;
}

export function getBrandImages() {
  return brandImages;
}

export function getBrandImage(key = 'about') {
  const entry = brandImages?.[key];
  if (!entry) return null;
  if (typeof entry === 'string') return entry;
  return entry.main || entry.thumb || null;
}
