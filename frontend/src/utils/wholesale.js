import { resolveWholesaleUnitPrice, roundARS } from '../pricing-engine/index.js';

/**
 * Determina si un ítem de pedido corresponde a precio mayorista.
 * Funciona tanto con `pricingSource === 'WHOLESALE'` como derivando de los campos
 * persistidos en Prisma OrderItem (`originalUnitPrice`, `unitPrice`, `discountAmount`).
 */
export function isOrderItemWholesale(item) {
  if (!item) return false;
  if (item.pricingSource === 'WHOLESALE') return true;
  if (item.originalUnitPrice != null) {
    const orig = Math.round(Number(item.originalUnitPrice));
    const unit = Math.round(Number(item.unitPrice ?? item.price ?? 0));
    const disc = Math.round(Number(item.discountAmount || 0));
    return orig > unit + disc;
  }
  return false;
}

/**
 * Determina si un pedido incluye al menos una línea vendida a precio mayorista.
 */
export function isOrderWholesale(order) {
  if (!order) return false;
  if (order.wholesale?.applied === true) return true;
  return Array.isArray(order.items) && order.items.some(isOrderItemWholesale);
}

/**
 * Suma la cantidad total de pares de un pedido.
 */
export function getOrderTotalPairs(order) {
  if (!order || !Array.isArray(order.items)) return 0;
  return order.items.reduce(
    (sum, it) => sum + Math.max(1, Number(it.quantity || 1)),
    0
  );
}

/**
 * Indica si el carrito actual contiene al menos un ítem con precio mayorista válido
 * (menor al precio de lista).
 */
export function cartHasWholesaleEligibleItem(items = [], quote = null) {
  if (Array.isArray(quote?.items) && quote.items.length > 0) {
    const anyFromQuote = quote.items.some((qi) => {
      const listP = roundARS(qi.listUnitPrice ?? qi.originalUnitPrice ?? qi.product?.price ?? 0);
      const wPrice = resolveWholesaleUnitPrice(qi.product || qi, qi.variant || null);
      return wPrice != null && wPrice > 0 && wPrice < listP;
    });
    if (anyFromQuote) return true;
  }

  return (items || []).some((item) => {
    const product = item.product || item;
    const variant = item.variant || null;
    const listP = roundARS(variant ? variant.price : product?.price);
    const wPrice = resolveWholesaleUnitPrice(product, variant);
    return wPrice != null && wPrice > 0 && wPrice < listP;
  });
}
