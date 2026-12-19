// Screen 4 — Compare areas: ranking over up to 30 days, and any two areas side by side.
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, Info } from 'lucide-react';
import { useReports } from '../state.jsx';
import { AREAS, getArea } from '../lib/areas.js';
import { compareData } from '../lib/data.js';
import { compareVerdict } from '../lib/forecast.js';
import { formatHourRange } from '../lib/time.js';
import { HeatStrip } from '../components/Strips.jsx';
import {
  PageHeader, ConfidenceChip, SampleTag, LabelChip, LoadingState, ErrorState,
} from '../components/ui.jsx';

export const TRANSFORMER_NOTE = 'Community-reported estimate, not official. Power can differ street by street because of transformers, so also ask residents before you decide.';

const BAR = { Good: '#0F766E', Fair: '#B45309', Poor: '#B91C1C' };

function ConfidenceLine({ stats }) {
  return (
    <div className="flex flex-wrap items-center">
      <span className="mr-2 mb-1"><ConfidenceChip level={stats.confidence} /></span>
      <span className="mb-1 text-[13px] text-muted">{stats.basedOn}</span>
    </div>
  );
}

function Ranking({ rows }) {
  const [order, setOrder] = useState('best');
  const sorted = useMemo(() => {
    const known = rows.filter((r) => r.stats.reliability.pct !== null);
    const unknown = rows.filter((r) => r.stats.reliability.pct === null);
    known.sort((a, b) => (order === 'best'
      ? b.stats.reliability.pct - a.stats.reliability.pct
      : a.stats.reliability.pct - b.stats.reliability.pct) || a.area.name.localeCompare(b.area.name));
    return known.concat(unknown);
  }, [rows, order]);
  const segBtn = (key, label) => (
    <button
      type="button"
      aria-pressed={order === key}
      onClick={() => setOrder(key)}
      className={`min-h-[40px] px-4 text-[14px] font-semibold ${order === key ? 'rounded-[6px] bg-white text-ink shadow-[0_0_0_1px_#CBCFC8]' : 'text-muted hover:text-ink'}`}
      data-testid={`order-${key}`}
    >
      {label}
    </button>
  );
  return (
    <section className="card overflow-hidden" aria-labelledby="rank-title">
      <div className="flex flex-wrap items-center justify-between border-b border-line px-5 py-4">
        <div className="mr-4 mb-2">
          <div className="flex flex-wrap items-center">
            <h2 id="rank-title" className="mr-3 text-[17px] leading-6 font-semibold text-ink">All areas by light reliability</h2>
            {rows.some((r) => r.stats.basis.sample) ? <SampleTag /> : null}
          </div>
          <p className="mt-0.5 text-[13px] text-muted">Share of hours with light over the longest available window, up to 30 days.</p>
        </div>
        <div className="mb-2 flex rounded-ctl bg-sunk p-1" role="group" aria-label="Sort order">
          {segBtn('best', 'Best first')}
          {segBtn('worst', 'Worst first')}
        </div>
      </div>
      <ol className="-mb-px md:grid md:grid-cols-2" data-testid="ranking">
        {sorted.map((r, i) => {
          const rel = r.stats.reliability;
          return (
            <li key={r.area.id} className={`border-b border-line px-5 py-3 ${i % 2 === 0 ? 'md:border-r' : ''}`} data-testid="rank-row" data-area={r.area.id}>
              <div className="flex items-center">
                <span className="tnum mr-3 w-6 shrink-0 text-[13px] font-semibold text-muted">{i + 1}</span>
                <Link to={`/area/${r.area.id}`} className="link mr-3 inline-flex min-h-[44px] w-[92px] shrink-0 items-center truncate">{r.area.name}</Link>
                <div className="mr-3 hidden h-2 flex-1 overflow-hidden rounded-full bg-sunk md:block" aria-hidden="true">
                  {rel.pct !== null ? <div className="h-2 rounded-full" style={{ width: `${rel.pct}%`, backgroundColor: BAR[rel.label] }} /> : null}
                </div>
                <span className="ml-auto flex shrink-0 items-center md:ml-0">
                  <span className="tnum mr-2 w-11 text-right text-[15px] font-semibold text-ink">{rel.pct === null ? '—' : `${rel.pct}%`}</span>
                  <span className="inline-flex w-[52px] justify-end">{rel.label ? <LabelChip label={rel.label} /> : <span className="text-[13px] text-muted">No data</span>}</span>
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center pl-9">
                <span className="mr-2 mb-1"><ConfidenceChip level={r.stats.confidence} /></span>
                <span className="mb-1 text-[13px] text-muted">{r.stats.basedOn}</span>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function AreaSelect({ id, label, value, onChange }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-[14px] font-semibold text-ink">{label}</label>
      <div className="relative mt-2">
        <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)}>
          {AREAS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <ChevronDown size={18} className="pointer-events-none absolute right-4 top-[15px] text-muted" aria-hidden="true" />
      </div>
    </div>
  );
}

function Metric({ label, children }) {
  return (
    <div className="flex items-baseline justify-between py-2.5">
      <dt className="mr-3 text-[14px] text-muted">{label}</dt>
      <dd className="tnum text-right text-[15px] font-semibold text-ink">{children}</dd>
    </div>
  );
}

function SideCard({ row }) {
  const { area, stats } = row;
  const rel = stats.reliability;
  return (
    <article className="card p-5" data-testid="compare-card" data-area={area.id}>
      <div className="flex flex-wrap items-center justify-between">
        <h3 className="mr-3 text-[20px] leading-7 font-semibold text-ink">{area.name}</h3>
        {stats.basis.sample ? <SampleTag /> : null}
      </div>
      <dl className="mt-2 divide-y divide-line">
        <Metric label="Reliability">
          {rel.pct === null ? 'No data' : <span className="inline-flex items-center"><span className="mr-2">{rel.pct}%</span><LabelChip label={rel.label} /></span>}
        </Metric>
        <Metric label="Average light per day">{stats.avgHours === null ? '—' : `${stats.avgHours} hours`}</Metric>
        <Metric label="Best hours">{stats.best ? formatHourRange(stats.best.start, stats.best.end) : '—'}</Metric>
        <Metric label="Worst hours">{stats.worst ? formatHourRange(stats.worst.start, stats.worst.end) : '—'}</Metric>
      </dl>
      <div className="mt-3">
        <p className="mb-2 text-[13px] text-muted">Hour by hour, 0–23 WAT</p>
        <HeatStrip pattern={stats.pattern} compact label={`${area.name}: share of days with light by hour`} />
      </div>
      <div className="mt-3 border-t border-line pt-3">
        <ConfidenceLine stats={stats} />
      </div>
    </article>
  );
}

export default function Compare() {
  const { board, userReports, now } = useReports();
  const [params, setParams] = useSearchParams();
  const a = (getArea(params.get('a')) || getArea('tanke')).id;
  const b = (getArea(params.get('b')) || getArea('gra')).id;

  const data = useMemo(() => {
    if (board.status !== 'ready') return null;
    try {
      return { rows: compareData(userReports, now) };
    } catch {
      return { error: true };
    }
    // Recompute once a minute at most; "now" moves every 15 seconds.
  }, [board.status, userReports, Math.floor(now / 60000)]); // eslint-disable-line react-hooks/exhaustive-deps

  const setPair = (next) => {
    const p = new URLSearchParams(params);
    p.set('a', next.a);
    p.set('b', next.b);
    setParams(p, { replace: true });
  };

  return (
    <div>
      <PageHeader
        kicker="Compare areas"
        title="Moving? Check the light first."
        lede="See which Ilorin areas have light most often, then put any two side by side before you rent, buy or open a shop."
      />
      <div className="mb-6 flex items-start rounded-card border border-fair-line bg-fair-tint px-4 py-3 text-[14px] leading-5 text-ink" data-testid="transformer-note">
        <Info size={18} className="mr-3 mt-px shrink-0 text-fair" aria-hidden="true" />
        <p>{TRANSFORMER_NOTE}</p>
      </div>

      {board.status === 'loading' || (data === null && board.status !== 'error') ? <LoadingState /> : null}
      {board.status === 'error' || (data && data.error) ? <ErrorState /> : null}

      {data && data.rows ? (
        <div className="space-y-8">

          <Ranking rows={data.rows} />

          <section aria-labelledby="pair-title">
            <h2 id="pair-title" className="mb-3 text-[17px] leading-6 font-semibold text-ink">Compare two areas</h2>
            <div className="card p-5">
              <div className="grid grid-cols-2 gap-3 md:max-w-xl">
                <AreaSelect id="cmp-a" label="First area" value={a} onChange={(v) => setPair({ a: v, b })} />
                <AreaSelect id="cmp-b" label="Second area" value={b} onChange={(v) => setPair({ a, b: v })} />
              </div>
              <div className="mt-4 rounded-ctl bg-sunk px-4 py-3" aria-live="polite">
                <p className="kicker">Verdict</p>
                <p className="mt-1 text-[16px] leading-6 font-semibold text-ink" data-testid="verdict">
                  {a === b
                    ? 'Pick two different areas to compare.'
                    : compareVerdict(getArea(a).name, data.rows.find((r) => r.area.id === a).stats, getArea(b).name, data.rows.find((r) => r.area.id === b).stats)}
                </p>
              </div>
            </div>
            {a !== b ? (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <SideCard row={data.rows.find((r) => r.area.id === a)} />
                <SideCard row={data.rows.find((r) => r.area.id === b)} />
              </div>
            ) : null}
          </section>

          <p className="text-[13px] leading-5 text-muted">
            Confidence for comparing: Low is under 20 reports or under 7 days, High is 100+ reports over 21+ days, Medium is in between. Sample data is labelled and is not real statistics.
          </p>
        </div>
      ) : null}
    </div>
  );
}
