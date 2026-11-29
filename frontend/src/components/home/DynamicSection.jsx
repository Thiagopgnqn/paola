import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  FiSliders,
  FiTruck,
  FiShoppingBag,
  FiMessageCircle,
  FiChevronDown,
  FiChevronUp,
  FiShield,
} from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import Button from '../ui/Button';
import ProductGrid from '../catalog/ProductGrid';
import CountdownTimer from '../campaign/CountdownTimer';
import NewsletterForm from '../newsletter/NewsletterForm';
import themeConfig, { buildWhatsAppUrl } from '../../config/theme';
import { getBrandImage, getCategoryTileImage } from '../../utils/productImages';
import { cleanPublicText } from '../../utils/placeholders';

const FOUR_CATEGORY_TILES = [
  { id: 'mujer', slug: 'mujer', title: 'Mujer', subtitle: 'Sandalias, zapatillas y botas' },
  { id: 'hombre', slug: 'hombre', title: 'Hombre', subtitle: 'Urbanas, deportivas y náuticos' },
  { id: 'ninas', slug: 'ninas', title: 'Niñas', subtitle: 'Sandalias, zapatillas y escolar' },
  { id: 'ninos', slug: 'ninos', title: 'Niños', subtitle: 'Deportivas, escolares y ojotas' },
];

const toSentenceCaseIfAllCaps = (raw = '') => {
  const str = String(raw || '').trim();
  if (!str) return '';
  const hasLower = /[a-záéíóúñ]/.test(str);
  if (hasLower) return str;
  const lower = str.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};

export const CategoryLineIcon = ({ id, className = 'w-12 h-12' }) => {
  switch (id) {
    case 'mujer':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} stroke-current`} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 31.5V18l4.5 1.5c3.2 4.5 6.8 6.8 12.5 7.5 4.2.5 9 2.2 13.5 5.2 1.2.8.8 2.8-.7 2.8H11a2 2 0 0 1-2-2v-1.5Z" />
          <path d="M11.5 35v5M25 35l4 5h9v-5" />
        </svg>
      );
    case 'hombre':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} stroke-current`} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 29.5V14h11l1.5 11.5c3 3 7.2 4.5 14 5.5a3.2 3.2 0 0 1 2.8 3.2v2.3H8v-7Z" />
          <path d="M8 36.5h29.5V40H8z" />
          <path d="M19 19h-3.5M19.5 23h-3.5" />
        </svg>
      );
    case 'ninas':
    case 'sandalias':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} stroke-current`} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 33c10 2.2 22 2.2 34 0a2.8 2.8 0 0 1 .5 5.4c-12 1.8-23 1.8-34.5 0a2.5 2.5 0 0 1 0-5.4Z" />
          <path d="M15 33.5c1.8-6.5 6-10.5 12-11" />
          <path d="M28 34c1-5.2 3.8-8.8 8-9.5" />
          <path d="M10.5 33l3-11h4l-1.2 11" />
        </svg>
      );
    case 'ninos':
    case 'zapatillas':
    default:
      return (
        <svg viewBox="0 0 48 48" fill="none" className={`${className} stroke-current`} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 30.5V19c0-1 .8-1.6 1.8-1.2 2.8 1.1 5.4 1.6 7.8 1.6 2.6 0 4.8-1.5 6-3.9.5-1 1.7-1.1 2.4-.4l11 10.4c2.4.6 4.5 2 5.2 4.3.4 1.1-.4 2.2-1.5 2.3H8.8A1.8 1.8 0 0 1 7 30.5Z" />
          <path d="M7 34h34a1.8 1.8 0 0 1 0 3.5H8.8A1.8 1.8 0 0 1 7 35.7V34Z" />
          <path d="M25 21l3-1.8M28.5 24.2l3-1.8" />
        </svg>
      );
  }
};

export const CategoryTilesSection = ({ title = 'Categorías', products = [] }) => {
  return (
    <section className="py-12 sm:py-16 bg-canvas">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-baseline justify-between mb-6 sm:mb-8">
          <h2 className="text-2xl sm:text-[32px] font-semibold text-content">{title}</h2>
          <Link
            to="/catalogo"
            className="text-sm font-medium text-content underline underline-offset-4 hover:text-brand-deep transition-colors"
          >
            Ver todo
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
          {FOUR_CATEGORY_TILES.map((cat) => {
            const catImg = getCategoryTileImage(cat.slug, products);
            return (
              <Link
                key={cat.id}
                to={`/catalogo?category=${cat.slug}`}
                className="group relative aspect-[4/5] rounded-[12px] overflow-hidden bg-surface-placeholder flex flex-col justify-end focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                {catImg ? (
                  <img
                    src={catImg}
                    alt={`${cat.title} — ${cat.subtitle}`}
                    loading="lazy"
                    decoding="async"
                    width="800"
                    height="1000"
                    className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-200 ease-out motion-safe:lg:group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-b from-surface-elevated to-surface-placeholder flex items-center justify-center">
                    <CategoryLineIcon
                      id={cat.slug}
                      className="w-16 h-16 sm:w-20 sm:h-20 text-content-secondary/45 transition-transform duration-200 ease-out motion-safe:lg:group-hover:scale-105"
                    />
                  </div>
                )}

                {catImg && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(to top, rgba(20,16,20,0.78) 0%, rgba(20,16,20,0.38) 38%, rgba(20,16,20,0) 70%)',
                    }}
                  />
                )}

                <div className="relative z-10 p-4 sm:p-5">
                  <span
                    className={`block text-base sm:text-lg font-semibold ${
                      catImg
                        ? 'text-white drop-shadow-sm'
                        : 'text-content group-hover:text-brand-deep transition-colors'
                    }`}
                  >
                    {cat.title}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export const WholesaleBannerSection = () => {
  const wholesaleWhatsappUrl = buildWhatsAppUrl(
    'Hola Paola Calzados, quiero consultar por compras mayoristas.'
  );

  return (
    <section className="py-8 sm:py-12 bg-canvas">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[12px] bg-surface-elevated border border-border px-6 py-7 sm:px-8 sm:py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-2xl font-semibold text-content">
              ¿Comprás por mayor?
            </h2>
            <p className="text-sm text-content-secondary">
              {themeConfig.store?.wholesale?.text ||
                'Mayorista a partir de 6 pares, surtidos o iguales'}
              . Consultanos por precios mayoristas directo por WhatsApp.
            </p>
          </div>

          {wholesaleWhatsappUrl ? (
            <a
              href={wholesaleWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0"
            >
              <Button variant="secondary" size="md" className="w-full sm:w-auto">
                <FaWhatsapp className="mr-2" size={16} />
                <span>Consultar por WhatsApp</span>
              </Button>
            </a>
          ) : (
            <Link to="/catalogo" className="shrink-0">
              <Button variant="secondary" size="md" className="w-full sm:w-auto">
                Ver catálogo
              </Button>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
};

export const HowToBuySection = () => {
  const steps = [
    {
      number: '1',
      icon: FiSliders,
      title: 'Elegí tu talle y color',
      description: 'Explorá los modelos disponibles y seleccioná la combinación que buscás.',
    },
    {
      number: '2',
      icon: FiMessageCircle,
      title: 'Enviá tu pedido por WhatsApp',
      description: 'Confirmá el resumen desde el carrito para enviarlo directo al local.',
    },
    {
      number: '3',
      icon: FiTruck,
      title: 'Coordinamos pago y envío',
      description: 'Coordinamos pago y envío por WhatsApp una vez confirmado tu pedido.',
    },
  ];

  return (
    <section className="py-12 sm:py-16 bg-canvas border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl sm:text-[32px] font-semibold text-content mb-8">
          Cómo comprar
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.number} className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-full border border-border bg-surface flex items-center justify-center text-content shrink-0">
                  <Icon size={18} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-content">
                    {step.number}. {step.title}
                  </h3>
                  <p className="text-sm text-content-secondary leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const HeroSection = ({ config = {}, activeCampaign = null }) => {
  const heroDesktopImg = getBrandImage('hero');
  const heroMobileImg = getBrandImage('heroMobile');
  const hasHeroPhoto = Boolean(heroDesktopImg || heroMobileImg);
  const heroFocus = themeConfig.ui?.heroFocus || {
    mobile: '72% 50%',
    desktop: '65% 50%',
  };

  const mobileImgRef = useRef(null);
  const [heroImgLoaded, setHeroImgLoaded] = useState(false);

  useEffect(() => {
    if (mobileImgRef.current?.complete) {
      setHeroImgLoaded(true);
    }
  }, [heroMobileImg, heroDesktopImg]);

  const rawHeadline =
    config.headline ||
    activeCampaign?.headline ||
    'Calzado para toda la familia.';
  const headline = toSentenceCaseIfAllCaps(rawHeadline);
  const subheadline =
    cleanPublicText(config.subheadline) ||
    cleanPublicText(activeCampaign?.subheadline) ||
    'Venta por mayor y por menor desde Formosa, Argentina.';

  const campaignChipLabel = activeCampaign?.name || 'Nueva temporada';
  const mobileHeroChipLabel =
    headline &&
    campaignChipLabel &&
    headline.trim().toLowerCase().startsWith(campaignChipLabel.trim().toLowerCase())
      ? themeConfig.store?.wholesale?.shortText || 'Mayorista desde 6 pares'
      : campaignChipLabel;
  const primaryLabel = config.ctaText || (activeCampaign ? 'Ver ofertas' : 'Ver novedades');
  const primaryLink =
    config.ctaLink || (activeCampaign ? '/ofertas' : '/catalogo?sort=newest');
  const secondaryLink = activeCampaign?.slug
    ? `/campanas/${activeCampaign.slug}`
    : '/ofertas';
  const secondaryLabel = activeCampaign?.slug ? 'Ver detalles de campaña' : 'Ver ofertas';

  return (
    <>
      {/* Mobile (<768px): tarjeta inmersiva 4:5 con degradado inferior AA + fila de chips rápidos */}
      <div className="md:hidden bg-canvas">
        <section data-hero-mobile="true" className="px-4 pt-3">
          <div
            className={`relative w-full aspect-[4/5] max-h-[min(70svh,560px)] rounded-[20px] overflow-hidden ${
              hasHeroPhoto ? 'bg-surface-placeholder' : 'bg-content'
            }`}
          >
            {hasHeroPhoto && (
              <img
                ref={mobileImgRef}
                src={heroMobileImg || heroDesktopImg}
                alt={headline}
                width="900"
                height="1125"
                fetchpriority="high"
                decoding="async"
                onLoad={() => setHeroImgLoaded(true)}
                style={{ objectPosition: heroMobileImg ? 'center' : heroFocus.mobile }}
                className={`absolute inset-0 w-full h-full object-cover motion-safe:transition-opacity motion-safe:duration-300 ${
                  heroImgLoaded ? 'opacity-100' : 'motion-safe:opacity-0'
                }`}
              />
            )}

            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to top, rgba(20,16,20,0.82) 0%, rgba(20,16,20,0.55) 45%, transparent 80%)',
              }}
            />

            <div className="absolute inset-x-0 bottom-0 z-10 p-5 flex flex-col items-start gap-2">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-content/75 backdrop-blur-[2px] text-[11px] font-medium text-white tracking-wide">
                {mobileHeroChipLabel}
              </span>

              <h1 className="text-[28px] min-[390px]:text-[32px] font-semibold text-white leading-[1.12] line-clamp-2">
                {headline}
              </h1>

              <p className="text-sm text-white/90 leading-snug line-clamp-2">
                {subheadline}
              </p>

              <Link to={primaryLink} className="w-full pt-1.5">
                <Button variant="primary" size="lg" fullWidth className="min-h-[44px]">
                  {primaryLabel}
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Chips horizontales de acceso rápido con scroll-snap */}
        <nav
          aria-label="Accesos rápidos de categorías"
          className="mt-3 pb-3 border-b border-border"
        >
          <div
            className="flex items-center gap-2 overflow-x-auto snap-x snap-mandatory px-4 no-scrollbar"
            style={{ overscrollBehaviorX: 'contain', scrollPaddingInline: '16px' }}
          >
            {themeConfig.navigation.map((item) => (
              <Link
                key={item.slug || item.href}
                to={item.href}
                className="snap-start shrink-0 min-h-[44px] px-4 rounded-full border border-border-strong bg-surface text-sm font-medium text-content inline-flex items-center justify-center hover:border-content hover:text-brand-deep transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      </div>

      {/* Desktop (>=768px): sin cambios */}
      <section
        className={`hidden md:flex relative border-b border-border bg-canvas md:min-h-[420px] lg:min-h-[460px] md:max-h-[70vh] md:items-center overflow-hidden ${
          !hasHeroPhoto ? 'paola-soft-bg' : ''
        }`}
      >
        {hasHeroPhoto && (
          <div className="absolute inset-0">
            <img
              src={heroDesktopImg || heroMobileImg}
              alt={headline}
              fetchpriority="high"
              decoding="async"
              style={{ objectPosition: heroFocus.desktop }}
              className="w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.92) 48%, rgba(255,255,255,0.45) 72%, rgba(255,255,255,0) 100%)',
              }}
            />
          </div>
        )}

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5 max-w-xl">
              <h1 className="text-3xl sm:text-4xl lg:text-[48px] font-semibold text-content leading-[1.15]">
                {headline}
              </h1>

              <p className="text-sm sm:text-base text-content-secondary leading-relaxed">
                {subheadline}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link to={primaryLink}>
                  <Button variant="primary" size="lg">
                    {primaryLabel}
                  </Button>
                </Link>
                <Link
                  to={secondaryLink}
                  className="min-h-[44px] inline-flex items-center text-sm font-medium text-content underline underline-offset-4 hover:text-brand-deep transition-colors"
                >
                  {secondaryLabel}
                </Link>
              </div>
            </div>

            {!hasHeroPhoto && (
              <div className="hidden lg:flex lg:col-span-5 justify-end" aria-hidden="true">
                <div className="w-full max-w-sm aspect-[4/3] rounded-[12px] bg-surface-placeholder border border-border flex flex-col items-center justify-center p-8 gap-3">
                  <CategoryLineIcon
                    id="zapatillas"
                    className="w-20 h-20 text-content-secondary/50"
                  />
                  <span className="text-xs font-medium text-content-secondary">
                    Nueva temporada · Mayor y menor
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
};

const DynamicSection = ({
  section,
  products = [],
  loadingProducts = false,
  activeCampaign = null,
  themeConfig: theme = null,
}) => {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [aboutImgError, setAboutImgError] = useState(false);

  if (!section || section.enabled === false) return null;

  const config = section.config || {};
  const aboutImageUrl = getBrandImage('about');

  if (section.type === 'HERO') {
    return <HeroSection config={config} activeCampaign={activeCampaign} />;
  }

  if (section.type === 'CAMPAIGN_BANNER') {
    const title = toSentenceCaseIfAllCaps(
      config.title || activeCampaign?.headline || 'Promoción destacada'
    );
    return (
      <section className="py-8 sm:py-12 bg-canvas">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-[12px] bg-surface-elevated border border-border p-6 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-semibold text-content">{title}</h2>
              <p className="text-sm text-content-secondary">
                {cleanPublicText(config.subtitle) ||
                  cleanPublicText(activeCampaign?.subheadline) ||
                  'Modelos seleccionados de temporada con precios vigentes.'}
              </p>
            </div>
            <Link
              to={
                config.ctaLink ||
                (activeCampaign?.slug ? `/campanas/${activeCampaign.slug}` : '/ofertas')
              }
              className="shrink-0"
            >
              <Button variant="primary" size="md">
                {config.ctaText || 'Ver ofertas'}
              </Button>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (section.type === 'COUNTDOWN') {
    const targetDate = config.targetDate || activeCampaign?.endsAt || null;
    if (!targetDate) return null;

    return (
      <div className="bg-surface-elevated border-b border-border py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-3 text-xs">
          <span className="font-medium text-content">
            {cleanPublicText(config.title, 'La campaña finaliza en:')}
          </span>
          <CountdownTimer targetDate={targetDate} themeConfig={theme} compact />
        </div>
      </div>
    );
  }

  if (section.type === 'PRODUCT_GRID' || section.type === 'COLLECTION') {
    const limit = Number(config.limit || 8);
    let displayProducts = products;

    if (config.filter === 'campaign' && activeCampaign?.id) {
      const filtered = products.filter((p) =>
        (p.activePromotions || []).some((ap) => ap.campaignId === activeCampaign.id)
      );
      if (filtered.length > 0) displayProducts = filtered;
    }

    return (
      <section className="py-12 sm:py-16 bg-canvas">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-baseline justify-between mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-[32px] font-semibold text-content">
              {toSentenceCaseIfAllCaps(config.title || 'Lo nuevo')}
            </h2>
            <Link
              to={config.filter === 'campaign' ? '/ofertas' : '/catalogo'}
              className="text-sm font-medium text-content underline underline-offset-4 hover:text-brand-deep transition-colors"
            >
              Ver todo
            </Link>
          </div>

          <ProductGrid
            products={displayProducts.slice(0, limit)}
            loading={loadingProducts}
            columns={4}
            mobileCarousel
          />
        </div>
      </section>
    );
  }

  if (section.type === 'CATEGORY_GRID') {
    return (
      <CategoryTilesSection
        title={toSentenceCaseIfAllCaps(config.title || 'Categorías')}
        products={products}
      />
    );
  }

  if (section.type === 'WHOLESALE_BANNER') {
    return <WholesaleBannerSection />;
  }

  if (section.type === 'HOW_TO_BUY' || section.type === 'BENEFITS') {
    return <HowToBuySection />;
  }

  if (section.type === 'TEXT_BLOCK') {
    return (
      <section id={config.id || 'nosotros'} className="py-12 sm:py-16 bg-canvas border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-2xl sm:text-[32px] font-semibold text-content">
                {cleanPublicText(
                  config.title,
                  'Atención cercana en Formosa para compras mayoristas y minoristas.'
                )}
              </h2>
              <p className="text-sm text-content-secondary leading-relaxed">
                Trabajamos calzado para mujer, hombre, niñas y niños: zapatillas, sandalias, borcegos, zapatos y ojotas. Podés armar tu pedido online y coordinar todo directo por WhatsApp.
              </p>
              <Link
                to="/legal"
                className="inline-flex items-center min-h-[44px] text-sm font-medium text-content underline underline-offset-4 hover:text-brand-deep"
              >
                Ver políticas de envíos y cambios
              </Link>
            </div>

            <div className="lg:col-span-5">
              {aboutImageUrl && !aboutImgError ? (
                <div className="aspect-[4/3] rounded-[12px] overflow-hidden bg-surface-placeholder">
                  <img
                    src={aboutImageUrl}
                    width="1000"
                    height="750"
                    loading="lazy"
                    decoding="async"
                    alt="Paola Calzados en Formosa"
                    onError={() => setAboutImgError(true)}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="aspect-[4/3] rounded-[12px] bg-surface-placeholder border border-border flex items-center justify-center p-8">
                  <CategoryLineIcon
                    id="mujer"
                    className="w-16 h-16 text-content-secondary/45"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (section.type === 'FAQ') {
    return (
      <section id={config.id || 'faq'} className="py-12 sm:py-16 bg-canvas border-t border-border">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-[32px] font-semibold text-content mb-6">
            {toSentenceCaseIfAllCaps(config.title || 'Preguntas frecuentes')}
          </h2>

          <div className="divide-y divide-border border-y border-border">
            {themeConfig.faq.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              const safeAnswer = cleanPublicText(
                item.answer,
                'Consultanos directamente por WhatsApp para recibir la información actualizada.'
              );
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    className="w-full py-4 flex items-center justify-between text-left text-sm font-medium text-content hover:text-brand-deep transition-colors"
                  >
                    <span>{item.question}</span>
                    {isOpen ? (
                      <FiChevronUp className="shrink-0 ml-4" size={16} />
                    ) : (
                      <FiChevronDown className="shrink-0 ml-4 text-content-secondary" size={16} />
                    )}
                  </button>
                  {isOpen && (
                    <div className="pb-4 text-sm text-content-secondary leading-relaxed">
                      {safeAnswer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  if (section.type === 'NEWSLETTER') {
    return (
      <section className="py-12 bg-canvas border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <NewsletterForm compact />
        </div>
      </section>
    );
  }

  return null;
};

export default DynamicSection;
