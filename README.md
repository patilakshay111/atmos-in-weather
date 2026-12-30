<p align="center">
  <img src="assets/icons/icon-512.png" width="110" alt="Atmos logo">
</p>

<h1 align="center">Atmos — Weather and Trip Planner, beautifully alive</h1>

<p align="center">
  <a href="https://github.com/patilakshay111/atmos-in-weather/actions/workflows/ci.yml"><img src="https://github.com/patilakshay111/atmos-in-weather/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://atmos-in-weather.vercel.app/"><img src="assets/badges/live-demo.svg" alt="Live demo"></a>
  <img src="https://img.shields.io/badge/license-all%20rights%20reserved-red" alt="License: All Rights Reserved">
</p>

A single-file weather website where the whole sky is alive: the background,
sun, moon and weather effects change with the real conditions at the place
you are viewing — clear day, golden dusk, starry night, rain, snow, fog or
thunderstorm.

**Live demo:** [https://atmos-in-weather.vercel.app/](https://atmos-in-weather.vercel.app/)

Current conditions, a 24-hour chart, a 7-day outlook, UV / wind / pressure /
humidity / visibility gauges, air quality, a sunrise–sunset sun path and a
phase-accurate moon — free, no API key, no sign-up.

## How it looks

| Living sky & search                                                                                                                                               | Features tour                                                                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/screenshots/living-sky.gif" width="420" alt="Searching Los Angeles from Mumbai — the sky rebuilds from day to night">                              | <img src="docs/screenshots/features-tour.gif" width="420" alt="Scrolling the dashboard: 24-hour chart, hourly tiles and rain radar">                        |
| **Living sky, anywhere** — search any city and the whole scene (sun/moon orbs, clouds, rain, snow, stars) rebuilds for that place's real local time and weather.  | **Every tile, live** — 24-hour chart, hourly tiles, animated rain radar, gauges, air quality, sun path and a phase-accurate moon, in one scroll.            |
| Trip planner                                                                                                                                                      | PDF report                                                                                                                                                  |
| <img src="docs/screenshots/trip-planner.gif" width="420" alt="Planning a Berlin trip: forecast days, AI itinerary and packing checklist">                         | <img src="docs/screenshots/trip-report-pdf.gif" width="225" alt="Example trip-report PDF: black cover, forecast table and itinerary pages">                 |
| **AI trip planner** — destination + dates in, and out comes a day-by-day forecast, a packing list and a detailed AI itinerary (here: Berlin over New Year's Eve). | **Downloadable PDF report** — the same trip as a designed document with cover, forecast table, packing box and full itinerary. Click the GIF for full size. |

## Features

- **Living sky engine** — gradients, sun/moon orbs, drifting clouds, rain &
  drizzle streaks, falling snow, fog banks, twinkling stars and thunderstorm
  lightning, all driven by the live weather code and day/night at that location
- **Auto-location** — browser geolocation first, IP-based approximation as a
  fallback, or search any city on Earth (debounced autocomplete, keyboard
  navigation, recent places, saved favourites)
- **Current conditions** — temperature, feels-like, humidity + dew point,
  wind compass with gusts, pressure, UV index, visibility, cloud cover,
  precipitation, severe-weather alerts and a live local clock
- **Hourly chart** — 24-hour temperature curve with precipitation bars;
  hover/tap any point for exact values (adaptive on small screens)
- **7-day outlook** — temperature-range bars, precipitation chance, and
  expandable per-day details (sun times, UV max, rain total, wind max)
- **Sun & moon** — sunrise–sunset arc tracking the sun's position, daylight
  length, civil dawn/dusk, sunshine duration, and a moon rendered with the
  true phase for today's date
- **Air quality** — US AQI gauge with PM2.5 / PM10 / NO₂ / CO breakdown and
  health guidance
- **Rain radar** — animated precipitation map (RainViewer + Leaflet, loaded
  lazily); click anywhere on the map to load that exact spot's weather
- **Smart insight** — plain-language summary (umbrella? sunscreen? ice?)
  plus Go / Caution / Avoid verdicts for running, cycling, outdoors and
  stargazing based on live conditions
- **Compare places** — side-by-side current conditions for your saved places,
  plus a "warmer/cooler than yesterday" pill in the hero
- **Trip packing planner** — destination + dates → day-by-day weather with a
  generated packing list, plus an AI-written detailed plan in structured
  Markdown (Groq, server-side key; rule-based output always shown as
  fallback) and a **Download PDF** button — a server-generated PDF
  (pdfmake) of just the report, with browser print as fallback
- **Live wallpaper feed** — `/api/wallpaper?lat=..&lon=..` redirects to the
  current-condition card; point any auto-refresh wallpaper app at it
- **Google sign-in** — “Continue with Google” (server-verified, session
  cookie); the footer counter shows signed-up users (1,000 base + accounts)
- **Severe-weather alerts** — bell button enables notifications: in-session
  always, and true Web Push (even with Atmos closed) when the optional
  serverless push backend is configured (see below)
- °C/°F toggle, wind/pressure unit toggle (km/h·mph, hPa·inHg), shareable
  links that unfurl with a per-condition preview card, English/हिन्दी UI,
  offline support via service worker, auto-refresh every 15 minutes,
  reduced-motion support, fully responsive down to small phones

## Tech

**Deployed:** [https://atmos-in-weather.vercel.app/](https://atmos-in-weather.vercel.app/)
(Vercel, auto-deploys from `main`).

Static site, no build step for deployment: `index.html` (markup + styles)
plus vanilla JS ES modules in `js/` (`app`, `api`, `sky`, `moon`, `icons`,
`utils`, `weather-codes`, `i18n`). Leaflet loads lazily for the radar.
Optional Vercel serverless functions in `api/` handle share-link unfurls
(`/s`) and Web Push (`/api/subscribe`, `/api/cron`); everything degrades
gracefully when they are absent. Icons/PWA assets live in `assets/`.

Data (all free, no key required):

- [Open-Meteo forecast API](https://api.open-meteo.com) — current, hourly
  and daily weather (`timezone=auto`)
- [Open-Meteo geocoding API](https://geocoding-api.open-meteo.com) — city search
- [Open-Meteo air-quality API](https://air-quality-api.open-meteo.com) — US AQI & pollutants
- [BigDataCloud](https://www.bigdatacloud.net) reverse geocode (client API)
  and [ipapi.co](https://ipapi.co) IP-location fallback
- [RainViewer](https://www.rainviewer.com) radar tiles +
  [OpenStreetMap](https://www.openstreetmap.org) basemap (Leaflet)

## Run locally

```bash
npm install
npm run dev        # zero-dependency dev server
```

Then open <http://127.0.0.1:8765/>. `localhost` matters: browsers only allow
automatic geolocation on secure contexts (HTTPS or localhost), so opening
the file directly or over plain HTTP loses auto-location (search still works).

### Optional: server push notifications

The bell button works in-session out of the box. For background Web Push
(severe alerts even when Atmos is closed), connect a free Upstash/KV store
in Vercel (it injects `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`)
and set these env vars:

| Variable                                 | Value                                               |
| ---------------------------------------- | --------------------------------------------------- |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | from `npx web-push generate-vapid-keys`             |
| `VAPID_SUBJECT`                          | optional, e.g. `mailto:you@example.com`             |
| `CRON_SECRET`                            | optional shared secret for external cron pings      |
| `GROQ_API_KEY`                           | key from console.groq.com (AI trip plans; optional) |
| `GOOGLE_CLIENT_ID`                       | Google OAuth Web client ID (sign-in; below)         |
| `AUTH_SECRET`                            | long random string, e.g. `openssl rand -hex 32`     |
| `GOOGLE_CLIENT_SECRET`                   | OAuth client secret (sign-in code exchange)         |

`vercel.json` schedules the daily free-tier cron (`0 6 * * *`); for checks
every 30 minutes, ping `/api/cron?secret=…` from any free external cron
service instead. Until configured, the push endpoints return 503 and the
UI falls back to in-session alerts.

### Optional: Google sign-in

1. Google Cloud Console → **APIs & Services → Credentials → Create OAuth
   client ID (Web application)**
2. Authorized JavaScript origins: `https://atmos-in-weather.vercel.app`
   and `http://127.0.0.1:8765` (for local dev); Authorized redirect URI:
   `https://atmos-in-weather.vercel.app/api/auth`
3. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` + `AUTH_SECRET` in Vercel
   env, redeploy. Sign-in uses the OAuth code flow (full-page redirect to
   `/api/auth`, which exchanges the code with your client secret).

Accounts are stored in the same KV (`users` hash); the footer counter shows
1,000 + real sign-ups. While signed in, alert preferences, recent searches,
saved places and unit/language choices sync to your account and follow you
across devices. Without these vars the button politely reports sign-in as
unavailable, and everything stays in this browser's local storage only.

## Project structure

```
atmos-in-weather/
├── index.html              app shell (markup + styles)
├── js/                     ES modules: app, api, sky, moon, icons,
│                           weather-codes, utils, i18n
├── api/                    Vercel functions: share unfurler, push subscribe/cron, wallpaper
├── lib/                    push subscription store (Upstash REST)
├── assets/
│   ├── icons/              favicons, apple-touch-icon, PWA 192/512 icons
│   ├── og/                 per-condition social preview cards
│   ├── badges/             README badges (live demo)
│   └── site.webmanifest    PWA manifest
├── scripts/                dev server + bundle budget check
├── tests/
│   ├── unit/               Node test-runner unit tests
│   ├── e2e/                Playwright scene/a11y tests
│   └── fixtures/           recorded API responses for e2e mocks
├── docs/
│   ├── screenshots/        demo captures used in the table above
│   └── social-preview.png  GitHub social preview card (1280×630)
├── .github/                CI + CodeQL workflows, templates
├── sw.js                   service worker (offline shell)
├── vercel.json             rewrites, crons, security/cache headers
├── LICENSE                 usage terms (no commercial use)
└── README.md               this file
```

## Data attribution

Weather and air-quality data by [Open-Meteo.com](https://open-meteo.com),
licensed CC BY 4.0.

## License

Copyright © 2026 Akshay Patil. **All rights reserved — no commercial use.**
Personal, educational and private use is allowed; commercial use or
redistribution for gain requires prior written permission.
See [LICENSE](LICENSE) for full terms. Third-party data remains under its
own licence (above).
