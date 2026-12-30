# Changelog

All notable changes to Atmos are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
versioning follows [Semantic Versioning](https://semver.org/).

## [1.6.5] — 2026-12-28

### Added

- Per-account sync: alert preferences, recent searches, saved places and
  unit/language choices now follow your Google account across devices
  (anonymous use remains browser-local only)

## [1.8.23] — 2026-12-30

### Changed

- Starting (loader) screen sun upgraded to match the sky: defined bright
  core disc with a slow-rotating ray corona around the breathing orb
  (loader birds were considered and dropped by request)

## [1.8.22] — 2026-12-30

### Changed

- Birds redrawn from a real silhouette: a CC0 soaring-kite path (FreeSVG
  #48244) rendered as a canvas Path2D — feathered wingtips and tail,
  gliding with banking and periodic flap bursts — replacing the simple
  stroke-drawn wings

## [1.8.21] — 2026-12-30

### Changed

- Birds now fly throughout the day (all fair daylight scenes: clear,
  partly cloudy, cloudy, overcast, dusk) instead of only in the morning
  window; still off at night and in rain/snow/fog/thunder. Flocks are
  larger (6–9 birds), bigger and darker, fly across a wider altitude
  band, and respawn after only 0.8–2.5 s — verified naturally in an
  afternoon clear-day scene and absent in a clear-night scene

## [1.8.20] — 2026-12-30

### Changed

- Morning birds are now visible most of the time during their window:
  the gap between flocks dropped from 12–34 s to 1.5–4 s, so a flock is
  crossing almost continuously

## [1.8.19] — 2026-12-30

### Changed

- Clouds redrawn as true cloud silhouettes (inline SVG path: bumpy top,
  flatter base, vertical gradient shading) instead of layered radial
  orbs; light and dark variants keep their depth blur and drop shadow

## [1.8.18] — 2026-12-30

### Added

- Morning birds: a small distant flock (4–6 birds, flapping wings,
  per-bird depth/opacity, edge fade-in/out) crosses the sky on clear and
  partly-cloudy mornings, from just before sunrise to ~3.5 hours after
  it, in the viewed location's local time; disabled under
  reduced-motion and in rain/snow/fog/storm scenes

### Changed

- Clouds rebuilt premium: multi-puff layered gradients, sunlit top rim
  and shaded underside, per-cloud depth blur, gentle bob while drifting,
  and scene-aware tinting (golden at dusk, dim moonlit at night)
- Sun: defined bright core disc with warm halo and a slow-rotating
  ray corona (respecting reduced-motion)
- Moon: richer surface — soft maria patches, more craters, blurred
  terminator, faint earthshine on the dark side, limb light — and a
  smaller placement on medium screens so it never hides behind cards

## [1.8.17] — 2026-12-30

### Changed

- App icons are now consistent everywhere: the PWA install icons
  (`icon-192`, `icon-512`, used by Windows installed apps) and `favicon.ico`
  regenerated with the same rounded corners as `favicon.svg` (transparent
  corners, SVG-matching radius). `apple-touch-icon` stays full-bleed —
  iOS applies its own rounding mask

## [1.8.16] — 2026-12-30

### Changed

- README header logo now uses `favicon.svg` so its corners are rounded
  like everywhere else (the PNG icon is square-cornered, and GitHub
  strips CSS border-radius from markdown)

## [1.8.15] — 2026-12-30

### Changed

- README GIFs re-recorded from the live site: features tour and trip
  planner now show the highlighted trip tile with the budget field and
  the new travel-agent plan format; PDF example rebuilt from a freshly
  generated report (cover, forecast, budget breakdown, closing page)

## [1.8.14] — 2026-12-30

### Fixed

- Trip plans no longer truncate mid-report: the planner endpoint now
  continues generation when the model stops on the token limit (up to 3
  continuations) until the plan is complete, and the PDF endpoint accepts
  plans up to 40,000 chars (was 12,000)
- Budget handling: the budget is now treated as a spending ceiling to
  scale comfort up to (large budget → luxury stays/experiences by
  default), not as an instruction to minimize spend; a bare number with
  no currency is read as destination local currency

## [1.8.13] — 2026-12-30

### Fixed

- Trip plan budget sections must now end with the exact disclaimer
  "Prices are indicative estimates — please verify live prices and
  availability before booking." (the model previously dropped it)

## [1.8.12] — 2026-12-30

### Changed

- AI trip planner prompt rebuilt as a production travel-agent brief:
  geographically clustered days (no more 200–400 km same-day hops), capped
  daily travel time with explicit transfer minutes between stops, timed
  morning/afternoon/evening blocks with meal and rest buffers, and
  arrival/departure-day padding
- Trip plans now include "Where to stay" (budget / mid-range / luxury area
  recommendations with indicative nightly ranges), "Getting around", and a
  "Budget breakdown"; prices are labelled indicative estimates
- New optional budget field in the trip tile: when filled, the plan is
  costed to fit inside it with an allocation; when empty, three comfort
  tiers are costed instead

## [1.8.11] — 2026-12-29

### Changed

- Trip weather & packing tile is now a highlighted premium card: layered
  sunset gradient (indigo/violet with orange, pink and blue glows), an
  animated rainbow top strip, gold label, brighter inputs with a gold
  focus ring, and a vivid orange→pink→violet call-to-action button

## [1.8.10] — 2026-12-28

### Fixed

- Lint under ESLint 10: removed three dead initial assignments flagged by
  the new `no-useless-assignment` rule (all branches/paths assign first)

### Changed

- README: deployed URL added as a hyperlink in the deployment (Tech)
  section, and the Live demo URL is now a markdown link

## [1.8.9] — 2026-12-28

### Changed

- README showcase: static screenshot table replaced with a two-per-row
  animated GIF grid — living-sky city search, features tour, AI trip
  planner example, and a flip-through of a real generated PDF report

## [1.8.8] — 2026-12-28

### Changed

- PDF cover page now shows the real Atmos logo (gradient sun icon with
  rounded corners, embedded in the renderer) instead of the drawn crescent

## [1.8.7] — 2026-12-28

### Fixed

- PWA auto-update on iOS home-screen installs: the app now re-checks for a
  new service worker whenever it returns to the foreground (iOS resumes
  installed apps from a frozen snapshot without a navigation, so updates
  were never detected), bypasses the HTTP cache for update checks
  (`updateViaCache: 'none'`), periodically re-checks while open, and
  reloads once a new service worker takes control

## [1.8.6] — 2026-12-28

### Changed

- PDF redesigned in the premium sample style: full-black cover page with
  crescent mark and two-tone title, monospace body type, burnt-orange
  accent, eyebrow + rule section headings, peach "at a glance" and dark
  "pack" callout boxes, dark-header forecast table, brand footer with
  page numbers, and PDF metadata (title/author)

### Fixed

- PDF spacing: callout boxes no longer touch each other or the following
  heading; all-bold AI lead-in lines now render as proper subheadings

## [1.8.5] — 2026-12-28

### Fixed

- PDF layout polish: stat-chip values no longer sit on the chip border
  (amber accent moved to the top edge), forecast-table outer border ends
  exactly at the last row, clear spacing between pack box and next heading

## [1.8.4] — 2026-12-28

### Fixed

- PDF forecast table: aligned navy header band (white bold text vertically
  centered), zebra rows and column rules
- Trip packing list: aggregate rules (rain-day count, temperature extremes,
  snow/clear/wind counts) instead of identical any-day triggers, so
  different trips produce different lists

## [1.8.0] — 2026-12-28

### Added

- Server-generated trip PDF download (`/api/trip-pdf`, pdfmake): valid
  PDF of the full report on every browser, print dialog as fallback

## [1.7.0] — 2026-12-28

### Added

- AI trip plans now use structured Markdown (headings, bullets) rendered
  safely on screen, with a Download / Print PDF export that prints only
  the trip report (print stylesheet, no server PDF generation)

## [1.6.4] — 2026-12-28

### Fixed

- Signed-in state not showing: service worker no longer caches `/api/*`
  (a stale pre-login 401 hid the session), avatar host added to CSP
- Sign-in now uses the OAuth code-flow redirect (no GIS overlay iframe)

### Added

- Alert preferences sync to your Google account (per-user storage,
  loaded on sign-in, migrated from device prefs on first login)

## [1.6.0] — 2026-12-28

### Added

- Google sign-in (“Continue with Google”): GIS button, server-verified ID
  tokens (JWKS), HS256 session cookie, accounts in Upstash (`users` hash)
- Signed-up counter in the footer (1,000 base + real accounts), user chip
  with avatar/name and sign-out menu

## [1.5.0] — 2026-12-28

### Added

- AI trip planner: Groq-powered detailed day-by-day plan in full sentences
  (`api/trip-plan.js`, server-side key; rule-based planner remains the
  instant fallback when unconfigured)
- Smart Alerts v2: rain start/stop alerts, per-user morning brief,
  UV-rise and commute briefs (cron-driven, deduped per user)
- Live wallpaper feed (`/api/wallpaper`), per-condition share/OG cards (`/s`)
- Compare places, "warmer than yesterday" pill, click-on-map location picking
- Wind/pressure unit toggle, English/हिन्दी UI, ⓘ help popovers

### Changed

- Leaflet lazy-loaded on first radar visibility; bundle budget enforced in CI
- Contrast tokens raised to WCAG AA (axe-verified zero critical/serious)

## [1.4.3] — 2026-12-28

### Fixed

- Bell now toggles off (with confirmation popup: "Turn off alerts? …will
  stop notifications"), unsubscribes Web Push and honours the opt-out
- Trip planner: labelled Start/End date fields, mobile-first stacked layout
- Smart Alerts: labelled Wake/Leave time fields, mobile-friendly rows

## [1.3.0] — 2026-12-28

### Added

- Per-city share links: `/s` unfurls with per-condition OG preview cards
- Rain radar: animated RainViewer layer on Leaflet (lazy-loaded), play/pause
  with visible state, click-anywhere location picking
- Compare-places strip and "warmer/cooler than yesterday" hero pill
- Wind/pressure unit toggle (km/h·mph, hPa·inHg, mm·in)
- Civil dawn/dusk + sunshine duration in the sun card
- English/हिन्दी UI (footer language selector, locale auto-detect)
- Real Web Push: Vercel functions (`api/subscribe`, `api/cron`) + Upstash
  storage; degrades to in-session alerts when unconfigured
- Accessibility: axe-core e2e check (zero critical/serious violations),
  contrast-verified text tokens, bundle-budget CI gate, CodeQL + Dependabot,
  JSDoc type-checking for the pure modules

### Fixed

- RainViewer API endpoint moved (`api.rainviewer.com/public/...`)
- Leaflet default marker replaced with a CSS pin (broken-image box)
- README live-demo badge URL (shields.io hyphen escaping)

## [1.2.0] — 2026-12-28

### Added

- Rain radar card (Leaflet + RainViewer animated precipitation map)
- Compare-places strip for saved/recent locations (up to 4, tap to switch)
- Severe-weather in-session notifications (bell button; thunderstorm, heavy
  rain/snow alerts while the site is open)
- Astronomy extras in the sun card: civil dawn/dusk and sunshine duration
- First-run auto units from locale (US/LR/MM → °F/mph)
- Offline support: service worker caches the app shell and last weather
  responses; installable PWA
- Modular ES-module codebase (`js/`), ESLint + Prettier, unit tests
  (Node test runner), Playwright scene/e2e tests with mocked API fixtures,
  GitHub Actions CI
- Repository docs: CONTRIBUTING, SECURITY, CODE_OF_CONDUCT, issue/PR
  templates, Vercel security/cache headers (`vercel.json`)

### Changed

- Screenshots converted to WebP; repo reorganized to `assets/` + `docs/`
  (already in 1.1.2) with this release's code split out of the monolith

## [1.1.6] — Repo renamed `atmos-weather` → `atmos-in-weather`

## [1.1.5] — Revert smooth scrolling (back to the 1.1.3 code)

## [1.1.4] — Lenis smooth scrolling experiment (reverted in 1.1.5)

## [1.1.3] — GitHub branding: README logo header, social preview card

## [1.1.2] — Clean repo structure (`assets/icons/`, `docs/screenshots/`)

## [1.1.1] — Docs cleanup

## [1.1.0] — Production polish: README showcase, no-commercial-use LICENSE, public repo

## [1.0.2] — Mobile layout fixes, adaptive hourly chart, precip labels

## [1.0.1] — Favicon set, iPhone home-screen icon, PWA manifest, theme-color

## [1.0.0] — Initial release

Living-sky weather site: auto-location, city search, current conditions,
24h chart, 7-day outlook, gauges (UV/wind/pressure/humidity), US AQI,
sunrise–sunset arc, phase-accurate moon, smart insights, °C/°F toggle,
saved places, share links, offline cache.
