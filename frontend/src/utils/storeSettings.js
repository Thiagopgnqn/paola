import themeConfig from '../config/theme';

/**
 * Resuelve la configuración efectiva de tienda respetando los flags `confirmed`.
 * - En Modo Demo (`isDemo === true`), mantiene activos los valores de ejemplo para mostrar la funcionalidad.
 * - En producción (`isDemo === false`), solo habilita envío, umbral de envío gratis y descuento por
 *   transferencia cuando su flag `confirmed` correspondiente sea `true`.
 */
export function resolveEffectiveStoreSettings(
  rawSettings = null,
  { isDemo = false, storeDefaults = themeConfig.storeDefaults } = {}
) {
  const shippingCostConfirmed =
    rawSettings?.shippingCostConfirmed ?? Boolean(storeDefaults?.shippingCost?.confirmed);
  const freeShippingThresholdConfirmed =
    rawSettings?.freeShippingThresholdConfirmed ??
    Boolean(storeDefaults?.freeShippingThreshold?.confirmed);
  const transferDiscountConfirmed =
    rawSettings?.transferDiscountConfirmed ??
    Boolean(storeDefaults?.transferDiscountPercent?.confirmed);

  const isShippingCostConfirmedOrDemo = Boolean(isDemo || shippingCostConfirmed);
  const isFreeShippingConfirmedOrDemo = Boolean(isDemo || freeShippingThresholdConfirmed);
  const isTransferDiscountConfirmedOrDemo = Boolean(isDemo || transferDiscountConfirmed);

  const rawShipping = Number(
    rawSettings?.shippingCost ?? storeDefaults?.shippingCost?.value ?? 0
  );
  const effectiveShippingCost =
    isShippingCostConfirmedOrDemo && Number.isFinite(rawShipping) && rawShipping > 0
      ? rawShipping
      : null;

  const rawThreshold = Number(
    rawSettings?.freeShippingThreshold ?? storeDefaults?.freeShippingThreshold?.value ?? 0
  );
  const effectiveFreeShippingThreshold =
    isFreeShippingConfirmedOrDemo && Number.isFinite(rawThreshold) && rawThreshold > 0
      ? rawThreshold
      : 0;

  const rawTransferPercent = Number(
    rawSettings?.transferDiscountPercent ?? storeDefaults?.transferDiscountPercent?.value ?? 0
  );
  const rawTransferEnabled = rawSettings?.transferDiscountEnabled !== false;
  const effectiveTransferDiscountPercent =
    isTransferDiscountConfirmedOrDemo &&
    rawTransferEnabled &&
    Number.isFinite(rawTransferPercent) &&
    rawTransferPercent > 0
      ? rawTransferPercent
      : 0;

  return {
    shippingCostConfirmed: Boolean(shippingCostConfirmed),
    freeShippingThresholdConfirmed: Boolean(freeShippingThresholdConfirmed),
    transferDiscountConfirmed: Boolean(transferDiscountConfirmed),
    isShippingCostConfirmedOrDemo,
    isFreeShippingConfirmedOrDemo,
    isTransferDiscountConfirmedOrDemo,
    effectiveShippingCost,
    effectiveFreeShippingThreshold,
    effectiveTransferDiscountPercent,
    effectiveTransferDiscountEnabled: effectiveTransferDiscountPercent > 0,
  };
}
