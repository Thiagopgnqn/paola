import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Badge from '../ui/Badge';
import ProductPlaceholder from '../ui/ProductPlaceholder';
import { resolveProductImage } from '../../utils/productImages';
import { isProductNew } from '../../utils/productBadges';
import { getColorSwatchBackground, isLightSwatch } from '../../utils/colorSwatches';
import themeConfig from '../../config/theme';

const ProductCard = ({ product, hideNewBadge = false }) => {
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);
  const [hoveredColor, setHoveredColor] = useState(null);

  const productId = product.id || product._id;
  const activeVariants = Array.isArray(product.variants)
    ? product.variants.filter((v) => v.active !== false)
    : [];
  const hasVariants = activeVariants.length > 0;

  const uniqueColors = [];
  const seenColors = new Set();
  for (const v of activeVariants) {
    if (v.color && !seenColors.has(v.color)) {
      seenColors.add(v.color);
      uniqueColors.push(v.color);
    }
  }

  const resolvedImg = resolveProductImage(
    product,
    null,
    hoveredColor ? { color: hoveredColor } : {}
  );
  const imageUrl = resolvedImg?.main || null;

  const variantPrices = activeVariants
    .map((v) => Number(v.pricing?.finalPrice ?? v.price ?? product.price ?? 0))
    .filter((p) => Number.isFinite(p));
  const hasMultiplePrices = new Set(variantPrices).size > 1;

  const totalStock = hasVariants
    ? activeVariants.reduce((sum, v) => sum + Number(v.stock || 0), 0)
    : Number(product.stock || 0);
  const isOutOfStock = totalStock <= 0;

  // Precios del motor centralizado
  const pricing = product.pricing || null;
  const finalPrice =
    pricing?.finalPrice != null
      ? Number(pricing.finalPrice)
      : Number(product.price || 0);
  const priceFormatted = finalPrice.toLocaleString('es-AR');
  const compareAtPrice =
    pricing?.compareAtPrice != null ? Number(pricing.compareAtPrice) : null;
  const discountPercent =
    pricing?.discountPercent != null ? Number(pricing.discountPercent) : 0;

  const hasBuyXPayY = Boolean(
    product.activePromotions?.some((p) => p.kind === 'BUY_X_PAY_Y')
  );
  const promoInlineText =
    !discountPercent && hasBuyXPayY ? pricing?.promotionLabel || '2x1' : null;

  const isNew = !hideNewBadge && isProductNew(product);

  // Prioridad única de etiqueta sobre la imagen: Sin stock > -XX% > Nuevo
  let singleBadge = null;
  if (isOutOfStock) {
    singleBadge = { text: 'Sin stock', variant: 'out' };
  } else if (discountPercent > 0) {
    singleBadge = { text: `-${discountPercent}%`, variant: 'discount' };
  } else if (isNew) {
    singleBadge = { text: 'Nuevo', variant: 'new' };
  }

  const aspectRatio = themeConfig.ui?.productImageAspect || '4/5';

  return (
    <article
      className="group relative flex flex-col"
      onMouseLeave={() => setHoveredColor(null)}
    >
      {/* Contenedor de imagen */}
      <div
        className="w-full bg-surface-placeholder rounded-[12px] overflow-hidden relative"
        style={{ aspectRatio }}
      >
        {imageUrl && !imgError ? (
          <img
            src={imageUrl}
            srcSet={resolvedImg?.srcSet}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            width="400"
            height="500"
            alt={`${product.name}${hoveredColor ? ` en color ${hoveredColor}` : ''}`}
            className="object-cover w-full h-full transition-transform duration-200 ease-out motion-safe:lg:group-hover:scale-[1.03]"
            onError={() => setImgError(true)}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <ProductPlaceholder
            categoryName={product.category?.name || themeConfig.brand.name}
          />
        )}

        {singleBadge && (
          <div className="absolute top-2.5 left-2.5 z-10 pointer-events-none">
            <Badge variant={singleBadge.variant}>{singleBadge.text}</Badge>
          </div>
        )}
      </div>

      {/* Información mínima: Nombre (link accesible de toda la tarjeta), 1 línea de precio, colores */}
      <div className="pt-2.5 space-y-1">
        <h3 className="text-sm font-medium text-content truncate leading-snug">
          <Link
            to={`/producto/${productId}`}
            className="after:absolute after:inset-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-[12px]"
          >
            {product.name}
          </Link>
        </h3>

        <div className="flex items-baseline flex-wrap gap-x-2">
          {hasMultiplePrices && (
            <span className="text-xs font-normal text-content-secondary">Desde</span>
          )}
          <span className="text-sm sm:text-base font-semibold text-content tabular-nums">
            {themeConfig.brand.currencySymbol}
            {priceFormatted}
          </span>

          {compareAtPrice != null && compareAtPrice > finalPrice && (
            <span className="text-xs text-content-secondary line-through tabular-nums">
              {themeConfig.brand.currencySymbol}
              {compareAtPrice.toLocaleString('es-AR')}
            </span>
          )}

          {promoInlineText && (
            <span className="text-xs font-medium text-brand-deep">
              {promoInlineText}
            </span>
          )}
        </div>

        {uniqueColors.length > 0 && (
          <div
            role="group"
            className="relative z-10 flex items-center gap-1.5 pt-0.5"
            aria-label={`${uniqueColors.length} colores disponibles`}
          >
            {uniqueColors.slice(0, 4).map((color) => {
              const isPreviewed = hoveredColor === color;
              return (
                <button
                  key={color}
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  title={color}
                  onMouseEnter={() => {
                    setImgError(false);
                    setHoveredColor(color);
                  }}
                  onClick={() => navigate(`/producto/${productId}`)}
                  className={`w-3.5 h-3.5 rounded-full inline-block shrink-0 transition-transform ${
                    isLightSwatch(color)
                      ? 'border border-border-strong'
                      : 'border border-black/15'
                  } ${isPreviewed ? 'ring-1 ring-brand ring-offset-1 scale-110' : ''}`}
                  style={{ background: getColorSwatchBackground(color) }}
                />
              );
            })}
            {uniqueColors.length > 4 && (
              <span className="text-xs text-content-secondary tabular-nums leading-none">
                +{uniqueColors.length - 4}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
};

export default ProductCard;
