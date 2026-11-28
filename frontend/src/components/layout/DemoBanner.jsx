import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  FiRefreshCw,
  FiKey,
  FiCheck,
  FiCopy,
  FiExternalLink,
  FiX,
} from 'react-icons/fi';
import {
  isDemoMode,
  resetDemoState,
  DEMO_ADMIN_EMAIL,
  DEMO_ADMIN_PASSWORD,
} from '../../api/demo/demoAdapter';
import useAuth from '../../hooks/useAuth';

const DemoBanner = () => {
  const [open, setOpen] = useState(false);
  const [copiedField, setCopiedField] = useState(null);
  const { isAdmin } = useAuth();
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  if (!isDemoMode()) return null;

  const handleCopy = (text, field) => {
    try {
      navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      ref={containerRef}
      style={{ bottom: 'calc(1rem + var(--sticky-bar-offset, 0px))' }}
      className="hidden md:block fixed left-4 z-40 transition-[bottom] duration-200"
    >
      {open && (
        <div
          role="dialog"
          aria-label="Opciones de modo demostración"
          className="mb-2.5 w-72 rounded-[12px] bg-surface border border-border shadow-lifted p-4 text-xs text-content space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold text-sm text-content">Modo demo</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-7 h-7 inline-flex items-center justify-center rounded-md text-content-secondary hover:text-content hover:bg-surface-hover"
              aria-label="Cerrar panel demo"
            >
              <FiX size={14} />
            </button>
          </div>

          <p className="text-content-secondary leading-relaxed">
            Datos locales de prueba guardados solo en tu navegador.
          </p>

          <div className="space-y-1.5 rounded-[10px] bg-surface-hover/70 p-2.5">
            <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
              <span className="truncate">{DEMO_ADMIN_EMAIL}</span>
              <button
                type="button"
                onClick={() => handleCopy(DEMO_ADMIN_EMAIL, 'email')}
                className="text-content-secondary hover:text-brand-deep shrink-0"
                aria-label="Copiar usuario demo"
              >
                {copiedField === 'email' ? <FiCheck size={12} /> : <FiCopy size={12} />}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
              <span>{DEMO_ADMIN_PASSWORD}</span>
              <button
                type="button"
                onClick={() => handleCopy(DEMO_ADMIN_PASSWORD, 'pass')}
                className="text-content-secondary hover:text-brand-deep shrink-0"
                aria-label="Copiar contraseña demo"
              >
                {copiedField === 'pass' ? <FiCheck size={12} /> : <FiCopy size={12} />}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <Link
              to={isAdmin ? '/admin' : '/login'}
              onClick={() => setOpen(false)}
              className="min-h-[38px] w-full inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-brand hover:bg-brand-deep text-white font-medium transition-colors"
            >
              <FiKey size={13} />
              <span>Acceso admin</span>
              <FiExternalLink size={12} />
            </Link>

            <button
              type="button"
              onClick={resetDemoState}
              className="min-h-[38px] w-full inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-content bg-transparent hover:bg-content hover:text-white text-content font-medium transition-colors"
            >
              <FiRefreshCw size={13} />
              <span>Restablecer demo</span>
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Abrir opciones del modo demo"
        className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-content text-white text-xs font-medium shadow-soft hover:bg-content/90 transition-colors inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-brand" aria-hidden="true" />
        <span>Demo</span>
      </button>
    </div>
  );
};

export default DemoBanner;
