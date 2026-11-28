import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  FiShoppingBag,
  FiMenu,
  FiX,
  FiSearch,
  FiUser,
  FiShield,
  FiLogOut,
  FiChevronDown,
  FiArrowLeft,
} from 'react-icons/fi';
import useAuth from '../../hooks/useAuth';
import useCart from '../../hooks/useCart';
import themeConfig from '../../config/theme';
import BrandLogo from '../ui/BrandLogo';

const AUDIENCE_ITEMS = themeConfig.navigation.filter((item) => item.slug && item.slug !== 'ofertas');
const SUBCATEGORIES = themeConfig.catalogMenuSubcategories || [];

const Header = ({
  simplified = false,
  backTo = '/carrito',
  backLabel = 'Volver al carrito',
}) => {
  const { user, logout, isAdmin } = useAuth();
  const { cartCount, openCartDrawer } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const [activeMegaSlug, setActiveMegaSlug] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileCat, setExpandedMobileCat] = useState(null);
  const [mobileHidden, setMobileHidden] = useState(false);
  const [badgePulse, setBadgePulse] = useState(false);

  const headerRef = useRef(null);
  const searchInputRef = useRef(null);
  const prevCartCountRef = useRef(cartCount);

  useEffect(() => {
    if (cartCount > prevCartCountRef.current) {
      setBadgePulse(true);
      const t = setTimeout(() => setBadgePulse(false), 320);
      prevCartCountRef.current = cartCount;
      return () => clearTimeout(t);
    }
    prevCartCountRef.current = cartCount;
    return undefined;
  }, [cartCount]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    setActiveMegaSlug(null);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [mobileMenuOpen]);

  // En mobile (< 1024px) oculta el header al bajar y reaparece al subir
  useEffect(() => {
    if (typeof window === 'undefined' || simplified) return undefined;
    let lastY = window.scrollY;

    const handleScroll = () => {
      if (window.innerWidth >= 1024 || mobileMenuOpen || searchOpen) {
        setMobileHidden(false);
        lastY = window.scrollY;
        return;
      }
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const y = Math.max(0, Math.min(window.scrollY, maxScroll));
      if (y === lastY) return;
      if (y > lastY && y > 48) {
        setMobileHidden(true);
      } else {
        setMobileHidden(false);
      }
      lastY = y;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [mobileMenuOpen, searchOpen, simplified]);

  useEffect(() => {
    if (searchOpen) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 20);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [searchOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveMegaSlug(null);
        setSearchOpen(false);
        setUserMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleHeaderBlur = (e) => {
    if (!headerRef.current?.contains(e.relatedTarget)) {
      setActiveMegaSlug(null);
      setUserMenuOpen(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    if (q) {
      navigate(`/catalogo?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/catalogo');
    }
  };

  if (simplified) {
    return (
      <header className="sticky top-0 z-40 h-12 bg-canvas/95 backdrop-blur-md border-b border-border text-content">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center py-1 rounded-[10px] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <BrandLogo variant="horizontal" size="sm" />
          </Link>

          <Link
            to={backTo}
            className="min-h-[44px] px-2 inline-flex items-center gap-1.5 text-sm font-medium text-content-secondary hover:text-brand-deep transition-colors rounded-[10px] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <FiArrowLeft size={15} aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
        </div>
      </header>
    );
  }

  const activeCategoryObj = AUDIENCE_ITEMS.find((c) => c.slug === activeMegaSlug) || null;

  return (
    <>
      <header
        ref={headerRef}
        onMouseLeave={() => setActiveMegaSlug(null)}
        onBlur={handleHeaderBlur}
        className={`sticky top-0 z-40 h-12 bg-canvas/95 backdrop-blur-md border-b border-border text-content transition-transform duration-200 ease-out focus-within:translate-y-0 ${
          mobileHidden ? '-translate-y-full lg:translate-y-0' : 'translate-y-0'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-2.5 min-[360px]:px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-1 min-[360px]:gap-3 sm:gap-4">
          {/* Izquierda: Menú mobile + Logo */}
          <div className="flex items-center gap-0.5 min-[360px]:gap-2 min-w-0 shrink-0">
            <button
              type="button"
              className="lg:hidden min-h-[44px] min-w-[44px] -ml-1.5 min-[360px]:-ml-2 inline-flex items-center justify-center text-content hover:text-brand-deep rounded-[10px] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
            >
              <FiMenu size={20} />
            </button>
            <Link
              to="/"
              className="inline-flex items-center py-1 rounded-[10px] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <BrandLogo variant="horizontal" size="sm" />
            </Link>
          </div>

          {/* Centro: Navegación principal Desktop */}
          <nav
            aria-label="Navegación principal"
            className="hidden lg:flex items-center justify-center gap-7 flex-1 min-w-0"
          >
            {themeConfig.navigation.map((item) => {
              const hasDropdown = item.slug && item.slug !== 'ofertas';
              const isOpen = activeMegaSlug === item.slug;
              const isActive =
                location.pathname + location.search === item.href ||
                (item.slug &&
                  item.slug !== 'ofertas' &&
                  location.search.includes(`category=${item.slug}`));

              return (
                <div
                  key={item.label}
                  className="relative py-2.5"
                  onMouseEnter={() => {
                    if (hasDropdown) setActiveMegaSlug(item.slug);
                    else setActiveMegaSlug(null);
                  }}
                >
                  <Link
                    to={item.href}
                    onFocus={() => {
                      if (hasDropdown) setActiveMegaSlug(item.slug);
                      else setActiveMegaSlug(null);
                    }}
                    onKeyDown={(e) => {
                      if (hasDropdown && e.key === 'ArrowDown') {
                        e.preventDefault();
                        setActiveMegaSlug(item.slug);
                      }
                    }}
                    aria-expanded={hasDropdown ? isOpen : undefined}
                    className={`inline-flex items-center gap-1 text-sm font-medium whitespace-nowrap py-1 border-b-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-sm ${
                      isActive || isOpen
                        ? 'text-content border-brand'
                        : 'text-content/85 border-transparent hover:text-brand-deep'
                    }`}
                  >
                    <span>{item.label}</span>
                  </Link>
                </div>
              );
            })}
          </nav>

          {/* Derecha: Buscar · Cuenta · Carrito */}
          <div className="flex items-center gap-0 min-[360px]:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSearchOpen((prev) => !prev);
                setActiveMegaSlug(null);
              }}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-content hover:text-brand-deep rounded-[10px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              aria-label="Buscar calzado"
              aria-expanded={searchOpen}
            >
              <FiSearch size={19} />
            </button>

            {/* Cuenta (oculta en <340px, queda en el menú hamburguesa) */}
            <div className="relative hidden min-[340px]:block">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    aria-expanded={userMenuOpen}
                    aria-label={`${user.name} — Menú de cuenta`}
                    className="min-h-[44px] min-w-[44px] px-2 inline-flex items-center justify-center gap-1 text-content hover:text-brand-deep rounded-[10px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <FiUser size={19} />
                    <span className="hidden xl:inline text-xs font-medium max-w-[90px] truncate">
                      {user.name}
                    </span>
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 mt-1 w-56 rounded-[12px] bg-surface border border-border shadow-lifted py-1.5 z-50 divide-y divide-border">
                      <div className="px-3.5 py-2">
                        <p className="text-xs font-medium text-content truncate">{user.name}</p>
                        <p className="text-xs text-content-secondary truncate">{user.email}</p>
                      </div>
                      <div className="py-1">
                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center px-3.5 py-2 text-xs font-medium text-content hover:bg-surface-hover transition-colors"
                          >
                            <FiShield className="mr-2 text-brand-deep" /> Panel de administración
                          </Link>
                        )}
                        <Link
                          to="/catalogo"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center px-3.5 py-2 text-xs text-content-secondary hover:bg-surface-hover hover:text-content transition-colors"
                        >
                          Ver todo el catálogo
                        </Link>
                      </div>
                      <div className="py-1">
                        <button
                          type="button"
                          onClick={() => {
                            logout();
                            setUserMenuOpen(false);
                          }}
                          className="flex items-center w-full text-left px-3.5 py-2 text-xs text-status-error hover:bg-status-error-bg transition-colors font-medium"
                        >
                          <FiLogOut className="mr-2" /> Cerrar sesión
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <Link
                  to="/login"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-content hover:text-brand-deep rounded-[10px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  aria-label="Ingresar a mi cuenta"
                  title="Ingresar"
                >
                  <FiUser size={19} />
                </Link>
              )}
            </div>

            {/* Carrito (abre el drawer lateral) */}
            <button
              type="button"
              onClick={openCartDrawer}
              className="relative min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-content hover:text-brand-deep rounded-[10px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              aria-label={`Carrito de compras (${cartCount} pares)`}
              title="Abrir carrito"
            >
              <FiShoppingBag size={19} />
              {cartCount > 0 && (
                <span
                  className={`absolute top-1.5 right-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[11px] font-semibold tabular-nums text-white bg-brand rounded-full transition-transform duration-200 ${
                    badgePulse ? 'motion-safe:scale-125' : 'scale-100'
                  }`}
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Submenú Desktop por categoría */}
        {activeCategoryObj && (
          <div
            className="hidden lg:block absolute inset-x-0 top-12 bg-canvas border-b border-border shadow-soft z-40"
            role="region"
            aria-label={`Subcategorías de ${activeCategoryObj.label}`}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between gap-8">
              <div className="flex items-center gap-8 flex-wrap">
                {SUBCATEGORIES.map((sub) => (
                  <Link
                    key={sub.slug}
                    to={`/catalogo?category=${activeCategoryObj.slug}&subcategory=${sub.slug}`}
                    onClick={() => setActiveMegaSlug(null)}
                    className="text-sm font-medium text-content-secondary hover:text-brand-deep py-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-sm"
                  >
                    {sub.label}
                  </Link>
                ))}
              </div>
              <div className="flex items-center gap-6 shrink-0">
                <Link
                  to={activeCategoryObj.href}
                  onClick={() => setActiveMegaSlug(null)}
                  className="text-sm font-medium text-content underline underline-offset-4 hover:text-brand-deep transition-colors"
                >
                  Ver todo en {activeCategoryObj.label}
                </Link>
                <Link
                  to="/catalogo"
                  onClick={() => setActiveMegaSlug(null)}
                  className="text-sm text-content-secondary hover:text-brand-deep transition-colors"
                >
                  Ver todo
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Overlay de búsqueda */}
        {searchOpen && (
          <div
            className="absolute inset-x-0 top-12 bg-canvas border-b border-border shadow-lifted z-50"
            role="dialog"
            aria-label="Buscar en Paola Calzados"
          >
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 space-y-4">
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <FiSearch
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-content-secondary pointer-events-none"
                  />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar zapatillas, sandalias, borcegos o código..."
                    aria-label="Buscar productos"
                    className="w-full min-h-[44px] pl-10 pr-4 rounded-[10px] border border-border-strong bg-surface text-sm text-content placeholder:text-content-secondary focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-[10px] bg-brand hover:bg-brand-deep text-white text-sm font-medium transition-colors"
                >
                  Buscar
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[10px] text-content-secondary hover:text-content hover:bg-surface-hover"
                  aria-label="Cerrar búsqueda"
                >
                  <FiX size={18} />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-content-secondary">Sugerencias:</span>
                {SUBCATEGORIES.map((sub) => (
                  <Link
                    key={sub.slug}
                    to={`/catalogo?subcategory=${sub.slug}`}
                    onClick={() => setSearchOpen(false)}
                    className="px-3 py-1.5 rounded-full bg-surface-hover text-content hover:text-brand-deep transition-colors"
                  >
                    {sub.label}
                  </Link>
                ))}
                <Link
                  to="/catalogo"
                  onClick={() => setSearchOpen(false)}
                  className="px-3 py-1.5 rounded-full border border-border text-content hover:border-brand transition-colors"
                >
                  Ver todo
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Drawer móvil via Portal */}
      {mobileMenuOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id="mobile-nav-drawer"
            className="fixed inset-0 z-[9999] lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Menú de navegación"
          >
            <div
              className="fixed inset-0 bg-content/40 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />

            <div className="fixed inset-y-0 left-0 w-[86%] max-w-sm bg-canvas text-content flex flex-col justify-between shadow-overlay overflow-y-auto z-10 border-r border-border">
              <div className="p-5 space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-border">
                  <Link to="/" onClick={() => setMobileMenuOpen(false)}>
                    <BrandLogo variant="horizontal" size="sm" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] min-w-[44px] -mr-2 inline-flex items-center justify-center text-content-secondary hover:text-content rounded-[10px]"
                    aria-label="Cerrar menú"
                  >
                    <FiX size={20} />
                  </button>
                </div>

                {/* Buscador arriba en el drawer móvil */}
                <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <FiSearch
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-content-secondary pointer-events-none"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar calzado..."
                      aria-label="Buscar calzado"
                      className="w-full min-h-[44px] pl-9 pr-3 rounded-[10px] border border-border-strong bg-surface text-sm text-content placeholder:text-content-secondary"
                    />
                  </div>
                </form>

                {/* Acordeones por categoría */}
                <nav aria-label="Categorías móviles" className="divide-y divide-border">
                  {AUDIENCE_ITEMS.map((cat) => {
                    const isExpanded = expandedMobileCat === cat.slug;
                    return (
                      <div key={cat.slug} className="py-1">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedMobileCat(isExpanded ? null : cat.slug)
                          }
                          aria-expanded={isExpanded}
                          className="w-full min-h-[44px] px-1 flex items-center justify-between text-sm font-medium text-content hover:text-brand-deep"
                        >
                          <span>{cat.label}</span>
                          <FiChevronDown
                            size={16}
                            className={`transition-transform duration-150 ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {isExpanded && (
                          <div className="pl-3 pb-2 space-y-1">
                            {SUBCATEGORIES.map((sub) => (
                              <Link
                                key={sub.slug}
                                to={`/catalogo?category=${cat.slug}&subcategory=${sub.slug}`}
                                onClick={() => setMobileMenuOpen(false)}
                                className="block min-h-[44px] leading-[44px] text-sm text-content-secondary hover:text-brand-deep"
                              >
                                {sub.label}
                              </Link>
                            ))}
                            <Link
                              to={cat.href}
                              onClick={() => setMobileMenuOpen(false)}
                              className="block min-h-[44px] leading-[44px] text-sm font-medium text-content underline underline-offset-4"
                            >
                              Ver todo en {cat.label}
                            </Link>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <div className="py-1">
                    <Link
                      to="/ofertas"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center min-h-[44px] px-1 text-sm font-medium text-brand-deep"
                    >
                      Ofertas
                    </Link>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/catalogo"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center min-h-[44px] px-1 text-sm font-medium text-content"
                    >
                      Ver todo el catálogo
                    </Link>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/guia-de-talles"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center min-h-[44px] px-1 text-sm text-content-secondary"
                    >
                      Guía de talles
                    </Link>
                  </div>
                </nav>
              </div>

              <div className="p-5 border-t border-border space-y-3">
                {user ? (
                  <div className="space-y-2.5">
                    <p className="text-xs text-content-secondary truncate">{user.email}</p>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-center min-h-[44px] w-full rounded-[10px] border border-content text-sm font-medium text-content"
                      >
                        <FiShield className="mr-2" size={15} /> Panel admin
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setMobileMenuOpen(false);
                      }}
                      className="flex items-center justify-center min-h-[44px] w-full rounded-[10px] bg-status-error-bg text-status-error text-sm font-medium"
                    >
                      Cerrar sesión
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="min-h-[44px] flex items-center justify-center rounded-[10px] border border-content text-sm font-medium text-content"
                    >
                      Ingresar
                    </Link>
                    <Link
                      to="/registro"
                      onClick={() => setMobileMenuOpen(false)}
                      className="min-h-[44px] flex items-center justify-center rounded-[10px] bg-brand text-sm font-medium text-white"
                    >
                      Crear cuenta
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default Header;
