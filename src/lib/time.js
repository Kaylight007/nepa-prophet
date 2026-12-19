// time.js — every clock, pattern, "today/tomorrow" and "minutes ago" in NEPA Prophet
// is computed in Africa/Lagos (WAT, UTC+1) through Intl, never the device timezone.
// Timestamps are stored as UTC epoch milliseconds.

export const TZ = 'Africa/Lagos';
export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;
export const MINUTE_MS = 60 * 1000;

// One shared formatter. en-GB + hourCycle h23 gives 00–23 hours (never "24").
const partsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  weekday: 'long',
});

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

/** Wall-clock parts of a UTC timestamp as seen in Lagos. */
export function lagosParts(ts) {
  const out = {};
  for (const p of partsFormatter.formatToParts(new Date(ts))) {
    if (p.type !== 'literal') out[p.type] = p.value;
  }
  return {
    year: Number(out.year),
    month: Number(out.month),
    day: Number(out.day),
    hour: Number(out.hour) % 24,
    minute: Number(out.minute),
    second: Number(out.second),
    weekday: out.weekday,
  };
}

/** Lagos hour of day, 0–23. */
export function lagosHour(ts) {
  return lagosParts(ts).hour;
}

/** Lagos calendar date as "YYYY-MM-DD". */
export function lagosDayKey(ts) {
  const p = lagosParts(ts);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

/** Whole days since 1970-01-01 counted on the Lagos calendar. */
export function lagosDayNumber(ts) {
  const p = lagosParts(ts);
  return Math.round(Date.UTC(p.year, p.month - 1, p.day) / DAY_MS);
}

/** UTC timestamp of the start of the Lagos hour containing ts. */
export function startOfLagosHour(ts) {
  const p = lagosParts(ts);
  return ts - (p.minute * MINUTE_MS) - (p.second * 1000) - (((ts % 1000) + 1000) % 1000);
}

/** UTC timestamp of Lagos midnight for the day containing ts. */
export function startOfLagosDay(ts) {
  const p = lagosParts(ts);
  return startOfLagosHour(ts) - p.hour * HOUR_MS;
}

/** "00:30:05" — 24-hour clock in Lagos. */
export function formatClock(ts) {
  const p = lagosParts(ts);
  return [p.hour, p.minute, p.second].map((n) => String(n).padStart(2, '0')).join(':');
}

/** "Saturday, 19 December 2026" in Lagos. */
export function formatLongDate(ts) {
  const p = lagosParts(ts);
  return `${p.weekday}, ${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
}

/** "Sat 19 Dec" in Lagos. */
export function formatShortDate(ts) {
  const p = lagosParts(ts);
  return `${p.weekday.slice(0, 3)} ${p.day} ${MONTHS[p.month - 1].slice(0, 3)}`;
}

/** Hour of day (0–24) as "6:00 pm"; 0 and 24 are "12:00 am". */
export function formatHour(h) {
  const hh = ((h % 24) + 24) % 24;
  const suffix = hh < 12 ? 'am' : 'pm';
  const twelve = hh % 12 === 0 ? 12 : hh % 12;
  return `${twelve}:00 ${suffix}`;
}

/** Range of hours as "6:00–10:00 pm" (same half of day) or "10:00 am–2:00 pm". */
export function formatHourRange(startH, endH) {
  const a = formatHour(startH);
  const b = formatHour(endH);
  const aSuffix = a.slice(-2);
  const bSuffix = b.slice(-2);
  // Compact only when both ends share am/pm and the range does not wrap past noon/midnight.
  if (aSuffix === bSuffix && endH > startH && endH - startH < 12) {
    return `${a.slice(0, -3)}–${b}`;
  }
  return `${a}–${b}`;
}

/** Lagos wall time of ts as "6:05 pm". */
export function formatTime(ts) {
  const p = lagosParts(ts);
  const suffix = p.hour < 12 ? 'am' : 'pm';
  const twelve = p.hour % 12 === 0 ? 12 : p.hour % 12;
  return `${twelve}:${String(p.minute).padStart(2, '0')} ${suffix}`;
}

/** "today", "tomorrow", "yesterday" or the weekday, judged on the Lagos calendar. */
export function relativeDayLabel(ts, now) {
  const diff = lagosDayNumber(ts) - lagosDayNumber(now);
  if (diff === 0) return 'today';
  if (diff === 1) return 'tomorrow';
  if (diff === -1) return 'yesterday';
  return lagosParts(ts).weekday;
}

/** "just now", "5 minutes ago", "2 hours ago", "3 days ago". */
export function timeAgo(ts, now) {
  const mins = Math.max(0, Math.floor((now - ts) / MINUTE_MS));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}
