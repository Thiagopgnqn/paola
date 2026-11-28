import themeConfig from '../config/theme';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Determina si un producto es "Nuevo" exclusivamente en función de su fecha de alta (`createdAt`)
 * dentro de los últimos `themeConfig.ui.newBadgeDays` días (default 30).
 */
export function isProductNew(product, maxDays = themeConfig.ui?.newBadgeDays ?? 30, now = Date.now()) {
  if (!product?.createdAt) return false;
  const createdMs = new Date(product.createdAt).getTime();
  if (!Number.isFinite(createdMs)) return false;

  const limitDays = Math.max(1, Number(maxDays) || 30);
  const diffDays = (Number(now) - createdMs) / MS_PER_DAY;
  return diffDays >= -1 && diffDays <= limitDays;
}
