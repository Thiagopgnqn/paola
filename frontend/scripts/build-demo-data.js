import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseCSV, processCatalogRows } from '../../backend/scripts/catalogParser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rootCsvPath = path.resolve(__dirname, '../../catalogo_demo.csv');
const localCsvPath = path.resolve(__dirname, '../catalogo_demo.csv');
const outputPath = path.resolve(__dirname, '../src/api/demo/demo-data.json');

const FEATURED_SKU_BASES = new Set([
  'MUJ01',
  'MUJ05',
  'MUJ08',
  'HOM01',
  'NIN01',
  'NNA01',
]);

function buildDemoData() {
  const csvPath = fs.existsSync(rootCsvPath) ? rootCsvPath : localCsvPath;
  if (!fs.existsSync(csvPath)) {
    throw new Error(`No se encontró catalogo_demo.csv en ${rootCsvPath} ni en ${localCsvPath}`);
  }

  const rawCsv = fs.readFileSync(csvPath, 'utf-8');
  const rows = parseCSV(rawCsv);
  const parsed = processCatalogRows(rows, {
    autoPrefix: 'DEMO',
    brand: 'Paola Calzados',
    defaultProductStock: 0,
  });

  const nowMs = Date.now();
  const NEW_DAY_OFFSETS = [2, 5, 9, 14, 19, 25];

  const categories = parsed.categories;
  const products = parsed.products.map((prod, index) => {
    const isFeatured = FEATURED_SKU_BASES.has(prod.sku);
    // Solo 6 productos nacen dentro de los últimos 30 días para que la etiqueta "Nuevo" sea selectiva
    const daysAgo =
      index < NEW_DAY_OFFSETS.length
        ? NEW_DAY_OFFSETS[index]
        : 45 + (index - NEW_DAY_OFFSETS.length) * 5;
    const staggeredCreatedAt = new Date(nowMs - daysAgo * 24 * 60 * 60 * 1000).toISOString();

    return {
      ...prod,
      badge: isFeatured ? 'Destacado' : null,
      featured: isFeatured,
      soldCount: isFeatured ? Math.max(8, 28 - index) : 4,
      createdAt: staggeredCreatedAt,
      updatedAt: staggeredCreatedAt,
    };
  });

  // Historial de precios inicial (45 días de antigüedad para validar compareAtPrice)
  const priceHistory = [];
  const seedTimestamp = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString();

  for (const prod of products) {
    priceHistory.push({
      id: `demo_ph_${prod.id}_base`,
      productId: prod.id,
      variantId: null,
      oldPrice: prod.price,
      newPrice: prod.price,
      changedAt: seedTimestamp,
      changedBy: 'DEMO_SEED',
      reason: 'PRECIO_INICIAL_CATALOGO',
    });

    for (const v of prod.variants || []) {
      priceHistory.push({
        id: `demo_ph_${v.id}`,
        productId: prod.id,
        variantId: v.id,
        oldPrice: v.price,
        newPrice: v.price,
        changedAt: seedTimestamp,
        changedBy: 'DEMO_SEED',
        reason: 'PRECIO_INICIAL_VARIANTE',
      });
    }
  }

  // Campañas demo iniciales
  const campaigns = [
    {
      id: 'demo_camp_nueva_temporada',
      name: 'Nueva temporada',
      slug: 'nueva-temporada',
      status: 'ACTIVE',
      startsAt: new Date(Date.now() - 86400000).toISOString(),
      endsAt: new Date(Date.now() + 14 * 86400000).toISOString(),
      priority: 20,
      active: true,
      headline: 'Nueva temporada en Paola Calzados',
      subheadline: 'Descubrí los ingresos de temporada en zapatillas, sandalias y urbanos por mayor y por menor desde Formosa.',
      description: 'Campaña activa de Nueva temporada con ingresos y promociones seleccionadas de calzado.',
      theme: 'neutro',
      announcementText: 'Nueva temporada en Paola Calzados: ingresos y ofertas por mayor y menor',
      announcementLink: '/campanas/nueva-temporada',
      conditionsText: 'Válido durante la campaña de Nueva temporada o hasta agotar stock disponible. Descuentos no acumulables con otros cupones.',
      showCountdown: true,
      landingEnabled: true,
      seoTitle: 'Nueva temporada | Paola Calzados Formosa',
      seoDescription: 'Descubrí los ingresos y promociones de Nueva temporada en calzado por mayor y por menor en Paola Calzados.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'demo_camp_cyberweek',
      name: 'Cyber Week',
      slug: 'cyber-week',
      status: 'SCHEDULED',
      startsAt: new Date(Date.now() + 15 * 86400000).toISOString(),
      endsAt: new Date(Date.now() + 22 * 86400000).toISOString(),
      priority: 15,
      active: true,
      headline: 'Cyber Week: Anticipo de Promociones Online',
      subheadline: 'Próximamente beneficios en zapatillas urbanas, sandalias y línea infantil.',
      description: 'Campaña programada de Cyber Week.',
      theme: 'cyber-sale',
      announcementText: '🚀 Próximamente: Cyber Week en Paola Calzados',
      announcementLink: '/campanas/cyber-week',
      conditionsText: 'Promoción programada. Consultá condiciones por mayor y menor.',
      showCountdown: true,
      landingEnabled: true,
      seoTitle: 'Cyber Week en Paola Calzados | Próximamente',
      seoDescription: 'Anticipate a las ofertas de Cyber Week en Paola Calzados Formosa.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'demo_camp_navidad',
      name: 'Navidad',
      slug: 'navidad',
      status: 'DRAFT',
      startsAt: null,
      endsAt: null,
      priority: 5,
      active: false,
      headline: 'Regalá calzado estas fiestas',
      subheadline: 'Borrador de campaña navideña y fin de año.',
      description: 'Borrador de campaña navideña y fin de año.',
      theme: 'navidad',
      announcementText: '✨ Anticipo de Navidad: Modelos seleccionados para regalar',
      announcementLink: '/campanas/navidad',
      conditionsText: 'Promoción especial para las fiestas. Entregas en Barrio Los Inmigrantes, Mz 35, Cs 25 (Circuito 5), Formosa y envíos a todo el país.',
      showCountdown: true,
      landingEnabled: true,
      seoTitle: 'Navidad en Paola Calzados | Formosa',
      seoDescription: 'Encontrá zapatillas, sandalias y botas para regalar estas fiestas en Paola Calzados.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'demo_camp_madre',
      name: 'Día de la Madre',
      slug: 'dia-de-la-madre',
      status: 'ENDED',
      startsAt: new Date(Date.now() - 20 * 86400000).toISOString(),
      endsAt: new Date(Date.now() - 10 * 86400000).toISOString(),
      priority: 0,
      active: false,
      headline: 'Especial Día de la Madre',
      subheadline: 'Promociones pasadas de la temporada.',
      description: 'Campaña finalizada / plantilla.',
      theme: 'dia-de-la-madre',
      announcementText: '🌸 Campaña finalizada',
      announcementLink: '/campanas/dia-de-la-madre',
      conditionsText: 'Campaña finalizada.',
      showCountdown: false,
      landingEnabled: false,
      seoTitle: 'Especial Día de la Madre | Paola Calzados',
      seoDescription: 'Campaña de archivo.',
      createdAt: new Date(Date.now() - 25 * 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 10 * 86400000).toISOString(),
    },
  ];

  // Promociones apuntando a subcategorías reales (Zapatillas / Sandalias)
  const zapatillaSubcats = categories.filter(
    (c) => c.parentId && c.name.toLowerCase() === 'zapatillas'
  );
  const sandaliaSubcats = categories.filter(
    (c) => c.parentId && c.name.toLowerCase() === 'sandalias'
  );

  const pCombo1 =
    products.find((p) => p.sku === 'MUJ05') || products[0];
  const pCombo2 =
    products.find((p) => p.sku === 'MUJ01' && p.id !== pCombo1.id) || products[1];

  const promotions = [
    {
      id: 'demo_promo_temp_zapatillas',
      campaignId: 'demo_camp_nueva_temporada',
      name: '20% OFF en Zapatillas (Demo)',
      kind: 'PERCENT',
      value: 20,
      stackable: true,
      startsAt: null,
      endsAt: null,
      active: true,
      priority: 5,
      targets: zapatillaSubcats.map((sub) => ({
        targetType: 'SUBCATEGORY',
        targetId: sub.id,
        excluded: false,
      })),
    },
    {
      id: 'demo_promo_2x1_sandalias',
      campaignId: 'demo_camp_nueva_temporada',
      name: '2x1 en Sandalias seleccionadas (Demo)',
      kind: 'BUY_X_PAY_Y',
      buyQuantity: 2,
      payQuantity: 1,
      stackable: false,
      startsAt: null,
      endsAt: null,
      active: true,
      priority: 8,
      targets: sandaliaSubcats.map((sub) => ({
        targetType: 'SUBCATEGORY',
        targetId: sub.id,
        excluded: false,
      })),
    },
    {
      id: 'demo_promo_combo_calzado',
      campaignId: 'demo_camp_nueva_temporada',
      name: 'Combo Verano Demo: Zapatilla + Sandalia a $39.000',
      kind: 'BUNDLE_PRICE',
      bundleSkus: JSON.stringify([pCombo1.sku, pCombo2.sku]),
      value: 39000,
      stackable: false,
      active: true,
      priority: 9,
      targets: [
        { targetType: 'PRODUCT', targetId: pCombo1.id, excluded: false },
        { targetType: 'PRODUCT', targetId: pCombo2.id, excluded: false },
      ],
    },
    {
      id: 'demo_promo_tiered',
      campaignId: 'demo_camp_nueva_temporada',
      name: 'Descuento Escalonado por Cantidad',
      kind: 'TIERED',
      stackable: true,
      active: true,
      priority: 3,
      tiers: JSON.stringify([
        { minQuantity: 3, discountPercent: 10 },
        { minQuantity: 5, discountPercent: 20 },
      ]),
      targets: [{ targetType: 'ALL', excluded: false }],
    },
  ];

  // Cupones demo iniciales
  const coupons = [
    {
      id: 'demo_coupon_bienvenida10',
      code: 'BIENVENIDA10',
      kind: 'PERCENT',
      value: 10,
      minOrderAmount: 20000,
      maxDiscountAmount: 10000,
      startsAt: new Date(Date.now() - 30 * 86400000).toISOString(),
      endsAt: new Date(Date.now() + 60 * 86400000).toISOString(),
      usageLimitTotal: 100,
      usageLimitPerCustomer: 1,
      usedCount: 3,
      active: true,
      stackableWithPromotions: true,
      campaignId: 'demo_camp_madre',
      appliesTo: 'ALL',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'demo_coupon_enviogratis',
      code: 'ENVIOGRATIS',
      kind: 'FREE_SHIPPING',
      value: 0,
      minOrderAmount: 15000,
      startsAt: new Date(Date.now() - 15 * 86400000).toISOString(),
      endsAt: new Date(Date.now() + 45 * 86400000).toISOString(),
      usageLimitTotal: 200,
      usageLimitPerCustomer: 2,
      usedCount: 1,
      active: true,
      stackableWithPromotions: true,
      campaignId: null,
      appliesTo: 'ALL',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'demo_coupon_vip5000',
      code: 'VIP5000',
      kind: 'FIXED_AMOUNT',
      value: 5000,
      minOrderAmount: 40000,
      maxDiscountAmount: 5000,
      startsAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      endsAt: new Date(Date.now() + 20 * 86400000).toISOString(),
      usageLimitTotal: 30,
      usageLimitPerCustomer: 1,
      usedCount: 0,
      active: true,
      stackableWithPromotions: true,
      campaignId: 'demo_camp_madre',
      appliesTo: 'ALL',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  // Tags y Colecciones demo
  const tags = [
    { id: 'tag_imperdible', name: 'Imperdible', slug: 'imperdible' },
    { id: 'tag_favorito', name: 'Favorito', slug: 'favorito' },
    { id: 'tag_nuevo', name: 'Nuevo', slug: 'nuevo' },
    { id: 'tag_mayorista', name: 'Mayorista', slug: 'mayorista' },
    { id: 'tag_edicion_limitada', name: 'Temporada', slug: 'temporada' },
  ];

  const collections = [
    {
      id: 'coll_zapatillas_urbanas',
      name: 'Zapatillas Urbanas',
      slug: 'zapatillas-urbanas',
      description: 'Modelos urbanos y deportivos para uso diario por mayor y menor',
      active: true,
      products: products
        .filter((p) => p.category?.name === 'Zapatillas')
        .slice(0, 4)
        .map((p, idx) => ({
          collectionId: 'coll_zapatillas_urbanas',
          productId: p.id,
          order: idx,
        })),
    },
    {
      id: 'coll_sandalias_verano',
      name: 'Sandalias y Verano',
      slug: 'sandalias-y-verano',
      description: 'Sandalias bajas, ojotas y plataformas livianas de estación',
      active: true,
      products: products
        .filter((p) => p.category?.name === 'Sandalias')
        .slice(0, 4)
        .map((p, idx) => ({
          collectionId: 'coll_sandalias_verano',
          productId: p.id,
          order: idx,
        })),
    },
    {
      id: 'coll_novedades',
      name: 'Novedades',
      slug: 'novedades',
      description: 'Los últimos ingresos de la temporada en calzado',
      active: true,
      products: products.slice(0, 4).map((p, idx) => ({
        collectionId: 'coll_novedades',
        productId: p.id,
        order: idx,
      })),
    },
  ];

  // Secciones de Portada (HomeSections)
  const homeSections = [
    {
      id: 'sec_base_01',
      campaignId: null,
      type: 'HERO',
      order: 0,
      enabled: true,
      config: {
        headline: 'Calzado por mayor y por menor desde Formosa.',
        subheadline: 'Zapatillas, sandalias, botas y línea infantil para tu local o para vos. Elegí color y talle y hacé tu pedido directo por WhatsApp.',
        ctaText: 'Ver Catálogo',
        ctaLink: '/catalogo',
      },
    },
    {
      id: 'sec_base_02',
      campaignId: null,
      type: 'CATEGORY_GRID',
      order: 1,
      enabled: true,
      config: {
        title: 'Categorías de Calzado',
        subtitle: 'Paola Calzados',
      },
    },
    {
      id: 'sec_base_03',
      campaignId: null,
      type: 'PRODUCT_GRID',
      order: 2,
      enabled: true,
      config: {
        title: 'Destacados de Temporada',
        subtitle: 'Selección',
        limit: 6,
      },
    },
    {
      id: 'sec_base_04',
      campaignId: null,
      type: 'TEXT_BLOCK',
      order: 3,
      enabled: true,
      config: {
        title: 'Atención cercana en Formosa para compras mayoristas y minoristas.',
        id: 'nosotros',
      },
    },
    {
      id: 'sec_base_05',
      campaignId: null,
      type: 'BENEFITS',
      order: 4,
      enabled: true,
      config: {},
    },
    {
      id: 'sec_base_06',
      campaignId: null,
      type: 'FAQ',
      order: 5,
      enabled: true,
      config: { id: 'faq' },
    },
    {
      id: 'sec_temp_01',
      campaignId: 'demo_camp_nueva_temporada',
      type: 'HERO',
      order: 0,
      enabled: true,
      config: {
        headline: 'Nueva temporada en Paola Calzados',
        subheadline: 'Ingresos y promociones en zapatillas, sandalias y urbanos por mayor y por menor.',
        ctaText: 'Ver novedades',
        ctaLink: '/campanas/nueva-temporada',
      },
    },
    {
      id: 'sec_temp_02',
      campaignId: 'demo_camp_nueva_temporada',
      type: 'COUNTDOWN',
      order: 1,
      enabled: true,
      config: {
        title: 'La campaña de Nueva temporada finaliza en:',
        message: 'Promociones válidas por tiempo limitado o hasta agotar stock físico.',
        targetDate: new Date(Date.now() + 14 * 86400000).toISOString(),
      },
    },
    {
      id: 'sec_temp_03',
      campaignId: 'demo_camp_nueva_temporada',
      type: 'PRODUCT_GRID',
      order: 2,
      enabled: true,
      config: {
        title: 'Modelos destacados de la temporada',
        subtitle: 'Promociones en modelos seleccionados',
        filter: 'campaign',
        limit: 8,
      },
    },
    {
      id: 'sec_temp_04',
      campaignId: 'demo_camp_nueva_temporada',
      type: 'BENEFITS',
      order: 3,
      enabled: true,
      config: {},
    },
    {
      id: 'sec_madre_01',
      campaignId: 'demo_camp_madre',
      type: 'CAMPAIGN_BANNER',
      order: 0,
      enabled: false,
      config: {
        title: 'Especial Día de la Madre',
        subtitle: 'Modelos seleccionados para mujer, sandalias y zapatillas en Formosa.',
        badge: 'Campaña Finalizada',
        ctaText: 'Ver Colección',
        ctaLink: '/campanas/dia-de-la-madre',
      },
    },
  ];

  const settings = {
    shippingCost: 4500,
    shippingCostConfirmed: false,
    freeShippingThreshold: 45000,
    freeShippingThresholdConfirmed: false,
    freePickupEnabled: true,
    transferDiscountPercent: 10,
    transferDiscountEnabled: true,
    transferDiscountConfirmed: false,
    priceHistoryDays: 30,
    wholesale: {
      minPairs: 6,
      stackWithPromos: false,
      stackWithCoupons: false,
      stackWithPaymentDiscount: false,
      confirmed: false,
    },
    generalTermsText: 'Venta de calzado por mayor y por menor desde Formosa. Mayorista a partir de 6 pares, surtidos o iguales. Consultá [COSTOS Y PLAZOS DE ENVÍO] por WhatsApp.',
    shippingNoticeText: 'Envíos a todo el país y al interior de Formosa. Retiro en Barrio Los Inmigrantes, Mz 35, Cs 25 (Circuito 5), Formosa.',
    bankTransferInstructions: 'Transferencia bancaria. Te enviaremos los datos de CBU y Alias al confirmar el pedido por WhatsApp.',
  };

  const outputData = {
    generatedAt: new Date().toISOString(),
    settings,
    categories,
    products,
    priceHistory,
    campaigns,
    promotions,
    coupons,
    tags,
    collections,
    homeSections,
    couponRedemptions: [],
  };

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(outputData, null, 2), 'utf-8');

  console.log(
    `[demo:build-data] Generado ${outputPath}: ${products.length} modelos (${
      products.filter((p) => p.featured).length
    } destacados), ${products.reduce((s, p) => s + p.variants.length, 0)} variantes (color x talle), ${
      categories.filter((c) => !c.parentId).length
    } categorías principales.`
  );
}

buildDemoData();
