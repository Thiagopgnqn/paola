import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import useCart from '../../hooks/useCart';
import Button from '../ui/Button';
import WholesaleNotice from './WholesaleNotice';
import { computeDisplaySavings } from '../../utils/wholesale';
import {
  FiTruck,
  FiTag,
  FiX,
  FiCheck,
  FiAlertCircle,
} from 'react-icons/fi';
import themeConfig from '../../config/theme';

const CartSummary = () => {
  const {
    items,
    cartCount,
    cartTotal,
    cartSubtotal,
    totalSavings,
    quote,
    quoteLoading,
    couponCode,
    couponError,
    couponSuccess,
    applyCoupon,
    removeCoupon,
    paymentMethod,
    setPaymentMethod,
    deliveryMethod,
    freeShippingThreshold,
    remainingForFreeShipping,
    freeShippingProgress,
    isFreeShipping,
    shippingCostEffective,
    isShippingCoordinated,
    transferDiscountPercent,
    transferDiscountEnabled,
    effectiveStoreSettings,
    hasStockIssues,
  } = useCart();

  const [inputCode, setInputCode] = useState(couponCode || '');
  const [couponExpanded, setCouponExpanded] = useState(Boolean(couponCode || couponError));

  useEffect(() => {
    if (couponCode || couponError) setCouponExpanded(true);
  }, [couponCode, couponError]);

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    if (inputCode.trim()) {
      applyCoupon(inputCode.trim());
    }
  };

  const totalFormatted = Number(cartTotal || 0).toLocaleString('es-AR');
  const subtotalFormatted = Number(quote?.subtotal ?? cartSubtotal ?? 0).toLocaleString('es-AR');
  const savingsInfo = computeDisplaySavings(quote);
  const displaySavings = quote
    ? savingsInfo.amount
    : Math.max(0, Number(totalSavings || 0) - (isFreeShipping ? 0 : 0));
  const savingsFormatted = Number(displaySavings || 0).toLocaleString('es-AR');
  const hideTransferDiscount = Boolean(
    quote?.wholesale?.applied &&
      !effectiveStoreSettings?.wholesale?.stackWithPaymentDiscount
  );

  return (
    <div className="bg-surface rounded-[12px] border border-border p-6 space-y-5">
      <h2 className="text-lg font-semibold text-content pb-3 border-b border-border">
        Resumen del pedido
      </h2>

      <WholesaleNotice items={items} quote={quote} />

      {/* Barra de envío gratis SOLO si existe un umbral configurado > 0 */}
      {freeShippingThreshold > 0 && (
        <div className="p-3.5 rounded-[10px] bg-surface-elevated border border-border space-y-2">
          <div className="flex items-center justify-between text-xs gap-2">
            <span className="font-medium text-content inline-flex items-center gap-1.5">
              <FiTruck className="text-content shrink-0" aria-hidden="true" />
              <span>
                {isFreeShipping
                  ? 'Tenés envío bonificado'
                  : `Te faltan $${remainingForFreeShipping.toLocaleString('es-AR')} para envío bonificado`}
              </span>
            </span>
            <span className="font-semibold text-content tabular-nums shrink-0">
              {freeShippingProgress}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden border border-border">
            <div
              className="h-full bg-brand transition-all duration-300 ease-out"
              style={{ width: `${freeShippingProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Desglose por método de pago SOLO si existe configurado descuento por transferencia */}
      {transferDiscountEnabled && (
        <div className="space-y-2">
          <span className="block text-sm font-medium text-content">
            Medio de pago estimado
          </span>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setPaymentMethod('TRANSFER')}
              aria-pressed={paymentMethod === 'TRANSFER'}
              className={`min-h-[44px] p-3 rounded-[10px] border text-left transition-colors ${
                paymentMethod === 'TRANSFER'
                  ? 'bg-surface-elevated border-brand text-content'
                  : 'bg-surface border-border-strong text-content-secondary hover:border-content'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-medium text-content">Transferencia</span>
                {!hideTransferDiscount && (
                  <span className="text-[11px] font-semibold text-brand-deep tabular-nums">
                    -{transferDiscountPercent}%
                  </span>
                )}
              </div>
              {hideTransferDiscount && (
                <span className="block text-[11px] text-content-secondary mt-0.5">
                  No aplica a precios mayoristas
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod('OTHER')}
              aria-pressed={paymentMethod === 'OTHER'}
              className={`min-h-[44px] p-3 rounded-[10px] border text-left transition-colors ${
                paymentMethod === 'OTHER'
                  ? 'bg-surface-elevated border-brand text-content'
                  : 'bg-surface border-border-strong text-content-secondary hover:border-content'
              }`}
            >
              <span className="font-medium text-content block">Otro medio</span>
            </button>
          </div>
        </div>
      )}

      {/* Cupón colapsado por defecto */}
      <div className="pt-2 border-t border-border space-y-2">
        {quote?.coupon ? (
          <div className="flex items-center justify-between p-2.5 rounded-[10px] bg-status-success-bg border border-status-success-border text-xs">
            <div className="flex items-center gap-2">
              <FiTag className="text-status-success" aria-hidden="true" />
              <span className="font-mono font-semibold text-content">
                {quote.coupon.code}
              </span>
              <span className="text-status-success font-medium tabular-nums">
                (-{themeConfig.brand.currencySymbol}
                {Number(quote.coupon.discount || 0).toLocaleString('es-AR')})
              </span>
            </div>
            <button
              type="button"
              onClick={removeCoupon}
              className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-content-secondary hover:text-status-error"
              aria-label="Quitar cupón"
            >
              <FiX size={15} />
            </button>
          </div>
        ) : !couponExpanded ? (
          <button
            type="button"
            onClick={() => setCouponExpanded(true)}
            className="min-h-[44px] inline-flex items-center text-xs font-medium text-content underline underline-offset-4 hover:text-brand-deep"
          >
            ¿Tenés un cupón?
          </button>
        ) : (
          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
              placeholder="Código de cupón"
              aria-label="Código de cupón"
              className="flex-1 min-h-[44px] px-3 bg-surface border border-border-strong rounded-[10px] text-xs text-content placeholder:text-content-secondary font-mono uppercase focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
            />
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              disabled={quoteLoading || !inputCode.trim()}
            >
              {quoteLoading ? 'Validando...' : 'Aplicar'}
            </Button>
          </form>
        )}

        {couponError && (
          <div className="flex items-center gap-1.5 text-xs text-status-error">
            <FiAlertCircle size={13} className="shrink-0" />
            <span>{couponError}</span>
          </div>
        )}

        {couponSuccess && !couponError && (
          <div className="flex items-center gap-1.5 text-xs text-status-success">
            <FiCheck size={13} className="shrink-0" />
            <span>{couponSuccess}</span>
          </div>
        )}
      </div>

      {/* Desglose limpio */}
      <dl className="pt-3 border-t border-border space-y-2.5 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-content-secondary">
            Subtotal ({cartCount} {cartCount === 1 ? 'par' : 'pares'})
          </dt>
          <dd className="font-medium text-content tabular-nums">
            {themeConfig.brand.currencySymbol}
            {subtotalFormatted}
          </dd>
        </div>

        {quote?.itemDiscountsTotal > 0 && (
          <div className="flex items-center justify-between text-status-success">
            <dt>Descuentos en productos</dt>
            <dd className="font-medium tabular-nums">
              -{themeConfig.brand.currencySymbol}
              {Number(quote.itemDiscountsTotal).toLocaleString('es-AR')}
            </dd>
          </div>
        )}

        {Array.isArray(quote?.appliedPromotions) &&
          quote.appliedPromotions.map((promo) => (
            <div
              key={promo.id || promo.name}
              className="flex items-center justify-between text-status-success"
            >
              <dt className="truncate pr-2">{promo.name}</dt>
              <dd className="font-medium whitespace-nowrap tabular-nums">
                -{themeConfig.brand.currencySymbol}
                {Number(promo.discount).toLocaleString('es-AR')}
              </dd>
            </div>
          ))}

        {quote?.couponDiscount > 0 && (
          <div className="flex items-center justify-between text-status-success">
            <dt>Cupón ({quote.coupon?.code})</dt>
            <dd className="font-medium tabular-nums">
              -{themeConfig.brand.currencySymbol}
              {Number(quote.couponDiscount).toLocaleString('es-AR')}
            </dd>
          </div>
        )}

        {quote?.paymentMethodDiscount > 0 && (
          <div className="flex items-center justify-between text-status-success">
            <dt>Descuento por transferencia ({transferDiscountPercent}%)</dt>
            <dd className="font-medium tabular-nums">
              -{themeConfig.brand.currencySymbol}
              {Number(quote.paymentMethodDiscount).toLocaleString('es-AR')}
            </dd>
          </div>
        )}

        <div className="flex items-center justify-between">
          <dt className="text-content-secondary">Envío</dt>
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

        <div className="pt-3 flex items-baseline justify-between border-t border-border">
          <dt className="text-base font-semibold text-content">Total</dt>
          <dd className="text-2xl font-semibold text-content tabular-nums">
            {themeConfig.brand.currencySymbol}
            {totalFormatted}
          </dd>
        </div>
      </dl>

      {displaySavings > 0 && (
        <p className="text-xs text-status-success font-medium tabular-nums">
          {savingsInfo.hasWholesaleLines
            ? `Ahorro vs. precio minorista: ${themeConfig.brand.currencySymbol}${savingsFormatted}`
            : `Ahorrás ${themeConfig.brand.currencySymbol}${savingsFormatted} en este pedido`}
        </p>
      )}

      {hasStockIssues && (
        <p className="text-xs text-status-error font-medium">
          Ajustá los ítems marcados antes de finalizar el pedido.
        </p>
      )}

      <div className="space-y-2 pt-1">
        <Link to="/checkout" className="block w-full">
          <Button
            fullWidth
            variant="primary"
            size="lg"
            disabled={hasStockIssues}
            className="min-h-[48px]"
          >
            Finalizar pedido
          </Button>
        </Link>

        <div className="text-center">
          <Link
            to="/catalogo"
            className="min-h-[44px] inline-flex items-center text-xs font-medium text-content-secondary underline underline-offset-4 hover:text-content"
          >
            Seguir comprando
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CartSummary;
