import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import AnnouncementBar from './AnnouncementBar';
import ErrorBoundary from './ErrorBoundary';
import DemoBanner from './DemoBanner';
import WhatsAppFab from './WhatsAppFab';
import CartDrawer from '../cart/CartDrawer';
import useCart from '../../hooks/useCart';
import { initMetaPixel } from '../../utils/metaPixel';

const Layout = () => {
  const location = useLocation();
  const { isCartDrawerOpen, closeCartDrawer } = useCart();

  const isCheckoutFlow =
    location.pathname === '/checkout' || location.pathname === '/pedido/confirmado';

  useEffect(() => {
    initMetaPixel();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-content selection:bg-brand selection:text-white">
      {!isCheckoutFlow && <AnnouncementBar />}
      <Header
        simplified={isCheckoutFlow}
        backTo={location.pathname === '/pedido/confirmado' ? '/catalogo' : '/carrito'}
        backLabel={
          location.pathname === '/pedido/confirmado'
            ? 'Volver a la tienda'
            : 'Volver al carrito'
        }
      />
      <main className="flex-grow">
        <ErrorBoundary resetKey={location.pathname + location.search}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer hideNewsletter={isCheckoutFlow} hasFloatingFabs={!isCheckoutFlow} />
      {!isCheckoutFlow && <WhatsAppFab />}
      {!isCheckoutFlow && <DemoBanner />}
      <CartDrawer isOpen={isCartDrawerOpen} onClose={closeCartDrawer} />
    </div>
  );
};

export default Layout;
