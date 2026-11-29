import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { FiCamera, FiCopy, FiImage, FiRefreshCw, FiSmartphone, FiX } from 'react-icons/fi';
import { captureVideoFrameToPhoto } from '../../utils/imageProcessor';
import { buildPhotoErrorInfo } from '../../utils/photoDiagnostics';

const stopMediaStream = (stream, videoEl) => {
  if (stream && typeof stream.getTracks === 'function') {
    stream.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        // ignore
      }
    });
  }
  if (videoEl && 'srcObject' in videoEl) {
    try {
      videoEl.srcObject = null;
    } catch {
      // ignore
    }
  }
};

const InPageCameraDialog = ({
  isOpen,
  targetLabel = '',
  isDemo = false,
  onCaptured,
  onFallbackNativeCamera,
  onFallbackGallery,
  onClose,
}) => {
  const titleId = useId();
  const dialogRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [facingMode, setFacingMode] = useState('environment');
  const [starting, setStarting] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [pausedByBackground, setPausedByBackground] = useState(false);
  const [errorInfo, setErrorInfo] = useState(null);
  const [copiedDetail, setCopiedDetail] = useState(false);
  const [retryCounter, setRetryCounter] = useState(0);

  const releaseCamera = useCallback(() => {
    stopMediaStream(streamRef.current, videoRef.current);
    streamRef.current = null;
  }, []);

  // Control nativo showModal / close
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (isOpen) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          try {
            dialog.showModal();
          } catch {
            dialog.setAttribute('open', '');
          }
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open) {
      dialog.close?.();
      dialog.removeAttribute('open');
    }

    return undefined;
  }, [isOpen]);

  // Iniciar stream getUserMedia con limpieza garantizada
  useEffect(() => {
    if (!isOpen) {
      releaseCamera();
      return undefined;
    }

    let cancelled = false;

    const startStream = async () => {
      setErrorInfo(null);
      setCopiedDetail(false);
      setPausedByBackground(false);
      setStarting(true);
      releaseCamera();

      try {
        const isLocalhost =
          typeof window !== 'undefined' &&
          /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(window.location?.hostname || '');
        if (typeof window !== 'undefined' && window.isSecureContext === false && !isLocalhost) {
          throw Object.assign(
            new Error('Contexto no seguro para usar la cámara en la página.'),
            { code: 'INSECURE_CONTEXT' }
          );
        }

        if (
          typeof navigator === 'undefined' ||
          !navigator.mediaDevices ||
          typeof navigator.mediaDevices.getUserMedia !== 'function'
        ) {
          const notSupportedErr = new Error('El navegador no soporta cámara dentro de la página.');
          notSupportedErr.name = 'NotFoundError';
          throw notSupportedErr;
        }

        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: facingMode },
              width: { ideal: 1440 },
              height: { ideal: 1800 },
            },
            audio: false,
          });
        } catch (firstErr) {
          if (firstErr?.name === 'OverconstrainedError') {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: { ideal: facingMode } },
              audio: false,
            });
          } else {
            throw firstErr;
          }
        }

        if (cancelled) {
          stopMediaStream(stream, null);
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          if (typeof videoRef.current.play === 'function') {
            await Promise.resolve(videoRef.current.play()).catch(() => {});
          }
        }
      } catch (err) {
        if (!cancelled) {
          setErrorInfo(
            buildPhotoErrorInfo(err, {
              source: `in-page-camera (${facingMode})`,
            })
          );
        }
      } finally {
        if (!cancelled) {
          setStarting(false);
        }
      }
    };

    startStream();

    return () => {
      cancelled = true;
      releaseCamera();
    };
  }, [isOpen, facingMode, retryCounter, releaseCamera]);

  // Liberar cámara al pasar a segundo plano o cambiar orientación/visibilidad
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return undefined;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        releaseCamera();
        setPausedByBackground(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isOpen, releaseCamera]);

  const handleClose = () => {
    if (capturing) return;
    releaseCamera();
    onClose?.();
  };

  const handleToggleFacing = () => {
    if (starting || capturing) return;
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const handleCapture = async () => {
    if (capturing || starting) return;
    setCapturing(true);
    setErrorInfo(null);
    try {
      const processed = await captureVideoFrameToPhoto(videoRef.current, {
        isDemo,
      });
      releaseCamera();
      onCaptured?.(processed);
    } catch (err) {
      setErrorInfo(
        buildPhotoErrorInfo(err, {
          source: 'captureVideoFrameToPhoto',
        })
      );
    } finally {
      setCapturing(false);
    }
  };

  const handleCopyDetails = async () => {
    if (!errorInfo?.technicalText) return;
    try {
      await navigator.clipboard?.writeText(errorInfo.technicalText);
      setCopiedDetail(true);
    } catch {
      setCopiedDetail(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      className="fixed inset-0 m-0 p-0 w-screen h-dvh max-w-none max-h-none bg-black text-white overflow-hidden open:flex flex-col border-0"
    >
      {/* Barra superior */}
      <div
        className="flex items-center justify-between gap-2 px-3 py-2.5 bg-black/80 backdrop-blur-sm border-b border-white/15 shrink-0 z-10"
        style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top))' }}
      >
        <div className="min-w-0">
          <h3 id={titleId} className="text-sm font-semibold text-white truncate">
            Sacar foto
          </h3>
          {targetLabel && (
            <p className="text-[11px] text-white/75 truncate">{targetLabel}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleFacing}
            disabled={starting || capturing}
            className="min-h-[44px] px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <FiRefreshCw size={15} aria-hidden="true" />
            <span>Cambiar cámara</span>
          </button>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar cámara"
            className="min-w-[44px] min-h-[44px] px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <FiX size={16} aria-hidden="true" />
            <span>Cerrar</span>
          </button>
        </div>
      </div>

      {/* Visor de video + guía 4:5 */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center bg-black overflow-hidden">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="w-full h-full object-cover"
        />

        {/* Guía 4:5 superpuesta */}
        {!errorInfo && !pausedByBackground && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center p-4"
          >
            <div className="relative h-[min(74%,calc(88vw*1.25))] max-w-[90vw] aspect-[4/5] rounded-[14px] border-2 border-white/85 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]">
              <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-black/75 text-[11px] text-white/90">
                Encuadrá dentro del marco 4:5
              </span>
            </div>
          </div>
        )}

        {starting && !errorInfo && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 px-4 text-center">
            <p className="text-sm text-white/90">Iniciando cámara…</p>
          </div>
        )}

        {pausedByBackground && !errorInfo && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-center">
            <p className="text-sm text-white/90 max-w-xs">
              La cámara se pausó al cambiar de pestaña o aplicación para ahorrar batería y memoria.
            </p>
            <button
              type="button"
              onClick={() => setRetryCounter((n) => n + 1)}
              className="min-h-[44px] px-4 rounded-[10px] bg-brand hover:bg-brand-hover text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <FiRefreshCw size={16} aria-hidden="true" />
              <span>Reanudar cámara</span>
            </button>
          </div>
        )}

        {errorInfo && (
          <div
            role="alert"
            className="absolute inset-0 overflow-y-auto bg-black/92 p-5 flex flex-col items-center justify-center"
          >
            <div className="w-full max-w-md rounded-[14px] bg-surface text-content p-4 space-y-3 border border-border">
              <p className="text-sm font-semibold text-status-error">
                No se pudo abrir la cámara en la página
              </p>
              <p className="text-xs text-content">{errorInfo.userMessage}</p>

              <details className="rounded-[8px] border border-border bg-canvas p-2.5 text-xs">
                <summary className="cursor-pointer font-medium text-content-secondary">
                  Detalle técnico
                </summary>
                <pre className="mt-2 whitespace-pre-wrap break-all text-[11px] text-content-secondary font-mono">
                  {errorInfo.technicalText}
                </pre>
                <button
                  type="button"
                  onClick={handleCopyDetails}
                  className="mt-2 min-h-[44px] px-3 rounded-[8px] border border-border-strong bg-surface text-content text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <FiCopy size={14} aria-hidden="true" />
                  <span>{copiedDetail ? 'Detalle copiado' : 'Copiar detalle'}</span>
                </button>
              </details>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRetryCounter((n) => n + 1)}
                  className="min-h-[44px] w-full px-3 rounded-[10px] bg-brand hover:bg-brand-hover text-white text-sm font-medium inline-flex items-center justify-center gap-2"
                >
                  <FiRefreshCw size={16} aria-hidden="true" />
                  <span>Reintentar cámara</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    releaseCamera();
                    onClose?.();
                    onFallbackNativeCamera?.();
                  }}
                  className="min-h-[44px] w-full px-3 rounded-[10px] border border-border-strong bg-surface hover:bg-surface-hover text-content text-sm font-medium inline-flex items-center justify-center gap-2"
                >
                  <FiSmartphone size={16} aria-hidden="true" />
                  <span>Usar la cámara del teléfono</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    releaseCamera();
                    onClose?.();
                    onFallbackGallery?.();
                  }}
                  className="min-h-[44px] w-full px-3 rounded-[10px] border border-border-strong bg-surface hover:bg-surface-hover text-content text-sm font-medium inline-flex items-center justify-center gap-2"
                >
                  <FiImage size={16} aria-hidden="true" />
                  <span>Elegir de la galería</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Controles inferiores */}
      <div
        className="px-3 sm:px-4 py-4 bg-black/85 border-t border-white/15 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 shrink-0"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        <button
          type="button"
          onClick={() => {
            releaseCamera();
            onClose?.();
            onFallbackNativeCamera?.();
          }}
          className="justify-self-start min-h-[44px] max-w-full px-2.5 sm:px-3 rounded-[10px] bg-white/10 hover:bg-white/20 text-white text-[11px] sm:text-xs font-medium inline-flex items-center gap-1.5 text-left leading-tight"
        >
          <FiSmartphone size={15} className="shrink-0" aria-hidden="true" />
          <span className="min-w-0">Cámara del teléfono</span>
        </button>

        <button
          type="button"
          onClick={handleCapture}
          disabled={starting || capturing || Boolean(errorInfo) || pausedByBackground}
          aria-label="Sacar foto"
          className="justify-self-center w-16 h-16 min-w-[64px] min-h-[64px] rounded-full bg-brand hover:bg-brand-hover border-4 border-white shadow-lg flex items-center justify-center text-white disabled:opacity-40 transition-transform active:scale-95 shrink-0"
        >
          <FiCamera size={26} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => {
            releaseCamera();
            onClose?.();
            onFallbackGallery?.();
          }}
          className="justify-self-end min-h-[44px] px-3 rounded-[10px] bg-white/10 hover:bg-white/20 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <FiImage size={15} className="shrink-0" aria-hidden="true" />
          <span>Galería</span>
        </button>
      </div>
    </dialog>
  );
};

export default InPageCameraDialog;
