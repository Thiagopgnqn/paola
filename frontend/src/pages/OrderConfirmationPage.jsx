import React, { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiCheckCircle } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import Button from '../components/ui/Button';
import themeConfig from '../config/theme';
import useSEO from '../hooks/useSEO';
import { formatOrderLabel } from '../utils/orderNumber';
import {
  isOrderWholesale,
  isOrderItemWholesale,
  getOrderTotalPairs,
} from '../utils/wholesale';

const OrderConfirmationPage = () => {
  const location = useLocation();

  const confirmation = useMemo(() => {
    if (location.state?.order) return location.state;
    try {
      const saved = sessionStorage.getItem('paola_last_order');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }, [location.state]);

  useSEO({
    title: `Pedido enviado | ${themeConfig.brand.name}`,
    description: `Confirmación de pedido en ${themeConfig.brand.name}.`,
    noindex: true,
  });

  const order = confirmation?.order || null;
  const whatsappLink = confirmation?.whatsappLink || order?.whatsappLink || '';
  const orderNumberLabel = order ? formatOrderLabel(order) : null;

  return (
    <div className="bg-canvas min-h-[70vh] py-12 sm:py-16">
      <div className="max-w-xl mx-auto px-4 sm:px-6">
        <div className="bg-surface rounded-[12px] border border-border p-6 sm:p-8 text-center space-y-6">
          <div className="mx-auto w-14 h-14 rounded-full bg-status-success-bg text-status-success border border-status-success-border flex items-center justify-center">
            <FiCheckCircle size={28} aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-[32px] font-semibold text-content">
              ¡Pedido enviado!
            </h1>
            {orderNumberLabel && (
              <p className="text-sm font-mono font-semibold text-content">
                {orderNumberLabel}
              </p>
            )}
            <p className="text-sm text-content-secondary">
              {themeConfig.brand.shortName} lo confirma con vos por WhatsApp
            </p>
          </div>

          {themeConfig.contact.isWhatsAppTestMode && (
            <div className="p-3 rounded-[10px] bg-status-warning-bg border border-status-warning-border text-status-warning text-xs">
              Modo demo: enlace dirigido al número ficticio de prueba ({themeConfig.contact.whatsappTestNumber}).
            </div>
          )}

          {/* Resumen del pedido */}
          {order && Array.isArray(order.items) && order.items.length > 0 && (
            <div className="text-left border-t border-b border-border py-4 space-y-3">
              <div className="space-y-1.5">
                <h2 className="text-sm font-semibold text-content">Resumen del pedido</h2>
                {isOrderWholesale(order) && (
                  <div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-elevated border border-border text-content tabular-nums whitespace-nowrap">
                      Compra mayorista ({getOrderTotalPairs(order)}{' '}
                      {getOrderTotalPairs(order) === 1 ? 'par' : 'pares'})
                    </span>
                  </div>
                )}
              </div>
              <ul className="space-y-2 text-sm">
                {order.items.map((item, idx) => {
                  const wholesaleItem = isOrderItemWholesale(item);
                  const unitVal = Number(item.unitPrice ?? item.price ?? 0);
                  return (
                    <li
                      key={item.id || idx}
                      className="flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-content font-medium truncate">
                          {item.quantity}× {item.product?.name || item.name || 'Calzado'}
                        </p>
                        {item.variantDescription && (
                          <p className="text-xs text-content-secondary">
                            {item.variantDescription}
                          </p>
                        )}
                        {wholesaleItem && (
                          <p className="text-xs text-content-secondary tabular-nums">
                            Mayorista {themeConfig.brand.currencySymbol}
                            {unitVal.toLocaleString('es-AR')} c/u
                          </p>
                        )}
                      </div>
                      <span className="font-semibold text-content tabular-nums shrink-0">
                        {themeConfig.brand.currencySymbol}
                        {Number(
                          item.subtotal ?? unitVal * Number(item.quantity || 1)
                        ).toLocaleString('es-AR')}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <div className="pt-2 border-t border-border flex items-baseline justify-between">
                <span className="text-sm font-semibold text-content">Total</span>
                <span className="text-xl font-semibold text-content tabular-nums">
                  {themeConfig.brand.currencySymbol}
                  {Number(order.total || 0).toLocaleString('es-AR')}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3">
            {whatsappLink && (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full"
              >
                <Button variant="primary" size="lg" fullWidth className="min-h-[48px]">
                  <FaWhatsapp size={18} className="mr-2" aria-hidden="true" />
                  <span>Si WhatsApp no se abrió, tocá acá</span>
                </Button>
              </a>
            )}

            <Link to="/catalogo" className="block w-full">
              <Button variant="secondary" size="md" fullWidth className="min-h-[44px]">
                Seguir comprando
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmationPage;
