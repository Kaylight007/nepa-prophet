// Run with: npm test (Vitest)
process.env.TZ = 'Asia/Tokyo'; // any non-Lagos device timezone must not change results

import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  currentStatus, hourlySlots, reliabilityLabel, reliabilityFromSlots, hourPattern,
  forecastConfidence, compareConfidence, buildForecast, findWindow, windowText, pickTip,
  checkSpamGuard, compareStats, compareVerdict, basedOnText, COPY,
} from '../src/lib/forecast.js';
import { generateSampleReports, SEED_DAYS } from '../src/lib/seed.js';
import { AREAS } from '../src/lib/areas.js';
import { HOUR_MS, DAY_MS, MINUTE_MS, lagosDayKey } from '../src/lib/time.js';

let seq = 0;
const rep = (status, created_at, extra = {}) => ({
  id: `t${seq += 1}`, area_id: 'tanke', status, created_at, device_id: 'dev-a', is_sample: false, ...extra,
});

// 12:30 Lagos (11:30 UTC) on Saturday 19 Dec 2026.
const NOW = Date.UTC(2026, 11, 19, 11, 30);
// UTC timestamp for Lagos wall time `hour:minute`, `daysAgo` days before 19 Dec.
const lagosAt = (daysAgo, hour, minute = 10) => Date.UTC(2026, 11, 19 - daysAgo, hour - 1, minute);

/** One report every hour for `days` days (today included up to NOW); on inside [onFrom, onTo). */
function scheduledReports(days, onFrom, onTo) {
  const out = [];
  for (let d = days - 1; d >= 0; d -= 1) {
    for (let h = 0; h < 24; h += 1) {
      const ts = lagosAt(d, h);
      if (ts > NOW) continue;
      out.push(rep(h >= onFrom && h < onTo ? 'on' : 'off', ts));
    }
  }
  return out;
}

test('status: majority of reports in the last 60 minutes wins', () => {
  const r = [rep('on', NOW - 10 * MINUTE_MS), rep('on', NOW - 20 * MINUTE_MS), rep('off', NOW - 5 * MINUTE_MS)];
  const s = currentStatus(r, NOW);
  assert.equal(s.status, 'on');
  assert.equal(s.basis, 'majority');
  assert.equal(s.votes, 3);
});

test('status: a tie in the last hour goes to the most recent report', () => {
  const r = [rep('on', NOW - 30 * MINUTE_MS), rep('off', NOW - 2 * MINUTE_MS)];
  assert.equal(currentStatus(r, NOW).status, 'off');
});

test('status: no report in the last hour → latest report within 3 hours', () => {
  const r = [rep('off', NOW - 150 * MINUTE_MS), rep('on', NOW - 100 * MINUTE_MS)];
  const s = currentStatus(r, NOW);
  assert.equal(s.status, 'on');
  assert.equal(s.basis, 'latest');
});

test('status: nothing within 3 hours → No recent report', () => {
  assert.equal(currentStatus([rep('on', NOW - 3 * HOUR_MS - MINUTE_MS)], NOW).status, 'none');
  assert.equal(currentStatus([rep('on', NOW - 3 * HOUR_MS)], NOW).status, 'on'); // exactly 3h still counts
  assert.equal(currentStatus([], NOW).status, 'none');
});

test('reliability thresholds: >=70 Good, 45–69 Fair, <45 Poor', () => {
  assert.equal(reliabilityLabel(100), 'Good');
  assert.equal(reliabilityLabel(70), 'Good');
  assert.equal(reliabilityLabel(69), 'Fair');
  assert.equal(reliabilityLabel(45), 'Fair');
  assert.equal(reliabilityLabel(44), 'Poor');
  assert.equal(reliabilityLabel(0), 'Poor');
  assert.equal(reliabilityLabel(null), null);
});

test('reliability is the share of known hours with light', () => {
  const slots = [
    ...Array(7).fill({ status: 'on' }), ...Array(3).fill({ status: 'off' }), ...Array(5).fill({ status: null }),
  ];
  const r = reliabilityFromSlots(slots);
  assert.equal(r.pct, 70);
  assert.equal(r.label, 'Good');
  assert.equal(r.knownHours, 10);
});

test('hourly history carries a report forward for up to 3 hours, then is unknown', () => {
  const r = [rep('on', lagosAt(0, 7, 0))]; // 07:00 Lagos today
  const slots = hourlySlots(r, NOW, 1);
  const byHour = Object.fromEntries(slots.map((s) => [s.hour, s.status]));
  assert.equal(byHour[6], null);
  assert.equal(byHour[7], 'on');
  assert.equal(byHour[10], 'on'); // 3h after
  assert.equal(byHour[11], null); // 4h after
  assert.ok(slots.every((s) => lagosDayKey(s.start) === '2026-12-19'));
});

test('pattern: share of days light was on per Lagos hour', () => {
  const r = scheduledReports(7, 18, 22);
  const pattern = hourPattern(hourlySlots(r, NOW, 7));
  assert.equal(pattern.length, 24);
  assert.equal(pattern[19].share, 1);
  assert.equal(pattern[9].share, 0);
});

test('forecast confidence: Low <10 or <3 days, Medium 10–49 over >=3 days, High 50+ over >=5 days', () => {
  assert.equal(forecastConfidence(0, 0), 'Low');
  assert.equal(forecastConfidence(9, 7), 'Low');
  assert.equal(forecastConfidence(40, 2), 'Low');
  assert.equal(forecastConfidence(10, 3), 'Medium');
  assert.equal(forecastConfidence(49, 7), 'Medium');
  assert.equal(forecastConfidence(50, 4), 'Medium');
  assert.equal(forecastConfidence(50, 5), 'High');
});

test('compare confidence: Low <20 or <7 days, High 100+ over 21+ days, else Medium', () => {
  assert.equal(compareConfidence(19, 30), 'Low');
  assert.equal(compareConfidence(200, 6), 'Low');
  assert.equal(compareConfidence(20, 7), 'Medium');
  assert.equal(compareConfidence(99, 30), 'Medium');
  assert.equal(compareConfidence(100, 20), 'Medium');
  assert.equal(compareConfidence(100, 21), 'High');
});

test('based-on text', () => {
  assert.equal(basedOnText(1, 1), 'Based on 1 report over 1 day.');
  assert.equal(basedOnText(52, 7), 'Based on 52 reports over 7 days.');
});

test('Low confidence guard: early estimate and NO window', () => {
  const r = [rep('on', NOW - 2 * DAY_MS), rep('on', NOW - DAY_MS), rep('off', NOW - HOUR_MS)];
  const f = buildForecast(r, NOW);
  assert.equal(f.confidence, 'Low');
  assert.equal(f.confident, false);
  assert.equal(f.window, null);
  assert.equal(f.headline, 'Early estimate — not enough reports yet');
  assert.doesNotMatch(f.headline, /Light likely/);
  assert.equal(f.basedOn, 'Based on 3 reports over 3 days.');
});

test('no reports at all', () => {
  const f = buildForecast([], NOW);
  assert.equal(f.headline, 'No reports yet. Be the first to report.');
  assert.equal(f.basedOn, 'Based on 0 reports over 0 days.');
  assert.equal(f.tip, null);
});

test('window: next block with on-share >= 60% → "Light likely H:00–H:00"', () => {
  const f = buildForecast(scheduledReports(7, 18, 22), NOW); // NOW is 12:30 Lagos
  assert.equal(f.confidence, 'High');
  assert.equal(f.headline, 'Light likely 6:00–10:00 pm today');
  assert.equal(f.window.type, 'upcoming');
});

test('window: inside a block → "Light likely until H:00"', () => {
  const f = buildForecast(scheduledReports(7, 10, 15), NOW);
  assert.equal(f.headline, 'Light likely until 3:00 pm');
  assert.equal(f.status.status, 'on');
  assert.equal(f.tip, COPY.tipOn);
});

test('window: no block → "No strong pattern yet."', () => {
  const f = buildForecast(scheduledReports(7, 0, 0), NOW);
  assert.equal(f.headline, 'No strong pattern yet.');
});

test('window: block tomorrow is labelled tomorrow; block over midnight names both days', () => {
  const pattern = Array.from({ length: 24 }, (_, hour) => ({ hour, share: hour >= 5 && hour < 8 ? 0.8 : 0.1 }));
  const late = Date.UTC(2026, 11, 19, 20, 0); // 21:00 Lagos
  assert.equal(windowText(findWindow(pattern, 21), late), 'Light likely 5:00–8:00 am tomorrow');
  const night = Array.from({ length: 24 }, (_, hour) => ({ hour, share: hour >= 22 || hour < 2 ? 0.9 : 0 }));
  assert.equal(windowText(findWindow(night, 12), NOW), 'Light likely 10:00 pm today–2:00 am tomorrow');
  const exact = Array.from({ length: 24 }, (_, hour) => ({ hour, share: hour === 14 ? 0.6 : 0.59 }));
  assert.equal(findWindow(exact, 12).type, 'upcoming'); // 60% counts
  assert.equal(findWindow(exact, 12).startOffset, 2);
});

test('tips: on now, poor reliability, window soon', () => {
  assert.equal(pickTip({ status: 'on', reliabilityLabel: 'Poor', window: null, confident: true }), 'Light is on — charge now');
  assert.equal(pickTip({ status: 'off', reliabilityLabel: 'Poor', window: null, confident: true }), 'Consider a power bank or generator plan tonight.');
  assert.equal(pickTip({ status: 'off', reliabilityLabel: 'Fair', window: { type: 'upcoming', startOffset: 2 }, confident: true }), 'Charge devices when light comes');
  // A poor estimate from very few reports is not called poor.
  assert.equal(pickTip({ status: 'none', reliabilityLabel: 'Poor', window: null, confident: false }), 'Charge devices when light comes');
});

test('poor area forecast suggests a power bank plan', () => {
  const f = buildForecast(scheduledReports(7, 19, 21), Date.UTC(2026, 11, 19, 11, 30));
  assert.equal(f.reliability.label, 'Poor');
  assert.equal(f.tip, COPY.tipPoor);
});

test('spam guard: one report per device per area every 10 minutes', () => {
  const mine = [rep('on', NOW - 4 * MINUTE_MS, { area_id: 'basin', device_id: 'dev-x' })];
  const blocked = checkSpamGuard(mine, 'dev-x', 'basin', NOW);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.waitMs, 6 * MINUTE_MS);
  assert.equal(checkSpamGuard(mine, 'dev-x', 'gra', NOW).ok, true); // other area
  assert.equal(checkSpamGuard(mine, 'dev-y', 'basin', NOW).ok, true); // other device
  assert.equal(checkSpamGuard(mine, 'dev-x', 'basin', NOW + 6 * MINUTE_MS).ok, true); // 10 min later
  assert.equal(checkSpamGuard(mine, 'dev-x', 'basin', NOW + 6 * MINUTE_MS - 1).ok, false);
});

test('compare: verdict names the evening area and the steadier area', () => {
  const evening = scheduledReports(7, 17, 24);
  const steady = scheduledReports(7, 0, 24).map((r) => {
    const h = new Date(r.created_at + HOUR_MS).getUTCHours(); // Lagos hour (UTC+1)
    return { ...r, area_id: 'gra', status: h >= 17 ? 'off' : 'on' };
  });
  const a = compareStats(evening, NOW);
  const b = compareStats(steady, NOW);
  assert.equal(compareVerdict('Tanke', a, 'GRA', b), 'Tanke has light more often in the evening; GRA is steadier overall.');
  assert.equal(a.spanDays, 7);
  assert.equal(a.confidence, 'Medium'); // 7 days only → not High
});

test('seed: deterministic, labelled, 30 days, distinct patterns', () => {
  const now = Date.UTC(2026, 11, 19, 15, 12);
  const a = generateSampleReports(now);
  const b = generateSampleReports(now);
  assert.deepEqual(a, b);
  assert.ok(a.every((r) => r.is_sample === true && r.created_at <= now));
  const days = new Set(a.map((r) => lagosDayKey(r.created_at)));
  assert.ok(days.size <= SEED_DAYS && days.size >= SEED_DAYS - 1);
  for (const area of AREAS) assert.ok(a.some((r) => r.area_id === area.id), `${area.id} has sample data`);
  const rel = (id) => compareStats(a.filter((r) => r.area_id === id), now);
  assert.equal(rel('gra').reliability.label, 'Good');
  assert.equal(rel('ipata').reliability.label, 'Poor');
  const tanke = rel('tanke').pattern;
  assert.ok(tanke[20].share > 0.7 && tanke[10].share < 0.3, 'Tanke is mostly evenings');
  assert.equal(rel('adewole').confidence, 'Low');
});

test('seed: Adewole always shows the Low-confidence guard, with no window, at any hour', () => {
  const start = Date.UTC(2026, 11, 1, 0, 7);
  for (let k = 0; k < 24 * 12; k += 5) {
    const now = start + k * HOUR_MS;
    const reports = generateSampleReports(now).filter((r) => r.area_id === 'adewole');
    const f = buildForecast(reports, now);
    assert.equal(f.confidence, 'Low', `at +${k}h`);
    assert.ok(f.basis.n >= 1 && f.basis.d < 3, `at +${k}h: ${f.basedOn}`);
    assert.equal(f.window, null);
    assert.equal(f.headline, 'Early estimate — not enough reports yet');
    assert.equal(compareStats(reports, now).confidence, 'Low');
  }
});

test('seed: the other nine areas reach at least Medium confidence', () => {
  const now = Date.UTC(2026, 11, 19, 15, 12);
  const all = generateSampleReports(now);
  for (const area of AREAS.filter((a) => a.id !== 'adewole')) {
    const f = buildForecast(all.filter((r) => r.area_id === area.id), now);
    assert.notEqual(f.confidence, 'Low', area.id);
  }
});

test('tip: window soon only when the next likely block starts within 3 hours', () => {
  const pattern = Array.from({ length: 24 }, (_, hour) => ({ hour, share: hour >= 15 && hour < 18 ? 0.9 : 0.1 }));
  const soon = findWindow(pattern, 12);
  assert.equal(soon.startOffset, 3);
  assert.equal(pickTip({ status: 'off', reliabilityLabel: 'Fair', window: soon, confident: true }), COPY.tipSoon);
});
