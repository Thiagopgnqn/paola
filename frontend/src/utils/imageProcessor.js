/**
 * Procesamiento de fotos de productos en el cliente (mobile-first, seguro en memoria).
 *
 * - Lee ancho, alto y orientación EXIF desde el encabezado del archivo (sin decodificar
 *   imágenes completas de 50–200 MP).
 * - Calcula dimensiones seguras de decodificación y usa `createImageBitmap` con
 *   `resizeWidth` / `resizeHeight` y `imageOrientation: 'from-image'`.
 * - Recorta a proporción 4:5 y re-codifica vía `canvas.toBlob`, eliminando metadatos EXIF/GPS
 *   y liberando activamente bitmaps, URLs temporales y buffers de canvas.
 */

export const DEFAULT_PROD_MAX_LONG_EDGE = 1600;
export const DEFAULT_PROD_QUALITY = 0.82;
export const DEFAULT_DEMO_MAX_LONG_EDGE = 800;
export const DEFAULT_DEMO_QUALITY = 0.78;
export const DEFAULT_MAX_BYTES = 400 * 1024;
export const MAX_INPUT_FILE_BYTES = 40 * 1024 * 1024; // ~40 MB
export const TARGET_ASPECT_RATIO = 4 / 5; // 0.8

const HEADER_READ_BYTES = 131072; // 128 KB suficientes para EXIF APP1 + SOF

const readFileSliceBuffer = async (file, maxBytes = HEADER_READ_BYTES) => {
  if (!file || typeof file.slice !== 'function') return null;
  const slice = file.slice(0, Math.min(file.size || maxBytes, maxBytes));
  if (typeof slice.arrayBuffer === 'function') {
    return slice.arrayBuffer();
  }
  if (typeof FileReader !== 'undefined') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('No se pudo leer el encabezado del archivo.'));
      reader.readAsArrayBuffer(slice);
    });
  }
  return null;
};

const parseExifOrientation = (view, tiffStart, byteLength) => {
  if (tiffStart + 8 > byteLength) return 1;
  const endian = view.getUint16(tiffStart, false);
  let littleEndian = null;
  if (endian === 0x4949) littleEndian = true; // II
  else if (endian === 0x4d4d) littleEndian = false; // MM
  else return 1;

  if (view.getUint16(tiffStart + 2, littleEndian) !== 42) return 1;
  const ifd0Offset = view.getUint32(tiffStart + 4, littleEndian);
  const ifdStart = tiffStart + ifd0Offset;
  if (ifdStart + 2 > byteLength) return 1;

  const entries = view.getUint16(ifdStart, littleEndian);
  for (let i = 0; i < entries; i += 1) {
    const entryOffset = ifdStart + 2 + i * 12;
    if (entryOffset + 12 > byteLength) break;
    const tag = view.getUint16(entryOffset, littleEndian);
    if (tag === 0x0112) {
      const val = view.getUint16(entryOffset + 8, littleEndian);
      return val >= 1 && val <= 8 ? val : 1;
    }
  }
  return 1;
};

/**
 * Parser liviano de encabezados JPEG (APP1/EXIF + marcadores SOF) sin decodificar píxeles.
 * Soporta orientaciones EXIF 1..8 e intercambia ancho/alto para orientaciones 5..8.
 */
export function parseJpegHeader(buffer) {
  if (!buffer) return null;
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.byteLength < 4) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // SOI 0xFFD8
  if (view.getUint16(0, false) !== 0xffd8) return null;

  let offset = 2;
  let orientation = 1;
  let rawWidth = 0;
  let rawHeight = 0;

  while (offset + 1 < view.byteLength) {
    if (view.getUint8(offset) !== 0xff) break;
    while (offset < view.byteLength && view.getUint8(offset) === 0xff) {
      offset += 1;
    }
    if (offset >= view.byteLength) break;

    const marker = view.getUint8(offset);
    offset += 1;

    // EOI o SOS: fin de cabeceras
    if (marker === 0xd9 || marker === 0xda) break;
    // Marcadores sin longitud (RSTn, TEM, padding 0x00)
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }

    if (offset + 2 > view.byteLength) break;
    const segLen = view.getUint16(offset, false);
    if (segLen < 2 || offset + segLen > view.byteLength) break;

    const payloadOffset = offset + 2;

    // APP1 (0xE1) -> EXIF
    if (marker === 0xe1 && segLen >= 16) {
      const isExif =
        view.getUint8(payloadOffset) === 0x45 && // E
        view.getUint8(payloadOffset + 1) === 0x78 && // x
        view.getUint8(payloadOffset + 2) === 0x69 && // i
        view.getUint8(payloadOffset + 3) === 0x66 && // f
        view.getUint8(payloadOffset + 4) === 0x00 &&
        view.getUint8(payloadOffset + 5) === 0x00;
      if (isExif) {
        orientation = parseExifOrientation(view, payloadOffset + 6, offset + segLen);
      }
    }

    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
    const isSof =
      (marker & 0xf0) === 0xc0 &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc;
    if (isSof && segLen >= 7) {
      rawHeight = view.getUint16(payloadOffset + 1, false);
      rawWidth = view.getUint16(payloadOffset + 3, false);
      break;
    }

    offset += segLen;
  }

  if (!rawWidth || !rawHeight) return null;

  const swapsAxes = orientation >= 5 && orientation <= 8;
  return {
    format: 'image/jpeg',
    rawWidth,
    rawHeight,
    orientation,
    orientedWidth: swapsAxes ? rawHeight : rawWidth,
    orientedHeight: swapsAxes ? rawWidth : rawHeight,
  };
}

const parsePngHeader = (bytes) => {
  if (bytes.byteLength < 24) return null;
  const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < pngSig.length; i += 1) {
    if (bytes[i] !== pngSig[i]) return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const w = view.getUint32(16, false);
  const h = view.getUint32(20, false);
  if (!w || !h) return null;
  return {
    format: 'image/png',
    rawWidth: w,
    rawHeight: h,
    orientation: 1,
    orientedWidth: w,
    orientedHeight: h,
  };
};

const parseWebpHeader = (bytes) => {
  if (bytes.byteLength < 30) return null;
  const ascii = (start, len) =>
    String.fromCharCode(...bytes.slice(start, start + len));
  if (ascii(0, 4) !== 'RIFF' || ascii(8, 4) !== 'WEBP') return null;
  const chunk = ascii(12, 4);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let w = 0;
  let h = 0;
  if (chunk === 'VP8X') {
    w = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
    h = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
  } else if (chunk === 'VP8 ' && bytes.byteLength >= 30) {
    w = view.getUint16(26, true) & 0x3fff;
    h = view.getUint16(28, true) & 0x3fff;
  } else if (chunk === 'VP8L' && bytes.byteLength >= 25) {
    const bits = view.getUint32(21, true);
    w = (bits & 0x3fff) + 1;
    h = ((bits >> 14) & 0x3fff) + 1;
  }
  if (!w || !h) return null;
  return {
    format: 'image/webp',
    rawWidth: w,
    rawHeight: h,
    orientation: 1,
    orientedWidth: w,
    orientedHeight: h,
  };
};

/**
 * Detecta dimensiones y orientación leyendo solo el encabezado del archivo (<=128 KB).
 */
export async function parseImageHeaderDimensions(file) {
  try {
    const buffer = await readFileSliceBuffer(file);
    if (!buffer) return null;
    const bytes = new Uint8Array(buffer);
    return parseJpegHeader(bytes) || parsePngHeader(bytes) || parseWebpHeader(bytes) || null;
  } catch {
    return null;
  }
}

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
    const sw = Math.max(1, Math.round(h * TARGET_ASPECT_RATIO));
    const sx = Math.max(0, Math.round((w - sw) / 2));
    return { sx, sy: 0, sw, sh: h };
  }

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

  const outHeight = Math.max(1, Math.round(h * scale));
  const outWidth = Math.max(1, Math.round(outHeight * TARGET_ASPECT_RATIO));
  return { width: outWidth, height: outHeight };
}

/**
 * Calcula dimensiones seguras de decodificación (`resizeWidth`/`resizeHeight`) antes de
 * decodificar fotos grandes (ej. 8160x6120 o 16320x12240) para evitar agotamiento de RAM.
 */
export function computeSafeDecodeDimensions(
  orientedWidth,
  orientedHeight,
  maxLongEdge = DEFAULT_PROD_MAX_LONG_EDGE
) {
  const w = Math.max(1, Math.round(Number(orientedWidth) || 1));
  const h = Math.max(1, Math.round(Number(orientedHeight) || 1));
  const crop = computeCenterCrop4x5(w, h);
  const output = computeOutputDimensions(crop.sw, crop.sh, maxLongEdge);
  const scale = crop.sh > 0 ? Math.min(1, output.height / crop.sh) : 1;

  return {
    resizeWidth: Math.max(1, Math.round(w * scale)),
    resizeHeight: Math.max(1, Math.round(h * scale)),
    shouldResizeOnDecode: scale < 0.999,
    crop,
    output,
  };
}

export function supportsCanvasWebP(canvas) {
  try {
    if (!canvas || typeof canvas.toDataURL !== 'function') return false;
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

const releaseCanvas = (canvas) => {
  if (!canvas) return;
  try {
    canvas.width = 0;
    canvas.height = 0;
  } catch {
    // ignore
  }
};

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

const decodeImageSafe = async (file, headerInfo, maxLongEdge) => {
  const decodeTarget = headerInfo
    ? computeSafeDecodeDimensions(
        headerInfo.orientedWidth,
        headerInfo.orientedHeight,
        maxLongEdge
      )
    : null;

  if (typeof createImageBitmap === 'function') {
    if (decodeTarget?.shouldResizeOnDecode) {
      try {
        const bitmap = await createImageBitmap(file, {
          imageOrientation: 'from-image',
          resizeWidth: decodeTarget.resizeWidth,
          resizeHeight: decodeTarget.resizeHeight,
          resizeQuality: 'medium',
        });
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          decodeTarget,
          cleanup: () => bitmap.close?.(),
        };
      } catch {
        // Fallback abajo si el navegador no soporta resizeWidth con imageOrientation
      }
    }

    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        decodeTarget,
        cleanup: () => bitmap.close?.(),
      };
    } catch {
      try {
        const bitmap = await createImageBitmap(file);
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          decodeTarget,
          cleanup: () => bitmap.close?.(),
        };
      } catch {
        // Fallback a <img>
      }
    }
  }

  const htmlDecoded = await decodeWithHtmlImage(file);
  return { ...htmlDecoded, decodeTarget };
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

const encodeSourceTo4x5 = async ({
  source,
  srcWidth,
  srcHeight,
  baseFileName = 'foto-calzado',
  maxLongEdge,
  quality,
  maxBytes,
}) => {
  const crop = computeCenterCrop4x5(srcWidth, srcHeight);
  let currentCap = maxLongEdge;

  const probeCanvas = document.createElement('canvas');
  probeCanvas.width = 1;
  probeCanvas.height = 1;
  const mimeType = supportsCanvasWebP(probeCanvas) ? 'image/webp' : 'image/jpeg';
  releaseCanvas(probeCanvas);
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

    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('No se pudo inicializar el procesador gráfico del navegador.');
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        source,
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
    } finally {
      releaseCanvas(canvas);
    }
  }

  const cleanName = String(baseFileName || 'foto-calzado')
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-');
  const processedFile = new File([bestResult.blob], `${cleanName}.${ext}`, {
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
};

/**
 * Procesa una foto tomada desde cámara nativa o galería sin decodificar archivos gigantes completos.
 */
export async function processProductPhoto(file, options = {}) {
  if (!file) {
    throw new Error('No se seleccionó ninguna imagen.');
  }

  if (file.size > MAX_INPUT_FILE_BYTES) {
    const err = new Error(
      'La foto pesa más de 40 MB y puede agotar la memoria del teléfono. Probá sacarla con la opción "Sacar foto" dentro de la página.'
    );
    err.code = 'FILE_TOO_LARGE';
    err.fileSize = file.size;
    err.fileType = file.type;
    throw err;
  }

  const {
    isDemo = false,
    maxLongEdge = isDemo ? DEFAULT_DEMO_MAX_LONG_EDGE : DEFAULT_PROD_MAX_LONG_EDGE,
    quality = isDemo ? DEFAULT_DEMO_QUALITY : DEFAULT_PROD_QUALITY,
    maxBytes = DEFAULT_MAX_BYTES,
  } = options;

  const headerInfo = await parseImageHeaderDimensions(file);
  const decoded = await decodeImageSafe(file, headerInfo, maxLongEdge);

  try {
    const encoded = await encodeSourceTo4x5({
      source: decoded.source,
      srcWidth: decoded.width,
      srcHeight: decoded.height,
      baseFileName: file.name || 'foto-calzado',
      maxLongEdge,
      quality,
      maxBytes,
    });

    return {
      ...encoded,
      diagnostics: {
        fileSize: file.size || 0,
        fileType: file.type || '',
        detectedDimensions: headerInfo
          ? `${headerInfo.orientedWidth}x${headerInfo.orientedHeight} (exif:${headerInfo.orientation})`
          : `${decoded.width}x${decoded.height}`,
        decodeSize: decoded.decodeTarget
          ? `${decoded.decodeTarget.resizeWidth}x${decoded.decodeTarget.resizeHeight}`
          : `${decoded.width}x${decoded.height}`,
        outputSize: `${encoded.width}x${encoded.height}`,
      },
    };
  } finally {
    decoded.cleanup?.();
  }
}

/**
 * Captura el frame actual de un `<video>` de cámara en página, lo recorta a 4:5 y lo comprime.
 */
export async function captureVideoFrameToPhoto(videoEl, options = {}) {
  if (!videoEl || !(videoEl.videoWidth > 0) || !(videoEl.videoHeight > 0)) {
    throw new Error('La cámara todavía no está lista para capturar. Esperá un segundo e intentá de nuevo.');
  }

  const {
    isDemo = false,
    maxLongEdge = isDemo ? DEFAULT_DEMO_MAX_LONG_EDGE : DEFAULT_PROD_MAX_LONG_EDGE,
    quality = isDemo ? DEFAULT_DEMO_QUALITY : DEFAULT_PROD_QUALITY,
    maxBytes = DEFAULT_MAX_BYTES,
  } = options;

  const encoded = await encodeSourceTo4x5({
    source: videoEl,
    srcWidth: videoEl.videoWidth,
    srcHeight: videoEl.videoHeight,
    baseFileName: `camara-${Date.now()}`,
    maxLongEdge,
    quality,
    maxBytes,
  });

  return {
    ...encoded,
    diagnostics: {
      fileSize: encoded.sizeBytes,
      fileType: encoded.mimeType,
      detectedDimensions: `${videoEl.videoWidth}x${videoEl.videoHeight} (stream)`,
      decodeSize: `${videoEl.videoWidth}x${videoEl.videoHeight}`,
      outputSize: `${encoded.width}x${encoded.height}`,
    },
  };
}
