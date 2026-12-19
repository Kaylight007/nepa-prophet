// Run with: npm test (Vitest)
// The device timezone is deliberately set far from Lagos to prove it is never used.
process.env.TZ = 'America/Los_Angeles';

import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  lagosParts, lagosHour, lagosDayKey, startOfLagosDay, startOfLagosHour, formatClock,
  formatHour, formatHourRange, formatTime, relativeDayLabel, timeAgo, formatLongDate, HOUR_MS,
} from '../src/lib/time.js';

test('23:30 UTC is 00:30 Lagos on the next day', () => {
  const ts = Date.UTC(2026, 11, 19, 23, 30, 0);
  const p = lagosParts(ts);
  assert.equal(p.hour, 0);
  assert.equal(p.minute, 30);
  assert.equal(lagosDayKey(ts), '2026-12-20');
  assert.equal(formatClock(ts), '00:30:00');
  assert.equal(formatTime(ts), '12:30 am');
  assert.equal(formatLongDate(ts), 'Sunday, 20 December 2026');
});

test('device timezone is ignored (Lagos is UTC+1, no DST in June or December)', () => {
  assert.equal(lagosHour(Date.UTC(2026, 5, 15, 12, 0)), 13);
  assert.equal(lagosHour(Date.UTC(2026, 11, 15, 12, 0)), 13);
  assert.equal(new Date(Date.UTC(2026, 5, 15, 12, 0)).getHours(), 5); // proves TZ override is active
});

test('start of Lagos day and hour', () => {
  const ts = Date.UTC(2026, 11, 19, 23, 30, 15, 250); // 00:30:15.250 Lagos on 20 Dec
  assert.equal(startOfLagosDay(ts), Date.UTC(2026, 11, 19, 23, 0)); // Lagos midnight = 23:00 UTC
  assert.equal(startOfLagosHour(ts), Date.UTC(2026, 11, 19, 23, 0));
  assert.equal(startOfLagosHour(Date.UTC(2026, 11, 20, 9, 59, 59)), Date.UTC(2026, 11, 20, 9, 0));
});

test('today / tomorrow / yesterday follow the Lagos calendar', () => {
  const now = Date.UTC(2026, 11, 19, 22, 30); // 23:30 Lagos, 19 Dec
  assert.equal(relativeDayLabel(now + 20 * 60 * 1000, now), 'today');
  assert.equal(relativeDayLabel(now + 45 * 60 * 1000, now), 'tomorrow'); // 00:15 Lagos 20 Dec
  assert.equal(relativeDayLabel(now - 24 * HOUR_MS, now), 'yesterday');
});

test('time ago', () => {
  const now = Date.UTC(2026, 11, 19, 12, 0);
  assert.equal(timeAgo(now - 20 * 1000, now), 'just now');
  assert.equal(timeAgo(now - 60 * 1000, now), '1 minute ago');
  assert.equal(timeAgo(now - 12 * 60 * 1000, now), '12 minutes ago');
  assert.equal(timeAgo(now - 3 * HOUR_MS, now), '3 hours ago');
  assert.equal(timeAgo(now - 49 * HOUR_MS, now), '2 days ago');
});

test('hour formatting', () => {
  assert.equal(formatHour(0), '12:00 am');
  assert.equal(formatHour(12), '12:00 pm');
  assert.equal(formatHour(18), '6:00 pm');
  assert.equal(formatHour(24), '12:00 am');
  assert.equal(formatHourRange(18, 22), '6:00–10:00 pm');
  assert.equal(formatHourRange(10, 14), '10:00 am–2:00 pm');
  assert.equal(formatHourRange(22, 26), '10:00 pm–2:00 am');
});
