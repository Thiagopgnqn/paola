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

/**
 * Normaliza un valor de imagen de color (`string | string[]`) a un arreglo limpio de URLs.
 */
export function normalizeImageList(value) {
  if (!value) return [];
  const rawList = Array.isArray(value) ? value : [value];
  const seen = new Set();
  const out = [];
  for (const item of rawList) {
    const clean = typeof item === 'string' ? item.trim() : '';
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

/**
 * Normaliza un mapa `{ [color]: string | string[] }` a `{ [color]: string[] }`.
 */
export function normalizeColorImagesMap(colorImages) {
  if (!colorImages || typeof colorImages !== 'object') return {};
  const result = {};
  for (const [color, value] of Object.entries(colorImages)) {
    const list = normalizeImageList(value);
    if (list.length > 0) {
      result[color] = list;
    }
  }
  return result;
}

export function findColorImagesListFromMap(colorImages, colorName) {
  if (!colorImages || !colorName) return [];
  if (colorImages[colorName]) {
    const direct = normalizeImageList(colorImages[colorName]);
    if (direct.length > 0) return direct;
  }
  const targetSlug = normalizeColorSlug(colorName);
  for (const [key, value] of Object.entries(colorImages)) {
    if (normalizeColorSlug(key) === targetSlug) {
      const list = normalizeImageList(value);
      if (list.length > 0) return list;
    }
  }
  return [];
}

export function findColorImageFromMap(colorImages, colorName) {
  return findColorImagesListFromMap(colorImages, colorName)[0] || null;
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

function buildResultFromUrlList(urls = []) {
  const list = normalizeImageList(urls);
  if (list.length === 0) return null;
  return {
    main: list[0],
    thumb: list[0],
    srcSet: undefined,
    gallery: list.map((u) => ({ main: u, thumb: u })),
  };
}

function buildResultFromDirectUrl(url) {
  return buildResultFromUrlList(url ? [url] : []);
}

const isUserUploadedImage = (url) =>
  typeof url === 'string' && (url.startsWith('data:image/') || url.startsWith('https://') || url.startsWith('http://'));

/**
 * Resuelve el objeto de imagen `{ main, thumb, srcSet, gallery }` siguiendo el orden de prioridad:
 * 1. Imagen propia de la variante por su SKU (compatibilidad).
 * 2. Galería cargada para el color (`product.colorImages[color]`) o entrada en manifest (`{sku_base}-{colorslug}`).
 * 3. Imagen genérica del modelo (`product.imageUrl` o manifest `{sku_base}`).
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
  const colorImagesList = findColorImagesListFromMap(product?.colorImages, activeColor);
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

  // 2. Fotos cargadas por el usuario/admin para ese color (soporta múltiples fotos y toma de cámara)
  if (colorImagesList.length > 0 && (!isDemoMode() || isUserUploadedImage(colorImagesList[0]))) {
    return buildResultFromUrlList(colorImagesList);
  }
  const colorEntry = findManifestEntryByKey(colorManifestKey, manifestOverride);
  if (colorEntry) {
    return buildResultFromManifest(colorEntry, useThumb);
  }
  if (colorImagesList.length > 0) {
    return buildResultFromUrlList(colorImagesList);
  }

  // 3. Imagen genérica del modelo ({sku_base} o imageUrl)
  if (productDirectUrl && (!isDemoMode() || isUserUploadedImage(productDirectUrl))) {
    return buildResultFromDirectUrl(productDirectUrl);
  }
  const productEntry = findManifestEntryByKey(product?.sku, manifestOverride);
  if (productEntry) {
    return buildResultFromManifest(productEntry, useThumb);
  }
  if (productDirectUrl) {
    return buildResultFromDirectUrl(productDirectUrl);
  }

  // 4. Fallback si no hay color ni variante seleccionados (ej. tarjetas de catálogo)
  if (!selectedVariant && !activeColor && Array.isArray(product?.variants)) {
    const seenColors = new Set();
    for (const v of product.variants) {
      if (v.active === false) continue;
      if (v.color && !seenColors.has(v.color)) {
        seenColors.add(v.color);
        const mappedColorList = findColorImagesListFromMap(product?.colorImages, v.color);
        if (mappedColorList.length > 0) return buildResultFromUrlList(mappedColorList);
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

/**
 * Indica si el producto tiene al menos una imagen real registrada (en images-manifest.json
 * o cargada desde el panel admin en imageUrl / colorImages).
 */
export function hasManifestProductPhoto(product, manifestOverride = null) {
  if (!product) return false;
  if (product.imageUrl) return true;
  if (
    product.colorImages &&
    Object.values(normalizeColorImagesMap(product.colorImages)).some((arr) => arr.length > 0)
  ) {
    return true;
  }
  if (findManifestEntryByKey(product.sku, manifestOverride)) {
    return true;
  }
  const activeVars = Array.isArray(product.variants)
    ? product.variants.filter((v) => v.active !== false)
    : [];
  for (const v of activeVars) {
    if (v.imageUrl) return true;
    if (v.sku && findManifestEntryByKey(v.sku, manifestOverride)) {
      return true;
    }
    const cKey = resolveColorKey(product, v, { color: v.color });
    if (cKey && findManifestEntryByKey(cKey, manifestOverride)) {
      return true;
    }
  }
  return false;
}

/**
 * Partición estable para Modo Demo: prioriza productos con foto en images-manifest.json
 * manteniendo su orden relativo original. Los sin foto aparecen después.
 */
export function prioritizeProductsWithPhotos(
  products = [],
  { enabled = isDemoMode(), manifestOverride = null } = {}
) {
  if (!enabled || !Array.isArray(products) || products.length <= 1) {
    return products;
  }
  const withPhoto = [];
  const withoutPhoto = [];
  for (const product of products) {
    if (hasManifestProductPhoto(product, manifestOverride)) {
      withPhoto.push(product);
    } else {
      withoutPhoto.push(product);
    }
  }
  return [...withPhoto, ...withoutPhoto];
}

/**
 * Devuelve la imagen de mosaico para una categoría:
 * 1. Imagen de marca (`category-{slug}`) si existe en images-manifest.json.
 * 2. Sino, foto del producto destacado o más vendido con imagen real dentro de esa categoría.
 * 3. Sino, null (se mantiene el bloque con ícono).
 */
export function getCategoryTileImage(
  categorySlug,
  products = [],
  manifestOverride = null
) {
  if (!categorySlug) return null;
  const targetSlug = String(categorySlug).trim().toLowerCase();
  const brandImg = getBrandImage(`category-${targetSlug}`);
  if (brandImg) return brandImg;

  if (!Array.isArray(products) || products.length === 0) return null;

  const candidates = [];
  products.forEach((p, idx) => {
    const pSlug = p?.category?.slug?.toLowerCase();
    const pParentSlug = p?.category?.parent?.slug?.toLowerCase();
    if (pSlug !== targetSlug && pParentSlug !== targetSlug) return;

    const resolved = resolveProductImage(p, null, { manifestOverride });
    if (!resolved?.main) return;

    candidates.push({
      url: resolved.main,
      isFeatured: Boolean(p.featured || p.badge === 'Destacado'),
      soldCount: Number(p.soldCount || 0),
      idx,
    });
  });

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    if (b.soldCount !== a.soldCount) return b.soldCount - a.soldCount;
    return a.idx - b.idx;
  });

  return candidates[0].url;
}
