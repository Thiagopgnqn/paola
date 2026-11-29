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
 * Arma el listado deduplicado de placeholders y datos a confirmar para el panel Admin.
 */
export function getPendingPlaceholdersReport(themeConfig = {}, settings = null) {
  const seenTokens = new Map();

  const register = (rawText, label, source, group = 'Datos del negocio', ownerNote = 'Lo definimos juntos') => {
    const tokens = extractPlaceholderTokens(rawText);
    for (const token of tokens) {
      if (!seenTokens.has(token)) {
        seenTokens.set(token, {
          token,
          label,
          source,
          group,
          ownerNote,
          currentValue: String(rawText || ''),
        });
      }
    }
  };

  register(themeConfig?.policies?.shippingCostsAndTimes, 'Costos y plazos de envío', 'frontend/src/config/theme.js', 'Políticas', 'Lo definimos juntos');
  register(themeConfig?.contact?.hours, 'Horarios de atención', 'frontend/src/config/theme.js', 'Datos del negocio', 'Lo definimos juntos');
  register(themeConfig?.contact?.email, 'Correo electrónico oficial', 'frontend/src/config/theme.js', 'Datos del negocio', 'Lo definimos juntos');
  register(themeConfig?.contact?.legalEntity, 'Razón social y CUIT', 'frontend/src/config/theme.js', 'Datos del negocio', 'Lo definimos juntos');
  register(themeConfig?.policies?.exchangeWindow, 'Plazo para cambios', 'frontend/src/config/theme.js', 'Políticas', 'Lo definimos juntos');
  register(themeConfig?.policies?.exchangeConditions, 'Condiciones de cambio por talle o falla', 'frontend/src/config/theme.js', 'Políticas', 'Lo definimos juntos');
  register(themeConfig?.sizeGuide?.placeholderNotice, 'Medidas oficiales en cm para la guía de talles', 'frontend/src/config/theme.js', 'Políticas', 'Lo definimos juntos');
  register(themeConfig?.legal?.regretButtonNotice, 'Texto y canal del Botón de arrepentimiento', 'frontend/src/config/theme.js', 'Políticas', 'Lo definimos juntos');

  if (themeConfig?.pendingCopy && typeof themeConfig.pendingCopy === 'object') {
    for (const entry of Object.values(themeConfig.pendingCopy)) {
      if (entry && entry.value) {
        register(entry.value, entry.label || 'Texto pendiente', 'frontend/src/config/theme.js (pendingCopy)', 'Datos del negocio', 'Lo definimos juntos');
      }
    }
  }

  if (settings && typeof settings === 'object') {
    register(settings.shippingNoticeText, 'Aviso de envíos en tienda', 'Admin › Configuración', 'Políticas', 'Lo definimos juntos');
    register(settings.generalTermsText, 'Condiciones generales', 'Admin › Configuración', 'Políticas', 'Lo definimos juntos');
    register(settings.bankTransferInstructions, 'Instrucciones de transferencia', 'Admin › Configuración', 'Políticas', 'Lo definimos juntos');
  }

  // Confirmaciones operativas cargadas desde WhatsApp de la tienda
  const storeSource = themeConfig?.store?.sourceNote || 'Confirmar con Paola';
  const isWholesaleConfirmed =
    settings && typeof settings === 'object' && settings.wholesale?.confirmed !== undefined
      ? Boolean(settings.wholesale.confirmed)
      : Boolean(themeConfig?.store?.wholesale?.confirmed);

  const confirmationItems = [
    {
      token: 'Confirmar con Paola · WhatsApp pedidos',
      label: 'Línea de WhatsApp que recibe los pedidos',
      source: storeSource,
      group: 'Datos del negocio',
      ownerNote: 'Confirmar con Paola',
      currentValue: themeConfig?.store?.whatsappLines?.[themeConfig?.store?.orderRecipientIndex ?? 0]?.label || '',
    },
    ...(isWholesaleConfirmed
      ? []
      : [
          {
            token: 'Confirmar con Paola · Mayorista',
            label: 'Condiciones mayoristas (descuento, mínimo, combinaciones)',
            source: storeSource,
            group: 'Valores de ejemplo',
            ownerNote: 'Confirmar con Paola',
            currentValue: themeConfig?.store?.wholesale?.text || '',
          },
        ]),
  ];

  for (const item of confirmationItems) {
    if (!seenTokens.has(item.token)) {
      seenTokens.set(item.token, item);
    }
  }

  const defaults = themeConfig?.storeDefaults || {};
  const exampleEntries = [
    {
      key: 'shippingCostConfirmed',
      def: defaults.shippingCost,
      token: 'Valor de ejemplo ($4.500)',
      label: 'Costo base de envío',
      ownerNote: 'Valor de ejemplo ($4.500)',
    },
    {
      key: 'freeShippingThresholdConfirmed',
      def: defaults.freeShippingThreshold,
      token: 'Valor de ejemplo ($45.000)',
      label: 'Umbral de envío gratis',
      ownerNote: 'Valor de ejemplo ($45.000)',
    },
    {
      key: 'transferDiscountConfirmed',
      def: defaults.transferDiscountPercent,
      token: 'Valor de ejemplo (10%)',
      label: 'Descuento por transferencia',
      ownerNote: 'Valor de ejemplo (10%)',
    },
  ];

  for (const item of exampleEntries) {
    const isConfirmed =
      settings && typeof settings === 'object' && settings[item.key] !== undefined
        ? Boolean(settings[item.key])
        : Boolean(item.def?.confirmed);
    if (!isConfirmed && !seenTokens.has(item.token)) {
      seenTokens.set(item.token, {
        token: item.token,
        label: item.label,
        source: 'Configuración de la tienda',
        group: 'Valores de ejemplo',
        ownerNote: item.ownerNote,
        currentValue: String(item.def?.value ?? ''),
      });
    }
  }

  return Array.from(seenTokens.values());
}
