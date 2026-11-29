import React, { useEffect, useId, useRef } from 'react';
import Button from '../ui/Button';
import { FiCamera, FiCheck, FiRefreshCw, FiX } from 'react-icons/fi';

/**
 * Diálogo de confirmación de foto capturada/elegida (usable con una sola mano).
 * Implementado con `<dialog>` nativo según las pautas de top-layer y accesibilidad.
 */
const PhotoConfirmDialog = ({
  pendingPhoto,
  targetLabel = 'Negro',
  queuePosition = 1,
  queueTotal = 1,
  isUploading = false,
  onConfirm,
  onRetake,
  onCancel,
}) => {
  const dialogRef = useRef(null);
  const titleId = useId();
  const isOpen = Boolean(pendingPhoto);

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

  const handleDialogCancel = (e) => {
    if (isUploading) {
      e.preventDefault();
      return;
    }
    onCancel?.();
  };

  const sizeKb = pendingPhoto?.sizeBytes
    ? Math.max(1, Math.round(pendingPhoto.sizeBytes / 1024))
    : null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleDialogCancel}
      onClick={(e) => {
        if (!isUploading && e.target === dialogRef.current) {
          onCancel?.();
        }
      }}
      className="p-0 m-0 mt-auto mb-0 w-full max-w-none sm:m-auto sm:max-w-md bg-surface text-content rounded-t-[20px] sm:rounded-[16px] shadow-overlay border-t sm:border border-border backdrop:bg-content/55 backdrop:backdrop-blur-[2px] open:flex flex-col max-h-[92dvh] overflow-x-clip"
    >
      {/* Cabecera compacta */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-border shrink-0">
        <div>
          <h1 id={titleId} className="text-base font-semibold text-content leading-tight">
            Confirmar foto
          </h1>
          <p className="text-xs text-content-secondary mt-0.5">
            Para: <strong className="text-content font-medium">{targetLabel}</strong>
            {queueTotal > 1 ? ` · Foto ${queuePosition} de ${queueTotal}` : ''}
          </p>
        </div>

        <button
          type="button"
          disabled={isUploading}
          onClick={onCancel}
          aria-label="Cerrar confirmación de foto"
          className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center rounded-[10px] text-content-secondary hover:text-content disabled:opacity-40"
        >
          <FiX size={20} />
        </button>
      </div>

      {/* Vista previa 4:5 centrada */}
      <div className="p-4 flex-1 min-h-0 overflow-y-auto overflow-x-clip flex flex-col items-center justify-center gap-2.5 bg-canvas">
        <div className="w-full max-w-[260px] aspect-[4/5] max-h-[46svh] rounded-[12px] overflow-hidden bg-surface-placeholder border border-border flex items-center justify-center">
          {pendingPhoto?.dataUrl && (
            <img
              src={pendingPhoto.dataUrl}
              alt={`Vista previa recortada 4:5 para ${targetLabel}`}
              className="w-full h-full object-cover object-center"
            />
          )}
        </div>

        <div className="text-center space-y-0.5">
          {pendingPhoto?.width && pendingPhoto?.height && (
            <p className="text-xs text-content-secondary tabular-nums">
              Recorte 4:5 · {pendingPhoto.width}×{pendingPhoto.height} px
              {sizeKb !== null ? ` · ${sizeKb} KB` : ''}
            </p>
          )}
          <p className="text-[11px] text-content-secondary">
            Metadatos EXIF/GPS eliminados al optimizar.
          </p>
        </div>
      </div>

      {/* Controles al alcance del pulgar (>=48px) */}
      <div
        className="p-4 border-t border-border bg-surface space-y-2.5 shrink-0"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        <Button
          type="button"
          variant="primary"
          size="lg"
          fullWidth
          autoFocus
          loading={isUploading}
          disabled={isUploading || !pendingPhoto}
          onClick={onConfirm}
          className="min-h-[48px]"
        >
          <FiCheck className="mr-2" size={18} aria-hidden="true" />
          <span>{isUploading ? 'Subiendo foto…' : 'Usar foto'}</span>
        </Button>

        <div className="grid grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="secondary"
            size="md"
            fullWidth
            disabled={isUploading}
            onClick={onRetake}
            className="min-h-[48px]"
          >
            {pendingPhoto?.source === 'camera' ? (
              <FiCamera className="mr-1.5" size={16} aria-hidden="true" />
            ) : (
              <FiRefreshCw className="mr-1.5" size={16} aria-hidden="true" />
            )}
            <span>Repetir</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="md"
            fullWidth
            disabled={isUploading}
            onClick={onCancel}
            className="min-h-[48px]"
          >
            Cancelar
          </Button>
        </div>
      </div>
    </dialog>
  );
};

export default PhotoConfirmDialog;
