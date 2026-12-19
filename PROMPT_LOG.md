# Prompt log — NEPA Prophet

Agent: **Hark (AI agent)**. This log records every prompt that shaped the app, in order.

Source document: *NEPA Prophet — The Complete AI Agent Build Prompt*, Edition 1.0, December 2026.

## 1. Version 1 (vanilla JS)

The first build was a static vanilla-JS site made from the master prompt below, with fix prompts 1–6 applied. Version 2 keeps its forecast, time, seed and storage logic (our own code) and its unit tests, and replaces everything else.

## 2. Master prompt (applied verbatim)

### Part A — Purpose, users & screens

#### Build a complete, polished, mobile-first web app called NEPA Prophet.

**PURPOSE:** Residents of Ilorin, Nigeria report whether their area currently has electricity (“Light On” / “Light Off”). The app aggregates reports by area and time and shows: live status per area, a reliability score, a 7-day pattern, and a plain-language forecast such as “Light likely 6:00–10:00 pm today. Charge now.”

**USERS:** residents, students, traders and small businesses on low-end Android phones with weak data. No account or login. Big tap targets. Plain English with a little friendly Pidgin in headings. Fast, lightweight pages, no heavy external fonts or images.

**AREAS (seed exactly these 10):** Tanke, GRA, Challenge, Unity, Basin, Sango, Fate, Oloje, Adewole, Ipata.

**SCREEN 1 — Home / Live Board:** app name with logo, tagline “Stop guessing. Start planning.”, a live clock showing correct date and time in Africa/Lagos (WAT), updating every second and labelled “WAT · Ilorin”. A summary strip: areas with light now / in darkness / tracked. Search box filtering areas. List of areas, each showing status On (green) / Off (red) / No recent report (grey), “last reported X minutes ago”, and a reliability badge with percentage. A “Worst areas this week” section (Govern view). A link “Moving? Check the light first.” to the Compare screen.

**SCREEN 2 — Report:** area selector plus two huge curved buttons, Light On (“We get light now”) and Light Off (“Dem don take light”). On tap, save the report with area and timestamp, show a confirmation, and update the board immediately. Show the line: “Community-reported estimate, not official outage information.”

### Part B — Detail, compare & about

**SCREEN 3 — Area Detail:** forecast card (next likely window + practical tip), reliability percentage with label Poor/Fair/Good, a 7-day pattern heat strip by hour of day (0–23), recent reports list, and a Report button. Show the same “not official” line.

**SCREEN 4 — Compare areas**, linked from home as “Moving? Check the light first.”: (a) ranked list of all areas by light reliability over the longest available window (up to 30 days), best first with a toggle for worst first, Poor/Fair/Good labels; (b) pick any two areas and compare side by side: reliability %, average hours of light per day, best and worst hours of the day, a small hour-by-hour strip for each, and a plain-language verdict such as “Tanke has light more often in the evening; GRA is steadier overall.”; (c) under every area a data confidence label: Low (under 20 reports or under 7 days), Medium, High (100+ reports over 21+ days), plus “Based on N reports over D days.”; (d) “Sample data” labels wherever seeded data is used; (e) this exact note: “Community-reported estimate, not official. Power can differ street by street because of transformers, so also ask residents before you decide.”

**SCREEN 5 — About:** how it works in 3 steps, an honesty note (sample data is labelled and is not real statistics; areas are approximate because outages follow feeders and transformers, not neighbourhood names; community estimate, not official), a Govern explanation, and a roadmap (finer areas, water, waste, flooding, fuel queues).

**GOVERN VIEW:** on Home, a small “Worst areas this week” section ranking the lowest-reliability areas over the last 7 days, with confidence and “Based on N reports over D days”, framed as a view a DisCo or state team could use to see where supply is worst. Sample data labelled.

### Part C — Data, time & forecast logic

**DATA:** areas(id, name); reports(id, area_id, status on/off, created_at, device_id, is_sample). device_id is an anonymous random id stored on the device, never personal data. Seed 30 days of realistic SAMPLE reports per area with different patterns (one area reliable, one mostly evenings, one poor). Mark seeded rows is_sample and show a visible “Sample data” label wherever seeded data is used. Never present sample data as real statistics. User reports persist on the device (localStorage or database) and survive reload.

**TIME:** store timestamps in UTC, but compute every hour-of-day pattern, “today/tomorrow”, the live clock and “X minutes ago” in Africa/Lagos time (WAT, UTC+1), never the device timezone. The clock must read correct Lagos time even if the device is set to another timezone.

#### FORECAST LOGIC (implement exactly, with code comments):

Current status: latest report within 3 hours, else “No recent report”; conflicts resolved by majority in the last 60 minutes. Reliability: estimated share of hours with light over the last 7 days, as a percentage (≥70% Good, 45–69% Fair, <45% Poor). Pattern: for each hour 0–23, share of days light was on, from the last 7 days. Always forecast from the last 7 days. Next to every forecast show a confidence label and “Based on N reports over D days.” Low = fewer than 10 reports or fewer than 3 days, shown as “Early estimate”; Medium = 10–49 reports over at least 3 days; High = 50+ reports over at least 5 days. Minimum-reports guard: only show a confident forecast window at Medium confidence or higher. At Low, show “Early estimate — not enough reports yet” with NO confident window. No reports at all: “No reports yet. Be the first to report.” Forecast window: next block of hours with historical on-share ≥60% becomes “Light likely H:00– H:00”. Inside such a block: “Light likely until H:00”. No block: “No strong pattern yet.” Tips: on now = “Light is on — charge now”; window soon = “Charge devices when light comes”; poor reliability = “Consider a power bank or generator plan tonight.”

### Part D — Spam guard, design & quality

**SPAM GUARD:** no login, but limit each device_id to one report per area every 10 minutes, and show a friendly message when limited.

**DESIGN:** light theme. Warm paper background (#f7f1e3), ink navy text (#172a42), amber accent (#eda51f) for Light On, teal (#0d7261) secondary, green for Good, red for Off/Poor. It must look hand-designed for Ilorin, like a community noticeboard / newspaper board — NOT a generic AI template: no purple/blue gradients, no glassmorphism, no emoji icons (use simple inline SVG icons). Curved buttons and cards everywhere with a consistent radius system (12/16/22px and pills); big curved Light On (amber) / Light Off (navy) buttons. Iconic simple logo: a house outline with an amber lightning bolt inside on a navy rounded tile — use it in the header and as favicon. Editorial serif display headings with clean sans body text, generous spacing, plain authentic copy.

**RESPONSIVE:** perfect at 360px phone width with a bottom navigation bar; tablet (700–1023px) two-column board; desktop (1024px+) a left sidebar navigation, max-width container, 3-column Live Board grid, side-by-side detail and compare, larger type — never a stretched mobile layout.

**QUALITY RULES:** no placeholder lorem ipsum; every button must work; handle empty states; show loading and error states in plain words; keep the code organised with clear component names. Do not claim any unverified facts (no scoring percentages, no tool pricing). After building, summarise what you built, how the forecast logic works, and how I should test it step by step.

### Forecast logic at a glance (reference table, applied)

| Rule | Exact behaviour |
|---|---|
| Timezone | Store UTC. Compute clock, patterns, today/tomorrow and "minutes ago" in Africa/Lagos (WAT, UTC+1) — never device time. |
| Current status | Majority of reports in the last 60 minutes; else latest report within 3 hours; else "No recent report". |
| Reliability | Share of hours with light, last 7 days. ≥70% Good · 45–69% Fair · <45% Poor. |
| Pattern | For each hour 0–23, share of the last 7 days light was on. Shown as a heat strip. |
| Confidence | Low <10 reports or <3 days ("Early estimate") · Medium 10–49 over ≥3 days · High 50+ over ≥5 days. Always "Based on N reports over D days." |
| Window guard | Confident window only at Medium+. Low shows no window — a few taps never make a confident forecast. |
| Window | Next block with on-share ≥60%: "Light likely H:00–H:00". Inside a block: "Light likely until H:00". None: "No strong pattern yet." |
| Compare confidence | Low under 20 reports or under 7 days · High 100+ reports over 21+ days · Medium in between. |
| Spam guard | One report per device per area every 10 minutes, friendly wait message. |

## 3. Fix prompts (all six applied)

**FIX 1 · U I CLEANUP**

The UI looks AI-generated. Remove generic gradients, glass effects, emoji icons and uniform cards. Make it a hand-designed Ilorin community noticeboard: warm paper, ink navy, amber, editorial serif headings, plain authentic copy, varied layout rhythm. Keep all logic unchanged.

**FIX 2 · DESKTOP MODE**

Add a proper desktop mode: left sidebar navigation at 1024px+, max-width container, 3-column Live Board, side-by-side detail and compare, larger type. Tablet two-column. Mobile 360px must stay perfect with zero horizontal scroll.

**FIX 3 · CORRECT TIME**

Verify all time handling: live clock, patterns, today/tomorrow and “minutes ago” must use Africa/Lagos (WAT) even when the device timezone is different. Test 23:30 UTC = 00:30 Lagos next day. Show the WAT label.

**FIX 4 · LOGO & CURVED BUTTONS**

Make the logo iconic and simple: house outline with amber bolt on navy rounded tile, legible at 16px, used in header and favicon. Curve all buttons, cards, inputs and nav with a consistent 12/16/22px + pill radius system.

**FIX 5 · FORECAST HONESTY**

Enforce the minimum-reports guard: Low confidence shows “Early estimate — not enough reports yet” with no confident window. Every forecast shows confidence and “Based on N reports over D days.” Sample data labelled everywhere.

**FIX 6 · BUG SWEEP**

Full bug sweep: every button works, search filters, report updates the board and survives reload, spam guard blocks a second report within 10 minutes, empty states are friendly, zero console errors, zero overflow at 360 / 768 / 1280px.

## 4. Version 2 — rebuild and redesign request (applied)

> Rebuild the "NEPA Prophet" web app from scratch on React + Vite + Tailwind CSS, with an entirely NEW visual design. Do not push to git remotes or deploy anything.
>
> Functional spec: the master prompt — Parts A–D, forecast logic table, fix prompts, test checklist, submission checklist. Implement every functional item and exact copy string exactly (10 Ilorin areas, 5 screens + Govern "Worst areas this week", Pidgin button labels, tagline, the "not official" lines, the exact transformer note on Compare, 30 days of labelled deterministic sample data with distinct patterns, forecast rules exactly incl. confidence thresholds and Low guard, spam guard 1 report/device/area/10 min with friendly message, localStorage persistence surviving reload, anonymous device_id, all time math in Africa/Lagos via Intl with a live ticking clock labelled "WAT · Ilorin", responsive: 360px bottom nav / 700–1023 two-column / 1024+ left sidebar with 3-column board and side-by-side detail and compare; empty/loading/error states; no lorem ipsum). Logo concept stays: house outline with a lightning bolt on a rounded tile, recoloured to the new palette, legible at 16px.
>
> New design: change the look entirely — clean, light theme, must NOT look AI-made, standard and professional. Design it like a polished civic/utility product (GOV.UK / Linear / Stripe-docs restraint), not a template. Near-white background, white cards with 1px subtle borders (no heavy shadows), deep slate/ink text, ONE confident accent — a deep green for "Light on" and primary actions, muted red for "Light off"/Poor, amber for Fair, neutral grey for no report. No gradients, no glassmorphism, no glow, no emoji, no sparkle icons, no purple/indigo, no oversized bubbly rounding, no generic hero with gradient text. System font stack, tabular numerals for the clock and percentages, tight typographic hierarchy, consistent 8px spacing scale, 8–12px radius and pills for status chips. Inline SVG icons. Area status rows that read like a utility status page, a clear heat strip with hour labels, WCAG AA contrast, visible focus rings, ≥44px tap targets.
>
> Quality: `npm run build` clean; Vitest unit tests for time (23:30 UTC = 00:30 Lagos next day, correct with the device timezone elsewhere) and forecast rules — all passing. Then a headless-browser run against `vite preview` at 360, 768 and 1280 px with device timezone America/Los_Angeles: zero console errors, zero horizontal overflow, the full test checklist. Fix everything until all pass.

### Follow-up (applied)

> Device compatibility matters. Set the Vite build target to support older Android Chrome/Safari, avoid CSS features that break on old Android WebView, and in QA also test a small Android viewport (360×640, mobile + touch) and a laptop viewport (1366×768). Make the desktop demo video and desktop screenshots laptop-sized and polished. Zero bugs.

### How the redesign was applied

| Ask | What changed |
|---|---|
| React + Vite + Tailwind | Vite 8 + React 19 + React Router 7 (BrowserRouter, `vercel.json` SPA rewrite) + Tailwind CSS 3.4 via PostCSS. |
| Port our own logic | `src/lib/{time,forecast,seed,store,areas}.js` carried over from v1; tests moved from `node:test` to Vitest. |
| New look | Near-white canvas `#F8F8F5`, white cards with 1px `#E3E5E0` borders, ink `#111827`, one accent (deep green `#0F766E`), red `#B91C1C` for off/Poor, amber `#B45309` for Fair, grey for no report. System font stack, tabular numerals, 8/12px radius, pills only for status chips. lucide-react icons. |
| Status-page detail | Each area card has a 24-hour on/off bar; area detail has a 24-cell heat strip with hour labels plus a 7-day hour-by-hour grid. |
| Old phones | Tailwind 3 (not 4) so CSS has no `@layer`, `oklch`, `color-mix` or `@property`; opacity colour utilities turned off so colours are plain hex; flex rows use margins instead of `gap`; a small PostCSS step writes `grid-gap` next to `gap`; `:focus-visible` used only as an enhancement. JS targets Chrome 64 / Safari 12 (`@vitejs/plugin-legacy` with `modernTargets`) with ten small polyfills instead of a 170 KB bundle. |
| Low guard always visible | Adewole's sample reports now come from one resident checking in every 5th day, so any 7-day window has under 3 days of reports: always "Early estimate — not enough reports yet", proved by a unit test across 288 hours. |

## 5. Test log (version 2)

- `npm test` — 35 Vitest tests passing: time (Lagos maths with the device set to Los Angeles and Tokyo), forecast rules (status, reliability thresholds, both confidence tables, Low guard, window texts, tips, verdict, spam guard), seed (deterministic, labelled, 30 days, distinct patterns, Adewole always Low), storage (anonymous device id, persistence, corrupt data).
- `npm run build` — clean, no warnings. Bundle parses as ES2018 apart from dynamic `import()` (supported from Chrome 63 / Safari 11.1).
- Headless Chromium against `vite preview`, device timezone America/Los_Angeles, at 360×640 (Android, touch), 360×780, 768×1024, 1280×800 and 1366×768 — 289 checks, all passing: zero console errors or warnings, zero horizontal overflow on every route, clock matches Lagos time and ticks, 23:30 UTC shows 00:30 Sunday in the browser, search "Basin" → 1 and clear → 10, Light On report → confirmation → board updates → survives reload, second report → friendly 10-minute message, exact transformer note, best/worst toggle, two-area verdict, Adewole Low guard, every nav link, bottom nav never covers content, ≥44 px tap targets, visible focus ring, 1/2/3-column board at phone/tablet/desktop.
