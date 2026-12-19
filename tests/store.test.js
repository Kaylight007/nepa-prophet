// Device storage: anonymous device_id, reports survive a "reload", spam guard on saved rows.
import { test, beforeAll } from 'vitest';
import assert from 'node:assert/strict';

class MemoryStorage {
  constructor() { this.map = new Map(); }
  getItem(k) { return this.map.has(k) ? this.map.get(k) : null; }
  setItem(k, v) { this.map.set(k, String(v)); }
  removeItem(k) { this.map.delete(k); }
}

let store;
let forecast;
const storage = new MemoryStorage();

beforeAll(async () => {
  globalThis.window = { localStorage: storage };
  store = await import('../src/lib/store.js');
  forecast = await import('../src/lib/forecast.js');
});

test('device_id is anonymous, random and stable on this device', () => {
  const id = store.getDeviceId();
  assert.match(id, /^device-[0-9a-f-]{16,}$/);
  assert.equal(store.getDeviceId(), id);
  assert.equal(storage.getItem(store.STORAGE_KEYS.DEVICE_KEY), id);
});

test('saved reports persist in localStorage and load back (survive reload)', () => {
  const now = Date.UTC(2026, 11, 19, 11, 30);
  const saved = store.saveUserReport({ areaId: 'basin', status: 'on', now });
  assert.equal(saved.is_sample, false);
  assert.equal(saved.created_at, now);
  const raw = JSON.parse(storage.getItem(store.STORAGE_KEYS.REPORTS_KEY));
  assert.equal(raw.length, 1);
  const loaded = store.loadUserReports();
  assert.deepEqual(loaded[0], saved);
  assert.equal(Object.keys(saved).sort().join(','), 'area_id,created_at,device_id,id,is_sample,status');
});

test('spam guard blocks a second report for the same area within 10 minutes', () => {
  const now = Date.UTC(2026, 11, 19, 11, 30);
  const mine = store.loadUserReports();
  const id = store.getDeviceId();
  const g = forecast.checkSpamGuard(mine, id, 'basin', now + 60 * 1000);
  assert.equal(g.ok, false);
  assert.equal(Math.ceil(g.waitMs / 60000), 9);
  assert.equal(forecast.checkSpamGuard(mine, id, 'tanke', now + 60 * 1000).ok, true);
  assert.equal(forecast.checkSpamGuard(mine, id, 'basin', now + 10 * 60 * 1000).ok, true);
});

test('corrupt storage never crashes the app', () => {
  storage.setItem(store.STORAGE_KEYS.REPORTS_KEY, '{not json');
  assert.deepEqual(store.loadUserReports(), []);
});
