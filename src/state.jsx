// App state: this device's reports (localStorage), a "now" that moves every 15 seconds
// for "X minutes ago", and the board forecasts built from sample + device reports.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  loadUserReports, saveUserReport, getDeviceId, isStorageAvailable, setLastArea, STORAGE_KEYS,
} from './lib/store.js';
import { boardData } from './lib/data.js';
import { checkSpamGuard } from './lib/forecast.js';
import { getArea } from './lib/areas.js';

const ReportsContext = createContext(null);
const TICK_MS = 15 * 1000;

export function ReportsProvider({ children }) {
  const [userReports, setUserReports] = useState(null); // null while loading
  const [loadError, setLoadError] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [storageOk, setStorageOk] = useState(true);

  useEffect(() => {
    try {
      setStorageOk(isStorageAvailable());
      setUserReports(loadUserReports());
    } catch {
      setLoadError(true);
      setUserReports([]);
    }
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    // Keep two open tabs in step.
    const onStorage = (e) => {
      if (e.key === STORAGE_KEYS.REPORTS_KEY) setUserReports(loadUserReports());
    };
    window.addEventListener('storage', onStorage);
    return () => {
      clearInterval(id);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const board = useMemo(() => {
    if (userReports === null) return { status: 'loading' };
    try {
      return { status: 'ready', rows: boardData(userReports, now) };
    } catch (err) {
      if (typeof console !== 'undefined') console.warn('NEPA Prophet: could not build the board', err);
      return { status: 'error' };
    }
  }, [userReports, now]);

  /**
   * Save a Light On / Light Off report for this device.
   * Spam guard: one report per device per area every 10 minutes.
   */
  const addReport = useCallback((areaId, status) => {
    const area = getArea(areaId);
    if (!area) return { ok: false, reason: 'no-area' };
    const t = Date.now();
    const mine = loadUserReports();
    const guard = checkSpamGuard(mine, getDeviceId(), area.id, t);
    if (!guard.ok) return { ok: false, reason: 'spam', waitMs: guard.waitMs, last: guard.last, at: t };
    try {
      const report = saveUserReport({ areaId: area.id, status, now: t });
      setLastArea(area.id);
      setUserReports(loadUserReports());
      setNow(t);
      return { ok: true, report };
    } catch {
      return { ok: false, reason: 'error' };
    }
  }, []);

  const value = useMemo(
    () => ({ now, userReports: userReports || [], board, addReport, storageOk, loadError }),
    [now, userReports, board, addReport, storageOk, loadError],
  );
  return <ReportsContext.Provider value={value}>{children}</ReportsContext.Provider>;
}

export function useReports() {
  const ctx = useContext(ReportsContext);
  if (!ctx) throw new Error('useReports must be used inside ReportsProvider');
  return ctx;
}
