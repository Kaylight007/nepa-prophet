# NEPA Prophet

**Community light reports and plain-language power forecasts for 10 areas of Ilorin, Kwara State. Stop guessing. Start planning.**

**Live demo:** https://nepa-prophet-kolade4.vercel.app

---

## The problem in Ilorin

In Ilorin, nobody knows when light will come. Supply arrives and goes in blocks that differ from one neighbourhood to the next, and there is no public, area-by-area view of it. Students do not know when to charge laptops, traders do not know whether to buy fuel for the generator, and families moving house have no way to check an area's supply before they sign a lease.

Neighbours already know: when light comes back, the whole street hears about it. NEPA Prophet turns those moments into one-tap reports, pools them by area and hour, and gives back a plain answer: who has light now, how reliable each area is, and when light is likely next.

## What it does — 5 screens

| Screen | What you get |
|---|---|
| **1. Live Board** | Logo, tagline, a live clock in Lagos time labelled **WAT · Ilorin**, a summary (with light now / in darkness / tracked), search, and all 10 areas — Tanke, GRA, Challenge, Unity, Basin, Sango, Fate, Oloje, Adewole, Ipata — each with status (Light on / Light off / No recent report), "last reported X minutes ago", a 24-hour on/off bar and a reliability badge. Below it, **Worst areas this week** (the Govern view) and the link **"Moving? Check the light first."** |
| **2. Report** | Pick your area, then tap one of two big buttons: **Light On — "We get light now"** or **Light Off — "Dem don take light"**. The board updates at once. One report per area every 10 minutes per device, with a friendly wait message. |
| **3. Area Detail** | Forecast card (next likely window + a practical tip), confidence and "Based on N reports over D days.", reliability % with Poor/Fair/Good, a 7-day heat strip by hour (0–23 WAT), a day-by-day hour grid, recent reports and a Report button. |
| **4. Compare** | All areas ranked by reliability over up to 30 days (best first / worst first), then any two areas side by side: reliability, average hours of light per day, best and worst hours, an hour-by-hour strip and a plain verdict such as "Tanke has light more often in the evening; GRA is steadier overall." Confidence and report counts under every area. |
| **5. About** | How it works in 3 steps, the honesty note, the Govern explanation and the roadmap. |

No account, no login, no personal data. Works on a 360 px Android phone, a tablet and a laptop.

## Screenshots

Desktop (1440 × 900)

| Live Board | Report |
|---|---|
| ![Live Board, desktop](docs/screenshots/desktop-01-live-board.png) | ![Report, desktop](docs/screenshots/desktop-02-report.png) |
| **Area Detail** | **Compare** |
| ![Area Detail, desktop](docs/screenshots/desktop-03-area-detail.png) | ![Compare, desktop](docs/screenshots/desktop-04-compare.png) |
| **About** | |
| ![About, desktop](docs/screenshots/desktop-05-about.png) | |

Mobile (390 × 844)

| Live Board | Report | Area Detail | Compare | About |
|---|---|---|---|---|
| ![Live Board, mobile](docs/screenshots/mobile-01-live-board.png) | ![Report, mobile](docs/screenshots/mobile-02-report.png) | ![Area Detail, mobile](docs/screenshots/mobile-03-area-detail.png) | ![Compare, mobile](docs/screenshots/mobile-04-compare.png) | ![About, mobile](docs/screenshots/mobile-05-about.png) |

## How the forecast works

Every report is stored with a UTC timestamp. Every clock, hour-of-day pattern, "today/tomorrow" and "minutes ago" is worked out in **Africa/Lagos time (WAT, UTC+1)** through `Intl`, never the phone's own timezone — the clock reads correct Lagos time even on a phone set to London or Los Angeles.

| Rule | Exact behaviour |
|---|---|
| Current status | Majority of reports in the last 60 minutes; else the latest report if within 3 hours; else "No recent report". |
| Reliability | Share of hours with light over the last 7 days. ≥70% **Good** · 45–69% **Fair** · <45% **Poor**. |
| Pattern | For each hour 0–23, the share of the last 7 days light was on. Shown as a heat strip. |
| Forecast confidence | **Low** under 10 reports or under 3 days ("Early estimate") · **Medium** 10–49 reports over ≥3 days · **High** 50+ reports over ≥5 days. Always shown with "Based on N reports over D days." |
| Minimum-reports guard | A time window is shown only at Medium or High. At Low: "Early estimate — not enough reports yet", with no window. No reports at all: "No reports yet. Be the first to report." |
| Window | Next block of hours with on-share ≥60%: "Light likely H:00–H:00". Already inside a block: "Light likely until H:00". No block: "No strong pattern yet." |
| Tips | Light on now: "Light is on — charge now". Window soon: "Charge devices when light comes". Poor reliability: "Consider a power bank or generator plan tonight." |
| Compare confidence | Low under 20 reports or under 7 days · High 100+ reports over 21+ days · Medium in between. |
| Spam guard | One report per device per area every 10 minutes, with a friendly wait message. |

Hours with no reports are not guessed: a report carries forward for up to 3 hours, after that the hour is left out, so silence never counts as light or darkness.

The logic lives in [`src/lib/forecast.js`](src/lib/forecast.js) with a comment on every rule, and is covered by unit tests in [`tests/`](tests).

## Honesty notes

- **Sample data is labelled.** The app starts with 30 days of generated sample reports so the board is not empty. Every sample row is marked `is_sample`, and the screens show a "Sample data" label wherever it is used. It is not real statistics. The ten areas have deliberately different sample patterns: GRA is reliable, Tanke gets light mostly in the evening, Ipata is poor, Adewole has too few reporters for a confident forecast.
- **Areas are approximate.** Outages follow feeders and transformers, not neighbourhood names, so two streets in the same area can have different supply.
- **Community estimate, not official.** Nothing here comes from the electricity company. It is what residents report. The Compare screen says: "Community-reported estimate, not official. Power can differ street by street because of transformers, so also ask residents before you decide."
- **The forecast only speaks confidently when enough reports back it.** A few taps never make a confident forecast.
- **Privacy.** Reports are saved on the device in `localStorage` with an anonymous random `device_id`. No name, phone number, location or login is collected.

## Run it locally

Needs Node.js 22.12 or newer (Vite 8 and Vitest 5).

```bash
npm install
npm run dev       # development server at http://localhost:5173
npm test          # Vitest unit tests (time, forecast rules, seed, storage)
npm run build     # production build in dist/
npm run preview   # serve the production build
```

The app is a static single-page app. `vercel.json` sends every path to `index.html` so deep links such as `/area/basin` work after deploy.

## Tech stack

- **React 19** with **React Router 7** for the five screens.
- **Vite 8** for development and the production build.
- **Tailwind CSS 3.4** (through PostCSS and Autoprefixer) with a small, fixed palette.
- **lucide-react** for inline SVG icons.
- **Vitest** for unit tests.
- Data in the browser's `localStorage`; no server, no database, no external fonts or images.

**Built for older phones.** The JavaScript is compiled for Chrome 64 / Android WebView 64 / Safari 12 (`@vitejs/plugin-legacy` with `modernTargets`), with only the ten small polyfills those browsers need. The CSS avoids features that break on old Android WebViews: colours are plain hex, flex rows use margins instead of `gap`, grids get a `grid-gap` fallback, and focus rings fall back to a plain outline. System fonts keep pages light on weak data.

```
src/
  lib/          areas, time (Lagos maths), seed (sample data), store (localStorage), forecast, data
  components/   Layout (sidebar, top bar, bottom nav), Clock, Logo, Strips (heat strip, 24h bar), ui
  pages/        Board, Report, AreaDetail, Compare, About, NotFound
tests/          time, forecast + seed, store
public/         favicon.svg
```

## Open-source used

Runtime: [React](https://react.dev) and React DOM, [React Router](https://reactrouter.com) (`react-router-dom`), [lucide-react](https://lucide.dev).

Build and test: [Vite](https://vite.dev), [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react), [@vitejs/plugin-legacy](https://github.com/vitejs/vite/tree/main/packages/plugin-legacy), [Tailwind CSS](https://tailwindcss.com), [PostCSS](https://postcss.org), [Autoprefixer](https://github.com/postcss/autoprefixer), [Terser](https://terser.org) (used by plugin-legacy), [Vitest](https://vitest.dev).

## Agents and tools used

- **Hark (AI agent)** — built the app from the master prompt, applied the fix prompts and the redesign, wrote the tests and ran the browser checks. Every prompt is in [PROMPT_LOG.md](PROMPT_LOG.md).
- Playwright with headless Chromium for the screen-size, timezone and flow checks.

## Roadmap

- **Finer areas** — street and transformer level, not just neighbourhoods.
- **Water** — when the public tap is running.
- **Waste** — missed refuse collection.
- **Flooding** — roads to avoid after rain.
- **Fuel queues** — which stations are selling and how long the line is.

## License

[MIT](LICENSE) © 2026 Kaylight007
