import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import useSEO from '../hooks/useSEO';
import themeConfig from '../config/theme';
import { cleanPublicText } from '../utils/placeholders';
import {
  FiShield,
  FiTruck,
  FiRefreshCw,
  FiFileText,
  FiArrowLeft,
  FiTag,
  FiAlertCircle,
} from 'react-icons/fi';

const LegalPage = () => {
  const { hash } = useLocation();

  const publicAddress = cleanPublicText(themeConfig.contact.address);
  const publicPhone = cleanPublicText(themeConfig.contact.phoneDisplay);
  const publicEmail = cleanPublicText(themeConfig.contact.email);
  const publicSchedule = cleanPublicText(themeConfig.contact.schedule);
  const publicDeliveryZone = cleanPublicText(themeConfig.contact.deliveryZone);
  const publicLegalName = cleanPublicText(themeConfig.contact.legalName);
  const publicShippingNotice = cleanPublicText(themeConfig.policies.shippingNotice);
  const publicReturnsNotice = cleanPublicText(themeConfig.policies.returnsPolicyNotice);
  const publicWholesaleMin = cleanPublicText(themeConfig.policies.wholesaleMinimum);
  const publicRegretNotice = cleanPublicText(themeConfig.policies.regretButtonNotice);

  useSEO({
    title: `Información legal, cambios y envíos | ${themeConfig.brand.name}`,
    description:
      'Políticas de venta por mayor y menor, envíos, cambios, privacidad y botón de arrepentimiento de Paola Calzados en Formosa, Argentina.',
  });

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.replace('#', ''));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [hash]);

  return (
    <div className="bg-canvas min-h-screen py-12 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <Link
            to="/"
            className="inline-flex items-center text-sm font-medium text-content-secondary hover:text-brand-deep mb-4 transition-colors"
          >
            <FiArrowLeft className="mr-1.5" />
            Volver al inicio
          </Link>
          <h1 className="text-2xl sm:text-[32px] font-semibold text-content">
            Políticas, privacidad y términos
          </h1>
        </div>

        {/* 1. Sobre Paola Calzados */}
        <section id="nosotros" className="bg-surface p-6 sm:p-8 rounded-[12px] border border-border space-y-3">
          <h2 className="text-lg font-semibold text-content">Sobre Paola Calzados</h2>
          <p className="text-sm text-content-secondary leading-relaxed">
            Paola Calzados se dedica a la venta de calzado por mayor y por menor en {themeConfig.contact.city}. Ofrecemos modelos para mujer, hombre, niñas y niños con atención directa y seguimiento de pedidos vía WhatsApp e Instagram ({themeConfig.contact.instagram}).
          </p>
          <div className="pt-2 text-xs text-content-secondary space-y-1">
            {publicAddress && (
              <p>
                <strong className="text-content">Local / Dirección:</strong> {publicAddress}
              </p>
            )}
            {publicPhone && (
              <p>
                <strong className="text-content">WhatsApp:</strong> {publicPhone}
              </p>
            )}
            {publicEmail && (
              <p>
                <strong className="text-content">Correo electrónico:</strong> {publicEmail}
              </p>
            )}
            {publicSchedule && (
              <p>
                <strong className="text-content">Horarios de atención:</strong> {publicSchedule}
              </p>
            )}
            {publicDeliveryZone && (
              <p>
                <strong className="text-content">Zona de cobertura:</strong> {publicDeliveryZone}
              </p>
            )}
            {publicLegalName && (
              <p>
                <strong className="text-content">Titular / Razón Social y CUIT:</strong>{' '}
                {publicLegalName}
              </p>
            )}
          </div>
        </section>

        {/* 2. Envíos y Retiros */}
        <section id="envios" className="bg-surface p-6 sm:p-8 rounded-[12px] border border-border space-y-3">
          <div className="flex items-center gap-2.5">
            <FiTruck className="text-content text-lg" />
            <h2 className="text-lg font-semibold text-content">Envíos y retiros</h2>
          </div>
          <p className="text-sm text-content-secondary leading-relaxed">
            {publicShippingNotice ||
              'Coordinamos las entregas y retiros directamente por WhatsApp una vez confirmado tu pedido, informándote opciones de envío y costos vigentes según tu localidad.'}
          </p>
        </section>

        {/* 3. Cambios y Devoluciones */}
        <section id="cambios" className="bg-surface p-6 sm:p-8 rounded-[12px] border border-border space-y-3">
          <div className="flex items-center gap-2.5">
            <FiRefreshCw className="text-content text-lg" />
            <h2 className="text-lg font-semibold text-content">Cambios y devoluciones</h2>
          </div>
          <p className="text-sm text-content-secondary leading-relaxed">
            {publicReturnsNotice ||
              'Para gestionar un cambio de talle o consulta por falla de fabricación, escribinos por WhatsApp indicando tu número de pedido y te informamos los pasos vigentes.'}
          </p>
        </section>

        {/* 4. Privacidad y Protección de Datos */}
        <section id="privacidad" className="bg-surface p-6 sm:p-8 rounded-[12px] border border-border space-y-3">
          <div className="flex items-center gap-2.5">
            <FiShield className="text-content text-lg" />
            <h2 className="text-lg font-semibold text-content">Política de privacidad</h2>
          </div>
          <p className="text-sm text-content-secondary leading-relaxed">
            Los datos de contacto y entrega proporcionados durante el checkout se utilizan exclusivamente para procesar tu pedido y coordinar el envío o retiro en {themeConfig.brand.name}. No vendemos ni cedemos tus datos personales a terceros, cumpliendo con la Ley 25.326 de Protección de los Datos Personales.
            {publicEmail ? ` Podés solicitar la actualización o baja escribiendo a ${publicEmail}.` : ''}
          </p>
        </section>

        {/* 5. Términos y Condiciones */}
        <section id="terminos" className="bg-surface p-6 sm:p-8 rounded-[12px] border border-border space-y-3">
          <div className="flex items-center gap-2.5">
            <FiFileText className="text-content text-lg" />
            <h2 className="text-lg font-semibold text-content">
              Términos y condiciones (Mayor y menor)
            </h2>
          </div>
          <p className="text-sm text-content-secondary leading-relaxed">
            Todos los precios expresados en el sitio están en pesos argentinos (ARS).
            {publicWholesaleMin
              ? ` Para pedidos mayoristas rigen las condiciones definidas por el comercio: ${publicWholesaleMin}.`
              : ' Para compras mayoristas, consultanos por precios mayoristas y condiciones por WhatsApp.'}{' '}
            Los precios y el stock de talles y colores se confirman al momento de emitir el pedido.
          </p>
        </section>

        {/* 6. Términos de Promociones */}
        <section id="promociones" className="bg-surface p-6 sm:p-8 rounded-[12px] border border-border space-y-3">
          <div className="flex items-center gap-2.5">
            <FiTag className="text-content text-lg" />
            <h2 className="text-lg font-semibold text-content">
              Promociones, campañas y cupones
            </h2>
          </div>
          <div className="text-sm text-content-secondary space-y-2.5 leading-relaxed">
            <p>
              El precio de referencia tachado únicamente se muestra si coincide fehacientemente con el precio vigente del producto o variante durante los últimos 30 días corridos.
            </p>
            <p>
              Las promociones y cupones rigen durante el período informado o hasta agotar el stock disponible, y no son acumulables entre sí salvo indicación expresa.
            </p>
          </div>
        </section>

        {/* 7. Botón de Arrepentimiento */}
        <section
          id="arrepentimiento"
          className="bg-surface-elevated p-6 sm:p-8 rounded-[12px] border border-border space-y-3"
        >
          <div className="flex items-center gap-2.5">
            <FiAlertCircle className="text-content text-lg shrink-0" />
            <h2 className="text-lg font-semibold text-content">
              Botón de arrepentimiento / Defensa del consumidor
            </h2>
          </div>
          <p className="text-sm text-content-secondary leading-relaxed">
            {publicRegretNotice ||
              'Para solicitar la revocación de una compra a distancia o realizar una consulta conforme a la normativa vigente de Defensa de las y los Consumidores (Ley 24.240), comunicate con nosotros por WhatsApp o por nuestros canales oficiales indicando tu número de pedido.'}
          </p>
        </section>
      </div>
    </div>
  );
};

export default LegalPage;
