// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  parseCSV,
  buildVariantSku,
  parseTallesSpec,
  processCatalogRows,
} from '../../backend/scripts/catalogParser.js';
import { syncCatalogToDatabase } from '../../backend/scripts/import-catalog.js';
import { resolveProductImage } from '../../frontend/src/utils/productImages.js';
import {
  demoAxiosAdapter,
  DEMO_STATE_KEY,
  resetDemoState,
} from '../../frontend/src/api/demo/demoAdapter.js';

// In-memory store compartida para mockear Prisma en los tests de orderService
const prismaState = vi.hoisted(() => ({
  products: [],
  variants: [],
  promotions: [],
  campaigns: [],
  coupons: [],
  priceHistory: [],
  orders: [],
}));

vi.mock('../../backend/src/config/env.js', () => ({
  env: {
    WHATSAPP_PHONE: '5493511234567',
    META_PIXEL_ID: '',
    META_CAPI_ACCESS_TOKEN: '',
  },
}));

vi.mock('../../backend/src/services/meta.service.js', () => ({
  sendMetaPurchaseEvent: vi.fn(),
}));

import * as orderService from '../../backend/src/services/order.service.js';
import { resetDbState } from '../../backend/src/services/dbState.js';

function createOrderTxPrismaMock() {
  const txClient = {
    storeSettings: { findUnique: async () => null },
    product: {
      findMany: async ({ where }) => {
        const ids = where?.id?.in || [];
        return prismaState.products
          .filter((p) => ids.includes(p.id))
          .map((p) => ({
            ...p,
            variants: prismaState.variants.filter((v) => v.productId === p.id),
          }));
      },
      update: async ({ where, data }) => {
        const prod = prismaState.products.find((p) => p.id === where.id);
        if (!prod) throw new Error('Product not found');
        if (data.stock?.decrement != null) {
          prod.stock -= Number(data.stock.decrement);
        } else if (data.stock !== undefined) {
          prod.stock = Number(data.stock);
        }
        if (data.soldCount?.increment != null) {
          prod.soldCount = Number(prod.soldCount || 0) + Number(data.soldCount.increment);
        }
        return prod;
      },
    },
    productVariant: {
      updateMany: async ({ where, data }) => {
        const v = prismaState.variants.find(
          (item) =>
            item.id === where.id &&
            (where.active === undefined || item.active === where.active) &&
            (where.stock?.gte == null || Number(item.stock) >= Number(where.stock.gte))
        );
        if (!v) return { count: 0 };
        if (data.stock?.decrement != null) {
          v.stock -= Number(data.stock.decrement);
        }
        return { count: 1 };
      },
      update: async ({ where, data }) => {
        const v = prismaState.variants.find((item) => item.id === where.id);
        if (!v) throw new Error('Variant not found');
        if (data.stock?.decrement != null) {
          v.stock -= Number(data.stock.decrement);
        }
        return v;
      },
      findMany: async ({ where }) =>
        prismaState.variants.filter(
          (v) =>
            v.productId === where.productId &&
            (where.active === undefined || v.active === where.active)
        ),
    },
    promotion: { findMany: async () => prismaState.promotions },
    campaign: { findMany: async () => prismaState.campaigns },
    coupon: { findMany: async () => prismaState.coupons, update: async () => ({}) },
    priceHistory: { findMany: async () => prismaState.priceHistory },
    couponRedemption: { findMany: async () => [] },
    order: {
      create: async ({ data }) => {
        const createdOrder = {
          id: `ord_${prismaState.orders.length + 1}`,
          ...data,
          items: (data.items?.create || []).map((it, idx) => ({
            id: `oi_${idx + 1}`,
            ...it,
            product: prismaState.products.find((p) => p.id === it.productId) || null,
            variant: prismaState.variants.find((v) => v.id === it.variantId) || null,
          })),
        };
        prismaState.orders.push(createdOrder);
        return createdOrder;
      },
    },
  };

  return {
    $transaction: async (cb) => {
      const snapshot = JSON.parse(JSON.stringify(prismaState));
      try {
        return await cb(txClient);
      } catch (err) {
        prismaState.products = snapshot.products;
        prismaState.variants = snapshot.variants;
        prismaState.orders = snapshot.orders;
        throw err;
      }
    },
  };
}

function createInMemorySyncPrisma() {
  let idCounter = 1;
  const categories = [];
  const products = [];
  const variants = [];
  const priceHistory = [];

  return {
    _store: { categories, products, variants, priceHistory },
    category: {
      upsert: async ({ where, update, create }) => {
        let cat = categories.find((c) => c.slug === where.slug);
        if (cat) {
          Object.assign(cat, update);
        } else {
          cat = { id: `cat_${idCounter++}`, ...create };
          categories.push(cat);
        }
        return cat;
      },
    },
    product: {
      findFirst: async ({ where }) => {
        const orClauses = where?.OR || [];
        const matched = products.find((p) =>
          orClauses.some(
            (clause) =>
              (clause.sku && p.sku === clause.sku) ||
              (clause.name && p.name === clause.name)
          )
        );
        if (!matched) return null;
        return {
          ...matched,
          variants: variants.filter((v) => v.productId === matched.id),
        };
      },
      create: async ({ data }) => {
        const created = { id: `prod_${idCounter++}`, ...data };
        products.push(created);
        return created;
      },
      update: async ({ where, data }) => {
        const p = products.find((item) => item.id === where.id);
        Object.assign(p, data);
        return p;
      },
    },
    productVariant: {
      findUnique: async ({ where }) => variants.find((v) => v.sku === where.sku) || null,
      create: async ({ data }) => {
        const created = { id: `var_${idCounter++}`, ...data };
        variants.push(created);
        return created;
      },
      update: async ({ where, data }) => {
        const v = variants.find((item) => item.id === where.id);
        Object.assign(v, data);
        return v;
      },
    },
    priceHistory: {
      create: async ({ data }) => {
        const created = { id: `ph_${idCounter++}`, ...data };
        priceHistory.push(created);
        return created;
      },
    },
  };
}

describe('Fase 2 — Modelo de Calzado (talle × color), Stock, Imágenes y Paridad', () => {
  beforeEach(() => {
    resetDbState();
    localStorage.clear();
  });

  describe('1. Parser CSV de 12 columnas y generador de SKUs', () => {
    it('expande rangos, listas y stock individual por talle y rechaza formatos inválidos', () => {
      const rangeRes = parseTallesSpec('35-38', '4');
      expect(rangeRes.valid).toBe(true);
      expect(rangeRes.items).toEqual([
        { size: '35', stock: 4 },
        { size: '36', stock: 4 },
        { size: '37', stock: 4 },
        { size: '38', stock: 4 },
      ]);

      const listRes = parseTallesSpec('35,36,38', '2');
      expect(listRes.valid).toBe(true);
      expect(listRes.items).toEqual([
        { size: '35', stock: 2 },
        { size: '36', stock: 2 },
        { size: '38', stock: 2 },
      ]);

      const inlineRes = parseTallesSpec('35:3,36:5,37:0,38', '1');
      expect(inlineRes.valid).toBe(true);
      expect(inlineRes.items).toEqual([
        { size: '35', stock: 3 },
        { size: '36', stock: 5 },
        { size: '37', stock: 0 },
        { size: '38', stock: 1 },
      ]);

      expect(parseTallesSpec('40-35', '3').valid).toBe(false);
      expect(parseTallesSpec('35:abc', '3').valid).toBe(false);
      expect(parseTallesSpec('', '3').valid).toBe(false);
    });

    it('genera SKUs normalizados {sku_base}-{colorslug}-{talle}', () => {
      expect(buildVariantSku('MUJ01', 'Negro', '38')).toBe('MUJ01-negro-38');
      expect(buildVariantSku('HOM02', 'Azul Marino', '42')).toBe('HOM02-azul-marino-42');
      expect(buildVariantSku('MUJ08', 'Marrón', '37')).toBe('MUJ08-marron-37');
    });

    it('agrupa filas con igual sku_base en 1 Product, hereda nombre/descripción y calcula stock derivado', () => {
      const csv = [
        'categoria,subcategoria,sku_base,nombre,descripcion,color,talles,stock_por_talle,precio_minorista_ars,precio_mayorista_ars,estado,nota',
        'Mujer,Sandalias,SAN01,Sandalia Brisa,Faja ancha cómoda,Negro,"35-37",3,38000,29000,listo,',
        'Mujer,Sandalias,SAN01,,,Blanco,"35:0,36:2",1,38000,,listo,',
        'Hombre,Zapatillas,ZAP99,Zapa Sin Precio,,Azul,"40-41",2,,25000,revisar,Falta minorista',
      ].join('\n');

      const parsed = processCatalogRows(parseCSV(csv));
      expect(parsed.products).toHaveLength(2);

      const san = parsed.products.find((p) => p.sku === 'SAN01');
      expect(san.name).toBe('Sandalia Brisa');
      expect(san.description).toBe('Faja ancha cómoda');
      expect(san.wholesalePrice).toBe(29000);
      expect(san.variants).toHaveLength(5);
      // Negro: 3*3 = 9; Blanco: 0+2 = 2 -> total derivado = 11
      expect(san.stock).toBe(11);

      expect(parsed.reports.missingPriceReport).toHaveLength(1);
      expect(parsed.reports.reviewRowsReport).toHaveLength(1);
    });
  });

  describe('2. Idempotencia del importador (syncCatalogToDatabase)', () => {
    it('no duplica variantes ni PriceHistory al re-importar el mismo CSV', async () => {
      const csv = [
        'categoria,subcategoria,sku_base,nombre,descripcion,color,talles,stock_por_talle,precio_minorista_ars,precio_mayorista_ars,estado,nota',
        'Mujer,Sandalias,PAO01,Sandalia Taco Medio,Horma cómoda,Negro,"35-37",4,42000,32000,listo,',
        'Mujer,Sandalias,PAO01,,,Nude,"35:2,36:0,37:3",2,42000,32000,listo,',
      ].join('\n');

      const parsed = processCatalogRows(parseCSV(csv));
      const mockPrisma = createInMemorySyncPrisma();

      const firstRun = await syncCatalogToDatabase(mockPrisma, parsed);
      expect(firstRun.importedProductsCount).toBe(1);
      expect(firstRun.importedVariantsCount).toBe(6);
      expect(mockPrisma._store.variants).toHaveLength(6);
      // 1 base + 6 variants = 7 historial inicial
      expect(mockPrisma._store.priceHistory).toHaveLength(7);

      const secondRun = await syncCatalogToDatabase(mockPrisma, parsed);
      expect(secondRun.importedProductsCount).toBe(1);
      expect(secondRun.importedVariantsCount).toBe(6);
      expect(mockPrisma._store.products).toHaveLength(1);
      expect(mockPrisma._store.variants).toHaveLength(6);
      // Sin cambios de precio -> NO agrega nuevas entradas a PriceHistory
      expect(mockPrisma._store.priceHistory).toHaveLength(7);
      // Stock derivado: Negro (4*3=12) + Nude (2+0+3=5) = 17
      expect(mockPrisma._store.products[0].stock).toBe(17);
    });
  });

  describe('3. Resolución de imágenes por color y constancia por talle', () => {
    const manifestOverride = {
      SAN01: {
        main: '/images/products/SAN01.webp',
        thumb: '/images/products/SAN01-thumb.webp',
      },
      'SAN01-negro': {
        main: '/images/products/SAN01-negro.webp',
        thumb: '/images/products/SAN01-negro-thumb.webp',
        gallery: [
          { main: '/images/products/SAN01-negro.webp', thumb: '/images/products/SAN01-negro-thumb.webp' },
          { main: '/images/products/SAN01-negro-2.webp', thumb: '/images/products/SAN01-negro-2-thumb.webp' },
        ],
      },
      'SAN01-fucsia': {
        main: '/images/products/SAN01-fucsia.webp',
        thumb: '/images/products/SAN01-fucsia-thumb.webp',
      },
    };

    const product = {
      id: 'p_san01',
      sku: 'SAN01',
      name: 'Sandalia Demo',
      colorImages: {
        'Azul Marino': 'data:image/webp;base64,CUSTOM_AZUL',
      },
      variants: [
        { id: 'v1', sku: 'SAN01-negro-37', color: 'Negro', size: '37', stock: 3, active: true },
        { id: 'v2', sku: 'SAN01-negro-38', color: 'Negro', size: '38', stock: 5, active: true },
        { id: 'v3', sku: 'SAN01-fucsia-37', color: 'Fucsia', size: '37', stock: 2, active: true },
        { id: 'v4', sku: 'SAN01-nude-37', color: 'Nude', size: '37', stock: 1, active: true },
        { id: 'v5', sku: 'SAN01-azul-marino-37', color: 'Azul Marino', size: '37', stock: 4, active: true },
      ],
    };

    it('resuelve por color y mantiene la misma imagen al cambiar solo el talle', () => {
      const negro37 = resolveProductImage(product, product.variants[0], {
        manifestOverride,
        color: 'Negro',
      });
      const negro38 = resolveProductImage(product, product.variants[1], {
        manifestOverride,
        color: 'Negro',
      });
      expect(negro37.main).toBe('/images/products/SAN01-negro.webp');
      expect(negro37.gallery).toHaveLength(2);
      expect(negro38.main).toBe(negro37.main);

      // Al cambiar el color cambia la foto
      const fucsia37 = resolveProductImage(product, product.variants[2], {
        manifestOverride,
        color: 'Fucsia',
      });
      expect(fucsia37.main).toBe('/images/products/SAN01-fucsia.webp');

      // Color subido desde Admin (colorImages)
      const azul37 = resolveProductImage(product, product.variants[4], {
        manifestOverride,
        color: 'Azul Marino',
      });
      expect(azul37.main).toBe('data:image/webp;base64,CUSTOM_AZUL');

      // Color sin foto específica cae a imagen base del modelo {sku_base}
      const nude37 = resolveProductImage(product, product.variants[3], {
        manifestOverride,
        color: 'Nude',
      });
      expect(nude37.main).toBe('/images/products/SAN01.webp');
    });

    it('devuelve null (ProductPlaceholder) si no hay imagen del color ni del modelo', () => {
      const bareProduct = {
        id: 'p_empty',
        sku: 'NOFOTO01',
        variants: [{ id: 'vx', sku: 'NOFOTO01-negro-36', color: 'Negro', size: '36', stock: 2 }],
      };
      expect(resolveProductImage(bareProduct, bareProduct.variants[0], { manifestOverride })).toBeNull();
    });
  });

  describe('4. Stock transaccional por variante y paridad Backend / DemoAdapter', () => {
    beforeEach(() => {
      prismaState.products = [
        {
          id: 'prod_1',
          sku: 'MUJ01',
          name: 'Sandalia Faja Baja',
          price: 39000,
          stock: 8,
          soldCount: 0,
          active: true,
        },
      ];
      prismaState.variants = [
        {
          id: 'var_neg_38',
          productId: 'prod_1',
          sku: 'MUJ01-negro-38',
          color: 'Negro',
          size: '38',
          price: 39000,
          stock: 3,
          active: true,
        },
        {
          id: 'var_neg_39',
          productId: 'prod_1',
          sku: 'MUJ01-negro-39',
          color: 'Negro',
          size: '39',
          price: 39000,
          stock: 5,
          active: true,
        },
      ];
      prismaState.orders = [];
    });

    it('backend createOrder descuenta solo la variante, recalcula Product.stock y rechaza sin stock', async () => {
      const mockOrderPrisma = createOrderTxPrismaMock();
      const testSettings = {
        shippingCost: 4500,
        freeShippingThreshold: 45000,
        freePickupEnabled: true,
        transferDiscountPercent: 10,
        transferDiscountEnabled: true,
        priceHistoryDays: 30,
      };
      const result = await orderService.createOrder(
        {
          customerName: 'Lucía Demo',
          customerPhone: '3515551111',
          deliveryMethod: 'PICKUP',
          paymentMethod: 'CASH',
          items: [{ productId: 'prod_1', variantId: 'var_neg_38', quantity: 2 }],
        },
        null,
        { prismaClient: mockOrderPrisma, settings: testSettings }
      );

      expect(prismaState.variants.find((v) => v.id === 'var_neg_38').stock).toBe(1);
      expect(prismaState.variants.find((v) => v.id === 'var_neg_39').stock).toBe(5);
      expect(prismaState.products[0].stock).toBe(6);
      expect(prismaState.products[0].soldCount).toBe(2);
      expect(result.order.items[0].variantDescription).toBe('Color: Negro · Talle: 38');

      // Intentar comprar 2 cuando queda 1 par debe rechazar con mensaje claro y no alterar stock
      await expect(
        orderService.createOrder(
          {
            customerName: 'Lucía Demo',
            customerPhone: '3515551111',
            deliveryMethod: 'PICKUP',
            paymentMethod: 'CASH',
            items: [{ productId: 'prod_1', variantId: 'var_neg_38', quantity: 2 }],
          },
          null,
          { prismaClient: mockOrderPrisma, settings: testSettings }
        )
      ).rejects.toMatchObject({
        status: 400,
        message: expect.stringContaining('Sin stock en talle 38, color Negro'),
      });

      expect(prismaState.variants.find((v) => v.id === 'var_neg_38').stock).toBe(1);
      expect(prismaState.products[0].stock).toBe(6);
    });

    it('demoAxiosAdapter mantiene paridad en filtros combinados, pedidos agrupados en WhatsApp y rechazo sin stock', async () => {
      // 1. Verificar facetas: nunca incluye talles/colores con stock 0 exclusivo
      const facetsRes = await demoAxiosAdapter({ method: 'get', url: '/products/filters' });
      expect(facetsRes.data.sizes.length).toBeGreaterThan(0);
      expect(facetsRes.data.colors.length).toBeGreaterThan(0);

      // 2. Filtro combinado size + color exige que la MISMA variante activa tenga stock > 0
      const combinedFilterRes = await demoAxiosAdapter({
        method: 'get',
        url: '/products?size=37&color=Negro&search=MUJ01',
      });
      expect(combinedFilterRes.data.products.find((p) => p.sku === 'MUJ01')).toBeUndefined();

      // 3. Verificar que MUJ01 en color Blanco (todas con stock 0 en catalogo_demo.csv) rechaza al intentar comprar
      const muj01Res = await demoAxiosAdapter({
        method: 'get',
        url: '/products?search=MUJ01',
      });
      const muj01 = muj01Res.data.products.find((p) => p.sku === 'MUJ01');
      expect(muj01).toBeTruthy();

      const blanco36 = muj01.variants.find(
        (v) => v.color === 'Blanco' && String(v.size) === '36'
      );
      expect(blanco36).toBeTruthy();
      expect(Number(blanco36.stock)).toBe(0);

      // Intentar comprar la variante Blanco talle 36 sin stock debe fallar con mensaje exacto
      await expect(
        demoAxiosAdapter({
          method: 'post',
          url: '/orders',
          data: {
            customerName: 'Ana Prueba',
            customerPhone: '3514442222',
            deliveryMethod: 'PICKUP',
            paymentMethod: 'CASH',
            items: [{ productId: muj01.id, variantId: blanco36.id, quantity: 1 }],
          },
        })
      ).rejects.toMatchObject({
        response: {
          status: 400,
          data: {
            error: 'Sin stock en talle 36, color Blanco',
          },
        },
      });

      // Comprar dos talles distintos del mismo modelo MUJ01 (Negro 36 y Rosa 37)
      const negro36 = muj01.variants.find(
        (v) => v.color === 'Negro' && String(v.size) === '36'
      );
      const rosa37 = muj01.variants.find(
        (v) => v.color === 'Rosa' && String(v.size) === '37'
      );
      const stockBeforeTotal = muj01.stock;
      const negroBefore = negro36.stock;
      const rosaBefore = rosa37.stock;

      const orderRes = await demoAxiosAdapter({
        method: 'post',
        url: '/orders',
        data: {
          customerName: 'Ana Prueba',
          customerPhone: '3514442222',
          deliveryMethod: 'PICKUP',
          paymentMethod: 'CASH',
          items: [
            { productId: muj01.id, variantId: negro36.id, quantity: 1 },
            { productId: muj01.id, variantId: rosa37.id, quantity: 2 },
          ],
        },
      });

      expect(orderRes.status).toBe(201);
      const decodedWa = decodeURIComponent(orderRes.data.whatsappLink);
      expect(decodedWa).toContain('Hola Paola Calzados, quiero hacer este pedido:');
      // Ambos pares agrupados bajo el mismo título de modelo
      expect(decodedWa.match(new RegExp(muj01.name, 'g')).length).toBe(1);
      expect(decodedWa).toContain('1 par · Color: Negro · Talle: 36');
      expect(decodedWa).toContain('2 pares · Color: Rosa · Talle: 37');

      // Verificar que demo-state actualizó solo esas 2 variantes y recalculó Product.stock
      const savedState = JSON.parse(localStorage.getItem(DEMO_STATE_KEY));
      const updatedMuj01 = savedState.products.find((p) => p.id === muj01.id);
      expect(updatedMuj01.variants.find((v) => v.id === negro36.id).stock).toBe(negroBefore - 1);
      expect(updatedMuj01.variants.find((v) => v.id === rosa37.id).stock).toBe(rosaBefore - 2);
      expect(updatedMuj01.stock).toBe(stockBeforeTotal - 3);
      expect(typeof resetDemoState).toBe('function');
    });
  });
});
