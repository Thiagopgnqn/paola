/**
 * Procesamiento de fotos de productos en el cliente (mobile-first).
 *
 * Privacidad / Metadatos:
 * Al decodificar la imagen y redibujarla sobre un `<canvas>` 2D y re-codificarla
 * a WebP o JPEG, el navegador descarta automáticamente todos los metadatos EXIF,
 * incluida la ubicación GPS, modelo de dispositivo y fecha original.
 */

export const DEFAULT_PROD_MAX_LONG_EDGE = 1600;
export const DEFAULT_PROD_QUALITY = 0.82;
export const DEFAULT_DEMO_MAX_LONG_EDGE = 800;
export const DEFAULT_DEMO_QUALITY = 0.78;
export const DEFAULT_MAX_BYTES = 400 * 1024;
export const TARGET_ASPECT_RATIO = 4 / 5; // 0.8

/**
 * Calcula un recorte centrado con relación 4:5 (ancho / alto = 0.8).
 */
export function computeCenterCrop4x5(srcWidth, srcHeight) {
  const w = Math.max(1, Math.round(Number(srcWidth) || 0));
  const h = Math.max(1, Math.round(Number(srcHeight) || 0));
  const srcRatio = w / h;

  if (Math.abs(srcRatio - TARGET_ASPECT_RATIO) < 0.001) {
    return { sx: 0, sy: 0, sw: w, sh: h };
  }

  if (srcRatio > TARGET_ASPECT_RATIO) {
    // Más ancha que 4:5: recortar laterales
    const sw = Math.max(1, Math.round(h * TARGET_ASPECT_RATIO));
    const sx = Math.max(0, Math.round((w - sw) / 2));
    return { sx, sy: 0, sw, sh: h };
  }

  // Más alta que 4:5: recortar arriba y abajo
  const sh = Math.max(1, Math.round(w / TARGET_ASPECT_RATIO));
  const sy = Math.max(0, Math.round((h - sh) / 2));
  return { sx: 0, sy, sw: w, sh };
}

/**
 * Calcula dimensiones finales 4:5 sin superar `maxLongEdge` en el lado largo
 * y sin agrandar imágenes más chicas.
 */
export function computeOutputDimensions(cropW, cropH, maxLongEdge = DEFAULT_PROD_MAX_LONG_EDGE) {
  const w = Math.max(1, Number(cropW) || 1);
  const h = Math.max(1, Number(cropH) || 1);
  const longEdge = Math.max(w, h);
  const cap = Math.max(100, Number(maxLongEdge) || DEFAULT_PROD_MAX_LONG_EDGE);
  const scale = longEdge > cap ? cap / longEdge : 1;

  // Garantizar exactamente proporción 4:5 respecto al alto resultante
  const outHeight = Math.max(1, Math.round(h * scale));
  const outWidth = Math.max(1, Math.round(outHeight * TARGET_ASPECT_RATIO));
  return { width: outWidth, height: outHeight };
}

/**
 * Detecta si el `<canvas>` soporta codificación a WebP en este navegador.
 */
export function supportsCanvasWebP(canvas) {
  try {
    if (!canvas || typeof canvas.toDataURL !== 'function') return false;
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

const decodeWithHtmlImage = (file) =>
  new Promise((resolve, reject) => {
    if (typeof Image === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
      reject(new Error('El navegador no soporta decodificación de imágenes.'));
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };
    img.src = objectUrl;
  });

const decodeImageOrientated = async (file) => {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close?.(),
      };
    } catch {
      try {
        const bitmap = await createImageBitmap(file);
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          cleanup: () => bitmap.close?.(),
        };
      } catch {
        // fallback a HTMLImageElement
      }
    }
  }
  return decodeWithHtmlImage(file);
};

const canvasToBlobAsync = (canvas, mimeType, quality) =>
  new Promise((resolve, reject) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('No se pudo comprimir la imagen.'));
          }
        },
        mimeType,
        quality
      );
      return;
    }

    try {
      const dataUrl = canvas.toDataURL(mimeType, quality);
      const byteString = atob(dataUrl.split(',')[1] || '');
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i += 1) {
        ia[i] = byteString.charCodeAt(i);
      }
      resolve(new Blob([ab], { type: mimeType }));
    } catch (err) {
      reject(err);
    }
  });

const blobToDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo generar la vista previa.'));
    reader.readAsDataURL(blob);
  });

/**
 * Procesa una foto tomada desde cámara o galería:
 * 1. Corrige orientación EXIF (`createImageBitmap({ imageOrientation: 'from-image' })`).
 * 2. Recorta centrado a relación 4:5.
 * 3. Redimensiona hasta `maxLongEdge` (1600px en producción, 800px en demo).
 * 4. Comprime a WebP (o JPEG fallback) iterando calidad/escala si excede `maxBytes` (~400KB).
 * 5. Al redibujar en `<canvas>`, elimina metadatos EXIF/GPS.
 */
export async function processProductPhoto(file, options = {}) {
  if (!file) {
    throw new Error('No se seleccionó ninguna imagen.');
  }

  const {
    isDemo = false,
    maxLongEdge = isDemo ? DEFAULT_DEMO_MAX_LONG_EDGE : DEFAULT_PROD_MAX_LONG_EDGE,
    quality = isDemo ? DEFAULT_DEMO_QUALITY : DEFAULT_PROD_QUALITY,
    maxBytes = DEFAULT_MAX_BYTES,
  } = options;

  const decoded = await decodeImageOrientated(file);

  try {
    const crop = computeCenterCrop4x5(decoded.width, decoded.height);
    let currentCap = maxLongEdge;

    const probeCanvas = document.createElement('canvas');
    const mimeType = supportsCanvasWebP(probeCanvas) ? 'image/webp' : 'image/jpeg';
    const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';

    const qualitySteps = Array.from(
      new Set([quality, 0.72, 0.62, 0.52].filter((q) => q <= quality + 0.001))
    );

    let bestResult = null;

    for (let scaleAttempt = 0; scaleAttempt < 2; scaleAttempt += 1) {
      const dims = computeOutputDimensions(crop.sw, crop.sh, currentCap);
      const canvas = document.createElement('canvas');
      canvas.width = dims.width;
      canvas.height = dims.height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('No se pudo inicializar el procesador gráfico del navegador.');
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        decoded.source,
        crop.sx,
        crop.sy,
        crop.sw,
        crop.sh,
        0,
        0,
        dims.width,
        dims.height
      );

      for (const q of qualitySteps) {
        const blob = await canvasToBlobAsync(canvas, mimeType, q);
        bestResult = {
          blob,
          width: dims.width,
          height: dims.height,
          sizeBytes: blob.size,
          mimeType,
        };
        if (blob.size <= maxBytes) {
          break;
        }
      }

      if (bestResult && bestResult.sizeBytes <= maxBytes) {
        break;
      }

      currentCap = Math.max(400, Math.round(currentCap * 0.75));
    }

    const baseName = String(file.name || 'foto-calzado')
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-');
    const processedFile = new File([bestResult.blob], `${baseName}.${ext}`, {
      type: bestResult.mimeType,
      lastModified: Date.now(),
    });
    const dataUrl = await blobToDataUrl(bestResult.blob);

    return {
      blob: bestResult.blob,
      file: processedFile,
      dataUrl,
      width: bestResult.width,
      height: bestResult.height,
      sizeBytes: bestResult.sizeBytes,
      mimeType: bestResult.mimeType,
    };
  } finally {
    decoded.cleanup?.();
  }
}
