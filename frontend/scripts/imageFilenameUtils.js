import path from 'path';

export const ACCEPTED_IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const STRIP_IMAGE_EXT_RE = /\.(jpe?g|png|webp|avif)$/i;

/**
 * Normaliza un nombre de archivo de imagen origen:
 * - Acepta solo .jpg, .jpeg, .png y .webp como extensión final.
 * - Remueve la extensión final y extensiones repetidas o mixtas (ej. .jpg.jpeg → "").
 * - Pasa a minúsculas la porción de color (después del primer "-") en productos,
 *   o todo el stem en imágenes de marca.
 */
export function normalizeImageFilename(filename, { isBrand = false } = {}) {
  const baseName = path.basename(String(filename || '').trim());
  if (!baseName) return null;

  const finalExt = path.extname(baseName).toLowerCase();
  if (!ACCEPTED_IMAGE_EXTENSIONS.has(finalExt)) {
    return null;
  }

  let stem = baseName;
  let removedCount = 0;

  while (STRIP_IMAGE_EXT_RE.test(stem)) {
    stem = stem.replace(STRIP_IMAGE_EXT_RE, '');
    removedCount += 1;
  }

  const trimmed = stem.trim();
  if (!trimmed) return null;

  const hadDoubleExtension = removedCount > 1;

  let key;
  if (isBrand) {
    key = trimmed.toLowerCase();
  } else {
    const firstDash = trimmed.indexOf('-');
    key =
      firstDash === -1
        ? trimmed
        : `${trimmed.slice(0, firstDash)}-${trimmed.slice(firstDash + 1).toLowerCase()}`;
  }

  return {
    key,
    hadDoubleExtension,
    originalFilename: baseName,
  };
}

export function formatDoubleExtensionWarning(originalFilename, normalizedKey) {
  return `Archivo con doble extensión: "${originalFilename}" se normalizó a "${normalizedKey}"`;
}
