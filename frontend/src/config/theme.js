/**
 * CONFIGURACIÓN CENTRAL DE MARCA Y TEMA — PAOLA CALZADOS
 * Tienda de calzado por mayor y por menor en Córdoba, Argentina.
 *
 * IMPORTANTE: Los datos aún no confirmados con la clienta permanecen
 * expresamente marcados entre corchetes [PLACEHOLDER].
 */

const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';

const DEMO_WHATSAPP_TEST = String(
  import.meta.env.VITE_DEMO_WHATSAPP || '5493510000000'
).replace(/\D/g, '');

const SHIPPING_NOTICE =
  'Envíos en [ZONA DE ENVÍO] — [COSTOS Y PLAZOS DE ENVÍO]. También podés retirar en [DIRECCIÓN DEL LOCAL] en [HORARIOS].';

const RETURNS_POLICY_NOTICE =
  'Cambios y devoluciones: [PLAZO DE CAMBIOS] · [CONDICIONES DE CAMBIO POR TALLE O FALLA].';

const WHOLESALE_NOTICE =
  'Venta por mayor y por menor. Compra mayorista: [MÍNIMO DE COMPRA MAYORISTA].';

const REGRET_BUTTON_NOTICE =
  '[TEXTO Y CANAL DE GESTIÓN DEL BOTÓN DE ARREPENTIMIENTO — VERIFICAR NORMATIVA VIGENTE (LEY 24.240 / RES. 424/2020 SCI)]';

const resolveWhatsAppDigits = (raw) => {
  const val = String(raw || '').trim();
  if (!val || val.includes('[') || val.includes(']')) return null;
  const digits = val.replace(/\D/g, '');
  return digits.length >= 8 ? digits : null;
};

/**
 * Construye un enlace seguro a WhatsApp.
 * Si no hay número real configurado:
 * - En modo demo usa el número ficticio de prueba (TEST).
 * - En producción devuelve null para evitar enlaces rotos.
 */
export const buildWhatsAppUrl = (message = '') => {
  const configured = resolveWhatsAppDigits(import.meta.env.VITE_DEMO_WHATSAPP);
  const digits = configured || (isDemoMode ? DEMO_WHATSAPP_TEST : null);
  if (!digits) return null;
  const textParam = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${textParam}`;
};

const FAQ_ITEMS = [
  {
    question: '¿Venden por mayor y por menor?',
    answer:
      'Sí, en Paola Calzados vendemos por mayor y por menor. Consultanos por precios mayoristas y condiciones vigentes directo por WhatsApp.',
  },
  {
    question: '¿Cómo coordinan los envíos y retiros?',
    answer:
      'Coordinamos pago y envío por WhatsApp una vez que enviás tu pedido, indicándote las opciones disponibles para tu localidad.',
  },
  {
    question: '¿Cómo consulto disponibilidad de talles o modelos?',
    answer:
      'Escribinos directo por WhatsApp o por Instagram (@paola_calzadoss) con el nombre o código del calzado y te confirmamos los talles y colores disponibles en stock.',
  },
  {
    question: '¿Cómo gestiono un cambio?',
    answer:
      'Los cambios se gestionan dentro de [PLAZO DE CAMBIOS] cumpliendo con [CONDICIONES DE CAMBIO POR TALLE O FALLA]. Para iniciar una gestión escribinos por WhatsApp o a [EMAIL].',
  },
];

export const themeConfig = {
  brand: {
    name: 'Paola Calzados',
    shortName: 'Paola',
    subtitle: 'Calzados',
    fullName: 'PAOLA CALZADOS',
    tagline: 'Calzado por mayor y por menor · Córdoba, Argentina',
    logo: '/brand/logo-horizontal.svg',
    logoVertical: '/brand/logo-vertical.svg',
    ogImage: '/images/brand/og-image.png',
    favicon: '/favicon.svg',
    description:
      'Tienda de calzado por mayor y por menor en Córdoba, Argentina. Modelos para mujer, hombre, niños y niñas: zapatillas, sandalias y urbanos con atención directa por WhatsApp.',
    currencySymbol: '$',
    currencyCode: 'ARS',
    unitName: 'par',
    unitNamePlural: 'pares',
  },

  ui: {
    productImageAspect: '4/5',
    newBadgeDays: 30,
  },

  storeDefaults: {
    shippingCost: {
      value: 4500,
      confirmed: false,
      label: 'Costo base de envío ($4.500)',
      note: 'Valor de ejemplo — confirmar con Paola',
    },
    freeShippingThreshold: {
      value: 45000,
      confirmed: false,
      label: 'Umbral de envío gratis ($45.000)',
      note: 'Valor de ejemplo — confirmar con Paola',
    },
    transferDiscountPercent: {
      value: 10,
      confirmed: false,
      label: 'Descuento por transferencia (10%)',
      note: 'Valor de ejemplo — confirmar con Paola',
    },
  },

  /**
   * Textos operativos pendientes de confirmar con Paola.
   * Mientras conserven [PLACEHOLDER], la UI pública muestra el `fallback` neutro
   * y `/admin/configuracion` los enumera en "Datos pendientes de completar".
   */
  pendingCopy: {
    wholesaleConditions: {
      label: 'Condiciones de compra mayorista (mínimos / packs)',
      value: '[MÍNIMO DE COMPRA MAYORISTA]',
      fallback: 'Consultanos por precios mayoristas.',
    },
    paymentMethods: {
      label: 'Medios de pago confirmados',
      value: '[MEDIOS DE PAGO CONFIRMADOS]',
      fallback: 'Coordinamos pago y envío por WhatsApp.',
    },
    shippingZonesAndTimes: {
      label: 'Costos y plazos de envío',
      value: '[COSTOS Y PLAZOS DE ENVÍO]',
      fallback: 'Coordinamos pago y envío por WhatsApp.',
    },
    pickupAddressAndHours: {
      label: 'Dirección del local y horarios de retiro',
      value: '[DIRECCIÓN DEL LOCAL] · [HORARIOS]',
      fallback: 'Retiro a coordinar por WhatsApp.',
    },
    exchangePolicy: {
      label: 'Plazo y condiciones de cambios',
      value: '[PLAZO DE CAMBIOS] · [CONDICIONES DE CAMBIO POR TALLE O FALLA]',
      fallback: 'Consultanos por cambios vía WhatsApp.',
    },
  },

  navigation: [
    { label: 'Mujer', href: '/catalogo?category=mujer', slug: 'mujer' },
    { label: 'Hombre', href: '/catalogo?category=hombre', slug: 'hombre' },
    { label: 'Niñas', href: '/catalogo?category=ninas', slug: 'ninas' },
    { label: 'Niños', href: '/catalogo?category=ninos', slug: 'ninos' },
    { label: 'Ofertas', href: '/ofertas', slug: 'ofertas' },
  ],

  catalogMenuSubcategories: [
    { label: 'Sandalias', slug: 'sandalias' },
    { label: 'Zapatillas', slug: 'zapatillas' },
    { label: 'Botas y borcegos', slug: 'botas-y-borcegos' },
    { label: 'Zapatos y mocasines', slug: 'zapatos-y-mocasines' },
    { label: 'Ojotas', slug: 'ojotas' },
  ],

  benefits: [
    {
      id: 'wholesale',
      title: 'Por mayor y por menor',
      description: 'Consultanos por precios mayoristas.',
    },
    {
      id: 'shipping',
      title: 'Envíos y retiro',
      description: 'Coordinamos pago y envío por WhatsApp.',
    },
    {
      id: 'whatsapp',
      title: 'Atención por WhatsApp',
      description: 'Consultá talles, colores y disponibilidad de forma directa.',
    },
  ],

  featuredCategories: [
    {
      id: 'mujer',
      slug: 'mujer',
      title: 'Mujer',
      subtitle: 'Botas, borcegos, chatitas y urbanos',
      description:
        'Calzado femenino de temporada para todos los días y ocasiones especiales.',
      iconType: 'mujer',
    },
    {
      id: 'hombre',
      slug: 'hombre',
      title: 'Hombre',
      subtitle: 'Urbanos, borcegos y náuticos',
      description:
        'Modelos versátiles y cómodos para uso diario o formal.',
      iconType: 'hombre',
    },
    {
      id: 'ninos',
      slug: 'ninos',
      title: 'Niños',
      subtitle: 'Deportivas, urbanas y escolares',
      description:
        'Calzado resistente y liviano pensado para acompañar cada actividad.',
      iconType: 'ninos',
    },
    {
      id: 'ninas',
      slug: 'ninas',
      title: 'Niñas',
      subtitle: 'Guillerminas, deportivas y sandalias',
      description:
        'Diseños cómodos y coloridos con abrojo, cordones o hebilla.',
      iconType: 'ninas',
    },
    {
      id: 'sandalias',
      slug: 'sandalias',
      href: '/catalogo?subcategory=sandalias',
      title: 'Sandalias',
      subtitle: 'Plataformas, fajas bajas y ojotas',
      description:
        'Opciones frescas y livianas de verano con distintas alturas de base.',
      iconType: 'sandalias',
    },
    {
      id: 'zapatillas',
      slug: 'zapatillas',
      href: '/catalogo?subcategory=zapatillas',
      title: 'Zapatillas',
      subtitle: 'Urbanas, plataformas y deportivas',
      description:
        'Líneas urbanas y deportivas para renovar stock por mayor o elegir tu par.',
      iconType: 'zapatillas',
    },
  ],

  sizeGuide: {
    placeholderNotice: '[MEDIDAS A CONFIRMAR CON PAOLA]',
    note: 'Las medidas pueden variar levemente según la horma y material de cada modelo. Ante la duda entre dos talles, conviene elegir el más grande o consultarnos por WhatsApp.',
    steps: [
      {
        title: '1. Apoyá el pie sobre una hoja',
        description:
          'Colocá una hoja blanca en el piso pegada a una pared. Parate descalzo/a (o con el tipo de media que usás habitualmente) apoyando el talón suavemente contra la pared.',
      },
      {
        title: '2. Marcá el dedo más largo',
        description:
          'Con un lápiz vertical, hacé una marca justo delante de la punta del dedo más largo de cada pie. Si un pie mide un poco más que el otro, tomá la medida del más largo.',
      },
      {
        title: '3. Medí en centímetros y consultanos',
        description:
          'Medí con una regla desde el borde de la hoja hasta la marca. Escribinos esa medida por WhatsApp para confirmarte cómo calza el modelo que elegiste.',
      },
    ],
    tables: [
      {
        id: 'adultos',
        title: 'Referencia Mujer y Hombre (ejemplo para completar)',
        rows: [
          { talle: '35', cm: '22.5', note: 'Horma estándar' },
          { talle: '36', cm: '23.0', note: 'Horma estándar' },
          { talle: '37', cm: '23.8', note: 'Horma estándar' },
          { talle: '38', cm: '24.5', note: 'Horma estándar' },
          { talle: '39', cm: '25.2', note: 'Horma estándar' },
          { talle: '40', cm: '25.8', note: 'Horma estándar' },
          { talle: '41', cm: '26.5', note: 'Horma estándar' },
          { talle: '42', cm: '27.2', note: 'Horma estándar' },
          { talle: '43', cm: '27.8', note: 'Horma estándar' },
          { talle: '44', cm: '28.5', note: 'Horma estándar' },
          { talle: '45', cm: '29.2', note: 'Horma estándar' },
        ],
      },
      {
        id: 'infantil',
        title: 'Referencia Niños y Niñas (ejemplo para completar)',
        rows: [
          { talle: '25', cm: '15.8', note: 'Infantil' },
          { talle: '26', cm: '16.5', note: 'Infantil' },
          { talle: '27', cm: '17.2', note: 'Infantil' },
          { talle: '28', cm: '17.8', note: 'Infantil' },
          { talle: '29', cm: '18.5', note: 'Infantil' },
          { talle: '30', cm: '19.2', note: 'Infantil' },
          { talle: '31', cm: '19.8', note: 'Infantil' },
          { talle: '32', cm: '20.5', note: 'Infantil' },
          { talle: '33', cm: '21.2', note: 'Juvenil' },
          { talle: '34', cm: '21.8', note: 'Juvenil' },
        ],
      },
    ],
  },

  policies: {
    shippingNotice: SHIPPING_NOTICE,
    returnsPolicyNotice: RETURNS_POLICY_NOTICE,
    wholesaleNotice: WHOLESALE_NOTICE,
    regretButtonNotice: REGRET_BUTTON_NOTICE,
    exchangeWindow: '[PLAZO DE CAMBIOS]',
    exchangeConditions: '[CONDICIONES DE CAMBIO POR TALLE O FALLA]',
    wholesaleMinimum: '[MÍNIMO DE COMPRA MAYORISTA]',
    shippingCostsAndTimes: '[COSTOS Y PLAZOS DE ENVÍO]',
  },

  shippingNotice: SHIPPING_NOTICE,
  returnPolicyNotice: RETURNS_POLICY_NOTICE,

  faq: FAQ_ITEMS,
  faqs: FAQ_ITEMS,

  contact: {
    city: 'Córdoba, Argentina',
    address: '[DIRECCIÓN DEL LOCAL]',
    deliveryZone: '[ZONA DE ENVÍO]',
    phone: '[WHATSAPP]',
    phoneDisplay: '[WHATSAPP]',
    whatsapp: isDemoMode ? DEMO_WHATSAPP_TEST : '[WHATSAPP]',
    whatsappNumber: isDemoMode ? DEMO_WHATSAPP_TEST : '[WHATSAPP]',
    whatsappTestNumber: DEMO_WHATSAPP_TEST,
    isWhatsAppTestMode: isDemoMode && !resolveWhatsAppDigits(import.meta.env.VITE_DEMO_WHATSAPP),
    whatsappDefaultMessage:
      'Hola Paola Calzados, quería hacer una consulta sobre calzado por mayor o menor.',
    buildWhatsAppUrl,
    hours: '[HORARIOS]',
    schedule: '[HORARIOS]',
    email: '[EMAIL]',
    instagram: '@paola_calzadoss',
    instagramUrl: 'https://www.instagram.com/paola_calzadoss/',
    legalEntity: '[RAZÓN SOCIAL / CUIT]',
    legalName: '[RAZÓN SOCIAL / CUIT]',
  },

  legal: {
    copyright: `© ${new Date().getFullYear()} Paola Calzados ([RAZÓN SOCIAL / CUIT]). Todos los derechos reservados.`,
    note: WHOLESALE_NOTICE,
    shippingNotice: SHIPPING_NOTICE,
    returnsPolicyNotice: RETURNS_POLICY_NOTICE,
    regretButtonNotice: REGRET_BUTTON_NOTICE,
  },
};

export default themeConfig;
