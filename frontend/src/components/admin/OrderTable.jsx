import React, { useState, useEffect, useRef } from 'react';
import {
  FiMoreHorizontal,
  FiMessageCircle,
  FiEye,
  FiTruck,
  FiMapPin,
} from 'react-icons/fi';
import { formatOrderShort, formatOrderLabel } from '../../utils/orderNumber';
import { isOrderWholesale } from '../../utils/wholesale';

const cleanPhoneForWhatsApp = (rawPhone) => {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('54')) return digits;
  if (digits.startsWith('0')) return `549${digits.slice(1)}`;
  return `549${digits}`;
};

const STATUS_META = {
  PENDING: { label: 'Pendiente', dotClass: 'bg-status-warning' },
  CONFIRMED: { label: 'Confirmado', dotClass: 'bg-brand' },
  DELIVERED: { label: 'Entregado', dotClass: 'bg-status-success' },
  CANCELLED: { label: 'Cancelado', dotClass: 'bg-status-error' },
};

const OrderTable = ({ orders, onViewDetails, onStatusChange, compact = false }) => {
  const [openMenuId, setOpenMenuId] = useState(null);
  const menuContainerRef = useRef(null);

  useEffect(() => {
    if (!openMenuId) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    const handleOutside = (e) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      window.removeEventListener('keydown', handleEsc);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [openMenuId]);

  const buildQuickWhatsAppUrl = (order) => {
    const phone = cleanPhoneForWhatsApp(order.customerPhone || order.phone);
    if (!phone) return null;
    const orderLabel = formatOrderLabel(order);
    const customerName = order.customerName || order.name || 'Cliente';
    const total = Number(order.total || 0).toLocaleString('es-AR');
    const text = `Hola ${customerName}! Te escribimos de Paola Calzados por tu ${orderLabel} ($${total}).`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  };

  if (!orders || orders.length === 0) {
    return (
      <div className="p-10 text-center bg-surface rounded-[12px] border border-border text-content-secondary text-sm">
        No se encontraron pedidos con los criterios seleccionados.
      </div>
    );
  }

  const cellPad = compact ? 'px-2.5' : 'px-3';

  return (
    <div
      ref={menuContainerRef}
      tabIndex={0}
      role="region"
      aria-label="Tabla de pedidos"
      className="overflow-x-auto bg-surface rounded-[12px] border border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <table className="w-full divide-y divide-border text-sm">
        <thead className="bg-surface sticky top-0 z-10 border-b border-border">
          <tr>
            <th
              scope="col"
              className={`sticky left-0 z-20 bg-surface ${cellPad} py-3 text-left text-xs font-medium text-content-secondary whitespace-nowrap`}
            >
              Pedido
            </th>
            <th
              scope="col"
              className={`${cellPad} py-3 text-left text-xs font-medium text-content-secondary whitespace-nowrap`}
            >
              Cliente
            </th>
            {!compact && (
              <th
                scope="col"
                className="px-3 py-3 text-left text-xs font-medium text-content-secondary whitespace-nowrap"
              >
                Entrega
              </th>
            )}
            <th
              scope="col"
              className={`${cellPad} py-3 text-left text-xs font-medium text-content-secondary whitespace-nowrap`}
            >
              Total
            </th>
            <th
              scope="col"
              className={`${cellPad} py-3 text-left text-xs font-medium text-content-secondary whitespace-nowrap`}
            >
              Estado
            </th>
            <th
              scope="col"
              className={`${cellPad} py-3 text-right text-xs font-medium text-content-secondary whitespace-nowrap`}
            >
              Acciones
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {orders.map((order, idx) => {
            const orderId = order.id || order._id;
            const fallbackSeq = orders.length - idx;
            const orderShort = formatOrderShort(order, fallbackSeq);
            const orderLabel = formatOrderLabel(order, fallbackSeq);
            const customerName = order.customerName || order.name || 'Cliente';
            const customerPhone = order.customerPhone || order.phone || '';
            const totalFormatted = Number(order.total || 0).toLocaleString('es-AR');
            const waUrl = buildQuickWhatsAppUrl(order);
            const isPickup = order.deliveryMethod === 'PICKUP';
            const statusKey = (order.status || 'PENDING').toUpperCase();
            const statusMeta = STATUS_META[statusKey] || STATUS_META.PENDING;
            const isMenuOpen = openMenuId === orderId;
            const wholesaleOrder = isOrderWholesale(order);

            return (
              <tr
                key={orderId}
                onClick={() => onViewDetails(order)}
                className="group h-14 hover:bg-surface-hover/50 cursor-pointer transition-colors"
              >
                <td
                  title={`ID interno: ${orderId}`}
                  className={`sticky left-0 z-10 bg-surface group-hover:bg-surface-hover/50 ${cellPad} py-2 whitespace-nowrap transition-colors`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold text-content">
                      {orderShort}
                    </span>
                    {wholesaleOrder && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-surface-elevated border border-border-strong text-content">
                        Mayorista
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-content-secondary tabular-nums">
                    {new Date(order.createdAt).toLocaleDateString('es-AR')}
                  </div>
                </td>

                <td className={`${cellPad} py-2 whitespace-nowrap`}>
                  <div className="text-sm font-medium text-content truncate max-w-[130px] xl:max-w-[170px]">
                    {customerName}
                  </div>
                  {!compact && customerPhone && (
                    <div className="text-xs text-content-secondary font-mono truncate max-w-[130px] xl:max-w-[170px]">
                      {customerPhone}
                    </div>
                  )}
                </td>

                {!compact && (
                  <td className="px-3 py-2 whitespace-nowrap text-xs text-content-secondary">
                    <span className="inline-flex items-center gap-1.5 max-w-[140px] xl:max-w-[190px] min-w-0">
                      {isPickup ? (
                        <>
                          <FiMapPin size={13} className="shrink-0" aria-hidden="true" />
                          <span className="truncate">Retiro en local</span>
                        </>
                      ) : (
                        <>
                          <FiTruck size={13} className="shrink-0" aria-hidden="true" />
                          <span
                            className="truncate"
                            title={order.customerAddress || 'Envío a domicilio'}
                          >
                            {order.customerAddress || 'Envío'}
                          </span>
                        </>
                      )}
                    </span>
                  </td>
                )}

                <td className={`${cellPad} py-2 whitespace-nowrap text-sm font-semibold text-content tabular-nums`}>
                  ${totalFormatted}
                </td>

                <td
                  className={`${cellPad} py-2 whitespace-nowrap`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${statusMeta.dotClass}`}
                      aria-hidden="true"
                    />
                    {onStatusChange ? (
                      <select
                        value={statusKey}
                        onChange={(e) => onStatusChange(orderId, e.target.value)}
                        aria-label={`Cambiar estado del ${orderLabel}`}
                        className="min-h-[36px] pl-1 pr-6 py-1 rounded-[8px] border border-transparent hover:border-border-strong bg-transparent text-xs font-medium text-content focus:outline-none focus:border-brand cursor-pointer"
                      >
                        <option value="PENDING">Pendiente</option>
                        <option value="CONFIRMED">Confirmado</option>
                        <option value="DELIVERED">Entregado</option>
                        <option value="CANCELLED">Cancelado</option>
                      </select>
                    ) : (
                      <span className="text-xs font-medium text-content">
                        {statusMeta.label}
                      </span>
                    )}
                  </div>
                </td>

                <td
                  className={`${cellPad} py-2 whitespace-nowrap text-right`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center justify-end gap-0.5 relative">
                    <button
                      type="button"
                      onClick={() => onViewDetails(order)}
                      className="min-w-[44px] min-h-[44px] rounded-[10px] text-content hover:bg-surface-hover transition-colors inline-flex items-center justify-center"
                      aria-label={`Ver detalle del ${orderLabel}`}
                      title="Ver detalle"
                    >
                      <FiEye size={15} aria-hidden="true" />
                    </button>

                    {waUrl && (
                      <>
                        <button
                          type="button"
                          onClick={() => setOpenMenuId(isMenuOpen ? null : orderId)}
                          aria-expanded={isMenuOpen}
                          aria-label={`Más acciones para ${orderLabel}`}
                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[10px] text-content-secondary hover:text-content hover:bg-surface-hover transition-colors"
                        >
                          <FiMoreHorizontal size={16} />
                        </button>

                        {isMenuOpen && (
                          <div className="absolute right-0 top-11 w-48 rounded-[12px] bg-surface border border-border shadow-lifted py-1.5 z-30 text-left">
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => setOpenMenuId(null)}
                              className="min-h-[40px] px-3.5 py-2 flex items-center gap-2 text-xs text-content hover:bg-surface-hover transition-colors"
                            >
                              <FiMessageCircle size={14} aria-hidden="true" />
                              <span>Escribir por WhatsApp</span>
                            </a>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default OrderTable;
