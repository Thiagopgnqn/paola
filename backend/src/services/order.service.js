import { PrismaClient } from '@prisma/client';
import { generateWhatsAppLink } from '../utils/whatsapp.js';
import { sendMetaPurchaseEvent } from './meta.service.js';
import {
  quoteCart,
  normalizeCustomerKey,
} from '../pricing-engine/index.js';
import { getStoreSettings } from './settings.service.js';
import { isDbDown } from './dbState.js';

const prisma = new PrismaClient();

export const formatVariantDescription = (variant) => {
  if (!variant) return null;
  const parts = [];
  if (variant.color) parts.push(`Color: ${variant.color}`);
  if (variant.size) parts.push(`Talle: ${variant.size}`);
  return parts.length > 0 ? parts.join(' · ') : variant.sku ? `SKU ${variant.sku}` : null;
};

export const buildVariantStockError = (variant, product, requestedQty = 1) => {
  const sizeLabel = variant?.size || 'único';
  const colorLabel = variant?.color || 'único';
  const currentStock = Math.max(0, Number(variant?.stock || 0));
  if (currentStock <= 0 || requestedQty <= 1) {
    return `Sin stock en talle ${sizeLabel}, color ${colorLabel}`;
  }
  return `Sin stock en talle ${sizeLabel}, color ${colorLabel} (quedan ${currentStock} ${currentStock === 1 ? 'par' : 'pares'})`;
};

export const createOrder = async (data, userId, options = {}) => {
  if (isDbDown()) {
    const err = new Error('Base de datos no disponible para crear pedidos.');
    err.status = 503;
    throw err;
  }

  const db = options.prismaClient || prisma;
  const settings = options.settings || (await getStoreSettings());

  const result = await db.$transaction(async (tx) => {
    const rawItems = Array.isArray(data.items) ? data.items : [];
    if (rawItems.length === 0) {
      throw new Error('El carrito está vacío');
    }

    const productIds = rawItems.map((i) => i.productId);
    const now = new Date();
    const historyDays = settings.priceHistoryDays || 30;
    const historyThreshold = new Date(now.getTime() - historyDays * 24 * 60 * 60 * 1000);

    // Cargar entidades requeridas para el motor de precios y control de stock
    const [products, promotions, campaigns, coupons, priceHistory] = await Promise.all([
      tx.product.findMany({
        where: { id: { in: productIds } },
        include: {
          variants: true,
          category: { include: { parent: true } },
          productTags: { include: { tag: true } },
        },
      }),
      tx.promotion.findMany({
        where: { active: true },
        include: { targets: true, campaign: true },
      }),
      tx.campaign.findMany({ where: { active: true } }),
      tx.coupon.findMany({ where: { active: true } }),
      tx.priceHistory.findMany({
        where: {
          productId: { in: productIds },
          changedAt: { gte: historyThreshold },
        },
      }),
    ]);

    const customerKey = normalizeCustomerKey({
      email: data.customerEmail,
      phone: data.customerPhone,
    });

    let couponRedemptions = [];
    if (customerKey) {
      couponRedemptions = await tx.couponRedemption.findMany({
        where: { customerKey },
      });
    }

    // Preparar ítems para el motor de precios y validar existencias acumuladas dentro de la transacción
    const requestedByVariant = new Map();
    const requestedBySimpleProduct = new Map();

    const preparedItems = rawItems.map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product || !product.active) {
        const err = new Error(`Producto ${item.productId} no encontrado o inactivo`);
        err.status = 400;
        throw err;
      }

      const qty = Math.max(1, Number(item.quantity || 1));
      const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
      let variant = null;

      if (item.variantId) {
        variant = (product.variants || []).find((v) => v.id === item.variantId && v.active);
        if (!variant) {
          const inactiveVar = (product.variants || []).find((v) => v.id === item.variantId);
          const err = new Error(
            inactiveVar
              ? buildVariantStockError(inactiveVar, product, qty)
              : `Variante ${item.variantId} no encontrada o inactiva para ${product.name}`
          );
          err.status = 400;
          throw err;
        }
        const totalForVar = (requestedByVariant.get(variant.id) || 0) + qty;
        requestedByVariant.set(variant.id, totalForVar);
        if (Number(variant.stock) < totalForVar) {
          const err = new Error(buildVariantStockError(variant, product, totalForVar));
          err.status = 400;
          throw err;
        }
      } else {
        if (hasVariants) {
          const err = new Error(`Debés elegir color y talle para ${product.name}`);
          err.status = 400;
          throw err;
        }
        const totalForProd = (requestedBySimpleProduct.get(product.id) || 0) + qty;
        requestedBySimpleProduct.set(product.id, totalForProd);
        if (Number(product.stock) < totalForProd) {
          const err = new Error(`Sin stock suficiente para ${product.name}`);
          err.status = 400;
          throw err;
        }
      }

      return {
        productId: product.id,
        variantId: variant ? variant.id : null,
        variantDescription:
          (variant ? formatVariantDescription(variant) : null) || item.variantDescription || null,
        quantity: qty,
        product,
        variant,
      };
    });

    // AUTORIDAD DEL SERVIDOR: Recalcular precios, promociones y cupones
    const quote = quoteCart(
      { items: preparedItems },
      {
        couponCode: data.couponCode,
        paymentMethod: data.paymentMethod,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone,
        shippingContext: {
          deliveryMethod: data.deliveryMethod,
          postalCode: data.customerPostalCode,
          province: data.customerProvince,
        },
        promotions,
        campaigns,
        coupons,
        couponRedemptions,
        priceHistory,
        now,
        historyDays,
        freeShippingThreshold: settings.freeShippingThreshold,
        baseShippingCost: settings.shippingCost,
        transferDiscountPercent: settings.transferDiscountEnabled ? settings.transferDiscountPercent : 0,
        wholesale: settings.wholesale || {},
      }
    );

    // Si el usuario intentó ingresar un cupón y hubo error de validación, abortar
    if (data.couponCode && quote.couponError) {
      const err = new Error(`Cupón inválido: ${quote.couponError}`);
      err.status = 400;
      throw err;
    }

    // Descontar stock dentro de la transacción y armar itemsData con snapshot inmutable
    const itemsData = [];
    const productsWithVariantsToSync = new Map();
    const simpleProductsSold = new Map();

    for (const quotedItem of quote.items) {
      itemsData.push({
        productId: quotedItem.productId,
        variantId: quotedItem.variantId,
        variantDescription: quotedItem.variantDescription,
        quantity: quotedItem.quantity,
        originalUnitPrice: quotedItem.originalUnitPrice,
        discountAmount: quotedItem.discountAmount,
        unitPrice: quotedItem.unitPrice,
        subtotal: quotedItem.subtotal,
        promotionId: quotedItem.promotionId,
        campaignId: quotedItem.campaignId,
      });

      if (quotedItem.variantId) {
        if (typeof tx.productVariant.updateMany === 'function') {
          const dec = await tx.productVariant.updateMany({
            where: {
              id: quotedItem.variantId,
              active: true,
              stock: { gte: quotedItem.quantity },
            },
            data: {
              stock: { decrement: quotedItem.quantity },
            },
          });
          if (dec && Number(dec.count) === 0) {
            const err = new Error(
              buildVariantStockError(quotedItem.variant, quotedItem.product, quotedItem.quantity)
            );
            err.status = 400;
            throw err;
          }
        } else {
          await tx.productVariant.update({
            where: { id: quotedItem.variantId },
            data: {
              stock: { decrement: quotedItem.quantity },
            },
          });
        }

        productsWithVariantsToSync.set(
          quotedItem.productId,
          (productsWithVariantsToSync.get(quotedItem.productId) || 0) + quotedItem.quantity
        );
      } else {
        simpleProductsSold.set(
          quotedItem.productId,
          (simpleProductsSold.get(quotedItem.productId) || 0) + quotedItem.quantity
        );
      }
    }

    // Recalcular Product.stock como suma exacta de variantes activas + incrementar soldCount
    for (const [productId, soldQty] of productsWithVariantsToSync.entries()) {
      const activeVariants = await tx.productVariant.findMany({
        where: { productId, active: true },
        select: { stock: true },
      });
      const derivedStock = activeVariants.reduce(
        (sum, v) => sum + Math.max(0, Number(v.stock || 0)),
        0
      );
      await tx.product.update({
        where: { id: productId },
        data: {
          stock: derivedStock,
          soldCount: { increment: soldQty },
        },
      });
    }

    // Productos simples sin variantes: descontar stock directo + soldCount
    for (const [productId, soldQty] of simpleProductsSold.entries()) {
      await tx.product.update({
        where: { id: productId },
        data: {
          stock: { decrement: soldQty },
          soldCount: { increment: soldQty },
        },
      });
    }

    // Actualizar cupón si fue aplicado
    if (quote.coupon) {
      await tx.coupon.update({
        where: { id: quote.coupon.id },
        data: {
          usedCount: { increment: 1 },
        },
      });
    }

    // Crear la orden con snapshots completos
    const order = await tx.order.create({
      data: {
        userId,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        customerEmail: data.customerEmail,
        customerAddress: data.customerAddress,
        deliveryMethod: data.deliveryMethod,
        comments: data.comments,
        subtotal: quote.subtotal,
        couponCode: quote.coupon ? quote.coupon.code : null,
        couponDiscount: quote.couponDiscount,
        paymentMethodDiscount: quote.paymentMethodDiscount,
        shippingDiscount: quote.shipping.discount,
        shippingTotal: quote.shipping.finalCost,
        total: quote.total,
        utm_source: data.utm_source || null,
        utm_medium: data.utm_medium || null,
        utm_campaign: data.utm_campaign || null,
        items: {
          create: itemsData,
        },
        ...(quote.coupon && customerKey
          ? {
              redemptions: {
                create: {
                  couponId: quote.coupon.id,
                  customerKey,
                },
              },
            }
          : {}),
      },
      include: {
        items: {
          include: {
            product: true,
            variant: true,
            promotion: true,
            campaign: true,
          },
        },
        redemptions: true,
      },
    });

    const orderCount =
      typeof tx.order?.count === 'function'
        ? await tx.order.count({
            where: {
              createdAt: { lte: order.createdAt || now },
            },
          })
        : null;

    const orderWithNumber =
      orderCount && Number.isInteger(orderCount)
        ? { ...order, orderNumber: orderCount }
        : order;

    const whatsappLink = generateWhatsAppLink(
      {
        ...orderWithNumber,
        customerProvince: data.customerProvince,
        customerCity: data.customerCity,
        customerPostalCode: data.customerPostalCode,
      },
      orderWithNumber.items,
      quote
    );

    return { order: orderWithNumber, whatsappLink, quote };
  });

  sendMetaPurchaseEvent(result.order, result.order.items);
  return result;
};

export const getOrders = async (filters) => {
  const { page = 1, limit = 10, status } = filters;
  const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  const take = parseInt(limit, 10);

  const where = {};
  if (status) where.status = status;

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        items: {
          include: {
            product: true,
            variant: true,
            promotion: true,
            campaign: true,
          },
        },
      },
    }),
    prisma.order.count({ where }),
  ]);

  let enrichedOrders = orders;
  if (!status) {
    enrichedOrders = orders.map((o, idx) => ({
      ...o,
      orderNumber: Math.max(1, total - (skip + idx)),
    }));
  } else if (orders.length > 0 && typeof prisma.order?.count === 'function') {
    enrichedOrders = await Promise.all(
      orders.map(async (o) => {
        const seq = await prisma.order.count({
          where: { createdAt: { lte: o.createdAt } },
        });
        return { ...o, orderNumber: seq };
      })
    );
  }

  return {
    orders: enrichedOrders,
    total,
    page: parseInt(page, 10),
    limit: parseInt(limit, 10),
  };
};

export const getOrderById = async (id) => {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          product: true,
          variant: true,
          promotion: true,
          campaign: true,
        },
      },
      redemptions: true,
    },
  });
  if (!order) throw new Error('Order not found');
  const orderNumber =
    typeof prisma.order?.count === 'function'
      ? await prisma.order.count({
          where: { createdAt: { lte: order.createdAt } },
        })
      : null;
  return orderNumber ? { ...order, orderNumber } : order;
};

export const updateOrderStatus = async (id, status) => {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) throw new Error('Order not found');

    if (status === 'CANCELLED' && order.status !== 'CANCELLED') {
      for (const item of order.items) {
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
          });
          const activeVariants = await tx.productVariant.findMany({
            where: { productId: item.productId, active: true },
            select: { stock: true },
          });
          const derivedStock = activeVariants.reduce(
            (sum, v) => sum + Math.max(0, Number(v.stock || 0)),
            0
          );
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: derivedStock,
              soldCount: { decrement: item.quantity },
            },
          });
        } else {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: { increment: item.quantity },
              soldCount: { decrement: item.quantity },
            },
          });
        }
      }
    } else if (order.status === 'CANCELLED' && status !== 'CANCELLED') {
      for (const item of order.items) {
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { decrement: item.quantity } },
          });
          const activeVariants = await tx.productVariant.findMany({
            where: { productId: item.productId, active: true },
            select: { stock: true },
          });
          const derivedStock = activeVariants.reduce(
            (sum, v) => sum + Math.max(0, Number(v.stock || 0)),
            0
          );
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: derivedStock,
              soldCount: { increment: item.quantity },
            },
          });
        } else {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: { decrement: item.quantity },
              soldCount: { increment: item.quantity },
            },
          });
        }
      }
    }

    return tx.order.update({
      where: { id },
      data: { status },
      include: {
        items: {
          include: {
            product: true,
            variant: true,
            promotion: true,
            campaign: true,
          },
        },
      },
    });
  });
};
