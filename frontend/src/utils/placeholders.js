const PLACEHOLDER_RE = /\[[^\]]+\]/;
const PLACEHOLDER_GLOBAL_RE = /\[[^\]]+\]/g;

/**
 * Indica si un texto contiene al menos un placeholder entre corchetes `[...]`.
 */
export function hasUnresolvedPlaceholder(value) {
  if (value === null || value === undefined) return false;
  return PLACEHOLDER_RE.test(String(value));
}

/**
 * Devuelve `fallback` si `value` contiene algún placeholder `[...]` para evitar
 * mostrar corchetes en el sitio público.
 */
export function cleanPublicText(value, fallback = '') {
  if (value === null || value === undefined) return fallback;
  const str = String(value).trim();
  if (!str || hasUnresolvedPlaceholder(str)) return fallback;
  return str;
}

/**
 * Extrae todos los tokens `[PLACEHOLDER]` sin duplicados presentes en un texto.
 */
export function extractPlaceholderTokens(value) {
  if (!value) return [];
  const matches = String(value).match(PLACEHOLDER_GLOBAL_RE);
  return matches ? Array.from(new Set(matches)) : [];
}

/**
 * Arma el listado deduplicado de placeholders pendientes para el panel Admin.
 */
export function getPendingPlaceholdersReport(themeConfig = {}, settings = null) {
  const seenTokens = new Map();

  const register = (rawText, label, source) => {
    const tokens = extractPlaceholderTokens(rawText);
    for (const token of tokens) {
      if (!seenTokens.has(token)) {
        seenTokens.set(token, {
          token,
          label,
          source,
          currentValue: String(rawText || ''),
        });
      }
    }
  };

  register(themeConfig?.contact?.phone, 'Número oficial de WhatsApp', 'frontend/src/config/theme.js (.env WHATSAPP)');
  register(themeConfig?.contact?.deliveryZone, 'Zona y cobertura de envíos', 'frontend/src/config/theme.js');
  register(themeConfig?.policies?.shippingCostsAndTimes, 'Costos y plazos de envío', 'frontend/src/config/theme.js');
  register(themeConfig?.contact?.address, 'Dirección del local o punto de retiro', 'frontend/src/config/theme.js');
  register(themeConfig?.contact?.hours, 'Horarios de atención', 'frontend/src/config/theme.js');
  register(themeConfig?.contact?.email, 'Correo electrónico oficial', 'frontend/src/config/theme.js');
  register(themeConfig?.contact?.legalEntity, 'Razón social y CUIT', 'frontend/src/config/theme.js');
  register(themeConfig?.policies?.wholesaleMinimum, 'Condición o mínimo de compra mayorista', 'frontend/src/config/theme.js');
  register(themeConfig?.policies?.exchangeWindow, 'Plazo para cambios', 'frontend/src/config/theme.js');
  register(themeConfig?.policies?.exchangeConditions, 'Condiciones de cambio por talle o falla', 'frontend/src/config/theme.js');
  register(themeConfig?.sizeGuide?.placeholderNotice, 'Medidas oficiales en cm para /guia-de-talles', 'frontend/src/config/theme.js');
  register(themeConfig?.legal?.regretButtonNotice, 'Texto y canal del Botón de arrepentimiento', 'frontend/src/config/theme.js');

  if (themeConfig?.pendingCopy && typeof themeConfig.pendingCopy === 'object') {
    for (const entry of Object.values(themeConfig.pendingCopy)) {
      if (entry && entry.value) {
        register(entry.value, entry.label || 'Texto pendiente', 'frontend/src/config/theme.js (pendingCopy)');
      }
    }
  }

  if (settings && typeof settings === 'object') {
    register(settings.shippingNoticeText, 'Aviso de envíos (Configuración Tienda)', 'Admin › Configuración');
    register(settings.generalTermsText, 'Condiciones generales (Configuración Tienda)', 'Admin › Configuración');
    register(settings.bankTransferInstructions, 'Instrucciones de transferencia', 'Admin › Configuración');
  }

  return Array.from(seenTokens.values());
}
