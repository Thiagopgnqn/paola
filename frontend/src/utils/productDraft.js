/**
 * Borrador del formulario de producto a prueba de recargas en celular.
 * Persiste en sessionStorage (con fallback automático a IndexedDB si supera cuota)
 * y gestiona el flag `photoFlowPending` antes de abrir la cámara nativa/galería.
 */

export const PRODUCT_DRAFT_KEY = 'paola_product_form_draft_v1';
export const PHOTO_FLOW_PENDING_KEY = 'paola_product_photo_pending_v1';

const IDB_NAME = 'paola-product-drafts';
const IDB_STORE = 'drafts';
const IDB_RECORD_KEY = 'active-draft';

const openDraftDb = () =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Error abriendo IndexedDB'));
  });

const saveDraftToIndexedDB = async (draft) => {
  const db = await openDraftDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(draft, IDB_RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close?.();
  }
};

const loadDraftFromIndexedDB = async () => {
  const db = await openDraftDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_RECORD_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close?.();
  }
};

const clearDraftFromIndexedDB = async () => {
  const db = await openDraftDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close?.();
  }
};

export async function saveProductDraft(draft) {
  if (!draft || typeof draft !== 'object') return false;
  const payload = {
    ...draft,
    updatedAt: Date.now(),
  };

  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(PRODUCT_DRAFT_KEY, JSON.stringify(payload));
      return true;
    }
  } catch {
    // Si supera cuota en sessionStorage (ej. varias fotos dataUrl en demo), caer a IndexedDB
  }

  try {
    await saveDraftToIndexedDB(payload);
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(
        PRODUCT_DRAFT_KEY,
        JSON.stringify({ storedInIdb: true, updatedAt: payload.updatedAt })
      );
    }
    return true;
  } catch {
    return false;
  }
}

export async function loadProductDraft() {
  let parsed = null;
  try {
    if (typeof sessionStorage !== 'undefined') {
      const raw = sessionStorage.getItem(PRODUCT_DRAFT_KEY);
      if (raw) {
        parsed = JSON.parse(raw);
      }
    }
  } catch {
    parsed = null;
  }

  if (parsed && !parsed.storedInIdb) {
    return parsed;
  }

  try {
    const idbDraft = await loadDraftFromIndexedDB();
    if (idbDraft) return idbDraft;
  } catch {
    // ignore
  }

  return null;
}

export async function clearProductDraft() {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(PRODUCT_DRAFT_KEY);
      sessionStorage.removeItem(PHOTO_FLOW_PENDING_KEY);
    }
  } catch {
    // ignore
  }

  try {
    await clearDraftFromIndexedDB();
  } catch {
    // ignore
  }
}

export function markPhotoFlowPending(meta = {}) {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(
        PHOTO_FLOW_PENDING_KEY,
        JSON.stringify({
          pending: true,
          source: meta.source || 'native-camera',
          targetKey: meta.targetKey || '',
          startedAt: Date.now(),
        })
      );
    }
  } catch {
    // ignore
  }
}

export function clearPhotoFlowPending() {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(PHOTO_FLOW_PENDING_KEY);
    }
  } catch {
    // ignore
  }
}

export function consumePhotoFlowPending() {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem(PHOTO_FLOW_PENDING_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(PHOTO_FLOW_PENDING_KEY);
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
