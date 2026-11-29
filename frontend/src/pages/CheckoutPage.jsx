import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useCart from '../hooks/useCart';
import CheckoutForm from '../components/checkout/CheckoutForm';
import ProductPlaceholder from '../components/ui/ProductPlaceholder';
import WholesaleNotice from '../components/cart/WholesaleNotice';
import { computeDisplaySavings } from '../utils/wholesale';
import { trackInitiateCheckout } from '../utils/metaPixel';
import { resolveProductImage } from '../utils/productImages';
import { FiChevronDown, FiLock, FiAlertCircle } from 'react-icons/fi';
import themeConfig from '../config/theme';
import useSEO from '../hooks/useSEO';

const OrderSummaryContent = ({
  items,
  cartCount,
  cartSubtotal,
  cartTotal,
  quote,
  couponError,
  totalSavings,
  transferDiscountPercent,
  deliveryMethod,
  isFreeShipping,
  shippingCostEffective,
  isShippingCoordinated,
}) => {

  return (
    <div className="space-y-4">
      <WholesaleNotice items={items} quote={quote} />

      <ul className="divide-y divide-border max-h-72 overflow-y-auto pr-1">
        {items.map((item) => {
          const prodId = item.product.id || item.product._id;
          const varId = item.variant?.id || null;
          const quotedItem = (quote?.items || []).find((qi) => {
            const pMatch = String(qi.productId) === String(prodId);
            const vMatch = varId ? String(qi.variantId) === String(varId) : !qi.variantId;
            return pMatch && vMatch;
          });
          const baseUnitPrice =
            item.variant?.price != null
              ? Number(item.variant.price)
              : Number(item.product.price || 0);
          const effectiveUnitPrice = quotedItem ? Number(quotedItem.unitPrice) : baseUnitPrice;
          const listUnitPrice = quotedItem?.listUnitPrice ?? quotedItem?.originalUnitPrice ?? baseUnitPrice;
          const isWholesale = quotedItem?.pricingSource === 'WHOLESALE';
          const colorSizeText = item.variant
            ? [
                item.variant.color,
                item.variant.size ? `Talle ${item.variant.size}` : null,
              ]
                .filter(Boolean)
                .join(' · ')
            : item.variantDescription || '';
          const resolvedImg = resolveProductImage(item.product, item.variant);
          const thumbUrl = resolvedImg?.thumb || resolvedImg?.main || null;

          return (
            <li
              key={item.key || `${item.product._id || item.product.id}__${item.variant?.id || 'base'}`}
              className="py-3 flex items-center gap-3"
            >
              <div className="w-12 h-12 min-w-[48px] min-h-[48px] shrink-0 bg-surface-placeholder rounded-[8px] overflow-hidden flex items-center justify-center">
                {thumbUrl ? (
                  <img
                    src={thumbUrl}
                    srcSet={resolvedImg?.srcSet}
                    sizes="48px"
                    width="48"
                    height="48"
                    loading="eager"
                    decoding="async"
                    alt={`${item.product.name}${colorSizeText ? ` (${colorSizeText})` : ''}`}
                    className="block h-full w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <ProductPlaceholder size="sm" showLabel={false} />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-content truncate">{item.product.name}</p>
                <p className="text-xs text-content-secondary truncate">
                  {[colorSizeText, `${item.quantity} ${item.quantity === 1 ? 'par' : 'pares'}`]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {isWholesale && (
                  <p className="text-[11px] text-content-secondary tabular-nums truncate">
                    <span className="font-medium text-content">
                      Mayorista {themeConfig.brand.currencySymbol}
                      {effectiveUnitPrice.toLocaleString('es-AR')} c/u
                    </span>
                    {listUnitPrice > effectiveUnitPrice && (
                      <span>
                        {' '}
                        · Minorista {themeConfig.brand.currencySymbol}
                        {Number(listUnitPrice).toLocaleString('es-AR')}
                      </span>
                    )}
                  </p>
                )}
              </div>
              <p className="text-sm font-semibold text-content tabular-nums shrink-0">
                {themeConfig.brand.currencySymbol}
                {(effectiveUnitPrice * item.quantity).toLocaleString('es-AR')}
              </p>
            </li>
          );
        })}
      </ul>

      {couponError && (
        <div className="flex items-center gap-1.5 text-xs text-status-error">
          <FiAlertCircle size={13} className="shrink-0" />
          <span>{couponError}</span>
        </div>
      )}

      <dl className="pt-4 border-t border-border space-y-2 text-sm">
        <div className="flex justify-between text-content-secondary">
          <dt>
            Subtotal ({cartCount} {cartCount === 1 ? 'par' : 'pares'})
          </dt>
          <dd className="font-medium text-content tabular-nums">
            {themeConfig.brand.currencySymbol}
            {Number(quote?.subtotal ?? cartSubtotal ?? 0).toLocaleString('es-AR')}
          </dd>
        </div>

        {quote?.itemDiscountsTotal > 0 && (
          <div className="flex justify-between text-status-success">
            <dt>Descuentos en productos</dt>
            <dd className="font-medium tabular-nums">
              -{themeConfig.brand.currencySymbol}
              {Number(quote.itemDiscountsTotal).toLocaleString('es-AR')}
            </dd>
          </div>
        )}

        {Array.isArray(quote?.appliedPromotions) &&
          quote.appliedPromotions.map((p) => (
            <div key={p.id || p.name} className="flex justify-between text-status-success">
              <dt className="truncate pr-2">{p.name}</dt>
              <dd className="font-medium whitespace-nowrap tabular-nums">
                -{themeConfig.brand.currencySymbol}
                {Number(p.discount).toLocaleString('es-AR')}
              </dd>
            </div>
          ))}

        {quote?.couponDiscount > 0 && (
          <div className="flex justify-between text-status-success">
            <dt>Cupón ({quote.coupon?.code})</dt>
            <dd className="font-medium tabular-nums">
              -{themeConfig.brand.currencySymbol}
              {Number(quote.couponDiscount).toLocaleString('es-AR')}
            </dd>
          </div>
        )}

        {quote?.paymentMethodDiscount > 0 && (
          <div className="flex justify-between text-status-success">
            <dt>Descuento transferencia ({transferDiscountPercent}%)</dt>
            <dd className="font-medium tabular-nums">
              -{themeConfig.brand.currencySymbol}
              {Number(quote.paymentMethodDiscount).toLocaleString('es-AR')}
            </dd>
          </div>
        )}

        <div className="flex justify-between text-content-secondary">
          <dt>Envío</dt>
          <dd className="font-medium text-content tabular-nums">
            {deliveryMethod === 'PICKUP' ? (
              <span className="text-status-success">Sin costo (retiro)</span>
            ) : isFreeShipping ? (
              <span className="text-status-success">Gratis</span>
            ) : isShippingCoordinated || shippingCostEffective == null ? (
              'A coordinar'
            ) : (
              `${themeConfig.brand.currencySymbol}${Number(shippingCostEffective).toLocaleString('es-AR')}`
            )}
          </dd>
        </div>

        <div className="pt-3 border-t border-border flex items-baseline justify-between">
          <dt className="text-base font-semibold text-content">Total</dt>
          <dd className="text-2xl font-semibold text-content tabular-nums">
            {themeConfig.brand.currencySymbol}
            {Number(quote?.total ?? cartTotal ?? 0).toLocaleString('es-AR')}
          </dd>
        </div>
      </dl>

      {(() => {
        const savingsInfo = computeDisplaySavings(quote);
        const displaySavings = quote ? savingsInfo.amount : Number(totalSavings || 0);
        if (!(displaySavings > 0)) return null;
        return (
          <p className="text-xs text-status-success font-medium tabular-nums">
            {savingsInfo.hasWholesaleLines
              ? `Ahorro vs. precio minorista: ${themeConfig.brand.currencySymbol}${Number(displaySavings).toLocaleString('es-AR')}`
              : `Ahorrás ${themeConfig.brand.currencySymbol}${Number(displaySavings).toLocaleString('es-AR')} en este pedido`}
          </p>
        );
      })()}
    </div>
  );
};

const CheckoutPage = () => {
  const {
    items,
    cartTotal,
    cartSubtotal,
    cartCount,
    quote,
    couponError,
    totalSavings,
    transferDiscountPercent,
    deliveryMethod,
    isFreeShipping,
    shippingCostEffective,
    isShippingCoordinated,
  } = useCart();
  const [orderCompleted, setOrderCompleted] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const navigate = useNavigate();

  useSEO({
    title: `Finalizar pedido | ${themeConfig.brand.name}`,
    description: `Completá tus datos para enviar tu pedido a ${themeConfig.brand.name} por WhatsApp.`,
  });

  useEffect(() => {
    if (items.length === 0 && !orderCompleted) {
      navigate('/carrito');
      return;
    }
    if (items.length > 0) {
      trackInitiateCheckout({ items, total: cartTotal });
    }
  }, [items.length, orderCompleted, navigate]);

  if (items.length === 0 && !orderCompleted) return null;

  const formattedTotal = Number(quote?.total ?? cartTotal ?? 0).toLocaleString('es-AR');

  return (
    <div className="bg-canvas min-h-[75vh] py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Encabezado limpio */}
        <div className="mb-8 pb-4 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h1 className="text-2xl sm:text-[32px] font-semibold text-content">
            Finalizar pedido
          </h1>
          <p className="inline-flex items-center gap-1.5 text-xs text-content-secondary">
            <FiLock size={14} aria-hidden="true" />
            <span>Coordinación directa por WhatsApp</span>
          </p>
        </div>

        {/* Mobile: resumen colapsable arriba */}
        <div className="lg:hidden mb-6 bg-surface rounded-[12px] border border-border overflow-hidden">
          <button
            type="button"
            onClick={() => setMobileSummaryOpen((prev) => !prev)}
            aria-expanded={mobileSummaryOpen}
            className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between text-sm font-medium text-content"
          >
            <span className="inline-flex items-center gap-2">
              <span>Ver resumen</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold tabular-nums">
                {themeConfig.brand.currencySymbol}
                {formattedTotal}
              </span>
            </span>
            <FiChevronDown
              size={18}
              className={`text-content-secondary transition-transform duration-150 ${
                mobileSummaryOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {mobileSummaryOpen && (
            <div className="px-4 pb-4 pt-3 border-t border-border space-y-3">
              <div className="flex justify-end">
                <Link
                  to="/carrito"
                  className="text-xs font-medium text-content underline underline-offset-4 hover:text-brand-deep"
                >
                  Editar carrito
                </Link>
              </div>
              <OrderSummaryContent
                items={items}
                cartCount={cartCount}
                cartSubtotal={cartSubtotal}
                cartTotal={cartTotal}
                quote={quote}
                couponError={couponError}
                totalSavings={totalSavings}
                transferDiscountPercent={transferDiscountPercent}
                deliveryMethod={deliveryMethod}
                isFreeShipping={isFreeShipping}
                shippingCostEffective={shippingCostEffective}
                isShippingCoordinated={isShippingCoordinated}
              />
            </div>
          )}
        </div>

        {/* Desktop: 60% formulario / 40% resumen sticky */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,60%)_minmax(0,40%)] gap-8 lg:gap-10 items-start">
          <div>
            <CheckoutForm onOrderSuccess={() => setOrderCompleted(true)} />
          </div>

          <aside className="hidden lg:block lg:sticky lg:top-16" aria-label="Resumen del pedido">
            <div className="bg-surface rounded-[12px] p-6 border border-border">
              <div className="flex items-center justify-between gap-3 pb-3 mb-2 border-b border-border">
                <h2 className="text-lg font-semibold text-content">
                  Resumen del pedido
                </h2>
                <Link
                  to="/carrito"
                  className="min-h-[36px] inline-flex items-center text-xs font-medium text-content underline underline-offset-4 hover:text-brand-deep shrink-0"
                >
                  Editar carrito
                </Link>
              </div>
              <OrderSummaryContent
                items={items}
                cartCount={cartCount}
                cartSubtotal={cartSubtotal}
                cartTotal={cartTotal}
                quote={quote}
                couponError={couponError}
                totalSavings={totalSavings}
                transferDiscountPercent={transferDiscountPercent}
                deliveryMethod={deliveryMethod}
                isFreeShipping={isFreeShipping}
                shippingCostEffective={shippingCostEffective}
                isShippingCoordinated={isShippingCoordinated}
              />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
