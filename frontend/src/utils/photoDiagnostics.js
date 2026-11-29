/**
 * Traducción y diagnóstico técnico de errores de cámara, memoria y subida de fotos.
 */

export function buildPhotoErrorInfo(error, context = {}) {
  const errName = String(error?.name || error?.code || 'Error');
  const errMsg = String(error?.message || error?.response?.data?.error || 'Error desconocido');
  const lowerMsg = errMsg.toLowerCase();
  const fileSize = context.fileSize ?? error?.fileSize ?? null;
  const fileType = context.fileType ?? error?.fileType ?? null;
  const detectedDimensions = context.detectedDimensions ?? null;
  const outputSize = context.outputSize ?? null;
  const userAgent =
    typeof navigator !== 'undefined' ? navigator.userAgent : 'entorno-sin-navegador';

  let userMessage =
    'No se pudo procesar o subir la foto. Probá con otra imagen o usando "Elegir de la galería".';

  if (error?.code === 'QUOTA_EXCEEDED' || error?.response?.data?.code === 'QUOTA_EXCEEDED' || errName === 'QuotaExceededError') {
    userMessage = 'Ya no hay espacio para más fotos en esta demo; usá Restablecer demo';
  } else if (error?.code === 'FILE_TOO_LARGE') {
    userMessage = errMsg;
  } else if (error?.code === 'INSECURE_CONTEXT') {
    userMessage =
      'La cámara dentro de la página necesita conexión segura (HTTPS). Podés usar "Usar la cámara del teléfono" o "Elegir de la galería".';
  } else if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
    userMessage =
      'Permiso de cámara denegado. En Chrome tocá el ícono del candado o configuración junto a la dirección, habilitá "Cámara" en Permitir y volvé a intentar.';
  } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
    userMessage =
      'No encontramos una cámara disponible en este dispositivo. Probá con "Elegir de la galería".';
  } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
    userMessage =
      'Otra aplicación o pestaña está usando la cámara en este momento. Cerrala e intentá de nuevo, o usá "Elegir de la galería".';
  } else if (errName === 'OverconstrainedError') {
    userMessage =
      'La cámara de este teléfono no aceptó la resolución solicitada. Probá con "Usar la cámara del teléfono" o "Elegir de la galería".';
  } else if (
    errName === 'RangeError' ||
    lowerMsg.includes('memory') ||
    lowerMsg.includes('memoria') ||
    lowerMsg.includes('out of memory') ||
    lowerMsg.includes('allocation')
  ) {
    userMessage =
      'El teléfono se quedó sin memoria al procesar la imagen. Cerrá otras pestañas o usá "Sacar foto" dentro de la página.';
  } else if (error?.isOffline || (typeof navigator !== 'undefined' && navigator.onLine === false && !error?.response)) {
    userMessage =
      'Sin conexión a internet. Tus datos del producto están guardados; reintentá cuando vuelva la señal.';
  } else if (errMsg && errMsg !== 'Error desconocido') {
    userMessage = errMsg;
  }

  const details = {
    name: errName,
    message: errMsg,
    fileSize: fileSize != null ? `${Math.round((Number(fileSize) / 1024) * 10) / 10} KB (${fileSize} B)` : 'n/a',
    fileType: fileType || 'n/a',
    detectedDimensions: detectedDimensions || 'n/a',
    outputSize: outputSize || 'n/a',
    source: context.source || 'n/a',
    userAgent,
  };

  const technicalText = [
    `error: ${details.name}: ${details.message}`,
    `origen: ${details.source}`,
    `archivo: ${details.fileSize} · ${details.fileType}`,
    `dimensiones detectadas: ${details.detectedDimensions}`,
    `tamaño salida: ${details.outputSize}`,
    `navegador: ${details.userAgent}`,
  ].join('\n');

  console.error('[PhotoFlow]', details, error);

  return {
    userMessage,
    technicalText,
    details,
  };
}
