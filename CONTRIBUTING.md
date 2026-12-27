# Contributing to Atmos

Thanks for your interest! Atmos is a dependency-light, single-page weather
app (vanilla JS ES modules + static assets). Contributions that keep it fast,
accessible and dependency-frugal are especially welcome.

## Setup

Requirements: Node 20+ (see `.nvmrc`) and Python 3 (only for the fallback
one-liner server; the primary dev server is Node).

```bash
git clone https://github.com/patilakshay111/atmos-in-weather.git
cd atmos-in-weather
npm install
npm run dev        # serves http://127.0.0.1:8765
```

Open the URL in a browser. Auto-location needs a secure context —
`127.0.0.1` qualifies; `file://` does not.

## Project layout

| Path                  | What                                                          |
| --------------------- | ------------------------------------------------------------- |
| `index.html`          | Markup + styles (the app shell)                               |
| `js/app.js`           | Orchestration: state, rendering, search, places, events, boot |
| `js/api.js`           | Network layer (Open-Meteo, geocoding fallback, ipapi)         |
| `js/sky.js`           | Living-sky engine: gradients, clouds, particles, lightning    |
| `js/moon.js`          | Moon-phase math + SVG rendering                               |
| `js/weather-codes.js` | WMO code labels + scene selection                             |
| `js/icons.js`         | Inline SVG weather icons                                      |
| `js/utils.js`         | Pure helpers (units, dew point, UV/AQI meta, twilight)        |
| `sw.js`               | Service worker (offline shell + last-weather cache)           |
| `tests/unit/`         | Unit tests (Node test runner, no deps)                        |
| `tests/e2e/`          | Playwright scene/e2e tests (mocked API fixtures)              |
| `tests/fixtures/`     | Recorded Open-Meteo responses for e2e mocks                   |
| `assets/`             | Icons + PWA manifest                                          |
| `docs/screenshots/`   | README demo captures                                          |

## Checks (must pass before opening a PR)

```bash
npm run lint           # ESLint
npm run format:check   # Prettier (or `npm run format` to fix)
npm test               # unit tests (node:test, no deps)
npm run test:e2e       # Playwright scene tests vs mocked API fixtures
```

CI (`.github/workflows/ci.yml`) runs all of the above on every push/PR.

## Guidelines

- Keep the dependency footprint near zero: prefer platform APIs and small
  CDNs (Leaflet is the only runtime CDN besides Google Fonts).
- Pure logic (math, mappings, formatting) goes in `js/utils.js`,
  `js/moon.js` or `js/weather-codes.js` **with unit tests** — these modules
  must stay importable in Node (no DOM access at module top level).
- No API keys in the repo, ever. Open-Meteo is keyless by design.
- Preserve accessibility: focus-visible states, aria labels on icon buttons,
  `prefers-reduced-motion` behaviour, text contrast over bright skies.
- Mobile is a first-class target: verify 390px width before submitting UI
  changes (the e2e suite includes a mobile overflow assertion).
- Update `CHANGELOG.md` under _Unreleased_ for user-visible changes.

## License

By contributing you agree your work is distributed under the terms in
[LICENSE](LICENSE) (all rights reserved, no commercial use).
