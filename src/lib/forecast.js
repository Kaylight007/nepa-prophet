// forecast.js — the NEPA Prophet forecast logic, implemented exactly as specified.
// Pure functions only: pass in reports and `now` (UTC ms); everything time-of-day is
// read in Africa/Lagos through time.js, never the device timezone.
//
// RULE SUMMARY (from the master prompt, Part C and "Forecast logic at a glance"):
//  - Current status: majority of reports in the last 60 minutes; otherwise the latest
//    report if it is within 3 hours; otherwise "No recent report".
//  - Reliability: estimated share of hours with light over the last 7 days.
//    >=70% Good · 45–69% Fair · <45% Poor.
//  - Pattern: for each Lagos hour 0–23, share of the last 7 days light was on.
//  - Forecast always uses the last 7 days.
//  - Forecast confidence: Low = <10 reports or <3 days ("Early estimate");
//    Medium = 10–49 reports over >=3 days; High = 50+ reports over >=5 days.
//  - Compare confidence: Low = <20 reports or <7 days; High = 100+ reports over 21+ days;
//    Medium in between.
//  - Minimum-reports guard: a confident window is shown only at Medium or High.
//  - Window: next block of hours with on-share >= 60% → "Light likely H:00–H:00";
//    already inside a block → "Light likely until H:00"; no block → "No strong pattern yet."
//  - Tips: on now → "Light is on — charge now"; window soon → "Charge devices when light
//    comes"; poor reliability → "Consider a power bank or generator plan tonight."
//  - Spam guard: one report per device per area every 10 minutes.

import {
  HOUR_MS, DAY_MS, MINUTE_MS, lagosHour, lagosDayKey, startOfLagosHour, startOfLagosDay,
  formatHour, formatHourRange, relativeDayLabel,
} from './time.js';

export const STATUS_WINDOW_MS = 60 * MINUTE_MS; // majority vote window
export const STATUS_MAX_AGE_MS = 3 * HOUR_MS; // older than this = "No recent report"
export const FORECAST_DAYS = 7;
export const COMPARE_MAX_DAYS = 30;
export const WINDOW_THRESHOLD = 0.6; // on-share needed for an hour to count as "light likely"
export const SPAM_WINDOW_MS = 10 * MINUTE_MS;
export const WINDOW_SOON_HOURS = 3; // a window starting within this many hours is "soon"

export const COPY = {
  noReports: 'No reports yet. Be the first to report.',
  earlyEstimate: 'Early estimate — not enough reports yet',
  noPattern: 'No strong pattern yet.',
  tipOn: 'Light is on — charge now',
  tipSoon: 'Charge devices when light comes',
  tipPoor: 'Consider a power bank or generator plan tonight.',
  noRecent: 'No recent report',
};

/** Majority status of a set of reports; a tie goes to the most recent report. */
function majority(reports) {
  let on = 0;
  let off = 0;
  let latest = null;
  for (const r of reports) {
    if (r.status === 'on') on += 1; else off += 1;
    if (!latest || r.created_at >= latest.created_at) latest = r;
  }
  if (on > off) return 'on';
  if (off > on) return 'off';
  return latest ? latest.status : null;
}

/**
 * Current status for one area.
 * 1) Reports in the last 60 minutes → majority wins (conflicts resolved by majority).
 * 2) Else the latest report, if it is no older than 3 hours.
 * 3) Else "none" → shown as "No recent report".
 */
export function currentStatus(reports, now) {
  const past = reports.filter((r) => r.created_at <= now);
  const latest = past.reduce((acc, r) => (!acc || r.created_at > acc.created_at ? r : acc), null);
  const lastHour = past.filter((r) => now - r.created_at <= STATUS_WINDOW_MS);
  if (lastHour.length > 0) {
    return { status: majority(lastHour), basis: 'majority', votes: lastHour.length, latest };
  }
  if (latest && now - latest.created_at <= STATUS_MAX_AGE_MS) {
    return { status: latest.status, basis: 'latest', votes: 1, latest };
  }
  return { status: 'none', basis: 'none', votes: 0, latest };
}

/**
 * Start of a "last N days" window: Lagos midnight N-1 days before today, so the window is
 * today plus the previous N-1 Lagos calendar days and "over D days" never exceeds N.
 */
export function windowStart(now, days) {
  return startOfLagosDay(now) - (days - 1) * DAY_MS;
}

/**
 * Rebuild an hour-by-hour on/off history for the last `days` days (Lagos hours).
 * An hour with reports takes their majority. An hour with no reports carries forward the
 * last known state while the last report is no older than 3 hours; after that it is unknown
 * (null) and is left out of every share, so silence is never counted as light or darkness.
 */
export function hourlySlots(reports, now, days = FORECAST_DAYS) {
  const sorted = reports.filter((r) => r.created_at <= now).sort((a, b) => a.created_at - b.created_at);
  const lastSlot = startOfLagosHour(now);
  const firstSlot = windowStart(now, days);
  const slots = [];
  let i = 0;
  let lastKnown = null; // { status, at }
  // Reports just before the window can carry into its first hours.
  while (i < sorted.length && sorted[i].created_at < firstSlot) {
    lastKnown = { status: sorted[i].status, at: sorted[i].created_at };
    i += 1;
  }
  for (let start = firstSlot; start <= lastSlot; start += HOUR_MS) {
    const inSlot = [];
    while (i < sorted.length && sorted[i].created_at < start + HOUR_MS) {
      inSlot.push(sorted[i]);
      i += 1;
    }
    let status = null;
    if (inSlot.length > 0) {
      status = majority(inSlot);
      const last = inSlot[inSlot.length - 1];
      lastKnown = { status: last.status, at: last.created_at };
    } else if (lastKnown && start - lastKnown.at <= STATUS_MAX_AGE_MS) {
      status = lastKnown.status;
    }
    slots.push({ start, hour: lagosHour(start), day: lagosDayKey(start), status });
  }
  return slots;
}

/** Poor / Fair / Good from a reliability percentage (null when nothing is known). */
export function reliabilityLabel(pct) {
  if (pct === null || pct === undefined) return null;
  if (pct >= 70) return 'Good';
  if (pct >= 45) return 'Fair';
  return 'Poor';
}

/** Reliability = share of known hours with light, as a whole percentage. */
export function reliabilityFromSlots(slots) {
  const known = slots.filter((s) => s.status !== null);
  const onHours = known.filter((s) => s.status === 'on').length;
  const pct = known.length ? Math.round((onHours / known.length) * 100) : null;
  return { pct, label: reliabilityLabel(pct), onHours, knownHours: known.length };
}

/** Pattern: for each Lagos hour 0–23, share of days (with a known state) light was on. */
export function hourPattern(slots) {
  const pattern = Array.from({ length: 24 }, (_, hour) => ({ hour, on: 0, known: 0, share: null }));
  for (const s of slots) {
    if (s.status === null) continue;
    pattern[s.hour].known += 1;
    if (s.status === 'on') pattern[s.hour].on += 1;
  }
  for (const p of pattern) p.share = p.known ? p.on / p.known : null;
  return pattern;
}

/** N reports and D distinct Lagos days with reports, within the last `days` days. */
export function dataBasis(reports, now, days) {
  const since = windowStart(now, days);
  const inWindow = reports.filter((r) => r.created_at >= since && r.created_at <= now);
  const dayKeys = new Set(inWindow.map((r) => lagosDayKey(r.created_at)));
  return {
    n: inWindow.length,
    d: dayKeys.size,
    sample: inWindow.some((r) => r.is_sample),
    own: inWindow.some((r) => !r.is_sample),
  };
}

/** Forecast confidence (7-day window). */
export function forecastConfidence(n, d) {
  if (n < 10 || d < 3) return 'Low';
  if (n >= 50 && d >= 5) return 'High';
  return 'Medium';
}

/** Compare confidence (up to 30 days) — stricter thresholds than the forecast. */
export function compareConfidence(n, d) {
  if (n < 20 || d < 7) return 'Low';
  if (n >= 100 && d >= 21) return 'High';
  return 'Medium';
}

/** "Based on N reports over D days." */
export function basedOnText(n, d) {
  return `Based on ${n} report${n === 1 ? '' : 's'} over ${d} day${d === 1 ? '' : 's'}.`;
}

/**
 * Find the forecast window from a 24-hour pattern, starting at the current Lagos hour.
 * Returns hour offsets from the start of the current hour so callers can turn them into
 * Lagos times and today/tomorrow labels.
 *  - { type: 'inside', endOffset }               current hour is already in a likely block
 *  - { type: 'upcoming', startOffset, endOffset } next likely block
 *  - { type: 'none' }                             no hour reaches the threshold
 */
export function findWindow(pattern, nowHour, threshold = WINDOW_THRESHOLD) {
  const likely = (offset) => {
    const p = pattern[(nowHour + offset) % 24];
    return p && p.share !== null && p.share >= threshold;
  };
  if (likely(0)) {
    let k = 1;
    while (k < 24 && likely(k)) k += 1;
    return { type: 'inside', endOffset: k };
  }
  for (let k = 1; k < 24; k += 1) {
    if (likely(k)) {
      let j = k + 1;
      while (j < k + 24 && likely(j)) j += 1;
      return { type: 'upcoming', startOffset: k, endOffset: j };
    }
  }
  return { type: 'none' };
}

/** Plain-language window text, with today/tomorrow judged in Lagos. */
export function windowText(win, now) {
  const hourStart = startOfLagosHour(now);
  const nowHour = lagosHour(now);
  if (win.type === 'inside') {
    const endTs = hourStart + win.endOffset * HOUR_MS;
    const day = relativeDayLabel(endTs, now);
    return `Light likely until ${formatHour(nowHour + win.endOffset)}${day === 'today' ? '' : ` ${day}`}`;
  }
  if (win.type === 'upcoming') {
    const startTs = hourStart + win.startOffset * HOUR_MS;
    const endTs = hourStart + win.endOffset * HOUR_MS;
    const startDay = relativeDayLabel(startTs, now);
    // Window ends at midnight or later on another Lagos day: name both days.
    const endDay = relativeDayLabel(endTs - 1, now);
    if (endDay !== startDay) {
      return `Light likely ${formatHour(nowHour + win.startOffset)} ${startDay}–${formatHour(nowHour + win.endOffset)} ${relativeDayLabel(endTs, now)}`;
    }
    return `Light likely ${formatHourRange(nowHour + win.startOffset, nowHour + win.endOffset)} ${startDay}`;
  }
  return COPY.noPattern;
}

/** Pick the practical tip. Order: on now, then poor reliability (Medium+ only), then window soon. */
export function pickTip({ status, reliabilityLabel: label, window: win, confident }) {
  if (status === 'on') return COPY.tipOn;
  // Only call reliability "poor" when there are enough reports to say so honestly.
  if (label === 'Poor' && confident) return COPY.tipPoor;
  if (confident && win && win.type === 'upcoming' && win.startOffset <= WINDOW_SOON_HOURS) return COPY.tipSoon;
  // Fallback when no window is soon (or confidence is low): the spec has only three tips,
  // so we keep the gentle "charge when light comes" advice rather than invent a new one.
  return COPY.tipSoon;
}

/**
 * Full forecast for one area from its reports (sample + device reports together).
 * Always uses the last 7 days.
 */
export function buildForecast(reports, now) {
  const status = currentStatus(reports, now);
  const slots = hourlySlots(reports, now, FORECAST_DAYS);
  const reliability = reliabilityFromSlots(slots);
  const pattern = hourPattern(slots);
  const basis = dataBasis(reports, now, FORECAST_DAYS);
  const confidence = forecastConfidence(basis.n, basis.d);
  // Minimum-reports guard: only Medium or High may show a confident window.
  const confident = basis.n > 0 && confidence !== 'Low';
  const win = confident ? findWindow(pattern, lagosHour(now)) : null;

  let headline;
  if (basis.n === 0) headline = COPY.noReports;
  else if (!confident) headline = COPY.earlyEstimate;
  else headline = windowText(win, now);

  const tip = basis.n === 0
    ? null
    : pickTip({ status: status.status, reliabilityLabel: reliability.label, window: win, confident });

  return {
    status,
    slots,
    reliability,
    pattern,
    basis,
    confidence,
    confident,
    window: win,
    headline,
    tip,
    basedOn: basedOnText(basis.n, basis.d),
  };
}

/** Best (or worst) 3-hour stretch of the day from a pattern. */
export function bestStretch(pattern, { worst = false, length = 3 } = {}) {
  let pick = null;
  for (let s = 0; s < 24; s += 1) {
    const shares = [];
    for (let k = 0; k < length; k += 1) {
      const p = pattern[(s + k) % 24];
      if (p.share !== null) shares.push(p.share);
    }
    if (shares.length === 0) continue;
    const avg = shares.reduce((a, b) => a + b, 0) / shares.length;
    if (!pick || (worst ? avg < pick.share : avg > pick.share)) pick = { start: s, end: s + length, share: avg };
  }
  return pick;
}

/**
 * Compare statistics for one area over the longest available window, up to 30 days.
 * The window starts at the area's first report if that is less than 30 days ago.
 */
export function compareStats(reports, now) {
  const since = windowStart(now, COMPARE_MAX_DAYS);
  const past = reports.filter((r) => r.created_at <= now && r.created_at >= since);
  const first = past.reduce((m, r) => Math.min(m, r.created_at), Infinity);
  // Longest available window: from the Lagos day of the first report, capped at 30 days.
  const spanDays = past.length
    ? Math.min(COMPARE_MAX_DAYS, Math.round((startOfLagosDay(now) - startOfLagosDay(first)) / DAY_MS) + 1)
    : 0;
  const slots = spanDays ? hourlySlots(past, now, spanDays) : [];
  const reliability = reliabilityFromSlots(slots);
  const pattern = hourPattern(slots);
  const basis = dataBasis(past, now, COMPARE_MAX_DAYS);
  return {
    spanDays,
    reliability,
    pattern,
    basis,
    confidence: compareConfidence(basis.n, basis.d),
    basedOn: basedOnText(basis.n, basis.d),
    // Estimated hours of light per day = reliability share × 24 hours.
    avgHours: reliability.pct === null ? null : Math.round((reliability.pct / 100) * 24 * 10) / 10,
    best: bestStretch(pattern),
    worst: bestStretch(pattern, { worst: true }),
  };
}

export const PERIODS = [
  { name: 'morning', hours: [5, 6, 7, 8, 9, 10, 11] },
  { name: 'afternoon', hours: [12, 13, 14, 15, 16] },
  { name: 'evening', hours: [17, 18, 19, 20, 21] },
  { name: 'night', hours: [22, 23, 0, 1, 2, 3, 4] },
];

function periodShare(pattern, hours) {
  const shares = hours.map((h) => pattern[h].share).filter((s) => s !== null);
  return shares.length ? shares.reduce((a, b) => a + b, 0) / shares.length : null;
}

/**
 * Plain-language verdict for two areas, e.g.
 * "Tanke has light more often in the evening; GRA is steadier overall."
 */
export function compareVerdict(nameA, statsA, nameB, statsB) {
  const a = statsA.reliability.pct;
  const b = statsB.reliability.pct;
  if (a === null || b === null) return 'Not enough reports yet to compare these two areas.';
  let steady = { name: nameA, stats: statsA };
  let other = { name: nameB, stats: statsB };
  if (b > a) [steady, other] = [other, steady];
  // Where does the less steady area beat the steadier one the most?
  let bestGap = 0;
  let bestPeriod = null;
  for (const period of PERIODS) {
    const s = periodShare(steady.stats.pattern, period.hours);
    const o = periodShare(other.stats.pattern, period.hours);
    if (s === null || o === null) continue;
    if (o - s > bestGap) { bestGap = o - s; bestPeriod = period.name; }
  }
  const close = Math.abs(a - b) < 3;
  if (bestPeriod && bestGap >= 0.05) {
    return close
      ? `${other.name} has light more often in the ${bestPeriod}; overall the two are about as steady as each other.`
      : `${other.name} has light more often in the ${bestPeriod}; ${steady.name} is steadier overall.`;
  }
  if (close) return `${nameA} and ${nameB} look about the same — check with residents on the street.`;
  return `${steady.name} has light more often through the day and is steadier overall.`;
}

/**
 * Spam guard: a device may report each area once every 10 minutes.
 * Returns { ok: true } or { ok: false, waitMs, last }.
 */
export function checkSpamGuard(reports, deviceId, areaId, now) {
  const last = reports
    .filter((r) => r.device_id === deviceId && r.area_id === areaId && r.created_at <= now)
    .reduce((acc, r) => (!acc || r.created_at > acc.created_at ? r : acc), null);
  if (last && now - last.created_at < SPAM_WINDOW_MS) {
    return { ok: false, waitMs: SPAM_WINDOW_MS - (now - last.created_at), last };
  }
  return { ok: true };
}
