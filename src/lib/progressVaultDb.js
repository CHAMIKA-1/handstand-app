/**
 * Private On-Device Progress Vault powered by browser IndexedDB.
 * - Strictly scoped by `userId` so photos stay 100% private on-device and isolated per account.
 * - Never uploaded to Supabase or any external server.
 * - Client-side HTML5 Canvas auto-compression to max 900px JPEG (~90-150 KB).
 */

const DB_NAME = 'handstand_private_vault_db_v1';
const DB_VERSION = 1;
const STORE_NAME = 'photos';

const memoryFallback = [];

function isIndexedDbAvailable() {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openVaultDb() {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('by_user', 'userId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open Progress Vault DB'));
  });
}

function sortPhotosChrono(list) {
  return [...list].sort((a, b) => {
    const cmp = String(a.photoDate || '').localeCompare(String(b.photoDate || ''));
    if (cmp !== 0) return cmp;
    return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
  });
}

/**
 * Compresses an uploaded image File to max 900px JPEG (~90-150 KB) via HTML5 Canvas.
 */
export function compressProgressPhoto(file, maxDimension = 900) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Please select a valid JPG, PNG, or WebP photo.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode the selected image.'));
    };
    img.onload = () => {
      try {
        const natW = img.naturalWidth || img.width || 1;
        const natH = img.naturalHeight || img.height || 1;
        const scale = Math.min(1, maxDimension / Math.max(natW, natH));
        const targetW = Math.max(1, Math.round(natW * scale));
        const targetH = Math.max(1, Math.round(natH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable in this browser.');

        ctx.fillStyle = '#080C14';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Adaptive quality pass to keep file crisp and around ~90-150 KB
        let quality = 0.8;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        let approxKb = Math.round((dataUrl.length * 3) / 4 / 1024);
        if (approxKb > 175) {
          quality = 0.68;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
          approxKb = Math.round((dataUrl.length * 3) / 4 / 1024);
        }

        resolve({
          dataUrl,
          width: targetW,
          height: targetH,
          sizeKb: Math.max(1, approxKb),
        });
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.src = objectUrl;
  });
}

export async function listVaultPhotos(userId) {
  if (!userId) return [];
  const uid = String(userId);

  try {
    const db = await openVaultDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index('by_user');
      const req = index.getAll(uid);
      req.onsuccess = () => resolve(sortPhotosChrono(req.result || []));
      req.onerror = () => reject(req.error);
    });
  } catch {
    return sortPhotosChrono(memoryFallback.filter((item) => item.userId === uid));
  }
}

export async function addVaultPhoto(
  userId,
  { photoDate, label = 'Day 1', weightKg = null, dataUrl, sizeKb = 0 }
) {
  if (!userId) throw new Error('User not authenticated.');
  if (!dataUrl) throw new Error('Photo data is required.');

  const uid = String(userId);
  const record = {
    id: `vault_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    userId: uid,
    photoDate: String(photoDate || new Date().toISOString().split('T')[0]),
    label: String(label || 'Progress').trim().slice(0, 32) || 'Progress',
    weightKg:
      weightKg !== null && weightKg !== '' && Number.isFinite(Number(weightKg))
        ? Number(Number(weightKg).toFixed(1))
        : null,
    dataUrl,
    sizeKb: Math.max(1, Number(sizeKb) || 0),
    createdAt: new Date().toISOString(),
  };

  try {
    const db = await openVaultDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    memoryFallback.push(record);
  }

  return record;
}

export async function deleteVaultPhoto(userId, photoId) {
  if (!userId || !photoId) return;
  const uid = String(userId);

  try {
    const db = await openVaultDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(photoId);
      getReq.onsuccess = () => {
        const existing = getReq.result;
        if (existing && existing.userId === uid) {
          store.delete(photoId);
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const idx = memoryFallback.findIndex((p) => p.id === photoId && p.userId === uid);
    if (idx >= 0) memoryFallback.splice(idx, 1);
  }
}

export async function clearUserVaultPhotos(userId) {
  if (!userId) return;
  const uid = String(userId);
  const existing = await listVaultPhotos(uid);
  for (const photo of existing) {
    await deleteVaultPhoto(uid, photo.id);
  }
}
