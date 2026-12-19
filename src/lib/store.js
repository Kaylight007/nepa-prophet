// store.js — device-only persistence in localStorage.
// device_id is an anonymous random id created on this device; it carries no personal data.

const REPORTS_KEY = 'nepa-prophet:reports:v1';
const DEVICE_KEY = 'nepa-prophet:device-id:v1';
const LAST_AREA_KEY = 'nepa-prophet:last-area:v1';

let memoryReports = []; // fallback when localStorage is blocked
let memoryDeviceId = null;
let storageOk = null;

function storage() {
  if (storageOk === false) return null;
  try {
    const ls = typeof window !== 'undefined' ? window.localStorage : null;
    if (!ls) throw new Error('no localStorage');
    const probe = '__nepa_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    storageOk = true;
    return ls;
  } catch {
    storageOk = false;
    return null;
  }
}

/** True when reports will survive a reload on this device. */
export function isStorageAvailable() {
  return storage() !== null;
}

function randomId() {
  const c = typeof crypto !== 'undefined' ? crypto : null;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  if (c && typeof c.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    c.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** Anonymous random device id, created once and kept on this device. */
export function getDeviceId() {
  const ls = storage();
  if (ls) {
    let id = ls.getItem(DEVICE_KEY);
    if (!id) {
      id = `device-${randomId()}`;
      ls.setItem(DEVICE_KEY, id);
    }
    return id;
  }
  if (!memoryDeviceId) memoryDeviceId = `device-${randomId()}`;
  return memoryDeviceId;
}

function isValidReport(r) {
  return r && typeof r.id === 'string' && typeof r.area_id === 'string'
    && (r.status === 'on' || r.status === 'off') && Number.isFinite(r.created_at)
    && typeof r.device_id === 'string';
}

/** Reports made on this device (never sample rows). */
export function loadUserReports() {
  const ls = storage();
  if (!ls) return memoryReports.slice();
  try {
    const parsed = JSON.parse(ls.getItem(REPORTS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter(isValidReport).map((r) => ({ ...r, is_sample: false })) : [];
  } catch {
    return [];
  }
}

/** Save one report on this device. Returns the saved row. */
export function saveUserReport({ areaId, status, now }) {
  const report = {
    id: `r-${randomId()}`,
    area_id: areaId,
    status,
    created_at: now, // UTC epoch ms
    device_id: getDeviceId(),
    is_sample: false,
  };
  const ls = storage();
  if (!ls) {
    memoryReports.push(report);
    return report;
  }
  const all = loadUserReports();
  all.push(report);
  // Keep the newest 2,000 so a busy phone never fills its storage.
  const trimmed = all.slice(-2000);
  ls.setItem(REPORTS_KEY, JSON.stringify(trimmed));
  return report;
}

export function getLastArea() {
  const ls = storage();
  return ls ? ls.getItem(LAST_AREA_KEY) : null;
}

export function setLastArea(id) {
  const ls = storage();
  if (ls) ls.setItem(LAST_AREA_KEY, id);
}

export const STORAGE_KEYS = { REPORTS_KEY, DEVICE_KEY, LAST_AREA_KEY };
