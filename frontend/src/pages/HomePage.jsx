import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import useProducts from '../hooks/useProducts';
import useSEO from '../hooks/useSEO';
import client from '../api/client';
import themeConfig from '../config/theme';
import DynamicSection, {
  CategoryTilesSection,
  WholesaleBannerSection,
  HowToBuySection,
} from '../components/home/DynamicSection';
import ProductGrid from '../components/catalog/ProductGrid';
import { getCampaignTheme, getSuggestedHomeSectionsTemplate } from '../pricing-engine/index.js';
import { prioritizeProductsWithPhotos } from '../utils/productImages';
import { FiEye, FiX } from 'react-icons/fi';

const HomePage = () => {
  const [searchParams] = useSearchParams();
  const previewParam = searchParams.get('preview');

  const { products, loading: loadingProducts, fetchProducts } = useProducts();
  const [sections, setSections] = useState(() => getSuggestedHomeSectionsTemplate('base'));
  const [activeCampaign, setActiveCampaign] = useState(null);
  const [campaignTheme, setCampaignTheme] = useState(() => getCampaignTheme('neutro'));
  const [isPreview, setIsPreview] = useState(false);

  useSEO({
    title:
      activeCampaign?.seoTitle ||
      (previewParam
        ? `Vista previa de campaña | ${themeConfig.brand.name}`
        : 'Paola Calzados — Venta por mayor y por menor | Formosa'),
    description: activeCampaign?.seoDescription || themeConfig.brand.description,
    noindex: Boolean(previewParam),
  });

  useEffect(() => {
    fetchProducts({ limit: 50, sort: 'newest' });
  }, [fetchProducts]);

  useEffect(() => {
    let isMounted = true;

    const loadHomeData = async () => {
      try {
        const url = previewParam
          ? `/home-sections?preview=${encodeURIComponent(previewParam)}`
          : '/home-sections';
        const res = await client.get(url);
        const data = res.data || {};

        if (isMounted) {
          if (Array.isArray(data.sections) && data.sections.length > 0) {
            setSections(data.sections);
          } else {
            setSections(getSuggestedHomeSectionsTemplate('base'));
          }
          setActiveCampaign(data.activeCampaign || null);
          setCampaignTheme(
            data.theme || getCampaignTheme(data.activeCampaign?.theme || 'neutro')
          );
          setIsPreview(Boolean(data.isPreview || previewParam));
        }
      } catch (err) {
        console.error('Error al cargar secciones de portada:', err);
        if (isMounted) {
          setSections(getSuggestedHomeSectionsTemplate('base'));
          setCampaignTheme(getCampaignTheme('neutro'));
        }
      }
    };

    loadHomeData();

    return () => {
      isMounted = false;
    };
  }, [previewParam]);

  // "Lo nuevo": primeros 8 productos (en Modo Demo prioriza productos con foto real)
  const latestProducts = useMemo(
    () => prioritizeProductsWithPhotos(products).slice(0, 8),
    [products]
  );

  // "Ofertas": hasta 4 productos con promoción o descuento real comprobado
  const offerProducts = useMemo(() => {
    const filtered = products.filter(
      (p) =>
        Number(p.pricing?.discountPercent || 0) > 0 ||
        (Array.isArray(p.activePromotions) && p.activePromotions.length > 0)
    );
    return prioritizeProductsWithPhotos(filtered).slice(0, 4);
  }, [products]);

  const heroSectionConfig = useMemo(() => {
    const heroSec = sections.find((s) => s.type === 'HERO' && s.enabled !== false);
    return heroSec?.config || {};
  }, [sections]);

  // Modo vista previa de /admin/portada conserva el renderizado completo por secciones dinámicas
  if (isPreview) {
    return (
      <div className="relative">
        <div
          role="status"
          className="sticky top-0 z-50 bg-status-warning-bg border-b border-status-warning-border text-content py-2 px-4 text-xs sm:text-sm flex items-center justify-between"
        >
          <div className="flex items-center gap-2 max-w-7xl mx-auto w-full justify-between">
            <span className="inline-flex items-center gap-2">
              <FiEye />
              <span>
                <strong>Modo vista previa:</strong> portada de la campaña{' '}
                <span className="underline font-semibold">
                  {activeCampaign?.name || previewParam}
                </span>
              </span>
            </span>

            <Link
              to="/"
              className="inline-flex items-center gap-1 bg-content text-white px-2.5 py-1 rounded-[10px] text-xs"
            >
              <span>Salir</span>
              <FiX size={13} />
            </Link>
          </div>
        </div>

        {sections.map((section, idx) => (
          <DynamicSection
            key={section.id || `${section.type}_${idx}`}
            section={section}
            products={products}
            loadingProducts={loadingProducts}
            activeCampaign={activeCampaign}
            themeConfig={campaignTheme}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="relative bg-canvas">
      {/* 1. Hero (máx. ~70vh, 1 botón primario + 1 link terciario) */}
      <DynamicSection
        section={{
          id: 'home_hero',
          type: 'HERO',
          enabled: true,
          config: {
            headline: activeCampaign?.headline || heroSectionConfig.headline,
            subheadline: activeCampaign?.subheadline || heroSectionConfig.subheadline,
            ctaText: 'Ver novedades',
            ctaLink: '/catalogo?sort=newest',
          },
        }}
        activeCampaign={activeCampaign}
        themeConfig={campaignTheme}
      />

      {/* 2. Categorías (4 mosaicos grandes: Mujer, Hombre, Niñas, Niños) */}
      <CategoryTilesSection title="Categorías" products={products} />

      {/* 3. Lo nuevo (8 productos — sin etiqueta redundante "Nuevo") */}
      <section className="py-12 sm:py-16 bg-canvas border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-baseline justify-between mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-[32px] font-semibold text-content">
              Lo nuevo
            </h2>
            <Link
              to="/catalogo?sort=newest"
              className="text-sm font-medium text-content underline underline-offset-4 hover:text-brand-deep transition-colors"
            >
              Ver todo
            </Link>
          </div>

          <ProductGrid
            products={latestProducts}
            loading={loadingProducts}
            columns={4}
            mobileCarousel
            hideNewBadge
          />
        </div>
      </section>

      {/* 4. Ofertas (solo si hay productos con promo real; 4 productos) */}
      {(loadingProducts || offerProducts.length > 0) && (
        <section className="py-12 sm:py-16 bg-canvas border-t border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-baseline justify-between mb-6 sm:mb-8">
              <h2 className="text-2xl sm:text-[32px] font-semibold text-content">
                Ofertas
              </h2>
              <Link
                to="/ofertas"
                className="text-sm font-medium text-content underline underline-offset-4 hover:text-brand-deep transition-colors"
              >
                Ver todo
              </Link>
            </div>

            <ProductGrid
              products={offerProducts}
              loading={loadingProducts}
              columns={4}
            />
          </div>
        </section>
      )}

      {/* 5. Banner "¿Comprás por mayor?" */}
      <WholesaleBannerSection />

      {/* 6. Cómo comprar (3 pasos) */}
      <HowToBuySection />
    </div>
  );
};

export default HomePage;
