const LS_DEVICE_KEY = 'noel_device_id_v1';
const LS_TICKET_KEY = 'noel_ticket_v1';
const CLIENT_COOKIE_KEY = 'noel_client_did';
const IDB_NAME = 'noel_lucky_wheel_lock';
const IDB_STORE = 'kv';
const IDB_TIMEOUT_MS = 250;

function isValidDeviceId(val) {
  return typeof val === 'string' && /^[a-zA-Z0-9_-]{12,128}$/.test(val.trim());
}

function hashString64(input) {
  const str = String(input || '');
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i & 255);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${hex1}${hex2}`;
}

function detectOsFamily() {
  try {
    const ua = String(navigator.userAgent || '').toLowerCase();
    if (/iphone|ipad|ipod/.test(ua)) return 'ios';
    if (/android/.test(ua)) return 'android';
    if (/windows/.test(ua)) return 'windows';
    if (/mac os x|macintosh/.test(ua)) return 'macos';
    if (/linux/.test(ua)) return 'linux';
    return 'other';
  } catch {
    return 'other';
  }
}

function getWebglRenderer() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return '';
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugExt) {
      const renderer = gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL);
      if (renderer) return String(renderer).trim().toLowerCase();
    }
    const fallback = gl.getParameter(gl.RENDERER);
    return fallback ? String(fallback).trim().toLowerCase() : '';
  } catch {
    return '';
  }
}

let cachedHardwareFp = null;

export function getHardwareFingerprint() {
  if (cachedHardwareFp) return cachedHardwareFp;
  try {
    const sw = typeof screen !== 'undefined' ? Number(screen.width) || 0 : 0;
    const sh = typeof screen !== 'undefined' ? Number(screen.height) || 0 : 0;
    const normScreen = `${Math.min(sw, sh)}x${Math.max(sw, sh)}`;
    const dpr = Math.round((typeof window !== 'undefined' ? Number(window.devicePixelRatio) || 1 : 1) * 100);
    const cores = typeof navigator !== 'undefined' ? Number(navigator.hardwareConcurrency) || 0 : 0;
    const touch = typeof navigator !== 'undefined' ? Number(navigator.maxTouchPoints) || 0 : 0;
    const tz =
      typeof Intl !== 'undefined'
        ? Intl.DateTimeFormat().resolvedOptions().timeZone || ''
        : '';
    const os = detectOsFamily();
    const gpu = getWebglRenderer();

    const traits = [os, normScreen, dpr, cores, touch, tz, gpu].join('|');
    cachedHardwareFp = `hw_${hashString64(traits)}`;
  } catch {
    cachedHardwareFp = '';
  }
  return cachedHardwareFp;
}

function generateDeviceId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // fallback below
  }
  return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
}

function readLocalStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocalStorage(key, value) {
  try {
    if (value == null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // ignore storage errors
  }
}

function readClientCookie(name) {
  try {
    const parts = document.cookie ? document.cookie.split(';') : [];
    for (const part of parts) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      const k = part.slice(0, idx).trim();
      if (k === name) {
        return decodeURIComponent(part.slice(idx + 1).trim());
      }
    }
  } catch {
    // ignore cookie errors
  }
  return null;
}

function writeClientCookie(name, value) {
  try {
    if (!value) return;
    document.cookie = `${name}=${encodeURIComponent(value)}; max-age=2592000; path=/; SameSite=Lax`;
  } catch {
    // ignore cookie errors
  }
}

function withTimeout(promise, fallbackValue = null) {
  return Promise.race([
    promise.catch(() => fallbackValue),
    new Promise((resolve) => setTimeout(() => resolve(fallbackValue), IDB_TIMEOUT_MS)),
  ]);
}

function openLockDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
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
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  return withTimeout(
    (async () => {
      const db = await openLockDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => reject(req.error);
        tx.oncomplete = () => db.close();
      });
    })(),
    null
  );
}

async function idbSet(key, value) {
  return withTimeout(
    (async () => {
      const db = await openLockDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        if (value == null) {
          store.delete(key);
        } else {
          store.put(value, key);
        }
        tx.oncomplete = () => {
          db.close();
          resolve(true);
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error);
        };
      });
    })(),
    false
  );
}

function safeParseJson(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function loadDeviceLock() {
  const lsId = readLocalStorage(LS_DEVICE_KEY);
  const cookieId = readClientCookie(CLIENT_COOKIE_KEY);
  const idbId = await idbGet('deviceId');

  const resolvedId = [lsId, idbId, cookieId].find(isValidDeviceId)?.trim() || generateDeviceId();

  // Self-heal all 3 client layers
  writeLocalStorage(LS_DEVICE_KEY, resolvedId);
  writeClientCookie(CLIENT_COOKIE_KEY, resolvedId);
  await idbSet('deviceId', resolvedId);

  const lsTicket = safeParseJson(readLocalStorage(LS_TICKET_KEY));
  const idbTicket = safeParseJson(await idbGet('ticket'));
  const participant = lsTicket?.code ? lsTicket : idbTicket?.code ? idbTicket : null;
  const hardwareFingerprint = getHardwareFingerprint();

  return { deviceId: resolvedId, hardwareFingerprint, participant };
}

export async function saveDeviceLock(deviceId, participant) {
  const validId = isValidDeviceId(deviceId) ? deviceId.trim() : null;
  if (validId) {
    writeLocalStorage(LS_DEVICE_KEY, validId);
    writeClientCookie(CLIENT_COOKIE_KEY, validId);
    await idbSet('deviceId', validId);
  }
  if (participant && participant.code) {
    const serialized = JSON.stringify(participant);
    writeLocalStorage(LS_TICKET_KEY, serialized);
    await idbSet('ticket', participant);
  }
}

export async function clearSavedTicket(deviceId) {
  const validId = isValidDeviceId(deviceId) ? deviceId.trim() : null;
  if (validId) {
    writeLocalStorage(LS_DEVICE_KEY, validId);
    writeClientCookie(CLIENT_COOKIE_KEY, validId);
    await idbSet('deviceId', validId);
  }
  writeLocalStorage(LS_TICKET_KEY, null);
  await idbSet('ticket', null);
}
