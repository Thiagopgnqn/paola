// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { quoteCart, roundARS } from './index.js';
import {
  isOrderItemWholesale,
  isOrderWholesale,
} from '../../frontend/src/utils/wholesale.js';
import { demoAxiosAdapter, resetDemoState } from '../../frontend/src/api/demo/demoAdapter.js';
import demoSeedData from '../../frontend/src/api/demo/demo-data.json';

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
    WHATSAPP_PHONE: '5493704968908',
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
        if (data.stock?.decrement != null) prod.stock -= Number(data.stock.decrement);
        else if (data.stock !== undefined) prod.stock = Number(data.stock);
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
        if (data.stock?.decrement != null) v.stock -= Number(data.stock.decrement);
        return { count: 1 };
      },
      update: async ({ where, data }) => {
        const v = prismaState.variants.find((item) => item.id === where.id);
        if (!v) throw new Error('Variant not found');
        if (data.stock?.decrement != null) v.stock -= Number(data.stock.decrement);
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
      count: async () => prismaState.orders.length + 1,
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
    $transaction: async (cb) => cb(txClient),
  };
}

describe('Fase 3 — Precio mayorista por cantidad total de pares', () => {
  const now = new Date('2026-11-28T12:00:00Z');

  const sandalia = {
    id: 'prod_sandalia',
    name: 'Sandalia Dos Hebillas',
    sku: 'MUJ01',
    price: 19500,
    wholesalePrice: 15000,
    categoryId: 'sub_sandalias',
    active: true,
    stock: 20,
  };

  const sandaliaNegra36 = {
    id: 'var_san_n36',
    productId: 'prod_sandalia',
    sku: 'MUJ01-negro-36',
    color: 'Negro',
    size: '36',
    price: 19500,
    wholesalePrice: 14800, // override a nivel variante
    stock: 15,
    active: true,
  };

  const sandaliaBeige37 = {
    id: 'var_san_b37',
    productId: 'prod_sandalia',
    sku: 'MUJ01-beige-37',
    color: 'Beige',
    size: '37',
    price: 19500,
    wholesalePrice: null, // hereda product.wholesalePrice = 15000
    stock: 15,
    active: true,
  };

  const zapatilla = {
    id: 'prod_zapa',
    name: 'Zapatilla Urbana',
    sku: 'MUJ05',
    price: 32000,
    wholesalePrice: 25000,
    categoryId: 'sub_zapatillas',
    active: true,
    stock: 20,
  };

  const zapatillaBlanca38 = {
    id: 'var_zap_b38',
    productId: 'prod_zapa',
    sku: 'MUJ05-blanco-38',
    color: 'Blanco',
    size: '38',
    price: 32000,
    wholesalePrice: 25000,
    stock: 15,
    active: true,
  };

  const mediaSinMayorista = {
    id: 'prod_lona_sin_may',
    name: 'Zapatilla Lona Acordonada',
    sku: 'MUJ07',
    price: 21500,
    wholesalePrice: null,
    categoryId: 'sub_zapatillas',
    active: true,
    stock: 20,
  };

  const validHistory = [
    {
      id: 'ph_san',
      productId: 'prod_sandalia',
      oldPrice: 19500,
      newPrice: 19500,
      changedAt: new Date(now.getTime() - 40 * 86400000).toISOString(),
    },
    {
      id: 'ph_zapa',
      productId: 'prod_zapa',
      oldPrice: 32000,
      newPrice: 32000,
      changedAt: new Date(now.getTime() - 40 * 86400000).toISOString(),
    },
  ];

  beforeEach(() => {
    resetDbState();
    prismaState.products = [];
    prismaState.variants = [];
    prismaState.promotions = [];
    prismaState.campaigns = [];
    prismaState.coupons = [];
    prismaState.priceHistory = [];
    prismaState.orders = [];
    if (typeof localStorage !== 'undefined') localStorage.clear();
  });

  it('1. Umbral: 5 pares no activa mayorista; 6 pares iguales o surtidos sí activa mayorista', () => {
    const cart5 = {
      items: [{ product: sandalia, variant: sandaliaNegra36, quantity: 5 }],
    };
    const quote5 = quoteCart(cart5, { now, baseShippingCost: 0 });
    expect(quote5.wholesale).toEqual({
      applied: false,
      minPairs: 6,
      totalPairs: 5,
      pairsMissing: 1,
    });
    expect(quote5.items[0].pricingSource).toBe('LIST');
    expect(quote5.items[0].unitPrice).toBe(19500);
    expect(quote5.items[0].listUnitPrice).toBe(19500);
    expect(quote5.total).toBe(97500);

    // 6 pares misma variante (prioriza variant.wholesalePrice = 14800)
    const cart6Same = {
      items: [{ product: sandalia, variant: sandaliaNegra36, quantity: 6 }],
    };
    const quote6Same = quoteCart(cart6Same, { now, baseShippingCost: 0 });
    expect(quote6Same.wholesale).toEqual({
      applied: true,
      minPairs: 6,
      totalPairs: 6,
      pairsMissing: 0,
    });
    expect(quote6Same.items[0].pricingSource).toBe('WHOLESALE');
    expect(quote6Same.items[0].unitPrice).toBe(14800);
    expect(quote6Same.items[0].listUnitPrice).toBe(19500);
    expect(quote6Same.items[0].compareAtPrice).toBeNull();
    expect(quote6Same.items[0].discountAmount).toBe(0);
    expect(quote6Same.itemDiscountsTotal).toBe(0);
    expect(quote6Same.total).toBe(88800);

    // 6 pares mezclando modelos, colores y talles (fallback a product.wholesalePrice en var sin override)
    const cart6Mixed = {
      items: [
        { product: sandalia, variant: sandaliaNegra36, quantity: 2 }, // 2 * 14800 = 29600
        { product: sandalia, variant: sandaliaBeige37, quantity: 2 }, // 2 * 15000 = 30000 (fallback producto)
        { product: zapatilla, variant: zapatillaBlanca38, quantity: 2 }, // 2 * 25000 = 50000
      ],
    };
    const quote6Mixed = quoteCart(cart6Mixed, { now, baseShippingCost: 0 });
    expect(quote6Mixed.wholesale.applied).toBe(true);
    expect(quote6Mixed.wholesale.totalPairs).toBe(6);
    expect(quote6Mixed.items.map((it) => it.pricingSource)).toEqual([
      'WHOLESALE',
      'WHOLESALE',
      'WHOLESALE',
    ]);
    expect(quote6Mixed.total).toBe(109600);
  });

  it('2. Ítems sin wholesalePrice quedan a precio de lista pero cuentan para alcanzar minPairs', () => {
    const cartWithListItem = {
      items: [
        { product: sandalia, variant: sandaliaNegra36, quantity: 4 }, // mayorista 14800
        { product: mediaSinMayorista, quantity: 2 }, // sin mayorista: queda a 21500 pero suma 2 pares -> total 6
      ],
    };

    const quote = quoteCart(cartWithListItem, { now, baseShippingCost: 0 });
    expect(quote.wholesale).toEqual({
      applied: true,
      minPairs: 6,
      totalPairs: 6,
      pairsMissing: 0,
    });
    expect(quote.items[0].pricingSource).toBe('WHOLESALE');
    expect(quote.items[0].unitPrice).toBe(14800);
    expect(quote.items[1].pricingSource).toBe('LIST');
    expect(quote.items[1].unitPrice).toBe(21500);
    expect(quote.total).toBe(4 * 14800 + 2 * 21500);

    // minPairs configurable por settings
    const quoteCustomMin = quoteCart(
      { items: [{ product: sandalia, quantity: 3 }] },
      { now, baseShippingCost: 0, wholesale: { minPairs: 3 } }
    );
    expect(quoteCustomMin.wholesale.applied).toBe(true);
    expect(quoteCustomMin.wholesale.minPairs).toBe(3);
    expect(quoteCustomMin.items[0].unitPrice).toBe(15000);
  });

  it('3. Convivencia con promos individuales: gana la opción más barata para el comprador', () => {
    // Sandalia lista $19.500, mayorista $15.000 (~23.08% menos)
    // Promo 10% OFF -> $17.550 (más cara que mayorista -> gana mayorista)
    const promo10 = {
      id: 'p_10',
      name: '10% OFF',
      kind: 'PERCENT',
      value: 10,
      active: true,
      targets: [{ targetType: 'PRODUCT', targetId: sandalia.id }],
    };

    // Zapatilla lista $32.000, mayorista $25.000 (~21.88% menos)
    // Promo 35% OFF -> $20.800 (más barata que mayorista -> gana promo)
    const promo35 = {
      id: 'p_35',
      name: '35% OFF Flash',
      kind: 'PERCENT',
      value: 35,
      active: true,
      targets: [{ targetType: 'PRODUCT', targetId: zapatilla.id }],
    };

    const quote = quoteCart(
      {
        items: [
          { product: sandalia, quantity: 3 },
          { product: zapatilla, quantity: 3 },
        ],
      },
      {
        promotions: [promo10, promo35],
        priceHistory: validHistory,
        now,
        baseShippingCost: 0,
      }
    );

    // Línea 0: gana mayorista ($15.000 < $17.550)
    expect(quote.items[0].pricingSource).toBe('WHOLESALE');
    expect(quote.items[0].unitPrice).toBe(15000);
    expect(quote.items[0].promotionId).toBeNull();
    expect(quote.items[0].compareAtPrice).toBeNull();

    // Línea 1: gana promo ($20.800 < $25.000) y NO se marca como mayorista
    expect(quote.items[1].pricingSource).toBe('PROMO');
    expect(quote.items[1].unitPrice).toBe(20800);
    expect(quote.items[1].promotionId).toBe('p_35');
    expect(quote.items[1].compareAtPrice).toBe(32000);
    expect(quote.total).toBe(3 * 15000 + 3 * 20800);
  });

  it('4. Líneas mayoristas quedan excluidas de 2x1, 3x2, combos y escalonado', () => {
    const promo2x1 = {
      id: 'p_2x1',
      name: '2x1 Calzado',
      kind: 'BUY_X_PAY_Y',
      buyQuantity: 2,
      payQuantity: 1,
      active: true,
      targets: [{ targetType: 'ALL' }],
    };
    const promoBundle = {
      id: 'p_bundle',
      name: 'Combo',
      kind: 'BUNDLE_PRICE',
      bundleSkus: ['MUJ01', 'MUJ05'],
      value: 30000,
      active: true,
    };
    const promoTiered = {
      id: 'p_tiered',
      name: 'Escalonado',
      kind: 'TIERED',
      active: true,
      tiers: [{ minQuantity: 3, discountPercent: 20 }],
      targets: [{ targetType: 'ALL' }],
    };

    const cartAllWholesale = {
      items: [
        { product: sandalia, quantity: 3 },
        { product: zapatilla, quantity: 3 },
      ],
    };

    const quote = quoteCart(cartAllWholesale, {
      promotions: [promo2x1, promoBundle, promoTiered],
      now,
      baseShippingCost: 0,
    });
    expect(quote.cartDiscountsTotal).toBe(0);
    expect(quote.appliedPromotions).toHaveLength(0);
    expect(quote.total).toBe(3 * 15000 + 3 * 25000);

    // En carrito mixto (4 mayoristas + 2 sin mayorista), el 2x1 aplica SOLO a los 2 pares no mayoristas
    const cartMixed = {
      items: [
        { product: sandalia, quantity: 4 }, // WHOLESALE 15000 (excluido de 2x1)
        { product: mediaSinMayorista, quantity: 2 }, // LIST 21500 (2 pares -> 1 bonificado)
      ],
    };
    const quoteMixed = quoteCart(cartMixed, {
      promotions: [promo2x1],
      now,
      baseShippingCost: 0,
    });
    expect(quoteMixed.cartDiscountsTotal).toBe(21500);
    expect(quoteMixed.total).toBe(4 * 15000 + 21500);
  });

  it('5. Cupones: rechazado cuando stackWithCoupons=false; aplicado solo a no mayoristas cuando true', () => {
    const coupon = {
      id: 'c_10',
      code: 'BIENVENIDA10',
      kind: 'PERCENT',
      value: 10,
      stackableWithPromotions: true,
      active: true,
    };

    const cartMixed = {
      items: [
        { product: sandalia, quantity: 4 }, // 4 * 15000 = 60000 (WHOLESALE)
        { product: mediaSinMayorista, quantity: 2 }, // 2 * 21500 = 43000 (LIST)
      ],
    };

    // Flag default false -> cupón rechazado con motivo claro
    const qBlocked = quoteCart(cartMixed, {
      coupons: [coupon],
      couponCode: 'BIENVENIDA10',
      now,
      baseShippingCost: 0,
    });
    expect(qBlocked.coupon).toBeNull();
    expect(qBlocked.couponDiscount).toBe(0);
    expect(qBlocked.couponError).toBe('Los cupones no se acumulan con precios mayoristas');

    // Flag true -> cupón 10% aplica SOLO sobre los $43.000 no mayoristas = $4.300
    const qAllowed = quoteCart(cartMixed, {
      coupons: [coupon],
      couponCode: 'BIENVENIDA10',
      wholesale: { minPairs: 6, stackWithCoupons: true },
      now,
      baseShippingCost: 0,
    });
    expect(qAllowed.couponError).toBeNull();
    expect(qAllowed.couponDiscount).toBe(4300);
    expect(qAllowed.total).toBe(60000 + 43000 - 4300);
  });

  it('6. Descuento por transferencia respeta wholesale.stackWithPaymentDiscount', () => {
    const cartMixed = {
      items: [
        { product: sandalia, quantity: 4 }, // 60000 WHOLESALE
        { product: mediaSinMayorista, quantity: 2 }, // 43000 LIST
      ],
    };

    // Flag default false -> transferencia 10% solo sobre los $43.000 no mayoristas = $4.300
    const qNoStack = quoteCart(cartMixed, {
      paymentMethod: 'TRANSFER',
      transferDiscountPercent: 10,
      now,
      baseShippingCost: 0,
    });
    expect(qNoStack.paymentMethodDiscount).toBe(4300);
    expect(qNoStack.total).toBe(60000 + 43000 - 4300);

    // Carrito 100% mayorista con flag false -> $0 de transferencia
    const qAllWholesale = quoteCart(
      { items: [{ product: sandalia, quantity: 6 }] },
      { paymentMethod: 'TRANSFER', transferDiscountPercent: 10, now, baseShippingCost: 0 }
    );
    expect(qAllWholesale.paymentMethodDiscount).toBe(0);
    expect(qAllWholesale.total).toBe(90000);

    // Flag true -> transferencia 10% sobre todo ($103.000 -> $10.300)
    const qStack = quoteCart(cartMixed, {
      paymentMethod: 'TRANSFER',
      transferDiscountPercent: 10,
      wholesale: { minPairs: 6, stackWithPaymentDiscount: true },
      now,
      baseShippingCost: 0,
    });
    expect(qStack.paymentMethodDiscount).toBe(10300);
    expect(qStack.total).toBe(103000 - 10300);
  });

  it('7. Paridad e integridad (order-integrity): servidor recalcula mayorista e iguala cotización cliente', async () => {
    prismaState.products = [
      { ...sandalia, stock: 30, variants: [sandaliaNegra36] },
      { ...zapatilla, stock: 30, variants: [zapatillaBlanca38] },
    ];
    prismaState.variants = [
      { ...sandaliaNegra36, stock: 20 },
      { ...zapatillaBlanca38, stock: 20 },
    ];

    const settings = {
      shippingCost: 4500,
      freeShippingThreshold: 500000,
      freePickupEnabled: true,
      transferDiscountPercent: 10,
      transferDiscountEnabled: true,
      priceHistoryDays: 30,
      wholesale: {
        minPairs: 6,
        stackWithPromos: false,
        stackWithCoupons: false,
        stackWithPaymentDiscount: false,
        confirmed: false,
      },
    };

    const clientQuote = quoteCart(
      {
        items: [
          { product: sandalia, variant: sandaliaNegra36, quantity: 3 },
          { product: zapatilla, variant: zapatillaBlanca38, quantity: 3 },
        ],
      },
      {
        paymentMethod: 'TRANSFER',
        shippingContext: { deliveryMethod: 'DELIVERY' },
        freeShippingThreshold: settings.freeShippingThreshold,
        baseShippingCost: settings.shippingCost,
        transferDiscountPercent: settings.transferDiscountPercent,
        wholesale: settings.wholesale,
        now,
      }
    );

    const mockPrisma = createOrderTxPrismaMock();
    const serverResult = await orderService.createOrder(
      {
        customerName: 'Cliente Mayorista',
        customerPhone: '3704968908',
        customerEmail: 'mayorista@ejemplo.com',
        customerAddress: 'Av. 25 de Mayo 100',
        customerCity: 'Formosa',
        customerProvince: 'Formosa',
        customerPostalCode: '3600',
        deliveryMethod: 'DELIVERY',
        paymentMethod: 'TRANSFER',
        // Precios falsos manipulados que el servidor debe ignorar:
        items: [
          { productId: sandalia.id, variantId: sandaliaNegra36.id, quantity: 3, unitPrice: 1 },
          { productId: zapatilla.id, variantId: zapatillaBlanca38.id, quantity: 3, unitPrice: 1 },
        ],
      },
      null,
      { prismaClient: mockPrisma, settings }
    );

    expect(Number(serverResult.order.total)).toBe(clientQuote.total);
    expect(serverResult.quote.wholesale.applied).toBe(true);
    expect(serverResult.quote.items[0].pricingSource).toBe('WHOLESALE');
    expect(serverResult.quote.items[0].unitPrice).toBe(14800);
    expect(serverResult.quote.items[1].unitPrice).toBe(25000);
    expect(Number(serverResult.order.paymentMethodDiscount)).toBe(0);

    // Derivación de "Mayorista" desde OrderItem persistido sin cambiar schema Prisma
    expect(isOrderWholesale(serverResult.order)).toBe(true);
    expect(isOrderItemWholesale(serverResult.order.items[0])).toBe(true);
    expect(isOrderItemWholesale(serverResult.order.items[1])).toBe(true);

    // WhatsApp backend contiene la leyenda y precios unitarios mayoristas
    const decodedWa = decodeURIComponent(serverResult.whatsappLink);
    expect(decodedWa).toContain('Compra mayorista (6 pares)');
    expect(decodedWa).toContain('Mayorista $14.800 c/u');
    expect(decodedWa).toContain('Mayorista $25.000 c/u');

    // Paridad con demoAdapter
    resetDemoState();
    const demoProd = demoSeedData.products.find((p) => p.id === 'prod_0001_muj01');
    const demoVar = demoProd.variants.find((v) => v.stock >= 4);
    const demoProd2 = demoSeedData.products.find((p) => p.id === 'prod_0004_muj04');
    const demoVar2 = demoProd2.variants.find((v) => v.stock >= 2);

    const demoQuoteRes = await demoAxiosAdapter({
      method: 'post',
      url: '/cart/quote',
      data: {
        items: [
          { productId: demoProd.id, variantId: demoVar.id, quantity: 4 },
          { productId: demoProd2.id, variantId: demoVar2.id, quantity: 2 },
        ],
        paymentMethod: 'TRANSFER',
        shippingContext: { deliveryMethod: 'PICKUP' },
      },
    });
    expect(demoQuoteRes.data.wholesale.applied).toBe(true);
    expect(demoQuoteRes.data.wholesale.totalPairs).toBe(6);

    const demoOrderRes = await demoAxiosAdapter({
      method: 'post',
      url: '/orders',
      data: {
        customerName: 'Demo Mayorista',
        customerPhone: '3704968908',
        deliveryMethod: 'PICKUP',
        paymentMethod: 'TRANSFER',
        items: [
          { productId: demoProd.id, variantId: demoVar.id, quantity: 4 },
          { productId: demoProd2.id, variantId: demoVar2.id, quantity: 2 },
        ],
      },
    });
    expect(demoOrderRes.data.total).toBe(demoQuoteRes.data.total);
    expect(decodeURIComponent(demoOrderRes.data.whatsappLink)).toContain('Compra mayorista (6 pares)');
  });

  it('8. Redondeo ARS estricto y totales no negativos', () => {
    const decimalProduct = {
      id: 'prod_dec',
      name: 'Calzado Decimal',
      price: 19999.4,
      wholesalePrice: 14999.6,
    };

    const quote = quoteCart(
      { items: [{ product: decimalProduct, quantity: 6 }] },
      { now, baseShippingCost: 0 }
    );
    expect(quote.items[0].listUnitPrice).toBe(roundARS(19999.4)); // 19999
    expect(quote.items[0].unitPrice).toBe(15000); // roundARS(14999.6)
    expect(Number.isInteger(quote.total)).toBe(true);
    expect(quote.total).toBe(90000);
    expect(quote.total).toBeGreaterThanOrEqual(0);
  });
});
