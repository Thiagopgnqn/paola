import React from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiCheckCircle, FiMessageCircle, FiAlertCircle } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import themeConfig from '../config/theme';

export default function SizeGuidePage() {
  const sizeGuide = themeConfig.sizeGuide || {};
  const placeholderNotice = sizeGuide.placeholderNotice || '[MEDIDAS A CONFIRMAR CON PAOLA]';
  const isPendingMeasurements = /\[[^\]]+\]/.test(placeholderNotice);
  const steps = sizeGuide.steps || [];
  const tables = sizeGuide.tables || [];
  const whatsappUrl = themeConfig.contact.buildWhatsAppUrl(
    'Hola Paola Calzados, me medí el pie y quiero confirmar qué talle me conviene según la horma.'
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-6">
        <Link
          to="/catalogo"
          className="inline-flex items-center gap-2 min-h-[44px] px-3 -ml-3 text-sm font-medium text-content-secondary hover:text-brand-deep transition-colors"
        >
          <FiArrowLeft size={16} />
          <span>Volver al catálogo</span>
        </Link>
      </div>

      <header className="mb-8 pb-6 border-b border-border">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-deep mb-2">
          Calzado por mayor y menor
        </p>
        <h1 className="font-display text-2xl sm:text-4xl font-bold text-content mb-3">
          Guía de talles y cómo medir tu pie
        </h1>
        <p className="text-sm sm:text-base text-content-secondary max-w-2xl leading-relaxed">
          Para elegir el talle correcto sin equivocarte, medí la longitud real de tu pie en centímetros siguiendo estos tres pasos simples.
        </p>
      </header>

      {/* Instrucciones paso a paso */}
      <section aria-labelledby="como-medir-heading" className="mb-8">
        <h2
          id="como-medir-heading"
          className="font-display text-lg sm:text-xl font-bold text-content mb-4"
        >
          Cómo medir tu pie en casa
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {steps.map((step) => (
            <article
              key={step.title}
              className="bg-surface border border-border rounded-xl p-5 shadow-soft flex flex-col gap-2"
            >
              <div className="inline-flex items-center gap-2 text-brand-deep font-display font-bold text-base">
                <FiCheckCircle size={18} className="shrink-0" />
                <h3>{step.title}</h3>
              </div>
              <p className="text-sm text-content-secondary leading-relaxed">{step.description}</p>
            </article>
          ))}
        </div>

        {/* Consejo práctico + CTA WhatsApp */}
        <div className="bg-surface-elevated/70 border border-border rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <p className="text-sm font-semibold text-content flex items-center gap-2">
              <FiMessageCircle size={16} className="text-brand-deep shrink-0" />
              <span>¿Dudás entre dos talles o armás pedido mayorista?</span>
            </p>
            <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
              {sizeGuide.note}
            </p>
          </div>
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[10px] bg-brand hover:bg-brand-deep text-white font-medium text-sm transition-smooth shrink-0"
            >
              <FaWhatsapp size={18} />
              <span>Consultar por WhatsApp</span>
            </a>
          ) : (
            <Link
              to="/catalogo"
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-[10px] border border-content text-sm font-medium text-content shrink-0"
            >
              Ver catálogo
            </Link>
          )}
        </div>
      </section>

      {/* Tabla de equivalencias (solo se muestra cuando Paola confirma las medidas reales) */}
      <section aria-labelledby="tabla-talles-heading">
        <h2
          id="tabla-talles-heading"
          className="font-display text-lg sm:text-xl font-bold text-content mb-3"
        >
          Equivalencias en centímetros por línea
        </h2>

        {isPendingMeasurements ? (
          <div className="bg-surface border border-border rounded-xl p-5 flex items-start gap-3">
            <FiAlertCircle size={20} className="text-brand-deep shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-content">
                Tabla oficial de medidas en preparación
              </p>
              <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                Cada línea y horma (sandalias, zapatillas, borcegos o infantil) puede tener leves diferencias de calce. Mientras confirmamos la tabla oficial con el local, medí tu pie en cm con los pasos de arriba y escribinos por WhatsApp para asesorarte según el modelo que elijas.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {tables.map((table) => (
              <div key={table.id} className="bg-surface border border-border rounded-xl overflow-hidden shadow-soft">
                <div className="px-4 py-3 border-b border-border bg-surface-elevated/50">
                  <h3 id={`size-table-${table.id}`} className="text-sm font-display font-bold text-content">
                    {table.title}
                  </h3>
                </div>
                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby={`size-table-${table.id}`}
                  className="overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-border bg-surface-elevated/30 text-xs uppercase tracking-wider text-content-secondary">
                        <th scope="col" className="py-3 px-4 font-semibold">Talle AR</th>
                        <th scope="col" className="py-3 px-4 font-semibold">Largo del pie (cm)</th>
                        <th scope="col" className="py-3 px-4 font-semibold">Referencia</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {table.rows.map((row) => (
                        <tr key={row.talle} className="hover:bg-surface-elevated/30 transition-colors">
                          <td className="py-2.5 px-4 font-semibold text-content">{row.talle}</td>
                          <td className="py-2.5 px-4 text-content">{row.cm} cm</td>
                          <td className="py-2.5 px-4 text-content-secondary text-xs">{row.note || 'Calce estándar'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
