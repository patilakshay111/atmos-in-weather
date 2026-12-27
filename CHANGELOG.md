# Changelog

All notable changes to Atmos are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
versioning follows [Semantic Versioning](https://semver.org/).

## [1.2.0] — Unreleased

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
