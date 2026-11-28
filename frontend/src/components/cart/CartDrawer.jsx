import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import useCart from '../../hooks/useCart';
import CartItem from './CartItem';
import WholesaleNotice from './WholesaleNotice';
import Button from '../ui/Button';
import themeConfig from '../../config/theme';
import { FiX, FiTag, FiAlertCircle } from 'react-icons/fi';

const CartDrawer = ({ isOpen, onClose }) => {
  const {
    items,
    cartCount,
    cartSubtotal,
    cartTotal,
    quote,
    quoteLoading,
    couponCode,
    couponError,
    couponSuccess,
    applyCoupon,
    removeCoupon,
    hasStockIssues,
  } = useCart();

  const dialogRef = useRef(null);
  const [couponExpanded, setCouponExpanded] = useState(Boolean(couponCode));
  const [inputCode, setInputCode] = useState(couponCode || '');

  useEffect(() => {
    if (couponCode || couponError) setCouponExpanded(true);
  }, [couponCode, couponError]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleBackdropClick = (e) => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    if (inputCode.trim()) {
      applyCoupon(inputCode.trim());
    }
  };

  const subtotalFormatted = Number(quote?.subtotal ?? cartSubtotal ?? 0).toLocaleString('es-AR');

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={handleBackdropClick}
      aria-labelledby="cart-drawer-title"
      className="p-0 m-0 ml-auto mr-0 h-full max-h-none w-full sm:w-[420px] max-w-full bg-canvas text-content border-l border-border shadow-overlay backdrop:bg-content/45 backdrop:backdrop-blur-[2px] open:flex flex-col"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-border flex items-center justify-between bg-surface shrink-0">
        <div className="flex items-baseline gap-2">
          <h2 id="cart-drawer-title" className="text-base font-semibold text-content">
            Tu carrito
          </h2>
          {cartCount > 0 && (
            <span className="text-xs text-content-secondary tabular-nums">
              ({cartCount} {cartCount === 1 ? 'par' : 'pares'})
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center rounded-[10px] text-content-secondary hover:text-content hover:bg-surface-hover transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          aria-label="Cerrar carrito"
        >
          <FiX size={20} />
        </button>
      </div>

      {/* Lista de productos o estado vacío */}
      <div className="flex-1 overflow-y-auto px-5 py-2">
        {items.length === 0 ? (
          <div className="py-16 px-4 text-center flex flex-col items-center">
            <div className="w-14 h-14 mb-4 rounded-full bg-surface-placeholder flex items-center justify-center text-content-secondary">
              <svg
                viewBox="0 0 48 48"
                fill="none"
                className="w-7 h-7 stroke-current"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path d="M12 16h24l-2 22a3 3 0 01-3 3H17a3 3 0 01-3-3l-2-22z" />
                <path d="M18 16v-3a6 6 0 0112 0v3" />
              </svg>
            </div>
            <h3 className="text-base font-semibold text-content mb-1">
              Tu carrito está vacío
            </h3>
            <p className="text-sm text-content-secondary mb-6 max-w-xs">
              Sumá tus pares favoritos para armar tu pedido.
            </p>
            <Link to="/catalogo?sort=newest" onClick={onClose}>
              <Button variant="primary" size="md">
                Ver novedades
              </Button>
            </Link>
          </div>
        ) : (
          <div>
            {items.map((item) => (
              <CartItem
                key={item.key || `${item.product._id || item.product.id}__${item.variant?.id || 'base'}`}
                item={item}
                onNavigate={onClose}
              />
            ))}
          </div>
        )}
      </div>

      {/* Pie fijo */}
      {items.length > 0 && (
        <div className="border-t border-border p-5 bg-surface space-y-3.5 shrink-0">
          <WholesaleNotice items={items} quote={quote} compact />

          {/* Cupón colapsado */}
          <div>
            {quote?.coupon ? (
              <div className="flex items-center justify-between px-3 py-2 rounded-[10px] bg-status-success-bg border border-status-success-border text-xs">
                <span className="inline-flex items-center gap-1.5 text-content font-medium">
                  <FiTag className="text-status-success" aria-hidden="true" />
                  <span className="font-mono">{quote.coupon.code}</span>
                  <span className="text-status-success tabular-nums">
                    (-{themeConfig.brand.currencySymbol}
                    {Number(quote.coupon.discount || 0).toLocaleString('es-AR')})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-content-secondary hover:text-status-error p-1"
                  aria-label="Quitar cupón"
                >
                  <FiX size={14} />
                </button>
              </div>
            ) : !couponExpanded ? (
              <button
                type="button"
                onClick={() => setCouponExpanded(true)}
                className="min-h-[36px] text-xs font-medium text-content-secondary underline underline-offset-4 hover:text-content transition-colors"
              >
                ¿Tenés un cupón?
              </button>
            ) : (
              <div className="space-y-1.5">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                    placeholder="Código de cupón"
                    aria-label="Código de cupón"
                    className="flex-1 min-h-[44px] px-3 rounded-[10px] border border-border-strong bg-surface text-xs text-content font-mono uppercase focus:outline-none focus:border-brand"
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    size="sm"
                    disabled={quoteLoading || !inputCode.trim()}
                  >
                    Aplicar
                  </Button>
                </form>
                {couponError && (
                  <p className="text-xs text-status-error flex items-center gap-1">
                    <FiAlertCircle size={12} />
                    <span>{couponError}</span>
                  </p>
                )}
                {couponSuccess && !couponError && (
                  <p className="text-xs text-status-success">{couponSuccess}</p>
                )}
              </div>
            )}
          </div>

          {/* Subtotal */}
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-content-secondary">Subtotal</span>
            <div className="text-right">
              <span className="text-lg font-semibold text-content tabular-nums">
                {themeConfig.brand.currencySymbol}
                {subtotalFormatted}
              </span>
              {cartTotal < cartSubtotal && (
                <p className="text-xs text-status-success tabular-nums">
                  Total estimado: {themeConfig.brand.currencySymbol}
                  {Number(cartTotal).toLocaleString('es-AR')}
                </p>
              )}
            </div>
          </div>

          <Link to="/checkout" onClick={onClose} className="block w-full">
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

          <div className="flex items-center justify-between text-xs pt-0.5">
            <Link
              to="/carrito"
              onClick={onClose}
              className="min-h-[44px] inline-flex items-center font-medium text-content underline underline-offset-4 hover:text-brand-deep"
            >
              Ver carrito completo
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] inline-flex items-center text-content-secondary underline underline-offset-4 hover:text-content"
            >
              Seguir comprando
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
};

export default CartDrawer;
