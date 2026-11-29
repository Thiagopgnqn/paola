import React, { useState, useEffect, useMemo } from 'react';
import client from '../../api/client';
import themeConfig from '../../config/theme';
import { getPendingPlaceholdersReport } from '../../utils/placeholders';
import {
  FiSave,
  FiCheckCircle,
  FiAlertTriangle,
  FiRefreshCw,
  FiChevronDown,
  FiX,
} from 'react-icons/fi';

const CHECKLIST_DISMISS_KEY = 'paola_settings_checklist_dismissed_v1';
const CHECKLIST_GROUPS = ['Datos del negocio', 'Políticas', 'Valores de ejemplo'];

const DEFAULT_SETTINGS = {
  shippingCost: 4500,
  shippingCostConfirmed: false,
  freeShippingThreshold: 45000,
  freeShippingThresholdConfirmed: false,
  freePickupEnabled: true,
  transferDiscountPercent: 10,
  transferDiscountEnabled: true,
  transferDiscountConfirmed: false,
  priceHistoryDays: 30,
  wholesale: {
    minPairs: 6,
    stackWithPromos: false,
    stackWithCoupons: false,
    stackWithPaymentDiscount: false,
    confirmed: false,
  },
  generalTermsText: 'Venta de calzado por mayor y por menor en Formosa. Mayorista a partir de 6 pares, surtidos o iguales.',
  shippingNoticeText: 'Envíos a todo el país y al interior de Formosa — [COSTOS Y PLAZOS DE ENVÍO].',
  bankTransferInstructions: 'Transferencia bancaria. Te enviaremos los datos de CBU y Alias al confirmar el pedido por WhatsApp.',
};

const SettingsPage = () => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [savedSnapshot, setSavedSnapshot] = useState(JSON.stringify(DEFAULT_SETTINGS));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [checklistExpanded, setChecklistExpanded] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [checklistDismissed, setChecklistDismissed] = useState(() => {
    try {
      return (
        typeof sessionStorage !== 'undefined' &&
        sessionStorage.getItem(CHECKLIST_DISMISS_KEY) === '1'
      );
    } catch {
      return false;
    }
  });

  const fetchSettings = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const res = await client.get('/settings');
      if (res.data) {
        const merged = {
          ...DEFAULT_SETTINGS,
          ...res.data,
          wholesale: {
            ...DEFAULT_SETTINGS.wholesale,
            ...(res.data.wholesale || {}),
          },
        };
        setSettings(merged);
        setSavedSnapshot(JSON.stringify(merged));
      }
    } catch (err) {
      console.warn('Error al cargar configuración:', err);
      setErrorMessage('No se pudo cargar la configuración remota. Mostrando valores locales.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const isDirty = useMemo(
    () => JSON.stringify(settings) !== savedSnapshot,
    [settings, savedSnapshot]
  );

  const handleChange = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      [field]: value,
    }));
    setSuccessMessage('');
  };

  const handleWholesaleChange = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      wholesale: {
        ...DEFAULT_SETTINGS.wholesale,
        ...(prev.wholesale || {}),
        [field]: value,
      },
    }));
    setSuccessMessage('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMessage('');
    setErrorMessage('');

    try {
      const payload = {
        shippingCost: Math.max(0, Math.round(Number(settings.shippingCost) || 0)),
        shippingCostConfirmed: Boolean(settings.shippingCostConfirmed),
        freeShippingThreshold: Math.max(0, Math.round(Number(settings.freeShippingThreshold) || 0)),
        freeShippingThresholdConfirmed: Boolean(settings.freeShippingThresholdConfirmed),
        freePickupEnabled: Boolean(settings.freePickupEnabled),
        transferDiscountPercent: Math.max(
          0,
          Math.min(100, Math.round(Number(settings.transferDiscountPercent) || 0))
        ),
        transferDiscountEnabled: Boolean(settings.transferDiscountEnabled),
        transferDiscountConfirmed: Boolean(settings.transferDiscountConfirmed),
        priceHistoryDays: Math.max(1, Math.round(Number(settings.priceHistoryDays) || 30)),
        wholesale: {
          minPairs: Math.max(1, Math.round(Number(settings.wholesale?.minPairs) || 6)),
          stackWithPromos: Boolean(settings.wholesale?.stackWithPromos),
          stackWithCoupons: Boolean(settings.wholesale?.stackWithCoupons),
          stackWithPaymentDiscount: Boolean(settings.wholesale?.stackWithPaymentDiscount),
          confirmed: Boolean(settings.wholesale?.confirmed),
        },
        generalTermsText: settings.generalTermsText || '',
        shippingNoticeText: settings.shippingNoticeText || '',
        bankTransferInstructions: settings.bankTransferInstructions || '',
      };

      const res = await client.put('/settings', payload);
      const next = res.data
        ? {
            ...settings,
            ...res.data,
            wholesale: {
              ...DEFAULT_SETTINGS.wholesale,
              ...payload.wholesale,
              ...(res.data.wholesale || {}),
            },
          }
        : { ...settings, ...payload };
      setSettings(next);
      setSavedSnapshot(JSON.stringify(next));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('paola:settings-updated', { detail: next }));
      }
      setSuccessMessage('Configuración guardada.');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      console.error('Error al guardar configuración:', err);
      setErrorMessage(
        err.response?.data?.error || err.message || 'Error al guardar la configuración'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    if (window.confirm('¿Deseás restaurar los valores de configuración por defecto?')) {
      setSettings(DEFAULT_SETTINGS);
      setSuccessMessage('');
    }
  };

  const pendingPlaceholders = useMemo(
    () => getPendingPlaceholdersReport(themeConfig, settings),
    [settings]
  );

  const groupedChecklist = useMemo(() => {
    return CHECKLIST_GROUPS.map((groupName) => ({
      name: groupName,
      items: pendingPlaceholders.filter(
        (item) => (item.group || 'Datos del negocio') === groupName
      ),
    })).filter((g) => g.items.length > 0);
  }, [pendingPlaceholders]);

  const handleDismissChecklist = () => {
    setChecklistDismissed(true);
    try {
      sessionStorage?.setItem(CHECKLIST_DISMISS_KEY, '1');
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[360px]">
        <FiRefreshCw className="w-7 h-7 text-content-secondary animate-spin mb-3" />
        <p className="text-sm text-content-secondary">Cargando configuración…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-border">
        <div>
          <h1 className="text-2xl font-semibold text-content">
            Configuración de la tienda
          </h1>
          <p className="text-sm text-content-secondary mt-1">
            Envíos, bonificación por transferencia, historial de precios y textos generales.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="min-h-[44px] self-start sm:self-auto px-3.5 rounded-[10px] text-xs font-medium text-content bg-surface border border-border-strong hover:border-content transition-colors inline-flex items-center gap-2"
        >
          <FiRefreshCw size={14} aria-hidden="true" />
          <span>Restaurar valores iniciales</span>
        </button>
      </div>

      {successMessage && (
        <div
          role="status"
          className="p-4 rounded-[12px] bg-status-success-bg border border-status-success-border text-status-success text-sm font-medium flex items-center gap-3"
        >
          <FiCheckCircle className="w-5 h-5 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-[12px] bg-status-error-bg border border-status-error-border text-status-error text-sm font-medium flex items-center gap-3"
        >
          <FiAlertTriangle className="w-5 h-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {pendingPlaceholders.length > 0 && !checklistDismissed && (
        <section
          aria-labelledby="pending-placeholders-heading"
          className="p-4 sm:p-5 rounded-[12px] bg-status-warning-bg border border-status-warning-border space-y-3"
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <FiAlertTriangle className="w-5 h-5 text-status-warning shrink-0 mt-0.5" />
              <div className="min-w-0">
                <h2
                  id="pending-placeholders-heading"
                  className="text-base font-semibold text-content"
                >
                  Datos pendientes de completar ({pendingPlaceholders.length})
                </h2>
                <p className="text-xs text-content-secondary mt-0.5">
                  {pendingPlaceholders.length} datos por confirmar antes de publicar la tienda.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setChecklistExpanded((prev) => !prev)}
                aria-expanded={checklistExpanded}
                className="min-h-[44px] px-3 rounded-[8px] bg-surface border border-border-strong text-xs font-medium text-content inline-flex items-center gap-1.5 hover:border-content transition-colors"
              >
                <span>{checklistExpanded ? 'Ocultar' : 'Ver detalle'}</span>
                <FiChevronDown
                  size={14}
                  aria-hidden="true"
                  className={`transition-transform ${checklistExpanded ? 'rotate-180' : ''}`}
                />
              </button>

              <button
                type="button"
                onClick={handleDismissChecklist}
                aria-label="Cerrar recordatorio por esta sesión"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[8px] text-content-secondary hover:text-content hover:bg-surface/60 transition-colors"
              >
                <FiX size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          {checklistExpanded && (
            <div className="space-y-4 pt-1">
              {groupedChecklist.map((group) => (
                <div key={group.name} className="space-y-2">
                  <h3 className="text-xs font-semibold text-content-secondary">
                    {group.name}
                  </h3>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {group.items.map((item) => (
                      <li
                        key={item.token}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 bg-surface border border-status-warning-border/60 rounded-[10px] px-3 py-2 text-xs min-w-0"
                      >
                        <span className="font-medium text-content min-w-0">
                          {item.label}
                        </span>
                        <span className="text-[11px] text-content-secondary shrink-0">
                          {item.ownerNote || 'Lo definimos juntos'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="p-5 sm:p-6 rounded-[12px] bg-surface border border-border space-y-4">
          <h2 className="text-base font-semibold text-content pb-3 border-b border-border">
            Envíos y logística
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                <label
                  htmlFor="settings-shipping-cost"
                  className="text-sm font-medium text-content"
                >
                  Costo base de envío ($)
                </label>
                {!settings.shippingCostConfirmed && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-status-warning-bg text-status-warning border border-status-warning-border">
                    Valor de ejemplo — confirmar con Paola
                  </span>
                )}
              </div>
              <input
                id="settings-shipping-cost"
                type="number"
                min="0"
                step="100"
                value={settings.shippingCost}
                onChange={(e) => handleChange('shippingCost', e.target.value)}
                className="w-full min-h-[44px] bg-surface border border-border-strong rounded-[10px] px-3 py-2 text-sm text-content tabular-nums focus:outline-none focus:border-brand"
                required
              />
              <label className="mt-2 inline-flex items-center gap-2 min-h-[36px] text-xs text-content cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.shippingCostConfirmed)}
                  onChange={(e) => handleChange('shippingCostConfirmed', e.target.checked)}
                  className="rounded border-border-strong text-brand focus:ring-brand"
                />
                <span>Confirmado con Paola</span>
              </label>
              <p className="text-xs text-content-secondary mt-1">
                Sin confirmar en producción muestra &ldquo;Envío: a coordinar&rdquo;. En Demo se mantiene activo.
              </p>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                <label
                  htmlFor="settings-free-threshold"
                  className="text-sm font-medium text-content"
                >
                  Mínimo para envío bonificado ($)
                </label>
                {!settings.freeShippingThresholdConfirmed && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-status-warning-bg text-status-warning border border-status-warning-border">
                    Valor de ejemplo — confirmar con Paola
                  </span>
                )}
              </div>
              <input
                id="settings-free-threshold"
                type="number"
                min="0"
                step="500"
                value={settings.freeShippingThreshold}
                onChange={(e) => handleChange('freeShippingThreshold', e.target.value)}
                className="w-full min-h-[44px] bg-surface border border-border-strong rounded-[10px] px-3 py-2 text-sm text-content tabular-nums focus:outline-none focus:border-brand"
                required
              />
              <label className="mt-2 inline-flex items-center gap-2 min-h-[36px] text-xs text-content cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.freeShippingThresholdConfirmed)}
                  onChange={(e) => handleChange('freeShippingThresholdConfirmed', e.target.checked)}
                  className="rounded border-border-strong text-brand focus:ring-brand"
                />
                <span>Confirmado con Paola</span>
              </label>
              <p className="text-xs text-content-secondary mt-1">
                En 0 o sin confirmar en producción oculta la barra de envío gratis.
              </p>
            </div>

            <div>
              <span className="block text-sm font-medium text-content mb-1.5">
                Retiro en local gratuito
              </span>
              <div className="flex items-center gap-3 min-h-[44px]">
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(settings.freePickupEnabled)}
                  onClick={() => handleChange('freePickupEnabled', !settings.freePickupEnabled)}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                    settings.freePickupEnabled ? 'bg-brand' : 'bg-border-strong'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                      settings.freePickupEnabled ? 'translate-x-5 ml-0.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
                <span className="text-sm text-content">
                  {settings.freePickupEnabled ? 'Habilitado' : 'Deshabilitado'}
                </span>
              </div>
              <p className="text-xs text-content-secondary mt-1.5">
                Muestra la opción de retiro en el checkout.
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 rounded-[12px] bg-surface border border-border space-y-4">
          <h2 className="text-base font-semibold text-content pb-3 border-b border-border">
            Descuento por transferencia bancaria
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <span className="block text-sm font-medium text-content mb-1.5">
                Estado del beneficio
              </span>
              <div className="flex items-center gap-3 min-h-[44px]">
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(settings.transferDiscountEnabled)}
                  onClick={() =>
                    handleChange('transferDiscountEnabled', !settings.transferDiscountEnabled)
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                    settings.transferDiscountEnabled ? 'bg-brand' : 'bg-border-strong'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                      settings.transferDiscountEnabled ? 'translate-x-5 ml-0.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
                <span className="text-sm text-content">
                  {settings.transferDiscountEnabled ? 'Activo' : 'Desactivado'}
                </span>
              </div>
              <p className="text-xs text-content-secondary mt-1.5">
                Al desactivarlo, se oculta la selección de medio de pago en el carrito y checkout.
              </p>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                <label
                  htmlFor="settings-transfer-percent"
                  className="text-sm font-medium text-content"
                >
                  Porcentaje de bonificación (%)
                </label>
                {!settings.transferDiscountConfirmed && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-status-warning-bg text-status-warning border border-status-warning-border">
                    Valor de ejemplo — confirmar con Paola
                  </span>
                )}
              </div>
              <input
                id="settings-transfer-percent"
                type="number"
                min="0"
                max="100"
                value={settings.transferDiscountPercent}
                onChange={(e) => handleChange('transferDiscountPercent', e.target.value)}
                disabled={!settings.transferDiscountEnabled}
                className="w-full min-h-[44px] bg-surface border border-border-strong rounded-[10px] px-3 py-2 text-sm text-content tabular-nums focus:outline-none focus:border-brand disabled:opacity-50"
                required
              />
              <label className="mt-2 inline-flex items-center gap-2 min-h-[36px] text-xs text-content cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.transferDiscountConfirmed)}
                  onChange={(e) => handleChange('transferDiscountConfirmed', e.target.checked)}
                  className="rounded border-border-strong text-brand focus:ring-brand"
                />
                <span>Confirmado con Paola</span>
              </label>
              <p className="text-xs text-content-secondary mt-1">
                Sin confirmar en producción no aplica descuento ni muestra la opción en el checkout.
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 rounded-[12px] bg-surface border border-border space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
            <h2 className="text-base font-semibold text-content">
              Venta mayorista
            </h2>
            {!settings.wholesale?.confirmed && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-status-warning-bg text-status-warning border border-status-warning-border">
                Valor de ejemplo — confirmar con Paola
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="settings-wholesale-min-pairs"
                className="block text-sm font-medium text-content mb-1.5"
              >
                Mínimo de pares
              </label>
              <input
                id="settings-wholesale-min-pairs"
                type="number"
                min="1"
                step="1"
                value={settings.wholesale?.minPairs ?? 6}
                onChange={(e) => handleWholesaleChange('minPairs', e.target.value)}
                className="w-full min-h-[44px] bg-surface border border-border-strong rounded-[10px] px-3 py-2 text-sm text-content tabular-nums focus:outline-none focus:border-brand"
                required
              />
              <label className="mt-2 inline-flex items-center gap-2 min-h-[44px] text-xs text-content cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.wholesale?.confirmed)}
                  onChange={(e) => handleWholesaleChange('confirmed', e.target.checked)}
                  className="rounded border-border-strong text-brand focus:ring-brand"
                />
                <span>Confirmado con Paola</span>
              </label>
              <p className="text-xs text-content-secondary">
                Aplica cuando la suma total de pares del carrito alcanza este mínimo (surtidos o iguales).
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  key: 'stackWithPromos',
                  label: 'Acumular con promociones',
                  help: 'Permite sumar promos de producto o carrito sobre el precio mayorista.',
                },
                {
                  key: 'stackWithCoupons',
                  label: 'Acumular con cupones',
                  help: 'Si está activo, los cupones aplican solo sobre las líneas no mayoristas.',
                },
                {
                  key: 'stackWithPaymentDiscount',
                  label: 'Acumular con descuento por transferencia',
                  help: 'Habilita la bonificación por transferencia sobre ítems mayoristas.',
                },
              ].map((sw) => {
                const checked = Boolean(settings.wholesale?.[sw.key]);
                return (
                  <div key={sw.key} className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block text-sm font-medium text-content">{sw.label}</span>
                      <p className="text-xs text-content-secondary">{sw.help}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      aria-label={sw.label}
                      onClick={() => handleWholesaleChange(sw.key, !checked)}
                      className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-end shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-[10px]`}
                    >
                      <span
                        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                          checked ? 'bg-brand' : 'bg-border-strong'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                            checked ? 'translate-x-5 ml-0.5' : 'translate-x-0.5'
                          }`}
                        />
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 rounded-[12px] bg-surface border border-border space-y-4">
          <h2 className="text-base font-semibold text-content pb-3 border-b border-border">
            Historial de precios (Defensa del consumidor)
          </h2>

          <div className="max-w-sm">
            <label
              htmlFor="settings-history-days"
              className="block text-sm font-medium text-content mb-1.5"
            >
              Días mínimos requeridos en historial
            </label>
            <input
              id="settings-history-days"
              type="number"
              min="1"
              max="365"
              value={settings.priceHistoryDays}
              onChange={(e) => handleChange('priceHistoryDays', e.target.value)}
              className="w-full min-h-[44px] bg-surface border border-border-strong rounded-[10px] px-3 py-2 text-sm text-content tabular-nums focus:outline-none focus:border-brand"
              required
            />
            <p className="text-xs text-content-secondary mt-1.5">
              El precio tachado solo se muestra si existió de forma real durante este período.
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6 rounded-[12px] bg-surface border border-border space-y-4">
          <h2 className="text-base font-semibold text-content pb-3 border-b border-border">
            Textos informativos
          </h2>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="settings-terms-text"
                className="block text-sm font-medium text-content mb-1.5"
              >
                Condiciones generales (mayor y menor)
              </label>
              <textarea
                id="settings-terms-text"
                rows={3}
                value={settings.generalTermsText || ''}
                onChange={(e) => handleChange('generalTermsText', e.target.value)}
                className="w-full bg-surface border border-border-strong rounded-[10px] px-3 py-2 text-sm text-content focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label
                htmlFor="settings-shipping-text"
                className="block text-sm font-medium text-content mb-1.5"
              >
                Aviso de envíos
              </label>
              <textarea
                id="settings-shipping-text"
                rows={2}
                value={settings.shippingNoticeText || ''}
                onChange={(e) => handleChange('shippingNoticeText', e.target.value)}
                className="w-full bg-surface border border-border-strong rounded-[10px] px-3 py-2 text-sm text-content focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label
                htmlFor="settings-transfer-text"
                className="block text-sm font-medium text-content mb-1.5"
              >
                Instrucciones para transferencia
              </label>
              <textarea
                id="settings-transfer-text"
                rows={2}
                value={settings.bankTransferInstructions || ''}
                onChange={(e) => handleChange('bankTransferInstructions', e.target.value)}
                className="w-full bg-surface border border-border-strong rounded-[10px] px-3 py-2 text-sm text-content focus:outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>

        {/* Barra sticky fija abajo con indicador de cambios sin guardar */}
        <div className="sticky bottom-0 z-20 bg-surface/95 backdrop-blur-md border-t border-border -mx-4 sm:-mx-8 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="text-xs text-content-secondary flex items-center gap-2">
            {isDirty ? (
              <>
                <span className="w-2 h-2 rounded-full bg-status-warning shrink-0" aria-hidden="true" />
                <span className="font-medium text-content">Tenés cambios sin guardar</span>
              </>
            ) : (
              <span>Todos los cambios están guardados</span>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-6 rounded-[10px] text-sm font-medium text-white bg-brand hover:bg-brand-deep transition-colors inline-flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? (
              <>
                <FiRefreshCw size={15} className="animate-spin" />
                <span>Guardando…</span>
              </>
            ) : (
              <>
                <FiSave size={15} />
                <span>Guardar</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SettingsPage;
