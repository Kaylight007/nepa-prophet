// Screen 3 — Area Detail: forecast + tip, reliability, 7-day heat strip, recent reports.
import { Link, useParams } from 'react-router-dom';
import { useEffect } from 'react';
import { ArrowLeft, Radio, BatteryCharging, Zap, Plug } from 'lucide-react';
import { useReports } from '../state.jsx';
import { getArea } from '../lib/areas.js';
import { COPY } from '../lib/forecast.js';
import { formatTime, timeAgo, relativeDayLabel, lagosHour } from '../lib/time.js';
import { HeatStrip, HeatLegend, WeekGrid } from '../components/Strips.jsx';
import {
  StatusPill, ConfidenceChip, SampleTag, NotOfficial, LoadingState, ErrorState, LabelChip,
} from '../components/ui.jsx';

const TIP_ICON = { [COPY.tipOn]: Zap, [COPY.tipSoon]: BatteryCharging, [COPY.tipPoor]: Plug };

function ForecastCard({ forecast }) {
  const TipIcon = TIP_ICON[forecast.tip] || BatteryCharging;
  return (
    <section className="card p-5 lg:p-6" aria-labelledby="fc-title" data-testid="forecast-card">
      <div className="flex flex-wrap items-center justify-between">
        <h2 id="fc-title" className="kicker mr-3">Forecast · next likely window</h2>
        {forecast.basis.sample ? <SampleTag /> : null}
      </div>
      <p className="mt-3 text-[22px] leading-7 font-semibold tracking-tight text-ink lg:text-[26px] lg:leading-8" data-testid="forecast-headline">
        {forecast.headline}
      </p>
      {forecast.tip ? (
        <p className="mt-4 flex items-center rounded-ctl bg-sunk px-3 py-2.5 text-[15px] font-medium text-ink" data-testid="forecast-tip">
          <TipIcon size={18} className="mr-2.5 shrink-0 text-brand" aria-hidden="true" />
          {forecast.tip}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center border-t border-line pt-4">
        <span className="mr-3 mb-1"><ConfidenceChip level={forecast.confidence} early /></span>
        <span className="mb-1 text-[14px] text-muted" data-testid="based-on">{forecast.basedOn}</span>
      </div>
      {!forecast.confident && forecast.basis.n > 0 ? (
        <p className="mt-2 text-[13px] leading-5 text-muted">
          A confident time window needs at least 10 reports over 3 days. A few taps never make a confident forecast.
        </p>
      ) : null}
    </section>
  );
}

function ReliabilityCard({ reliability }) {
  const color = reliability.label === 'Good' ? '#0F766E' : reliability.label === 'Fair' ? '#B45309' : '#B91C1C';
  return (
    <section className="card p-5 lg:p-6" aria-labelledby="rel-title">
      <h2 id="rel-title" className="kicker">Reliability · last 7 days</h2>
      {reliability.pct === null ? (
        <p className="mt-3 text-[15px] text-ink-2">No reports in the last 7 days.</p>
      ) : (
        <>
          <div className="mt-2 flex items-end">
            <span className="tnum mr-3 text-[40px] leading-[48px] font-semibold tracking-tight text-ink" data-testid="reliability-pct">{reliability.pct}%</span>
            <span className="mb-2"><LabelChip label={reliability.label} /></span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-sunk" aria-hidden="true">
            <div className="h-2 rounded-full" style={{ width: `${reliability.pct}%`, backgroundColor: color }} />
          </div>
          <p className="mt-3 text-[13px] leading-5 text-muted">
            Estimated share of hours with light: {reliability.onHours} of {reliability.knownHours} hours with reports. Good is 70% or more, Fair 45–69%, Poor under 45%.
          </p>
        </>
      )}
    </section>
  );
}

function RecentReports({ reports, now }) {
  const recent = reports.slice(-8).reverse();
  return (
    <section className="card" aria-labelledby="recent-title">
      <h2 id="recent-title" className="border-b border-line px-5 py-4 text-[17px] leading-6 font-semibold text-ink">Recent reports</h2>
      {recent.length === 0 ? (
        <p className="px-5 py-4 text-[14px] text-muted">{COPY.noReports}</p>
      ) : (
        <ul className="divide-y divide-line" data-testid="recent-reports">
          {recent.map((r) => {
            const day = relativeDayLabel(r.created_at, now);
            return (
              <li key={r.id} className="flex items-start justify-between px-5 py-3">
                <span className="min-w-0">
                  <span className="flex items-center whitespace-nowrap">
                    <span className={`mr-2.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full ${r.status === 'on' ? 'bg-brand' : 'bg-off'}`} aria-hidden="true" />
                    <span className="text-[15px] font-medium text-ink">{r.status === 'on' ? 'Light on' : 'Light off'}</span>
                  </span>
                  <span className="mt-1 block pl-5">{r.is_sample ? <SampleTag /> : <span className="inline-flex h-5 items-center rounded border border-brand-line bg-brand-tint px-1.5 text-[11px] font-semibold uppercase tracking-wide text-brand-dark">Your report</span>}</span>
                </span>
                <span className="tnum ml-3 shrink-0 text-right text-[13px] leading-5 text-muted">
                  {day === 'today' ? 'Today' : day.charAt(0).toUpperCase() + day.slice(1)}, {formatTime(r.created_at)}
                  <span className="block">{timeAgo(r.created_at, now)}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function AreaDetail() {
  const { areaId } = useParams();
  const area = getArea(areaId);
  const { board, now } = useReports();

  useEffect(() => {
    document.title = area ? `${area.name} forecast · NEPA Prophet` : 'Area not found · NEPA Prophet';
  }, [area]);

  if (!area) {
    return (
      <div className="card p-6" role="alert">
        <h1 className="text-[20px] font-semibold text-ink">We don’t track that area yet.</h1>
        <p className="mt-1 text-[15px] text-ink-2">Pick one of the 10 Ilorin areas from the board.</p>
        <Link to="/" className="btn btn-primary mt-4">Back to the board</Link>
      </div>
    );
  }
  if (board.status === 'loading') return <LoadingState label={`Loading ${area.name}…`} />;
  if (board.status === 'error') return <ErrorState />;

  const row = board.rows.find((r) => r.area.id === area.id);
  const { forecast, reports } = row;
  const last = forecast.status.latest;

  return (
    <div>
      <Link to="/" className="inline-flex min-h-[44px] items-center text-[14px] font-semibold text-brand-dark hover:text-ink">
        <ArrowLeft size={16} className="mr-1.5" aria-hidden="true" /> Live board
      </Link>
      <header className="mt-1 mb-6 flex flex-wrap items-end justify-between lg:mb-8">
        <div className="mr-4 mb-2">
          <p className="kicker">Area forecast</p>
          <h1 className="mt-1 text-[28px] leading-[34px] lg:text-[34px] lg:leading-[40px] font-semibold tracking-tight text-ink">{area.name}</h1>
          <div className="mt-2 flex flex-wrap items-center">
            <span className="mr-3 mb-1"><StatusPill status={forecast.status.status} size="lg" /></span>
            <span className="mb-1 text-[14px] text-muted">
              {last ? <>Last reported <span className="tnum">{timeAgo(last.created_at, now)}</span></> : 'No reports yet'}
            </span>
          </div>
        </div>
        <Link to={`/report?area=${area.id}`} className="btn btn-primary mb-2" data-testid="detail-report">
          <Radio size={18} aria-hidden="true" /><span>Report {area.name}</span>
        </Link>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
        <div className="space-y-4 lg:space-y-6">
          <ForecastCard forecast={forecast} />
          <ReliabilityCard reliability={forecast.reliability} />
        </div>
        <div className="space-y-4 lg:space-y-6">
          <section className="card p-5 lg:p-6" aria-labelledby="pattern-title">
            <div className="flex flex-wrap items-center justify-between">
              <h2 id="pattern-title" className="mr-3 text-[17px] leading-6 font-semibold text-ink">7-day pattern by hour</h2>
              {forecast.basis.sample ? <SampleTag /> : null}
            </div>
            <p className="mt-1 mb-4 text-[13px] leading-5 text-muted">Share of the last 7 days light was on at each hour, 0–23 WAT. The dot marks this hour.</p>
            <HeatStrip pattern={forecast.pattern} nowHour={lagosHour(now)} />
            <div className="mt-3"><HeatLegend /></div>
            <h3 className="mt-6 mb-2 text-[14px] font-semibold text-ink">Day by day</h3>
            <WeekGrid slots={forecast.slots} />
          </section>
          <RecentReports reports={reports} now={now} />
        </div>
      </div>
      <NotOfficial className="mt-8" />
    </div>
  );
}
