import React, { useEffect, useRef, useState } from 'react';
import client from '../../api/client';
import { DEMO_STORAGE_QUOTA_ERROR, isDemoMode } from '../../api/demo/demoAdapter';
import { processProductPhoto } from '../../utils/imageProcessor';
import {
  normalizeColorImagesMap,
  normalizeImageList,
  resolveProductImage,
} from '../../utils/productImages';
import { getColorSwatchBackground, isLightSwatch } from '../../utils/colorSwatches';
import PhotoConfirmDialog from './PhotoConfirmDialog';
import Input from '../ui/Input';
import {
  FiCamera,
  FiImage,
  FiTrash2,
  FiStar,
  FiLink,
  FiRefreshCw,
  FiAlertCircle,
} from 'react-icons/fi';

const isQuotaError = (err) =>
  err?.response?.data?.code === 'QUOTA_EXCEEDED' ||
  err?.code === 'QUOTA_EXCEEDED' ||
  err?.name === 'QuotaExceededError' ||
  String(err?.response?.data?.error || err?.message || '').includes(
    'Ya no hay espacio para más fotos'
  );

const deriveMainImageUrl = (colorImagesMap = {}, currentImageUrl = '', preferredColor = null) => {
  const normalized = normalizeColorImagesMap(colorImagesMap);
  if (preferredColor && normalized[preferredColor]?.length > 0) {
    return normalized[preferredColor][0];
  }
  const firstColorKey = Object.keys(normalized).find((k) => normalized[k]?.length > 0);
  if (firstColorKey) {
    return normalized[firstColorKey][0];
  }
  return currentImageUrl || '';
};

const ProductPhotosSection = ({
  sku = '',
  imageUrl = '',
  colorImages = {},
  variants = [],
  availableColors = [],
  selectedTarget = '',
  onSelectTarget,
  onChangeImages,
  onUploadStateChange,
}) => {
  const demoActive = isDemoMode();
  const normalizedMap = normalizeColorImagesMap(colorImages);
  const colorChoices = availableColors.length > 0 ? availableColors : ['Negro'];
  const activeTarget = selectedTarget || colorChoices[0] || '__general__';

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const [pendingQueue, setPendingQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [failedUpload, setFailedUpload] = useState(null);
  const [showUrlInput, setShowUrlInput] = useState(false);

  const pendingPhoto = pendingQueue[queueIndex] || null;

  useEffect(() => {
    onUploadStateChange?.(processingPhoto || uploadingPhoto);
  }, [processingPhoto, uploadingPhoto, onUploadStateChange]);

  const activePhotosList =
    activeTarget === '__general__'
      ? normalizeImageList(imageUrl)
      : normalizedMap[activeTarget] || [];

  const fallbackPreview =
    activePhotosList.length === 0
      ? resolveProductImage(
          { sku, imageUrl, colorImages: normalizedMap, variants },
          null,
          activeTarget === '__general__' ? {} : { color: activeTarget }
        )
      : null;

  const commitUploadedUrl = (url, targetKey) => {
    if (targetKey === '__general__') {
      onChangeImages?.({
        imageUrl: url,
        colorImages: normalizedMap,
      });
      return;
    }

    const existing = normalizedMap[targetKey] || [];
    const nextColorList = normalizeImageList([...existing, url]);
    const nextMap = { ...normalizedMap, [targetKey]: nextColorList };
    const nextMainUrl =
      imageUrl && existing.length > 0 ? imageUrl : nextColorList[0] || imageUrl;

    onChangeImages?.({
      imageUrl: nextMainUrl,
      colorImages: nextMap,
    });
  };

  const handleFilesChosen = async (fileList, source = 'gallery') => {
    const files = Array.from(fileList || []).filter(Boolean);
    if (files.length === 0) return;

    setErrorMessage('');
    setFailedUpload(null);
    setProcessingPhoto(true);
    setStatusMessage(
      files.length > 1
        ? `Optimizando ${files.length} fotos en formato 4:5…`
        : 'Optimizando foto en formato 4:5…'
    );

    try {
      const processedItems = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) {
          throw new Error('Elegí un archivo de imagen válido (JPG, PNG o WEBP).');
        }
        const processed = await processProductPhoto(file, {
          isDemo: demoActive,
        });
        processedItems.push({
          ...processed,
          source,
          targetKey: activeTarget,
        });
      }

      setPendingQueue(processedItems);
      setQueueIndex(0);
      setStatusMessage('Foto lista para confirmar.');
    } catch (err) {
      setErrorMessage(
        err?.message || 'No se pudo procesar la imagen. Probá con otra foto.'
      );
      setStatusMessage('');
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleCameraChange = (e) => {
    const files = e.target.files;
    handleFilesChosen(files, 'camera');
    e.target.value = '';
  };

  const handleGalleryChange = (e) => {
    const files = e.target.files;
    handleFilesChosen(files, 'gallery');
    e.target.value = '';
  };

  const uploadProcessedItem = async (item) => {
    if (!item) return;

    setErrorMessage('');
    setUploadingPhoto(true);
    setUploadProgress(demoActive ? 60 : 10);
    setStatusMessage('Subiendo foto al catálogo…');

    try {
      if (!demoActive && typeof navigator !== 'undefined' && navigator.onLine === false) {
        throw Object.assign(
          new Error('Sin conexión a internet. Reconectate y reintentá la subida.'),
          { isOffline: true }
        );
      }

      let uploadedUrl = '';

      if (demoActive) {
        // Verificar cuota / persistencia en demoAdapter
        const data = new FormData();
        data.append('image', item.file || item.blob);
        const res = await client.post('/upload/image', data);
        uploadedUrl = res.data?.url || item.dataUrl;
      } else {
        const data = new FormData();
        data.append('image', item.file || item.blob);
        const res = await client.post('/upload/image', data, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const pct = Math.min(
                95,
                Math.round((progressEvent.loaded * 100) / progressEvent.total)
              );
              setUploadProgress(pct);
            }
          },
        });
        uploadedUrl = res.data?.url || '';
      }

      if (!uploadedUrl) {
        throw new Error('El servidor no devolvió la URL de la foto.');
      }

      setUploadProgress(100);
      commitUploadedUrl(uploadedUrl, item.targetKey || activeTarget);
      setFailedUpload(null);
      setStatusMessage('Foto cargada correctamente.');

      // Avanzar en la cola si había múltiples archivos
      if (queueIndex + 1 < pendingQueue.length) {
        setQueueIndex((prev) => prev + 1);
      } else {
        setPendingQueue([]);
        setQueueIndex(0);
      }
    } catch (err) {
      if (isQuotaError(err)) {
        setErrorMessage(DEMO_STORAGE_QUOTA_ERROR);
      } else if (!err?.response && typeof navigator !== 'undefined' && navigator.onLine === false) {
        setErrorMessage('Sin conexión a internet. Tus datos del producto están guardados; reintentá cuando vuelva la señal.');
      } else {
        setErrorMessage(
          err?.response?.data?.error ||
            err?.message ||
            'No se pudo subir la foto. Podés reintentar sin perder el formulario.'
        );
      }
      setFailedUpload(item);
      setPendingQueue([]);
      setQueueIndex(0);
      setStatusMessage('');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRetake = () => {
    const src = pendingPhoto?.source || 'camera';
    setPendingQueue([]);
    setQueueIndex(0);
    setStatusMessage('');
    if (src === 'camera') {
      cameraInputRef.current?.click();
    } else {
      galleryInputRef.current?.click();
    }
  };

  const handleCancelDialog = () => {
    setPendingQueue([]);
    setQueueIndex(0);
    setStatusMessage('');
  };

  const handleMakePrimary = (photoIdx) => {
    if (activeTarget === '__general__' || photoIdx <= 0) return;
    const list = [...(normalizedMap[activeTarget] || [])];
    const [picked] = list.splice(photoIdx, 1);
    if (!picked) return;
    const nextList = [picked, ...list];
    const nextMap = { ...normalizedMap, [activeTarget]: nextList };
    const nextMain = deriveMainImageUrl(nextMap, imageUrl, activeTarget);
    onChangeImages?.({
      imageUrl: nextMain,
      colorImages: nextMap,
    });
    setStatusMessage(`Foto principal actualizada para ${activeTarget}.`);
  };

  const handleRemovePhoto = (photoIdx) => {
    setErrorMessage('');
    if (activeTarget === '__general__') {
      onChangeImages?.({
        imageUrl: '',
        colorImages: normalizedMap,
      });
      setStatusMessage('Foto general quitada.');
      return;
    }

    const list = [...(normalizedMap[activeTarget] || [])];
    list.splice(photoIdx, 1);
    const nextMap = { ...normalizedMap };
    if (list.length > 0) {
      nextMap[activeTarget] = list;
    } else {
      delete nextMap[activeTarget];
    }

    const nextMain =
      imageUrl === (normalizedMap[activeTarget] || [])[photoIdx] || !imageUrl
        ? deriveMainImageUrl(nextMap, '', activeTarget)
        : imageUrl;

    onChangeImages?.({
      imageUrl: nextMain,
      colorImages: nextMap,
    });
    setStatusMessage(`Foto eliminada de ${activeTarget}.`);
  };

  const handleManualUrlChange = (val) => {
    const clean = String(val || '');
    if (activeTarget === '__general__') {
      onChangeImages?.({ imageUrl: clean, colorImages: normalizedMap });
      return;
    }
    const nextMap = { ...normalizedMap };
    if (clean.trim()) {
      const rest = (nextMap[activeTarget] || []).slice(1);
      nextMap[activeTarget] = normalizeImageList([clean.trim(), ...rest]);
    } else {
      delete nextMap[activeTarget];
    }
    onChangeImages?.({
      imageUrl: imageUrl || clean.trim(),
      colorImages: nextMap,
    });
  };

  const targetDisplayLabel =
    activeTarget === '__general__' ? `Modelo general (${sku || 'SKU'})` : activeTarget;

  return (
    <section
      aria-labelledby="product-photos-heading"
      className="p-4 rounded-[12px] border border-border bg-surface-elevated/60 space-y-3.5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 id="product-photos-heading" className="text-sm font-semibold text-content">
            Fotos
          </h3>
          <p className="text-xs text-content-secondary">
            Recorte automático 4:5 y optimización sin datos de ubicación (EXIF/GPS).
          </p>
        </div>
      </div>

      {/* Selector de color ("Foto de: [color]") */}
      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-content-secondary">
          Foto de:
        </span>
        <div
          className="flex flex-wrap gap-1.5"
          role="radiogroup"
          aria-label="Seleccionar color para asociar la foto"
        >
          {colorChoices.map((colorName) => {
            const count = (normalizedMap[colorName] || []).length;
            const isSelected = activeTarget === colorName;
            const light = isLightSwatch(colorName);
            return (
              <button
                key={colorName}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectTarget?.(colorName)}
                className={`min-h-[44px] px-3 rounded-full text-xs border transition-colors inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                  isSelected
                    ? 'bg-brand text-white border-brand-deep font-semibold'
                    : 'bg-surface text-content border-border-strong hover:border-content'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-3 h-3 rounded-full shrink-0 ${
                    light ? 'border border-border-strong' : 'border border-black/20'
                  }`}
                  style={{ background: getColorSwatchBackground(colorName) }}
                />
                <span>{colorName}</span>
                {count > 0 && (
                  <span
                    className={`tabular-nums text-[11px] ${
                      isSelected ? 'text-white/90' : 'text-content-secondary'
                    }`}
                  >
                    ({count})
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            role="radio"
            aria-checked={activeTarget === '__general__'}
            onClick={() => onSelectTarget?.('__general__')}
            className={`min-h-[44px] px-3 rounded-full text-xs border transition-colors inline-flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
              activeTarget === '__general__'
                ? 'bg-content text-white border-content font-semibold'
                : 'bg-surface text-content-secondary border-border-strong hover:border-content'
            }`}
          >
            <span>General{imageUrl ? ' ✓' : ''}</span>
          </button>
        </div>
      </div>

      {/* Inputs ocultos para cámara nativa y galería */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleCameraChange}
        aria-label={`Sacar foto para ${targetDisplayLabel}`}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleGalleryChange}
        aria-label={`Elegir fotos de la galería para ${targetDisplayLabel}`}
        className="hidden"
      />

      {/* Botones grandes >= 48px */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={processingPhoto || uploadingPhoto}
          onClick={() => cameraInputRef.current?.click()}
          className="min-h-[48px] px-4 rounded-[10px] bg-brand hover:bg-brand-hover text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
        >
          <FiCamera size={18} aria-hidden="true" />
          <span>Sacar foto</span>
        </button>

        <button
          type="button"
          disabled={processingPhoto || uploadingPhoto}
          onClick={() => galleryInputRef.current?.click()}
          className="min-h-[48px] px-4 rounded-[10px] bg-surface hover:bg-surface-hover text-content border border-border-strong text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
        >
          <FiImage size={18} aria-hidden="true" />
          <span>Elegir de la galería</span>
        </button>
      </div>

      {/* Barra / estado de progreso y mensajes accesibles */}
      {(processingPhoto || uploadingPhoto) && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded-[10px] bg-surface border border-border space-y-2"
        >
          <p className="text-xs font-medium text-content">
            {statusMessage || 'Procesando imagen…'}
          </p>
          {uploadingPhoto && (
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={uploadProgress}
              aria-label="Progreso de subida de imagen"
              className="w-full h-2 rounded-full bg-surface-hover overflow-hidden"
            >
              <div
                className="h-full bg-brand transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </div>
      )}

      {!processingPhoto && !uploadingPhoto && statusMessage && !errorMessage && (
        <p role="status" aria-live="polite" className="text-xs text-status-success font-medium">
          {statusMessage}
        </p>
      )}

      {errorMessage && (
        <div
          role="alert"
          aria-live="assertive"
          className="p-3 rounded-[10px] bg-status-error-bg border border-status-error-border text-xs text-status-error space-y-2"
        >
          <p className="font-medium flex items-start gap-2">
            <FiAlertCircle className="mt-0.5 shrink-0" size={15} aria-hidden="true" />
            <span>{errorMessage}</span>
          </p>
          {failedUpload && (
            <button
              type="button"
              onClick={() => uploadProcessedItem(failedUpload)}
              className="min-h-[44px] px-3 rounded-[8px] bg-surface border border-status-error-border text-content font-medium inline-flex items-center gap-1.5 hover:bg-surface-hover transition-colors"
            >
              <FiRefreshCw size={14} aria-hidden="true" />
              <span>Reintentar subida</span>
            </button>
          )}
        </div>
      )}

      {/* Galería de miniaturas para el color seleccionado */}
      {activePhotosList.length > 0 ? (
        <div className="space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {activePhotosList.map((url, idx) => {
              const isPrimary = idx === 0;
              return (
                <div
                  key={`${url.slice(0, 48)}-${idx}`}
                  className={`rounded-[10px] border bg-surface p-1.5 space-y-1.5 ${
                    isPrimary ? 'border-brand' : 'border-border'
                  }`}
                >
                  <div className="relative aspect-[4/5] rounded-[8px] overflow-hidden bg-surface-placeholder">
                    <img
                      src={url}
                      alt={`${targetDisplayLabel} — foto ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {isPrimary && (
                      <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-content/85 text-white text-[10px] font-medium">
                        Principal
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    {!isPrimary && activeTarget !== '__general__' ? (
                      <button
                        type="button"
                        onClick={() => handleMakePrimary(idx)}
                        aria-label={`Hacer principal foto ${idx + 1} de ${targetDisplayLabel}`}
                        className="min-h-[44px] flex-1 px-2 rounded-[8px] border border-border-strong bg-canvas hover:border-brand text-[11px] font-medium text-content inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        <FiStar size={13} aria-hidden="true" />
                        <span>Principal</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-content-secondary px-1.5 truncate">
                        {isPrimary ? 'Portada' : `#${idx + 1}`}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(idx)}
                      aria-label={`Eliminar foto ${idx + 1} de ${targetDisplayLabel}`}
                      className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[8px] text-content-secondary hover:text-status-error hover:bg-status-error-bg transition-colors"
                    >
                      <FiTrash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {!demoActive && activePhotosList.length > 1 && (
            <p className="text-[11px] text-content-secondary">
              Nota: el backend actual guarda la foto principal en el producto; las fotos múltiples por color requieren la migración propuesta.
            </p>
          )}
        </div>
      ) : fallbackPreview?.main ? (
        <div className="flex items-center gap-3 p-2.5 rounded-[10px] bg-surface border border-border">
          <img
            src={fallbackPreview.thumb || fallbackPreview.main}
            alt={`Foto actual de ${targetDisplayLabel}`}
            className="w-14 aspect-[4/5] object-cover rounded-[8px] bg-surface-placeholder shrink-0"
          />
          <p className="text-xs text-content-secondary">
            Foto actual del catálogo ({fallbackPreview.main}). Sacá o elegí una nueva para reemplazarla.
          </p>
        </div>
      ) : (
        <p className="text-xs text-content-secondary">
          Todavía no cargaste fotos para <strong>{targetDisplayLabel}</strong>.
        </p>
      )}

      {/* Enlace manual por URL (discreto) */}
      <div>
        <button
          type="button"
          onClick={() => setShowUrlInput((prev) => !prev)}
          className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-medium text-brand-deep hover:underline"
        >
          <FiLink size={13} aria-hidden="true" />
          <span>{showUrlInput ? 'Ocultar URL directa' : 'Ingresar URL de imagen'}</span>
        </button>

        {showUrlInput && (
          <div className="mt-2">
            <Input
              label={`URL directa para ${targetDisplayLabel}`}
              value={activePhotosList[0] || ''}
              onChange={(e) => handleManualUrlChange(e.target.value)}
              placeholder="https://ejemplo.com/foto.jpg"
            />
          </div>
        )}
      </div>

      {/* Diálogo nativo de confirmación */}
      <PhotoConfirmDialog
        pendingPhoto={pendingPhoto}
        targetLabel={targetDisplayLabel}
        queuePosition={queueIndex + 1}
        queueTotal={pendingQueue.length}
        isUploading={uploadingPhoto}
        onConfirm={() => uploadProcessedItem(pendingPhoto)}
        onRetake={handleRetake}
        onCancel={handleCancelDialog}
      />
    </section>
  );
};

export default ProductPhotosSection;
