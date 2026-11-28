import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import client from '../api/client';
import useCart from '../hooks/useCart';
import useSEO from '../hooks/useSEO';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Breadcrumb from '../components/ui/Breadcrumb';
import { ProductPageSkeleton } from '../components/ui/Skeleton';
import ProductPlaceholder from '../components/ui/ProductPlaceholder';
import ProductGrid from '../components/catalog/ProductGrid';
import { trackViewContent } from '../utils/metaPixel';
import { formatVariantDescription } from '../context/CartContext';
import { resolveProductImage } from '../utils/productImages';
import { getColorSwatchBackground, isLightSwatch, sortSizes } from '../utils/colorSwatches';
import {
  FiTruck,
  FiRefreshCw,
  FiShoppingBag,
  FiChevronDown,
  FiMinus,
  FiPlus,
  FiMessageCircle,
  FiCheck,
  FiAlertCircle,
} from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import themeConfig, { buildWhatsAppUrl } from '../config/theme';
import { cleanPublicText } from '../utils/placeholders';
import { resolveWholesaleUnitPrice } from '../pricing-engine/index.js';

const ProductPage = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imgError, setImgError] = useState(false);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [sizeError, setSizeError] = useState('');
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [comboAdded, setComboAdded] = useState(false);
  const [showStickyMobileBar, setShowStickyMobileBar] = useState(false);
  const [slideAnnouncement, setSlideAnnouncement] = useState('');

  const { addToCart, transferDiscountEnabled, effectiveStoreSettings } = useCart();
  const mainAddBtnRef = useRef(null);
  const sizeSectionRef = useRef(null);
  const firstAvailableSizeBtnRef = useRef(null);
  const carouselTrackRef = useRef(null);
  const isProgrammaticScrollRef = useRef(false);

  useEffect(() => {
    let isMounted = true;
    const fetchProduct = async () => {
      setLoading(true);
      setError('');
      setSizeError('');
      setQuantity(1);
      try {
        const res = await client.get(`/products/${id}`);
        if (!isMounted) return;
        const prod = res.data;
        setProduct(prod);

        const activeVars = (prod.variants || []).filter((v) => v.active !== false);
        if (activeVars.length > 0) {
          const inStockVar = activeVars.find((v) => Number(v.stock) > 0) || activeVars[0];
          setSelectedColor(inStockVar.color || null);
          setSelectedSize(null);
        } else {
          setSelectedColor(null);
          setSelectedSize(null);
        }

        // "También te puede gustar": misma subcategoría, distinto modelo (4 tarjetas)
        const subSlug = prod.category?.slug;
        const parentSlug = prod.category?.parent?.slug;
        const relQuery = prod.category?.parentId && subSlug
          ? `/products?subcategory=${encodeURIComponent(subSlug)}&limit=8`
          : `/products?category=${encodeURIComponent(parentSlug || subSlug || prod.categoryId || '')}&limit=8`;

        client
          .get(relQuery)
          .then(async (relRes) => {
            let list = (relRes.data?.products || []).filter((p) => p.id !== prod.id);
            if (list.length < 4 && parentSlug) {
              const parentRes = await client.get(
                `/products?category=${encodeURIComponent(parentSlug)}&limit=8`
              );
              const seen = new Set([prod.id, ...list.map((x) => x.id)]);
              for (const candidate of parentRes.data?.products || []) {
                if (!seen.has(candidate.id)) {
                  seen.add(candidate.id);
                  list.push(candidate);
                }
              }
            }
            if (isMounted) setRelatedProducts(list.slice(0, 4));
          })
          .catch(() => {});
      } catch {
        if (isMounted) setError('Modelo no encontrado');
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchProduct();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const activeVariants = useMemo(
    () => (product?.variants || []).filter((v) => v.active !== false),
    [product]
  );

  const hasVariants = activeVariants.length > 0;

  const colorOptions = useMemo(() => {
    const map = new Map();
    for (const v of activeVariants) {
      const color = (v.color || '').trim();
      if (!color) continue;
      if (!map.has(color)) {
        map.set(color, { color, totalStock: 0, variants: [] });
      }
      const entry = map.get(color);
      entry.totalStock += Number(v.stock || 0);
      entry.variants.push(v);
    }
    return Array.from(map.values());
  }, [activeVariants]);

  const selectedColorOption = useMemo(
    () => colorOptions.find((c) => c.color === selectedColor) || null,
    [colorOptions, selectedColor]
  );

  const sizesForSelectedColor = useMemo(() => {
    const vars = selectedColor
      ? activeVariants.filter((v) => (v.color || '').trim() === selectedColor)
      : activeVariants;
    const ordered = sortSizes(vars.map((v) => String(v.size || '')));
    return ordered
      .map((s) => vars.find((v) => String(v.size || '') === s))
      .filter(Boolean);
  }, [activeVariants, selectedColor]);

  const selectedVariant = useMemo(() => {
    if (!hasVariants || !selectedColor || !selectedSize) return null;
    return (
      activeVariants.find(
        (v) =>
          (v.color || '').trim() === selectedColor &&
          String(v.size || '') === String(selectedSize)
      ) || null
    );
  }, [activeVariants, hasVariants, selectedColor, selectedSize]);

  const handleSelectColor = (color) => {
    setSelectedColor(color);
    setSizeError('');
    if (selectedSize) {
      const stillAvailable = activeVariants.find(
        (v) =>
          (v.color || '').trim() === color &&
          String(v.size || '') === String(selectedSize) &&
          Number(v.stock || 0) > 0
      );
      if (!stillAvailable) {
        setSelectedSize(null);
      }
    }
    setQuantity(1);
  };

  const handleSelectSize = (sizeVal) => {
    setSelectedSize(sizeVal);
    setSizeError('');
    setQuantity(1);
  };

  // Cotización dinámica según variante o color/producto
  const referenceVariantForPrice =
    selectedVariant || selectedColorOption?.variants?.[0] || null;
  const activePricing = referenceVariantForPrice?.pricing || product?.pricing || null;
  const activePrice =
    activePricing?.finalPrice != null
      ? Number(activePricing.finalPrice)
      : referenceVariantForPrice?.price != null
      ? Number(referenceVariantForPrice.price)
      : Number(product?.price || 0);

  const activeCompareAtPrice =
    activePricing?.compareAtPrice != null ? Number(activePricing.compareAtPrice) : null;

  const activeDiscountPercent =
    activePricing?.discountPercent != null ? Number(activePricing.discountPercent) : 0;

  const activePromoLabel = activePricing?.promotionLabel || null;

  const activeStock = hasVariants
    ? selectedVariant
      ? Number(selectedVariant.stock ?? 0)
      : Number(selectedColorOption?.totalStock ?? 0)
    : Number(product?.stock ?? 0);

  const hasStockForSelection = hasVariants
    ? (selectedColorOption?.totalStock ?? 0) > 0
    : activeStock > 0;

  const activeSku = selectedVariant?.sku || product?.sku;

  // Solo mostrar precio por transferencia si existe dato real
  const explicitTransferPrice =
    product?.transferPrice != null && Number(product.transferPrice) > 0
      ? Number(product.transferPrice)
      : null;

  const wholesaleMinPairs =
    effectiveStoreSettings?.wholesale?.minPairs ||
    themeConfig.store?.wholesale?.minPairs ||
    6;
  const activeWholesalePrice = resolveWholesaleUnitPrice(product, referenceVariantForPrice);

  useEffect(() => {
    if (product) {
      trackViewContent({
        id: activeSku || product.id,
        price: activePrice,
      });
    }
  }, [product?.id]);

  // Al cambiar color o producto vuelve al primer ángulo
  useEffect(() => {
    setActiveGalleryIdx(0);
    setImgError(false);
    setSlideAnnouncement('');
    if (carouselTrackRef.current) {
      carouselTrackRef.current.scrollLeft = 0;
    }
  }, [selectedColor, product?.id]);

  const resolvedImg = useMemo(
    () => resolveProductImage(product, selectedVariant, { color: selectedColor }),
    [product, selectedVariant, selectedColor]
  );
  const gallery = resolvedImg?.gallery || [];
  const currentGalleryItem = gallery[activeGalleryIdx] || gallery[0] || null;
  const imageUrl = currentGalleryItem?.main || resolvedImg?.main || null;
  const priceFormatted = activePrice.toLocaleString('es-AR');

  // Observer para barra sticky inferior mobile y desplazamiento de FABs
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const target = mainAddBtnRef.current;
    if (!target || loading || !hasStockForSelection) {
      setShowStickyMobileBar(false);
      document.documentElement.style.setProperty('--sticky-bar-offset', '0px');
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        const isBelowFoldOrScrolledPast =
          !entry.isIntersecting && entry.boundingClientRect.top < 0;
        const visible = Boolean(isBelowFoldOrScrolledPast);
        setShowStickyMobileBar(visible);
        if (window.innerWidth < 1024 && visible) {
          document.documentElement.style.setProperty('--sticky-bar-offset', '76px');
        } else {
          document.documentElement.style.setProperty('--sticky-bar-offset', '0px');
        }
      },
      { threshold: 0 }
    );

    observer.observe(target);
    return () => {
      observer.disconnect();
      document.documentElement.style.setProperty('--sticky-bar-offset', '0px');
    };
  }, [loading, hasStockForSelection, product?.id, selectedColor]);

  // Sincronización de puntos del carrusel mobile con scroll-snap
  useEffect(() => {
    const track = carouselTrackRef.current;
    if (!track || gallery.length <= 1) return undefined;

    let rafId = null;
    let settleTimer = null;

    const getNearestIdx = () => {
      const w = track.clientWidth || 1;
      return Math.max(0, Math.min(gallery.length - 1, Math.round(track.scrollLeft / w)));
    };

    const handleScroll = () => {
      if (isProgrammaticScrollRef.current) return;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const idx = getNearestIdx();
        setActiveGalleryIdx((prev) => (prev !== idx ? idx : prev));
      });
      if (!('onscrollend' in track)) {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(() => {
          const idx = getNearestIdx();
          setSlideAnnouncement(`Imagen ${idx + 1} de ${gallery.length}`);
        }, 120);
      }
    };

    const handleScrollEnd = () => {
      isProgrammaticScrollRef.current = false;
      const idx = getNearestIdx();
      setActiveGalleryIdx(idx);
      setSlideAnnouncement(`Imagen ${idx + 1} de ${gallery.length}`);
    };

    track.addEventListener('scroll', handleScroll, { passive: true });
    if ('onscrollend' in track) {
      track.addEventListener('scrollend', handleScrollEnd, { passive: true });
    }
    return () => {
      track.removeEventListener('scroll', handleScroll);
      if ('onscrollend' in track) {
        track.removeEventListener('scrollend', handleScrollEnd);
      }
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(settleTimer);
    };
  }, [gallery.length]);

  const scrollToGallerySlide = (idx) => {
    setActiveGalleryIdx(idx);
    setImgError(false);
    setSlideAnnouncement(`Imagen ${idx + 1} de ${gallery.length}`);
    const track = carouselTrackRef.current;
    if (track) {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      isProgrammaticScrollRef.current = true;
      track.scrollTo({
        left: idx * track.clientWidth,
        behavior: reduced ? 'auto' : 'smooth',
      });
      setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 300);
    }
  };

  useSEO(
    product
      ? {
          title: `${product.name}${product.category?.name ? ` — ${product.category.name}` : ''}`,
          description: product.description
            ? product.description.slice(0, 155)
            : `${product.name} disponible en ${themeConfig.brand.name}. Venta por mayor y por menor en Formosa.`,
          image: imageUrl,
          type: 'product',
          structuredData: {
            '@context': 'https://schema.org/',
            '@type': 'Product',
            name: product.name,
            sku: activeSku || undefined,
            image: imageUrl ? [imageUrl] : [],
            description:
              product.description || `${product.name} en ${themeConfig.brand.name}.`,
            brand: {
              '@type': 'Brand',
              name: product.brand || themeConfig.brand.name,
            },
            offers: {
              '@type': 'Offer',
              priceCurrency: 'ARS',
              price: activePrice,
              availability:
                activeStock > 0
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
              seller: {
                '@type': 'Organization',
                name: themeConfig.brand.name,
              },
            },
          },
        }
      : {}
  );

  if (loading) {
    return <ProductPageSkeleton />;
  }

  if (error || !product) {
    return (
      <div className="py-24 text-center px-4 bg-canvas max-w-md mx-auto">
        <FiShoppingBag className="mx-auto text-4xl text-content-secondary/50 mb-3" />
        <h1 className="text-xl font-semibold text-content mb-2">
          {error || 'Modelo no disponible'}
        </h1>
        <p className="text-content-secondary text-sm mb-6">
          El calzado que buscás no existe o no se encuentra activo en este momento.
        </p>
        <Link to="/catalogo">
          <Button variant="primary">Volver al catálogo</Button>
        </Link>
      </div>
    );
  }

  const handleAdd = () => {
    if (hasVariants && !hasStockForSelection) return;

    if (hasVariants && (!selectedColor || !selectedSize || !selectedVariant)) {
      setSizeError('Elegí un talle');
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      sizeSectionRef.current?.scrollIntoView?.({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'center',
      });
      setTimeout(() => {
        firstAvailableSizeBtnRef.current?.focus();
      }, 60);
      return;
    }

    if (activeStock > 0) {
      setSizeError('');
      addToCart(product, quantity, selectedVariant);
    }
  };

  const selectionSummaryText = selectedVariant
    ? formatVariantDescription(selectedVariant)
    : selectedColor
    ? `Color: ${selectedColor}`
    : '';

  const whatsappConsultUrl = buildWhatsAppUrl(
    `Hola ${themeConfig.brand.name}, quería consultar disponibilidad por: ${product.name}${
      selectedColor ? ` · Color: ${selectedColor}` : ''
    }${selectedSize ? ` · Talle: ${selectedSize}` : ''}${activeSku ? ` (${activeSku})` : ''}`
  );

  // Breadcrumb: Inicio / Mujer / Sandalias
  const breadcrumbItems = [{ label: 'Inicio', to: '/' }];
  if (product.category?.parent) {
    breadcrumbItems.push({
      label: product.category.parent.name,
      to: `/catalogo?category=${product.category.parent.slug}`,
    });
    const subSlug = product.category.slug.replace(
      `${product.category.parent.slug}-`,
      ''
    );
    breadcrumbItems.push({
      label: product.category.name,
      to: `/catalogo?category=${product.category.parent.slug}&subcategory=${subSlug}`,
    });
  } else if (product.category) {
    breadcrumbItems.push({
      label: product.category.name,
      to: `/catalogo?category=${product.category.slug}`,
    });
  } else {
    breadcrumbItems.push({ label: 'Catálogo', to: '/catalogo' });
  }

  // Micro-info confirmada (ocultar ítems con placeholder)
  const confirmedExchangeWindow = cleanPublicText(themeConfig.policies.exchangeWindow);
  const wholesaleInfoText =
    wholesaleMinPairs === 6
      ? themeConfig.store?.wholesale?.text || 'Mayorista a partir de 6 pares, surtidos o iguales'
      : `Mayorista a partir de ${wholesaleMinPairs} ${
          wholesaleMinPairs === 1 ? 'par' : 'pares'
        }, surtidos o iguales`;
  const shippingInfoText =
    themeConfig.store?.shippingText || 'Envíos a todo el país y al interior de Formosa';

  const microInfoItems = [
    {
      icon: FiTruck,
      text: shippingInfoText,
    },
    {
      icon: FiShoppingBag,
      text: wholesaleInfoText,
    },
    ...(confirmedExchangeWindow
      ? [
          {
            icon: FiRefreshCw,
            text: `Cambios dentro de ${confirmedExchangeWindow}`,
          },
        ]
      : []),
    {
      icon: FaWhatsapp,
      text: 'Atención directa por WhatsApp',
    },
  ];

  // Referencia al primer botón de talle disponible para hacer foco si falta elegir
  let assignedFocusRef = false;

  return (
    <div className="bg-canvas pb-20 lg:pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,58%)_minmax(0,42%)] gap-8 lg:gap-10 lg:items-start">
          {/* Izquierda (58%): Galería */}
          <div>
            {/* Mobile: Carrusel horizontal scroll-snap */}
            <div className="lg:hidden">
              {gallery.length > 0 && !imgError ? (
                <section aria-roledescription="carousel" aria-label={`Fotos de ${product.name}`}>
                  <div
                    ref={carouselTrackRef}
                    tabIndex={0}
                    role="group"
                    aria-label="Galería deslizable"
                    style={{ overscrollBehaviorX: 'contain' }}
                    className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth rounded-[12px] bg-surface-placeholder"
                  >
                    {gallery.map((gItem, idx) => (
                      <div
                        key={gItem.main || idx}
                        role="group"
                        aria-roledescription="slide"
                        aria-label={`${idx + 1} de ${gallery.length}`}
                        className="flex-[0_0_100%] snap-center aspect-[4/5] relative overflow-hidden"
                      >
                        <img
                          src={gItem.main}
                          srcSet={gItem.srcSet}
                          sizes="100vw"
                          width="800"
                          height="1000"
                          fetchpriority={idx === 0 ? 'high' : undefined}
                          loading={idx === 0 ? 'eager' : 'lazy'}
                          decoding="async"
                          alt={`${product.name}${selectedColor ? ` en ${selectedColor}` : ''} vista ${idx + 1}`}
                          className="w-full h-full object-cover"
                          onError={() => setImgError(true)}
                        />
                      </div>
                    ))}
                  </div>

                  {gallery.length > 1 && (
                    <nav aria-label="Elegir foto" className="flex items-center justify-center gap-1 mt-3">
                      {gallery.map((gItem, idx) => {
                        const isActive = idx === activeGalleryIdx;
                        return (
                          <button
                            key={gItem.main || idx}
                            type="button"
                            onClick={() => scrollToGallerySlide(idx)}
                            aria-label={`Ir a foto ${idx + 1}`}
                            aria-current={isActive ? 'true' : undefined}
                            className="min-w-[28px] min-h-[28px] inline-flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                          >
                            <span
                              className={`h-2 rounded-full transition-all duration-150 ${
                                isActive ? 'w-5 bg-brand' : 'w-2 bg-border-strong'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </nav>
                  )}

                  <p className="sr-only" role="status" aria-live="polite">
                    {slideAnnouncement}
                  </p>
                </section>
              ) : (
                <div className="aspect-[4/5] w-full rounded-[12px] overflow-hidden bg-surface-placeholder">
                  <ProductPlaceholder
                    size="lg"
                    categoryName={product.category?.name || themeConfig.brand.name}
                  />
                </div>
              )}
            </div>

            {/* Desktop: Miniaturas verticales a la izquierda + Foto principal 4:5 con hover zoom */}
            <div className="hidden lg:flex gap-3 items-start">
              {gallery.length > 1 && !imgError && (
                <div className="flex flex-col gap-2.5 w-[72px] shrink-0">
                  {gallery.map((gItem, idx) => {
                    const isCurrent = idx === activeGalleryIdx;
                    return (
                      <button
                        key={gItem.main || idx}
                        type="button"
                        onClick={() => {
                          setActiveGalleryIdx(idx);
                          setImgError(false);
                        }}
                        aria-label={`Ver foto ${idx + 1} de ${product.name}`}
                        aria-current={isCurrent ? 'true' : undefined}
                        className={`w-[72px] aspect-[4/5] rounded-[10px] overflow-hidden bg-surface-placeholder border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                          isCurrent
                            ? 'border-brand ring-2 ring-brand/30 opacity-100'
                            : 'border-border opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={gItem.thumb || gItem.main}
                          width="80"
                          height="100"
                          loading="lazy"
                          decoding="async"
                          alt={`${product.name} miniatura ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex-1 aspect-[4/5] w-full rounded-[12px] overflow-hidden bg-surface-placeholder relative group">
                {imageUrl && !imgError ? (
                  <img
                    src={imageUrl}
                    srcSet={currentGalleryItem?.srcSet || resolvedImg?.srcSet}
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    width="800"
                    height="1000"
                    fetchpriority="high"
                    loading="eager"
                    decoding="async"
                    alt={`${product.name}${
                      selectionSummaryText ? ` — ${selectionSummaryText}` : ''
                    }`}
                    className="w-full h-full object-cover transition-transform duration-200 ease-out motion-safe:lg:group-hover:scale-[1.06]"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <ProductPlaceholder
                    size="lg"
                    categoryName={product.category?.name || themeConfig.brand.name}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Derecha (42%): Caja de compra sticky */}
          <div className="lg:sticky lg:top-16 space-y-5">
            {/* 1. Breadcrumb */}
            <Breadcrumb items={breadcrumbItems} />

            {/* 2. Nombre (24-32px, peso 600, minúscula tipo oración) */}
            <h1 className="text-2xl sm:text-[32px] font-semibold text-content leading-[1.2]">
              {product.name}
            </h1>

            {/* 3. Precio + tachado válido + descuento + 4. Transferencia solo si existe dato */}
            <div className="space-y-1">
              <div className="flex items-baseline flex-wrap gap-x-3 gap-y-1">
                <span className="text-[32px] font-semibold text-content tabular-nums leading-none">
                  {themeConfig.brand.currencySymbol}
                  {priceFormatted}
                </span>

                {activeCompareAtPrice != null && activeCompareAtPrice > activePrice && (
                  <span className="text-base text-content-secondary line-through tabular-nums">
                    {themeConfig.brand.currencySymbol}
                    {activeCompareAtPrice.toLocaleString('es-AR')}
                  </span>
                )}

                {activeDiscountPercent > 0 ? (
                  <Badge variant="discount">-{activeDiscountPercent}%</Badge>
                ) : (
                  activePromoLabel && (
                    <span className="text-xs font-medium text-brand-deep">
                      {activePromoLabel}
                    </span>
                  )
                )}
              </div>

              {activeWholesalePrice != null && (
                <p className="text-sm text-content-secondary tabular-nums">
                  Mayorista desde {wholesaleMinPairs}{' '}
                  {wholesaleMinPairs === 1 ? 'par' : 'pares'}:{' '}
                  <span className="font-medium text-content">
                    {themeConfig.brand.currencySymbol}
                    {activeWholesalePrice.toLocaleString('es-AR')} c/u
                  </span>
                </p>
              )}

              {transferDiscountEnabled && explicitTransferPrice && (
                <p className="text-sm text-content-secondary tabular-nums">
                  Con transferencia:{' '}
                  <span className="font-medium text-content">
                    {themeConfig.brand.currencySymbol}
                    {explicitTransferPrice.toLocaleString('es-AR')}
                  </span>
                </p>
              )}
            </div>

            {/* 5. Selector de Color (círculos 40px con nombre al lado) */}
            {hasVariants && colorOptions.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span>
                    <span className="text-content-secondary">Color: </span>
                    <span className="font-medium text-content">
                      {selectedColor || 'Elegí un color'}
                    </span>
                  </span>
                  {selectedColorOption && selectedColorOption.totalStock <= 0 && (
                    <span className="text-xs font-medium text-content-secondary">
                      Sin stock en este color
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2.5" role="group" aria-label="Elegir color">
                  {colorOptions.map(({ color, totalStock }) => {
                    const isSelected = selectedColor === color;
                    const noStockForColor = totalStock <= 0;
                    const swatchBg = getColorSwatchBackground(color);
                    const lightSwatch = isLightSwatch(color);

                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => handleSelectColor(color)}
                        aria-pressed={isSelected}
                        aria-label={
                          noStockForColor ? `${color} (sin stock)` : `Color ${color}`
                        }
                        title={color}
                        className={`min-w-[44px] min-h-[44px] rounded-full inline-flex items-center justify-center relative transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ${
                          noStockForColor ? 'opacity-45' : ''
                        }`}
                      >
                        <span className="sr-only">{color}</span>
                        <span
                          aria-hidden="true"
                          className={`w-10 h-10 rounded-full block ${
                            lightSwatch
                              ? 'border border-border-strong'
                              : 'border border-black/15'
                          } ${
                            isSelected
                              ? 'ring-2 ring-brand ring-offset-2'
                              : 'hover:scale-105'
                          }`}
                          style={{ background: swatchBg }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 6. Selector de Talle (botones 48x44 + link Guía de talles) */}
            {hasVariants && (
              <div
                id="size-selector-group"
                ref={sizeSectionRef}
                className="space-y-2.5 pt-1"
              >
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span>
                    <span className="text-content-secondary">Talle: </span>
                    <span className="font-medium text-content">
                      {selectedSize || 'Elegí un talle'}
                    </span>
                  </span>

                  <Link
                    to="/guia-de-talles"
                    className="min-h-[44px] inline-flex items-center text-xs font-medium text-content underline underline-offset-4 hover:text-brand-deep transition-colors"
                  >
                    Guía de talles
                  </Link>
                </div>

                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Elegir talle"
                  aria-describedby={sizeError ? 'size-error' : undefined}
                >
                  {sizesForSelectedColor.map((variant) => {
                    const sizeStr = String(variant.size || '');
                    const variantStock = Number(variant.stock || 0);
                    const isDisabled = variantStock <= 0;
                    const isSelected = !isDisabled && String(selectedSize) === sizeStr;

                    const assignRef = !isDisabled && !assignedFocusRef;
                    if (assignRef) assignedFocusRef = true;

                    return (
                      <button
                        key={variant.id || `${variant.color}-${sizeStr}`}
                        ref={(el) => {
                          if (assignRef) firstAvailableSizeBtnRef.current = el;
                        }}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => handleSelectSize(sizeStr)}
                        aria-pressed={isSelected}
                        aria-label={
                          isDisabled ? `Talle ${sizeStr} sin stock` : `Talle ${sizeStr}`
                        }
                        className={`min-w-[48px] min-h-[44px] px-3 rounded-[10px] border text-sm font-medium tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                          isDisabled
                            ? 'bg-surface-hover/50 border-border text-content-secondary/50 line-through cursor-not-allowed'
                            : isSelected
                            ? 'bg-brand text-white border-brand'
                            : 'bg-surface border-border-strong text-content hover:border-content'
                        }`}
                      >
                        {sizeStr}
                      </button>
                    );
                  })}
                </div>

                {/* Mensaje inline de error si intentó sumar sin elegir talle */}
                {sizeError && (
                  <p
                    id="size-error"
                    role="alert"
                    aria-live="assertive"
                    className="flex items-center gap-1.5 text-xs font-medium text-status-error"
                  >
                    <FiAlertCircle size={14} aria-hidden="true" />
                    <span>{sizeError}</span>
                  </p>
                )}

                {/* Stock real: solo "Quedan X pares" cuando <= 3 */}
                {selectedVariant && activeStock > 0 && activeStock <= 3 && (
                  <p className="text-xs font-medium text-status-warning tabular-nums">
                    {activeStock === 1 ? 'Queda 1 par' : `Quedan ${activeStock} pares`}
                  </p>
                )}
                {selectedVariant && activeStock > 3 && (
                  <p className="text-xs text-status-success font-medium">Disponible</p>
                )}
              </div>
            )}

            {!hasVariants && activeStock > 0 && activeStock <= 3 && (
              <p className="text-xs font-medium text-status-warning tabular-nums">
                {activeStock === 1 ? 'Queda 1 par' : `Quedan ${activeStock} pares`}
              </p>
            )}

            {/* 7. Cantidad + 8. CTA Primario + 9. CTA Secundario WhatsApp */}
            <div className="space-y-3 pt-2">
              {hasStockForSelection && (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-content-secondary">Cantidad</span>
                  <div className="inline-flex items-center border border-border-strong rounded-[10px] bg-surface">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      disabled={quantity <= 1}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-content hover:bg-surface-hover disabled:opacity-35 rounded-l-[10px] transition-colors"
                      aria-label="Disminuir cantidad"
                    >
                      <FiMinus size={14} />
                    </button>
                    <span className="min-w-[36px] text-center text-sm font-semibold text-content tabular-nums select-none">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity(Math.min(Math.max(1, activeStock), quantity + 1))
                      }
                      disabled={selectedVariant ? quantity >= activeStock : hasVariants ? false : quantity >= activeStock}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-content hover:bg-surface-hover disabled:opacity-35 rounded-r-[10px] transition-colors"
                      aria-label="Aumentar cantidad"
                    >
                      <FiPlus size={14} />
                    </button>
                  </div>
                </div>
              )}

              <Button
                ref={mainAddBtnRef}
                fullWidth
                variant="primary"
                size="lg"
                disabled={!hasStockForSelection}
                onClick={handleAdd}
                className="min-h-[48px]"
              >
                <FiShoppingBag className="mr-2" size={16} aria-hidden="true" />
                <span>{hasStockForSelection ? 'Sumar al carrito' : 'Sin stock'}</span>
              </Button>

              {whatsappConsultUrl && (
                <a
                  href={whatsappConsultUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full"
                >
                  <Button fullWidth variant="secondary" size="md" className="min-h-[44px]">
                    <FiMessageCircle className="mr-2" size={16} aria-hidden="true" />
                    <span>Consultar por WhatsApp</span>
                  </Button>
                </a>
              )}
            </div>

            {/* 10. Micro-info (solo textos confirmados/neutros) */}
            <ul className="pt-2 space-y-2 text-xs text-content-secondary border-t border-border">
              {microInfoItems.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <li key={idx} className="flex items-center gap-2.5 pt-1">
                    <Icon size={15} className="text-content shrink-0" aria-hidden="true" />
                    <span>{item.text}</span>
                  </li>
                );
              })}
            </ul>

            {/* Acordeones nativos (<details>), primero abierto */}
            <div className="pt-2 divide-y divide-border border-y border-border">
              <details open className="group py-1">
                <summary className="min-h-[44px] flex items-center justify-between cursor-pointer text-sm font-medium text-content hover:text-brand-deep transition-colors">
                  <span>Descripción</span>
                  <FiChevronDown
                    size={16}
                    className="text-content-secondary transition-transform duration-150 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="pb-4 pt-1 text-sm text-content-secondary leading-relaxed">
                  {product.description
                    ? product.description
                    : `${product.name} disponible por mayor y por menor en ${themeConfig.brand.name}.`}
                </div>
              </details>

              <details className="group py-1">
                <summary className="min-h-[44px] flex items-center justify-between cursor-pointer text-sm font-medium text-content hover:text-brand-deep transition-colors">
                  <span>Detalles y cuidado</span>
                  <FiChevronDown
                    size={16}
                    className="text-content-secondary transition-transform duration-150 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="pb-4 pt-1 text-sm text-content-secondary leading-relaxed space-y-1">
                  {activeSku && (
                    <p>
                      Código: <span className="font-mono text-content">{activeSku}</span>
                    </p>
                  )}
                  <p>Limpiar con paño húmedo y secar a la sombra para conservar los materiales.</p>
                </div>
              </details>

              <details className="group py-1">
                <summary className="min-h-[44px] flex items-center justify-between cursor-pointer text-sm font-medium text-content hover:text-brand-deep transition-colors">
                  <span>Envíos y cambios</span>
                  <FiChevronDown
                    size={16}
                    className="text-content-secondary transition-transform duration-150 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="pb-4 pt-1 text-sm text-content-secondary leading-relaxed space-y-1.5">
                  <p>
                    {cleanPublicText(
                      themeConfig.policies.shippingNotice,
                      themeConfig.pendingCopy?.shippingZonesAndTimes?.fallback ||
                        'Coordinamos pago y envío por WhatsApp.'
                    )}
                  </p>
                  <p>
                    {cleanPublicText(
                      themeConfig.policies.returnsPolicyNotice,
                      themeConfig.pendingCopy?.exchangePolicy?.fallback ||
                        'Consultanos por cambios vía WhatsApp.'
                    )}
                  </p>
                </div>
              </details>
            </div>
          </div>
        </div>

        {/* Bloque Combos si existen (después de los acordeones y antes de También te puede gustar) */}
        {product.comboPromotions && product.comboPromotions.length > 0 && (
          <div className="mt-10 sm:mt-14 p-4 sm:p-8 rounded-[12px] bg-surface-elevated border border-border">
            <div className="flex items-center gap-2 mb-3 sm:mb-4">
              <Badge variant="discount">Combo</Badge>
              <h2 className="text-lg font-semibold text-content">Comprá junto y ahorrá</h2>
            </div>

            {product.comboPromotions.map((combo) => (
              <div key={combo.id} className="space-y-3 sm:space-y-4">
                <p className="hidden sm:block text-sm text-content-secondary">
                  Llevando <strong className="text-content">{combo.name}</strong> accedés al precio combinado.
                </p>

                <div
                  style={{ overscrollBehaviorX: 'contain' }}
                  className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1 -mx-1 px-1 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 md:grid-cols-3 sm:overflow-visible"
                >
                  {combo.items?.map((cItem) => (
                    <div
                      key={cItem.id}
                      className="flex-[0_0_78%] snap-start sm:flex-auto flex items-center gap-3 p-2.5 sm:p-3 rounded-[10px] bg-surface border border-border"
                    >
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-[8px] bg-surface-placeholder overflow-hidden shrink-0">
                        {cItem.imageUrl ? (
                          <img
                            src={cItem.imageUrl}
                            width="56"
                            height="56"
                            alt={cItem.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ProductPlaceholder size="sm" showLabel={false} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-content truncate">{cItem.name}</p>
                        <p className="text-xs font-semibold text-content tabular-nums">
                          {themeConfig.brand.currencySymbol}
                          {Number(cItem.price || 0).toLocaleString('es-AR')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
                  <div className="flex items-baseline flex-wrap gap-x-2.5 gap-y-0.5">
                    <span className="text-xs text-content-secondary line-through tabular-nums">
                      {themeConfig.brand.currencySymbol}
                      {combo.regularTotal.toLocaleString('es-AR')}
                    </span>
                    <span className="text-xl font-semibold text-content tabular-nums">
                      {themeConfig.brand.currencySymbol}
                      {combo.bundlePrice.toLocaleString('es-AR')}
                    </span>
                    <span className="text-xs text-status-success font-medium tabular-nums">
                      Ahorrás {themeConfig.brand.currencySymbol}
                      {combo.savings.toLocaleString('es-AR')}
                    </span>
                  </div>

                  <Button
                    variant="secondary"
                    className="w-full sm:w-auto min-h-[44px]"
                    onClick={() => {
                      (combo.items || []).forEach((cItem) => addToCart(cItem, 1));
                      setComboAdded(true);
                      setTimeout(() => setComboAdded(false), 3000);
                    }}
                  >
                    {comboAdded ? (
                      <>
                        <FiCheck className="mr-1.5" />
                        <span>Combo agregado</span>
                      </>
                    ) : (
                      <>
                        <FiShoppingBag className="mr-1.5" />
                        <span>Sumar combo al carrito</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* También te puede gustar (4 tarjetas, misma subcategoría, distinto modelo) */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-10 border-t border-border">
            <h2 className="text-2xl font-semibold text-content mb-6">
              También te puede gustar
            </h2>
            <ProductGrid products={relatedProducts} loading={false} columns={4} />
          </section>
        )}
      </div>

      {/* Barra inferior sticky en mobile cuando la caja de compra sale del viewport */}
      {showStickyMobileBar && hasStockForSelection && (
        <div
          className="lg:hidden fixed inset-x-0 bottom-0 z-30 bg-surface/95 backdrop-blur-md border-t border-border px-4 py-2.5 flex items-center justify-between gap-3 shadow-lifted"
          role="region"
          aria-label="Compra rápida"
        >
          <div className="min-w-0">
            <p className="text-xs text-content-secondary truncate">
              {selectedSize ? `Talle ${selectedSize}` : product.name}
            </p>
            <p className="text-lg font-semibold text-content tabular-nums leading-tight">
              {themeConfig.brand.currencySymbol}
              {priceFormatted}
            </p>
          </div>
          <Button
            variant="primary"
            size="md"
            onClick={handleAdd}
            className="shrink-0 min-h-[44px]"
          >
            Sumar al carrito
          </Button>
        </div>
      )}
    </div>
  );
};

export default ProductPage;
