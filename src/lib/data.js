// data.js — joins SAMPLE reports (seed.js) with this device's reports (store.js)
// and builds the per-area forecasts the screens render.

import { AREAS } from './areas.js';
import { generateSampleReports } from './seed.js';
import { buildForecast, compareStats } from './forecast.js';
import { startOfLagosHour } from './time.js';

let sampleCache = { hour: null, reports: [] };

/** Sample reports for the last 30 days, regenerated only when the Lagos hour changes. */
export function getSampleReports(now) {
  const hour = startOfLagosHour(now);
  if (sampleCache.hour !== hour) {
    sampleCache = { hour, reports: generateSampleReports(now) };
  }
  return sampleCache.reports.filter((r) => r.created_at <= now);
}

/** Reports grouped by area: sample rows plus this device's rows, oldest first. */
export function reportsByArea(userReports, now) {
  const map = new Map(AREAS.map((a) => [a.id, []]));
  const all = getSampleReports(now).concat(userReports.filter((r) => r.created_at <= now));
  all.sort((a, b) => a.created_at - b.created_at);
  for (const r of all) {
    if (map.has(r.area_id)) map.get(r.area_id).push(r);
  }
  return map;
}

/** Forecast for every area: [{ area, reports, forecast }]. */
export function boardData(userReports, now) {
  const byArea = reportsByArea(userReports, now);
  return AREAS.map((area) => {
    const reports = byArea.get(area.id);
    return { area, reports, forecast: buildForecast(reports, now) };
  });
}

/** Compare stats for every area over up to 30 days: [{ area, stats }]. */
export function compareData(userReports, now) {
  const byArea = reportsByArea(userReports, now);
  return AREAS.map((area) => {
    const reports = byArea.get(area.id);
    return { area, stats: compareStats(reports, now) };
  });
}
