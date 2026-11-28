import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCheck, FiX } from 'react-icons/fi';

const Toast = ({ show, message, product, onClose, duration = 3500 }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (show) {
      requestAnimationFrame(() => setVisible(true));
      const timer = setTimeout(() => {
        setVisible(false);
        setTimeout(onClose, 180);
      }, duration);
      return () => clearTimeout(timer);
    }
    setVisible(false);
    return undefined;
  }, [show, duration, onClose]);

  if (!show) return null;

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 180);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-14 right-4 sm:right-6 z-50 pointer-events-auto max-w-[calc(100vw-2rem)]"
    >
      <div
        className={`bg-content text-white rounded-full shadow-overlay pl-3.5 pr-2 py-1.5 flex items-center gap-3 text-xs transition-all duration-200 ${
          visible ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
        }`}
      >
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-brand text-white shrink-0">
          <FiCheck size={12} aria-hidden="true" />
        </span>

        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium whitespace-nowrap">
            Agregado al carrito
          </span>
          {product?.variantDescription && (
            <span className="hidden sm:inline text-white/75 truncate max-w-[160px]">
              ({product.variantDescription})
            </span>
          )}
          <span aria-hidden="true" className="text-white/40">
            ·
          </span>
          <Link
            to="/carrito"
            onClick={handleClose}
            className="font-semibold text-white underline underline-offset-4 hover:text-surface-elevated whitespace-nowrap py-1.5"
          >
            Ver carrito
          </Link>
        </div>

        <button
          type="button"
          onClick={handleClose}
          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-full text-white/75 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          aria-label="Cerrar notificación"
        >
          <FiX size={14} />
        </button>
      </div>
    </div>
  );
};

export default Toast;
