import React from 'react';
import { Link } from 'react-router-dom';
import { FiInstagram, FiMail, FiMapPin, FiClock } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import themeConfig, {
  buildWhatsAppUrl,
  buildWhatsAppLineUrl,
  formatArgentinePhone,
} from '../../config/theme';
import BrandLogo from '../ui/BrandLogo';
import NewsletterForm from '../newsletter/NewsletterForm';
import { cleanPublicText } from '../../utils/placeholders';
import { isDemoMode, resetDemoState } from '../../api/demo/demoAdapter';
import useAuth from '../../hooks/useAuth';

const Footer = ({ hideNewsletter = false, hasFloatingFabs = true }) => {
  const { isAdmin } = useAuth();
  const demoActive = isDemoMode();
  const whatsappUrl = buildWhatsAppUrl(themeConfig.contact.whatsappDefaultMessage);
  const whatsappLines = themeConfig.store?.whatsappLines || [];
  const publicAddress = cleanPublicText(themeConfig.store?.address || themeConfig.contact.address);
  const publicHours = cleanPublicText(themeConfig.contact.hours);
  const publicEmail = cleanPublicText(themeConfig.contact.email);
  const publicLegalEntity = cleanPublicText(themeConfig.contact.legalEntity);

  return (
    <footer
      style={
        hasFloatingFabs
          ? {
              paddingBottom:
                'calc(4.5rem + env(safe-area-inset-bottom, 0px) + var(--sticky-bar-offset, 0px))',
            }
          : undefined
      }
      className="bg-surface border-t border-border text-content-secondary"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Franja compacta de Newsletter */}
        {!hideNewsletter && (
          <div className="py-8 border-b border-border">
            <NewsletterForm compact />
          </div>
        )}

        {/* 3 Columnas + Marca */}
        <div className="py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Marca & Redes */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-block">
              <BrandLogo variant="horizontal" size="sm" />
            </Link>
            <p className="text-xs text-content-secondary leading-relaxed max-w-xs">
              {themeConfig.brand.description}
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href={themeConfig.contact.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-[10px] border border-border-strong bg-surface flex items-center justify-center text-content hover:text-brand-deep hover:border-brand transition-colors"
                aria-label="Instagram @paola_calzadoss"
                title={themeConfig.contact.instagram}
              >
                <FiInstagram size={16} />
              </a>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-[10px] border border-border-strong bg-surface flex items-center justify-center text-content hover:text-brand-deep hover:border-brand transition-colors"
                  aria-label="WhatsApp Paola Calzados"
                >
                  <FaWhatsapp size={16} />
                </a>
              )}
              {publicEmail && (
                <a
                  href={`mailto:${publicEmail}`}
                  className="w-10 h-10 rounded-[10px] border border-border-strong bg-surface flex items-center justify-center text-content hover:text-brand-deep hover:border-brand transition-colors"
                  aria-label="Email de contacto"
                >
                  <FiMail size={16} />
                </a>
              )}
            </div>
          </div>

          {/* Columna 1: Tienda */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-content mb-3">Tienda</h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/catalogo?category=mujer" className="hover:text-brand-deep transition-colors">
                  Mujer
                </Link>
              </li>
              <li>
                <Link to="/catalogo?category=hombre" className="hover:text-brand-deep transition-colors">
                  Hombre
                </Link>
              </li>
              <li>
                <Link to="/catalogo?category=ninas" className="hover:text-brand-deep transition-colors">
                  Niñas
                </Link>
              </li>
              <li>
                <Link to="/catalogo?category=ninos" className="hover:text-brand-deep transition-colors">
                  Niños
                </Link>
              </li>
              <li>
                <Link to="/ofertas" className="hover:text-brand-deep transition-colors">
                  Ofertas
                </Link>
              </li>
              <li>
                <Link to="/catalogo" className="hover:text-brand-deep transition-colors">
                  Ver todo
                </Link>
              </li>
            </ul>
          </div>

          {/* Columna 2: Ayuda */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold text-content mb-3">Ayuda</h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/guia-de-talles" className="hover:text-brand-deep transition-colors">
                  Guía de talles
                </Link>
              </li>
              <li>
                <Link to="/legal#envios" className="hover:text-brand-deep transition-colors">
                  Envíos y retiros
                </Link>
              </li>
              <li>
                <Link to="/legal#cambios" className="hover:text-brand-deep transition-colors">
                  Cambios y devoluciones
                </Link>
              </li>
              <li>
                <Link to="/legal#terminos" className="hover:text-brand-deep transition-colors">
                  Términos y condiciones
                </Link>
              </li>
              <li>
                <Link to="/legal#privacidad" className="hover:text-brand-deep transition-colors">
                  Política de privacidad
                </Link>
              </li>
              <li>
                <Link
                  to="/legal#arrepentimiento"
                  className="text-content font-medium underline underline-offset-4 hover:text-brand-deep transition-colors"
                >
                  Botón de arrepentimiento / Defensa del consumidor
                </Link>
              </li>
            </ul>
          </div>

          {/* Columna 3: Contacto */}
          <div className="lg:col-span-3 space-y-2.5 text-xs">
            <h3 className="text-sm font-semibold text-content mb-3">Contacto</h3>
            <p className="flex items-start gap-2">
              <FiMapPin className="mt-0.5 shrink-0 text-content" size={14} aria-hidden="true" />
              <span>{publicAddress || themeConfig.contact.city}</span>
            </p>
            <p className="flex items-start gap-2">
              <FiInstagram className="mt-0.5 shrink-0 text-content" size={14} aria-hidden="true" />
              <a
                href={themeConfig.contact.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-content font-medium hover:text-brand-deep hover:underline"
              >
                {themeConfig.contact.instagram}
              </a>
            </p>
            {whatsappLines.map((line) => {
              const lineUrl = buildWhatsAppLineUrl(
                line.phone,
                themeConfig.contact.whatsappDefaultMessage
              );
              const formattedPhone = formatArgentinePhone(line.phone);
              if (!lineUrl) return null;
              return (
                <div key={line.phone} className="flex items-start gap-2">
                  <FaWhatsapp className="mt-0.5 shrink-0 text-content" size={14} aria-hidden="true" />
                  <div className="min-w-0">
                    <span className="block text-[11px] text-content-secondary leading-tight">
                      {line.label}
                    </span>
                    <a
                      href={lineUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-content font-medium hover:text-brand-deep hover:underline tabular-nums inline-block py-0.5"
                    >
                      {formattedPhone}
                    </a>
                  </div>
                </div>
              );
            })}
            {publicHours && (
              <p className="flex items-start gap-2">
                <FiClock className="mt-0.5 shrink-0 text-content" size={14} aria-hidden="true" />
                <span>{publicHours}</span>
              </p>
            )}
            {publicEmail && (
              <p className="flex items-start gap-2">
                <FiMail className="mt-0.5 shrink-0 text-content" size={14} aria-hidden="true" />
                <a
                  href={`mailto:${publicEmail}`}
                  className="hover:text-brand-deep hover:underline"
                >
                  {publicEmail}
                </a>
              </p>
            )}
          </div>
        </div>

        {/* Accesos demo discretos solo en mobile (<768px) */}
        {demoActive && (
          <div className="md:hidden py-2 border-t border-border flex flex-wrap items-center justify-center gap-x-2 text-xs text-content-secondary">
            <span>Modo demostración</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={resetDemoState}
              className="min-h-[44px] inline-flex items-center font-medium text-content underline underline-offset-4 hover:text-brand-deep transition-colors"
            >
              Restablecer demo
            </button>
            <span aria-hidden="true">·</span>
            <Link
              to={isAdmin ? '/admin' : '/login'}
              className="min-h-[44px] inline-flex items-center font-medium text-content underline underline-offset-4 hover:text-brand-deep transition-colors"
            >
              Acceso admin
            </Link>
          </div>
        )}

        {/* Pie legal mínimo */}
        <div className="py-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-content-secondary">
          <p>
            © {new Date().getFullYear()} Paola Calzados
            {publicLegalEntity ? ` (${publicLegalEntity})` : ''}. Todos los derechos reservados.
          </p>
          <p>Venta de calzado por mayor y por menor · Formosa</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
