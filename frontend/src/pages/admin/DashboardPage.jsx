import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import client from '../../api/client';
import OrderTable from '../../components/admin/OrderTable';
import Modal from '../../components/ui/Modal';
import { FiEdit2, FiAlertTriangle } from 'react-icons/fi';
import themeConfig from '../../config/theme';
import { formatOrderLabel } from '../../utils/orderNumber';

const REVENUE_PERIODS = [
  { id: 'TODAY', label: 'Hoy' },
  { id: 'WEEK', label: 'Semana' },
  { id: 'MONTH', label: 'Mes' },
  { id: 'YEAR', label: 'Año' },
  { id: 'ALL', label: 'Histórico' },
  { id: 'CUSTOM', label: 'Rango' },
];

const isOrderInPeriod = (order, period, customFrom, customTo) => {
  if (!order?.createdAt) return true;
  const orderTime = new Date(order.createdAt).getTime();
  if (Number.isNaN(orderTime)) return true;

  const now = new Date();
  if (period === 'TODAY') {
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();
    const last24h = now.getTime() - 24 * 3600 * 1000;
    return orderTime >= Math.min(startOfToday, last24h);
  }
  if (period === 'WEEK') return orderTime >= now.getTime() - 7 * 86400 * 1000;
  if (period === 'MONTH') return orderTime >= now.getTime() - 30 * 86400 * 1000;
  if (period === 'YEAR') return orderTime >= now.getTime() - 365 * 86400 * 1000;
  if (period === 'CUSTOM') {
    if (customFrom) {
      const fromTime = new Date(`${customFrom}T00:00:00`).getTime();
      if (!Number.isNaN(fromTime) && orderTime < fromTime) return false;
    }
    if (customTo) {
      const toTime = new Date(`${customTo}T23:59:59`).getTime();
      if (!Number.isNaN(toTime) && orderTime > toTime) return false;
    }
    return true;
  }
  return true;
};

const getTotalStock = (product) => {
  if (Array.isArray(product.variants) && product.variants.length > 0) {
    return product.variants
      .filter((v) => v.active !== false)
      .reduce((sum, v) => sum + Number(v.stock || 0), 0);
  }
  return Number(product.stock || 0);
};

const DashboardPage = () => {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [restockingId, setRestockingId] = useState(null);

  const [revenuePeriod, setRevenuePeriod] = useState('MONTH');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const fetchDashboardData = async () => {
    try {
      const [productsRes, ordersRes] = await Promise.all([
        client.get('/products?limit=500&includeInactive=true'),
        client.get('/orders?limit=200').catch(() => ({ data: { orders: [] } })),
      ]);

      setProducts(productsRes.data.products || productsRes.data || []);
      setOrders(ordersRes.data.orders || ordersRes.data || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const metrics = useMemo(() => {
    const validOrders = orders.filter(
      (o) => (o.status || '').toUpperCase() !== 'CANCELLED'
    );
    const pendingOrders = orders.filter(
      (o) => (o.status || '').toUpperCase() === 'PENDING'
    );

    const periodValidOrders = validOrders.filter((o) =>
      isOrderInPeriod(o, revenuePeriod, customFrom, customTo)
    );
    const periodRevenue = periodValidOrders.reduce(
      (acc, o) => acc + Number(o.total || 0),
      0
    );
    const periodAvgTicket =
      periodValidOrders.length > 0
        ? Math.round(periodRevenue / periodValidOrders.length)
        : 0;

    let lowOrOutCount = 0;
    products.forEach((p) => {
      if (getTotalStock(p) <= 3) lowOrOutCount += 1;
    });

    return {
      pendingOrders: pendingOrders.length,
      periodOrdersCount: periodValidOrders.length,
      periodRevenue,
      periodAvgTicket,
      lowOrOutCount,
    };
  }, [products, orders, revenuePeriod, customFrom, customTo]);

  const criticalStockProducts = useMemo(() => {
    return products
      .map((p) => ({ ...p, computedStock: getTotalStock(p) }))
      .filter((p) => p.computedStock <= 3)
      .sort((a, b) => a.computedStock - b.computedStock)
      .slice(0, 6);
  }, [products]);

  const topSellingProducts = useMemo(() => {
    return products
      .filter((p) => Number(p.soldCount || 0) > 0)
      .sort((a, b) => Number(b.soldCount || 0) - Number(a.soldCount || 0))
      .slice(0, 5);
  }, [products]);

  const handleQuickRestock = async (product, addUnits = 5) => {
    const id = product.id || product._id;
    setRestockingId(id);
    try {
      if (Array.isArray(product.variants) && product.variants.length > 0) {
        const updatedVariants = product.variants.map((v) => ({
          ...v,
          stock: Number(v.stock || 0) + addUnits,
        }));
        const total = updatedVariants.reduce(
          (sum, v) => sum + Number(v.stock || 0),
          0
        );
        await client.put(`/products/${id}`, {
          variants: updatedVariants,
          stock: total,
        });
      } else {
        const nextStock = Number(product.stock || 0) + addUnits;
        await client.put(`/products/${id}`, { stock: nextStock });
      }
      await fetchDashboardData();
    } catch {
      alert('No se pudo reponer el stock');
    } finally {
      setRestockingId(null);
    }
  };

  const handleOrderStatusChange = async (orderId, newStatus) => {
    try {
      await client.patch(`/orders/${orderId}/status`, { status: newStatus });
      await fetchDashboardData();
      setSelectedOrder((prev) =>
        prev && (prev.id || prev._id) === orderId
          ? { ...prev, status: newStatus }
          : prev
      );
    } catch {
      alert('Error al actualizar estado del pedido');
    }
  };

  const hasLowStockAlert = metrics.lowOrOutCount > 0;

  return (
    <div className="space-y-6">
      {/* Header + Segmented control de período */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-border">
        <div>
          <h1 className="text-2xl font-semibold text-content">Dashboard</h1>
          <p className="text-sm text-content-secondary mt-0.5">
            Resumen comercial y control rápido de pedidos y stock de {themeConfig.brand.name}.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div
            role="group"
            aria-label="Período de métricas"
            className="inline-flex flex-wrap items-center gap-0.5 bg-surface p-1 rounded-[10px] border border-border self-start"
          >
            {REVENUE_PERIODS.map((p) => {
              const isActive = revenuePeriod === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setRevenuePeriod(p.id)}
                  aria-pressed={isActive}
                  className={`min-h-[36px] px-3 rounded-[8px] text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-surface-elevated text-brand-deep font-semibold'
                      : 'text-content-secondary hover:text-content'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {revenuePeriod === 'CUSTOM' && (
        <div className="flex flex-wrap items-center gap-3 text-xs bg-surface p-3.5 rounded-[12px] border border-border">
          <label className="inline-flex items-center gap-2 text-content-secondary">
            <span>Desde:</span>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="min-h-[36px] px-2.5 bg-canvas border border-border-strong rounded-[8px] text-xs text-content"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-content-secondary">
            <span>Hasta:</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="min-h-[36px] px-2.5 bg-canvas border border-border-strong rounded-[8px] text-xs text-content"
            />
          </label>
        </div>
      )}

      {/* 4 KPIs planos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/admin/pedidos"
          className="bg-surface rounded-[12px] border border-border p-5 hover:border-border-strong transition-colors"
        >
          <p className="text-xs font-medium text-content-secondary">
            Ingresos del período
          </p>
          <p className="text-2xl font-semibold text-content tabular-nums mt-1.5">
            {themeConfig.brand.currencySymbol}
            {metrics.periodRevenue.toLocaleString('es-AR')}
          </p>
        </Link>

        <Link
          to="/admin/pedidos"
          className="bg-surface rounded-[12px] border border-border p-5 hover:border-border-strong transition-colors"
        >
          <p className="text-xs font-medium text-content-secondary">Pedidos</p>
          <div className="flex items-baseline gap-2.5 mt-1.5">
            <span className="text-2xl font-semibold text-content tabular-nums">
              {metrics.periodOrdersCount}
            </span>
            {metrics.pendingOrders > 0 && (
              <span className="text-xs font-medium text-status-warning tabular-nums">
                {metrics.pendingOrders} pendientes
              </span>
            )}
          </div>
        </Link>

        <div className="bg-surface rounded-[12px] border border-border p-5">
          <p className="text-xs font-medium text-content-secondary">Ticket promedio</p>
          <p className="text-2xl font-semibold text-content tabular-nums mt-1.5">
            {themeConfig.brand.currencySymbol}
            {metrics.periodAvgTicket.toLocaleString('es-AR')}
          </p>
        </div>

        <Link
          to="/admin/productos"
          className={`rounded-[12px] border p-5 transition-colors ${
            hasLowStockAlert
              ? 'bg-status-warning-bg/60 border-status-warning-border hover:border-status-warning'
              : 'bg-surface border-border hover:border-border-strong'
          }`}
        >
          <p className="text-xs font-medium text-content-secondary flex items-center gap-1.5">
            {hasLowStockAlert && (
              <FiAlertTriangle size={14} className="text-status-warning" aria-hidden="true" />
            )}
            <span>Productos con stock bajo</span>
          </p>
          <p
            className={`text-2xl font-semibold tabular-nums mt-1.5 ${
              hasLowStockAlert ? 'text-status-warning' : 'text-content'
            }`}
          >
            {metrics.lowOrOutCount}
          </p>
        </Link>
      </div>

      {/* 2 columnas: Pedidos recientes · Reposición de stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 space-y-3 min-w-0">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-content">Pedidos recientes</h2>
            <Link
              to="/admin/pedidos"
              className="text-xs font-medium text-content underline underline-offset-4 hover:text-brand-deep"
            >
              Ver todos
            </Link>
          </div>
          <OrderTable
            orders={orders.slice(0, 5)}
            onViewDetails={setSelectedOrder}
            onStatusChange={handleOrderStatusChange}
            compact
          />
        </section>

        <div className="lg:col-span-4 space-y-6 min-w-0">
          <section className="bg-surface rounded-[12px] border border-border p-5 space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-content">Reposición de stock</h2>
                <p className="text-xs text-content-secondary">
                  Modelos con 3 pares o menos
                </p>
              </div>
              <Link
                to="/admin/productos"
                className="text-xs font-medium text-content underline underline-offset-4 hover:text-brand-deep whitespace-nowrap shrink-0"
              >
                Ver catálogo
              </Link>
            </div>

            {criticalStockProducts.length === 0 ? (
              <p className="py-6 text-center text-sm text-content-secondary">
                Todo el catálogo tiene más de 3 pares disponibles.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {criticalStockProducts.map((p) => {
                  const id = p.id || p._id;
                  return (
                    <li
                      key={id}
                      className="py-3 flex items-center justify-between gap-3 text-sm"
                    >
                      <Link
                        to={`/admin/productos?edit=${id}`}
                        className="min-w-0 flex-1 hover:text-brand-deep transition-colors"
                      >
                        <p className="font-medium text-content truncate">{p.name}</p>
                        <p className="text-xs text-content-secondary tabular-nums">
                          {p.computedStock === 0
                            ? 'Sin stock'
                            : `${p.computedStock} ${p.computedStock === 1 ? 'par' : 'pares'}`}
                        </p>
                      </Link>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={restockingId === id}
                          onClick={() => handleQuickRestock(p, 5)}
                          className="min-h-[36px] px-2.5 rounded-[8px] border border-border-strong bg-surface hover:border-content text-xs font-medium text-content transition-colors"
                        >
                          {restockingId === id ? '…' : '+5'}
                        </button>
                        <Link
                          to={`/admin/productos?edit=${id}`}
                          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-[8px] text-content-secondary hover:text-content hover:bg-surface-hover transition-colors"
                          aria-label={`Editar ${p.name}`}
                        >
                          <FiEdit2 size={14} />
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="bg-surface rounded-[12px] border border-border p-5 space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-base font-semibold text-content">Más vendidos</h2>
              <Link
                to="/admin/productos"
                className="text-xs font-medium text-content underline underline-offset-4 hover:text-brand-deep whitespace-nowrap shrink-0"
              >
                Ver catálogo
              </Link>
            </div>

            {topSellingProducts.length === 0 ? (
              <p className="py-4 text-center text-xs text-content-secondary">
                Todavía no hay ventas registradas.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {topSellingProducts.map((p) => {
                  const id = p.id || p._id;
                  const units = Number(p.soldCount || 0);
                  return (
                    <li
                      key={id}
                      className="py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <Link
                        to={`/admin/productos?edit=${id}`}
                        className="min-w-0 flex-1 font-medium text-content truncate hover:text-brand-deep transition-colors"
                        title={p.name}
                      >
                        {p.name}
                      </Link>
                      <span className="text-xs text-content-secondary tabular-nums whitespace-nowrap shrink-0">
                        {units} {units === 1 ? 'par' : 'pares'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Modal rápido de pedido */}
      <Modal
        isOpen={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        title="Detalle del pedido"
      >
        {selectedOrder && (
          <div className="space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-border">
              <div>
                <p className="text-sm font-semibold text-content font-mono">
                  {formatOrderLabel(selectedOrder)}
                </p>
                <p className="text-[11px] text-content-secondary font-mono">
                  ID interno: {selectedOrder.id || selectedOrder._id}
                </p>
                <p className="text-xs text-content-secondary">
                  {new Date(selectedOrder.createdAt).toLocaleString('es-AR')}
                </p>
              </div>
              <select
                value={(selectedOrder.status || 'PENDING').toUpperCase()}
                onChange={(e) =>
                  handleOrderStatusChange(
                    selectedOrder.id || selectedOrder._id,
                    e.target.value
                  )
                }
                aria-label="Estado del pedido"
                className="min-h-[40px] text-xs font-medium px-3 py-1.5 rounded-[10px] bg-surface text-content border border-border-strong"
              >
                <option value="PENDING">Pendiente</option>
                <option value="CONFIRMED">Confirmado</option>
                <option value="DELIVERED">Entregado</option>
                <option value="CANCELLED">Cancelado</option>
              </select>
            </div>

            <div className="bg-canvas p-4 rounded-[10px] text-xs space-y-1.5 border border-border text-content-secondary">
              <p>
                <strong className="text-content">Cliente:</strong>{' '}
                {selectedOrder.customerName || selectedOrder.name}
              </p>
              <p>
                <strong className="text-content">Teléfono:</strong>{' '}
                {selectedOrder.customerPhone || selectedOrder.phone}
              </p>
              {selectedOrder.customerEmail && (
                <p>
                  <strong className="text-content">Email:</strong>{' '}
                  {selectedOrder.customerEmail}
                </p>
              )}
              <p>
                <strong className="text-content">Entrega:</strong>{' '}
                {selectedOrder.customerAddress || 'A coordinar'}
              </p>
            </div>

            {selectedOrder.items && selectedOrder.items.length > 0 && (
              <div className="border border-border rounded-[10px] divide-y divide-border bg-canvas">
                {selectedOrder.items.map((item, idx) => (
                  <div key={idx} className="p-3 flex justify-between text-xs">
                    <span className="text-content">
                      {item.product?.name || item.name}{' '}
                      {item.variantDescription ? `(${item.variantDescription})` : ''} ×{' '}
                      {item.quantity}
                    </span>
                    <span className="font-semibold text-content tabular-nums">
                      {themeConfig.brand.currencySymbol}
                      {(
                        Number(item.price || item.product?.price || 0) * item.quantity
                      ).toLocaleString('es-AR')}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 flex justify-between font-semibold text-base border-t border-border">
              <span className="text-content">Total</span>
              <span className="text-content tabular-nums">
                {themeConfig.brand.currencySymbol}
                {Number(selectedOrder.total || 0).toLocaleString('es-AR')}
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DashboardPage;
