// Small shared pieces: status pill, reliability and confidence chips, labels, notices.
import { Info, TriangleAlert } from 'lucide-react';

const STATUS = {
  on: { text: 'Light on', cls: 'bg-brand-tint text-brand-dark border-brand-line', dot: 'bg-brand' },
  off: { text: 'Light off', cls: 'bg-off-tint text-off-dark border-off-line', dot: 'bg-off' },
  none: { text: 'No recent report', cls: 'bg-none-tint text-ink-2 border-none-line', dot: 'bg-none' },
};

export function StatusPill({ status, size = 'md' }) {
  const s = STATUS[status] || STATUS.none;
  const pad = size === 'lg' ? 'h-8 px-3 text-[14px]' : 'h-6 px-2.5 text-[13px]';
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border font-semibold ${pad} ${s.cls}`} data-status={status}>
      <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${s.dot}`} aria-hidden="true" />
      {s.text}
    </span>
  );
}

const LABEL_CLS = {
  Good: 'bg-brand-tint text-brand-dark border-brand-line',
  Fair: 'bg-fair-tint text-fair border-fair-line',
  Poor: 'bg-off-tint text-off-dark border-off-line',
};

/** "82% · Good" — reliability over the last 7 days (or 30 on Compare). */
export function ReliabilityBadge({ pct, label }) {
  if (pct === null || pct === undefined) {
    return <span className="inline-flex h-6 items-center rounded-full border border-none-line bg-none-tint px-2.5 text-[13px] font-semibold text-ink-2">No data</span>;
  }
  return (
    <span className={`tnum inline-flex h-6 items-center whitespace-nowrap rounded-full border px-2.5 text-[13px] font-semibold ${LABEL_CLS[label]}`}>
      {pct}% · {label}
    </span>
  );
}

export function LabelChip({ label }) {
  if (!label) return null;
  return <span className={`inline-flex h-6 items-center rounded-full border px-2.5 text-[13px] font-semibold ${LABEL_CLS[label]}`}>{label}</span>;
}

/** Confidence chip. Low reads "Early estimate" for forecasts. */
export function ConfidenceChip({ level, early = false }) {
  const text = level === 'Low' && early ? 'Low confidence · Early estimate' : `${level} confidence`;
  const cls = level === 'High'
    ? 'border-brand-line text-brand-dark'
    : level === 'Medium' ? 'border-line-strong text-ink-2' : 'border-fair-line text-fair';
  return <span className={`inline-flex h-6 items-center whitespace-nowrap rounded-full border bg-white px-2.5 text-[12px] font-semibold ${cls}`}>{text}</span>;
}

export function SampleTag() {
  return (
    <span className="inline-flex h-5 items-center whitespace-nowrap rounded border border-dashed border-line-strong bg-white px-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted" title="Generated sample reports, not real statistics">
      Sample data
    </span>
  );
}

/** The required honesty line. */
export function NotOfficial({ className = '' }) {
  return (
    <p className={`flex items-start text-[13px] leading-5 text-muted ${className}`}>
      <Info size={16} className="mr-2 mt-0.5 shrink-0" aria-hidden="true" />
      <span>Community-reported estimate, not official outage information.</span>
    </p>
  );
}

export function PageHeader({ kicker, title, lede, children }) {
  return (
    <header className="mb-6 lg:mb-8">
      {kicker ? <p className="kicker">{kicker}</p> : null}
      <h1 className="mt-1 text-[26px] leading-[32px] lg:text-[32px] lg:leading-[40px] font-semibold tracking-tight text-ink">{title}</h1>
      {lede ? <p className="mt-2 max-w-2xl text-[15px] lg:text-[16px] leading-6 text-ink-2">{lede}</p> : null}
      {children}
    </header>
  );
}

export function SectionTitle({ id, children, aside }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between">
      <h2 id={id} className="mr-3 text-[17px] leading-6 font-semibold text-ink">{children}</h2>
      {aside}
    </div>
  );
}

export function Notice({ tone = 'neutral', icon: Icon = Info, children, role }) {
  const cls = tone === 'warn'
    ? 'border-fair-line bg-fair-tint text-ink'
    : tone === 'error' ? 'border-off-line bg-off-tint text-ink' : 'border-line bg-white text-ink-2';
  const iconCls = tone === 'warn' ? 'text-fair' : tone === 'error' ? 'text-off' : 'text-muted';
  return (
    <div className={`flex items-start rounded-card border px-4 py-3 text-[14px] leading-5 ${cls}`} role={role}>
      <Icon size={18} className={`mr-3 mt-px shrink-0 ${iconCls}`} aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function LoadingState({ label = 'Loading reports…' }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3" data-testid="loading">
      <p className="text-[14px] text-muted">{label}</p>
      <div className="skeleton h-24" />
      <div className="skeleton h-16" />
      <div className="skeleton h-16" />
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong loading this screen.', children }) {
  return (
    <div className="card p-6" role="alert">
      <div className="flex items-start">
        <TriangleAlert size={20} className="mr-3 mt-0.5 shrink-0 text-off" aria-hidden="true" />
        <div>
          <h2 className="text-[17px] font-semibold text-ink">{title}</h2>
          <div className="mt-1 text-[15px] text-ink-2">{children || 'Your reports are safe on this phone. Reload the page to try again.'}</div>
          <button type="button" className="btn btn-primary mt-4" onClick={() => window.location.reload()}>Reload page</button>
        </div>
      </div>
    </div>
  );
}
