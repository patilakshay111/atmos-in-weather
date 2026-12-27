# Atmos — Weather, beautifully alive

A single-file weather website (`index.html`, no build step) with a living sky:
the background, sun/moon and weather effects change with the real conditions
at the location you are viewing.

## Run locally

```powershell
cd C:\Users\Akshay\Desktop\Weather
python -m http.server 8765 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8765/> — `localhost` is required so the browser
allows automatic geolocation (file:// and plain-http are blocked).

## Deploy on Vercel — yes

This is a static site, so Vercel needs zero configuration:

1. Push this repo to GitHub (private is fine).
2. In [vercel.com](https://vercel.com) → **Add New → Project** → import the repo.
3. Leave defaults: **Framework Preset = Other**, no build command, output = repo root.
4. Deploy. You get a public `*.vercel.app` URL over HTTPS — which also makes
   browser geolocation work for every visitor.

Notes: no API key or environment variables are needed (Open-Meteo is keyless).
If you later add a key-based API, store it in Vercel → Settings →
Environment Variables, never in the repo.

## Features

- Auto-location (geolocation → IP fallback → city search), recent/saved places
- Current conditions, 24h chart, 7-day outlook, UV / wind / pressure / humidity /
  visibility gauges, US AQI with PM2.5/PM10/NO₂/CO, sunrise–sunset sun path,
  phase-accurate moon, smart insight + outdoor verdicts, °C/°F toggle
- Dynamic skies: clear day/dusk/night, clouds, rain, drizzle, snow, fog,
  thunderstorm lightning, stars

## Data

[Open-Meteo](https://open-meteo.com) (CC BY 4.0) — forecast, geocoding and
air-quality APIs, free with no key.
