import { useEffect } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { LayoutGrid, Radio, Scale, CircleHelp } from 'lucide-react';
import Logo from './Logo.jsx';
import Clock from './Clock.jsx';
import { Notice } from './ui.jsx';
import { useReports } from '../state.jsx';

export const NAV = [
  { to: '/', label: 'Board', long: 'Live board', icon: LayoutGrid, end: true },
  { to: '/report', label: 'Report', long: 'Report light', icon: Radio },
  { to: '/compare', label: 'Compare', long: 'Compare areas', icon: Scale },
  { to: '/about', label: 'About', long: 'About', icon: CircleHelp },
];

function Brand({ tagline = true, wrap = false }) {
  return (
    <Link to="/" className="flex min-w-0 items-center rounded-ctl no-underline" aria-label="NEPA Prophet, go to the live board">
      <Logo size={32} />
      <span className="ml-2.5 min-w-0 leading-tight">
        <span className="block text-[16px] font-semibold tracking-tight text-ink">NEPA Prophet</span>
        {tagline ? <span className={`block text-[12px] text-muted ${wrap ? '' : 'truncate'}`}>Stop guessing. Start planning.</span> : null}
      </span>
    </Link>
  );
}

function Sidebar({ showClock }) {
  return (
    <aside className="fixed top-0 bottom-0 left-0 z-20 hidden w-[232px] flex-col border-r border-line bg-white lg:flex">
      <div className="px-5 pt-6 pb-5">
        <Brand wrap />
      </div>
      <nav aria-label="Main" className="px-3">
        <ul className="space-y-1">
          {NAV.map(({ to, long, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) => `flex min-h-[44px] items-center rounded-ctl px-3 text-[15px] font-medium ${
                  isActive ? 'bg-brand-tint text-brand-dark' : 'text-ink-2 hover:bg-sunk hover:text-ink'
                }`}
              >
                <Icon size={18} className="mr-3 shrink-0" aria-hidden="true" />
                {long}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-auto border-t border-line px-5 py-5">
        {showClock ? <div className="mb-4"><Clock variant="sidebar" /></div> : null}
        <p className="text-[12px] leading-[18px] text-muted">
          Community-reported estimate, not official outage information.
        </p>
      </div>
    </aside>
  );
}

function TopBar({ showClock }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white lg:hidden">
      <div className="mx-auto flex h-16 max-w-content items-center justify-between px-4 md:px-6">
        <Brand />
        {showClock ? <div className="ml-3 shrink-0"><Clock variant="compact" /></div> : null}
      </div>
    </header>
  );
}

function BottomNav() {
  return (
    <nav aria-label="Main" className="pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-line bg-white lg:hidden" data-testid="bottom-nav">
      <ul className="mx-auto flex max-w-content">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) => `flex min-h-[56px] flex-col items-center justify-center text-[12px] font-medium ${
                isActive ? 'text-brand-dark' : 'text-muted hover:text-ink'
              }`}
            >
              {({ isActive }) => (
                <>
                  <span className={`mb-0.5 flex h-7 w-12 items-center justify-center rounded-full ${isActive ? 'bg-brand-tint' : ''}`}>
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const TITLES = {
  '/': 'NEPA Prophet — Stop guessing. Start planning.',
  '/report': 'Report light · NEPA Prophet',
  '/compare': 'Compare areas · NEPA Prophet',
  '/about': 'About · NEPA Prophet',
};

export default function Layout() {
  const { pathname } = useLocation();
  const { storageOk } = useReports();
  const onBoard = pathname === '/';

  useEffect(() => {
    window.scrollTo(0, 0);
    if (TITLES[pathname]) document.title = TITLES[pathname];
  }, [pathname]);

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-ctl focus:bg-white focus:px-4 focus:py-3 focus:text-ink">
        Skip to content
      </a>
      <Sidebar showClock={!onBoard} />
      <TopBar showClock={!onBoard} />
      <div className="lg:pl-[232px]">
        <main id="main" tabIndex={-1} className="mx-auto max-w-content px-4 pt-6 pb-28 md:px-6 lg:px-8 lg:pt-10 xl:px-12 lg:pb-16">
          {!storageOk ? (
            <div className="mb-6">
              <Notice tone="warn" role="status">This browser is blocking storage, so your reports will last only until you close this page.</Notice>
            </div>
          ) : null}
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
