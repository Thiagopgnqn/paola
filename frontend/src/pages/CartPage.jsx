import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useCart from '../hooks/useCart';
import CartItem from '../components/cart/CartItem';
import CartSummary from '../components/cart/CartSummary';
import Breadcrumb from '../components/ui/Breadcrumb';
import Button from '../components/ui/Button';
import ProductGrid from '../components/catalog/ProductGrid';
import client from '../api/client';
import themeConfig from '../config/theme';
import useSEO from '../hooks/useSEO';

const CartPage = () => {
  const { items } = useCart();
  const [suggestedProducts, setSuggestedProducts] = useState([]);

  useSEO({
    title: `Tu carrito | ${themeConfig.brand.name}`,
    description: `Revisá tu pedido en ${themeConfig.brand.name}. Venta por mayor y por menor en Formosa.`,
  });

  useEffect(() => {
    if (items.length > 0) return;
    let active = true;
    client
      .get('/products?limit=4&sort=newest')
      .then((res) => {
        if (active) {
          setSuggestedProducts((res.data?.products || []).slice(0, 4));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [items.length]);

  return (
    <div className="bg-canvas min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <Breadcrumb
          items={[
            { label: 'Inicio', to: '/' },
            { label: 'Carrito' },
          ]}
          className="mb-3"
        />

        <div className="mb-8 pb-4 border-b border-border">
          <h1 className="text-2xl sm:text-[32px] font-semibold text-content">
            Tu carrito
          </h1>
        </div>

        {items.length === 0 ? (
          <div className="space-y-14">
            <div className="text-center py-12 px-4 max-w-md mx-auto">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-placeholder flex items-center justify-center text-content-secondary">
                <svg
                  viewBox="0 0 48 48"
                  fill="none"
                  className="w-8 h-8 stroke-current"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path d="M12 16h24l-2 22a3 3 0 01-3 3H17a3 3 0 01-3-3l-2-22z" />
                  <path d="M18 16v-3a6 6 0 0112 0v3" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-content mb-2">
                Tu carrito está vacío
              </h2>
              <p className="text-sm text-content-secondary mb-6">
                Explorá los últimos ingresos para elegir tu próximo par.
              </p>
              <Link to="/catalogo?sort=newest">
                <Button variant="primary" size="lg">
                  Ver novedades
                </Button>
              </Link>
            </div>

            {suggestedProducts.length > 0 && (
              <section className="pt-10 border-t border-border">
                <h2 className="text-2xl font-semibold text-content mb-6">
                  Te puede interesar
                </h2>
                <ProductGrid products={suggestedProducts} loading={false} columns={4} />
              </section>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Lista a la izquierda */}
            <div className="lg:col-span-7">
              <div className="bg-surface px-5 sm:px-6 rounded-[12px] border border-border">
                {items.map((item) => (
                  <CartItem
                    key={item.key || `${item.product._id || item.product.id}__${item.variant?.id || 'base'}`}
                    item={item}
                  />
                ))}
              </div>
            </div>

            {/* Resumen sticky a la derecha en desktop / abajo en mobile */}
            <div className="lg:col-span-5 lg:sticky lg:top-16">
              <CartSummary />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;
