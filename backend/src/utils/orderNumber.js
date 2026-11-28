/**
 * Formatea un número corto secuencial de pedido (ej. "0005") a partir de datos existentes
 * con paridad exacta respecto del frontend y demoAdapter.
 */
export function formatOrderNumber(order, fallbackSequence = null) {
  if (order && order.orderNumber != null) {
    const num = Number(order.orderNumber);
    if (Number.isInteger(num) && num > 0) {
      return String(num).padStart(4, '0');
    }
  }

  const rawId = typeof order === 'string' ? order : order?.id || order?._id || '';
  const idStr = String(rawId || '').trim();

  const demoMatch = idStr.match(/demo_ord_(\d+)/i);
  if (demoMatch) {
    const seq = Number.parseInt(demoMatch[1], 10);
    if (Number.isInteger(seq) && seq > 0) {
      return String(seq).padStart(4, '0');
    }
  }

  if (fallbackSequence != null) {
    const seq = Number(fallbackSequence);
    if (Number.isInteger(seq) && seq > 0) {
      return String(seq).padStart(4, '0');
    }
  }

  if (!idStr) return '0001';

  let sum = 0;
  for (let i = 0; i < idStr.length; i += 1) {
    sum = (sum * 31 + idStr.charCodeAt(i)) % 9999;
  }
  return String((sum % 9999) + 1).padStart(4, '0');
}

export function formatOrderShort(order, fallbackSequence = null) {
  return `N° ${formatOrderNumber(order, fallbackSequence)}`;
}

export function formatOrderLabel(order, fallbackSequence = null) {
  return `Pedido N° ${formatOrderNumber(order, fallbackSequence)}`;
}
