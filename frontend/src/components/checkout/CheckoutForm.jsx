import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useCart from '../../hooks/useCart';
import useAuth from '../../hooks/useAuth';
import Input from '../ui/Input';
import Button from '../ui/Button';
import Spinner from '../ui/Spinner';
import client from '../../api/client';
import { trackPurchase } from '../../utils/metaPixel';
import { formatVariantDescription } from '../../context/CartContext';
import { getStoredUTM } from '../../utils/utmTracker';
import { FaWhatsapp } from 'react-icons/fa';
import { FiAlertCircle, FiTruck, FiMapPin } from 'react-icons/fi';
import themeConfig from '../../config/theme';

const ARGENTINA_PROVINCES = [
  'Formosa',
  'Buenos Aires',
  'Ciudad Autónoma de Buenos Aires',
  'Catamarca',
  'Chaco',
  'Chubut',
  'Córdoba',
  'Corrientes',
  'Entre Ríos',
  'Jujuy',
  'La Pampa',
  'La Rioja',
  'Mendoza',
  'Misiones',
  'Neuquén',
  'Río Negro',
  'Salta',
  'San Juan',
  'San Luis',
  'Santa Cruz',
  'Santa Fe',
  'Santiago del Estero',
  'Tierra del Fuego',
  'Tucumán',
];

const FIELD_LABELS = {
  customerName: 'Nombre y apellido',
  customerPhone: 'WhatsApp',
  customerEmail: 'Email',
  customerAddress: 'Dirección',
  customerCity: 'Localidad',
  customerProvince: 'Provincia',
  customerPostalCode: 'Código postal',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateFieldValue = (field, value, deliveryMethod) => {
  const val = String(value || '').trim();
  const isDelivery = deliveryMethod === 'DELIVERY';

  if (field === 'customerName') {
    if (!val) return 'Ingresá tu nombre y apellido.';
    if (val.length < 2) return 'Ingresá al menos 2 caracteres.';
    return '';
  }

  if (field === 'customerPhone') {
    const digits = val.replace(/\D/g, '');
    if (!val) return 'Ingresá tu número de WhatsApp.';
    if (digits.length < 6) return 'Ingresá un teléfono válido (al menos 6 dígitos).';
    return '';
  }

  if (field === 'customerEmail') {
    if (!val) return '';
    if (!EMAIL_RE.test(val)) return 'Ingresá un email válido (ej. nombre@correo.com).';
    return '';
  }

  if (isDelivery && field === 'customerAddress') {
    if (!val) return 'Ingresá la dirección de entrega.';
    return '';
  }

  if (isDelivery && field === 'customerCity') {
    if (!val) return 'Ingresá tu localidad.';
    return '';
  }

  if (isDelivery && field === 'customerProvince') {
    if (!val) return 'Elegí una provincia.';
    return '';
  }

  if (isDelivery && field === 'customerPostalCode') {
    if (!val) return 'Ingresá tu código postal.';
    return '';
  }

  return '';
};

const CheckoutForm = ({ onOrderSuccess }) => {
  const {
    items,
    cartTotal,
    clearCart,
    couponCode,
    quote,
    paymentMethod,
    setPaymentMethod,
    setDeliveryMethod,
    transferDiscountPercent,
    transferDiscountEnabled,
    storeSettings,
    effectiveStoreSettings,
    hasStockIssues,
  } = useCart();
  const hideTransferDiscount = Boolean(
    quote?.wholesale?.applied &&
      !(effectiveStoreSettings?.wholesale?.stackWithPaymentDiscount)
  );
  const { user } = useAuth();
  const navigate = useNavigate();

  const pickupAvailable = storeSettings?.freePickupEnabled !== false;

  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    customerProvince: 'Formosa',
    customerCity: '',
    customerPostalCode: '',
    customerAddress: '',
    deliveryMethod: 'DELIVERY',
    comments: '',
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const fieldRefs = useRef({});
  const announceTimerRef = useRef(null);

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        customerName: prev.customerName || user.name || '',
        customerEmail: prev.customerEmail || user.email || '',
        customerPhone: prev.customerPhone || user.phone || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!pickupAvailable && formData.deliveryMethod === 'PICKUP') {
      setFormData((prev) => ({ ...prev, deliveryMethod: 'DELIVERY' }));
      setDeliveryMethod?.('DELIVERY');
    }
  }, [pickupAvailable, formData.deliveryMethod, setDeliveryMethod]);

  useEffect(() => {
    return () => clearTimeout(announceTimerRef.current);
  }, []);

  const announceFieldError = (field, message) => {
    clearTimeout(announceTimerRef.current);
    if (!message) {
      setLiveAnnouncement('');
      return;
    }
    const label = FIELD_LABELS[field] || field;
    announceTimerRef.current = setTimeout(() => {
      setLiveAnnouncement(`${label}: ${message}`);
    }, 350);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (touched[name] || submitAttempted) {
      const nextErr = validateFieldValue(name, value, formData.deliveryMethod);
      setFieldErrors((prev) => ({ ...prev, [name]: nextErr }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const err = validateFieldValue(name, value, formData.deliveryMethod);
    setFieldErrors((prev) => ({ ...prev, [name]: err }));
    announceFieldError(name, err);
  };

  const handleDeliveryChange = (method) => {
    setFormData((prev) => ({
      ...prev,
      deliveryMethod: method,
    }));
    setDeliveryMethod?.(method);
    if (method === 'PICKUP') {
      setFieldErrors((prev) => ({
        ...prev,
        customerAddress: '',
        customerCity: '',
        customerProvince: '',
        customerPostalCode: '',
      }));
    }
  };

  const validateAll = () => {
    const fieldsToCheck = [
      'customerName',
      'customerPhone',
      'customerEmail',
      ...(formData.deliveryMethod === 'DELIVERY'
        ? ['customerAddress', 'customerCity', 'customerProvince', 'customerPostalCode']
        : []),
    ];

    const nextErrors = {};
    for (const f of fieldsToCheck) {
      const err = validateFieldValue(f, formData[f], formData.deliveryMethod);
      if (err) nextErrors[f] = err;
    }
    setFieldErrors(nextErrors);
    return { nextErrors, orderedFields: fieldsToCheck };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitAttempted(true);
    setServerError('');

    if (items.length === 0) {
      setServerError('Tu carrito está vacío.');
      return;
    }

    if (hasStockIssues) {
      setServerError('Hay productos en tu carrito que superan el stock disponible. Volvé al carrito para ajustarlos.');
      return;
    }

    const { nextErrors, orderedFields } = validateAll();
    const firstInvalidField = orderedFields.find((f) => nextErrors[f]);
    if (firstInvalidField) {
      fieldRefs.current[firstInvalidField]?.focus();
      return;
    }

    setLoading(true);
    try {
      const isPickup = formData.deliveryMethod === 'PICKUP';
      const fullAddress = isPickup
        ? 'Retiro en local'
        : [
            formData.customerAddress.trim(),
            formData.customerCity.trim(),
            formData.customerPostalCode.trim()
              ? `CP ${formData.customerPostalCode.trim()}`
              : '',
            formData.customerProvince.trim(),
          ]
            .filter(Boolean)
            .join(', ');

      const orderItems = items.map((item) => ({
        productId: item.product.id || item.product._id,
        variantId: item.variant?.id || null,
        variantDescription:
          item.variantDescription || formatVariantDescription(item.variant) || null,
        quantity: item.quantity,
      }));

      const orderData = {
        customerName: formData.customerName.trim(),
        customerPhone: formData.customerPhone.trim(),
        customerEmail: formData.customerEmail.trim(),
        customerAddress: fullAddress,
        customerProvince: formData.customerProvince.trim() || 'Formosa',
        customerCity: formData.customerCity.trim() || 'Formosa Capital',
        customerPostalCode: formData.customerPostalCode.trim() || '3600',
        deliveryMethod: formData.deliveryMethod,
        paymentMethod: transferDiscountEnabled ? paymentMethod || 'TRANSFER' : 'OTHER',
        couponCode: quote?.coupon?.code || (couponCode && !quote?.couponError ? couponCode.trim() : undefined),
        comments: formData.comments?.trim() || undefined,
        items: orderItems,
        ...getStoredUTM(),
      };

      const res = await client.post('/orders', orderData);
      const createdOrder = res.data;
      const link = createdOrder?.whatsappLink || '';

      trackPurchase({
        orderId: createdOrder?.id,
        items,
        total: cartTotal,
      });

      const confirmationPayload = {
        order: createdOrder,
        whatsappLink: link,
      };

      try {
        sessionStorage.setItem('paola_last_order', JSON.stringify(confirmationPayload));
      } catch {
        // ignore storage errors
      }

      if (link) {
        window.open(link, '_blank', 'noopener,noreferrer');
      }

      onOrderSuccess?.();
      clearCart();
      navigate('/pedido/confirmado', { state: confirmationPayload, replace: true });
    } catch (err) {
      const errorMsg =
        err.response?.data?.error ||
        err.response?.data?.errors?.[0]?.message ||
        'No pudimos registrar el pedido. Revisá los datos ingresados o escribinos por WhatsApp.';
      setServerError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const activeErrorEntries = Object.entries(fieldErrors).filter(([, msg]) => Boolean(msg));

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-surface p-6 sm:p-8 rounded-[12px] border border-border space-y-8"
    >
      {/* Región viva cortés para anunciar errores de campo al salir */}
      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      {/* Resumen de errores al enviar */}
      {submitAttempted && activeErrorEntries.length > 0 && (
        <div
          role="alert"
          className="p-4 rounded-[10px] bg-status-error-bg border border-status-error-border text-sm text-status-error space-y-1.5"
        >
          <p className="font-semibold flex items-center gap-2">
            <FiAlertCircle size={16} aria-hidden="true" />
            <span>Revisá los siguientes campos para continuar:</span>
          </p>
          <ul className="list-disc pl-5 text-xs space-y-1">
            {activeErrorEntries.map(([field, msg]) => (
              <li key={field}>
                <button
                  type="button"
                  onClick={() => fieldRefs.current[field]?.focus()}
                  className="underline underline-offset-2 text-left hover:opacity-80"
                >
                  {FIELD_LABELS[field] || field}: {msg}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 1. Contacto */}
      <section aria-labelledby="checkout-step-1" className="space-y-4">
        <h2
          id="checkout-step-1"
          className="text-lg font-semibold text-content pb-2 border-b border-border"
        >
          1. Contacto
        </h2>

        <div className="space-y-4">
          <Input
            ref={(el) => {
              fieldRefs.current.customerName = el;
            }}
            label="Nombre y apellido"
            name="customerName"
            autoComplete="name"
            required
            value={formData.customerName}
            onChange={handleChange}
            onBlur={handleBlur}
            error={fieldErrors.customerName}
            placeholder="Ej: Carolina Pérez"
          />

          <Input
            ref={(el) => {
              fieldRefs.current.customerPhone = el;
            }}
            label="WhatsApp"
            type="tel"
            inputMode="tel"
            name="customerPhone"
            autoComplete="tel"
            required
            value={formData.customerPhone}
            onChange={handleChange}
            onBlur={handleBlur}
            error={fieldErrors.customerPhone}
            placeholder="Ej: 370 496 8908"
          />

          <Input
            ref={(el) => {
              fieldRefs.current.customerEmail = el;
            }}
            label="Email"
            optional
            type="email"
            name="customerEmail"
            autoComplete="email"
            value={formData.customerEmail}
            onChange={handleChange}
            onBlur={handleBlur}
            error={fieldErrors.customerEmail}
            placeholder="nombre@correo.com"
          />
        </div>
      </section>

      {/* 2. Entrega */}
      <section aria-labelledby="checkout-step-2" className="space-y-4">
        <h2
          id="checkout-step-2"
          className="text-lg font-semibold text-content pb-2 border-b border-border"
        >
          2. Entrega
        </h2>

        <div className={`grid grid-cols-1 ${pickupAvailable ? 'sm:grid-cols-2' : ''} gap-3`}>
          <button
            type="button"
            onClick={() => handleDeliveryChange('DELIVERY')}
            aria-pressed={formData.deliveryMethod === 'DELIVERY'}
            className={`min-h-[56px] p-4 rounded-[10px] border text-left transition-colors flex items-start gap-3 ${
              formData.deliveryMethod === 'DELIVERY'
                ? 'bg-surface-elevated border-brand text-content'
                : 'bg-surface border-border-strong text-content-secondary hover:border-content'
            }`}
          >
            <FiTruck className="text-content mt-0.5 shrink-0" size={18} aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-content">Envío a domicilio</p>
              <p className="text-xs text-content-secondary mt-0.5">
                Coordinamos por WhatsApp (todo el país)
              </p>
            </div>
          </button>

          {pickupAvailable && (
            <button
              type="button"
              onClick={() => handleDeliveryChange('PICKUP')}
              aria-pressed={formData.deliveryMethod === 'PICKUP'}
              className={`min-h-[56px] p-4 rounded-[10px] border text-left transition-colors flex items-start gap-3 ${
                formData.deliveryMethod === 'PICKUP'
                  ? 'bg-surface-elevated border-brand text-content'
                  : 'bg-surface border-border-strong text-content-secondary hover:border-content'
              }`}
            >
              <FiMapPin className="text-content mt-0.5 shrink-0" size={18} aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-content">Retiro en local</p>
                <p className="text-xs text-content-secondary mt-0.5">
                  {themeConfig.store?.address ||
                    'Barrio Los Inmigrantes, Mz 35, Cs 25 (Circuito 5), Formosa'}
                </p>
              </div>
            </button>
          )}
        </div>

        {formData.deliveryMethod === 'DELIVERY' && (
          <div className="space-y-4 pt-1">
            <Input
              ref={(el) => {
                fieldRefs.current.customerAddress = el;
              }}
              label="Dirección"
              name="customerAddress"
              autoComplete="street-address"
              required
              value={formData.customerAddress}
              onChange={handleChange}
              onBlur={handleBlur}
              error={fieldErrors.customerAddress}
              placeholder="Calle, altura y piso o depto"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Input
                ref={(el) => {
                  fieldRefs.current.customerCity = el;
                }}
                label="Localidad"
                name="customerCity"
                autoComplete="address-level2"
                required
                value={formData.customerCity}
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldErrors.customerCity}
                placeholder="Ej: Formosa Capital"
              />

              <div>
                <label
                  htmlFor="customerProvince"
                  className="block text-sm font-medium text-content mb-1.5"
                >
                  Provincia
                </label>
                <select
                  ref={(el) => {
                    fieldRefs.current.customerProvince = el;
                  }}
                  id="customerProvince"
                  name="customerProvince"
                  autoComplete="address-level1"
                  required
                  aria-invalid={fieldErrors.customerProvince ? 'true' : 'false'}
                  aria-describedby={fieldErrors.customerProvince ? 'customerProvince-error' : undefined}
                  value={formData.customerProvince}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={`block w-full min-h-[44px] rounded-[10px] bg-surface border text-content text-sm py-2 px-3 transition-colors focus:outline-none focus:ring-2 ${
                    fieldErrors.customerProvince
                      ? 'border-status-error focus:border-status-error focus:ring-status-error/20'
                      : 'border-border-strong focus:border-brand focus:ring-brand/20'
                  }`}
                >
                  {ARGENTINA_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
                {fieldErrors.customerProvince && (
                  <p
                    id="customerProvince-error"
                    className="mt-1.5 text-xs text-status-error font-medium"
                  >
                    {fieldErrors.customerProvince}
                  </p>
                )}
              </div>

              <div className="md:col-span-2 lg:col-span-1">
                <Input
                  ref={(el) => {
                    fieldRefs.current.customerPostalCode = el;
                  }}
                  label="Código postal"
                  name="customerPostalCode"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  required
                  value={formData.customerPostalCode}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={fieldErrors.customerPostalCode}
                  placeholder="Ej: 3600"
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 3. Medio de pago preferido SOLO si está habilitado/confirmado */}
      {transferDiscountEnabled && (
        <section aria-labelledby="checkout-step-3" className="space-y-4">
          <h2
            id="checkout-step-3"
            className="text-lg font-semibold text-content pb-2 border-b border-border"
          >
            3. Medio de pago preferido
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPaymentMethod('TRANSFER')}
              aria-pressed={paymentMethod === 'TRANSFER'}
              className={`min-h-[56px] p-4 rounded-[10px] border text-left transition-colors ${
                paymentMethod === 'TRANSFER'
                  ? 'bg-surface-elevated border-brand text-content'
                  : 'bg-surface border-border-strong text-content-secondary hover:border-content'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-content">Transferencia bancaria</span>
                {!hideTransferDiscount && (
                  <span className="text-xs font-semibold text-brand-deep tabular-nums">
                    -{transferDiscountPercent}%
                  </span>
                )}
              </div>
              <p className="text-xs text-content-secondary mt-1">
                {hideTransferDiscount
                  ? 'No aplica a precios mayoristas'
                  : `${transferDiscountPercent}% de descuento sobre productos.`}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod('OTHER')}
              aria-pressed={paymentMethod === 'OTHER'}
              className={`min-h-[56px] p-4 rounded-[10px] border text-left transition-colors ${
                paymentMethod === 'OTHER'
                  ? 'bg-surface-elevated border-brand text-content'
                  : 'bg-surface border-border-strong text-content-secondary hover:border-content'
              }`}
            >
              <span className="text-sm font-semibold text-content block">
                Otro medio a coordinar
              </span>
              <p className="text-xs text-content-secondary mt-1">
                Lo acordás con {themeConfig.brand.shortName} por WhatsApp.
              </p>
            </button>
          </div>
        </section>
      )}

      {/* 4. Notas (opcional) */}
      <section aria-labelledby="checkout-step-4" className="space-y-3">
        <h2
          id="checkout-step-4"
          className="text-lg font-semibold text-content pb-2 border-b border-border"
        >
          {transferDiscountEnabled ? '4' : '3'}. Notas{' '}
          <span className="text-sm font-normal text-content-secondary">(opcional)</span>
        </h2>

        <div>
          <label htmlFor="checkout-comments" className="block text-sm font-medium text-content mb-1.5">
            <span>Aclaraciones</span>
            <span className="text-xs font-normal text-content-secondary ml-1.5">(opcional)</span>
          </label>
          <textarea
            id="checkout-comments"
            name="comments"
            rows={3}
            value={formData.comments}
            onChange={handleChange}
            className="block w-full rounded-[10px] border border-border-strong bg-surface text-content text-sm p-3 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 placeholder:text-content-secondary/65"
            placeholder="Ej: Horario de entrega o consulta de compra mayorista"
          />
        </div>
      </section>

      {serverError && (
        <div
          role="alert"
          className="text-status-error text-sm bg-status-error-bg p-3.5 rounded-[10px] border border-status-error-border font-medium"
        >
          {serverError}
        </div>
      )}

      {/* Botón único y grande */}
      <div className="pt-2 space-y-2.5">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          disabled={loading}
          className="min-h-[48px] text-base"
        >
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <Spinner size="sm" />
              <span>Enviando…</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-2">
              <FaWhatsapp size={18} aria-hidden="true" />
              <span>Enviar pedido por WhatsApp</span>
            </span>
          )}
        </Button>

        <p className="text-center text-xs text-content-secondary">
          Se abre WhatsApp con tu pedido listo. {themeConfig.brand.shortName} lo confirma con vos.
        </p>
      </div>
    </form>
  );
};

export default CheckoutForm;
