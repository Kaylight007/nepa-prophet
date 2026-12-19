// Screen 1 — Live Board: clock, summary, search, every area's status, Govern view.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, ArrowRight, Building2 } from 'lucide-react';
import { useReports } from '../state.jsx';
import Clock from '../components/Clock.jsx';
import { HistoryBar } from '../components/Strips.jsx';
import {
  StatusPill, ReliabilityBadge, ConfidenceChip, SampleTag, NotOfficial, SectionTitle, LoadingState, ErrorState, LabelChip,
} from '../components/ui.jsx';
import { timeAgo } from '../lib/time.js';

function Summary({ rows }) {
  const count = (s) => rows.filter((r) => r.forecast.status.status === s).length;
  const on = count('on');
  const off = count('off');
  const none = count('none');
  const stats = [
    { label: 'With light now', value: on, tone: 'text-brand-dark', dot: 'bg-brand' },
    { label: 'In darkness', value: off, tone: 'text-off-dark', dot: 'bg-off' },
    { label: 'Tracked', value: rows.length, tone: 'text-ink', dot: 'bg-ink' },
  ];
  return (
    <section className="card grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]" aria-label="Live summary">
      <div className="border-b border-line p-5 lg:border-b-0 lg:border-r lg:p-6">
        <Clock />
      </div>
      <div className="p-5 lg:p-6">
        <dl className="grid grid-cols-3 gap-3" data-testid="summary">
          {stats.map((s) => (
            <div key={s.label} className="min-w-0">
              <dt className="flex items-start text-[13px] leading-5 text-muted">
                <span className={`mr-1.5 mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${s.dot}`} aria-hidden="true" />
                <span>{s.label}</span>
              </dt>
              <dd className={`tnum mt-1 text-[28px] leading-8 font-semibold lg:text-[32px] lg:leading-10 ${s.tone}`}>{s.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-[13px] leading-5 text-muted">
          {none > 0 ? `${none} area${none === 1 ? ' has' : 's have'} no report in the last 3 hours. ` : ''}
          Status uses reports from the last 60 minutes, or the latest report within 3 hours.
        </p>
      </div>
    </section>
  );
}

function AreaCard({ row, now }) {
  const { area, forecast } = row;
  const { status, reliability, basis } = forecast;
  const last = status.latest;
  return (
    <li>
      <Link
        to={`/area/${area.id}`}
        className="card group block h-full p-4 no-underline hover:border-line-strong lg:p-5"
        data-testid="area-card"
        data-area={area.id}
        aria-label={`${area.name}: ${status.status === 'on' ? 'light on' : status.status === 'off' ? 'light off' : 'no recent report'}. Open forecast`}
      >
        <div className="flex flex-wrap items-start justify-between">
          <h3 className="mr-3 text-[17px] leading-6 font-semibold text-ink">{area.name}</h3>
          <StatusPill status={status.status} />
        </div>
        <p className="mt-1 text-[13px] leading-5 text-muted">
          {last ? <>Last reported <span className="tnum">{timeAgo(last.created_at, now)}</span></> : 'No reports yet'}
        </p>
        <div className="mt-4">
          <HistoryBar slots={forecast.slots} />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between border-t border-line pt-3">
          <div className="flex items-center">
            <span className="mr-2 text-[13px] text-muted">Reliability</span>
            <ReliabilityBadge pct={reliability.pct} label={reliability.label} />
          </div>
          {basis.sample ? <SampleTag /> : null}
        </div>
        <p className="mt-3 text-[14px] leading-5 font-medium text-ink-2">{forecast.headline}</p>
      </Link>
    </li>
  );
}

function WorstAreas({ rows }) {
  const worst = rows
    .filter((r) => r.forecast.reliability.pct !== null)
    .sort((a, b) => a.forecast.reliability.pct - b.forecast.reliability.pct)
    .slice(0, 3);
  const anySample = rows.some((r) => r.forecast.basis.sample);
  return (
    <section className="card" aria-labelledby="worst-title" data-testid="worst-areas">
      <div className="border-b border-line px-5 pt-5 pb-4">
        <div className="flex flex-wrap items-center justify-between">
          <h2 id="worst-title" className="mr-3 text-[17px] leading-6 font-semibold text-ink">Worst areas this week</h2>
          {anySample ? <SampleTag /> : null}
        </div>
        <p className="mt-1 flex items-start text-[13px] leading-5 text-muted">
          <Building2 size={16} className="mr-2 mt-0.5 shrink-0" aria-hidden="true" />
          <span>Govern view: lowest share of hours with light over the last 7 days, for a DisCo or state team to see where supply is worst.</span>
        </p>
      </div>
      {worst.length === 0 ? (
        <p className="px-5 py-4 text-[14px] text-muted">Not enough reports this week to rank areas yet.</p>
      ) : (
        <ol className="divide-y divide-line">
          {worst.map((r, i) => (
            <li key={r.area.id} className="px-5 py-3">
              <div className="flex items-center justify-between">
                <div className="flex min-w-0 items-center">
                  <span className="tnum mr-3 w-5 shrink-0 text-[13px] font-semibold text-muted">{i + 1}</span>
                  <Link to={`/area/${r.area.id}`} className="link inline-flex min-h-[44px] min-w-0 items-center truncate">{r.area.name}</Link>
                </div>
                <div className="ml-3 flex shrink-0 items-center">
                  <span className="tnum mr-2 text-[15px] font-semibold text-ink">{r.forecast.reliability.pct}%</span>
                  <LabelChip label={r.forecast.reliability.label} />
                </div>
              </div>
              <div className="flex flex-wrap items-center pl-8">
                <span className="mr-2 mb-1"><ConfidenceChip level={r.forecast.confidence} early /></span>
                <span className="mb-1 text-[13px] text-muted">{r.forecast.basedOn}</span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default function Board() {
  const { board, now } = useReports();
  const [query, setQuery] = useState('');

  const rows = board.status === 'ready' ? board.rows : [];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? rows.filter((r) => r.area.name.toLowerCase().indexOf(q) !== -1) : rows;
  }, [rows, query]);

  return (
    <div>
      <header className="mb-6 lg:mb-8">
        <p className="kicker">Live board · Ilorin</p>
        <h1 className="mt-1 text-[26px] leading-[32px] lg:text-[32px] lg:leading-[40px] font-semibold tracking-tight text-ink">Who get light now?</h1>
        <p className="mt-2 text-[15px] lg:text-[16px] leading-6 text-ink-2">
          <span className="font-semibold text-ink">Stop guessing. Start planning.</span>{' '}
          Live light status for 10 Ilorin areas, from what neighbours report.
        </p>
      </header>

      {board.status === 'loading' ? <LoadingState /> : null}
      {board.status === 'error' ? <ErrorState /> : null}

      {board.status === 'ready' ? (
        <>
          <Summary rows={rows} />

          <p className="mt-4 rounded-ctl border border-dashed border-line-strong bg-white px-4 py-3 text-[13px] leading-5 text-ink-2">
            <span className="font-semibold text-ink">Sample data:</span> the board starts with 30 days of generated sample reports so you can see how it works. They are not real statistics. Your own reports are added on top.
          </p>

          <section className="mt-8" aria-labelledby="areas-title">
            <SectionTitle id="areas-title" aside={<span className="text-[13px] text-muted tnum" aria-live="polite" data-testid="result-count">Showing {filtered.length} of {rows.length} areas</span>}>
              Areas
            </SectionTitle>
            <div className="relative mb-4 max-w-md">
              <label htmlFor="area-search" className="sr-only">Find your area</label>
              <Search size={18} className="pointer-events-none absolute left-3.5 top-[15px] text-muted" aria-hidden="true" />
              <input
                id="area-search"
                type="search"
                inputMode="search"
                autoComplete="off"
                placeholder="Find your area, e.g. Tanke"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Escape') setQuery(''); }}
                className="field pl-10"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => { setQuery(''); document.getElementById('area-search').focus(); }}
                  className="absolute right-0 top-0 flex h-12 w-12 items-center justify-center rounded-ctl text-muted hover:text-ink"
                  aria-label="Clear search"
                  data-testid="search-clear"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {filtered.length === 0 ? (
              <div className="card px-5 py-8 text-center" role="status">
                <p className="text-[15px] font-semibold text-ink">No area called “{query.trim()}” yet.</p>
                <p className="mt-1 text-[14px] text-muted">We track Tanke, GRA, Challenge, Unity, Basin, Sango, Fate, Oloje, Adewole and Ipata.</p>
                <button type="button" className="btn btn-secondary mt-4" onClick={() => setQuery('')}>Show all areas</button>
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-4" data-testid="area-list">
                {filtered.map((row) => <AreaCard key={row.area.id} row={row} now={now} />)}
              </ul>
            )}
          </section>

          <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start">
            <WorstAreas rows={rows} />
            <Link to="/compare" className="card group block p-5 no-underline hover:border-line-strong" data-testid="moving-link">
              <div>
                <p className="kicker">Compare areas</p>
                <p className="mt-2 text-[20px] leading-7 font-semibold text-ink">Moving? Check the light first.</p>
                <p className="mt-2 text-[14px] leading-5 text-ink-2">Rank all 10 areas by how often light is on, then put any two side by side.</p>
              </div>
              <span className="mt-5 inline-flex items-center text-[15px] font-semibold text-brand-dark">
                Open Compare <ArrowRight size={18} className="ml-2" aria-hidden="true" />
              </span>
            </Link>
          </div>

          <NotOfficial className="mt-8" />
        </>
      ) : null}
    </div>
  );
}
