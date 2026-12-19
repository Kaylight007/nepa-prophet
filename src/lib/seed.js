// seed.js — deterministic SAMPLE reports for the last 30 days, generated relative to now.
// Every row is marked is_sample: true and the UI labels it "Sample data".
// These are NOT real statistics; they only show how the board behaves.
//
// Determinism: each hour's light state and each hour's reports come from a seeded PRNG
// keyed by (area, absolute hour). The same calendar hour always produces the same sample
// data, so reloading never reshuffles the board; only the 30-day window slides forward.

import { AREAS } from './areas.js';
import { HOUR_MS, DAY_MS, lagosHour, lagosDayNumber, startOfLagosHour, startOfLagosDay } from './time.js';

export const SEED_DAYS = 30;

/** mulberry32 — small, fast, seeded PRNG returning floats in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a string hash → 32-bit seed. */
export function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const inRange = (h, from, to) => (from <= to ? h >= from && h <= to : h >= from || h <= to);

/**
 * Sample supply profiles. onChance(hour, dayNumber) is the chance light is on at that
 * Lagos hour; rate is how often residents report per daytime hour; blockHours makes
 * supply arrive in realistic runs instead of flickering hour to hour.
 */
export const PROFILES = {
  // Reliable: on most of the day, with afternoon and evening-peak load-shedding.
  gra: { note: 'reliable', rate: 0.85, blockHours: 3, onChance: (h) => (inRange(h, 13, 15) ? 0.45 : inRange(h, 18, 20) ? 0.62 : inRange(h, 3, 4) ? 0.6 : 0.93) },
  // Mostly evenings: light comes around 5 pm and holds until late night.
  tanke: { note: 'mostly evenings', rate: 0.9, blockHours: 2, onChance: (h) => (inRange(h, 17, 23) ? 0.9 : inRange(h, 0, 4) ? 0.3 : 0.1) },
  // Poor: rarely on, a short window around 7–9 pm.
  ipata: { note: 'poor', rate: 0.7, blockHours: 2, onChance: (h) => (inRange(h, 19, 21) ? 0.5 : 0.15) },
  // Mornings: early supply, weak afternoons.
  challenge: { note: 'mornings', rate: 0.75, blockHours: 2, onChance: (h) => (inRange(h, 5, 11) ? 0.85 : 0.38) },
  // Steady except a midday gap.
  unity: { note: 'midday gap', rate: 0.7, blockHours: 3, onChance: (h) => (inRange(h, 9, 14) ? 0.28 : 0.82) },
  // Night supply: on through the night, patchy by day.
  basin: { note: 'nights', rate: 0.65, blockHours: 3, onChance: (h) => (inRange(h, 22, 5) ? 0.86 : 0.32) },
  // Afternoons: midday to early evening.
  sango: { note: 'afternoons', rate: 0.6, blockHours: 2, onChance: (h) => (inRange(h, 12, 18) ? 0.85 : 0.3) },
  // Good overall with an early-morning dip; weekends a little weaker.
  fate: { note: 'good, early dip', rate: 0.55, blockHours: 3, onChance: (h, day) => (inRange(h, 6, 8) ? 0.4 : (day % 7 === 2 || day % 7 === 3) ? 0.7 : 0.84) },
  // Coin-flip supply with few reporters: medium confidence, weak pattern.
  oloje: { note: 'unpredictable, fewer reports', rate: 0.1, blockHours: 2, onChance: () => 0.5 },
  // Very few reporters: one resident checks in every 5th day at 7 am, 1 pm and 7 pm.
  // Any 7-day window holds 1–2 such days (always under 3 days), so the forecast is always
  // Low confidence and shows the minimum-reports guard; Compare is Low too (under 7 days).
  adewole: {
    note: 'very few reports', rate: 0, blockHours: 3, onChance: () => 0.55,
    fixedReports: { everyNthDay: 5, hours: [7, 13, 19] },
  },
};

/** Was light on in this sample area during the absolute hour starting at slotStart? */
export function sampleStateAt(areaId, slotStart, hour = lagosHour(slotStart), dayNumber = lagosDayNumber(slotStart)) {
  const profile = PROFILES[areaId];
  const absHour = Math.floor(slotStart / HOUR_MS);
  // One draw per block of hours keeps supply in runs.
  const blockRng = mulberry32(hashString(`${areaId}:block:${Math.floor(absHour / profile.blockHours)}`));
  const u = blockRng();
  // A small per-hour wobble so blocks are not perfectly square.
  const wobble = (mulberry32(hashString(`${areaId}:wobble:${absHour}`))() - 0.5) * 0.12;
  return u + wobble < profile.onChance(hour, dayNumber);
}

/**
 * Generate SAMPLE reports for every area over the last 30 days up to `now`.
 * Returns rows shaped like real reports: { id, area_id, status, created_at, device_id, is_sample }.
 */
export function generateSampleReports(now, days = SEED_DAYS) {
  const reports = [];
  const endSlot = startOfLagosHour(now);
  // The window is the last `days` Lagos calendar days: today plus the days before it.
  const firstSlot = startOfLagosDay(now) - (days - 1) * DAY_MS;
  // Read each slot's Lagos hour/day once (via Intl) and share it across all areas.
  const slots = [];
  for (let slot = firstSlot; slot <= endSlot; slot += HOUR_MS) {
    slots.push({ slot, hour: lagosHour(slot), dayNumber: lagosDayNumber(slot) });
  }
  for (const area of AREAS) {
    const profile = PROFILES[area.id];
    for (const { slot, hour, dayNumber } of slots) {
      const absHour = Math.floor(slot / HOUR_MS);
      const rng = mulberry32(hashString(`${area.id}:reports:${absHour}`));
      // Fewer people report late at night.
      const rate = inRange(hour, 7, 22) ? profile.rate : profile.rate * 0.35;
      let count = rng() < rate ? (rng() < 0.25 ? 2 : 1) : 0;
      const fixed = profile.fixedReports;
      if (fixed) {
        count = (dayNumber % fixed.everyNthDay === 0 && fixed.hours.indexOf(hour) !== -1) ? 1 : 0;
      }
      const on = sampleStateAt(area.id, slot, hour, dayNumber);
      for (let i = 0; i < count; i += 1) {
        const createdAt = slot + Math.floor(rng() * HOUR_MS);
        // ~7% of reports disagree with the real state (late or mistaken reporters).
        const status = rng() < 0.93 ? (on ? 'on' : 'off') : (on ? 'off' : 'on');
        const reporter = Math.floor(rng() * 40);
        if (createdAt > now) continue;
        reports.push({
          id: `sample-${area.id}-${absHour}-${i}`,
          area_id: area.id,
          status,
          created_at: createdAt,
          device_id: `sample-device-${area.id}-${reporter}`,
          is_sample: true,
        });
      }
    }
  }
  return reports.sort((a, b) => a.created_at - b.created_at);
}
