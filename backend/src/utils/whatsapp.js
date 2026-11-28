import { env } from '../config/env.js';
import { formatOrderNumber } from './orderNumber.js';

export const resolveWhatsAppDigits = (rawPhone) => {
  const value = String(rawPhone || '').trim();
  if (!value || value.includes('[') || value.includes(']')) {
    return null;
  }
  const digits = value.replace(/\D/g, '');
  return digits.length >= 8 ? digits : null;
};

const isWhatsAppItemWholesale = (item, quoteItems = []) => {
  if (!item) return false;
  if (item.pricingSource === 'WHOLESALE') return true;
  const matchedQuoted = quoteItems.find(
    (qi) =>
      String(qi.productId) === String(item.productId || item.product?.id) &&
      (item.variantId ? String(qi.variantId) === String(item.variantId) : !qi.variantId)
  );
  if (matchedQuoted?.pricingSource === 'WHOLESALE') return true;
  if (item.originalUnitPrice != null) {
    const orig = Math.round(Number(item.originalUnitPrice));
    const unit = Math.round(Number(item.unitPrice ?? item.price ?? 0));
    const disc = Math.round(Number(item.discountAmount || 0));
    return orig > unit + disc;
  }
  return false;
};

export const generateWhatsAppLink = (order, items, quote = null) => {
  const isPickup = order.deliveryMethod === 'PICKUP';
  const orderNumberFormatted = formatOrderNumber(order);
  const quoteItems = Array.isArray(quote?.items) ? quote.items : [];
  const totalPairs = (items || []).reduce(
    (sum, it) => sum + Math.max(1, Number(it.quantity || 1)),
    0
  );
  const isWholesaleOrder = Boolean(
    quote?.wholesale?.applied ||
      order?.wholesale?.applied ||
      (items || []).some((it) => isWhatsAppItemWholesale(it, quoteItems))
  );

  let message = `Hola Paola Calzados, quiero hacer este pedido:\n\n`;
  message += `*Pedido N° ${orderNumberFormatted}*\n`;
  if (isWholesaleOrder) {
    message += `Compra mayorista (${totalPairs} ${totalPairs === 1 ? 'par' : 'pares'})\n`;
  }
  message += `*Datos de contacto:*\n`;
  message += `• Nombre: ${order.customerName}\n`;
  message += `• Teléfono: ${order.customerPhone}\n`;
  if (order.customerEmail) {
    message += `• Email: ${order.customerEmail}\n`;
  }

  message += `\n*Modalidad de entrega:* ${
    isPickup ? 'Retiro en local (Formosa)' : 'Envío a domicilio'
  }\n`;

  if (!isPickup) {
    if (order.customerProvince) {
      message += `• Provincia: ${order.customerProvince}\n`;
    }
    if (order.customerCity) {
      message += `• Ciudad: ${order.customerCity}\n`;
    }
    if (order.customerPostalCode) {
      message += `• CP: ${order.customerPostalCode}\n`;
    }
    if (order.customerProvince && order.customerAddress) {
      const streetOnly = order.customerAddress.split(',')[0]?.trim();
      if (streetOnly) {
        message += `• Dirección: ${streetOnly}\n`;
      }
    } else if (order.customerAddress) {
      message += `• Dirección: ${order.customerAddress}\n`;
    }
  }

  message += `\n*Productos seleccionados:*\n`;
  const groupedModels = new Map();
  (items || []).forEach((item) => {
    const key = item.productId || item.product?.id || item.product?.name || 'item';
    if (!groupedModels.has(key)) {
      groupedModels.set(key, {
        name: item.product?.name || item.name || 'Calzado',
        baseSku: item.product?.sku || null,
        entries: [],
      });
    }
    groupedModels.get(key).entries.push(item);
  });

  for (const group of groupedModels.values()) {
    const skuLabel = group.baseSku ? ` (Cód: ${group.baseSku})` : '';
    message += `• *${group.name}*${skuLabel}\n`;
    for (const item of group.entries) {
      const qty = Number(item.quantity || 1);
      const pairWord = qty === 1 ? 'par' : 'pares';
      const fallbackDesc =
        item.variant?.color || item.variant?.size
          ? [
              item.variant?.color ? `Color: ${item.variant.color}` : null,
              item.variant?.size ? `Talle: ${item.variant.size}` : null,
            ]
              .filter(Boolean)
              .join(' · ')
          : '';
      const variantDesc = item.variantDescription || fallbackDesc;
      const unitPriceFormatted = Number(item.unitPrice || item.price || 0).toLocaleString('es-AR');
      const subtotalFormatted = Number(
        item.subtotal != null ? item.subtotal : Number(item.unitPrice || item.price || 0) * qty
      ).toLocaleString('es-AR');
      const detail = variantDesc ? ` · ${variantDesc}` : '';
      const wholesalePrefix = isWhatsAppItemWholesale(item, quoteItems) ? 'Mayorista ' : '';
      message += `  - ${qty} ${pairWord}${detail} — ${wholesalePrefix}$${unitPriceFormatted} c/u ($${subtotalFormatted})\n`;
    }
  }

  const subtotalVal = Number(order.subtotal || order.total || 0);
  message += `\n*Subtotal de productos:* $${subtotalVal.toLocaleString('es-AR')}\n`;

  const itemDiscounts = (items || []).reduce(
    (sum, it) => sum + Number(it.discountAmount || 0) * Number(it.quantity || 1),
    0
  );
  if (itemDiscounts > 0) {
    message += `• Descuentos en productos: -$${itemDiscounts.toLocaleString('es-AR')}\n`;
  }

  if (order.cartDiscountsTotal > 0) {
    message += `• Promociones aplicadas: -$${Number(order.cartDiscountsTotal).toLocaleString('es-AR')}\n`;
  }

  if (order.couponCode && order.couponDiscount > 0) {
    message += `• Cupón ${order.couponCode}: -$${Number(order.couponDiscount).toLocaleString('es-AR')}\n`;
  }

  if (order.paymentMethodDiscount > 0) {
    message += `• Bonificación Transferencia: -$${Number(order.paymentMethodDiscount).toLocaleString('es-AR')}\n`;
  }

  if (isPickup) {
    message += `• Retiro en local: Sin costo\n`;
  } else if (order.shippingTotal === 0 || order.shippingDiscount > 0) {
    message += `• Envío a domicilio: ¡Gratis!\n`;
  } else if (order.shippingTotal > 0) {
    message += `• Envío a domicilio: $${Number(order.shippingTotal).toLocaleString('es-AR')}\n`;
  }

  message += `\n*Total final a abonar:* $${Number(order.total || 0).toLocaleString('es-AR')}\n`;

  const totalAhorro = Number(order.totalSavings || 0) || (itemDiscounts + Number(order.couponDiscount || 0) + Number(order.paymentMethodDiscount || 0) + Number(order.shippingDiscount || 0));
  if (totalAhorro > 0) {
    message += `*¡Ahorro total:* $${totalAhorro.toLocaleString('es-AR')}!*\n`;
  }

  if (order.comments) {
    message += `\n*Notas adicionales:* ${order.comments}\n`;
  }

  message += `\nQuedo a la espera para confirmar stock, pago y entrega.`;

  const phone = resolveWhatsAppDigits(env.WHATSAPP_PHONE);
  if (!phone) {
    return null;
  }
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${phone}?text=${encodedMessage}`;
};
