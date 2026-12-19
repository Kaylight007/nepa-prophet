import { useEffect, useState } from 'react';
import { formatClock, formatLongDate } from '../lib/time.js';

/** Ticks once a second, lined up with the start of each second. */
function useSecondTick() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let timer;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      timer = setTimeout(tick, 1000 - (t % 1000) + 5);
    };
    timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    return () => clearTimeout(timer);
  }, []);
  return now;
}

/**
 * Live clock in Africa/Lagos time (WAT), never the device timezone.
 * variant "large" for the board, "compact" for the header and sidebar.
 */
export default function Clock({ variant = 'large' }) {
  const now = useSecondTick();
  const time = formatClock(now);
  const date = formatLongDate(now);

  if (variant === 'sidebar') {
    return (
      <div data-testid="clock">
        <div className="text-[13px] font-semibold text-muted">WAT · Ilorin</div>
        <div className="tnum mt-1 text-[22px] leading-7 font-semibold text-ink" data-testid="clock-time">{time}</div>
        <div className="text-[13px] text-muted">{date}</div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className="text-right leading-tight" data-testid="clock">
        <div className="tnum font-semibold text-ink text-[15px]" data-testid="clock-time">{time}</div>
        <div className="text-[12px] text-muted">WAT · Ilorin</div>
      </div>
    );
  }

  return (
    <div data-testid="clock">
      <div className="text-[13px] font-semibold text-muted">WAT · Ilorin</div>
      <div className="tnum mt-1 text-[34px] leading-[40px] lg:text-[40px] lg:leading-[48px] font-semibold tracking-tight text-ink" data-testid="clock-time">
        {time}
      </div>
      <div className="mt-1 text-[14px] text-muted" data-testid="clock-date">{date}</div>
    </div>
  );
}
