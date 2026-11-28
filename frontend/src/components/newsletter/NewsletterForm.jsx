import React, { useState } from 'react';
import client from '../../api/client';
import { FiMail, FiCheck, FiAlertCircle, FiInfo } from 'react-icons/fi';

export default function NewsletterForm({
  title = 'Recibí novedades e ingresos',
  subtitle = 'Promociones vigentes y lanzamientos de temporada por correo.',
  compact = false,
  className = '',
}) {
  const [email, setEmail] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [message, setMessage] = useState('');
  const [showUnsubscribeModal, setShowUnsubscribeModal] = useState(false);
  const [unsubEmail, setUnsubEmail] = useState('');
  const [unsubLoading, setUnsubLoading] = useState(false);
  const [unsubMessage, setUnsubMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setStatus('error');
      setMessage('Por favor, ingresá un correo electrónico válido.');
      return;
    }
    if (!consentGiven) {
      setStatus('error');
      setMessage('Debés tildar la casilla de consentimiento para suscribirte (Ley 25.326).');
      return;
    }

    setLoading(true);
    setStatus(null);
    setMessage('');

    try {
      const res = await client.post('/newsletter/subscribe', {
        email: email.trim().toLowerCase(),
        consentGiven: true,
      });
      setStatus('success');
      setMessage(res.data?.message || '¡Te suscribiste con éxito!');
      setEmail('');
      setConsentGiven(false);
    } catch (err) {
      setStatus('error');
      setMessage(
        err.response?.data?.error ||
          err.response?.data?.message ||
          'No se pudo registrar la suscripción.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleUnsubscribe = async (e) => {
    e.preventDefault();
    if (!unsubEmail || !unsubEmail.includes('@')) {
      setUnsubMessage('Ingresá tu correo para gestionar la baja.');
      return;
    }
    setUnsubLoading(true);
    try {
      const res = await client.post('/newsletter/unsubscribe', {
        email: unsubEmail.trim().toLowerCase(),
      });
      setUnsubMessage(res.data?.message || 'Baja procesada exitosamente.');
      setTimeout(() => {
        setShowUnsubscribeModal(false);
        setUnsubMessage('');
        setUnsubEmail('');
      }, 2500);
    } catch (err) {
      setUnsubMessage(err.response?.data?.error || 'No se pudo procesar la baja.');
    } finally {
      setUnsubLoading(false);
    }
  };

  const unsubscribeModal = showUnsubscribeModal && (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-content/45 backdrop-blur-[2px]">
      <div className="bg-surface border border-border rounded-[12px] max-w-md w-full p-6 text-content shadow-overlay space-y-4">
        <h4 className="text-base font-semibold text-content flex items-center gap-2">
          <FiInfo className="text-content-secondary" />
          <span>Darse de baja del newsletter</span>
        </h4>
        <p className="text-xs text-content-secondary leading-relaxed">
          Conforme a la Ley 25.326, ingresá tu email para procesar la baja inmediata de nuestra lista.
        </p>

        <form onSubmit={handleUnsubscribe} className="space-y-3">
          <input
            type="email"
            value={unsubEmail}
            onChange={(e) => setUnsubEmail(e.target.value)}
            placeholder="Ingresá tu correo..."
            className="w-full min-h-[44px] px-3 py-2 bg-surface border border-border-strong rounded-[10px] text-sm text-content focus:outline-none focus:border-brand"
          />

          {unsubMessage && (
            <p className="text-xs text-brand-deep font-medium">{unsubMessage}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowUnsubscribeModal(false)}
              className="min-h-[38px] px-3.5 py-1.5 border border-border-strong text-content text-xs font-medium rounded-[10px] hover:bg-surface-hover"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={unsubLoading}
              className="min-h-[38px] px-3.5 py-1.5 bg-content hover:bg-content/90 text-white text-xs font-medium rounded-[10px] disabled:opacity-50"
            >
              {unsubLoading ? 'Procesando...' : 'Confirmar baja'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  if (compact) {
    return (
      <div className={className}>
        {status === 'success' ? (
          <div className="py-3 flex items-center gap-2 text-sm text-status-success font-medium">
            <FiCheck size={16} />
            <span>{message}</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-2.5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-content">{title}</p>
                <p className="text-xs text-content-secondary">{subtitle}</p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto md:min-w-[360px]">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Tu email..."
                  aria-label="Tu correo electrónico"
                  disabled={loading}
                  className="flex-1 min-h-[44px] px-3.5 bg-surface border border-border-strong focus:border-brand focus:ring-2 focus:ring-brand/20 rounded-[10px] text-sm text-content placeholder:text-content-secondary"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-[44px] px-5 border border-content bg-transparent hover:bg-content hover:text-white text-content text-sm font-medium rounded-[10px] transition-colors disabled:opacity-50 shrink-0"
                >
                  {loading ? 'Enviando...' : 'Suscribirme'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-content-secondary">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="rounded border-border-strong bg-surface text-brand focus:ring-brand"
                />
                <span>Acepto recibir novedades (Ley 25.326).</span>
              </label>

              <button
                type="button"
                onClick={() => setShowUnsubscribeModal(true)}
                className="underline underline-offset-4 hover:text-content"
              >
                Darme de baja
              </button>
            </div>

            {status === 'error' && (
              <p className="text-xs text-status-error font-medium">{message}</p>
            )}
          </form>
        )}
        {unsubscribeModal}
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <div className="p-6 sm:p-8 rounded-[12px] bg-surface-elevated border border-border text-content">
        <div className="max-w-xl mx-auto text-center">
          <h3 className="text-xl sm:text-2xl font-semibold text-content">{title}</h3>
          <p className="text-sm text-content-secondary mt-1.5 mb-5">{subtitle}</p>

          {status === 'success' ? (
            <div className="p-4 rounded-[10px] bg-status-success-bg border border-status-success-border text-status-success text-sm font-medium flex items-center justify-center gap-2">
              <FiCheck className="w-5 h-5 shrink-0" />
              <span>{message}</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3 text-left">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-content-secondary">
                    <FiMail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Tu correo electrónico..."
                    disabled={loading}
                    className="w-full min-h-[44px] pl-10 pr-3 py-2 bg-surface border border-border-strong focus:border-brand focus:ring-2 focus:ring-brand/20 rounded-[10px] text-content text-sm placeholder:text-content-secondary"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-[44px] px-6 bg-brand hover:bg-brand-deep disabled:opacity-50 text-white font-medium text-sm rounded-[10px] transition-colors shrink-0"
                >
                  {loading ? 'Suscribiendo...' : 'Suscribirme'}
                </button>
              </div>

              <label className="flex items-start gap-2 pt-1 text-xs text-content-secondary cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="mt-0.5 rounded border-border-strong bg-surface text-brand focus:ring-brand"
                />
                <span>
                  Acepto recibir novedades y promociones de Paola Calzados (Ley 25.326).
                </span>
              </label>

              {status === 'error' && (
                <div className="p-2.5 rounded-[10px] bg-status-error-bg border border-status-error-border text-status-error text-xs font-medium flex items-center gap-2">
                  <FiAlertCircle className="w-4 h-4 shrink-0" />
                  <span>{message}</span>
                </div>
              )}

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setShowUnsubscribeModal(true)}
                  className="text-xs text-content-secondary hover:text-content underline underline-offset-4"
                >
                  ¿Ya estás suscripto y querés darte de baja?
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
      {unsubscribeModal}
    </div>
  );
}
