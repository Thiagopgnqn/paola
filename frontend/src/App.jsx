import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import useAuth from './hooks/useAuth';
import { FiMenu, FiExternalLink, FiLogOut, FiRefreshCw } from 'react-icons/fi';

import Layout from './components/layout/Layout';
import DemoBanner from './components/layout/DemoBanner';
import AdminSidebar from './components/admin/AdminSidebar';
import { isDemoMode, resetDemoState } from './api/demo/demoAdapter';

import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import OffersPage from './pages/OffersPage';
import CampaignLandingPage from './pages/CampaignLandingPage';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmationPage from './pages/OrderConfirmationPage';
import LegalPage from './pages/LegalPage';
import SizeGuidePage from './pages/SizeGuidePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import NotFoundPage from './pages/NotFoundPage';

// Lazy loaded admin screens (code splitting to optimize storefront bundle)
const DashboardPage = React.lazy(() => import('./pages/admin/DashboardPage'));
const ProductsPage = React.lazy(() => import('./pages/admin/ProductsPage'));
const CategoriesPage = React.lazy(() => import('./pages/admin/CategoriesPage'));
const OrdersPage = React.lazy(() => import('./pages/admin/OrdersPage'));
const UsersPage = React.lazy(() => import('./pages/admin/UsersPage'));
const CampaignsPage = React.lazy(() => import('./pages/admin/CampaignsPage'));
const PortadaPage = React.lazy(() => import('./pages/admin/PortadaPage'));
const CouponsPage = React.lazy(() => import('./pages/admin/CouponsPage'));
const CollectionsPage = React.lazy(() => import('./pages/admin/CollectionsPage'));
const MarketingDashboardPage = React.lazy(() => import('./pages/admin/MarketingDashboardPage'));
const SettingsPage = React.lazy(() => import('./pages/admin/SettingsPage'));

import ScrollToTop from './components/ScrollToTop';
import ErrorBoundary from './components/layout/ErrorBoundary';
import themeConfig from './config/theme';

const ProtectedAdminRoute = ({ children }) => {
  const { user, loading, isAdmin, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) return null;
  if (!user || !isAdmin) return <Navigate to="/" />;

  return (
    <div className="theme-admin flex h-screen bg-canvas overflow-hidden text-content">
      {/* Sidebar with responsive drawer */}
      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Admin Top Header */}
        <header className="bg-surface border-b border-border h-14 flex items-center justify-between px-4 sm:px-8 z-10 shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden min-w-[44px] min-h-[44px] -ml-2 inline-flex items-center justify-center rounded-[10px] text-content-secondary hover:text-content hover:bg-surface-hover transition-colors"
              title="Abrir menú"
              aria-label="Abrir menú"
            >
              <FiMenu size={18} />
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="font-semibold text-content">
                {themeConfig.brand.name}
              </span>
              <span className="text-border-strong hidden sm:inline" aria-hidden="true">·</span>
              <span className="text-content-secondary hidden sm:inline">
                Panel de administración
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {isDemoMode() && (
              <button
                type="button"
                onClick={resetDemoState}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-medium text-content border border-border-strong bg-surface hover:bg-surface-hover px-3 rounded-[10px] transition-colors"
                title="Borrar cambios locales y restaurar datos originales de la demo"
              >
                <FiRefreshCw size={13} aria-hidden="true" />
                <span>Restablecer demo</span>
              </button>
            )}

            <Link
              to="/"
              className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-medium text-content-secondary hover:text-content border border-border-strong hover:bg-surface-hover px-3 rounded-[10px] transition-colors"
            >
              <FiExternalLink size={13} aria-hidden="true" />
              <span>Ver tienda</span>
            </Link>

            <button
              type="button"
              onClick={logout}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-content-secondary hover:text-status-error rounded-[10px] hover:bg-status-error-bg transition-colors"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <FiLogOut size={16} />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className={`flex-1 p-4 sm:p-8 overflow-y-auto bg-canvas ${isDemoMode() ? 'pb-16' : ''}`}>
          <div className="max-w-7xl mx-auto">
            <ErrorBoundary>
              <React.Suspense
                fallback={
                  <div className="py-24 text-center">
                    <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-xs uppercase tracking-widest text-content-secondary">
                      Cargando módulo de administración...
                    </p>
                  </div>
                }
              >
                {children}
              </React.Suspense>
            </ErrorBoundary>
          </div>
        </main>
      </div>
      <DemoBanner />
    </div>
  );
};

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ScrollToTop />
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="catalogo" element={<CatalogPage />} />
              <Route path="ofertas" element={<OffersPage />} />
              <Route path="campanas/:slug" element={<CampaignLandingPage />} />
              <Route path="producto/:id" element={<ProductPage />} />
              <Route path="carrito" element={<CartPage />} />
              <Route path="checkout" element={<CheckoutPage />} />
              <Route path="pedido/confirmado" element={<OrderConfirmationPage />} />
              <Route path="guia-de-talles" element={<SizeGuidePage />} />
              <Route path="legal" element={<LegalPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="registro" element={<RegisterPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            <Route
              path="/admin"
              element={
                <ProtectedAdminRoute>
                  <DashboardPage />
                </ProtectedAdminRoute>
              }
            />
            <Route
              path="/admin/productos"
              element={
                <ProtectedAdminRoute>
                  <ProductsPage />
                </ProtectedAdminRoute>
              }
            />
            <Route
              path="/admin/categorias"
              element={
                <ProtectedAdminRoute>
                  <CategoriesPage />
                </ProtectedAdminRoute>
              }
            />
            <Route path="/admin/tipos" element={<Navigate to="/admin/categorias" replace />} />
            <Route
              path="/admin/pedidos"
              element={
                <ProtectedAdminRoute>
                  <OrdersPage />
                </ProtectedAdminRoute>
              }
            />
            <Route
              path="/admin/usuarios"
              element={
                <ProtectedAdminRoute>
                  <UsersPage />
                </ProtectedAdminRoute>
              }
            />
            <Route
              path="/admin/marketing"
              element={
                <ProtectedAdminRoute>
                  <MarketingDashboardPage />
                </ProtectedAdminRoute>
              }
            />
            <Route
              path="/admin/campanas"
              element={
                <ProtectedAdminRoute>
                  <CampaignsPage />
                </ProtectedAdminRoute>
              }
            />
            <Route
              path="/admin/portada"
              element={
                <ProtectedAdminRoute>
                  <PortadaPage />
                </ProtectedAdminRoute>
              }
            />
            <Route
              path="/admin/cupones"
              element={
                <ProtectedAdminRoute>
                  <CouponsPage />
                </ProtectedAdminRoute>
              }
            />
            <Route
              path="/admin/colecciones"
              element={
                <ProtectedAdminRoute>
                  <CollectionsPage />
                </ProtectedAdminRoute>
              }
            />
            <Route
              path="/admin/configuracion"
              element={
                <ProtectedAdminRoute>
                  <SettingsPage />
                </ProtectedAdminRoute>
              }
            />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
