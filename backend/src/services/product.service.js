import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';
import {
  enrichProductWithPricing,
  DEFAULT_PRICE_HISTORY_DAYS,
} from '../pricing-engine/index.js';
import { isDbDown, markDbDown } from './dbState.js';

const prisma = new PrismaClient();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const snapshotPath = path.resolve(__dirname, '../../prisma/catalog-snapshot.json');

const loadMarketingContext = async () => {
  const now = new Date();
  const thirtyDaysAgo = new Date(
    now.getTime() - DEFAULT_PRICE_HISTORY_DAYS * 24 * 60 * 60 * 1000
  );
  try {
    if (isDbDown()) throw new Error('DB_DOWN');
    const [promotions, campaigns, priceHistory] = await Promise.all([
      prisma.promotion.findMany({
        where: { active: true },
        include: { targets: true },
      }),
      prisma.campaign.findMany({
        where: { active: true },
      }),
      prisma.priceHistory.findMany({
        where: {
          changedAt: { gte: thirtyDaysAgo },
        },
      }),
    ]);
    return { promotions, campaigns, priceHistory, now };
  } catch {
    const snap = loadSnapshot();
    return {
      promotions: snap.promotions || [],
      campaigns: snap.campaigns || [],
      priceHistory: snap.priceHistory || [],
      now,
    };
  }
};

const loadSnapshot = () => {
  try {
    if (fs.existsSync(snapshotPath)) {
      return JSON.parse(fs.readFileSync(snapshotPath, 'utf-8'));
    }
  } catch {
    // Ignore snapshot read errors
  }
  return { categories: [], products: [] };
};

export const computeDerivedProductStock = (variants, fallbackStock = 0) => {
  if (Array.isArray(variants) && variants.length > 0) {
    return variants
      .filter((v) => v && v.active !== false)
      .reduce((sum, v) => sum + Math.max(0, Number(v.stock || 0)), 0);
  }
  return Math.max(0, Number(fallbackStock || 0));
};

const productInclude = {
  category: {
    include: {
      parent: true,
    },
  },
  variants: {
    orderBy: [{ color: 'asc' }, { size: 'asc' }, { createdAt: 'asc' }],
  },
  productTags: {
    include: {
      tag: true,
    },
  },
};

export const getProducts = async (filters) => {
  const {
    page = 1,
    limit = 12,
    category,
    subcategory,
    size,
    talle,
    color,
    minPrice,
    maxPrice,
    search,
    sort,
    includeInactive,
  } = filters;

  try {
    if (isDbDown()) throw new Error('DB_DOWN_CACHED');
    const where = includeInactive === 'true' ? {} : { active: true };
    const andConditions = [];

    if (category) {
      const rawCats = category
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      if (rawCats.length > 0) {
        const catOr = rawCats.flatMap((c) => [
          { categoryId: c },
          { category: { slug: { equals: c, mode: 'insensitive' } } },
          { category: { name: { equals: c, mode: 'insensitive' } } },
          { category: { parentId: c } },
          { category: { parent: { slug: { equals: c, mode: 'insensitive' } } } },
          { category: { parent: { name: { equals: c, mode: 'insensitive' } } } },
        ]);
        andConditions.push({ OR: catOr });
      }
    }

    if (subcategory) {
      const rawSubs = subcategory
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (rawSubs.length > 0) {
        const subOr = rawSubs.flatMap((s) => [
          { categoryId: s },
          { category: { slug: { equals: s, mode: 'insensitive' } } },
          { category: { slug: { endsWith: `-${s}`, mode: 'insensitive' } } },
          { category: { name: { equals: s, mode: 'insensitive' } } },
        ]);
        andConditions.push({ OR: subOr });
      }
    }

    const sizeFilter = size || talle;
    const sizes = sizeFilter
      ? sizeFilter
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const colors = color
      ? color
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean)
      : [];

    if (sizes.length > 0 || colors.length > 0) {
      const variantAnd = [];
      if (sizes.length > 0) {
        variantAnd.push({
          OR: sizes.map((s) => ({ size: { equals: s, mode: 'insensitive' } })),
        });
      }
      if (colors.length > 0) {
        variantAnd.push({
          OR: colors.map((c) => ({ color: { equals: c, mode: 'insensitive' } })),
        });
      }
      andConditions.push({
        variants: {
          some: {
            active: true,
            stock: { gt: 0 },
            AND: variantAnd,
          },
        },
      });
    }

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice);
      if (maxPrice) where.price.lte = parseFloat(maxPrice);
    }

    if (search) {
      const q = search.trim();
      if (q) {
        andConditions.push({
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
            { sku: { contains: q, mode: 'insensitive' } },
            {
              variants: {
                some: {
                  sku: { contains: q, mode: 'insensitive' },
                },
              },
            },
          ],
        });
      }
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    let orderBy = { createdAt: 'desc' };
    if (sort === 'price_asc') orderBy = { price: 'asc' };
    else if (sort === 'price_desc') orderBy = { price: 'desc' };
    else if (sort === 'best_selling') orderBy = { soldCount: 'desc' };
    else if (sort === 'newest') orderBy = { createdAt: 'desc' };

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const take = parseInt(limit, 10);

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take,
        include: productInclude,
      }),
      prisma.product.count({ where }),
    ]);

    const marketingContext = await loadMarketingContext();
    let enriched = products.map((p) =>
      enrichProductWithPricing(p, {
        ...marketingContext,
        allProducts: products,
      })
    );

    const onlyOffers = filters.onlyOffers === 'true' || filters.onSale === 'true';
    if (onlyOffers) {
      enriched = enriched.filter(
        (p) =>
          (p.pricing && p.pricing.savingsAmount > 0) ||
          (Array.isArray(p.activePromotions) && p.activePromotions.length > 0)
      );
    }

    if (sort === 'discount_desc') {
      enriched.sort(
        (a, b) =>
          (Number(b.pricing?.discountPercent || 0) - Number(a.pricing?.discountPercent || 0)) ||
          (Number(b.pricing?.savingsAmount || 0) - Number(a.pricing?.savingsAmount || 0))
      );
    }

    return {
      products: enriched,
      total: onlyOffers ? enriched.length : total,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
    };
  } catch (err) {
    markDbDown();
    console.warn('[CATALOG_READ_FALLBACK] PostgreSQL no disponible. Sirviendo catálogo en modo snapshot de solo lectura.');
    const snap = loadSnapshot();
    let list = snap.products.filter((p) =>
      includeInactive === 'true' ? true : p.active
    );

    if (category) {
      const rawCats = category
        .split(',')
        .map((c) => c.trim().toLowerCase())
        .filter(Boolean);
      if (rawCats.length > 0) {
        list = list.filter((p) => {
          const cat = p.category;
          if (!cat) return false;
          return rawCats.some(
            (rc) =>
              cat.id?.toLowerCase() === rc ||
              cat.slug?.toLowerCase() === rc ||
              cat.name?.toLowerCase() === rc ||
              cat.parentId?.toLowerCase() === rc ||
              cat.parent?.slug?.toLowerCase() === rc ||
              cat.parent?.name?.toLowerCase() === rc
          );
        });
      }
    }

    if (subcategory) {
      const rawSubs = subcategory
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      if (rawSubs.length > 0) {
        list = list.filter((p) => {
          const cat = p.category;
          if (!cat) return false;
          return rawSubs.some(
            (rs) =>
              cat.id?.toLowerCase() === rs ||
              cat.slug?.toLowerCase() === rs ||
              cat.slug?.toLowerCase().endsWith(`-${rs}`) ||
              cat.name?.toLowerCase() === rs
          );
        });
      }
    }

    const sizeFilter = size || talle;
    const sizes = sizeFilter
      ? sizeFilter
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      : [];
    const colors = color
      ? color
          .split(',')
          .map((c) => c.trim().toLowerCase())
          .filter(Boolean)
      : [];

    if (sizes.length > 0 || colors.length > 0) {
      list = list.filter((p) =>
        (p.variants || []).some((v) => {
          if (v.active === false || Number(v.stock || 0) <= 0) return false;
          const sizeMatch =
            sizes.length === 0 || (v.size && sizes.includes(String(v.size).trim().toLowerCase()));
          const colorMatch =
            colors.length === 0 ||
            (v.color && colors.includes(String(v.color).trim().toLowerCase()));
          return sizeMatch && colorMatch;
        })
      );
    }

    if (minPrice) {
      list = list.filter((p) => Number(p.price) >= parseFloat(minPrice));
    }
    if (maxPrice) {
      list = list.filter((p) => Number(p.price) <= parseFloat(maxPrice));
    }

    if (search) {
      const q = search.trim().toLowerCase();
      if (q) {
        list = list.filter(
          (p) =>
            p.name?.toLowerCase().includes(q) ||
            p.description?.toLowerCase().includes(q) ||
            p.sku?.toLowerCase().includes(q) ||
            (p.variants || []).some((v) => v.sku?.toLowerCase().includes(q))
        );
      }
    }

    const marketingContext = await loadMarketingContext();
    let enriched = list.map((p) =>
      enrichProductWithPricing(p, {
        ...marketingContext,
        allProducts: list,
      })
    );

    const onlyOffers = filters.onlyOffers === 'true' || filters.onSale === 'true';
    if (onlyOffers) {
      enriched = enriched.filter(
        (p) =>
          (p.pricing && p.pricing.savingsAmount > 0) ||
          (Array.isArray(p.activePromotions) && p.activePromotions.length > 0)
      );
    }

    if (sort === 'discount_desc') {
      enriched.sort(
        (a, b) =>
          (Number(b.pricing?.discountPercent || 0) - Number(a.pricing?.discountPercent || 0)) ||
          (Number(b.pricing?.savingsAmount || 0) - Number(a.pricing?.savingsAmount || 0))
      );
    } else if (sort === 'price_asc') {
      enriched.sort(
        (a, b) => Number(a.pricing?.finalPrice || a.price) - Number(b.pricing?.finalPrice || b.price)
      );
    } else if (sort === 'price_desc') {
      enriched.sort(
        (a, b) => Number(b.pricing?.finalPrice || b.price) - Number(a.pricing?.finalPrice || a.price)
      );
    } else if (sort === 'best_selling') {
      enriched.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
    }

    const total = enriched.length;
    const pNum = parseInt(page, 10);
    const lNum = parseInt(limit, 10);
    const skip = (pNum - 1) * lNum;

    return {
      products: enriched.slice(skip, skip + lNum),
      total,
      page: pNum,
      limit: lNum,
    };
  }
};

const parseFacetMulti = (raw) =>
  raw
    ? String(raw)
        .split(',')
        .map((v) => v.trim().toLowerCase())
        .filter(Boolean)
    : [];

const matchesFacetCat = (cat, token) =>
  Boolean(
    cat &&
      (cat.id?.toLowerCase() === token ||
        cat.slug?.toLowerCase() === token ||
        cat.name?.toLowerCase() === token ||
        cat.parentId?.toLowerCase() === token ||
        cat.parent?.slug?.toLowerCase() === token ||
        cat.parent?.name?.toLowerCase() === token)
  );

const matchesFacetSub = (cat, token) =>
  Boolean(
    cat &&
      (cat.id?.toLowerCase() === token ||
        cat.slug?.toLowerCase() === token ||
        cat.slug?.toLowerCase().endsWith(`-${token}`) ||
        cat.name?.toLowerCase() === token)
  );

const matchesFacetProduct = (product, filters, excludeKey = null) => {
  if (!product || product.active === false) return false;
  const ex = new Set(Array.isArray(excludeKey) ? excludeKey : excludeKey ? [excludeKey] : []);

  if (!ex.has('category') && filters.category) {
    const tokens = parseFacetMulti(filters.category);
    if (tokens.length > 0 && !tokens.some((t) => matchesFacetCat(product.category, t))) return false;
  }
  if (!ex.has('subcategory') && filters.subcategory) {
    const tokens = parseFacetMulti(filters.subcategory);
    if (tokens.length > 0 && !tokens.some((t) => matchesFacetSub(product.category, t))) return false;
  }
  const sizeTokens = !ex.has('size') ? parseFacetMulti(filters.size || filters.talle) : [];
  const colorTokens = !ex.has('color') ? parseFacetMulti(filters.color) : [];
  if (sizeTokens.length > 0 || colorTokens.length > 0) {
    const ok = (product.variants || []).some((v) => {
      if (v.active === false || Number(v.stock || 0) <= 0) return false;
      const ms = sizeTokens.length === 0 || (v.size && sizeTokens.includes(String(v.size).trim().toLowerCase()));
      const mc = colorTokens.length === 0 || (v.color && colorTokens.includes(String(v.color).trim().toLowerCase()));
      return ms && mc;
    });
    if (!ok) return false;
  }
  if (!ex.has('price')) {
    const minP = filters.minPrice ? parseFloat(filters.minPrice) : null;
    const maxP = filters.maxPrice ? parseFloat(filters.maxPrice) : null;
    const price = Number(product.price || 0);
    if (minP !== null && Number.isFinite(minP) && price < minP) return false;
    if (maxP !== null && Number.isFinite(maxP) && price > maxP) return false;
  }
  if (!ex.has('search') && filters.search) {
    const q = String(filters.search).trim().toLowerCase();
    if (q) {
      const mMain =
        product.name?.toLowerCase().includes(q) ||
        product.description?.toLowerCase().includes(q) ||
        product.sku?.toLowerCase().includes(q);
      const mVar = (product.variants || []).some((v) => v.sku?.toLowerCase().includes(q));
      if (!mMain && !mVar) return false;
    }
  }
  if (!ex.has('onlyOffers') && (filters.onlyOffers === 'true' || filters.onSale === 'true')) {
    const onOffer =
      (product.pricing && Number(product.pricing.savingsAmount || 0) > 0) ||
      (Array.isArray(product.activePromotions) && product.activePromotions.length > 0);
    if (!onOffer) return false;
  }
  return true;
};

const aggregateFacets = (activeProducts, categories, filters = {}) => {
  const selectedColors = parseFacetMulti(filters.color);
  const selectedSizes = parseFacetMulti(filters.size || filters.talle);
  const sizeCounts = new Map();
  const colorCounts = new Map();

  for (const p of activeProducts.filter((it) => matchesFacetProduct(it, filters, 'size'))) {
    const seen = new Set();
    for (const v of p.variants || []) {
      if (v.active === false || Number(v.stock || 0) <= 0) continue;
      if (selectedColors.length > 0 && !selectedColors.includes(String(v.color || '').trim().toLowerCase())) continue;
      const sVal = String(v.size || '').trim();
      if (sVal && !seen.has(sVal)) {
        seen.add(sVal);
        sizeCounts.set(sVal, (sizeCounts.get(sVal) || 0) + 1);
      }
    }
  }

  for (const p of activeProducts.filter((it) => matchesFacetProduct(it, filters, 'color'))) {
    const seen = new Set();
    for (const v of p.variants || []) {
      if (v.active === false || Number(v.stock || 0) <= 0) continue;
      if (selectedSizes.length > 0 && !selectedSizes.includes(String(v.size || '').trim().toLowerCase())) continue;
      const cVal = String(v.color || '').trim();
      if (cVal && !seen.has(cVal)) {
        seen.add(cVal);
        colorCounts.set(cVal, (colorCounts.get(cVal) || 0) + 1);
      }
    }
  }

  const catEligible = activeProducts.filter((it) => matchesFacetProduct(it, filters, ['category', 'subcategory']));
  const subEligible = activeProducts.filter((it) => matchesFacetProduct(it, filters, 'subcategory'));
  const rootCats = (categories || []).filter((c) => !c.parentId);
  const catFacets = [];
  const subFacets = [];

  for (const root of rootCats) {
    const rCount = catEligible.filter((p) => matchesFacetCat(p.category, String(root.slug || root.id).toLowerCase())).length;
    const children = (categories || []).filter((c) => c.parentId === root.id);
    const childrenOut = [];
    for (const sub of children) {
      const sCount = subEligible.filter((p) => matchesFacetSub(p.category, String(sub.slug || sub.id).toLowerCase())).length;
      if (sCount > 0) {
        childrenOut.push({ id: sub.id, name: sub.name, slug: sub.slug, parentId: root.id, count: sCount });
        subFacets.push({ id: sub.id, name: sub.name, slug: sub.slug, parentId: root.id, parentSlug: root.slug, count: sCount });
      }
    }
    if (rCount > 0) {
      catFacets.push({ id: root.id, name: root.name, slug: root.slug, count: rCount, children: childrenOut });
    }
  }

  return {
    sizes: Array.from(sizeCounts.entries())
      .sort((a, b) => a[0].localeCompare(b[0], 'es', { numeric: true }))
      .map(([value, count]) => ({ value, count })),
    colors: Array.from(colorCounts.entries())
      .sort((a, b) => a[0].localeCompare(b[0], 'es'))
      .map(([value, count]) => ({ value, count })),
    categories: catFacets,
    subcategories: subFacets,
  };
};

export const getFilterOptions = async (filters = {}) => {
  try {
    if (isDbDown()) throw new Error('DB_DOWN_CACHED');
    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        where: { active: true },
        include: productInclude,
      }),
      prisma.category.findMany({ orderBy: [{ order: 'asc' }, { name: 'asc' }] }),
    ]);

    let source = products;
    if (filters.onlyOffers === 'true' || filters.onSale === 'true') {
      const marketingContext = await loadMarketingContext();
      source = products.map((p) =>
        enrichProductWithPricing(p, { ...marketingContext, allProducts: products })
      );
    }

    return aggregateFacets(source, categories, filters);
  } catch {
    const snap = loadSnapshot();
    const activeProducts = (snap.products || []).filter((p) => p.active !== false);
    return aggregateFacets(activeProducts, snap.categories || [], filters);
  }
};

export const getProductById = async (id) => {
  const marketingContext = await loadMarketingContext();
  try {
    if (isDbDown()) throw new Error('DB_DOWN_CACHED');
    const product = await prisma.product.findFirst({
      where: { id, active: true },
      include: productInclude,
    });
    if (!product) throw new Error('Product not found');
    return enrichProductWithPricing(product, marketingContext);
  } catch (err) {
    if (err.message === 'Product not found') throw err;
    markDbDown();
    console.warn('[CATALOG_READ_FALLBACK] PostgreSQL no disponible. Sirviendo producto en modo snapshot de solo lectura.');
    const snap = loadSnapshot();
    const found = snap.products.find((p) => p.id === id && p.active);
    if (!found) throw new Error('Product not found');
    return enrichProductWithPricing(found, marketingContext);
  }
};

export const createProduct = async (data) => {
  const { variants, tagIds: _tagIds, colorImages: _colorImages, featured: _featured, ...productData } = data;

  const cleanProductData = {
    name: productData.name,
    description: productData.description ?? '',
    sku: productData.sku || null,
    price: productData.price,
    wholesalePrice: productData.wholesalePrice ?? null,
    transferPrice: productData.transferPrice ?? null,
    stock: computeDerivedProductStock(variants, productData.stock ?? 0),
    imageUrl: productData.imageUrl || null,
    badge: productData.badge || null,
    brand: productData.brand || null,
    categoryId: productData.categoryId || null,
    active: productData.active ?? true,
  };

  if (Array.isArray(variants) && variants.length > 0) {
    const validPrices = variants
      .map((v) => Number(v.price))
      .filter((p) => Number.isFinite(p) && p > 0);
    if (validPrices.length > 0) {
      cleanProductData.price = Math.min(...validPrices);
    }
    if (cleanProductData.wholesalePrice == null) {
      const validWholesale = variants
        .map((v) => Number(v.wholesalePrice))
        .filter((p) => Number.isFinite(p) && p > 0);
      if (validWholesale.length > 0) {
        cleanProductData.wholesalePrice = Math.min(...validWholesale);
      }
    }
  }

  const created = await prisma.product.create({
    data: {
      ...cleanProductData,
      ...(Array.isArray(variants) && variants.length > 0
        ? {
            variants: {
              create: variants.map((v) => ({
                sku: v.sku.trim(),
                size: String(v.size).trim(),
                color: String(v.color).trim(),
                price: v.price,
                wholesalePrice: v.wholesalePrice ?? null,
                stock: v.stock ?? 0,
                active: v.active ?? true,
              })),
            },
          }
        : {}),
    },
    include: productInclude,
  });

  try {
    await prisma.priceHistory.create({
      data: {
        productId: created.id,
        oldPrice: created.price,
        newPrice: created.price,
        reason: 'INITIAL_CREATION',
        changedBy: 'ADMIN',
      },
    });

    if (Array.isArray(created.variants)) {
      for (const v of created.variants) {
        await prisma.priceHistory.create({
          data: {
            productId: created.id,
            variantId: v.id,
            oldPrice: v.price,
            newPrice: v.price,
            reason: 'INITIAL_CREATION',
            changedBy: 'ADMIN',
          },
        });
      }
    }
  } catch {
    // Si falla el logging de historial no detiene la creación
  }

  return created;
};

export const updateProduct = async (id, data) => {
  const { variants, ...productData } = data;

  try {
    if (isDbDown()) throw new Error('DB_DOWN_CACHED');
    return await prisma.$transaction(async (tx) => {
      const updatePayload = { ...productData };
      delete updatePayload.featured;
      delete updatePayload.colorImages;
      delete updatePayload.tagIds;
      if ('sku' in updatePayload) updatePayload.sku = updatePayload.sku || null;
      if ('categoryId' in updatePayload) updatePayload.categoryId = updatePayload.categoryId || null;
      if ('imageUrl' in updatePayload) updatePayload.imageUrl = updatePayload.imageUrl || null;
      if ('badge' in updatePayload) updatePayload.badge = updatePayload.badge || null;
      if ('brand' in updatePayload) updatePayload.brand = updatePayload.brand || null;

      const existingProduct = await tx.product.findUnique({
        where: { id },
        include: { variants: true },
      });
      if (!existingProduct) throw new Error('Product not found');

      if (Array.isArray(variants)) {
        if (variants.length > 0) {
          const validPrices = variants
            .map((v) => Number(v.price))
            .filter((p) => Number.isFinite(p) && p > 0);
          if (validPrices.length > 0) {
            updatePayload.price = Math.min(...validPrices);
          }
          updatePayload.stock = computeDerivedProductStock(variants, 0);
        } else {
          updatePayload.stock = Math.max(0, Number(updatePayload.stock ?? existingProduct.stock ?? 0));
        }

        const existingVariants = existingProduct.variants || [];
        const existingBySku = new Map(existingVariants.map((ev) => [ev.sku, ev]));
        const existingByCombo = new Map(
          existingVariants.map((ev) => [
            `${String(ev.color || '').trim().toLowerCase()}::${String(ev.size || '').trim().toLowerCase()}`,
            ev,
          ])
        );

        const resolveMatch = (v) => {
          if (v.id) return existingVariants.find((ev) => ev.id === v.id) || null;
          const comboKey = `${String(v.color || '').trim().toLowerCase()}::${String(v.size || '').trim().toLowerCase()}`;
          return existingByCombo.get(comboKey) || existingBySku.get(v.sku?.trim()) || null;
        };

        const incomingIds = new Set(
          variants.map((v) => resolveMatch(v)?.id).filter(Boolean)
        );

        for (const existing of existingVariants) {
          if (!incomingIds.has(existing.id)) {
            await tx.productVariant.delete({ where: { id: existing.id } }).catch(() => {});
          }
        }

        for (const v of variants) {
          const matched = resolveMatch(v);
          const matchedId = matched?.id;
          const vData = {
            sku: v.sku.trim(),
            size: String(v.size).trim(),
            color: String(v.color).trim(),
            price: v.price,
            wholesalePrice: v.wholesalePrice ?? null,
            stock: v.stock ?? 0,
            active: v.active ?? true,
          };
          if (matchedId) {
            if (Number(matched.price) !== Number(v.price)) {
              await tx.priceHistory.create({
                data: {
                  productId: id,
                  variantId: matchedId,
                  oldPrice: matched.price,
                  newPrice: v.price,
                  reason: 'VARIANT_PRICE_UPDATE',
                  changedBy: 'ADMIN',
                },
              }).catch(() => {});
            }
            await tx.productVariant.update({
              where: { id: matchedId },
              data: vData,
            });
          } else {
            const newVar = await tx.productVariant.create({
              data: {
                ...vData,
                productId: id,
              },
            });
            await tx.priceHistory.create({
              data: {
                productId: id,
                variantId: newVar.id,
                oldPrice: v.price,
                newPrice: v.price,
                reason: 'INITIAL_CREATION',
                changedBy: 'ADMIN',
              },
            }).catch(() => {});
          }
        }
      }

      if (
        updatePayload.price != null &&
        Number(updatePayload.price) !== Number(existingProduct.price)
      ) {
        await tx.priceHistory.create({
          data: {
            productId: id,
            oldPrice: existingProduct.price,
            newPrice: updatePayload.price,
            reason: 'PRODUCT_PRICE_UPDATE',
            changedBy: 'ADMIN',
          },
        }).catch(() => {});
      }

      return tx.product.update({
        where: { id },
        data: updatePayload,
        include: productInclude,
      });
    });
  } catch (err) {
    markDbDown();
    console.error('[PRODUCT WRITE] Error de base de datos al actualizar producto:', err.message);
    const dbErr = new Error('Base de datos no disponible para modificar productos.');
    dbErr.status = 503;
    throw dbErr;
  }
};

export const deleteProduct = async (id) => {
  return prisma.product.update({
    where: { id },
    data: { active: false },
  });
};
