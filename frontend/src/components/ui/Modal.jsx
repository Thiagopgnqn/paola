import React, { useEffect, useId, useRef } from 'react';
import { FiX } from 'react-icons/fi';

const MAX_WIDTH_PX = {
  'max-w-md': '448px',
  'max-w-lg': '512px',
  'max-w-xl': '576px',
  'max-w-2xl': '672px',
  'max-w-3xl': '768px',
  'max-w-4xl': '896px',
};

const Modal = ({ isOpen, onClose, title, children, maxWidth = 'max-w-xl' }) => {
  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const titleId = useId();
  const desktopMaxPx = MAX_WIDTH_PX[maxWidth] || '576px';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isOutsideDialog = (e) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={title ? titleId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose?.();
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutsideDialog(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isOutsideDialog(e)) {
          onClose?.();
        }
        pressedOutsideRef.current = false;
      }}
      style={{
        width: `min(calc(100vw - 24px), ${desktopMaxPx})`,
        maxHeight: 'calc(100dvh - 24px)',
      }}
      className="m-auto p-0 max-w-none bg-surface rounded-[14px] border border-border shadow-overlay text-content open:flex flex-col overflow-hidden backdrop:bg-[#141014]/50 backdrop:backdrop-blur-[2px]"
    >
      <div className="shrink-0 flex items-center justify-between gap-2 px-4 sm:px-6 py-3.5 border-b border-border min-w-0">
        {title && (
          <h3
            id={titleId}
            className="text-base sm:text-lg font-semibold text-content min-w-0 flex-1"
            style={{ overflowWrap: 'anywhere' }}
          >
            {title}
          </h3>
        )}
        <button
          type="button"
          onClick={onClose}
          className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center rounded-[10px] text-content-secondary hover:text-content hover:bg-surface-hover transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          aria-label="Cerrar modal"
        >
          <FiX size={18} />
        </button>
      </div>

      <div
        className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-clip px-4 sm:px-6 py-4 overscroll-contain"
        style={{
          overflowWrap: 'anywhere',
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
        }}
      >
        {children}
      </div>
    </dialog>
  );
};

export default Modal;
