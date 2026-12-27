<p align="center">
  <img src="assets/icons/icon-512.png" width="110" alt="Atmos logo">
</p>

<h1 align="center">Atmos — Weather, beautifully alive</h1>

<p align="center">
  <a href="https://github.com/patilakshay111/atmos-in-weather/actions/workflows/ci.yml"><img src="https://github.com/patilakshay111/atmos-in-weather/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://atmos-in-weather.vercel.app/"><img src="https://img.shields.io/badge/live-atmos--in--weather.vercel.app-blue" alt="Live demo"></a>
  <img src="https://img.shields.io/badge/license-all%20rights%20reserved-red" alt="License: All Rights Reserved">
</p>

A single-file weather website where the whole sky is alive: the background,
sun, moon and weather effects change with the real conditions at the place
you are viewing — clear day, golden dusk, starry night, rain, snow, fog or
thunderstorm.

**Live demo:** https://atmos-in-weather.vercel.app/

Current conditions, a 24-hour chart, a 7-day outlook, UV / wind / pressure /
humidity / visibility gauges, air quality, a sunrise–sunset sun path and a
phase-accurate moon — free, no API key, no sign-up.

## How it looks

| Scene                 | Screenshot                                                                                             | Live conditions shown                                |
| --------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| ☀️ Sunny day          | <img src="docs/screenshots/sunny-day-los-angeles.webp" width="420" alt="Sunny day in Los Angeles">     | Clear sky, 17°C — Los Angeles, USA                   |
| 🌙 Clear night + moon | <img src="docs/screenshots/clear-night-mumbai.webp" width="420" alt="Clear night in Mumbai with moon"> | Clear sky, 22°C, waning gibbous moon — Mumbai, India |
| 🌧️ Rain               | <img src="docs/screenshots/rain-rovaniemi.webp" width="420" alt="Rain in Rovaniemi">                   | Light rain, 3°C, rain streaks — Rovaniemi, Finland   |
| ❄️ Snow               | <img src="docs/screenshots/snow-juneau.webp" width="420" alt="Snow in Juneau">                         | Snow, −3°C, Arctic daylight 6h 27m — Juneau, Alaska  |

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
  length, and a moon rendered with the true phase for today's date
- **Air quality** — US AQI gauge with PM2.5 / PM10 / NO₂ / CO breakdown and
  health guidance
- **Smart insight** — plain-language summary (umbrella? sunscreen? ice?)
  plus Go / Caution / Avoid verdicts for running, cycling, outdoors and
  stargazing based on live conditions
- °C/°F toggle, shareable links (`?lat&lon&name`), offline cache of last
  data, auto-refresh every 15 minutes, reduced-motion support, fully
  responsive down to small phones

## Tech

Single self-contained `index.html` (HTML + CSS + vanilla JS, no build step).
Icons are inline SVG plus generated favicon/PWA assets under `assets/icons/`
with the manifest at `assets/site.webmanifest`.

Data (all free, no key required):

- [Open-Meteo forecast API](https://api.open-meteo.com) — current, hourly
  and daily weather (`timezone=auto`)
- [Open-Meteo geocoding API](https://geocoding-api.open-meteo.com) — city search
- [Open-Meteo air-quality API](https://air-quality-api.open-meteo.com) — US AQI & pollutants
- [BigDataCloud](https://www.bigdatacloud.net) reverse geocode (client API)
  and [ipapi.co](https://ipapi.co) IP-location fallback

## Run locally

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8765/>. `localhost` matters: browsers only allow
automatic geolocation on secure contexts (HTTPS or localhost), so opening
the file directly or over plain HTTP loses auto-location (search still works).

## Project structure

```
atmos-in-weather/
├── index.html            the entire app (markup, styles, logic)
├── assets/
│   ├── icons/            favicons (svg/ico/png), apple-touch-icon,
│   │                     Android & PWA icons (192/512)
│   └── site.webmanifest  PWA manifest (name, theme color, icons)
├── docs/
│   ├── screenshots/      demo captures used in the table above
│   └── social-preview.png  GitHub social preview card (1280×630)
├── LICENSE               usage terms (no commercial use)
└── README.md             this file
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
