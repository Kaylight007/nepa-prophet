// Heat strip (pattern by hour of day, 0–23) and the 24-hour history bar.
import { formatHour, formatShortDate } from '../lib/time.js';

// Sequential single-hue scale: lighter = light rarely on at that hour.
const SCALE = ['#EEF5F3', '#C9E5DF', '#8FCABF', '#3F9F92', '#0F766E'];
const NO_DATA = '#F2F3F0';

export function shareColor(share) {
  if (share === null || share === undefined) return NO_DATA;
  const i = Math.min(SCALE.length - 1, Math.floor(share * SCALE.length));
  return SCALE[i];
}

function cellTitle(p) {
  if (p.share === null) return `${formatHour(p.hour)}: no reports`;
  return `${formatHour(p.hour)}: light on ${p.on} of ${p.known} days (${Math.round(p.share * 100)}%)`;
}

const TICKS = [0, 3, 6, 9, 12, 15, 18, 21];

/** Pattern heat strip: one cell per Lagos hour, 0–23. */
export function HeatStrip({ pattern, nowHour = null, compact = false, label = 'Share of days with light, by hour (WAT)' }) {
  const h = compact ? 'h-6' : 'h-10';
  return (
    <figure className="m-0" data-testid="heat-strip">
      <div className="flex" role="img" aria-label={label}>
        {pattern.map((p) => (
          <div key={p.hour} className="relative flex-1" style={{ marginLeft: p.hour === 0 ? 0 : 2 }}>
            <div
              className={`${h} rounded-[3px]`}
              style={{
                backgroundColor: shareColor(p.share),
                boxShadow: p.share === null ? 'inset 0 0 0 1px #E3E5E0' : 'none',
              }}
              title={cellTitle(p)}
            />
            {nowHour === p.hour ? (
              <div className="absolute left-0 right-0 -bottom-1.5 mx-auto h-1 w-1 rounded-full bg-ink" aria-hidden="true" />
            ) : null}
          </div>
        ))}
      </div>
      <div className="relative mt-2 h-4 text-[11px] text-muted tnum" aria-hidden="true">
        {TICKS.map((t) => (
          <span key={t} className="absolute top-0" style={{ left: `${(t / 24) * 100}%` }}>
            {String(t).padStart(2, '0')}
          </span>
        ))}
      </div>
    </figure>
  );
}

export function HeatLegend() {
  return (
    <div className="flex flex-wrap items-center text-[12px] text-muted">
      <span className="mr-4 inline-flex items-center whitespace-nowrap py-0.5">
        <span className="mr-2">Less often</span>
        {SCALE.map((c) => (
          <span key={c} className="mr-1 inline-block h-3 w-5 rounded-[2px]" style={{ backgroundColor: c }} aria-hidden="true" />
        ))}
        <span className="ml-1">More often</span>
      </span>
      <span className="inline-flex items-center whitespace-nowrap py-0.5">
        <span className="mr-1.5 inline-block h-3 w-5 rounded-[2px]" style={{ backgroundColor: NO_DATA, boxShadow: 'inset 0 0 0 1px #E3E5E0' }} aria-hidden="true" />
        <span>No reports</span>
      </span>
    </div>
  );
}

const SLOT_COLOR = { on: '#0F766E', off: '#B91C1C' };

/** Last 24 hours as a status-page bar: on, off, or unknown for each Lagos hour. */
export function HistoryBar({ slots }) {
  const last = slots.slice(-24);
  const on = last.filter((s) => s.status === 'on').length;
  const known = last.filter((s) => s.status !== null).length;
  return (
    <div>
      <div className="flex h-5" role="img" aria-label={`Last 24 hours: light on ${on} of ${known} hours with reports`}>
        {last.map((s, i) => (
          <div
            key={s.start}
            className="flex-1 rounded-[2px]"
            style={{
              marginLeft: i === 0 ? 0 : 2,
              backgroundColor: SLOT_COLOR[s.status] || '#E3E5E0',
            }}
            title={`${formatHour(s.hour)}: ${s.status === 'on' ? 'light on' : s.status === 'off' ? 'light off' : 'no reports'}`}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-muted" aria-hidden="true">
        <span>24 hours ago</span>
        <span>Now</span>
      </div>
    </div>
  );
}

/** Last 7 days hour by hour: one row per Lagos day. */
export function WeekGrid({ slots }) {
  const days = [];
  const byDay = new Map();
  for (const s of slots) {
    if (!byDay.has(s.day)) {
      byDay.set(s.day, { key: s.day, start: s.start, cells: new Array(24).fill(undefined) });
      days.push(byDay.get(s.day));
    }
    byDay.get(s.day).cells[s.hour] = s;
  }
  return (
    <div className="space-y-1" role="img" aria-label="Last 7 days, hour by hour: green light on, red light off, grey no reports">
      {days.map((d) => (
        <div key={d.key} className="flex items-center">
          <span className="w-[52px] shrink-0 text-[11px] text-muted tnum">{formatShortDate(d.start).slice(0, 6)}</span>
          <div className="flex flex-1">
            {d.cells.map((s, h) => (
              <div
                key={h}
                className="h-3 flex-1 rounded-[2px]"
                style={{
                  marginLeft: h === 0 ? 0 : 1,
                  backgroundColor: s === undefined ? 'transparent' : (SLOT_COLOR[s.status] || '#E3E5E0'),
                }}
                title={s ? `${formatShortDate(s.start)}, ${formatHour(h)}: ${s.status === 'on' ? 'light on' : s.status === 'off' ? 'light off' : 'no reports'}` : undefined}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
