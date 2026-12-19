// Screen 2 — Report: pick an area, tap Light On or Light Off. Spam guard: once per area per 10 minutes.
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Zap, ZapOff, ChevronDown, CircleCheck, Hourglass, MapPin, TriangleAlert } from 'lucide-react';
import { useReports } from '../state.jsx';
import { AREAS, getArea } from '../lib/areas.js';
import { getLastArea } from '../lib/store.js';
import { formatTime, timeAgo, relativeDayLabel, MINUTE_MS } from '../lib/time.js';
import { NotOfficial, PageHeader } from '../components/ui.jsx';

function Message({ msg }) {
  const ref = useRef(null);
  useEffect(() => {
    // On small phones the message sits below the big buttons: bring it into view.
    if (msg && ref.current && typeof ref.current.scrollIntoView === 'function') {
      ref.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [msg]);

  let body = null;
  if (msg) {
    const tones = {
      ok: { cls: 'border-brand-line bg-brand-tint', icon: CircleCheck, iconCls: 'text-brand' },
      wait: { cls: 'border-fair-line bg-fair-tint', icon: Hourglass, iconCls: 'text-fair' },
      warn: { cls: 'border-fair-line bg-fair-tint', icon: MapPin, iconCls: 'text-fair' },
      error: { cls: 'border-off-line bg-off-tint', icon: TriangleAlert, iconCls: 'text-off' },
    };
    const t = tones[msg.kind];
    const Icon = t.icon;
    body = (
      <div className={`flex items-start rounded-card border px-4 py-4 ${t.cls}`} data-testid={`report-message-${msg.kind}`}>
        <Icon size={20} className={`mr-3 mt-0.5 shrink-0 ${t.iconCls}`} aria-hidden="true" />
        <div className="min-w-0 text-[15px] leading-6 text-ink">
          <p className="font-semibold">{msg.title}</p>
          {msg.text ? <p className="mt-0.5 text-ink-2">{msg.text}</p> : null}
          {msg.links ? <p className="mt-1 flex flex-wrap">{msg.links}</p> : null}
        </div>
      </div>
    );
  }
  return <div ref={ref} role="status" aria-live="polite" className="mt-4 scroll-mb-24 empty:hidden">{body}</div>;
}

function MyReports({ reports, now }) {
  const mine = reports.slice(-5).reverse();
  if (!mine.length) {
    return <p className="text-[14px] text-muted">Your reports will show here and stay on this device.</p>;
  }
  return (
    <ul className="divide-y divide-line" data-testid="my-reports">
      {mine.map((r) => {
        const area = getArea(r.area_id);
        const day = relativeDayLabel(r.created_at, now);
        return (
          <li key={r.id} className="flex items-center justify-between py-3">
            <span className="flex min-w-0 items-center">
              <span className={`mr-2.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full ${r.status === 'on' ? 'bg-brand' : 'bg-off'}`} aria-hidden="true" />
              <span className="truncate text-[15px] font-medium text-ink">{area ? area.name : r.area_id} · {r.status === 'on' ? 'Light on' : 'Light off'}</span>
            </span>
            <span className="tnum ml-3 shrink-0 text-right text-[13px] text-muted">
              {day === 'today' ? 'Today' : day.charAt(0).toUpperCase() + day.slice(1)}, {formatTime(r.created_at)}
              <span className="block">{timeAgo(r.created_at, now)}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export default function Report() {
  const { addReport, userReports, now, storageOk } = useReports();
  const [params] = useSearchParams();
  const fromUrl = getArea(params.get('area'));
  const [areaId, setAreaId] = useState(() => (fromUrl ? fromUrl.id : (getArea(getLastArea()) || {}).id || ''));
  const [msg, setMsg] = useState(null);
  const selectRef = useRef(null);

  useEffect(() => {
    if (fromUrl) setAreaId(fromUrl.id);
  }, [fromUrl && fromUrl.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (status) => {
    const area = getArea(areaId);
    if (!area) {
      setMsg({ kind: 'warn', title: 'Choose your area first.', text: 'Pick it from the list above, then tap Light On or Light Off.', key: Date.now() });
      if (selectRef.current) selectRef.current.focus();
      return;
    }
    const res = addReport(area.id, status);
    if (res.ok) {
      setMsg({
        kind: 'ok',
        key: res.report.id,
        title: `Thank you. ${area.name} marked ${status === 'on' ? 'Light On' : 'Light Off'} at ${formatTime(res.report.created_at)} WAT.`,
        text: `The board is updated.${storageOk ? '' : ' This browser is blocking storage, so this report lasts only until you close the page.'}`,
        links: (
          <>
            <Link to="/" className="link mr-5 inline-flex min-h-[44px] items-center">See the board</Link>
            <Link to={`/area/${area.id}`} className="link inline-flex min-h-[44px] items-center">See {area.name} forecast</Link>
          </>
        ),
      });
    } else if (res.reason === 'spam') {
      const mins = Math.max(1, Math.ceil(res.waitMs / MINUTE_MS));
      setMsg({
        kind: 'wait',
        key: `wait-${res.at}`,
        title: `Easy, no wahala — you already reported ${area.name} ${timeAgo(res.last.created_at, res.at)}.`,
        text: `You can report ${area.name} again in ${mins} minute${mins === 1 ? '' : 's'}. Other areas are open now.`,
        links: (
          <Link to={`/area/${area.id}`} className="link inline-flex min-h-[44px] items-center">See {area.name} forecast</Link>
        ),
      });
    } else {
      setMsg({ kind: 'error', key: `err-${Date.now()}`, title: 'We couldn’t save that report.', text: 'Your device storage may be full. Please tap again in a moment.' });
    }
  };

  const btnBase = 'flex min-h-[132px] w-full flex-col items-center justify-center rounded-card px-3 py-5 text-center text-white md:min-h-[160px]';

  return (
    <div>
      <PageHeader
        kicker="Report light"
        title="Wetin dey happen for your area?"
        lede="Tell your neighbours if light dey or not. One tap, no account."
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
        <section className="card p-5 lg:p-6" aria-label="Send a report">
          <label htmlFor="report-area" className="block text-[14px] font-semibold text-ink">Your area</label>
          <div className="relative mt-2">
            <select
              id="report-area"
              ref={selectRef}
              className="field"
              value={areaId}
              onChange={(e) => { setAreaId(e.target.value); setMsg(null); }}
            >
              <option value="" disabled>Choose your area</option>
              {AREAS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <ChevronDown size={18} className="pointer-events-none absolute right-4 top-[15px] text-muted" aria-hidden="true" />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" className={`${btnBase} bg-brand hover:bg-brand-dark`} onClick={() => submit('on')} data-testid="btn-on">
              <Zap size={30} aria-hidden="true" />
              <span className="mt-2 text-[19px] leading-6 font-semibold">Light On</span>
              <span className="mt-1 text-[14px] leading-5 opacity-90">We get light now</span>
            </button>
            <button type="button" className={`${btnBase} bg-off hover:bg-off-dark`} onClick={() => submit('off')} data-testid="btn-off">
              <ZapOff size={30} aria-hidden="true" />
              <span className="mt-2 text-[19px] leading-6 font-semibold">Light Off</span>
              <span className="mt-1 text-[14px] leading-5 opacity-90">Dem don take light</span>
            </button>
          </div>

          <Message msg={msg} />
          <NotOfficial className="mt-5" />
        </section>

        <section className="card p-5 lg:p-6" aria-labelledby="mine-title">
          <h2 id="mine-title" className="text-[17px] leading-6 font-semibold text-ink">Your recent reports</h2>
          <div className="mt-2">
            <MyReports reports={userReports} now={now} />
          </div>
          <p className="mt-4 border-t border-line pt-4 text-[13px] leading-5 text-muted">
            Saved only on this device with an anonymous random ID — no name, no phone number, no login. You can report each area once every 10 minutes.
          </p>
        </section>
      </div>
    </div>
  );
}
