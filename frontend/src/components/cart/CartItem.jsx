import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiTrash2, FiPlus, FiMinus, FiAlertCircle } from 'react-icons/fi';
import useCart from '../../hooks/useCart';
import themeConfig from '../../config/theme';
import ProductPlaceholder from '../ui/ProductPlaceholder';
import { getCartItemKey } from '../../context/CartContext';
import { resolveProductImage } from '../../utils/productImages';

const CartItem = ({ item, onNavigate }) => {
  const {
    updateQuantity,
    removeFromCart,
    adjustItemToAvailableStock,
    stockIssues,
    quote,
  } = useCart();
  const { product, variant, quantity } = item;
  const [imgError, setImgError] = useState(false);

  const productId = product._id || product.id;
  const variantId = variant?.id || null;
  const itemKey = item.key || getCartItemKey(productId, variantId);
  const stockIssue = stockIssues?.[itemKey] || null;
  const maxStock = variant ? Number(variant.stock ?? 0) : Number(product.stock ?? 0);

  const colorSizeText = variant
    ? [variant.color, variant.size ? `Talle ${variant.size}` : null]
        .filter(Boolean)
        .join(' · ')
    : item.variantDescription || '';

  const resolvedImg = resolveProductImage(product, variant);
  const imageUrl = resolvedImg?.thumb || resolvedImg?.main || null;

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  const quotedItem = (quote?.items || []).find((qi) => {
    const pMatch = String(qi.productId) === String(productId);
    const vMatch = variantId ? String(qi.variantId) === String(variantId) : !qi.variantId;
    return pMatch && vMatch;
  });

  const baseUnitPrice =
    variant?.price != null ? Number(variant.price) : Number(product.price || 0);
  const effectiveUnitPrice = quotedItem ? quotedItem.unitPrice : baseUnitPrice;
  const originalUnitPrice = quotedItem ? quotedItem.originalUnitPrice : baseUnitPrice;
  const listUnitPrice = quotedItem?.listUnitPrice ?? originalUnitPrice;
  const pricingSource = quotedItem?.pricingSource || 'LIST';
  const isWholesale = pricingSource === 'WHOLESALE';
  const discountPerUnit = quotedItem
    ? quotedItem.discountAmount
    : Math.max(0, originalUnitPrice - effectiveUnitPrice);

  const itemSubtotal = (effectiveUnitPrice * quantity).toLocaleString('es-AR');
  const totalItemSavings = Math.round(discountPerUnit * quantity);

  const handleIncrease = () => {
    if (quantity < maxStock) {
      updateQuantity(productId, quantity + 1, variantId);
    }
  };

  const handleDecrease = () => {
    if (quantity > 1) {
      updateQuantity(productId, quantity - 1, variantId);
    } else {
      removeFromCart(productId, variantId);
    }
  };

  return (
    <div className="py-4 border-b border-border last:border-b-0 space-y-2">
      <div className="flex gap-3.5 items-start">
        {/* Miniatura 72px */}
        <Link
          to={`/producto/${productId}`}
          onClick={onNavigate}
          className="w-[72px] h-[72px] min-w-[72px] min-h-[72px] shrink-0 overflow-hidden rounded-[10px] bg-surface-placeholder flex items-center justify-center"
        >
          {imageUrl && !imgError ? (
            <img
              src={imageUrl}
              srcSet={resolvedImg?.srcSet}
              sizes="72px"
              width="72"
              height="72"
              loading="eager"
              decoding="async"
              alt={`${product.name}${colorSizeText ? ` (${colorSizeText})` : ''}`}
              className="block h-full w-full object-cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <ProductPlaceholder
              size="sm"
              showLabel={false}
              categoryName={product.category?.name || ''}
            />
          )}
        </Link>

        {/* Info y controles */}
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-medium text-content truncate leading-snug">
                <Link
                  to={`/producto/${productId}`}
                  onClick={onNavigate}
                  className="hover:text-brand-deep transition-colors"
                >
                  {product.name}
                </Link>
              </h3>
              {colorSizeText && (
                <p className="text-xs text-content-secondary mt-0.5 truncate">
                  {colorSizeText}
                </p>
              )}
              {isWholesale && (
                <p className="text-xs mt-0.5 tabular-nums flex flex-wrap items-baseline gap-x-2">
                  <span className="font-medium text-content">
                    Mayorista {themeConfig.brand.currencySymbol}
                    {Number(effectiveUnitPrice).toLocaleString('es-AR')} c/u
                  </span>
                  {listUnitPrice > effectiveUnitPrice && (
                    <span className="text-content-secondary">
                      Minorista {themeConfig.brand.currencySymbol}
                      {Number(listUnitPrice).toLocaleString('es-AR')}
                    </span>
                  )}
                </p>
              )}
              {totalItemSavings > 0 && (
                <p className="text-xs text-status-success font-medium mt-0.5 truncate tabular-nums">
                  Ahorrás {themeConfig.brand.currencySymbol}
                  {totalItemSavings.toLocaleString('es-AR')}
                  {quotedItem?.promotionLabel || quotedItem?.promotionName
                    ? ` · ${quotedItem.promotionLabel || quotedItem.promotionName}`
                    : ''}
                </p>
              )}
            </div>

            <div className="text-right shrink-0">
              <p className="text-sm font-semibold text-content tabular-nums">
                {themeConfig.brand.currencySymbol}
                {itemSubtotal}
              </p>
            </div>
          </div>

          {/* Stepper 44px y Quitar */}
          <div className="flex items-center justify-between mt-2.5">
            <div className="inline-flex items-center border border-border-strong rounded-[10px] bg-surface">
              <button
                type="button"
                onClick={handleDecrease}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-content hover:bg-surface-hover rounded-l-[10px] transition-colors"
                aria-label={`Disminuir cantidad de ${product.name}`}
              >
                <FiMinus size={13} />
              </button>
              <span className="min-w-[28px] text-center text-xs font-semibold text-content tabular-nums select-none">
                {quantity}
              </span>
              <button
                type="button"
                onClick={handleIncrease}
                disabled={quantity >= maxStock}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-content hover:bg-surface-hover disabled:opacity-30 rounded-r-[10px] transition-colors"
                aria-label={`Aumentar cantidad de ${product.name}`}
              >
                <FiPlus size={13} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => removeFromCart(productId, variantId)}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-content-secondary hover:text-status-error rounded-[10px] transition-colors"
              aria-label={`Quitar ${product.name} del carrito`}
              title="Quitar"
            >
              <FiTrash2 size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Aviso de stock insuficiente junto al ítem */}
      {stockIssue && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-status-error-bg border border-status-error-border text-xs text-status-error"
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <FiAlertCircle size={14} className="shrink-0" aria-hidden="true" />
            <span>
              {stockIssue.outOfStock
                ? 'Sin stock disponible para esta combinación.'
                : `Stock disponible: ${stockIssue.available} ${
                    stockIssue.available === 1 ? 'par' : 'pares'
                  }.`}
            </span>
          </span>
          {!stockIssue.outOfStock ? (
            <button
              type="button"
              onClick={() =>
                adjustItemToAvailableStock(productId, variantId, stockIssue.available)
              }
              className="font-semibold underline underline-offset-4 hover:opacity-80 py-1"
            >
              Ajustar cantidad
            </button>
          ) : (
            <button
              type="button"
              onClick={() => removeFromCart(productId, variantId)}
              className="font-semibold underline underline-offset-4 hover:opacity-80 py-1"
            >
              Quitar ítem
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default CartItem;
