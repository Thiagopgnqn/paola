import React, { useState } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  FiBarChart2,
  FiBox,
  FiShoppingBag,
  FiUsers,
  FiTag,
  FiLogOut,
  FiArrowLeft,
  FiX,
  FiRefreshCw,
  FiZap,
  FiGift,
  FiLayers,
  FiLayout,
  FiTrendingUp,
  FiSettings,
  FiChevronDown,
} from 'react-icons/fi';
import useAuth from '../../hooks/useAuth';
import BrandLogo from '../ui/BrandLogo';
import { isDemoMode, resetDemoState } from '../../api/demo/demoAdapter';

const OPERATION_ITEMS = [
  { name: 'Dashboard', to: '/admin', icon: FiBarChart2, end: true },
  { name: 'Pedidos', to: '/admin/pedidos', icon: FiShoppingBag },
  { name: 'Productos', to: '/admin/productos', icon: FiBox },
  { name: 'Categorías', to: '/admin/categorias', icon: FiTag },
];

const MARKETING_ITEMS = [
  { name: 'Campañas', to: '/admin/campanas', icon: FiZap },
  { name: 'Cupones', to: '/admin/cupones', icon: FiGift },
  { name: 'Portada', to: '/admin/portada', icon: FiLayout },
  { name: 'Colecciones', to: '/admin/colecciones', icon: FiLayers },
  { name: 'Métricas', to: '/admin/marketing', icon: FiTrendingUp },
];

const ACCOUNT_ITEMS = [
  { name: 'Usuarios', to: '/admin/usuarios', icon: FiUsers },
  { name: 'Configuración', to: '/admin/configuracion', icon: FiSettings },
];

const navLinkClass = ({ isActive }) =>
  `min-h-[44px] flex items-center gap-3 px-3 rounded-[10px] text-sm transition-colors border-l-[3px] ${
    isActive
      ? 'bg-surface-elevated text-brand-deep border-brand font-semibold'
      : 'border-transparent text-content-secondary hover:bg-surface-hover/60 hover:text-content font-normal'
  }`;

const AdminSidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isInMarketingRoute = MARKETING_ITEMS.some((it) =>
    location.pathname.startsWith(it.to)
  );
  const [marketingOpen, setMarketingOpen] = useState(() => isInMarketingRoute);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-[#141014]/45 backdrop-blur-[2px] z-40 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Menú de administración"
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-surface text-content-secondary border-r border-border flex flex-col justify-between transition-transform duration-200 ease-out md:static md:translate-x-0 overflow-y-auto ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <Link to="/admin" className="inline-flex items-center" onClick={onClose}>
              <BrandLogo variant="horizontal" size="sm" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="md:hidden min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center text-content-secondary hover:text-content rounded-[10px]"
              aria-label="Cerrar barra lateral"
            >
              <FiX size={18} />
            </button>
          </div>

          <div className="p-4">
            <Link
              to="/"
              onClick={onClose}
              className="min-h-[44px] flex items-center justify-center gap-2 w-full px-3 rounded-[10px] bg-canvas text-content-secondary border border-border-strong hover:text-content hover:border-content transition-colors text-xs font-medium"
            >
              <FiArrowLeft size={14} aria-hidden="true" />
              <span>Ver tienda online</span>
            </Link>
          </div>

          {/* Grupo 1: Operación */}
          <div className="px-3 pb-3">
            <p className="text-xs font-medium text-content-secondary px-3 mb-1.5">
              Operación
            </p>
            <nav className="space-y-0.5" aria-label="Operación">
              {OPERATION_ITEMS.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={navLinkClass}
                >
                  <item.icon size={18} className="shrink-0" aria-hidden="true" />
                  <span>{item.name}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Grupo 2: Marketing (colapsable) */}
          <div className="px-3 py-3 border-t border-border">
            <button
              type="button"
              onClick={() => setMarketingOpen((prev) => !prev)}
              aria-expanded={marketingOpen}
              className="w-full min-h-[40px] px-3 flex items-center justify-between text-xs font-medium text-content-secondary hover:text-content rounded-[8px] transition-colors"
            >
              <span>Marketing</span>
              <FiChevronDown
                size={15}
                className={`transition-transform duration-150 ${
                  marketingOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {marketingOpen && (
              <nav className="space-y-0.5 mt-1" aria-label="Marketing">
                {MARKETING_ITEMS.map((item) => (
                  <NavLink
                    key={item.name}
                    to={item.to}
                    onClick={onClose}
                    className={navLinkClass}
                  >
                    <item.icon size={18} className="shrink-0" aria-hidden="true" />
                    <span>{item.name}</span>
                  </NavLink>
                ))}
              </nav>
            )}
          </div>

          {/* Grupo 3: Cuenta */}
          <div className="px-3 py-3 border-t border-border">
            <p className="text-xs font-medium text-content-secondary px-3 mb-1.5">
              Cuenta
            </p>
            <nav className="space-y-0.5" aria-label="Cuenta">
              {ACCOUNT_ITEMS.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.to}
                  onClick={onClose}
                  className={navLinkClass}
                >
                  <item.icon size={18} className="shrink-0" aria-hidden="true" />
                  <span>{item.name}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </div>

        <div className={`p-4 border-t border-border space-y-2 ${isDemoMode() ? 'pb-16' : ''}`}>
          <div className="px-1">
            <p className="text-sm font-medium text-content truncate">
              {user?.name || 'Administrador'}
            </p>
            <p className="text-xs text-content-secondary truncate">{user?.email}</p>
          </div>

          {isDemoMode() && (
            <button
              type="button"
              onClick={resetDemoState}
              className="min-h-[44px] flex items-center justify-center gap-2 w-full px-3 rounded-[10px] text-xs font-medium text-content bg-surface border border-border-strong hover:border-content transition-colors"
            >
              <FiRefreshCw size={14} aria-hidden="true" />
              <span>Restablecer demo</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[44px] flex items-center justify-center gap-2 w-full px-3 rounded-[10px] text-xs font-medium text-status-error hover:bg-status-error-bg transition-colors"
          >
            <FiLogOut size={14} aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;
